/** One chapter of an objective paper: how many of the paper's 100 questions it sets, and its topics. */
export interface BlueprintChapter {
  id: string;
  title: string;
  /** The part of Paper 3 the chapter is in; Paper 4 has no parts. */
  part?: 'A' | 'B' | 'C';
  questions: number;
  topicIds: readonly string[];
}

/**
 * The question count of each chapter of the two objective papers, in paper order. Paper 3 follows
 * the May 2025 paper (parts of 40, 20 and 40). Paper 4 takes the middle of each chapter's usual
 * range, shared to 100 by largest remainder. Every Q and E topic of the syllabus is in exactly one
 * chapter: the chapter of its syllabus unit.
 */
export const BLUEPRINT: Record<'Q' | 'E', readonly BlueprintChapter[]> = {
  Q: [
    { id: 'A1', part: 'A', title: 'Ratio, proportion, indices, logarithms', questions: 6, topicIds: ['Q01', 'Q02'] },
    { id: 'A2', part: 'A', title: 'Equations', questions: 2, topicIds: ['Q03'] },
    { id: 'A3', part: 'A', title: 'Linear inequalities', questions: 2, topicIds: ['Q04'] },
    { id: 'A4', part: 'A', title: 'Mathematics of finance', questions: 14, topicIds: ['Q05', 'Q06', 'Q07'] },
    { id: 'A5', part: 'A', title: 'Permutations and combinations', questions: 4, topicIds: ['Q08', 'Q09'] },
    { id: 'A6', part: 'A', title: 'Sequence and series', questions: 4, topicIds: ['Q10'] },
    { id: 'A7', part: 'A', title: 'Sets, relations, functions, limits and continuity', questions: 4, topicIds: ['Q11', 'Q12'] },
    { id: 'A8', part: 'A', title: 'Differential and integral calculus', questions: 4, topicIds: ['Q13', 'Q14'] },
    { id: 'B1', part: 'B', title: 'Number series, coding-decoding, odd man out', questions: 5, topicIds: ['Q15'] },
    { id: 'B2', part: 'B', title: 'Direction tests', questions: 4, topicIds: ['Q16'] },
    { id: 'B3', part: 'B', title: 'Seating arrangements', questions: 6, topicIds: ['Q17'] },
    { id: 'B4', part: 'B', title: 'Blood relations', questions: 5, topicIds: ['Q18'] },
    { id: 'C1', part: 'C', title: 'Statistical description of data and sampling', questions: 9, topicIds: ['Q19'] },
    { id: 'C2', part: 'C', title: 'Measures of central tendency and dispersion', questions: 10, topicIds: ['Q20', 'Q21'] },
    { id: 'C3', part: 'C', title: 'Probability', questions: 7, topicIds: ['Q22'] },
    { id: 'C4', part: 'C', title: 'Theoretical distributions', questions: 4, topicIds: ['Q23'] },
    { id: 'C5', part: 'C', title: 'Correlation and regression', questions: 5, topicIds: ['Q24', 'Q25'] },
    { id: 'C6', part: 'C', title: 'Index numbers', questions: 5, topicIds: ['Q26'] },
  ],
  E: [
    { id: 'ch1', title: 'Nature and scope; basic problems and price mechanism', questions: 5, topicIds: ['E01', 'E02'] },
    { id: 'ch2', title: 'Demand and supply (incl. consumer behaviour)', questions: 18, topicIds: ['E03', 'E04', 'E05'] },
    { id: 'ch3', title: 'Production and cost', questions: 9, topicIds: ['E06', 'E07'] },
    { id: 'ch4', title: 'Price determination in different markets', questions: 11, topicIds: ['E08', 'E09', 'E10', 'E11'] },
    { id: 'ch5', title: 'Business cycles', questions: 5, topicIds: ['E12'] },
    { id: 'ch6', title: 'Determination of national income', questions: 11, topicIds: ['E13', 'E14'] },
    { id: 'ch7', title: 'Public finance', questions: 14, topicIds: ['E15', 'E16'] },
    { id: 'ch8', title: 'Money market', questions: 11, topicIds: ['E17', 'E18'] },
    { id: 'ch9', title: 'International trade', questions: 12, topicIds: ['E19', 'E20', 'E21', 'E22'] },
    { id: 'ch10', title: 'Indian economy', questions: 4, topicIds: ['E23'] },
  ],
};

/** Below this, two shares of a remainder count as equal (so float noise never decides a tie). */
const EPSILON = 1e-9;

/**
 * `total` shared out in whole numbers in proportion to `values` (each zero or more), by largest
 * remainder: each gets the whole part of its exact share, and what is left goes one each to the
 * largest fractional parts, the earlier index first among equal ones. The result adds up to `total`
 * (a whole number, zero or more). With nothing to share by (every value zero) every share is zero.
 */
export function largestRemainder(values: readonly number[], total: number): number[] {
  const weight = values.reduce((a, b) => a + b, 0);
  if (weight <= 0 || total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v * total) / weight);
  const shares = exact.map((x) => Math.floor(x + EPSILON));
  let left = total - shares.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, rest: x - (shares[i] as number) }))
    .sort((a, b) => (Math.abs(a.rest - b.rest) < EPSILON ? a.i - b.i : b.rest - a.rest));
  for (const { i } of order) {
    if (left <= 0) break;
    shares[i] = (shares[i] as number) + 1;
    left -= 1;
  }
  return shares;
}
