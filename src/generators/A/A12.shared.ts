/**
 * Shared pieces for the A12 templates: makers, conventions, the labels of the printed cost tables, a
 * reader that works every cost figure out from a printed table alone (the verify route), and the
 * true/false, multiple-choice and long-answer builders. Bodies of numeric, entry and format questions
 * come from the shared accounts module, so A12 marks alike with A11.
 */
import { rich, table } from '@/content/rich';
import type { CommonError, Difficulty, LongQuestion, McqQuestion, NumericQuestion, QuestionKind, Table, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, near, readAmount, rupees, sumOf, type Body } from '../shared/accountsBody';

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
export { rich, table };

export const TOPIC = 'A12';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const T_FORM = 'Prepare the accounts in the horizontal (T) form.';
/** Where carriage on raw materials goes: printed whenever the answer depends on the row it sits in. */
export const CARRIAGE_DIRECT = 'Carriage on purchases of raw materials is shown as a direct expense, not inside raw materials consumed.';
export const DIRECT_MEANS = 'A direct expense is a cost, other than material or wages, incurred for a specific product.';
export const ROYALTY_DIRECT = 'Royalty or hire based on units produced is treated as a direct expense.';
export const PRIME_MEANS = `Prime cost = raw materials consumed + direct wages + direct expenses. ${ROYALTY_DIRECT}`;
export const FACTORY_MEANS = 'Factory cost = prime cost + factory overheads, before work-in-progress and by-products are brought in.';
export const COST_OF_PRODUCTION_MEANS = 'Cost of production = factory cost + opening work-in-progress - closing work-in-progress - by-product or scrap credit.';
export const BY_PRODUCT_CREDIT = 'By-products are credited to the Manufacturing Account at net realisable value, reducing the cost of the main product.';
export const SCRAP_CREDIT = 'Sale of scrap is credited to the Manufacturing Account, reducing the cost of the main product.';
export const AT_COST = 'Finished goods are transferred to the Trading Account at cost of production.';
export const AT_MARKET = 'Finished goods are transferred to the Trading Account at market price, and the stocks of finished goods are shown at cost.';

// ---------------------------------------------------------------- makers

export interface Maker {
  firm: string;
  owner: string;
  city: string;
  /** What is made: 'groundnut oil' */
  goods: string;
  /** The main raw material: 'groundnuts' */
  material: string;
  /** The subsidiary output: 'oil cake' */
  byProduct: string;
  /** True when the subsidiary output is scrap rather than a by-product. */
  scrap: boolean;
  /** The unit of output: 'tins' */
  unit: string;
}

const MAKERS: Maker[] = [
  { firm: 'Nilgiri Oil Mills', owner: 'Arun Kurup', city: 'Erode', goods: 'groundnut oil', material: 'groundnuts', byProduct: 'oil cake', scrap: false, unit: 'tins' },
  { firm: 'Kaveri Rice Mills', owner: 'Lakshmi Narayanan', city: 'Thanjavur', goods: 'polished rice', material: 'paddy', byProduct: 'rice bran', scrap: false, unit: 'bags' },
  { firm: 'Vindhya Flour Mills', owner: 'Rekha Tiwari', city: 'Indore', goods: 'wheat flour', material: 'wheat', byProduct: 'wheat bran', scrap: false, unit: 'bags' },
  { firm: 'Konkan Timber Works', owner: 'Sameer Naik', city: 'Ratnagiri', goods: 'wooden doors', material: 'timber', byProduct: 'sawdust', scrap: false, unit: 'doors' },
  { firm: 'Satpura Ginning Works', owner: 'Harsh Patil', city: 'Akola', goods: 'cotton lint', material: 'raw cotton', byProduct: 'cotton seed', scrap: false, unit: 'bales' },
  { firm: 'Malabar Coir Works', owner: 'Sheela Thomas', city: 'Alappuzha', goods: 'coir mats', material: 'coir fibre', byProduct: 'coir pith', scrap: false, unit: 'mats' },
  { firm: 'Deccan Steel Fabricators', owner: 'Zoya Siddiqui', city: 'Aurangabad', goods: 'steel almirahs', material: 'steel sheets', byProduct: 'steel scrap', scrap: true, unit: 'almirahs' },
  { firm: 'Ganga Brass Works', owner: 'Vinod Sharma', city: 'Moradabad', goods: 'brass lamps', material: 'brass ingots', byProduct: 'brass scrap', scrap: true, unit: 'lamps' },
  { firm: 'Sahyadri Pump Works', owner: 'Mandar Kulkarni', city: 'Kolhapur', goods: 'water pumps', material: 'iron castings', byProduct: 'iron scrap', scrap: true, unit: 'pumps' },
  { firm: 'Aravalli Tin Box Works', owner: 'Gurmeet Bedi', city: 'Alwar', goods: 'tin boxes', material: 'tin sheets', byProduct: 'tin scrap', scrap: true, unit: 'boxes' },
  { firm: 'Godavari Soap Works', owner: 'Padma Reddy', city: 'Rajahmundry', goods: 'washing soap', material: 'vegetable oil', byProduct: 'crude glycerine', scrap: false, unit: 'cartons' },
  { firm: 'Brahmaputra Tea Factory', owner: 'Ranjit Bora', city: 'Jorhat', goods: 'packed tea', material: 'green leaf', byProduct: 'tea waste', scrap: false, unit: 'chests' },
];

export const pickMaker = (rng: Rng): Maker => rng.pick(MAKERS);
export const pickYear = (rng: Rng) => rng.int(2022, 2025);
export const yearEnd = (y: number) => `31 March ${y + 1}`;
export const creditConvention = (m: Maker) => (m.scrap ? SCRAP_CREDIT : `${BY_PRODUCT_CREDIT} The by-product here is ${m.byProduct}.`);

// ---------------------------------------------------------------- printed cost tables

export const LB = {
  osRaw: 'Opening stock of raw materials',
  purchases: 'Purchases of raw materials',
  returns: 'Returns of raw materials to suppliers',
  csRaw: 'Closing stock of raw materials',
  carriage: 'Carriage on purchases',
  wages: 'Direct wages',
  royalty: 'Royalty based on units produced',
  hire: 'Hire of plant based on units produced',
  indirectWages: 'Wages for factory maintenance',
  stores: 'Stores and lubricants for repairs',
  rent: 'Factory rent',
  insurance: 'Insurance of factory shed',
  repairs: 'Repairs to plant',
  depPlant: 'Depreciation of plant',
  wipOpen: 'Opening work-in-progress',
  wipClose: 'Closing work-in-progress',
  byProduct: 'By-product at net realisable value',
  scrap: 'Sale of scrap',
  officeSalaries: 'Office salaries',
  officeRent: 'Office rent',
  carriageOut: 'Carriage outwards',
} as const;

const AMOUNT_HEAD = ['Item', 'Amount'];
export const costTable = (rows: [string, number][]): Table => table(AMOUNT_HEAD, rows.map(([label, n]) => [label, rupees(n)]));
/** A plain count with Indian grouping: '12,500'. */
export const count = (n: number) => rupees(n).replace('₹ ', '');
/** A count with its unit: '12,500 tins'. */
export const units = (n: number, unit: string) => `${count(n)} ${unit}`;

const RAW_PLUS = [LB.osRaw, LB.purchases];
const RAW_LESS = [LB.returns, LB.csRaw];
const DIRECT = [LB.carriage, LB.wages, LB.royalty, LB.hire];
const OVERHEADS = [LB.indirectWages, LB.stores, LB.rent, LB.insurance, LB.repairs, LB.depPlant];
const CREDITS = [LB.byProduct, LB.scrap];

/**
 * Every cost figure worked out from a printed table alone, by adding the rows of each class. A row that
 * is not printed counts as nil; office and selling rows count nowhere. `rawGiven` covers a table that
 * prints raw materials consumed as one figure.
 */
export function costsFromTable(rows: string[][]) {
  const val = (label: string) => {
    const row = rows.find((r) => r[0] === label);
    return row === undefined ? 0 : readAmount(row[1]);
  };
  const add = (labels: readonly string[]) => sumOf(labels.map(val));
  const raw = val('Raw materials consumed') + add(RAW_PLUS) - add(RAW_LESS);
  const prime = raw + add(DIRECT);
  const factory = prime + add(OVERHEADS);
  const production = factory + val(LB.wipOpen) - val(LB.wipClose) - add(CREDITS);
  return { raw, prime, factory, production };
}

export const rowsOf = (q: { prompt: { tables?: Table[] } }, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
/** The amount on the row whose first cell is `label`; NaN when absent. */
export const get = (rows: string[][], label: string) => readAmount(rows.find((r) => r[0] === label)?.[1]);

/** The common verify: the answer equals `want`, the key mistake is there and no error equals the answer. */
export function answerIs(q: NumericQuestion, want: number): boolean {
  return Number.isFinite(want) && near(q.answer, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));
}

// ---------------------------------------------------------------- true/false

export interface TfPair {
  /** The statement when it is true, and the statement when it is false. */
  yes: string;
  no: string;
  reason: string;
  /** Misconception behind answering false to the true statement. */
  doubt: string;
  /** Misconception behind answering true to the false statement. */
  accepted: string;
  why: string;
  working: string;
}

/**
 * A true/false template: one pair per seed, true or false by a fair draw. `judge` is a separate list of
 * patterns that settles the verdict from the prompt alone; verify fails when it disagrees or is silent.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  pairs: ((m: Maker, rng: Rng) => TfPair)[];
  hints: string[];
  conventions?: string[];
  judge: [RegExp, boolean][];
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng): Body<TfQuestion> {
      const pair = rng.pick(p.pairs)(pickMaker(rng), rng);
      const answer = rng.bool();
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${answer ? pair.yes : pair.no}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: pair.working }],
        explanation: `${answer ? 'True' : 'False'}. ${pair.reason}`,
        answer,
        reason: pair.reason,
        errors: [err(!answer, answer ? pair.doubt : pair.accepted, pair.why, true)],
      };
    },
    verify(q) {
      const hit = p.judge.find(([re]) => re.test(q.prompt.text));
      return hit !== undefined && hit[1] === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- multiple choice

type McqBody = Body<McqQuestion>;

export function mcqBody(
  rng: Rng,
  p: Omit<McqBody, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): McqBody | null {
  try {
    const { correct, errors: pool, ...rest } = p;
    const { options, answer, errors } = mcqFromErrors(rng, correct, pool);
    return { ...rest, options, answer, errors };
  } catch {
    return null;
  }
}

export const textOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
export const answerText = (q: McqQuestion) => textOf(q, q.answer);

// ---------------------------------------------------------------- long answers

export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((m: Maker) => string)[];
  steps: string[];
  /** One pattern per step: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): Body<LongQuestion> {
      const m = pickMaker(rng);
      return {
        prompt: rich(rng.pick(p.prompts)(m)),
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
