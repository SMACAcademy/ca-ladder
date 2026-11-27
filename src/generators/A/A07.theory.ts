/**
 * A07 theory templates: true/false with a reason, recognition multiple choice (direction of an item,
 * nature of a difference, what the adjusted cash book takes), the journal entry for an item found in
 * the pass book, and long answers.
 */
import type { CommonError, EntryLine, EntryQuestion, LongQuestion, McqQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { classify, fixesCashBook, gapSign, natureOf, otherBalance, readItem, readItems, readStart, type Nature } from './A07.check';
import {
  EFFECT,
  GENERIC,
  STANDING,
  WHY,

  bookName,
  itemsTable,
  makeItemRetry,
  other,
  pickStart,
  startSentence,
  targetOf,
  type Book,
  type Case,
  type ItemKind,
} from './A07.model';
import { WHOLE, customerIn, err, meta, near, pickCustomer, pickFirm, pickYear, rupees, rupeesIn, sumOf, type Body, type Firm } from './A07.shared';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- true/false

interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  working: string;
}

type TfBuilder = (f: Firm, rng: Rng) => TfItem | null;

/** A statement with a true and a false wording; the reason is one sentence that settles either. */
function pairItem(p: { t: (f: Firm) => string; f: (f: Firm) => string; reason: string; mistake: string }): TfBuilder {
  return (firm, rng) => {
    const answer = rng.bool();
    return { statement: answer ? p.t(firm) : p.f(firm), answer, reason: p.reason, mistake: p.mistake, working: p.reason };
  };
}

function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: 'easy' | 'medium';
  items: TfBuilder[];
  hints: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version),
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(pickFirm(rng), rng);
      if (item === null) return null;
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.reason, true)],
      };
    },
    verify(q) {
      return p.judge(q.prompt.text) === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

export const tfMirrorTemplate = tfTemplate({
  id: 'A07.tf-mirror-entries',
  conceptId: 'c1',
  difficulty: 'easy',
  items: [
    pairItem({
      t: (f) => `When ${f.name} deposits a cheque, the bank column of its cash book is debited and the bank credits the firm’s account in the pass book.`,
      f: (f) => `When ${f.name} deposits a cheque, the bank column of its cash book and the firm’s account in the pass book are both debited.`,
      reason: 'The pass book is kept by the bank from its own side, so money paid in is a debit in the cash book and a credit in the pass book.',
      mistake: 'Thought both books record a deposit on the same side.',
    }),
    pairItem({
      t: (f) => `A debit balance in the pass book of ${f.name} means the firm has an overdraft.`,
      f: (f) => `A debit balance in the pass book of ${f.name} means the firm has money lying in the bank.`,
      reason: 'In the bank’s books a debit balance is money the customer owes the bank, which is an overdraft.',
      mistake: 'Read the pass book as if it were the firm’s own cash book.',
    }),
    pairItem({
      t: (f) => `A credit balance in the bank column of the cash book of ${f.name} means the firm has an overdraft.`,
      f: (f) => `A credit balance in the bank column of the cash book of ${f.name} means the firm has money lying in the bank.`,
      reason: 'In the cash book a credit balance in the bank column shows that more has been paid out than paid in, which is an overdraft.',
      mistake: 'Mixed up the sides of the cash book.',
    }),
    pairItem({
      t: (f) => `A cheque issued by ${f.name} is credited in its cash book on the day it is issued, but the bank debits the account only when the cheque is presented for payment.`,
      f: (f) => `A cheque issued by ${f.name} is debited by the bank on the day the firm writes it, before it is presented for payment.`,
      reason: 'The bank learns of a cheque only when the payee presents it, so for a while the cash book shows the payment and the pass book does not.',
      mistake: 'Assumed the bank records a cheque as soon as it is written.',
    }),
    pairItem({
      t: (f) => `The pass book of ${f.name} is a copy of the firm’s account in the bank’s books, so its entries mirror those in the bank column of the cash book.`,
      f: (f) => `The pass book of ${f.name} is written up from the firm’s side, so its entries are on the same side as those in the bank column of the cash book.`,
      reason: 'The pass book copies the bank’s ledger account of the customer, so every entry is on the opposite side to the cash book.',
      mistake: 'Thought the pass book is kept from the customer’s side.',
    }),
  ],
  hints: ['Whose books does the pass book come from?', 'Money in the bank is an asset for the firm and a liability for the bank.'],
  judge(text) {
    if (text.includes('deposits a cheque')) return text.includes('cash book is debited and the bank credits');
    if (text.includes('debit balance in the pass book')) return text.includes('has an overdraft');
    if (text.includes('credit balance in the bank column')) return text.includes('has an overdraft');
    if (text.includes('cheque issued by')) return text.includes('only when the cheque is presented');
    if (text.includes('pass book of') && text.includes('copy')) return text.includes('mirror');
    if (text.includes('written up from the firm’s side')) return false;
    return undefined;
  },
});

/** 'debit' or 'credit' side of a favourable or overdraft balance in a book. */
const sideOf = (book: Book, favourable: boolean) => ((book === 'cash') === favourable ? 'debit' : 'credit');

export const tfBalanceMeaningTemplate = tfTemplate({
  id: 'A07.tf-balance-meaning',
  conceptId: 'c5',
  difficulty: 'easy',
  items: [
    (f, rng) => {
      const a = rng.step(10000, 250000, 10);
      const book: Book = rng.pick(['cash', 'pass'] as const);
      const favourable = rng.bool();
      const answer = rng.bool();
      const side = sideOf(book, favourable);
      const otherSide = sideOf(other(book), answer ? favourable : !favourable);
      const where = (b: Book) => (b === 'cash' ? 'the bank column of the cash book' : 'the pass book');
      return {
        statement: `On 31 March ${where(book)} of ${f.name} shows a ${side} balance of ${rupees(a)}. If the two books have no differences, ${where(other(book))} shows a ${otherSide} balance of ${rupees(a)} on the same date.`,
        answer,
        reason: 'The two books record the same account from opposite sides, so with no differences a debit balance in one is a credit balance of the same amount in the other.',
        mistake: 'Expected both books to show the balance on the same side.',
        working: `A ${side} balance in ${where(book)} is ${favourable ? 'a favourable balance' : 'an overdraft'}; ${where(other(book))} shows that as a ${sideOf(other(book), favourable)} balance.`,
      };
    },
    (f, rng) => {
      const a = rng.step(10000, 250000, 10);
      const book: Book = rng.pick(['cash', 'pass'] as const);
      const favourable = rng.bool();
      const answer = rng.bool();
      const claimFavourable = answer ? favourable : !favourable;
      const where = book === 'cash' ? 'The bank column of the cash book' : 'The pass book';
      return {
        statement: `${where} of ${f.name} shows a ${sideOf(book, favourable)} balance of ${rupees(a)}. This means ${claimFavourable ? `the bank owes the firm ${rupees(a)}` : `the firm owes the bank ${rupees(a)}`}.`,
        answer,
        reason: 'A favourable balance (debit in the cash book, credit in the pass book) is money the bank owes the firm; an overdraft (credit in the cash book, debit in the pass book) is money the firm owes the bank.',
        mistake: 'Read the side of the balance without asking whose book it is.',
        working: `A ${sideOf(book, favourable)} balance in the ${book === 'cash' ? 'cash book' : 'pass book'} is ${favourable ? 'a favourable balance' : 'an overdraft'}.`,
      };
    },
  ],
  hints: ['First ask whose record it is, then read the side.', 'Cash book: debit is favourable. Pass book: credit is favourable.'],
  version: 2,
  judge(text) {
    const m = /(cash book|pass book) of .+? shows a (debit|credit) balance of ₹ [\d,]+\. (If the two books have no differences, the bank column of the cash book|If the two books have no differences, the pass book|This means)(?: shows a (debit|credit) balance)?/.exec(text);
    if (!m) return undefined;
    const book: Book = m[1] === 'cash book' ? 'cash' : 'pass';
    const favourable = (book === 'cash') === (m[2] === 'debit');
    if (m[3] === 'This means') {
      if (text.includes('the bank owes the firm')) return favourable;
      if (text.includes('the firm owes the bank')) return !favourable;
      return undefined;
    }
    return m[4] !== undefined && m[4] !== m[2];
  },
});

export const tfTimingOrErrorTemplate = tfTemplate({
  id: 'A07.tf-timing-or-error',
  conceptId: 'c4',
  difficulty: 'medium',
  items: [
    pairItem({
      t: (f) => `Cheques issued by ${f.name} but not presented by 31 March are a timing difference, so the cash book needs no correction for them.`,
      f: (f) => `Cheques issued by ${f.name} but not presented by 31 March are an error in the cash book and must be corrected there.`,
      reason: 'The cash book recorded the cheques correctly when they were issued; the bank will record them when they are presented.',
      mistake: 'Treated a timing difference as a mistake in the cash book.',
    }),
    pairItem({
      t: (f) => `A cheque wrongly debited to the account of ${f.name} by the bank is put right by the bank, and the firm makes no entry for it in the cash book.`,
      f: (f) => `A cheque wrongly debited to the account of ${f.name} by the bank must be credited in the bank column of the firm’s cash book.`,
      reason: 'The error is in the bank’s records; the cash book is correct, so the item appears only in the reconciliation until the bank reverses it.',
      mistake: 'Corrected the bank’s mistake in the firm’s own books.',
    }),
    pairItem({
      t: (f) => `If ${f.name} enters a cheque deposited in the cash column instead of the bank column, the bank balance in the cash book is understated.`,
      f: (f) => `If ${f.name} enters a cheque deposited in the cash column instead of the bank column, the bank balance in the cash book is overstated.`,
      reason: 'The bank received the cheque but the bank column never recorded it, so the cash book shows less in the bank than there is.',
      mistake: 'Did not follow which column missed the receipt.',
    }),
    pairItem({
      t: (f) => `Overcasting the receipts side of the bank column of ${f.name} makes the cash book balance higher than it should be.`,
      f: (f) => `Overcasting the receipts side of the bank column of ${f.name} makes the cash book balance lower than it should be.`,
      reason: 'The receipts side adds to the balance, so totalling it too high raises the balance above the true figure.',
      mistake: 'Mixed up the effect of the receipts and payments sides.',
    }),
    pairItem({
      t: (f) => `Undercasting the payments side of the bank column of ${f.name} makes the cash book balance higher than it should be.`,
      f: (f) => `Undercasting the payments side of the bank column of ${f.name} makes the cash book balance lower than it should be.`,
      reason: 'The payments side reduces the balance, so totalling it too low leaves the balance above the true figure.',
      mistake: 'Mixed up the effect of the receipts and payments sides.',
    }),
  ],
  hints: ['Ask which book made a mistake, if any.', 'A receipt raises the bank balance and a payment lowers it.'],
  judge(text) {
    if (text.includes('not presented by 31 March')) return text.includes('timing difference');
    if (text.includes('wrongly debited')) return text.includes('put right by the bank');
    if (text.includes('cash column')) return text.includes('understated');
    if (text.includes('Overcasting the receipts side')) return text.includes('higher than');
    if (text.includes('Undercasting the payments side')) return text.includes('higher than');
    return undefined;
  },
});

export const tfAdjustedCashBookTemplate = tfTemplate({
  id: 'A07.tf-adjusted-cash-book',
  conceptId: 'c7',
  difficulty: 'medium',
  items: [
    pairItem({
      t: (f) => `When ${f.name} prepares an adjusted cash book, bank charges shown only in the pass book are entered on the credit side of the bank column.`,
      f: (f) => `When ${f.name} prepares an adjusted cash book, bank charges shown only in the pass book are entered on the debit side of the bank column.`,
      reason: 'Bank charges reduce the bank balance, so the bank column is credited with them.',
      mistake: 'Entered a deduction by the bank on the receipts side.',
    }),
    pairItem({
      t: (f) => `When ${f.name} prepares an adjusted cash book, interest credited by the bank is entered on the debit side of the bank column.`,
      f: (f) => `When ${f.name} prepares an adjusted cash book, interest credited by the bank is entered on the credit side of the bank column.`,
      reason: 'Interest allowed by the bank raises the bank balance, so the bank column is debited with it.',
      mistake: 'Copied the side used in the pass book.',
    }),
    pairItem({
      t: (f) => `A customer’s cheque deposited by ${f.name} and later dishonoured, shown so far only in the pass book, is entered on the credit side of the adjusted cash book.`,
      f: (f) => `A customer’s cheque deposited by ${f.name} and later dishonoured, shown so far only in the pass book, is entered on the debit side of the adjusted cash book.`,
      reason: 'The dishonour takes back money the cash book had counted, so the bank column is credited and the customer debited.',
      mistake: 'Treated the dishonoured cheque as a fresh receipt.',
    }),
    pairItem({
      t: (f) => `Cheques issued by ${f.name} but not yet presented are left out of the adjusted cash book and shown in the bank reconciliation statement.`,
      f: (f) => `Cheques issued by ${f.name} but not yet presented are entered in the adjusted cash book.`,
      reason: 'The cash book already recorded those cheques correctly; only items it has missed or got wrong go into the adjusted cash book.',
      mistake: 'Put a timing difference into the adjusted cash book.',
    }),
    pairItem({
      t: (f) => `After ${f.name} adjusts its cash book, a bank reconciliation statement is still needed for the timing differences and the bank’s own errors.`,
      f: (f) => `After ${f.name} adjusts its cash book, no bank reconciliation statement is needed because the two balances now agree.`,
      reason: 'The adjusted cash book corrects only the cash book; timing differences and bank errors still separate it from the pass book.',
      mistake: 'Thought the adjusted cash book always equals the pass book.',
    }),
  ],
  hints: ['Only items the cash book has missed or got wrong go into the adjusted cash book.', 'In the cash book, a receipt is a debit and a payment a credit.'],
  judge(text) {
    if (text.includes('bank charges shown only')) return text.includes('credit side');
    if (text.includes('interest credited by the bank')) return text.includes('debit side');
    if (text.includes('later dishonoured')) return text.includes('credit side');
    if (text.includes('not yet presented')) return text.includes('left out of the adjusted');
    if (text.includes('adjusts its cash book')) return text.includes('still needed');
    return undefined;
  },
});

/** Direction with numbers: a start, one item, and a claimed figure in the other book. */
const DIRECTION_KINDS: ItemKind[] = ['issued', 'deposited', 'charges', 'direct', 'dishonoured', 'standing', 'cashColumn', 'bankDebit', 'bankCredit'];

const claimText = (book: Book, v: number) =>
  `Therefore the ${book === 'cash' ? 'bank column of the cash book' : 'pass book'} shows a ${sideOf(book, v >= 0)} balance${v >= 0 ? '' : ' (overdraft)'} of ${rupees(Math.abs(v))}.`;

export const tfDirectionTemplate: Template<TfQuestion> = {
  ...meta('A07.tf-direction', 'c6', 'tf', 'medium', 2),
  generate(rng) {
    const book: Book = rng.pick(['cash', 'pass'] as const);
    const overdraft = rng.bool(0.4);
    const kind = rng.pick([...DIRECTION_KINDS, overdraft ? 'odInterest' : 'interest'] as ItemKind[]);
    const item = makeItemRetry(rng, kind);
    if (item === null) return null;
    const c: Case = { firm: pickFirm(rng), y: pickYear(rng), book, start: pickStart(rng, overdraft), items: [item] };
    const right = targetOf(c);
    if (Math.sign(right) !== Math.sign(c.start)) return null;
    const answer = rng.bool();
    const dir = book === 'cash' ? 1 : -1;
    const wrong = c.start - dir * EFFECT[kind].e * item.amount;
    const claimed = answer ? right : wrong;
    const target = other(book);
    const reason = `${WHY[kind]} So the ${bookName(target).toLowerCase()} shows ${right >= 0 ? 'a favourable balance' : 'an overdraft'} of ${rupees(Math.abs(right))}.`;
    return {
      prompt: rich(`${TF_ASK}\n\n${startSentence(c)} The only difference between the two books is the item below. ${claimText(target, claimed)}`, [itemsTable(c.items)]),
      conventions: [],
      hints: ['Decide whether the item makes the pass book higher or lower than the cash book.', 'An overdraft is a minus balance: making the balance higher makes the overdraft smaller.'],
      working: [{ title: 'Check the statement', text: `Start: ${c.start >= 0 ? 'favourable balance' : 'overdraft'} of ${rupees(Math.abs(c.start))} in the ${bookName(book).toLowerCase()}. ${reason}` }],
      explanation: `${answer ? 'True' : 'False'}. ${reason}`,
      answer,
      reason,
      errors: [err(!answer, answer ? 'Turned the item the wrong way for this starting book.' : 'Accepted a figure worked in the wrong direction.', reason, true)],
    };
  },
  verify(q) {
    const s = readStart(q.prompt.text);
    const reads = readItems(q.prompt.tables?.[0]);
    const m = /Therefore the (bank column of the cash book|pass book) shows a (debit|credit) balance(?: \(overdraft\))? of ₹ ([\d,]+)/.exec(q.prompt.text);
    if (s === null || reads === null || m === null) return false;
    const book: Book = m[1] === 'pass book' ? 'pass' : 'cash';
    if (book === s.book) return false;
    const amount = Number((m[3] ?? '').replace(/,/g, ''));
    const claimed = (book === 'cash') === (m[2] === 'debit') ? amount : -amount;
    const truth = near(claimed, otherBalance(s.book, s.balance, reads));
    return truth === q.answer && q.errors.every((e) => e.value !== q.answer);
  },
};

// ---------------------------------------------------------------- recognition multiple choice

const direction = (book: Book, kind: ItemKind) => (book === 'cash' ? 1 : -1) * EFFECT[kind].e;
const PICKABLE = (Object.keys(GENERIC) as ItemKind[]).filter((k) => k !== 'odInterest');

export const mcqPickTheItemTemplate: Template<McqQuestion> = {
  ...meta('A07.mcq-pick-the-item', 'c6', 'mcq', 'easy', 1),
  generate(rng) {
    const book: Book = rng.pick(['cash', 'pass'] as const);
    const want = rng.pick([1, -1]);
    const firm = pickFirm(rng);
    const rightPool = PICKABLE.filter((k) => direction(book, k) === want);
    const wrongPool = PICKABLE.filter((k) => direction(book, k) === -want);
    const right = rng.pick(rightPool);
    const wrong = rng.shuffle(wrongPool).slice(0, 3);
    const verb = want > 0 ? 'added' : 'deducted';
    const opp = want > 0 ? 'deducted' : 'added';
    const errors: CommonError<string>[] = wrong.map((k, i) => err(GENERIC[k] ?? '', `Chose an item that is ${opp}.`, `${WHY[k]} Starting from the ${book === 'cash' ? 'cash book' : 'pass book'}, it is ${opp}.`, i === 0 ? true : undefined));
    let built;
    try {
      built = mcqFromErrors(rng, GENERIC[right] ?? '', errors);
    } catch {
      return null;
    }
    const start = book === 'cash' ? 'the favourable balance as per the cash book' : 'the favourable balance as per the pass book';
    const target = book === 'cash' ? 'the pass book' : 'the cash book';
    return {
      prompt: rich(`${firm.name} prepares a bank reconciliation statement starting from ${start}. Which of these items is ${verb} to arrive at the balance as per ${target}?`),
      conventions: [`The statement starts from a favourable ${book === 'cash' ? 'cash book (debit)' : 'pass book (credit)'} balance.`],
      hints: ['For each item decide whether the pass book is higher or lower than the cash book because of it.', book === 'cash' ? 'From the cash book, what makes the pass book higher is added.' : 'From the pass book, what makes the pass book higher is deducted.'],
      working: [{ title: 'The item', text: `${WHY[right]} Starting from the ${book === 'cash' ? 'cash book' : 'pass book'}, it is ${verb}.` }],
      explanation: `${GENERIC[right] ?? ''}: ${WHY[right].charAt(0).toLowerCase()}${WHY[right].slice(1)}`,
      ...built,
    };
  },
  verify(q) {
    const book: Book = /starting from the favourable balance as per the cash book/.test(q.prompt.text) ? 'cash' : 'pass';
    const want = /is added to arrive/.test(q.prompt.text) ? 1 : /is deducted to arrive/.test(q.prompt.text) ? -1 : 0;
    const signOf = (text: string) => {
      const k = classify(text);
      return k === null ? 0 : (book === 'cash' ? 1 : -1) * gapSign(k);
    };
    const chosen = q.options.find((o) => o.id === q.answer)?.text ?? '';
    return (
      want !== 0 &&
      signOf(chosen) === want &&
      q.options.filter((o) => o.id !== q.answer).every((o) => signOf(o.text) === -want) &&
      q.errors.some((e) => e.key === true)
    );
  },
};

const NATURE_TEXT: Record<Nature, string> = {
  timing: 'A timing difference',
  bank: 'An item recorded by the bank but not yet in the cash book',
  'cash book error': 'An error in the cash book',
  'bank error': 'An error made by the bank',
};

const NATURE_WHY: Record<Nature, string> = {
  timing: 'Both books will record it correctly; one has simply not caught up yet.',
  bank: 'The bank has recorded it correctly; the firm learns of it only from the pass book and must enter it.',
  'cash book error': 'The firm’s own cash book recorded it wrongly and must be corrected.',
  'bank error': 'The cash book is right; the bank recorded something it should not have and will reverse it.',
};

/** The tempting wrong answer for each true nature. */
const NATURE_KEY: Record<Nature, Nature> = {
  timing: 'cash book error',
  bank: 'timing',
  'cash book error': 'bank error',
  'bank error': 'cash book error',
};

const NATURE_KINDS: ItemKind[] = ['issued', 'issuedPart', 'deposited', 'depositedPart', 'charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing', 'cashColumn', 'paymentOver', 'paymentUnder', 'receiptOver', 'receiptUnder', 'debitOver', 'creditUnder', 'bankDebit', 'bankCredit'];

export const mcqNatureTemplate: Template<McqQuestion> = {
  ...meta('A07.mcq-nature-of-difference', 'c4', 'mcq', 'easy', 1),
  generate(rng) {
    const item = makeItemRetry(rng, rng.pick(NATURE_KINDS));
    if (item === null) return null;
    const firm = pickFirm(rng);
    const cat = EFFECT[item.kind].cat;
    const nature: Nature = cat === 'timing' ? 'timing' : cat === 'bank' ? 'bank' : cat === 'cbError' ? 'cash book error' : 'bank error';
    const key = NATURE_KEY[nature];
    const errors = (Object.keys(NATURE_TEXT) as Nature[])
      .filter((n) => n !== nature)
      .map((n) => err(NATURE_TEXT[n], `Called it ${NATURE_TEXT[n].charAt(0).toLowerCase()}${NATURE_TEXT[n].slice(1)}.`, NATURE_WHY[nature], n === key ? true : undefined));
    const built = mcqFromErrors(rng, NATURE_TEXT[nature], errors);
    return {
      prompt: rich(`While reconciling its bank balance on 31 March, ${firm.name} finds the item below. What kind of difference is it?`, [itemsTable([item])]),
      conventions: [],
      hints: ['Ask whether either book has made a mistake.', 'If nobody has made a mistake, has one book simply not recorded it yet?'],
      working: [{ title: 'The item', text: `${NATURE_TEXT[nature]}. ${NATURE_WHY[nature]}` }],
      explanation: `${NATURE_TEXT[nature]}: ${NATURE_WHY[nature].charAt(0).toLowerCase()}${NATURE_WHY[nature].slice(1)}`,
      ...built,
    };
  },
  verify(q) {
    const r = readItem(q.prompt.tables?.[0]?.rows[0]?.[1] ?? '');
    if (r === null) return false;
    const chosen = q.options.find((o) => o.id === q.answer)?.text;
    return chosen === NATURE_TEXT[natureOf(r.kind)] && q.errors.some((e) => e.key === true) && q.options.length === 4;
  },
};

const NOT_FIXED: ItemKind[] = ['issued', 'deposited', 'bankDebit', 'bankCredit'];
const FIXED: ItemKind[] = ['charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing', 'cashColumn', 'debitOver', 'debitUnder', 'creditOver', 'creditUnder'];

export const mcqAdjustCashBookTemplate: Template<McqQuestion> = {
  ...meta('A07.mcq-adjusted-cash-book-item', 'c7', 'mcq', 'medium', 1),
  generate(rng) {
    const firm = pickFirm(rng);
    const askEntered = rng.bool();
    const right = rng.pick(askEntered ? FIXED : NOT_FIXED);
    const wrong = rng.shuffle(askEntered ? NOT_FIXED : FIXED).slice(0, 3);
    const errors = wrong.map((k, i) =>
      err(
        GENERIC[k] ?? '',
        askEntered ? 'Chose an item that stays out of the adjusted cash book.' : 'Chose an item that the cash book must record or correct.',
        askEntered
          ? EFFECT[k].cat === 'timing'
            ? 'The cash book recorded it correctly; only the bank has not caught up, so it appears in the statement.'
            : 'It is the bank’s mistake; the bank corrects it and the cash book stays as it is.'
          : 'The cash book has missed it or got it wrong, so it is entered in the adjusted cash book.',
        i === 0 ? true : undefined,
      ),
    );
    let built;
    try {
      built = mcqFromErrors(rng, GENERIC[right] ?? '', errors);
    } catch {
      return null;
    }
    const ask = askEntered
      ? `${firm.name} prepares an adjusted cash book before its bank reconciliation statement. Which of these items is entered in the adjusted cash book?`
      : `${firm.name} prepares an adjusted cash book before its bank reconciliation statement. Which of these items is not entered in the adjusted cash book, and appears only in the statement?`;
    const why = askEntered ? 'The cash book has missed it or got it wrong, so the cash book itself must record or correct it.' : EFFECT[right].cat === 'timing' ? 'The cash book recorded it correctly; the difference will clear when the bank records it.' : 'It is the bank’s own mistake, which the bank corrects.';
    return {
      prompt: rich(ask),
      conventions: [],
      hints: ['The adjusted cash book takes only what the cash book has missed or got wrong.', 'Timing differences and the bank’s errors stay for the statement.'],
      working: [{ title: 'The item', text: `${GENERIC[right] ?? ''}. ${why}` }],
      explanation: `${GENERIC[right] ?? ''}: ${why.charAt(0).toLowerCase()}${why.slice(1)}`,
      ...built,
    };
  },
  verify(q) {
    const entered = !q.prompt.text.includes('is not entered');
    const fixed = (text: string) => {
      const k = classify(text);
      return k === null ? undefined : fixesCashBook(k);
    };
    const chosen = q.options.find((o) => o.id === q.answer)?.text ?? '';
    return (
      fixed(chosen) === entered &&
      q.options.filter((o) => o.id !== q.answer).every((o) => fixed(o.text) === !entered) &&
      q.errors.some((e) => e.key === true)
    );
  },
};

// ---------------------------------------------------------------- the journal entry for an item found in the pass book

const ENTRY_KINDS: ItemKind[] = ['charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing'];

const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${l.amount}`;
const sameLines = (a: EntryLine[], b: EntryLine[]) => a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();

/** The other account of the entry, read from the printed item. */
function otherAccount(kind: ItemKind, text: string): string | undefined {
  switch (kind) {
    case 'charges':
      return 'Bank Charges A/c';
    case 'interest':
      return 'Interest Received A/c';
    case 'dividend':
      return 'Dividend Received A/c';
    case 'direct':
    case 'dishonoured': {
      const c = customerIn(text);
      return c === undefined ? undefined : `${c} A/c`;
    }
    case 'standing': {
      const s = STANDING.find((x) => text.includes(x.what));
      return s === undefined ? undefined : `${s.head} A/c`;
    }
    default:
      return undefined;
  }
}

export const entryPassBookItemTemplate: Template<EntryQuestion> = {
  ...meta('A07.entry-pass-book-item', 'c3', 'entry', 'medium', 2),
  generate(rng) {
    const kind = rng.pick(ENTRY_KINDS);
    const item = makeItemRetry(rng, kind);
    if (item === null) return null;
    const firm = pickFirm(rng);
    const acct = otherAccount(kind, item.text);
    if (acct === undefined) return null;
    const a = item.amount;
    const inflow = EFFECT[kind].e > 0;
    const answer = inflow ? [line('Bank A/c', 'dr', a), line(acct, 'cr', a)] : [line(acct, 'dr', a), line('Bank A/c', 'cr', a)];
    const reversed = answer.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
    const cash = answer.map((l) => (l.account === 'Bank A/c' ? { ...l, account: 'Cash A/c' } : l));
    const errors: CommonError<EntryLine[]>[] = [
      err(reversed, 'Reversed the entry.', `${WHY[kind]} So the bank account is ${inflow ? 'debited' : 'credited'}.`, true),
      err(cash, 'Used the cash account instead of the bank account.', 'The money moved through the bank, so it is the bank column that changes.'),
    ];
    const extra: string[] = ['Cash A/c', 'Suspense A/c'];
    if (kind === 'direct') {
      errors.push(err([line('Bank A/c', 'dr', a), line('Sales A/c', 'cr', a)], 'Treated the deposit as a fresh sale.', 'The customer was paying off what was owed, so the customer’s account is credited.'));
      extra.push('Sales A/c');
    }
    if (kind === 'dishonoured') {
      errors.push(err([line('Bad Debts A/c', 'dr', a), line('Bank A/c', 'cr', a)], 'Wrote the amount off as a bad debt at once.', 'A dishonoured cheque revives the customer’s debt; it is written off only if it later proves irrecoverable.'));
      extra.push('Bad Debts A/c');
    }
    const accounts = rng.shuffle([...new Set([...answer.map((l) => l.account), ...extra])]);
    const narration =
      kind === 'charges'
        ? 'Being bank charges debited by the bank, as shown in the pass book.'
        : kind === 'interest'
          ? 'Being interest allowed by the bank, as shown in the pass book.'
          : kind === 'dividend'
            ? 'Being dividend collected by the bank.'
            : kind === 'direct'
              ? 'Being amount deposited directly into the bank by the customer.'
              : kind === 'dishonoured'
                ? 'Being the customer’s cheque dishonoured by the bank.'
                : 'Being payment made by the bank under a standing instruction.';
    return {
      prompt: rich(`While comparing its cash book with the pass book on 31 March, ${firm.name} finds the item below. Pass the journal entry the firm makes to record it.`, [itemsTable([item])]),
      conventions: ['Use only the accounts offered.', WHOLE],
      hints: ['Did the item put money into the bank account or take it out?', 'Money into the bank: debit Bank A/c. Money out: credit Bank A/c.'],
      working: [{ title: 'The entry', text: `${answer.map((l) => `${l.account} ${l.side === 'dr' ? 'Dr' : 'Cr'} ${rupees(l.amount)}`).join('; ')}.` }],
      explanation: `${WHY[kind]} The firm records it now: ${answer[0]?.account} is debited and ${answer[1]?.account} credited with ${rupees(a)}.`,
      accounts,
      answer,
      narration,
      errors,
    };
  },
  verify(q) {
    const text = q.prompt.tables?.[0]?.rows[0]?.[1] ?? '';
    const r = readItem(text);
    if (r === null) return false;
    const acct = otherAccount(r.kind, text);
    const a = rupeesIn(text)[0] ?? NaN;
    if (acct === undefined || !(a > 0)) return false;
    const intoBank = r.bank > 0;
    const want = intoBank ? [line('Bank A/c', 'dr', a), line(acct, 'cr', a)] : [line(acct, 'dr', a), line('Bank A/c', 'cr', a)];
    return (
      sameLines(q.answer, want) &&
      want.every((l) => q.accounts.includes(l.account)) &&
      q.errors.some((e) => e.key === true) &&
      q.errors.every((e) => !sameLines(e.value, q.answer)) &&
      sumOf(q.answer.filter((l) => l.side === 'dr').map((l) => l.amount)) === sumOf(q.answer.filter((l) => l.side === 'cr').map((l) => l.amount))
    );
  },
};

// ---------------------------------------------------------------- long answers

interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: 'easy' | 'medium';
  prompts: ((f: Firm, other: string) => string)[];
  steps: string[];
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): Body<LongQuestion> {
      return {
        prompt: rich(rng.pick(p.prompts)(pickFirm(rng), pickCustomer(rng))),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}

export const longReasonsTemplate = longTemplate({
  id: 'A07.long-reasons-for-difference',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (f) => `The cash book of ${f.name}, ${f.city}, and its pass book seldom show the same balance on 31 March. Explain the reasons.`,
    (f) => `Why may the bank balance in the cash book of ${f.name} differ from the balance in its pass book on the same date? Give the main causes.`,
    (f, c) => `${f.name} finds that its cash book and pass book disagree, partly because of a cheque from ${c}. Explain the usual causes of such a difference.`,
  ],
  steps: [
    'Timing: cheques issued but not yet presented for payment, and cheques deposited but not yet collected and credited, are in the cash book but not yet in the pass book.',
    'Bank items: bank charges, interest allowed or charged, direct deposits by customers, payments under standing instructions and amounts collected by the bank appear in the pass book before the cash book.',
    'Dishonour: a cheque deposited and entered in the cash book may be dishonoured; the bank debits it before the business learns of it.',
    'Errors: mistakes in the cash book (wrong amounts, casting errors, entries in the cash column) or by the bank (wrong debits or credits) also make the balances differ.',
  ],
  checks: [/^Timing: .*not yet presented.*not yet collected/, /^Bank items: .*charges.*standing instructions/, /^Dishonour: .*dishonoured/, /^Errors: .*cash book.*by the bank/],
  hints: ['Group the causes: timing, items only the bank knows of, dishonoured cheques, and errors.'],
  working: 'Four groups of causes, each with examples.',
  explanation: 'The balances differ because of timing (cheques not yet presented or credited), items the bank records first, dishonoured cheques, and errors in either book.',
});

export const longPurposeTemplate = longTemplate({
  id: 'A07.long-purpose-of-brs',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (f) => `Explain why ${f.name} should prepare a bank reconciliation statement every month.`,
    (f) => `What purposes does a bank reconciliation statement serve for a business such as ${f.name}?`,
    (f) => `The accountant of ${f.name}, ${f.city}, reconciles the cash book with the pass book regularly. Explain why this is worth doing.`,
  ],
  steps: [
    'Explains the difference: it shows, item by item, why the cash book and pass book balances differ on a date.',
    'Finds errors: it brings to light errors and omissions in the cash book and mistakes made by the bank, so that they can be corrected.',
    'Updates the cash book: items known only from the pass book, such as charges, interest and direct deposits, are found and entered.',
    'Control: regular reconciliation discourages fraud and shows cheques that have stayed unpresented or uncollected for long.',
  ],
  checks: [/^Explains the difference: /, /^Finds errors: .*mistakes made by the bank/, /^Updates the cash book: /, /^Control: .*fraud/],
  hints: ['Think of what the statement explains, what it finds, what it updates, and what it prevents.'],
  working: 'Four purposes, each in a sentence.',
  explanation: 'A bank reconciliation statement explains the difference between the two balances, finds errors, brings the cash book up to date and acts as a check against fraud.',
});

export const longAdjustedTemplate = longTemplate({
  id: 'A07.long-adjusted-cash-book',
  conceptId: 'c7',
  difficulty: 'medium',
  prompts: [
    (f) => `The accountant of ${f.name} prepares an adjusted cash book before the bank reconciliation statement. Explain what goes into it, what stays out, and how the statement then changes.`,
    (f) => `Explain the method of preparing an adjusted cash book first and a bank reconciliation statement after it, with reference to the books of ${f.name}.`,
  ],
  steps: [
    'Meaning: an adjusted (amended) cash book enters the items the cash book has missed or got wrong, so that its bank balance becomes correct.',
    'Items entered: bank charges, interest, direct deposits and payments, dishonoured cheques, amounts collected by the bank, and the cash book’s own errors.',
    'Items left out: cheques issued but not presented, cheques deposited but not credited, and errors made by the bank, because the cash book recorded these correctly.',
    'Statement: the bank reconciliation statement then starts from the adjusted balance and lists only the items left out; the adjusted balance is the correct bank balance for the accounts.',
  ],
  checks: [/^Meaning: .*missed or got wrong/, /^Items entered: .*charges.*own errors/, /^Items left out: .*not presented.*errors made by the bank/, /^Statement: .*adjusted balance/],
  hints: ['Split the items into those the cash book must record or correct, and the rest.'],
  working: 'Four points: meaning, items entered, items left out, the statement that follows.',
  explanation: 'The adjusted cash book corrects the cash book itself; the statement that follows starts from the adjusted balance and needs only timing differences and the bank’s errors.',
});

export const theoryTemplates: Template[] = [
  tfMirrorTemplate,
  tfBalanceMeaningTemplate,
  tfTimingOrErrorTemplate,
  tfAdjustedCashBookTemplate,
  tfDirectionTemplate,
  mcqPickTheItemTemplate,
  mcqNatureTemplate,
  mcqAdjustCashBookTemplate,
  entryPassBookItemTemplate,
  longReasonsTemplate,
  longPurposeTemplate,
  longAdjustedTemplate,
];

