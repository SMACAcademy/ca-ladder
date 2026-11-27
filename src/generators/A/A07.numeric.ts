/**
 * A07 numeric templates (one typed balance) and multiple-choice templates whose options are balances
 * built from named slips. Each `verify` reads the printed start and items back through A07.check.ts.
 */
import type { CommonError, McqQuestion, NumericQuestion, WorkingStep } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { adjustedBalance, gap, otherBalance, readItems, readStart, type Read } from './A07.check';
import {
  EFFECT,
  POOLS,
  WHY,
  adjustedOf,
  adjustsCashBook,
  bookName,
  buildCase,
  buildFlipCase,
  casePrompt,
  dOf,
  itemsTable,
  makeItemRetry,
  other,
  pickStart,
  startConvention,
  startSentence,
  targetOf,
  type Book,
  type Case,
  type Category,
  type Item,
  type ItemKind,
  type Mix,
} from './A07.model';
import { NOT_ADJUSTED, WHOLE, WHOLE_ANSWER, aBalanceText, balanceText, capital, err, meta, near, numericBody, pickFirm, pickYear, rupees, rupeesIn, sumOf } from './A07.shared';


/** Sum of d over items of the given categories. */
const sumCat = (items: Item[], cats: Category[]) => sumOf(items.filter((i) => cats.includes(EFFECT[i.kind].cat)).map(dOf));
/** The figure in the other book when the items of `cats` move it by `sign` (1 as they should, -1 reversed, 0 left out). */
function slipTarget(c: Case, signs: Partial<Record<Category, number>>): number {
  const dir = c.book === 'cash' ? 1 : -1;
  const s = sumOf(c.items.map((i) => (signs[EFFECT[i.kind].cat] ?? 1) * dOf(i)));
  return c.start + dir * s;
}

/** Why each timing item in the case moves the pass book the way it does (the why of a timing-reversal slip). */
const timingWhy = (items: Item[]) =>
  items
    .filter((i) => EFFECT[i.kind].cat === 'timing')
    .map((i) => WHY[i.kind])
    .join(' ');

function itemWorking(c: Case, items: Item[]): WorkingStep[] {
  const dir = c.book === 'cash' ? 1 : -1;
  const lines = items.map((i) => `${i.label}: ${dir * dOf(i) > 0 ? 'add' : 'deduct'} ${rupees(i.amount)}`);
  return [
    { title: 'Starting figure', text: `${capital(bookName(c.book).toLowerCase())}: ${balanceText(c.start)}.` },
    { title: 'Items', text: lines.join('; ') },
  ];
}

const VERIFY_NUM = (q: NumericQuestion, want: number | null) =>
  want !== null && near(q.answer, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));

function readCase(q: { prompt: { text: string; tables?: { head: string[]; rows: string[][] }[] } }): { book: Book; balance: number; reads: Read[] } | null {
  const s = readStart(q.prompt.text);
  const reads = readItems(q.prompt.tables?.[0]);
  return s === null || reads === null ? null : { ...s, reads };
}

const NUM_HINTS_CB = [
  'Ask of each item: has the bank recorded it, the cash book, or both?',
  'Starting from the cash book, add what makes the pass book higher and deduct what makes it lower.',
];

// ---------------------------------------------------------------- the other book's balance

export const passBookFromCashBookTemplate: Template<NumericQuestion> = {
  ...meta('A07.pass-book-from-cash-book', 'c2', 'numeric', 'easy', 2, 2),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: false, mix: { timing: [1, 2], bank: [1, 2], cbError: [0, 0], bankError: [0, 0], simpleTiming: true } });
    if (c === null) return null;
    const pb = targetOf(c);
    const task = rng.pick(['What is the balance as per the pass book on that date?', 'Find the balance shown by the pass book on that date.']);
    return numericBody({
      prompt: casePrompt(c, task),
      conventions: [startConvention(c), NOT_ADJUSTED, WHOLE_ANSWER],
      hints: NUM_HINTS_CB,
      working: [...itemWorking(c, c.items), { title: 'Pass book', text: `${rupees(c.start)} ${sumOf(c.items.map(dOf)) >= 0 ? '+' : '-'} ${rupees(Math.abs(sumOf(c.items.map(dOf))))} = ${rupees(pb)}` }],
      explanation: `Adding the items that make the pass book higher and deducting those that make it lower turns the cash book balance of ${rupees(c.start)} into the pass book balance of ${rupees(pb)}.`,
      answer: pb,
      errors: [
        err(slipTarget(c, { timing: -1, bank: -1 }), 'Added and deducted every item the wrong way round.', 'Starting from the cash book, cheques not yet presented and bank credits are added; cheques not yet credited and bank debits are deducted.', true),
        err(slipTarget(c, { bank: 0 }), 'Left out the items found only in the pass book.', 'Charges, interest, direct deposits and dishonours are exactly what make the pass book differ; each must be adjusted.'),
        err(slipTarget(c, { timing: 0 }), 'Left out the cheques not yet presented or not yet credited.', 'The cash book has recorded them but the bank has not yet, so they explain part of the difference.'),
        err(slipTarget(c, { timing: -1 }), 'Reversed only the cheques not yet presented or credited.', timingWhy(c.items)),
        err(slipTarget(c, { bank: -1 }), 'Reversed only the items recorded by the bank.', 'A bank credit raises the pass book balance and a bank debit lowers it.'),
      ],
    });
  },
  verify(q) {
    const r = readCase(q);
    return VERIFY_NUM(q, r && r.book === 'cash' ? otherBalance('cash', r.balance, r.reads) : null);
  },
};

const ERROR_MIX: Mix = { timing: [1, 2], bank: [1, 2], cbError: [1, 1], bankError: [0, 1] };

export const cashBookFromPassBookTemplate: Template<NumericQuestion> = {
  ...meta('A07.cash-book-from-pass-book', 'c6', 'numeric', 'medium', 3),
  generate(rng) {
    const c = buildCase(rng, { book: 'pass', overdraft: false, mix: ERROR_MIX });
    if (c === null) return null;
    const cb = targetOf(c);
    const task = rng.pick(['What is the balance as per the cash book on that date?', 'Starting from the pass book, find the cash book (bank column) balance on that date.']);
    return numericBody({
      prompt: casePrompt(c, task),
      conventions: [startConvention(c), NOT_ADJUSTED, WHOLE_ANSWER],
      hints: ['Starting from the pass book every direction is the opposite of a cash-book start.', 'An item that makes the pass book higher than the cash book is deducted.'],
      working: [...itemWorking(c, c.items), { title: 'Cash book', text: `${rupees(c.start)} ${sumOf(c.items.map(dOf)) <= 0 ? '+' : '-'} ${rupees(Math.abs(sumOf(c.items.map(dOf))))} = ${rupees(cb)}` }],
      explanation: `From the pass book the items work the other way: what made the pass book higher is deducted, what made it lower is added, giving a cash book balance of ${rupees(cb)}.`,
      answer: cb,
      errors: [
        err(c.start + sumOf(c.items.map(dOf)), 'Used the directions of a cash-book start.', 'Starting from the pass book, every item moves the other way: cheques not yet presented are deducted, cheques not yet credited are added.', true),
        err(slipTarget(c, { cbError: 0, bankError: 0 }), 'Left out the errors.', 'An error in either book is part of the difference and must be adjusted.'),
        err(slipTarget(c, { timing: 0 }), 'Left out the cheques not yet presented or not yet credited.', 'They are timing differences that explain part of the gap.'),
        err(slipTarget(c, { cbError: -1, bankError: -1 }), 'Reversed the errors.', 'Ask whether each error made the cash book too high or too low before choosing its direction.'),
      ],
    });
  },
  verify(q) {
    const r = readCase(q);
    return VERIFY_NUM(q, r && r.book === 'pass' ? otherBalance('pass', r.balance, r.reads) : null);
  },
};

export const overdraftPassBookTemplate: Template<NumericQuestion> = {
  ...meta('A07.overdraft-pass-book', 'c5', 'numeric', 'medium', 3, 2),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: true, mix: { timing: [1, 2], bank: [1, 2], cbError: [0, 0], bankError: [0, 0] } });
    if (c === null) return null;
    const od = -targetOf(c);
    const S = -c.start;
    const s = sumOf(c.items.map(dOf));
    const task = rng.pick(['What is the overdraft as per the pass book on that date?', 'Find the debit balance (overdraft) shown by the pass book on that date.']);
    return numericBody({
      prompt: casePrompt(c, task),
      conventions: [startConvention(c), NOT_ADJUSTED, 'Give the overdraft as a positive amount in whole rupees.'],
      hints: ['Treat the overdraft as a minus balance.', 'An item that raises the pass book balance makes the overdraft smaller.'],
      working: [...itemWorking(c, c.items), { title: 'Pass book', text: `-${rupees(S)} ${s >= 0 ? '+' : '-'} ${rupees(Math.abs(s))} = -${rupees(od)}, an overdraft of ${rupees(od)}` }],
      explanation: `An overdraft is a minus balance: items that make the pass book higher reduce it and items that make it lower increase it, leaving an overdraft of ${rupees(od)}.`,
      answer: od,
      errors: [
        err(S + s, 'Worked the overdraft as if it were a favourable balance.', 'With an overdraft, an item that raises the pass book balance reduces the overdraft, so every direction flips.', true),
        err(S - sumCat(c.items, ['timing']), 'Left out the items found only in the pass book.', 'Bank charges, interest and direct entries must all be adjusted.'),
        err(S - sumCat(c.items, ['bank']), 'Left out the cheques not yet presented or not yet credited.', 'They are part of the difference even though the bank will record them soon.'),
        err(S + sumCat(c.items, ['timing']) - sumCat(c.items, ['bank']), 'Reversed only the cheques not yet presented or credited.', timingWhy(c.items)),
      ],
    });
  },
  verify(q) {
    const r = readCase(q);
    const want = r && r.book === 'cash' && r.balance < 0 ? -otherBalance('cash', r.balance, r.reads) : null;
    return VERIFY_NUM(q, want);
  },
};

export const overdraftCashBookTemplate: Template<NumericQuestion> = {
  ...meta('A07.overdraft-cash-book', 'c5', 'numeric', 'complex', 4),
  generate(rng) {
    const c = buildCase(rng, { book: 'pass', overdraft: true, mix: { timing: [1, 2], bank: [1, 2], cbError: [1, 1], bankError: [0, 1] } });
    if (c === null) return null;
    const od = -targetOf(c);
    const S = -c.start;
    const s = sumOf(c.items.map(dOf));
    const task = rng.pick(['What is the overdraft as per the cash book on that date?', 'Starting from the pass book, find the credit balance (overdraft) in the bank column of the cash book.']);
    return numericBody({
      prompt: casePrompt(c, task),
      conventions: [startConvention(c), NOT_ADJUSTED, 'Give the overdraft as a positive amount in whole rupees.'],
      hints: ['Treat the overdraft as a minus balance and start from the pass book.', 'Whatever made the pass book higher than the cash book is deducted, so it deepens the overdraft.', 'Errors in either book are adjusted too.'],
      working: [...itemWorking(c, c.items), { title: 'Cash book', text: `-${rupees(S)} ${s <= 0 ? '+' : '-'} ${rupees(Math.abs(s))} = -${rupees(od)}, an overdraft of ${rupees(od)}` }],
      explanation: `Starting from the pass book overdraft of ${rupees(S)}, every item works against the pass book's side, giving a cash book overdraft of ${rupees(od)}.`,
      answer: od,
      errors: [
        err(S - s, 'Worked the overdraft as if it were a favourable balance.', 'An overdraft is a minus figure; an item deducted from a favourable balance increases an overdraft.', true),
        err(S + s - sumCat(c.items, ['cbError', 'bankError']), 'Left out the errors.', 'Errors in either book are part of the difference.'),
        err(S + s - sumCat(c.items, ['timing']), 'Left out the cheques not yet presented or not yet credited.', 'They explain part of the gap until the bank records them.'),
        err(S + s - 2 * sumCat(c.items, ['cbError', 'bankError']), 'Reversed the errors.', 'Check which balance each error made too high before choosing its direction.'),
      ],
    });
  },
  verify(q) {
    const r = readCase(q);
    const want = r && r.book === 'pass' && r.balance < 0 ? -otherBalance('pass', r.balance, r.reads) : null;
    return VERIFY_NUM(q, want);
  },
};

// ---------------------------------------------------------------- the adjusted cash book balance

export const adjustedBalanceTemplate: Template<NumericQuestion> = {
  ...meta('A07.adjusted-cash-book-balance', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: false, mix: { timing: [2, 2], bank: [2, 3], cbError: [1, 1], bankError: [0, 1] }, adjusted: true });
    if (c === null) return null;
    const adj = adjustedOf(c);
    const fixes = c.items.filter((i) => adjustsCashBook(i.kind));
    const task = rng.pick(['What is the adjusted cash book balance after the cash book is brought up to date?', 'Find the correct cash book (bank column) balance after the cash book itself is adjusted.']);
    return numericBody({
      prompt: casePrompt(c, task),
      conventions: [startConvention(c), 'The cash book is adjusted only for the items it must itself record or correct.', WHOLE_ANSWER],
      hints: ['Leave out cheques not yet presented or credited, and the bank’s own mistakes.', 'Bank credits and cash book errors that understated the balance are added; bank debits and errors that overstated it are deducted.'],
      working: [
        { title: 'Items the cash book records or corrects', text: fixes.map((i) => `${i.label}: ${dOf(i) > 0 ? 'add' : 'deduct'} ${rupees(i.amount)}`).join('; ') },
        { title: 'Adjusted balance', text: `${rupees(c.start)} ${adj >= c.start ? '+' : '-'} ${rupees(Math.abs(adj - c.start))} = ${rupees(adj)}` },
      ],
      explanation: `Only the items the cash book had missed or got wrong change it, so the adjusted balance is ${rupees(adj)}; the timing differences and the bank’s errors are left for the statement.`,
      answer: adj,
      errors: [
        err(slipTarget(c, {}), 'Adjusted the cash book for every item, arriving at the pass book balance.', 'Cheques not yet presented or credited were recorded correctly in the cash book, and the bank’s own errors are corrected by the bank.', true),
        err(c.start + sumCat(c.items, ['bank', 'cbError', 'bankError']), 'Corrected the bank’s error in the cash book.', 'A mistake made by the bank is put right by the bank, not by an entry in the cash book.'),
        err(c.start + sumCat(c.items, ['bank']), 'Left out the cash book’s own errors.', 'Errors made in the cash book are corrected in the cash book.'),
        err(c.start - sumCat(c.items, ['bank', 'cbError']), 'Entered the corrections on the wrong side.', 'A bank credit is debited in the cash book (added); a bank debit is credited (deducted).'),
      ],
    });
  },
  verify(q) {
    const r = readCase(q);
    return VERIFY_NUM(q, r && r.book === 'cash' ? adjustedBalance(r.balance, r.reads) : null);
  },
};

export const correctedCashBookTemplate: Template<NumericQuestion> = {
  ...meta('A07.corrected-cash-book', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: false, mix: { timing: [1, 1], bank: [0, 0], cbError: [2, 3], bankError: [1, 1] }, adjusted: true });
    if (c === null) return null;
    const adj = adjustedOf(c);
    const task = rng.pick(['After the errors are found, what is the correct cash book (bank column) balance?', 'Correct the cash book for its own errors. What is the corrected bank balance as per the cash book?']);
    return numericBody({
      prompt: casePrompt(c, task),
      conventions: [startConvention(c), 'Only errors made in the cash book are corrected in the cash book.', WHOLE_ANSWER],
      hints: ['Sort the errors: which were made in the cash book, and which by the bank?', 'For each cash book error, ask whether it made the balance too high or too low.'],
      working: [
        { title: 'Cash book errors', text: c.items.filter((i) => EFFECT[i.kind].cat === 'cbError').map((i) => `${i.label}: ${dOf(i) > 0 ? 'add' : 'deduct'} ${rupees(i.amount)}`).join('; ') },
        { title: 'Corrected balance', text: `${rupees(c.start)} ${adj >= c.start ? '+' : '-'} ${rupees(Math.abs(adj - c.start))} = ${rupees(adj)}` },
      ],
      explanation: `Only the cash book’s own errors change its balance; the bank’s error and the timing difference do not, so the corrected balance is ${rupees(adj)}.`,
      answer: adj,
      errors: [
        err(c.start + sumCat(c.items, ['cbError', 'bankError']), 'Corrected the bank’s error in the cash book as well.', 'The bank corrects its own error; the cash book was right about that item.', true),
        err(c.start - sumCat(c.items, ['cbError']), 'Corrected each error in the wrong direction.', 'An error that made the balance too high is deducted; one that made it too low is added.'),
        err(c.start + sumCat(c.items, ['cbError', 'timing']), 'Also adjusted the timing difference.', 'Cheques not yet presented or credited were recorded correctly in the cash book.'),
        err(targetOf(c), 'Adjusted for every item, arriving at the pass book balance.', 'Only the cash book’s own errors are corrected in the cash book.'),
      ],
    });
  },
  verify(q) {
    const r = readCase(q);
    // The timing difference and the bank's error leave the cash book as it is (correct = entered).
    return VERIFY_NUM(q, r && r.book === 'cash' ? adjustedBalance(r.balance, r.reads) : null);
  },
};

// ---------------------------------------------------------------- the missing figure

export const missingFigureTemplate: Template<NumericQuestion> = {
  ...meta('A07.missing-figure', 'c2', 'numeric', 'complex', 4),
  generate(rng) {
    const c = buildCase(rng, { book: 'cash', overdraft: false, mix: { timing: [2, 2], bank: [1, 2], cbError: [0, 1], bankError: [0, 1], simpleTiming: true } });
    if (c === null) return null;
    const hideable = c.items.filter((i) => i.kind === 'issued' || i.kind === 'deposited');
    if (hideable.length === 0) return null;
    const hidden = rng.pick(hideable);
    const pb = targetOf(c);
    const unknown = hidden.kind === 'issued'
      ? 'Some cheques issued in March had not been presented for payment by 31 March; their total is not recorded.'
      : 'Some cheques paid into the bank in March had not been credited by the bank by 31 March; their total is not recorded.';
    const shown = c.items.map((i) => (i === hidden ? { text: unknown } : i));
    const e = EFFECT[hidden.kind].e;
    const known = c.items.filter((i) => i !== hidden);
    const K = sumOf(known.map(dOf));
    const gapAll = pb - c.start;
    const what = hidden.kind === 'issued' ? 'cheques issued but not presented' : 'cheques deposited but not credited';
    const text = `${startSentence(c)} On the same date the pass book showed a credit balance of ${rupees(pb)}. The items below explain the difference. Find the total of the ${what}.`;
    const Kt = sumOf(known.filter((i) => EFFECT[i.kind].cat === 'timing').map(dOf));
    return numericBody({
      prompt: rich(text, [itemsTable(shown)]),
      conventions: [startConvention(c), 'Both balances are favourable.', NOT_ADJUSTED, WHOLE_ANSWER],
      hints: ['Write the statement with the missing item as an unknown.', 'Every known item moves the cash book figure towards the pass book figure; the unknown fills what is left.', `The ${what} ${e > 0 ? 'make the pass book higher' : 'make the pass book lower'} than the cash book.`],
      working: [
        { title: 'Total difference', text: `${rupees(pb)} - ${rupees(c.start)} = ${gapAll >= 0 ? rupees(gapAll) : `-${rupees(-gapAll)}`}` },
        { title: 'Known items', text: `${known.map((i) => `${i.label} ${dOf(i) > 0 ? '+' : '-'}${rupees(i.amount)}`).join('; ')}: net ${K >= 0 ? '+' : '-'}${rupees(Math.abs(K))}` },
        { title: 'Missing figure', text: `${capital(what)} = ${rupees(hidden.amount)}` },
      ],
      explanation: `After the known items, a gap of ${rupees(hidden.amount)} is left between the two balances; it is explained by the ${what}.`,
      answer: hidden.amount,
      errors: [
        err(Math.abs(gapAll + K), 'Turned the known items the wrong way round.', 'Each known item must move the cash book figure towards the pass book figure before the gap left is read off.', true),
        err(Math.abs(gapAll), 'Took the whole difference between the balances.', 'Part of the difference is explained by the other items.'),
        err(Math.abs(gapAll - Kt), 'Used only the other timing difference.', 'Items recorded by the bank alone, and errors, explain part of the difference too.'),
        err(Math.abs(gapAll - (K - Kt)), 'Left out the other timing difference.', 'The other cheques not yet cleared explain part of the difference too.'),
      ],
    });
  },
  verify(q) {
    const s = readStart(q.prompt.text);
    const reads = readItems(q.prompt.tables?.[0]);
    const m = /same date the pass book showed a credit balance of ₹ ([\d,]+)/.exec(q.prompt.text);
    if (s === null || reads === null || m === null || s.book !== 'cash') return VERIFY_NUM(q, null);
    const pb = Number((m[1] ?? '').replace(/,/g, ''));
    const unknowns = reads.filter((r) => r.unknown);
    if (unknowns.length !== 1) return VERIFY_NUM(q, null);
    const u = unknowns[0] as Read;
    const left = pb - s.balance - sumOf(reads.filter((r) => !r.unknown).map(gap));
    // A cheque not presented raises the pass book by its amount; one not credited lowers it.
    const want = u.kind === 'issued' ? left : -left;
    return VERIFY_NUM(q, want > 0 ? want : null);
  },
};

// ---------------------------------------------------------------- one item, options from slips

interface Scenario {
  items: Item[];
  /** Alternative item amounts (per item, signed d) with the slip that gives them. */
  slips: { ds: number[]; mistake: string; why: string; key?: true }[];
}

/** A one-item (or one-pair) scenario with slips that come from the item itself. */
function scenario(rng: Rng, kinds: ItemKind[]): Scenario | null {
  const pick = rng.pick(kinds);
  const item = makeItemRetry(rng, pick);
  if (item === null) return null;
  const d = dOf(item);
  const [x = 0, y = 0] = rupeesIn(item.text);
  const sign = Math.sign(d);
  const base = [{ ds: [-d], mistake: 'Moved the balance in the wrong direction.', why: WHY[item.kind], key: true as const }];
  switch (pick) {
    case 'issuedPart':
    case 'depositedPart':
      return {
        items: [item],
        slips: [
          ...base,
          { ds: [sign * x], mistake: 'Used all the cheques, not only those still outstanding.', why: 'Cheques already presented or credited by 31 March are in both books, so they make no difference.' },
          { ds: [sign * y], mistake: 'Used the cheques already cleared instead of those outstanding.', why: 'Only the cheques the bank had not dealt with by 31 March cause the difference.' },
        ],
      };
    case 'paymentOver':
    case 'paymentUnder':
    case 'receiptOver':
    case 'receiptUnder':
      return {
        items: [item],
        slips: [
          ...base,
          { ds: [sign * x], mistake: 'Adjusted by the whole cheque instead of the difference.', why: 'The cheque is already in the cash book; only the wrong part of the amount needs adjusting.' },
          { ds: [0], mistake: 'Treated it as the bank’s error and left it out.', why: 'The mistake was made in the cash book, and it is part of the difference between the books.' },
        ],
      };
    default: {
      // A pair of bank items: the second is drawn from the bank pool.
      const second = makeItemRetry(rng, rng.pick(POOLS.bank(false).filter((k) => k !== pick)));
      if (second === null) return null;
      const d2 = dOf(second);
      return {
        items: [item, second],
        slips: [
          { ds: [-d, -d2], mistake: 'Moved the balance the wrong way for both items.', why: `${WHY[item.kind]} ${WHY[second.kind]}`, key: true },
          { ds: [-d, d2], mistake: `Moved the balance the wrong way for the ${item.label.toLowerCase()}.`, why: WHY[item.kind] },
          { ds: [d, -d2], mistake: `Moved the balance the wrong way for the ${second.label.toLowerCase()}.`, why: WHY[second.kind] },
          { ds: [0, d2], mistake: `Left out the ${item.label.toLowerCase()}.`, why: 'Every item recorded by one book only is part of the difference.' },
          { ds: [d, 0], mistake: `Left out the ${second.label.toLowerCase()}.`, why: 'Every item recorded by one book only is part of the difference.' },
        ],
      };
    }
  }
}

const BANK_PAIR: ItemKind[] = ['charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing'];
const SINGLE: ItemKind[] = ['issuedPart', 'depositedPart', 'paymentOver', 'paymentUnder', 'receiptOver', 'receiptUnder', ...BANK_PAIR];

interface OneItemSpec {
  id: string;
  conceptId: string;
  difficulty: 'easy' | 'medium';
  kinds: ItemKind[];
  book: Book | 'any';
  overdraft: boolean;
  version?: number;
}

/** Option text: plain rupees for a favourable-only question, or the kind of balance as well. */
const optionText = (v: number, withKind: boolean) => (withKind ? capital(balanceText(v)) : rupees(v));

function oneItemTemplate(p: OneItemSpec): Template<McqQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version ?? 1),
    generate(rng) {
      const sc = scenario(rng, p.kinds);
      if (sc === null) return null;
      const book: Book = p.book === 'any' ? rng.pick(['cash', 'pass'] as const) : p.book;
      const c: Case = { firm: pickFirm(rng), y: pickYear(rng), book, start: pickStart(rng, p.overdraft), items: sc.items };
      const dir = book === 'cash' ? 1 : -1;
      const answer = targetOf(c);
      if (Math.sign(answer) !== Math.sign(c.start)) return null;
      const withKind = p.overdraft;
      const errors: CommonError<string>[] = sc.slips.map((s) => {
        const v = c.start + dir * sumOf(s.ds);
        const e = err(optionText(v, withKind), s.mistake, s.why);
        return s.key ? { ...e, key: true as const } : e;
      });
      if (!withKind && errors.some((e) => e.key === true && e.value.startsWith('-'))) return null;
      const usable = errors.filter((e) => !e.value.startsWith('-'));
      let built;
      try {
        built = mcqFromErrors(rng, optionText(answer, withKind), usable);
      } catch {
        return null;
      }
      const target = other(book);
      const ask = `What is the ${p.overdraft ? 'figure' : 'balance'} as per the ${target === 'cash' ? 'cash book' : 'pass book'} on that date?`;
      const intro = sc.items.length === 1 ? 'The only difference between the two books is the item below.' : 'The only differences between the two books are the items below.';
      return {
        prompt: casePrompt(c, `${intro} ${ask}`),
        conventions: [startConvention(c), NOT_ADJUSTED, WHOLE],
        hints: [
          `Decide whether ${sc.items.length === 1 ? 'the item makes' : 'each item makes'} the pass book higher or lower than the cash book.`,
          book === 'cash' ? 'Starting from the cash book, add what makes the pass book higher.' : 'Starting from the pass book, deduct what makes the pass book higher.',
          ...(p.overdraft ? ['An overdraft is a minus balance.'] : []),
        ],
        working: [...itemWorking(c, c.items), { title: bookName(target), text: `${capital(balanceText(answer))}.` }],
        explanation: `${sc.items.map((i) => WHY[i.kind]).join(' ')} So the ${bookName(target).toLowerCase()} shows ${aBalanceText(answer)}.`,
        ...built,
      };
    },
    verify(q) {
      const r = readCase(q);
      if (r === null || (p.book !== 'any' && r.book !== p.book)) return false;
      const want = otherBalance(r.book, r.balance, r.reads);
      const text = q.options.find((o) => o.id === q.answer)?.text;
      return text === optionText(want, p.overdraft) && q.errors.some((e) => e.key === true) && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

export const mcqOneItemFromCashBookTemplate = oneItemTemplate({
  id: 'A07.mcq-one-item-from-cash-book',
  conceptId: 'c3',
  difficulty: 'easy',
  kinds: BANK_PAIR,
  book: 'cash',
  overdraft: false,
});

export const mcqOneItemFromPassBookTemplate = oneItemTemplate({
  id: 'A07.mcq-one-item-from-pass-book',
  conceptId: 'c6',
  difficulty: 'medium',
  kinds: SINGLE,
  book: 'pass',
  overdraft: false,
});

export const mcqOneItemOverdraftTemplate = oneItemTemplate({
  id: 'A07.mcq-one-item-overdraft',
  conceptId: 'c5',
  difficulty: 'medium',
  kinds: ['issuedPart', 'depositedPart', 'paymentOver', 'paymentUnder', 'receiptOver', 'receiptUnder'],
  book: 'any',
  overdraft: true,
  version: 2,
});

// ---------------------------------------------------------------- which side the other book shows

const sideText = (book: Book, v: number) => {
  const debit = (book === 'cash') === v >= 0;
  return `${debit ? 'Debit' : 'Credit'} balance of ${rupees(Math.abs(v))}`;
};

export const mcqOtherBookSideTemplate: Template<McqQuestion> = {
  ...meta('A07.mcq-other-book-side', 'c1', 'mcq', 'medium', 1, 2),
  generate(rng) {
    const book: Book = rng.pick(['cash', 'pass'] as const);
    const overdraft = rng.bool(0.4);
    const c = buildCase(rng, { book, overdraft, mix: { timing: [1, 2], bank: [1, 1], cbError: [0, 0], bankError: [0, 0], simpleTiming: true } });
    if (c === null) return null;
    const target = other(book);
    const t = targetOf(c);
    const dir = book === 'cash' ? 1 : -1;
    const reversed = c.start - dir * sumOf(c.items.map(dOf));
    if (Math.sign(reversed) !== Math.sign(t) || near(Math.abs(reversed), Math.abs(t))) return null;
    const right = sideText(target, t);
    const sameSide = sideText(book, t);
    const errors: CommonError<string>[] = [
      err(sameSide, `Gave the ${bookName(target).toLowerCase()} the same side as the ${bookName(book).toLowerCase()}.`, 'The two books record the account from opposite sides: money in the bank is a debit in the cash book and a credit in the pass book.', true),
      err(sideText(target, reversed), 'Added and deducted the items the wrong way round.', `${c.items.map((i) => WHY[i.kind]).join(' ')}`),
      err(sideText(book, reversed), 'Used the same side and turned the items the wrong way round.', 'Both slips together: the side is mirrored and each item has its own direction.'),
    ];
    let built;
    try {
      built = mcqFromErrors(rng, right, errors);
    } catch {
      return null;
    }
    const ask = `Which of these does the ${target === 'cash' ? 'bank column of the cash book' : 'pass book'} show on that date?`;
    return {
      prompt: casePrompt(c, `The items below are the only differences. ${ask}`),
      conventions: [startConvention(c), NOT_ADJUSTED, WHOLE],
      hints: ['First find the amount, as in any reconciliation.', 'Then the side: a favourable balance is a debit in the cash book and a credit in the pass book; an overdraft is the reverse.'],
      working: [...itemWorking(c, c.items), { title: bookName(target), text: `${capital(balanceText(t))}, which the ${bookName(target).toLowerCase()} shows as a ${right.toLowerCase()}.` }],
      explanation: `The ${bookName(target).toLowerCase()} shows ${aBalanceText(t)}; because the two books mirror each other, that is a ${right.toLowerCase()}.`,
      ...built,
    };
  },
  verify(q) {
    const r = readCase(q);
    if (r === null) return false;
    const want = otherBalance(r.book, r.balance, r.reads);
    const target: Book = r.book === 'cash' ? 'pass' : 'cash';
    const text = q.options.find((o) => o.id === q.answer)?.text;
    return text === sideText(target, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => e.value !== q.answer);
  },
};

// ---------------------------------------------------------------- a result that changes sign

const signed = (v: number) => (v < 0 ? `-${rupees(-v)}` : rupees(v));

export const mcqSignChangeTemplate: Template<McqQuestion> = {
  ...meta('A07.mcq-sign-change', 'c5', 'mcq', 'medium', 1),
  generate(rng) {
    const book: Book = rng.pick(['cash', 'pass'] as const);
    const c = buildFlipCase(rng, { book, mix: { timing: [1, 2], bank: [1, 1], cbError: [0, 0], bankError: [0, 0], simpleTiming: true } });
    if (c === null) return null;
    const t = targetOf(c);
    const target = other(book);
    const tName = bookName(target).toLowerCase();
    const move = t - c.start;
    const flipWhy =
      t < 0
        ? `The items lower the ${tName} figure by more than the starting balance, so it falls below nil: an overdraft, not a favourable balance.`
        : `The items raise the ${tName} figure by more than the starting overdraft, so it rises above nil: a favourable balance, not an overdraft.`;
    const errors: CommonError<string>[] = [
      err(
        optionText(-t, true),
        t < 0 ? 'Kept the result favourable because the starting balance was favourable.' : 'Kept the result an overdraft because the starting balance was an overdraft.',
        flipWhy,
        true,
      ),
      err(optionText(c.start - move, true), 'Added and deducted the items the wrong way round.', c.items.map((i) => WHY[i.kind]).join(' ')),
      err(optionText(slipTarget(c, { timing: 0 }), true), 'Left out the cheques not yet presented or not yet credited.', 'One book has recorded them and the other not yet, so they explain part of the difference.'),
      err(optionText(slipTarget(c, { bank: 0 }), true), 'Left out the items found only in the pass book.', 'Every item recorded by one book only is part of the difference.'),
    ];
    const usable = errors.filter((e) => !/ ₹ 0$/.test(e.value));
    let built;
    try {
      built = mcqFromErrors(rng, optionText(t, true), usable);
    } catch {
      return null;
    }
    return {
      prompt: casePrompt(c, `The only differences between the two books are the items below. What is the figure as per the ${target === 'cash' ? 'cash book' : 'pass book'} on that date?`),
      conventions: [startConvention(c), NOT_ADJUSTED, WHOLE],
      hints: ['Work out the figure exactly as in any reconciliation, treating an overdraft as a minus figure.', 'If the figure comes out below nil it is an overdraft, whatever the starting balance was.'],
      working: [...itemWorking(c, c.items), { title: bookName(target), text: `${signed(c.start)} ${move >= 0 ? '+' : '-'} ${rupees(Math.abs(move))} = ${signed(t)}: ${aBalanceText(t)}.` }],
      explanation: `${flipWhy} So the ${tName} shows ${aBalanceText(t)}.`,
      ...built,
    };
  },
  verify(q) {
    const r = readCase(q);
    if (r === null) return false;
    const want = otherBalance(r.book, r.balance, r.reads);
    const text = q.options.find((o) => o.id === q.answer)?.text;
    return Math.sign(want) === -Math.sign(r.balance) && text === optionText(want, true) && q.errors.some((e) => e.key === true) && q.errors.every((e) => e.value !== q.answer);
  },
};

export const numericTemplates: Template[] = [
  passBookFromCashBookTemplate,
  cashBookFromPassBookTemplate,
  overdraftPassBookTemplate,
  overdraftCashBookTemplate,
  adjustedBalanceTemplate,
  correctedCashBookTemplate,
  missingFigureTemplate,
  mcqOneItemFromCashBookTemplate,
  mcqOneItemFromPassBookTemplate,
  mcqOneItemOverdraftTemplate,
  mcqOtherBookSideTemplate,
  mcqSignChangeTemplate,
];
