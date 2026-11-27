import type { MarathonRun } from '@/learning/marathon';
import { netText } from '@/ui/play/negativeMarks';

/** "20 right of 24 answered" or, in negative mode, "Net +16.5, 20 right of 24 answered". */
export function runText(run: MarathonRun, negative: boolean): string {
  const counts = `${run.correct} right of ${run.answered} answered`;
  return negative ? `Net ${netText(run.net)}, ${counts}` : counts;
}
