/**
 * Shared pieces for the A22 bonus and rights templates: the scenes (a company with reserves and a
 * bonus ratio, a rights offer), the order in which reserves are used, convention sentences, ledger
 * names, readers that pull figures back out of a prompt for `verify`, and the numeric, true/false and
 * set-part builders. Whole-rupee entry bodies come from the shared accounts module.
 */
import type { CommonError, Difficulty, EntryLine, EntryQuestion, NumericQuestion, NumericUnit, QuestionKind, SetQuestion, Table, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatPercent, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { entryBody, err, line, near, readAmount, rupees, sumOf, type Body } from '../shared/accountsBody';

export { entryOk, err, line, near, readAmount, rupees, rupeesIn, sumOf } from '../shared/accountsBody';

export const TOPIC = 'A22';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const dr = (account: string, amount: number) => line(account, 'dr', amount);
export const cr = (account: string, amount: number) => line(account, 'cr', amount);

// ---------------------------------------------------------------- conventions

export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const BY_BANK = 'All money is received through the bank.';
export const RESOLVED = 'The articles allow the issue, the general meeting has authorised it, and the authorised capital is sufficient.';
export const ORDER =
  'To keep the reduction in free reserves to the minimum, the Capital Redemption Reserve and the Securities Premium are used in full first, then the General Reserve, and the Profit and Loss Account last.';
export const ORDER_USABLE =
  'To keep the reduction in free reserves to the minimum, the Capital Redemption Reserve and the Securities Premium that may be capitalised are used in full first, then the General Reserve, and the Profit and Loss Account last.';
export const ALL_TAKEN = 'Every right was taken up and the whole issue price was paid on acceptance.';
export const SCHEDULE_III = 'The balance sheet follows Schedule III, Division I, to the Companies Act, 2013.';
export const RIGHT_VALUE = 'The value of a right is the cum-right price less the ex-right price, per existing share held.';
export const ROUND_2 = 'Round the percentage to two decimal places.';

// ---------------------------------------------------------------- ledger names

export const AC = {
  bank: 'Bank A/c',
  capital: 'Equity Share Capital A/c',
  premium: 'Securities Premium A/c',
  crr: 'Capital Redemption Reserve A/c',
  genRes: 'General Reserve A/c',
  pl: 'Profit and Loss A/c',
  reval: 'Revaluation Reserve A/c',
  bonus: 'Bonus to Shareholders A/c',
  finalCall: 'Equity Share Final Call A/c',
  capRes: 'Capital Reserve A/c',
  dividend: 'Dividend A/c',
} as const;

// ---------------------------------------------------------------- names and counts

const COMPANIES = [
  'Nilgiri Textiles Ltd.',
  'Sahyadri Cements Ltd.',
  'Kaveri Polymers Ltd.',
  'Deccan Pharma Ltd.',
  'Ganga Agro Foods Ltd.',
  'Vindhya Steel Ltd.',
  'Konark Paper Mills Ltd.',
  'Malabar Spices Ltd.',
  'Thar Solar Power Ltd.',
  'Narmada Fertilisers Ltd.',
  'Brahmaputra Tea Estates Ltd.',
  'Aravali Motors Ltd.',
] as const;

const HOLDERS = [
  'Anil Mehta',
  'Farida Shaikh',
  'Gopal Rao',
  'Harpreet Kaur',
  'Jayesh Patel',
  'Kavitha Nair',
  'Manoj Tiwari',
  'Nandini Iyer',
  'Pradeep Das',
  'Rekha Joshi',
  'Suresh Pillai',
  'Tanvi Kulkarni',
] as const;

export const pickCompany = (rng: Rng): string => rng.pick(COMPANIES);
/** Two different shareholders. */
export const pickHolders = (rng: Rng): [string, string] => rng.shuffle(HOLDERS).slice(0, 2) as [string, string];

/** A count with Indian grouping: 1,20,000. */
export const grouped = (n: number) => rupees(n).replace('₹ ', '');
export const shares = (n: number) => `${grouped(n)} ${n === 1 ? 'share' : 'shares'}`;

/** A facts table of label and value rows. */
export const factsTable = (rows: [string, string][], caption = 'Details'): Table => table(['Detail', 'Figure'], rows, caption);
/** The value cell of the first row whose label starts with `label`, read as a number. */
export const factOf = (tb: Table | undefined, label: string): number => readAmount(tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
/** The value cell of the first row whose label starts with `label`, as text. */
export const factText = (tb: Table | undefined, label: string): string | undefined => tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];

/** The first capture group of a pattern, read as a number. */
export const numberAfter = (text: string, re: RegExp): number => readAmount(re.exec(text)?.[1]);

// ---------------------------------------------------------------- bonus scene

/** a bonus shares for every b held. */
const BONUS_RATIOS: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], [2, 3], [3, 4], [1, 10]];

export const pickBonusRatio = (rng: Rng): [number, number] => rng.pick(BONUS_RATIOS);
export const bonusWords = (a: number, b: number) => `${a} bonus ${a === 1 ? 'share' : 'shares'} for every ${b} shares held`;

/** Read 'a bonus shares for every b shares held'; null when absent. */
export function readBonusRatio(text: string): [number, number] | null {
  const m = /(\d+) bonus shares? for every (\d+) shares held/.exec(text);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export interface Reserves {
  crr: number;
  sp: number;
  gr: number;
  pl: number;
}

export interface BonusScene extends Reserves {
  company: string;
  face: number;
  /** Shares in issue before the bonus. */
  n: number;
  a: number;
  b: number;
  /** Bonus shares. */
  bs: number;
  /** Nominal value of the bonus shares. */
  value: number;
  reval: number;
}

const thousands = (x: number) => Math.round(x / 1000) * 1000;

/** A company whose reserves cover the bonus. `plUsed`: force the General Reserve to fall short, or to suffice. */
export function pickBonus(rng: Rng, opts: { plUsed?: boolean } = {}): BonusScene {
  const [a, b] = pickBonusRatio(rng);
  const face = rng.bool(0.75) ? 10 : 100;
  const n = b * (face === 10 ? 1000 : 100) * rng.int(4, 30);
  const bs = (n / b) * a;
  const value = bs * face;
  const part = (lo: number, hi: number, base = value) => thousands((base * rng.int(lo, hi)) / 100);
  const crr = part(8, 30);
  const sp = part(8, 30);
  const free = value - crr - sp;
  const plUsed = opts.plUsed ?? rng.bool(0.6);
  const gr = plUsed ? part(40, 85, free) : free + part(10, 50);
  const need = Math.max(0, free - gr);
  const pl = need + part(120, 200);
  return { company: pickCompany(rng), face, n, a, b, bs, value, crr, sp, gr, pl, reval: part(10, 60) };
}

/** The balance-sheet table of a bonus scene. */
export function bonusTable(s: Pick<BonusScene, 'n' | 'face' | keyof Reserves | 'reval'>, opts: { reval?: boolean } = {}): Table {
  return factsTable(
    [
      ['Equity shares in issue, fully paid', grouped(s.n)],
      ['Face value per share', rupees(s.face)],
      ['Capital Redemption Reserve', rupees(s.crr)],
      ['Securities Premium (collected in cash)', rupees(s.sp)],
      ...(opts.reval === true ? ([['Revaluation Reserve', rupees(s.reval)]] as [string, string][]) : []),
      ['General Reserve', rupees(s.gr)],
      ['Profit and Loss Account (credit balance)', rupees(s.pl)],
    ],
    'Before the bonus issue',
  );
}

/** Read a bonus table back. */
export function readBonusTable(tb: Table | undefined) {
  return {
    n: factOf(tb, 'Equity shares in issue'),
    face: factOf(tb, 'Face value'),
    crr: factOf(tb, 'Capital Redemption Reserve'),
    sp: factOf(tb, 'Securities Premium'),
    reval: factOf(tb, 'Revaluation Reserve'),
    gr: factOf(tb, 'General Reserve'),
    pl: factOf(tb, 'Profit and Loss Account'),
  };
}

export interface Used {
  crr: number;
  sp: number;
  gr: number;
  pl: number;
}

/** How much of each reserve a bonus of `value` takes, in the stated order. */
export function reservesUsed(value: number, r: Reserves): Used {
  const crr = Math.min(value, r.crr);
  const sp = Math.min(value - crr, r.sp);
  const gr = Math.min(value - crr - sp, r.gr);
  return { crr, sp, gr, pl: value - crr - sp - gr };
}

/** The journal lines that charge the reserves with a bonus: zero lines are left out. */
export function bonusLines(u: Used, value: number): EntryLine[] {
  const debits: [string, number][] = [[AC.crr, u.crr], [AC.premium, u.sp], [AC.genRes, u.gr], [AC.pl, u.pl]];
  return [...debits.filter(([, x]) => x > 0).map(([ac, x]) => dr(ac, x)), cr(AC.bonus, value)];
}

// ---------------------------------------------------------------- rights scene

/** o existing shares carry n new shares. */
const RIGHTS_RATIOS: [number, number][] = [[2, 1], [3, 1], [4, 1], [5, 1], [3, 2], [5, 2], [5, 3], [10, 1]];

export interface Rights {
  o: number;
  n: number;
  face: number;
  issue: number;
  cum: number;
  ex: number;
}

export const rightsWords = (n: number, o: number) => `${n} new ${n === 1 ? 'share' : 'shares'} for every ${o} shares held`;

/**
 * A rights offer built backwards from a whole step k, so that the ex-right price is a whole rupee:
 * ex = issue + o × k and cum = ex + n × k. k keeps (o + n) × k even, so that the plain average of the
 * cum-right and issue prices is also a whole rupee and the key mistake is an exact figure.
 */
export function pickRights(rng: Rng, opts: { face?: number; premium?: boolean } = {}): Rights {
  const [o, n] = rng.pick(RIGHTS_RATIOS);
  const face = opts.face ?? (rng.bool(0.75) ? 10 : 100);
  const premium = opts.premium === false ? 0 : opts.premium === true ? (face === 10 ? rng.pick([2, 5, 10, 15, 20]) : rng.pick([10, 25, 40, 50])) : rng.bool(0.25) ? 0 : face === 10 ? rng.pick([2, 5, 10, 15, 20]) : rng.pick([10, 25, 40, 50]);
  const issue = face + premium;
  const k = ((o + n) % 2 === 0 ? 1 : 2) * rng.int(1, face === 10 ? 4 : 12);
  const ex = issue + o * k;
  return { o, n, face, issue, cum: ex + n * k, ex };
}

export function rightsTable(r: Rights): Table {
  return factsTable(
    [
      ['Rights offer', rightsWords(r.n, r.o)],
      ['Face value per share', rupees(r.face)],
      ['Issue price per new share', rupees(r.issue)],
      ['Cum-right market price per share', rupees(r.cum)],
    ],
    'The rights offer',
  );
}

/** Read a rights table back; the ex-right price is worked from the printed figures. */
export function readRights(tb: Table | undefined): Rights | null {
  const m = /^(\d+) new shares? for every (\d+) shares held$/.exec(factText(tb, 'Rights offer') ?? '');
  if (m === null) return null;
  const n = Number(m[1]);
  const o = Number(m[2]);
  const face = factOf(tb, 'Face value');
  const issue = factOf(tb, 'Issue price');
  const cum = factOf(tb, 'Cum-right');
  if (![face, issue, cum].every(Number.isFinite)) return null;
  return { o, n, face, issue, cum, ex: (o * cum + n * issue) / (o + n) };
}

// ---------------------------------------------------------------- numeric bodies

type Static = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type NumericBody = Omit<NumericQuestion, Static>;

/**
 * Keep only exact slips: a figure that is not whole (percentages: rounded to two places as the question
 * says) is dropped, never rounded. Drops any that equal the answer or are not above zero, keeps the first
 * of equal values (a key mistake wins). Null when the key mistake is lost or fewer than three remain.
 */
function tidy(answer: number, unit: NumericUnit, errors: CommonError<number>[]): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e0 of errors) {
    const value = unit === 'percent' ? roundTo(e0.value, 2) : e0.value;
    if (!Number.isFinite(value) || !(value > 0) || (unit !== 'percent' && !isWhole(value))) continue;
    if (Math.abs(value - answer) <= (unit === 'percent' ? 0.01 : 1e-6)) continue;
    const e = { ...e0, value: unit === 'percent' ? value : Math.round(value) };
    const at = out.findIndex((x) => near(x.value, e.value));
    if (at === -1) out.push(e);
    else if (e.key === true && out[at]?.key !== true) out[at] = e;
  }
  return out.some((e) => e.key === true) && out.length >= 3 ? out : null;
}

export function numericBody(p: Omit<NumericBody, 'tolerance' | 'display' | 'unit' | 'errors'> & { unit?: NumericUnit; errors: CommonError<number>[] }): NumericBody | null {
  const unit = p.unit ?? 'rupees';
  const percent = unit === 'percent';
  if (!(p.answer > 0) || (!percent && !isWhole(p.answer))) return null;
  const answer = percent ? roundTo(p.answer, 2) : Math.round(p.answer);
  const errors = tidy(answer, unit, p.errors);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit,
    answer,
    tolerance: percent ? 0.01 : 0,
    display: percent ? formatPercent(answer) : unit === 'count' ? shares(answer) : rupees(answer),
    errors,
  };
}

// ---------------------------------------------------------------- set parts

export interface EntryPart {
  text: string;
  conventions: string[];
  explanation: string;
  answer: EntryLine[];
  narration: string;
  distractors: string[];
  errors: CommonError<EntryLine[]>[];
  marks: number;
}

/** The entry parts of a set, with their item ids; null when any part cannot be built. */
export function buildParts(rng: Rng, setId: string, version: number, seed: number, conceptId: string, difficulty: EntryQuestion['difficulty'], parts: EntryPart[], offset = 0): EntryQuestion[] | null {
  const out: EntryQuestion[] = [];
  for (const [i, p] of parts.entries()) {
    const { text, marks, ...rest } = p;
    const body: Body<EntryQuestion> | null = entryBody(rng, { ...rest, prompt: rich(text), hints: [], working: [] });
    if (body === null) return null;
    out.push({ id: `gen:${setId}:${version}:${seed}#${i + 1 + offset}`, templateId: setId, topicId: TOPIC, conceptId, kind: 'entry', difficulty, marks, ...body });
  }
  return out;
}

export const allEntriesOk = (q: SetQuestion, want: EntryLine[][], ok: (q: EntryQuestion, w: EntryLine[]) => boolean) =>
  want.every((w, i) => {
    const it = q.items[i];
    return it !== undefined && it.kind === 'entry' && ok(it, w);
  }) && sumOf(q.items.map((x) => x.marks)) === q.marks;

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

export interface Scene {
  company: string;
  holder: string;
}

type TfBody = Omit<TfQuestion, Static>;

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/**
 * A true/false template drawing one item per seed. `judge` is an independent rule list that decides the
 * verdict from the prompt alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  version?: number;
  items: ((s: Scene) => TfItem)[];
  hints: string[];
  conventions?: string[];
  judge: [RegExp, boolean][];
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version),
    generate(rng): TfBody {
      const [holder] = pickHolders(rng);
      const item = rng.pick(p.items)({ company: pickCompany(rng), holder });
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const rule = p.judge.find(([re]) => re.test(q.prompt.text));
      return rule !== undefined && rule[1] === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}
