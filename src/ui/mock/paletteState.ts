/** Where a question of a mock paper stands, as the palette shows it. */
export type PaletteState = 'not-visited' | 'seen' | 'answered' | 'marked' | 'answered-marked';

/** The palette's words for each state, in the order the key lists them. */
export const PALETTE_LABELS: Record<PaletteState, string> = {
  'not-visited': 'Not visited',
  seen: 'Seen',
  answered: 'Answered',
  marked: 'Marked',
  'answered-marked': 'Answered and marked',
};

export const PALETTE_ORDER: readonly PaletteState[] = ['not-visited', 'seen', 'answered', 'marked', 'answered-marked'];

/** How a question's state is read out after its number: "answered, marked for review". */
const SPOKEN: Record<PaletteState, string> = {
  'not-visited': 'not visited',
  seen: 'seen',
  answered: 'answered',
  marked: 'marked for review',
  'answered-marked': 'answered, marked for review',
};

/** A question's state: answered and marked come first; a question opened but not answered is seen. */
export function paletteState(q: { answered: boolean; marked: boolean; seen: boolean }): PaletteState {
  if (q.answered) return q.marked ? 'answered-marked' : 'answered';
  if (q.marked) return 'marked';
  return q.seen ? 'seen' : 'not-visited';
}

/** The full accessible name of a palette button: "Question 12, answered, marked for review". A paper in parts gives its question's own name. */
export function paletteName(question: number | string, state: PaletteState): string {
  return `${typeof question === 'number' ? `Question ${question}` : question}, ${SPOKEN[state]}`;
}

/** The palette's filters: every question, those marked for review, those with no answer. */
export type PaletteFilter = 'all' | 'marked' | 'unanswered';

export function inFilter(state: PaletteState, filter: PaletteFilter): boolean {
  if (filter === 'marked') return state === 'marked' || state === 'answered-marked';
  if (filter === 'unanswered') return state !== 'answered' && state !== 'answered-marked';
  return true;
}

/**
 * The submit sheet's warning, in words, when questions are left unanswered or marked for review; null
 * when every question is answered and none is marked.
 */
export function submitWarning(unanswered: number, marked: number): string | null {
  const parts: string[] = [];
  if (unanswered > 0) parts.push(`${unanswered} ${unanswered === 1 ? 'question is' : 'questions are'} unanswered`);
  if (marked > 0) parts.push(`${marked} ${marked === 1 ? 'question is' : 'questions are'} marked for review`);
  if (parts.length === 0) return null;
  const lead = parts.join(' and ');
  return `${lead.charAt(0).toUpperCase()}${lead.slice(1)}. An unanswered question scores 0, and no answer can be changed once the paper is submitted.`;
}
