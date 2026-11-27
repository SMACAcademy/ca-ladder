/**
 * Shared pieces for the A11 final accounts templates: traders, dates, conventions, format rows and the
 * true/false builder. Rupee formatting, error tidying and the bodies of numeric, entry and format
 * questions come from the shared accounts module and are re-exported here for A11's own files.
 */
import type { Difficulty, FormatRow, QuestionKind, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, type Body } from '../shared/accountsBody';

export {
  entryBody,
  entryOk,
  err,
  formatBody,
  formatOk,
  line,
  near,
  numericBody,
  readAmount,
  roundToUnit,
  rupees,
  rupeesIn,
  sumOf,
  type Body,
} from '../shared/accountsBody';

export const TOPIC = 'A11';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const T_FORM = 'Prepare the accounts in the horizontal (T) form.';
export const NO_ENTRY_YET = 'No entry has been made in the books for any adjustment yet.';

// ---------------------------------------------------------------- traders and dates

export interface Trader {
  /** 'Meera Textiles' */
  firm: string;
  /** 'Meera Pillai', the proprietor */
  owner: string;
  /** 'Kochi' */
  city: string;
  /** What the firm sells: 'cotton fabrics' */
  goods: string;
}

const TRADERS: Trader[] = [
  { firm: 'Meera Textiles', owner: 'Meera Pillai', city: 'Kochi', goods: 'cotton fabrics' },
  { firm: 'Arjun Hardware Mart', owner: 'Arjun Mehta', city: 'Surat', goods: 'hardware and tools' },
  { firm: 'Kaveri Provision Stores', owner: 'Kaveri Natarajan', city: 'Madurai', goods: 'groceries' },
  { firm: 'Sahil Electricals', owner: 'Sahil Grover', city: 'Ludhiana', goods: 'electrical goods' },
  { firm: 'Tara Book House', owner: 'Tara Banerjee', city: 'Kolkata', goods: 'books and stationery' },
  { firm: 'Vikram Paints', owner: 'Vikram Rathore', city: 'Jaipur', goods: 'paints' },
  { firm: 'Nandini Footwear', owner: 'Nandini Rao', city: 'Mysuru', goods: 'footwear' },
  { firm: 'Imran Crockery House', owner: 'Imran Qureshi', city: 'Lucknow', goods: 'crockery' },
  { firm: 'Gurpreet Auto Spares', owner: 'Gurpreet Sandhu', city: 'Amritsar', goods: 'automobile spares' },
  { firm: 'Lakshmi Silk Emporium', owner: 'Lakshmi Iyer', city: 'Kanchipuram', goods: 'silk sarees' },
  { firm: 'Rohan Sports Corner', owner: 'Rohan Desai', city: 'Pune', goods: 'sports goods' },
  { firm: 'Fatima Dry Fruits', owner: 'Fatima Shaikh', city: 'Hyderabad', goods: 'dry fruits' },
  { firm: 'Anil Plywood Centre', owner: 'Anil Choudhary', city: 'Indore', goods: 'plywood and laminates' },
  { firm: 'Priya Toy World', owner: 'Priya Menon', city: 'Thrissur', goods: 'toys' },
  { firm: 'Deepak Steel Traders', owner: 'Deepak Agarwal', city: 'Raipur', goods: 'steel sheets' },
  { firm: 'Sunita Kitchenware', owner: 'Sunita Joshi', city: 'Nagpur', goods: 'kitchenware' },
];

export const TRADER_COUNT = TRADERS.length;

export const pickTrader = (rng: Rng): Trader => rng.pick(TRADERS);

export const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
] as const;

/** Calendar year of month index `i` (0 = April) in the financial year starting 1 April `y`. */
export const calendarYear = (y: number, i: number) => (i < 9 ? y : y + 1);
export const yearEnd = (y: number) => `31 March ${y + 1}`;
export const yearStart = (y: number) => `1 April ${y}`;
/** '1 October 2025': the first day of month `i` (0 = April) of the financial year starting `y`. */
export const firstOf = (y: number, i: number) => `1 ${MONTHS[i]} ${calendarYear(y, i)}`;
/** Month index (0 = April) of a month name; -1 when it is not one. */
export const monthIndex = (name: string) => MONTHS.findIndex((m) => m === name);
/** A financial year starting 1 April, 2022 to 2025. */
export const pickYear = (rng: Rng) => rng.int(2022, 2025);

// ---------------------------------------------------------------- words

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** '1 month', '9 months'. */
export const monthsText = (n: number) => (n === 1 ? '1 month' : `${n} months`);

// ---------------------------------------------------------------- formats

export const DR_CR = ['Dr ₹', 'Cr ₹'];
export const LIAB_ASSET = ['Liabilities ₹', 'Assets ₹'];

/** A row on the left (debit or liabilities) or the right (credit or assets) side. */
export const left = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [n, null], given } : { label, cells: [n, null] });
export const right = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [null, n], given } : { label, cells: [null, n] });
export const totalRow = (n: number): FormatRow => ({ label: 'Total', cells: [n, n], subtotal: true });

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
  working: string;
}

/**
 * A true/false template drawing one statement builder per seed. `judge` is an independent rule list
 * that decides the verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((t: Trader, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(pickTrader(rng), rng);
      if (item === null) return null;
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const verdict = p.judge(q.prompt.text);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}
