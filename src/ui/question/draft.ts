import type {
  EntryLine,
  FormatQuestion,
  NumericQuestion,
  NumericUnit,
  OptionId,
  Question,
  Response,
  SetQuestion,
} from '@/content/types';
import { parseNumber, parseRatio } from '@/play/parse';

/**
 * What the learner has typed or picked so far for one question, before it is submitted. Inputs are
 * controlled: they show a draft and report a new one; `toResponse` turns a draft into a Response.
 */
export type Draft =
  | { kind: 'mcq'; option: OptionId | null }
  | { kind: 'tf'; value: boolean | null }
  | { kind: 'numeric'; text: string }
  | { kind: 'entry'; lines: EntryDraftLine[]; nextKey: number }
  | { kind: 'format'; rows: FormatDraftRow[]; nextKey: number }
  | { kind: 'set'; items: Draft[] }
  | { kind: 'long'; revealed: boolean; ticked: number[] };

export interface EntryDraftLine {
  key: number;
  account: string;
  side: 'dr' | 'cr';
  amount: string;
}

export interface FormatDraftRow {
  key: number;
  label: string;
  cells: string[];
  /** Printed in the question: shown pre-filled and read-only. */
  given: boolean;
}

export type DraftOf<K extends Draft['kind']> = Extract<Draft, { kind: K }>;

export type DraftCheck =
  | { status: 'ready'; response: Response }
  | { status: 'incomplete' }
  | { status: 'invalid'; message: string };

const NUMBER_EXAMPLE = 'Enter a number, for example 1,20,000 or 12.5.';
const RATIO_EXAMPLE = 'Enter a ratio, for example 3:2.';

export function emptyEntryLine(key: number, side: 'dr' | 'cr'): EntryDraftLine {
  return { key, account: '', side, amount: '' };
}

/** Amounts as the learner would type them (no grouping) so a given row reads like the others. */
function cellText(cell: number | null): string {
  return cell === null ? '' : String(cell);
}

function emptyFormat(q: FormatQuestion): DraftOf<'format'> {
  // One row per answer row, in its place: given rows printed, the rest blank for the learner.
  const rows = q.answer.map((row, key) =>
    row.given
      ? { key, label: row.label, cells: row.cells.map(cellText), given: true }
      : { key, label: '', cells: q.columns.map(() => ''), given: false },
  );
  return { kind: 'format', rows, nextKey: rows.length };
}

export function emptyDraft(q: Question): Draft {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: null };
    case 'tf':
      return { kind: 'tf', value: null };
    case 'numeric':
      return { kind: 'numeric', text: '' };
    case 'entry':
      return { kind: 'entry', lines: [emptyEntryLine(0, 'dr'), emptyEntryLine(1, 'cr')], nextKey: 2 };
    case 'format':
      return emptyFormat(q);
    case 'set':
      return { kind: 'set', items: q.items.map(emptyDraft) };
    case 'long':
      return { kind: 'long', revealed: false, ticked: [] };
  }
}

/** The typed value as a number (a ratio as its quotient), or null when it does not parse. */
export function parseNumeric(unit: NumericUnit, text: string): number | null {
  if (unit === 'ratio') {
    const ratio = parseRatio(text);
    return ratio ? ratio[0] / ratio[1] : null;
  }
  return parseNumber(text);
}

/** Groups the whole part the Indian way and keeps the decimals as typed: 120000.5 → 1,20,000.5. */
export function groupIndian(n: number): string {
  const [whole = '0', fraction] = String(Math.abs(n)).split('.');
  const head = whole.length <= 3 ? whole : `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${whole.slice(-3)}`;
  const body = fraction === undefined ? head : `${head}.${fraction}`;
  return n < 0 ? `-${body}` : body;
}

const UNIT_WORD: Partial<Record<NumericUnit, [string, string]>> = {
  years: ['year', 'years'],
  months: ['month', 'months'],
};

/** How a parsed value reads back to the learner, e.g. "₹ 1,20,000", "12.5%", "3 : 2", "4 years". */
export function numericPreview(q: Pick<NumericQuestion, 'unit'>, text: string): string | null {
  if (q.unit === 'ratio') {
    const ratio = parseRatio(text);
    return ratio ? `${groupIndian(ratio[0])} : ${groupIndian(ratio[1])}` : null;
  }
  const n = parseNumber(text);
  if (n === null) return null;
  switch (q.unit) {
    case 'rupees':
      return n < 0 ? `-₹ ${groupIndian(-n)}` : `₹ ${groupIndian(n)}`;
    case 'percent':
      return `${groupIndian(n)}%`;
    case 'years':
    case 'months': {
      const [one, many] = UNIT_WORD[q.unit] as [string, string];
      return `${groupIndian(n)} ${n === 1 ? one : many}`;
    }
    default:
      return groupIndian(n);
  }
}

/** Why an entry line cannot be used yet, or null when it is fine (or wholly blank, so ignored). */
export function entryLineIssue(line: EntryDraftLine): string | null {
  const blank = line.account === '' && line.amount.trim() === '';
  if (blank) return null;
  if (line.account === '') return 'Choose an account.';
  if (line.amount.trim() === '') return 'Enter an amount.';
  const amount = parseNumber(line.amount);
  if (amount === null) return NUMBER_EXAMPLE;
  if (amount <= 0) return 'Enter an amount above zero.';
  return null;
}

/** Debit and credit totals of the lines whose amounts parse. */
export function entryTotals(lines: EntryDraftLine[]): { dr: number; cr: number } {
  let dr = 0;
  let cr = 0;
  for (const line of lines) {
    const amount = parseNumber(line.amount);
    if (amount === null || amount <= 0) continue;
    if (line.side === 'dr') dr += amount;
    else cr += amount;
  }
  return { dr, cr };
}

/** Why a format cell cannot be used, or null. */
export function formatCellIssue(text: string): string | null {
  return text.trim() === '' || parseNumber(text) !== null ? null : NUMBER_EXAMPLE;
}

function checkEntry(lines: EntryDraftLine[]): DraftCheck {
  const used = lines.filter((l) => l.account !== '' || l.amount.trim() !== '');
  if (used.length === 0) return { status: 'incomplete' };
  if (used.some((l) => entryLineIssue(l) !== null)) {
    return { status: 'invalid', message: 'Every line needs an account and an amount. Remove lines you do not need.' };
  }
  const out: EntryLine[] = used.map((l) => ({ account: l.account, side: l.side, amount: parseNumber(l.amount) as number }));
  return { status: 'ready', response: { kind: 'entry', lines: out } };
}

function checkFormat(q: FormatQuestion, rows: FormatDraftRow[]): DraftCheck {
  let typed = false;
  const out: { label: string; cells: (number | null)[] }[] = [];
  for (const row of rows) {
    const cells = row.cells.map((text) => (text.trim() === '' ? null : parseNumber(text)));
    if (row.given) {
      out.push({ label: row.label, cells });
      continue;
    }
    const hasAmount = row.cells.some((text) => text.trim() !== '');
    if (row.label === '' && !hasAmount) continue;
    typed = true;
    if (row.cells.some((text) => formatCellIssue(text) !== null)) {
      return { status: 'invalid', message: 'Some amounts are not numbers. Fix the cells marked in the table.' };
    }
    if (row.label === '') return { status: 'invalid', message: 'Choose the particulars for every row that has an amount.' };
    out.push({ label: row.label, cells: q.columns.map((_, i) => cells[i] ?? null) });
  }
  return typed ? { status: 'ready', response: { kind: 'format', rows: out } } : { status: 'incomplete' };
}

/**
 * Turns a draft into a response. `incomplete`: nothing to submit yet; `invalid`: something typed
 * cannot be read (the message says what to fix). A set is ready once any part is answered and
 * none is invalid; unanswered parts are submitted as skipped and score zero.
 */
export function toResponse(q: Question, d: Draft): DraftCheck {
  if (q.kind !== d.kind) return { status: 'incomplete' };
  switch (d.kind) {
    case 'mcq':
      return d.option === null ? { status: 'incomplete' } : { status: 'ready', response: { kind: 'mcq', option: d.option } };
    case 'tf':
      return d.value === null ? { status: 'incomplete' } : { status: 'ready', response: { kind: 'tf', value: d.value } };
    case 'numeric': {
      if (d.text.trim() === '') return { status: 'incomplete' };
      const unit = (q as NumericQuestion).unit;
      if (parseNumeric(unit, d.text) === null) return { status: 'invalid', message: unit === 'ratio' ? RATIO_EXAMPLE : NUMBER_EXAMPLE };
      return { status: 'ready', response: { kind: 'numeric', text: d.text.trim() } };
    }
    case 'entry':
      return checkEntry(d.lines);
    case 'format':
      return checkFormat(q as FormatQuestion, d.rows);
    case 'long':
      return d.revealed ? { status: 'ready', response: { kind: 'long', tickedSteps: [...d.ticked].sort((a, b) => a - b) } } : { status: 'incomplete' };
    case 'set': {
      if (q.kind !== 'set') return { status: 'incomplete' };
      const items: Response[] = [];
      let answered = 0;
      for (const [i, item] of q.items.entries()) {
        const check = toResponse(item, d.items[i] ?? emptyDraft(item));
        if (check.status === 'invalid') return { status: 'invalid', message: `Part (${partLetter(i)}): ${check.message}` };
        if (check.status === 'ready') {
          answered += 1;
          items.push(check.response);
        } else {
          items.push({ kind: 'skip' });
        }
      }
      return answered === 0 ? { status: 'incomplete' } : { status: 'ready', response: { kind: 'set', items } };
    }
  }
}

/** Parts of a set not answered yet. */
export function unansweredParts(q: Question, d: Draft): string[] {
  if (q.kind !== 'set' || d.kind !== 'set') return [];
  return q.items.flatMap((item, i) => (toResponse(item, d.items[i] ?? emptyDraft(item)).status === 'incomplete' ? [partLetter(i)] : []));
}

/** a, b, c, … */
export function partLetter(i: number): string {
  return String.fromCharCode(97 + i);
}

/** What a part of a set must state itself: its conventions the set does not already show above the parts. */
export function partConventions(set: SetQuestion, item: SetQuestion['items'][number]): string[] {
  return item.conventions.filter((c) => !set.conventions.includes(c));
}
