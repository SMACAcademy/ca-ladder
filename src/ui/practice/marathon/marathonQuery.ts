import type { MarathonDifficulty } from '@/learning/marathon';

/** What a marathon is run over, as it travels in the play link's query. */
export interface MarathonChoice {
  /** A topic id, or the paper's id for all of its started topics. */
  scope: string;
  /** The ticked concept ids of a one-topic run; null is all of them. */
  concepts: string[] | null;
  difficulty: MarathonDifficulty;
  negative: boolean;
}

export const MARATHON_DIFFICULTIES: readonly { value: MarathonDifficulty; label: string }[] = [
  { value: 'mixed', label: 'Mixed' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'complex', label: 'Complex' },
];

/** The difficulty named in a query: mixed when absent, null when it is not one the app knows. */
export function parseDifficulty(raw: string | null): MarathonDifficulty | null {
  if (raw === null) return 'mixed';
  return MARATHON_DIFFICULTIES.find((d) => d.value === raw)?.value ?? null;
}

/** The play link of a marathon: the ticked concepts, the difficulty and negative marking go in the query, not the level id. */
export function marathonHref(choice: MarathonChoice): string {
  const query = new URLSearchParams({ mode: 'marathon', scope: choice.scope, difficulty: choice.difficulty });
  if (choice.concepts !== null) query.set('concepts', choice.concepts.join(','));
  if (choice.negative) query.set('negative', '1');
  return `/practice/play/?${query.toString()}`;
}
