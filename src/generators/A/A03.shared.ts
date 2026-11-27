/**
 * Shared pieces for the A03 templates (journal entries and the accounting equation, including GST):
 * the cast, conventions, account names and the builders of multiple-choice, true/false and entry
 * questions. Account names follow the conventions of the accounts topics already written.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  LongQuestion,
  McqQuestion,
  QuestionKind,
  TfQuestion,
} from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { entryBody, entryOk, sumOf, type Body } from '../shared/accountsBody';

export * from '../shared/accountsBody';

export const TOPIC = 'A03';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const GOODS = 'Goods bought for resale are debited to Purchases A/c and goods sold are credited to Sales A/c.';
export const ONE_ENTRY = 'Pass one combined journal entry.';
export const GST_RATE = 'The GST rates used are those stated in the question.';
export const GST_NET = 'Purchases, expenses and sales are recorded without GST; GST goes to its own input or output accounts.';
export const GST_CREDIT = 'Input tax credit is available on every purchase unless the question says otherwise.';
export const STOCK_ASSET = 'Goods bought are counted as an asset until they are sold.';
export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- accounts

export const AC = {
  bank: 'Bank A/c',
  cash: 'Cash A/c',
  capital: 'Capital A/c',
  drawings: 'Drawings A/c',
  purchases: 'Purchases A/c',
  sales: 'Sales A/c',
  purchasesReturns: 'Purchases Returns A/c',
  salesReturns: 'Sales Returns A/c',
  furniture: 'Furniture A/c',
  machinery: 'Machinery A/c',
  office: 'Office Equipment A/c',
  rent: 'Rent A/c',
  salaries: 'Salaries A/c',
  wages: 'Wages A/c',
  advertisement: 'Advertisement A/c',
  repairs: 'Repairs A/c',
  outstandingSalary: 'Outstanding Salary A/c',
  interestReceived: 'Interest Received A/c',
  commissionReceived: 'Commission Received A/c',
  discountAllowed: 'Discount Allowed A/c',
  discountReceived: 'Discount Received A/c',
  rebate: 'Rebate A/c',
  badDebts: 'Bad Debts A/c',
  badDebtsRecovered: 'Bad Debts Recovered A/c',
  lossByFire: 'Loss by Fire A/c',
  debtors: 'Sundry Debtors A/c',
  creditors: 'Sundry Creditors A/c',
  inputCgst: 'Input CGST A/c',
  inputSgst: 'Input SGST A/c',
  inputIgst: 'Input IGST A/c',
  outputCgst: 'Output CGST A/c',
  outputSgst: 'Output SGST A/c',
  outputIgst: 'Output IGST A/c',
} as const;

export const partyAccount = (name: string) => `${name} A/c`;
export const loanAccount = (name: string) => `Loan from ${name} A/c`;

// ---------------------------------------------------------------- the cast

const FIRMS = [
  'Sahana Traders', 'Devika Stores', 'Rohan Electricals', 'Nazia Fabrics', 'Tashi Crafts', 'Prakash Hardware',
  'Ambika Stationers', 'Jaspreet Auto Parts', 'Mathew Provisions', 'Lata Footwear', 'Yusuf Crockery', 'Revathi Silks',
] as const;

const CUSTOMERS = [
  'Kiran Joshi', 'Anita Verma', 'Ramesh Iyer', 'Sunil Bajaj', 'Deepa Nair', 'Harish Gupta', 'Meenakshi Rao', 'Vinod Kulkarni',
] as const;

const SUPPLIERS = [
  'Bhatia Brothers', 'Rekha Stores', 'Ganesh Traders', 'Malhotra Agencies', 'Patel Suppliers', 'Krishna Enterprises', 'Gill Wholesalers',
] as const;

const LENDERS = ['Salim Ansari', 'Neha Kapoor', 'Pooja Sinha', 'Arvinder Sethi'] as const;

export interface Cast {
  firm: string;
  customer: string;
  supplier: string;
  lender: string;
}

export const pickCast = (rng: Rng): Cast => ({
  firm: rng.pick(FIRMS),
  customer: rng.pick(CUSTOMERS),
  supplier: rng.pick(SUPPLIERS),
  lender: rng.pick(LENDERS),
});

// ---------------------------------------------------------------- tax

/** A GST charge: CGST and SGST at `rate` each, or IGST at `rate`. */
export interface Tax {
  intra: boolean;
  rate: number;
}

export const INTRA_RATES = [2.5, 6, 9] as const;
export const INTER_RATES = [5, 12, 18] as const;

export const pickTax = (rng: Rng, intra = rng.bool()): Tax => ({ intra, rate: rng.pick(intra ? INTRA_RATES : INTER_RATES) });
export const taxText = (t: Tax) => (t.intra ? `CGST and SGST at ${t.rate}% each` : `IGST at ${t.rate}%`);
/** The whole tax rate, as a percentage. */
export const fullRate = (t: Tax) => (t.intra ? t.rate * 2 : t.rate);
export const taxOn = (t: Tax, value: number) => (value * fullRate(t)) / 100;

/** Input or output GST lines on `value`, on the given side. */
export function taxLines(t: Tax, value: number, which: 'input' | 'output', side: 'dr' | 'cr'): EntryLine[] {
  const part = (value * t.rate) / 100;
  if (t.intra) {
    return which === 'input'
      ? [{ account: AC.inputCgst, side, amount: part }, { account: AC.inputSgst, side, amount: part }]
      : [{ account: AC.outputCgst, side, amount: part }, { account: AC.outputSgst, side, amount: part }];
  }
  return [{ account: which === 'input' ? AC.inputIgst : AC.outputIgst, side, amount: part }];
}

// ---------------------------------------------------------------- objective bodies

export function mcqBody(
  rng: Rng,
  p: Omit<Body<McqQuestion>, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): Body<McqQuestion> | null {
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

export const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer text is `expected`, the options are distinct, and a key mistake is shown. */
export function mcqOk(q: McqQuestion, expected: string | null | undefined): boolean {
  return (
    optionText(q, q.answer) === expected &&
    new Set(q.options.map((o) => o.text)).size === 4 &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => e.value !== q.answer)
  );
}

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}

/** A true/false template over a fixed list of statements; each seed first draws the verdict. */
export function tfTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; items: TfItem[]; hints: string[]; conventions?: string[] }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng): Body<TfQuestion> {
      const truth = rng.bool();
      const item = rng.pick(p.items.filter((i) => i.answer === truth));
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [{ value: !item.answer, mistake: item.mistake, why: item.why, key: true }],
      };
    },
    verify(q) {
      const statement = q.prompt.text.slice(TF_ASK.length + 2);
      const item = p.items.find((i) => i.statement === statement);
      return item !== undefined && item.answer === q.answer && item.reason === q.reason && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- entries

/** One transaction: its sentence, and everything an entry question needs. */
export interface Spec {
  text: string;
  conventions: string[];
  /** Why the accounts are as they are, in one or two sentences. */
  why: string;
  answer: EntryLine[];
  narration: string;
  distractors: string[];
  errors: CommonError<EntryLine[]>[];
}

export const reversed = (lines: EntryLine[]): EntryLine[] => lines.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }));

/** 'Debit Rent A/c ₹ 5,000; credit Bank A/c ₹ 5,000' */
export function describeLines(lines: EntryLine[], fmt: (n: number) => string): string {
  const say = (side: 'dr' | 'cr') => lines.filter((l) => l.side === side).map((l) => `${l.account} ${fmt(l.amount)}`).join(', ');
  return `Debit ${say('dr')}; credit ${say('cr')}.`;
}

/** Every account an error uses, so that the mistake can actually be made on the screen. */
export const accountsIn = (errors: CommonError<EntryLine[]>[]) => [...new Set(errors.flatMap((e) => e.value.map((l) => l.account)))];

export const closingLine = (firm: string, rng: Rng) =>
  rng.pick([`Pass the journal entry in the books of ${firm}.`, `Journalise this in the books of ${firm}.`, `Record this as a journal entry of ${firm}.`]);

export const specBody = (rng: Rng, s: Spec, promptText: string, withHelp: { hints: string[]; working: EntryQuestion['working'] }): Body<EntryQuestion> | null =>
  entryBody(rng, {
    prompt: rich(promptText),
    conventions: s.conventions,
    hints: withHelp.hints,
    working: withHelp.working,
    explanation: s.why,
    answer: s.answer,
    narration: s.narration,
    distractors: [...s.distractors, ...accountsIn(s.errors)],
    errors: s.errors,
  });

/** An entry template over a transaction drawn by `make`; `read` rebuilds the entry from the printed sentence. */
export function entryTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  make: (rng: Rng, c: Cast) => Spec | null;
  hints: string[];
  read: (text: string) => EntryLine[] | null;
  fmt: (n: number) => string;
  marks?: number;
}): Template<EntryQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'entry', p.difficulty, p.marks ?? 2),
    generate(rng): Body<EntryQuestion> | null {
      const c = pickCast(rng);
      const s = p.make(rng, c);
      if (s === null) return null;
      return specBody(rng, s, `${s.text}\n\n${closingLine(c.firm, rng)}`, {
        hints: p.hints,
        working: [
          { title: 'Analyse', text: s.why },
          { title: 'Entry', text: describeLines(s.answer, p.fmt) },
        ],
      });
    },
    verify(q) {
      const expected = p.read(q.prompt.text);
      return expected !== null && entryOk(q, expected);
    },
  };
}

// ---------------------------------------------------------------- long answers

export function longOk(q: LongQuestion, checks: RegExp[]): boolean {
  return (
    q.steps.length === checks.length &&
    q.steps.every((s, i) => checks[i]?.test(s.text) ?? false) &&
    sumOf(q.steps.map((s) => s.marks)) === q.marks
  );
}
