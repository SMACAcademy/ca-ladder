/**
 * Shared pieces for the E13 national income templates: template metadata, option formats in crore
 * and lakh, the item table every numeric question prints, readers for `verify`, the labels of the
 * national accounts items, and a true/false builder. The option builders (`numericMcq`, `textMcq`)
 * come from the shared objective-paper module, so Paper 4 options look the same as Paper 3 ones.
 */
import type { CommonError, Difficulty, McqQuestion, Table, TfQuestion, WorkingStep } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { count, err, numericMcq, readNumber, type McqBody, type OptionFormat } from '../shared/objective';

export {
  PERCENT,
  answerText,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  shows,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E13';

/** Static fields of a one-mark, four-option E13 MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- formats

/** '₹ 4,25,600 crore' */
export const crore = (n: number) => `₹ ${count(n)} crore`;
/** '₹ 245 lakh' */
export const lakh = (n: number) => `₹ ${count(n)} lakh`;

export const CRORE: OptionFormat = {
  dp: 0,
  text: crore,
  roundingNote: 'Amounts in the options are rounded to the nearest crore.',
};

export const LAKH: OptionFormat = {
  dp: 0,
  text: lakh,
  roundingNote: 'Amounts in the options are rounded to the nearest lakh.',
};

/** An index such as a GDP deflator, to two decimals: '128.57'. */
export const INDEX: OptionFormat = {
  dp: 2,
  text: (n) => roundTo(n, 2).toFixed(2),
  roundingNote: 'Index values in the options are rounded to two decimal places.',
};

/** '12.50%' */
export const pct2 = (n: number) => `${roundTo(n, 2).toFixed(2)}%`;

// ---------------------------------------------------------------- conventions

export const CRORE_YEAR = 'All figures are for one year and are in ₹ crore.';
export const LAKH_YEAR = 'All figures are for one year and are in ₹ lakh.';
export const NIT_RULE = 'Net indirect taxes = indirect taxes − subsidies.';
export const NFIA_RULE = 'Net factor income from abroad = factor income received from abroad − factor income paid to abroad.';
export const NI_IS_NNP_FC = 'National income means net national product at factor cost.';
export const DEFLATOR_BASE = 'The GDP deflator is 100 in the base year.';
export const PI_RULE =
  'Personal income = national income − corporation tax − undistributed profits − social security contributions + transfer payments received by households.';
export const DI_RULE = 'Personal disposable income = personal income − personal direct taxes paid by households.';
export const PRODUCT_TAXES =
  'Product taxes (such as GST and customs duty) are charged per unit of a product; production taxes (such as land revenue, stamp duty and professional tax) are paid whatever the output.';

/** Financial years used in scenarios. */
export const YEARS = ['2022-23', '2023-24', '2024-25', '2025-26'] as const;
export const nextYear = (y: string) => {
  const start = Number(y.slice(0, 4)) + 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};

/** A short scene-setter for an economy-wide question. */
export function economy(rng: Rng): string {
  const year = rng.pick(YEARS);
  return rng.pick([
    `The national accounts of an economy for ${year} show the following.`,
    `An economy reports these figures for ${year}.`,
    `The statistics office of a country publishes these figures for ${year}.`,
    `For ${year}, the accounts of an economy show the items below.`,
    `A country’s estimates for ${year} include the following.`,
  ]);
}

// ---------------------------------------------------------------- labels

export const L = {
  gdpMp: 'Gross domestic product at market prices',
  gnpMp: 'Gross national product at market prices',
  nnpMp: 'Net national product at market prices',
  ni: 'National income',
  pi: 'Personal income',
  gvaFc: 'Gross value added at factor cost',
  dep: 'Depreciation (consumption of fixed capital)',
  it: 'Indirect taxes',
  sub: 'Subsidies',
  fia: 'Factor income received from abroad',
  fpa: 'Factor income paid to abroad',
  pfce: 'Private final consumption expenditure',
  gfce: 'Government final consumption expenditure',
  gfcf: 'Gross fixed capital formation',
  stock: 'Change in stocks',
  exports: 'Exports of goods and services',
  imports: 'Imports of goods and services',
  coe: 'Compensation of employees',
  wages: 'Wages and salaries',
  employerSs: 'Employers’ contribution to social security schemes',
  rent: 'Rent',
  interest: 'Interest',
  profit: 'Profit',
  dividends: 'Dividends',
  corpTax: 'Corporation tax',
  undist: 'Undistributed profits',
  mixed: 'Mixed income of the self-employed',
  ss: 'Social security contributions',
  transfers: 'Transfer payments received by households',
  pensions: 'Old-age pensions paid by the government',
  scholarships: 'Scholarships paid by the government',
  directTax: 'Personal direct taxes',
  prodTax: 'Product taxes',
  prodSub: 'Product subsidies',
  pTax: 'Production taxes',
  pSub: 'Production subsidies',
  shares: 'Purchase of shares and bonds by households',
  secondHand: 'Purchase of second-hand goods by households',
} as const;

// ---------------------------------------------------------------- item tables and readers

/** A two-column table of items and amounts, in ₹ crore unless `unit` says otherwise. */
export function items(rows: [string, number][], unit = '₹ crore'): Table {
  return table(['Item', unit], rows.map(([label, value]) => [label, count(value)]));
}

/** The item table of a question read back as label → amount. */
export function itemsOf(q: { prompt: { tables?: Table[] } }, t = 0): Map<string, number> {
  const m = new Map<string, number>();
  for (const row of q.prompt.tables?.[t]?.rows ?? []) m.set(row[0] ?? '', readNumber(row[1]));
  return m;
}

/** Amount of an item, or NaN when the item is not printed. */
export const amount = (m: Map<string, number>, label: string) => m.get(label) ?? NaN;
/** Amount of an item, or 0 when the item is not printed. */
export const amountOr0 = (m: Map<string, number>, label: string) => m.get(label) ?? 0;

/** A round amount between lo and hi in steps of `by`. */
export const amt = (rng: Rng, lo: number, hi: number, by = 10) => rng.step(lo, hi, by);

/** A share of a total, rounded to a multiple of `by` (never zero). */
export const share = (total: number, pctLo: number, pctHi: number, rng: Rng, by = 10) =>
  Math.max(by, Math.round((total * rng.int(pctLo, pctHi)) / 100 / by) * by);

/** Working line: '₹ 1,000 crore + ₹ 200 crore − ₹ 50 crore = ₹ 1,150 crore'. */
export function sumLine(parts: [sign: '+' | '−', value: number][], total: number, fmt: (n: number) => string = crore): string {
  const body = parts.map(([s, v], i) => (i === 0 ? (s === '−' ? `−${fmt(v)}` : fmt(v)) : `${s} ${fmt(v)}`)).join(' ');
  return `${body} = ${fmt(total)}`;
}

/**
 * A four-option question on an item table: the prompt is the scene, the table and the ask; the
 * options are the answer and the named slips, in crore unless another format is given.
 */
export function aggregateMcq(
  rng: Rng,
  p: {
    intro: string;
    rows: [string, number][];
    ask: string;
    conventions: string[];
    hints: string[];
    working: WorkingStep[];
    explanation: string;
    answer: number;
    errors: CommonError<number>[];
    format?: OptionFormat;
    unit?: string;
  },
): McqBody | null {
  return numericMcq(rng, {
    prompt: rich(`${p.intro} ${p.ask}`, [items(p.rows, p.unit)]),
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    answer: p.answer,
    errors: p.errors,
    format: p.format ?? CRORE,
  });
}

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
  working: string;
  tables?: Table[];
  conventions?: string[];
}

type TfBody = Omit<TfQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/** Every learner-facing text line of a question prompt joined, for judges that read statements. */
export const statementOf = (q: TfQuestion) => q.prompt.text.split('\n\n').slice(1).join('\n\n');

/**
 * A two-mark true/false-with-reason template drawing one statement builder per seed. `judge`
 * decides the verdict from the printed question alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((rng: Rng) => TfItem | null)[];
  hints: string[];
  judge: (q: TfQuestion) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    id: `${TOPIC}.${p.name}`,
    topicId: TOPIC,
    conceptId: p.conceptId,
    kind: 'tf',
    difficulty: p.difficulty,
    version: p.version ?? 1,
    marks: 2,
    generate(rng): TfBody | null {
      const item = rng.pick(p.items)(rng);
      if (item === null) return null;
      return {
        prompt: item.tables
          ? { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}`, tables: item.tables }
          : { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}` },
        conventions: item.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const verdict = p.judge(q);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** A fixed conceptual true/false statement. */
export interface FixedTf {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}

/** Turn fixed statements into item builders. */
export const fixedItems = (list: FixedTf[]) =>
  list.map((s) => () => ({ ...s, working: s.reason }) as TfItem);

/** Verdict of a fixed statement printed in the question, or undefined when none matches. */
export function fixedVerdict(list: FixedTf[], q: TfQuestion): boolean | undefined {
  const s = statementOf(q);
  return list.find((f) => f.statement === s)?.answer;
}

/** Option text of the answer, for recognition verifies. */
export const correctText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
