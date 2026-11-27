/**
 * A07 format templates: bank reconciliation statements from either book and either kind of balance,
 * the adjusted cash book, the statement that follows it, an exam-size statement and the two-part set
 * (adjusted cash book, then statement). Each `verify` reads the printed prompt back through A07.check.ts.
 */
import type { CommonError, FormatQuestion, FormatRow, SetQuestion, WorkingStep } from '@/content/types';
import { rich } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { expectedAcb, expectedBrs, readItems, readStart, sameRows } from './A07.check';
import {
  BRS_LABEL,
  DR_CR,
  PLUS_MINUS,
  SYNONYMS,
  WHY,
  acbRows,
  adjustedOf,
  adjustsCashBook,
  balanceLabel,
  bookName,
  brsRows,
  buildCase,
  buildFlipCase,
  casePrompt,
  dOf,
  mirrorLabel,
  other,
  startConvention,
  startSentence,
  itemsTable,
  type Book,
  type Case,
  type Item,
  type Mix,
} from './A07.model';
import { NOT_ADJUSTED, TOPIC, WHOLE, err, meta, rupees, statementDate, sumOf, type Body } from './A07.shared';

type FormatBody = Body<FormatQuestion>;

export const BRS_LAYOUT =
  'Enter each item in the Plus or the Minus column. The Total row shows both column totals; the last line shows the result (Plus total less Minus total): a favourable balance in the Plus column, an overdraft in the Minus column.';
const ACB_LAYOUT = 'Prepare only the bank column of the cash book, and enter only the items the cash book itself must record or correct.';
const FROM_ADJUSTED = 'Correct the cash book first for every item it must record or correct, then start the statement from that adjusted balance.';

const BRS_HINTS = [
  'For each item ask: which book has recorded it, and which has not yet (or recorded it wrongly)?',
  'Starting from the cash book, an item that makes the pass book higher goes in the Plus column; starting from the pass book, it goes in the Minus column.',
  'Plus total less Minus total gives the result; a negative result is an overdraft.',
];

const ALL_BRS_LABELS = [...new Set(Object.values(BRS_LABEL))];

// ---------------------------------------------------------------- body helpers

/** Accepted spellings for the labels the answer uses. */
function alternativesFor(rows: FormatRow[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of rows) {
    const alts = SYNONYMS[r.label];
    if (alts && r.given !== true) out[r.label] = alts;
  }
  return out;
}

/**
 * Assemble a format body; null unless every cell is a positive whole rupee. The labels offered are
 * every scored label plus the distractors that are not answer labels, shuffled.
 */
function formatBody(rng: Rng, p: Omit<FormatBody, 'labels' | 'alternatives'> & { distractors: string[] }): FormatBody | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && !(c > 0 && isWhole(c))))) return null;
  const needed = p.answer.filter((r) => r.given !== true).map((r) => r.label);
  const inAnswer = new Set(p.answer.map((r) => r.label.toLowerCase()));
  const labels = rng.shuffle([...new Set([...needed, ...p.distractors.filter((d) => !inAnswer.has(d.toLowerCase()))])]);
  const { distractors, ...rest } = p;
  void distractors;
  return { ...rest, labels, alternatives: alternativesFor(p.answer) };
}

/** A built format matches the expected rows, offers every scored label and keeps a key mistake on one of its rows. */
export function formatOk(q: Pick<FormatQuestion, 'answer' | 'labels' | 'columns' | 'errors'>, expected: FormatRow[]): boolean {
  const labels = new Set(q.answer.map((r) => r.label));
  return (
    sameRows(q.answer, expected) &&
    q.answer.every((r) => r.cells.length === q.columns.length) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => labels.has(e.value))
  );
}

const colName = (toPlus: boolean) => (toPlus ? 'Plus' : 'Minus');

/** Statement errors: the wrong column for each item, and the wrong kind of result; `key` picks the key one. */
function brsErrors(c: Pick<Case, 'book' | 'start'>, listed: Item[], rows: FormatRow[], key: 'result' | 'first' | 'timing'): CommonError<string>[] {
  const result = rows[rows.length - 1] as FormatRow;
  const favourable = result.cells[0] !== null;
  const out: CommonError<string>[] = [];
  const resultErr = err(
    result.label,
    favourable ? 'Showed the result as an overdraft.' : 'Treated the overdraft as a favourable balance.',
    favourable
      ? 'The Plus total exceeds the Minus total, so the result is a favourable balance.'
      : 'An overdraft is a minus figure: it starts in the Minus column, and a Minus total larger than the Plus total leaves an overdraft.',
  );
  const itemErrs = listed.map((it) => {
    const toPlus = c.book === 'cash' ? dOf(it) > 0 : dOf(it) < 0;
    const fromWhich = c.book === 'cash' ? 'starting from the cash book' : 'starting from the pass book';
    return err(it.label, `Put ${it.label.toLowerCase()} in the ${colName(!toPlus)} column.`, `${WHY[it.kind]} So, ${fromWhich}, it goes in the ${colName(toPlus)} column.`);
  });
  let keyAt = 0;
  if (key === 'timing') keyAt = Math.max(0, listed.findIndex((i) => i.kind.startsWith('issued') || i.kind.startsWith('deposited')));
  if (key === 'result') out.push({ ...resultErr, key: true }, ...itemErrs);
  else {
    itemErrs.forEach((e, i) => out.push(i === keyAt ? { ...e, key: true } : e));
    out.push(resultErr);
  }
  return out;
}

function brsWorking(rows: FormatRow[], startNote?: string): WorkingStep[] {
  const body = rows.slice(1, -2);
  const total = rows[rows.length - 2] as FormatRow;
  const result = rows[rows.length - 1] as FormatRow;
  const list = (side: 0 | 1) => body.filter((r) => r.cells[side] !== null).map((r) => `${r.label} ${rupees(r.cells[side] ?? 0)}`);
  const plusList = list(0);
  const minusList = list(1);
  const start = rows[0] as FormatRow;
  const P = total.cells[0] ?? 0;
  const M = total.cells[1] ?? 0;
  const steps: WorkingStep[] = [
    {
      title: 'Starting figure',
      text: `${start.label} ${rupees(start.cells[0] ?? start.cells[1] ?? 0)}, entered in the ${start.cells[0] !== null ? 'Plus' : 'Minus'} column.${startNote ? ` ${startNote}` : ''}`,
    },
    { title: 'Plus items', text: plusList.length > 0 ? plusList.join('; ') : 'None besides the starting figure.' },
    { title: 'Minus items', text: minusList.length > 0 ? minusList.join('; ') : 'None besides the starting figure.' },
    {
      title: 'Result',
      text: `${rupees(P)} - ${rupees(M)} = ${P >= M ? rupees(P - M) : `-${rupees(M - P)}`}: ${result.label.toLowerCase()} ${rupees(result.cells[0] ?? result.cells[1] ?? 0)}.`,
    },
  ];
  return steps;
}

/** Distractor labels for a statement: unused item labels and the other kind of result. */
function brsDistractors(rng: Rng, rows: FormatRow[], target: Book, extra: string[] = []): string[] {
  const used = new Set(rows.map((r) => r.label));
  const unused = rng.shuffle(ALL_BRS_LABELS.filter((l) => !used.has(l))).slice(0, 3);
  return [balanceLabel(target, true), balanceLabel(target, false), ...extra, ...unused];
}

// ---------------------------------------------------------------- statement from either book

interface BrsSpec {
  id: string;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  marks: number;
  version?: number;
  /** Fixed book and kind of balance, or drawn per seed. */
  book: Book | 'any';
  overdraft: boolean | 'any';
  mix: Mix;
  key: 'result' | 'first' | 'timing';
}

const brsTask = (rng: Rng, book: Book) => {
  const target = other(book);
  return rng.pick([
    `Prepare a bank reconciliation statement as at that date, starting from the ${book === 'cash' ? 'cash book' : 'pass book'} figure, to find the figure as per the ${target === 'cash' ? 'cash book' : 'pass book'}.`,
    `The ${target === 'cash' ? 'cash book' : 'pass book'} shows a different figure because of the items below. Starting from the ${book === 'cash' ? 'cash book' : 'pass book'}, prepare a bank reconciliation statement to arrive at it.`,
    `Using the items below, reconcile the ${book === 'cash' ? 'cash book' : 'pass book'} figure with the ${target === 'cash' ? 'cash book' : 'pass book'} by preparing a bank reconciliation statement.`,
  ]);
};

function brsTemplate(p: BrsSpec): Template<FormatQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'format', p.difficulty, p.marks, p.version ?? 1),
    generate(rng) {
      const book: Book = p.book === 'any' ? rng.pick(['cash', 'pass'] as const) : p.book;
      const overdraft = p.overdraft === 'any' ? rng.bool(0.4) : p.overdraft;
      const c = buildCase(rng, { book, overdraft, mix: p.mix });
      if (c === null) return null;
      const rows = brsRows({ book, start: c.start, items: c.items, startGiven: true });
      const target = other(book);
      const result = rows[rows.length - 1] as FormatRow;
      const key = p.key === 'result' || (p.key === 'first' && overdraft) ? 'result' : p.key;
      return formatBody(rng, {
        prompt: casePrompt(c, brsTask(rng, book)),
        conventions: [startConvention(c), NOT_ADJUSTED, BRS_LAYOUT, WHOLE],
        hints: BRS_HINTS,
        working: brsWorking(rows),
        explanation: `Each item is entered in the column that moves the ${bookName(book).toLowerCase()} figure towards the ${bookName(target).toLowerCase()} figure; the Plus total less the Minus total gives the ${result.label.toLowerCase()}, ${rupees(result.cells[0] ?? result.cells[1] ?? 0)}.`,
        title: `Bank Reconciliation Statement of ${c.firm.name} as at ${statementDate(c.y)}`,
        columns: PLUS_MINUS,
        answer: rows,
        distractors: brsDistractors(rng, rows, target),
        errors: brsErrors(c, c.items, rows, key),
      });
    },
    verify(q) {
      const s = readStart(q.prompt.text);
      const reads = readItems(q.prompt.tables?.[0]);
      if (s === null || reads === null) return false;
      if (p.book !== 'any' && s.book !== p.book) return false;
      return formatOk(q, expectedBrs(s.book, s.balance, reads, true));
    },
  };
}

export const formatBrsStarterTemplate = brsTemplate({
  id: 'A07.format-brs-starter',
  conceptId: 'c2',
  difficulty: 'easy',
  marks: 3,
  book: 'cash',
  overdraft: false,
  mix: { timing: [2, 2], bank: [1, 1], cbError: [0, 0], bankError: [0, 0], simpleTiming: true },
  key: 'timing',
});

export const formatBrsFromCashBookTemplate = brsTemplate({
  id: 'A07.format-brs-from-cash-book',
  conceptId: 'c2',
  difficulty: 'medium',
  marks: 5,
  book: 'cash',
  overdraft: false,
  mix: { timing: [1, 2], bank: [2, 2], cbError: [1, 1], bankError: [0, 1] },
  key: 'timing',
});

export const formatBrsFromPassBookTemplate = brsTemplate({
  id: 'A07.format-brs-from-pass-book',
  conceptId: 'c6',
  difficulty: 'medium',
  marks: 5,
  book: 'pass',
  overdraft: false,
  mix: { timing: [1, 2], bank: [2, 2], cbError: [1, 1], bankError: [0, 1] },
  key: 'timing',
});

export const formatBrsOverdraftPassBookTemplate = brsTemplate({
  id: 'A07.format-brs-overdraft-pass-book',
  conceptId: 'c5',
  difficulty: 'complex',
  marks: 6,
  book: 'pass',
  overdraft: true,
  mix: { timing: [2, 2], bank: [2, 3], cbError: [1, 1], bankError: [0, 1] },
  key: 'result',
});

export const formatBrsOverdraftCashBookTemplate = brsTemplate({
  id: 'A07.format-brs-overdraft-cash-book',
  conceptId: 'c5',
  difficulty: 'complex',
  marks: 6,
  book: 'cash',
  overdraft: true,
  mix: { timing: [2, 2], bank: [2, 3], cbError: [1, 1], bankError: [0, 1] },
  key: 'result',
});

export const formatBrsExamTemplate = brsTemplate({
  id: 'A07.format-brs-exam',
  conceptId: 'c6',
  difficulty: 'complex',
  marks: 10,
  book: 'any',
  overdraft: 'any',
  mix: { timing: [2, 2], bank: [3, 4], cbError: [2, 3], bankError: [1, 1] },
  key: 'first',
});

// ---------------------------------------------------------------- a statement whose result changes sign

export const formatBrsSignChangeTemplate: Template<FormatQuestion> = {
  ...meta('A07.format-brs-sign-change', 'c5', 'format', 'complex', 6),
  generate(rng) {
    const book: Book = rng.pick(['cash', 'pass'] as const);
    const c = buildFlipCase(rng, { book, mix: { timing: [2, 2], bank: [2, 3], cbError: [0, 1], bankError: [0, 1] } });
    if (c === null) return null;
    const rows = brsRows({ book, start: c.start, items: c.items, startGiven: true });
    const target = other(book);
    const result = rows[rows.length - 1] as FormatRow;
    const endsOverdraft = result.cells[1] !== null;
    const [, ...itemErrs] = brsErrors(c, c.items, rows, 'result');
    const keyErr = err(
      result.label,
      endsOverdraft ? 'Showed the result as a favourable balance because the starting balance was favourable.' : 'Showed the result as an overdraft because the starting balance was an overdraft.',
      endsOverdraft
        ? 'The Minus total exceeds the Plus total, so the result is an overdraft even though the starting balance was favourable.'
        : 'The Plus total exceeds the Minus total, so the result is a favourable balance even though the starting balance was an overdraft.',
      true,
    );
    const amount = rupees(result.cells[0] ?? result.cells[1] ?? 0);
    return formatBody(rng, {
      prompt: casePrompt(c, brsTask(rng, book)),
      conventions: [startConvention(c), NOT_ADJUSTED, BRS_LAYOUT, WHOLE],
      hints: [BRS_HINTS[0] as string, BRS_HINTS[1] as string, 'Read the result from the totals: it need not keep the sign of the starting figure.'],
      working: brsWorking(rows),
      explanation: `The ${endsOverdraft ? 'Minus' : 'Plus'} total is the larger, so the ${bookName(target).toLowerCase()} shows ${endsOverdraft ? 'an overdraft' : 'a favourable balance'} of ${amount} although the ${bookName(book).toLowerCase()} showed ${endsOverdraft ? 'a favourable balance' : 'an overdraft'}.`,
      title: `Bank Reconciliation Statement of ${c.firm.name} as at ${statementDate(c.y)}`,
      columns: PLUS_MINUS,
      answer: rows,
      distractors: brsDistractors(rng, rows, target),
      errors: [keyErr, ...itemErrs],
    });
  },
  verify(q) {
    const s = readStart(q.prompt.text);
    const reads = readItems(q.prompt.tables?.[0]);
    if (s === null || reads === null) return false;
    const expected = expectedBrs(s.book, s.balance, reads, true);
    const last = expected[expected.length - 1];
    const endsFavourable = last?.cells[0] !== null;
    return endsFavourable === s.balance < 0 && formatOk(q, expected);
  },
};

// ---------------------------------------------------------------- adjusted cash book, then the statement

const ADJ_MIX: Mix = { timing: [2, 2], bank: [2, 3], cbError: [1, 2], bankError: [0, 1] };
const SET_MIX: Mix = { timing: [2, 2], bank: [3, 3], cbError: [2, 2], bankError: [1, 1] };

function acbErrors(items: Item[]): CommonError<string>[] {
  const fixes = items.filter((i) => adjustsCashBook(i.kind));
  const out: CommonError<string>[] = [
    err('By Balance c/d', 'Entered the cheques not yet presented or not yet credited in the cash book.', 'Those are timing differences: the cash book recorded them correctly and the bank will catch up, so they appear only in the statement.', true),
  ];
  for (const it of fixes) {
    out.push(err(it.acb, `Entered ${it.acb.slice(3)} on the wrong side.`, `${WHY[it.kind]} The cash book is ${dOf(it) > 0 ? 'debited' : 'credited'} to put it right.`));
  }
  return out;
}

/** The adjusted cash book rows with the closing label of the right side; the key mistake points at whichever balance row closes it. */
function fixKeyLabel(errors: CommonError<string>[], rows: FormatRow[]): CommonError<string>[] {
  const closing = rows[rows.length - 2]?.label ?? 'By Balance c/d';
  return errors.map((e) => (e.value === 'By Balance c/d' ? { ...e, value: closing } : e));
}

function acbDistractors(rng: Rng, rows: FormatRow[]): string[] {
  const mirrors = rng.shuffle(rows.filter((r) => r.given !== true && r.subtotal !== true && !/Balance c\/d/.test(r.label)).map((r) => mirrorLabel(r.label))).slice(0, 2);
  const timing = rng.shuffle(['By Cheques issued but not presented', 'To Cheques deposited but not credited', 'By Wrong debit by the bank', 'To Wrong credit by the bank']).slice(0, 2);
  return [...mirrors, ...timing];
}

function acbBody(rng: Rng, c: Case, prompt: FormatBody['prompt'], withHints: boolean): FormatBody | null {
  const rows = acbRows(c.start, c.items);
  const closing = rows[rows.length - 2] as FormatRow;
  const adj = adjustedOf(c);
  return formatBody(rng, {
    prompt,
    conventions: [startConvention(c, true), ACB_LAYOUT, WHOLE],
    hints: withHints
      ? [
          'Only items the cash book has missed or got wrong go in: bank charges, interest, direct deposits, dishonours, standing instructions and the cash book’s own errors.',
          'Cheques not yet presented or credited, and the bank’s own mistakes, stay out.',
          'An item that raises the bank balance is debited; one that lowers it is credited.',
        ]
      : [],
    working: withHints
      ? [
          {
            title: 'Items entered',
            text: rows
              .filter((r) => r.given !== true && r.subtotal !== true && r !== closing)
              .map((r) => `${r.label} ${rupees(r.cells[0] ?? r.cells[1] ?? 0)}`)
              .join('; '),
          },
          { title: 'Adjusted balance', text: `${adj >= 0 ? 'Debit' : 'Credit'} balance carried down: ${rupees(Math.abs(adj))}, ${adj >= 0 ? 'favourable' : 'an overdraft'}.` },
        ]
      : [],
    explanation: `After the items the cash book had missed or got wrong are entered, the bank column closes with ${adj >= 0 ? 'a favourable balance' : 'an overdraft'} of ${rupees(Math.abs(adj))}.`,
    title: `Adjusted Cash Book (bank column) of ${c.firm.name} as at ${statementDate(c.y)}`,
    columns: DR_CR,
    answer: rows,
    distractors: acbDistractors(rng, rows),
    errors: fixKeyLabel(acbErrors(c.items), rows),
  });
}

function afterAdjustmentBody(rng: Rng, c: Case, prompt: FormatBody['prompt'], withHints: boolean): FormatBody | null {
  const adj = adjustedOf(c);
  const listed = c.items.filter((i) => !adjustsCashBook(i.kind));
  const rows = brsRows({ book: 'cash', start: adj, items: listed, startGiven: false, adjusted: true });
  const result = rows[rows.length - 1] as FormatRow;
  const errors = brsErrors({ book: 'cash', start: adj }, listed, rows, 'timing');
  const corrected = c.items.filter((i) => adjustsCashBook(i.kind));
  const extra = corrected.length > 0 ? [err(rows[0]?.label ?? '', 'Started from the cash book balance before its corrections.', 'The items the cash book records or corrects change its balance first; the statement then starts from the adjusted figure.')] : [];
  return formatBody(rng, {
    prompt,
    conventions: [startConvention(c, true), FROM_ADJUSTED, BRS_LAYOUT, WHOLE],
    hints: withHints
      ? [
          'Work out the adjusted cash book balance first: it is the starting figure.',
          'Only the timing differences and the bank’s own errors are left for the statement.',
          'Plus total less Minus total gives the pass book figure.',
        ]
      : [],
    working: withHints ? brsWorking(rows, `It is the cash book balance after the ${corrected.length} items the cash book must record or correct.`) : [],
    explanation: `The adjusted balance of ${rupees(Math.abs(adj))} is reconciled with the pass book through the timing differences and the bank’s errors only, giving the ${result.label.toLowerCase()}, ${rupees(result.cells[0] ?? result.cells[1] ?? 0)}.`,
    title: `Bank Reconciliation Statement of ${c.firm.name} as at ${statementDate(c.y)}`,
    columns: PLUS_MINUS,
    answer: rows,
    distractors: brsDistractors(rng, rows, 'pass', [...corrected.map((i) => i.label).slice(0, 2), balanceLabel('cash', adj >= 0)]),
    errors: [...errors, ...extra],
  });
}

export const formatAdjustedCashBookTemplate: Template<FormatQuestion> = {
  ...meta('A07.format-adjusted-cash-book', 'c7', 'format', 'medium', 5),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: rng.bool(0.3), mix: ADJ_MIX, adjusted: true });
    if (c === null) return null;
    const task = rng.pick([
      'Prepare the adjusted cash book (bank column) to find the correct cash book balance.',
      'Before reconciling with the pass book, bring the cash book up to date: prepare the adjusted cash book (bank column).',
    ]);
    return acbBody(rng, c, casePrompt(c, task), true);
  },
  verify(q) {
    const s = readStart(q.prompt.text);
    const reads = readItems(q.prompt.tables?.[0]);
    if (s === null || reads === null || s.book !== 'cash') return false;
    return formatOk(q, expectedAcb(s.balance, reads));
  },
};

export const formatBrsAfterAdjustmentTemplate: Template<FormatQuestion> = {
  ...meta('A07.format-brs-after-adjustment', 'c7', 'format', 'complex', 5),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: rng.bool(0.3), mix: ADJ_MIX, adjusted: true });
    if (c === null) return null;
    const task = rng.pick([
      'Correct the cash book balance for the items it must record or correct, then prepare a bank reconciliation statement starting from the adjusted balance to find the figure as per the pass book. Show only the statement.',
      'The accountant first adjusts the cash book and then reconciles the adjusted balance with the pass book. Prepare that bank reconciliation statement.',
    ]);
    return afterAdjustmentBody(rng, c, casePrompt(c, task), true);
  },
  verify(q) {
    const s = readStart(q.prompt.text);
    const reads = readItems(q.prompt.tables?.[0]);
    if (s === null || reads === null || s.book !== 'cash') return false;
    const adj = reads.reduce((a, r) => a + (r.truth - r.cb), s.balance);
    return formatOk(q, expectedBrs('cash', adj, reads, false, true));
  },
};

export const setAdjustedThenBrsTemplate: Template<SetQuestion> = {
  ...meta('A07.set-adjusted-cash-book-and-brs', 'c7', 'set', 'complex', 10),
  generate(rng, ctx) {
    const c = buildCase(rng, { book: 'cash', overdraft: rng.bool(0.3), mix: SET_MIX, adjusted: true });
    if (c === null) return null;
    const date = statementDate(c.y);
    const intro = rng.pick([
      `The pass book of ${c.firm.name}, ${c.firm.city}, does not agree with the cash book because of the items below.`,
      `${c.firm.name} received its pass book and found the items below.`,
    ]);
    const parts = [
      acbBody(rng, c, rich(`(a) Prepare the adjusted cash book (bank column) as at ${date}.`), false),
      afterAdjustmentBody(rng, c, rich(`(b) Starting from the adjusted cash book balance, prepare the bank reconciliation statement as at ${date}.`), false),
    ];
    if (parts.some((x) => x === null)) return null;
    const marks = [5, 5];
    const items = (parts as FormatBody[]).map((b, i) => ({
      ...b,
      id: `gen:A07.set-adjusted-cash-book-and-brs:1:${ctx.seed}#${i + 1}`,
      templateId: 'A07.set-adjusted-cash-book-and-brs',
      topicId: TOPIC,
      conceptId: 'c7',
      kind: 'format' as const,
      difficulty: 'complex' as const,
      marks: marks[i] ?? 5,
    }));
    const adj = adjustedOf(c);
    const brs = items[1]?.answer ?? [];
    const result = brs[brs.length - 1];
    return {
      prompt: rich(`${startSentence(c)} ${intro} Prepare (a) the adjusted cash book (bank column) and (b) the bank reconciliation statement as at ${date}.`, [itemsTable(c.items)]),
      conventions: [startConvention(c, true), NOT_ADJUSTED, WHOLE],
      hints: [
        'Sort the items first: which does the cash book itself record or correct, and which stay for the statement?',
        'The adjusted cash book balance is the starting figure of the statement.',
        'Only timing differences and the bank’s own errors appear in the statement.',
      ],
      working: [
        { title: 'Adjusted cash book', text: `Corrected items: ${c.items.filter((i) => adjustsCashBook(i.kind)).map((i) => `${i.acb} ${rupees(i.amount)}`).join('; ')}. Adjusted balance ${rupees(Math.abs(adj))} (${adj >= 0 ? 'favourable' : 'overdraft'}).` },
        { title: 'Statement', text: `Items left: ${c.items.filter((i) => !adjustsCashBook(i.kind)).map((i) => `${i.label} ${rupees(i.amount)}`).join('; ')}. Result: ${(result?.label ?? '').toLowerCase()} ${rupees(result?.cells[0] ?? result?.cells[1] ?? 0)}.` },
      ],
      explanation: `The cash book is first brought up to date (adjusted balance ${rupees(Math.abs(adj))}); the statement then needs only the timing differences and the bank’s errors to reach the pass book figure.`,
      items,
    };
  },
  verify(q) {
    const s = readStart(q.prompt.text);
    const reads = readItems(q.prompt.tables?.[0]);
    if (s === null || reads === null || s.book !== 'cash') return false;
    const [a, b] = q.items;
    if (q.items.length !== 2 || a?.kind !== 'format' || b?.kind !== 'format') return false;
    const adj = reads.reduce((acc, r) => acc + (r.truth - r.cb), s.balance);
    return formatOk(a, expectedAcb(s.balance, reads)) && formatOk(b, expectedBrs('cash', adj, reads, false, true)) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

export const formatTemplates: Template[] = [
  formatBrsStarterTemplate,
  formatBrsFromCashBookTemplate,
  formatBrsFromPassBookTemplate,
  formatBrsOverdraftPassBookTemplate,
  formatBrsOverdraftCashBookTemplate,
  formatBrsExamTemplate,
  formatBrsSignChangeTemplate,
  formatAdjustedCashBookTemplate,
  formatBrsAfterAdjustmentTemplate,
  setAdjustedThenBrsTemplate,
];
