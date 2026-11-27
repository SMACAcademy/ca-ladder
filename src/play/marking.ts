import { normaliseLabel } from '@/content/labels';
import type {
  CommonError,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  LongQuestion,
  MarkResult,
  McqQuestion,
  NumericQuestion,
  Question,
  Response,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { parseNumber, parseRatio } from './parse';

/** Absorbs floating point error in boundary comparisons (tolerance, cells, pass threshold). */
const EPSILON = 1e-9;
const LONG_PASS_FRACTION = 0.6;

function maxScoreOf(q: Question): number {
  switch (q.kind) {
    case 'set':
      return q.items.reduce((sum, item) => sum + maxScoreOf(item), 0);
    case 'long':
      return q.steps.reduce((sum, step) => sum + step.marks, 0);
    default:
      return q.marks;
  }
}

function zero(q: Question): MarkResult {
  return { correct: false, score: 0, maxScore: maxScoreOf(q) };
}

function withFeedback(
  result: MarkResult,
  error: CommonError<unknown> | undefined,
): MarkResult {
  return error ? { ...result, feedback: { mistake: error.mistake, why: error.why } } : result;
}

function simple(q: Question, correct: boolean, error?: CommonError<unknown>): MarkResult {
  const result: MarkResult = { correct, score: correct ? q.marks : 0, maxScore: q.marks };
  return correct ? result : withFeedback(result, error);
}

function markMcq(q: McqQuestion, option: string): MarkResult {
  const correct = option === q.answer;
  return simple(q, correct, correct ? undefined : q.errors.find((e) => e.value === option));
}

function markTf(q: TfQuestion, value: boolean): MarkResult {
  const correct = value === q.answer;
  return simple(q, correct, correct ? undefined : q.errors.find((e) => e.value === value));
}

function markNumeric(q: NumericQuestion, text: string): MarkResult {
  let parsed: number | null;
  if (q.unit === 'ratio') {
    const ratio = parseRatio(text);
    parsed = ratio ? ratio[0] / ratio[1] : null;
  } else {
    parsed = parseNumber(text);
  }
  if (parsed === null) return simple(q, false);
  const value = parsed;
  const within = (target: number) => Math.abs(value - target) <= q.tolerance + EPSILON;
  if (within(q.answer)) return simple(q, true);
  return simple(q, false, q.errors.find((e) => within(e.value)));
}

function entryKey(line: EntryLine): string {
  return `${normaliseLabel(line.account)}|${line.side}|${line.amount}`;
}

function sameEntry(a: EntryLine[], b: EntryLine[]): boolean {
  if (a.length !== b.length) return false;
  const left = a.map(entryKey).sort();
  const right = b.map(entryKey).sort();
  return left.every((key, i) => key === right[i]);
}

function markEntry(q: EntryQuestion, lines: EntryLine[]): MarkResult {
  if (sameEntry(q.answer, lines)) return simple(q, true);
  return simple(q, false, q.errors.find((e) => sameEntry(e.value, lines)));
}

function cellEquals(expected: number | null, actual: number | null | undefined): boolean {
  if (expected === null) return actual === null || actual === undefined;
  if (actual === null || actual === undefined) return false;
  return Math.abs(expected - actual) <= EPSILON;
}

/**
 * Format rows are matched by label. Response labels are first mapped to their canonical answer label
 * (an answer label itself wins over an alternative). A given answer row consumes the first response row
 * that repeats it exactly (the pre-filled, read-only row) and is not scored. A label that appears on
 * several scored answer rows (a ledger over several years) is matched by occurrence order: the k-th
 * remaining response row with that label against the k-th answer row with it. A label on one scored
 * answer row takes the best-scoring response row with that label.
 */
function markFormat(q: FormatQuestion, rows: { label: string; cells: (number | null)[] }[]): MarkResult {
  const canonical = new Map<string, string>();
  for (const row of q.answer) canonical.set(normaliseLabel(row.label), normaliseLabel(row.label));
  for (const [label, alts] of Object.entries(q.alternatives)) {
    for (const alt of alts) {
      if (!canonical.has(normaliseLabel(alt))) canonical.set(normaliseLabel(alt), normaliseLabel(label));
    }
  }
  const responses = rows.map((row, index) => {
    const label = normaliseLabel(row.label);
    return { index, label: canonical.get(label) ?? label, cells: row.cells };
  });

  const used = new Set<number>();
  for (const expected of q.answer) {
    if (!expected.given) continue;
    const label = normaliseLabel(expected.label);
    const echo = responses.find(
      (r) => !used.has(r.index) && r.label === label && expected.cells.every((cell, i) => cellEquals(cell, r.cells[i])),
    );
    if (echo) used.add(echo.index);
  }

  const scoredRows = new Map<string, number>();
  for (const row of q.answer) {
    if (!row.given) scoredRows.set(normaliseLabel(row.label), (scoredRows.get(normaliseLabel(row.label)) ?? 0) + 1);
  }

  let matched = 0;
  let total = 0;

  const cells = q.answer.map((expected) => {
    if (expected.given) return expected.cells.map(() => true);

    const label = normaliseLabel(expected.label);
    const byOrder = (scoredRows.get(label) ?? 0) > 1;
    const perCell = (row: { cells: (number | null)[] }) =>
      expected.cells.map((cell, i) => cellEquals(cell, row.cells[i]));

    let best: { index: number; flags: boolean[]; hits: number } | undefined;
    for (const row of responses) {
      if (used.has(row.index) || row.label !== label) continue;
      const flags = perCell(row);
      const hits = flags.filter((ok, i) => ok && expected.cells[i] !== null).length;
      if (!best || hits > best.hits) best = { index: row.index, flags, hits };
      if (byOrder) break;
    }

    const scored = expected.cells.filter((cell) => cell !== null).length;
    total += scored;
    if (!best) return expected.cells.map((cell) => cell === null);
    used.add(best.index);
    matched += best.hits;
    return best.flags.map((ok, i) => ok || expected.cells[i] === null);
  });

  const correct = total > 0 && matched === total;
  return {
    correct,
    score: total === 0 ? 0 : roundTo((q.marks * matched) / total, 2),
    maxScore: q.marks,
    cells,
  };
}

function markSet(q: SetQuestion, items: Response[]): MarkResult {
  let score = 0;
  let correct = true;
  q.items.forEach((item, i) => {
    const response = items[i];
    const result = response ? mark(item, response) : zero(item);
    score += result.score;
    correct = correct && result.correct;
  });
  return { correct, score: roundTo(score, 2), maxScore: maxScoreOf(q) };
}

function markLong(q: LongQuestion, tickedSteps: number[]): MarkResult {
  const maxScore = maxScoreOf(q);
  const ticked = new Set(tickedSteps.filter((i) => Number.isInteger(i) && i >= 0 && i < q.steps.length));
  let score = 0;
  for (const i of ticked) score += q.steps[i]?.marks ?? 0;
  score = roundTo(score, 2);
  return {
    correct: maxScore > 0 && score >= LONG_PASS_FRACTION * maxScore - EPSILON,
    score,
    maxScore,
  };
}

/**
 * Marks a response against a question. A response whose kind does not match the question
 * (other than timeout and skip, which score zero for every kind) scores zero.
 */
export function mark(q: Question, r: Response): MarkResult {
  switch (q.kind) {
    case 'mcq':
      return r.kind === 'mcq' ? markMcq(q, r.option) : zero(q);
    case 'tf':
      return r.kind === 'tf' ? markTf(q, r.value) : zero(q);
    case 'numeric':
      return r.kind === 'numeric' ? markNumeric(q, r.text) : zero(q);
    case 'entry':
      return r.kind === 'entry' ? markEntry(q, r.lines) : zero(q);
    case 'format':
      return r.kind === 'format' ? markFormat(q, r.rows) : zero(q);
    case 'set':
      return r.kind === 'set' ? markSet(q, r.items) : zero(q);
    case 'long':
      return r.kind === 'long' ? markLong(q, r.tickedSteps) : zero(q);
  }
}
