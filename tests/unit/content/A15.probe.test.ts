/**
 * Examiner probe for A15. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions) with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. Each test also records which branch every seed took (two or three partners, fixed or
 * fluctuating capitals, drawings pattern, before or after commission, guarantee split, salary or none,
 * debit or credit balances, true or false verdict of each statement, mcq direction, dispute or item)
 * and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type {
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A15';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

// ---------------------------------------------------------------- reading the printed question

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** '₹ 1,20,000' or '8%' as a number. */
function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rows = (q: Question, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
const rowOf = (q: Question, test: (first: string) => boolean): string[] => rows(q).find((r) => test(r[0] ?? '')) ?? [];
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const ratioOf = (s: string): number[] => (/ratio (\d+(?::\d+)+)/.exec(s)?.[1] ?? '').split(':').map(Number);
/** Month index (0 = April) of a printed date. */
const monthIdx = (date: string) => MONTHS.findIndex((m) => date.includes(m));
/** First calendar year of the financial year named 'year ended 31 March YYYY'. */
const fyStart = (s: string) => Number(/year ended 31 March (\d{4})/.exec(s)?.[1] ?? NaN) - 1;
/** A first-of-month date belongs to the financial year: April-December in the first year, January-March in the next. */
const dateInYear = (date: string, start: number) => {
  const i = monthIdx(date);
  const y = Number(/(\d{4})$/.exec(date)?.[1] ?? NaN);
  return i >= 0 && y === (i < 9 ? start : start + 1);
};
/** A rate from a convention line. */
function convRate(q: Question, re: RegExp): number {
  for (const c of q.conventions) {
    const m = re.exec(c);
    if (m?.[1]) return Number(m[1]);
  }
  return NaN;
}
const iocRate = (q: Question) => convRate(q, /^Interest on capital is allowed at (\d+)% a year/);
const iodRate = (q: Question) => convRate(q, /^Interest on drawings is charged at (\d+)% a year/);
const isFixed = (q: Question) => q.conventions.some((c) => c.startsWith('The partners’ capitals are fixed'));
const keyOf = (q: NumericQuestion) => q.errors.find((e) => e.key === true)?.value;

/** Interest at r% a year for m months. */
const int = (amount: number, r: number, m = 12) => (amount * r * m) / 1200;

const lineKey = (l: EntryLine) => `${l.side}|${l.account}|${Math.round(l.amount)}`;
const sameLines = (a: EntryLine[], b: EntryLine[]) => a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();
const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });
const nonZero = (ls: EntryLine[]) => ls.filter((l) => Math.round(l.amount) !== 0);

/** Format rows compared as a label-to-cells table, order aside. */
type Rows = Record<string, (number | null)[]>;
function rowsDiffer(got: FormatRow[], want: Rows): string | null {
  const g: Rows = {};
  for (const r of got) g[r.label] = r.cells.map((c) => (c === null ? null : Math.round(c)));
  const labels = new Set([...Object.keys(g), ...Object.keys(want)]);
  for (const l of labels) {
    const a = JSON.stringify(g[l] ?? 'missing');
    const b = JSON.stringify((want[l] ?? 'missing') === 'missing' ? 'missing' : (want[l] ?? []).map((c) => (c === null ? null : Math.round(c))));
    if (a !== b) return `${l}: got ${a}, want ${b}`;
  }
  return null;
}

/** Columnar partners' account worked from the opening balances (credit positive) and the year's items. */
function partnerAccounts(opening: number[], p: { draws: number[]; iods: number[]; iocs: number[]; salary: number[]; commission: number[]; profit: number[] }): Rows {
  const n = opening.length;
  const at = (xs: number[], i: number) => xs[i] ?? 0;
  const closing = opening.map((o, i) => o + at(p.iocs, i) + at(p.salary, i) + at(p.commission, i) + at(p.profit, i) - at(p.draws, i) - at(p.iods, i));
  const out: Rows = {};
  const put = (label: string, cells: number[]) => {
    if (cells.some((c) => Math.round(c) !== 0)) out[label] = cells.map((c) => (Math.round(c) === 0 ? null : c));
  };
  put('To Balance b/d', opening.map((o) => Math.max(-o, 0)));
  put('To Drawings A/c', p.draws);
  put('To Interest on Drawings A/c', p.iods);
  put('To Balance c/d', closing.map((k) => Math.max(k, 0)));
  put('By Balance b/d', opening.map((o) => Math.max(o, 0)));
  put('By Interest on Capital A/c', p.iocs);
  put('By Salary A/c', p.salary);
  put('By Commission A/c', p.commission);
  put('By Profit and Loss Appropriation A/c', p.profit);
  put('By Balance c/d', closing.map((k) => Math.max(-k, 0)));
  out.Total = [...Array(n).keys()].map((j) => sum(Object.entries(out).filter(([l]) => l.startsWith('To ')).map(([, c]) => c[j] ?? 0)));
  return out;
}

/** Every column of a two-sided columnar account balances. */
function columnsBalance(rs: FormatRow[], n: number): boolean {
  for (let j = 0; j < n; j++) {
    const side = (p: string) => sum(rs.filter((r) => !r.subtotal && r.label.startsWith(p)).map((r) => r.cells[j] ?? 0));
    if (!near(side('To '), side('By '))) return false;
  }
  return true;
}

// ---------------------------------------------------------------- branch bookkeeping

function track() {
  const seen = new Set<string>();
  const bad: string[] = [];
  return {
    hit: (b: string) => seen.add(b),
    fail: (seed: number, msg: string) => bad.push(`${seed}: ${msg}`),
    done: (required: string[]) => {
      expect(bad.slice(0, 5)).toEqual([]);
      expect(required.filter((b) => !seen.has(b))).toEqual([]);
    },
  };
}

/** The partners named before 'are partners' / 'share profits', in the order the ratio follows. */
const listed3 = (t: string) => /(\w+), (\w+) and (\w+) (?:are partners|share profits|share the profits)/.exec(t)?.slice(1) ?? [];

// ================================================================ numeric

describe('A15 probe: interest on drawings', () => {
  it('unknown dates: six months on the named partner’s drawings only', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.iod-no-dates', s);
      const who = /charged to (\w+)\.$/.exec(q.prompt.text)?.[1] ?? '';
      const d = num(rowOf(q, (c) => c === who)[1]);
      const other = num(rowOf(q, (c) => c !== who && c !== '')[1]);
      const r = iodRate(q);
      const want = int(d, r, 6);
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (keyOf(q) !== Math.round(int(d, r))) tr.fail(s, 'key is not the full year');
      if (!q.errors.some((e) => e.value === Math.round(int(d + other, r, 6)))) tr.fail(s, 'both-partners slip missing');
      tr.hit(/not recorded/.test(q.prompt.text) ? 'wording-1' : 'wording-2');
      tr.hit(`rate-${r}`);
    }
    tr.done(['wording-1', 'wording-2', 'rate-5', 'rate-12']);
  });

  it('dated drawings: complete months from each date to 31 March, dates inside the year', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.iod-dated-drawings', s);
      const r = iodRate(q);
      const start = fyStart(q.prompt.text);
      let want = 0;
      let full = 0;
      for (const [date = '', amt] of rows(q)) {
        if (!dateInYear(date, start)) tr.fail(s, `date ${date} outside the year`);
        want += int(num(amt), r, 12 - monthIdx(date));
        full += int(num(amt), r);
        tr.hit(monthIdx(date) >= 9 ? 'date-in-next-calendar-year' : 'date-april-to-december');
      }
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (keyOf(q) !== Math.round(full)) tr.fail(s, 'key is not a full year');
      tr.hit(/withdrew the amounts below/.test(q.prompt.text) ? 'wording-1' : 'wording-2');
    }
    tr.done(['wording-1', 'wording-2', 'date-in-next-calendar-year', 'date-april-to-december']);
  });

  it('equal drawings: the average period follows the timing (instalment by instalment)', () => {
    const MONTHS_OUT: [RegExp, string, number[]][] = [
      [/at the beginning of every month/, 'month-start', Array.from({ length: 12 }, (_, i) => 12 - i)],
      [/in the middle of every month/, 'month-mid', Array.from({ length: 12 }, (_, i) => 11.5 - i)],
      [/at the end of every month/, 'month-end', Array.from({ length: 12 }, (_, i) => 11 - i)],
      [/at the beginning of every quarter \(1 April, 1 July, 1 October and 1 January\)/, 'quarter-start', [12, 9, 6, 3]],
      [/at the end of every quarter \(30 June, 30 September, 31 December and 31 March\)/, 'quarter-end', [9, 6, 3, 0]],
    ];
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.iod-even-pattern', s);
      const t = q.prompt.text;
      const p = MONTHS_OUT.find(([re]) => re.test(t));
      if (!p) {
        tr.fail(s, 'no pattern');
        continue;
      }
      const a = rupeesIn(t)[0] ?? NaN;
      const r = iodRate(q);
      const want = sum(p[2].map((m) => int(a, r, m)));
      const total = a * p[2].length;
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      // Key: the six-month rule for unknown dates; for mid-month drawings (which do average six) a full year.
      const key = p[1] === 'month-mid' ? int(total, r) : int(total, r, 6);
      if (keyOf(q) !== Math.round(key)) tr.fail(s, `key ${keyOf(q)} want ${key}`);
      tr.hit(p[1]);
    }
    tr.done(['month-start', 'month-mid', 'month-end', 'quarter-start', 'quarter-end']);
  });

  it('product method: sum of amount x months to 31 March, one month’s interest on it', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.iod-product-method', s);
      const r = iodRate(q);
      const start = fyStart(q.prompt.text);
      const product = sum(rows(q).map(([d = '', a]) => num(a) * (12 - monthIdx(d))));
      const fromApril = sum(rows(q).map(([d = '', a]) => num(a) * monthIdx(d)));
      if (!rows(q).every(([d = '']) => dateInYear(d, start))) tr.fail(s, 'date outside the year');
      if (!near(q.answer, (product * r) / 1200)) tr.fail(s, `answer ${q.answer}`);
      if (keyOf(q) !== Math.round((fromApril * r) / 1200)) tr.fail(s, 'key is not months from 1 April');
      tr.hit(`${rows(q).length}-drawings`);
      if (rows(q).some(([d = '']) => monthIdx(d) === 0)) tr.hit('drawing-on-1-april');
    }
    tr.done(['3-drawings', '4-drawings', '5-drawings', 'drawing-on-1-april']);
  });
});

describe('A15 probe: interest on capital', () => {
  it('full year: on the opening capital of the named partner', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.ioc-full-year', s);
      const who = /interest on capital for (\w+) for/.exec(q.prompt.text)?.[1] ?? '';
      const row = rowOf(q, (c) => c === who);
      const r = iocRate(q);
      if (!near(q.answer, int(num(row[1]), r))) tr.fail(s, `answer ${q.answer}`);
      if (keyOf(q) !== Math.round(int(num(row[2]), r))) tr.fail(s, 'key is not the closing capital');
      tr.hit(num(row[2]) > num(row[1]) ? 'closing-above' : 'closing-below');
      tr.hit(/provides for interest on capital/.test(q.prompt.text) ? 'wording-1' : 'wording-2');
    }
    tr.done(['closing-above', 'closing-below', 'wording-1', 'wording-2']);
  });

  it('changes in capital: each amount for its months in the business', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.ioc-with-changes', s);
      const r = iocRate(q);
      const start = fyStart(q.prompt.text);
      let want = 0;
      let adds = false;
      let wds = false;
      for (const [date = '', what = '', amt] of rows(q)) {
        if (!dateInYear(date, start)) tr.fail(s, `date ${date}`);
        const m = 12 - monthIdx(date);
        if (/start of the year/.test(what)) want += int(num(amt), r);
        else if (/introduced/.test(what)) [want, adds] = [want + int(num(amt), r, m), true];
        else if (/withdrawn/.test(what)) [want, wds] = [want - int(num(amt), r, m), true];
        else tr.fail(s, `row ${what}`);
      }
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      tr.hit(adds && wds ? 'both' : adds ? 'add' : 'withdraw');
    }
    tr.done(['add', 'withdraw', 'both']);
  });

  it('opening worked back from the closing capital, with and without capital introduced', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.ioc-opening-from-closing', s);
      const r = iocRate(q);
      const k = num(rowOf(q, (c) => /’s capital on 31 March/.test(c))[1]);
      const d = num(rowOf(q, (c) => /^Drawings/.test(c))[1]);
      const sh = num(rowOf(q, (c) => /^Share of profit/.test(c))[1]);
      const add = rowOf(q, (c) => /^Additional capital introduced on/.test(c));
      const A = add.length ? num(add[1]) : 0;
      const m = add.length ? 12 - monthIdx(add[0] ?? '') : 0;
      const opening = k + d - sh - A;
      const want = int(opening, r) + int(A, r, m);
      if (!(opening > 0) || !near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (keyOf(q) !== Math.round(int(k, r))) tr.fail(s, 'key is not the closing capital');
      if (add.length && !q.conventions.some((c) => /capital introduced from the date/.test(c))) tr.fail(s, 'no part-year convention');
      tr.hit(add.length ? 'with-capital-introduced' : 'opening-only');
    }
    tr.done(['with-capital-introduced', 'opening-only']);
  });

  it('profit short of interest: shared in the ratio of interest due', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.ioc-insufficient-profit', s);
      const t = q.prompt.text;
      const r = iocRate(q);
      const P = rupeesIn(t)[0] ?? NaN;
      const due = rows(q).map((row) => int(num(row[1]), r));
      const at = rows(q).findIndex((row) => t.includes(`credited to ${row[0]} as interest`));
      const ratio = ratioOf(t);
      const share = (ratio[at] ?? 0) / sum(ratio);
      const want = (P * (due[at] ?? 0)) / sum(due);
      if (!(P < sum(due)) || !near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (keyOf(q) !== Math.round(due[at] ?? NaN)) tr.fail(s, 'key is not the full interest');
      const charge = (due[at] ?? 0) - (sum(due) - P) * share;
      if (Math.round(charge) !== Math.round(want) && !q.errors.some((e) => e.value === Math.round(charge) && /charge/.test(e.mistake))) tr.fail(s, 'charge slip missing');
      tr.hit(`${rows(q).length}-partners`);
      tr.hit(/^The deed of/.test(t) ? 'wording-2' : 'wording-1');
    }
    tr.done(['2-partners', '3-partners', 'wording-1', 'wording-2']);
  });
});

describe('A15 probe: rules when the deed is silent', () => {
  it('a partner’s loan earns 6% a year from its date, whatever is asked', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.loan-interest-default', s);
      const t = q.prompt.text;
      const L = rupeesIn(t)[0] ?? NaN;
      const date = /On (\d+ \w+ \d{4})/.exec(t)?.[1] ?? '';
      const asked = Number(/interest at (\d+)% a year/.exec(t)?.[1] ?? NaN);
      const m = 12 - monthIdx(date);
      if (!dateInYear(date, fyStart(t))) tr.fail(s, `date ${date}`);
      if (!near(q.answer, int(L, 6, m))) tr.fail(s, `answer ${q.answer}`);
      if (keyOf(q) !== Math.round(int(L, asked, m))) tr.fail(s, 'key is not the rate asked');
      tr.hit(`asked-${asked}`);
      tr.hit(/says nothing/.test(t) ? 'wording-1' : 'wording-2');
    }
    tr.done(['asked-9', 'asked-10', 'asked-12', 'asked-15', 'wording-1', 'wording-2']);
  });

  it('no deed: loan interest at 6% charged first, the rest shared equally', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.default-profit-share', s);
      const t = q.prompt.text;
      const [L = NaN, P = NaN] = rupeesIn(t);
      const date = /\bon (\d+ \w+ \d{4})/i.exec(t)?.[1] ?? '';
      const m = 12 - monthIdx(date);
      const n = rows(q).length;
      const who = /(?:Find|work out) (\w+)’s share/.exec(t)?.[1] ?? '';
      const caps = rows(q).map((row) => num(row[1]));
      const at = rows(q).findIndex((row) => row[0] === who);
      const D = P - int(L, 6, m);
      if (!near(q.answer, D / n)) tr.fail(s, `answer ${q.answer} want ${D / n}`);
      if (keyOf(q) !== Math.round((D * (caps[at] ?? 0)) / sum(caps))) tr.fail(s, 'key is not the capital ratio');
      // The full-year slip is shown for a part-year loan, unless it gives the same figure as the asked-rate slip.
      const asked = Number(/interest at (\d+)% a year|asking for (\d+)% interest/.exec(t)?.slice(1).find(Boolean) ?? NaN);
      const fullYear = q.errors.some((e) => /full year/.test(e.mistake));
      const distinct = Math.round((P - int(L, 6)) / n) !== Math.round((P - int(L, asked, m)) / n);
      if (fullYear !== (m < 12 && distinct)) tr.fail(s, `full-year slip ${fullYear ? 'shown' : 'missing'}`);
      if (!distinct && m < 12) tr.hit('full-year-equals-asked-rate');
      tr.hit(`${n}-partners`);
      tr.hit(m === 12 ? 'loan-on-1-april' : 'loan-during-year');
    }
    tr.done(['2-partners', '3-partners', 'loan-on-1-april', 'loan-during-year']);
  });
});

describe('A15 probe: commission and shares of profit', () => {
  it('commission before or after charging itself', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.commission-on-profit', s);
      const t = q.prompt.text;
      const c = Number(/commission of (\d+)%/.exec(t)?.[1] ?? NaN);
      const P = rupeesIn(t)[0] ?? NaN;
      const after = /after charging such commission/.test(t);
      if (!after && !/before charging the commission/.test(t)) tr.fail(s, 'basis not stated');
      // After: K = c% of (P - K).
      const want = after ? (P * c) / (100 + c) : (P * c) / 100;
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (keyOf(q) !== Math.round(after ? (P * c) / 100 : (P * c) / (100 + c))) tr.fail(s, 'key is not the other basis');
      tr.hit(after ? 'after' : 'before');
      tr.hit(`c-${c}`);
    }
    tr.done(['after', 'before', 'c-5', 'c-10', 'c-20', 'c-25']);
  });

  it('share of the remaining profit after interest, salary and interest on drawings', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.share-after-appropriations', s);
      const t = q.prompt.text;
      const [P = NaN, sal = NaN] = rupeesIn(t);
      const r = Number(/interest on capital at (\d+)% a year/.exec(t)?.[1] ?? NaN);
      const ratio = ratioOf(t);
      const who = /(?:Find|work out) (\w+)’s share/.exec(t)?.[1] ?? '';
      const at = rows(q).findIndex((row) => row[0] === who);
      const D = P + sum(rows(q).map((row) => num(row[2]))) - sum(rows(q).map((row) => int(num(row[1]), r))) - 12 * sal;
      const want = (D * (ratio[at] ?? 0)) / sum(ratio);
      if (r !== iocRate(q) || !near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      tr.hit(`${rows(q).length}-partners`);
      tr.hit(/^The Profit and Loss Account/.test(t) ? 'wording-2' : 'wording-1');
    }
    tr.done(['2-partners', '3-partners', 'wording-1', 'wording-2']);
  });
});

describe('A15 probe: guarantees', () => {
  it('one guarantor bears the whole deficiency', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.guarantee-by-one-partner', s);
      const t = q.prompt.text;
      const names = listed3(t);
      const ratio = ratioOf(t);
      const [G = NaN, P = NaN] = rupeesIn(t);
      const guarantor = /borne by (\w+) alone|and (\w+) alone makes good/.exec(t)?.slice(1).find(Boolean) ?? '';
      const guaranteed = /that (\w+)’s share of profit|deed, (\w+) is guaranteed/.exec(t)?.slice(1).find(Boolean) ?? '';
      const who = /(?:Find|is) (\w+)’s final share/.exec(t)?.[1] ?? '';
      const base = ratio.map((x) => (P * x) / sum(ratio));
      const gi = names.indexOf(guaranteed);
      const def = Math.max(0, G - (base[gi] ?? 0));
      const fin = base.map((b, i) => (names[i] === guarantor ? b - def : i === gi ? Math.max(G, b) : b));
      const want = fin[names.indexOf(who)] ?? NaN;
      if (!(def > 0) || !near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      tr.hit(who === guarantor ? 'asked-guarantor' : 'asked-other-partner');
      tr.hit(/borne by/.test(t) ? 'wording-1' : 'wording-2');
    }
    tr.done(['asked-guarantor', 'asked-other-partner', 'wording-1', 'wording-2']);
  });

  it('two guarantors: equally, in a stated ratio, or in their own profit ratio', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.guarantee-shared', s);
      const t = q.prompt.text;
      const names = listed3(t);
      const ratio = ratioOf(t);
      const [G = NaN, P = NaN] = rupeesIn(t);
      const guaranteed = /guaranteed (\w+) a minimum|deed guarantees (\w+) at least/.exec(t)?.slice(1).find(Boolean) ?? '';
      const pair = /(\w+) and (\w+) bear any deficiency/.exec(t)?.slice(1) ?? [];
      const who = /(?:Find|Work out) (\w+)’s final/.exec(t)?.[1] ?? '';
      const base = ratio.map((x) => (P * x) / sum(ratio));
      const def = G - (base[names.indexOf(guaranteed)] ?? 0);
      const stated = /deficiency in the ratio (\d+):(\d+)/.exec(t);
      let split: number[];
      let kind: string;
      if (/deficiency equally/.test(t)) [split, kind] = [[1, 1], 'equal'];
      else if (/between themselves/.test(t)) [split, kind] = [pair.map((p) => ratio[names.indexOf(p ?? '')] ?? 0), 'own-ratio'];
      else [split, kind] = [[Number(stated?.[1]), Number(stated?.[2])], 'stated'];
      const k = pair.indexOf(who);
      const want = (base[names.indexOf(who)] ?? 0) - (def * (split[k] ?? NaN)) / sum(split);
      if (!(def > 0) || k < 0 || names.indexOf(guaranteed) !== 2 || !near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      tr.hit(kind);
      tr.hit(`asked-guarantor-${k}`);
    }
    tr.done(['equal', 'own-ratio', 'stated', 'asked-guarantor-0', 'asked-guarantor-1']);
  });
});

describe('A15 probe: capital and current accounts', () => {
  it('closing fluctuating capital', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.closing-capital-fluctuating', s);
      const v = (re: RegExp) => num(rowOf(q, (c) => re.test(c))[1]);
      const c = v(/^Capital on 1 April/);
      const want = c + int(c, iocRate(q)) + 12 * v(/^Salary \(a month\)/) + v(/^Share of profit/) - v(/^Drawings/) - v(/^Interest on drawings/);
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      tr.hit(/^Capitals in/.test(q.prompt.text) ? 'wording-2' : 'wording-1');
    }
    tr.done(['wording-1', 'wording-2']);
  });

  it('current account balance: debit or credit opening, salary or none, debit or credit closing', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.current-account-balance', s);
      const cell = (re: RegExp) => rowOf(q, (c) => re.test(c))[1];
      const openText = cell(/^Current account on/) ?? '';
      const open = (/^Debit/.test(openText) ? -1 : 1) * num(openText);
      const salRow = rowOf(q, (c) => /^Salary/.test(c));
      const want =
        open + int(num(cell(/^Fixed capital/)), iocRate(q)) + (salRow.length ? 12 * num(salRow[1]) : 0) + num(cell(/^Share of profit/)) - num(cell(/^Drawings/)) - num(cell(/^Interest on drawings/));
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (!q.display.startsWith(want > 0 ? 'Credit balance' : 'Debit balance')) tr.fail(s, `display ${q.display}`);
      tr.hit(open > 0 ? 'opening-credit' : 'opening-debit');
      tr.hit(salRow.length ? 'salary' : 'no-salary');
      tr.hit(want > 0 ? 'closing-credit' : 'closing-debit');
    }
    tr.done(['opening-credit', 'opening-debit', 'salary', 'no-salary', 'closing-credit', 'closing-debit']);
  });

  it('past adjustment: interest (and salary) due less the same total in the profit ratio', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A15.past-adjustment-net-effect', s);
      const t = q.prompt.text;
      const r = Number(/interest on capital at (\d+)% a year/.exec(t)?.[1] ?? NaN);
      const sal = /(\w+)’s salary of ₹ ([\d,]+) a month/.exec(t);
      const ratio = ratioOf(t);
      const who = /adjustment (?:to|needed in) (\w+)’s current/.exec(t)?.[1] ?? '';
      const due = rows(q).map((row) => int(num(row[1]), r) + (sal && sal[1] === row[0] ? 12 * num(sal[2]) : 0));
      const at = rows(q).findIndex((row) => row[0] === who);
      const want = (due[at] ?? 0) - (sum(due) * (ratio[at] ?? 0)) / sum(ratio);
      if (!near(q.answer, want)) tr.fail(s, `answer ${q.answer} want ${want}`);
      if (!q.display.startsWith(want > 0 ? 'Credit of' : 'Debit of')) tr.fail(s, `display ${q.display}`);
      if (keyOf(q) !== Math.round(-want)) tr.fail(s, 'key is not the reversed direction');
      tr.hit(`${rows(q).length}-partners`);
      tr.hit(sal ? 'with-salary' : 'interest-only');
      tr.hit(want > 0 ? 'credit' : 'debit');
    }
    tr.done(['2-partners', '3-partners', 'with-salary', 'interest-only', 'credit', 'debit']);
  });
});

// ================================================================ true / false

/** Each statement builder is recognised by its own words; the verdict is the examiner's ruling. */
function tfProbe(id: string, rules: [RegExp, string, boolean | ((s: string) => boolean)][]) {
  const tr = track();
  for (const s of SEEDS) {
    const q = build<TfQuestion>(id, s);
    const statement = q.prompt.text.split('\n\n')[1] ?? '';
    const rule = rules.find(([re]) => re.test(statement));
    if (!rule) {
      tr.fail(s, `unrecognised statement: ${statement}`);
      continue;
    }
    const verdict = typeof rule[2] === 'function' ? rule[2](statement) : rule[2];
    if (q.answer !== verdict) tr.fail(s, `${rule[1]}: answer ${q.answer}`);
    if (q.errors.length !== 1 || q.errors[0]?.value !== !verdict || q.errors[0]?.key !== true) tr.fail(s, 'error is not the opposite verdict');
    if (!/[.]$/.test(q.reason) || q.reason.length < 20) tr.fail(s, 'reason missing');
    tr.hit(`${rule[1]}:${verdict}`);
  }
  return tr;
}

describe('A15 probe: true or false', () => {
  it('deed silent', () => {
    tfProbe('A15.tf-deed-silent', [
      [/divided between them in the ratio of their capitals/, 'capital-ratio', false],
      [/is entitled to a salary for running/, 'salary-claimed', false],
      [/over and above capital\. .*entitled to interest at 6% a year on it/, 'loan-6', true],
      [/is still entitled to interest on capital at 6% a year/, 'capital-6', false],
      [/Interest must still be charged on each partner’s drawings/, 'drawings-charged', false],
      [/never agreed a profit-sharing ratio\. The year’s profit is therefore shared equally/, 'equal-share', true],
      [/gets no salary for this work/, 'no-salary', true],
      [/no interest is charged on the amounts they withdraw/, 'no-iod', true],
    ]).done(['capital-ratio:false', 'salary-claimed:false', 'loan-6:true', 'capital-6:false', 'drawings-charged:false', 'equal-share:true', 'no-salary:true', 'no-iod:true']);
  });

  it('charge or appropriation', () => {
    tfProbe('A15.tf-charge-or-appropriation', [
      [/made a loss .* Interest on \w+’s loan to the firm must still be paid/, 'loan-in-loss', true],
      [/salary .* debited to the Profit and Loss Account as an expense/, 'salary-to-pl', false],
      [/rent .* debited to the Profit and Loss Appropriation Account/, 'rent-to-appropriation', false],
      [/Interest charged on the drawings .* credited to the Profit and Loss Appropriation Account/, 'iod-credit', true],
      [/makes a loss, interest on capital, which its deed treats as an appropriation .* still credited/, 'ioc-in-loss', false],
      [/salary .* debited to the Profit and Loss Appropriation Account\.$/, 'salary-to-appropriation', true],
    ]).done(['loan-in-loss:true', 'salary-to-pl:false', 'rent-to-appropriation:false', 'iod-credit:true', 'ioc-in-loss:false', 'salary-to-appropriation:true']);
  });

  it('fixed and fluctuating capitals', () => {
    tfProbe('A15.tf-fixed-fluctuating', [
      [/keeps its partners’ capitals fixed\. \w+’s drawings .* debited to \w+’s capital account/, 'drawings-to-capital', false],
      [/keeps fixed capitals\. At the year end, a partner’s current account may show a debit balance/, 'current-debit', true],
      [/fluctuating capital method, each partner .* a separate current account/, 'fluctuating-two-accounts', false],
      [/keeps fixed capitals\. When \w+ brings in additional capital .* credited to \w+’s capital account/, 'capital-introduced', true],
      [/keeps fluctuating capitals, so the balance .* changes every year/, 'fluctuating-moves', true],
    ]).done(['drawings-to-capital:false', 'current-debit:true', 'fluctuating-two-accounts:false', 'capital-introduced:true', 'fluctuating-moves:true']);
  });

  it('LLP and firm', () => {
    tfProbe('A15.tf-llp-and-firm', [
      [/LLP is a separate legal entity, so it can own property/, 'separate-entity', true],
      [/partner of .* LLP is personally liable, without limit/, 'unlimited-llp', false],
      [/LLP must have at least two designated partners, and at least one of them must be resident in India/, 'designated', true],
      [/firm .* comes into existence only when it is registered/, 'registration', false],
      [/LLP comes to an end if one of its partners dies/, 'death', false],
      [/partner of the partnership firm .* has unlimited liability/, 'firm-unlimited', true],
    ]).done(['separate-entity:true', 'unlimited-llp:false', 'designated:true', 'registration:false', 'death:false', 'firm-unlimited:true']);
  });

  it('interest on drawings at an average period: the stated figure checked instalment by instalment', () => {
    const PATTERN: [RegExp, string, number[]][] = [
      [/at the beginning of every month/, 'month-start', Array.from({ length: 12 }, (_, i) => 12 - i)],
      [/in the middle of every month/, 'month-mid', Array.from({ length: 12 }, (_, i) => 11.5 - i)],
      [/at the end of every month/, 'month-end', Array.from({ length: 12 }, (_, i) => 11 - i)],
      [/at the beginning of every quarter/, 'quarter-start', [12, 9, 6, 3]],
      [/at the end of every quarter/, 'quarter-end', [9, 6, 3, 0]],
    ];
    const check = (st: string) => {
      const p = PATTERN.find(([re]) => re.test(st));
      const [a = NaN, stated = NaN] = rupeesIn(st);
      const r = Number(/drawings at (\d+)% a year/.exec(st)?.[1] ?? NaN);
      return p !== undefined && near(sum(p[2].map((m) => int(a, r, m))), stated);
    };
    tfProbe(
      'A15.tf-iod-average-period',
      PATTERN.map(([re, name]) => [re, name, check] as [RegExp, string, (s: string) => boolean]),
    ).done(PATTERN.flatMap(([, name]) => [`${name}:true`, `${name}:false`]));
  });

  it('guarantee', () => {
    const figure = (st: string) => {
      const names = listed3(st);
      const ratio = ratioOf(st);
      const [G = NaN, P = NaN, stated = NaN] = rupeesIn(st);
      const base = ratio.map((x) => (P * x) / sum(ratio));
      const def = Math.max(0, G - (base[2] ?? 0));
      return names.length === 3 && near((base[0] ?? 0) - def, stated);
    };
    tfProbe('A15.tf-guarantee', [
      [/alone has guaranteed \w+ a minimum share of profit\. Any shortfall .* borne by \w+ and \w+ in their profit-sharing ratio/, 'shared-by-non-guarantor', false],
      [/more than the guaranteed amount, \w+ receives the actual share/, 'actual-above-minimum', true],
      [/alone has guaranteed that \w+’s share will be at least .* final share is/, 'figure', figure],
    ]).done(['shared-by-non-guarantor:false', 'actual-above-minimum:true', 'figure:true', 'figure:false']);
  });

  it('past adjustment', () => {
    tfProbe('A15.tf-past-adjustment', [
      [/whose partners’ capitals are fluctuating, finds that interest on capital was left out\. .* one adjustment entry through the partners’ capital accounts/, 'one-entry', true],
      [/changes the total of the partners’ capitals/, 'total-changes', false],
      [/credited with the full interest on that partner’s capital and nothing else/, 'full-interest', false],
      [/share profits equally and have equal capitals .* no adjustment entry is needed/, 'nil-effect', true],
    ]).done(['one-entry:true', 'total-changes:false', 'full-interest:false', 'nil-effect:true']);
  });
});

// ================================================================ multiple choice

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrongTexts = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
const mcqShape = (q: McqQuestion) =>
  q.options.length === 4 && new Set(q.options.map((o) => o.text)).size === 4 && q.errors.length === 3 && q.errors.some((e) => e.key === true) && q.errors.every((e) => e.value !== q.answer);

describe('A15 probe: multiple choice', () => {
  it('charge or appropriation, both directions', () => {
    const tr = track();
    const CHARGE: [RegExp, string][] = [[/^Interest on \w+’s loan to the firm$/, 'loan'], [/^Rent paid to \w+ for the firm’s use/, 'rent'], [/^Salary of the firm’s manager/, 'manager']];
    const APPROP: [RegExp, string][] = [[/^Interest on \w+’s capital$/, 'ioc'], [/^Salary to \w+ under the deed$/, 'salary'], [/^Commission to \w+ under the deed$/, 'commission']];
    const kindOf = (x: string) => CHARGE.find(([re]) => re.test(x))?.[1] ?? APPROP.find(([re]) => re.test(x))?.[1] ?? '?';
    const isCharge = (x: string) => CHARGE.some(([re]) => re.test(x));
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A15.mcq-charge-or-appropriation', s);
      const wantCharge = /a charge against profit, debited to the Profit and Loss Account\?$/.test(q.prompt.text);
      if (!wantCharge && !/an appropriation of profit, debited to the Profit and Loss Appropriation Account\?$/.test(q.prompt.text)) tr.fail(s, 'direction');
      if (!mcqShape(q) || isCharge(answerText(q)) !== wantCharge || wrongTexts(q).some((w) => isCharge(w) === wantCharge || kindOf(w) === '?')) tr.fail(s, `answer ${answerText(q)}`);
      tr.hit(`${wantCharge ? 'charge' : 'appropriation'}:${kindOf(answerText(q))}`);
    }
    tr.done(['charge:loan', 'charge:rent', 'appropriation:ioc', 'appropriation:salary', 'appropriation:commission']);
  });

  it('average period for each timing of equal drawings', () => {
    const tr = track();
    const PERIOD: [RegExp, string, number][] = [
      [/at the beginning of every month/, 'month-start', 6.5],
      [/in the middle of every month/, 'month-mid', 6],
      [/at the end of every month/, 'month-end', 5.5],
      [/at the beginning of every quarter/, 'quarter-start', 7.5],
      [/at the end of every quarter/, 'quarter-end', 4.5],
      [/on dates that were not recorded/, 'unknown', 6],
    ];
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A15.mcq-average-period', s);
      const p = PERIOD.find(([re]) => re.test(q.prompt.text));
      if (!p || !mcqShape(q) || answerText(q) !== `${p[2]} months`) tr.fail(s, `answer ${answerText(q)}`);
      if (p) tr.hit(p[1]);
    }
    tr.done(PERIOD.map(([, name]) => name));
  });

  it('LLP or firm, both directions', () => {
    const tr = track();
    const LLP = [/separate legal entity with perpetual succession/, /liability is limited to the agreed contribution/, /at least two designated partners/, /exists only after it is incorporated/];
    const FIRM = [/unlimited liability/, /Indian Partnership Act, 1932/, /need not be registered/, /no legal existence separate/];
    const BOTH = [/needs at least two partners/, /share profits as they agree/];
    const which = (x: string) => (LLP.some((re) => re.test(x)) ? 'llp' : FIRM.some((re) => re.test(x)) ? 'firm' : BOTH.some((re) => re.test(x)) ? 'both' : '?');
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A15.mcq-llp-or-firm', s);
      const llp = /true of an LLP but not of a partnership firm\?$/.test(q.prompt.text);
      const want = llp ? 'llp' : 'firm';
      if (!mcqShape(q) || which(answerText(q)) !== want || wrongTexts(q).some((w) => which(w) === want || which(w) === '?')) tr.fail(s, `answer ${answerText(q)}`);
      tr.hit(want);
      if (wrongTexts(q).some((w) => which(w) === 'both')) tr.hit('shared-feature-distractor');
    }
    tr.done(['llp', 'firm', 'shared-feature-distractor']);
  });

  it('placement under fixed capitals for every item', () => {
    const tr = track();
    const ITEMS: [RegExp, string, string][] = [
      [/the salary allowed to (\w+) under the deed/, 'current', 'Credit'],
      [/interest on (\w+)’s capital/, 'current', 'Credit'],
      [/(\w+)’s share of the year’s profit/, 'current', 'Credit'],
      [/(\w+)’s drawings during the year/, 'current', 'Debit'],
      [/interest charged on (\w+)’s drawings/, 'current', 'Debit'],
      [/(\w+)’s share of the year’s loss/, 'current', 'Debit'],
      [/additional capital brought in by (\w+)/, 'capital', 'Credit'],
      [/capital permanently withdrawn by (\w+)/, 'capital', 'Debit'],
    ];
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A15.mcq-fixed-capital-placement', s);
      const ask = /Where should (.*) be recorded\?$/.exec(q.prompt.text)?.[1] ?? '';
      const item = ITEMS.find(([re]) => re.test(ask));
      const x = item ? (item[0].exec(ask)?.[1] ?? '') : '';
      if (!item || !mcqShape(q) || answerText(q) !== `${item[2]} side of ${x}’s ${item[1]} account`) tr.fail(s, `answer ${answerText(q)} for ${ask}`);
      if (/Where is/.test(q.prompt.text) || /drawings during the year is recorded/.test(q.explanation)) tr.fail(s, 'singular verb with a plural item');
      if (item) tr.hit(item[0].source);
    }
    tr.done(ITEMS.map(([re]) => re.source));
  });

  it('share of a deficiency borne by one of two guarantors', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A15.mcq-guarantee-borne', s);
      const t = q.prompt.text;
      const ratio = ratioOf(t);
      const split = /deficiency in the ratio (\d+):(\d+)/.exec(t);
      const [G = NaN, P = NaN] = rupeesIn(t);
      const def = G - (P * (ratio[2] ?? 0)) / sum(ratio);
      const s1 = Number(split?.[1]);
      const s2 = Number(split?.[2]);
      const want = (def * s2) / (s1 + s2);
      const shown = num(answerText(q));
      if (!(def > 0) || !mcqShape(q) || !near(shown, want)) tr.fail(s, `answer ${shown} want ${want}`);
      tr.hit(`split-${s1}:${s2}`);
    }
    tr.done(['split-2:1', 'split-3:2', 'split-1:1', 'split-3:1', 'split-1:2']);
  });

  it('deed silent: each dispute', () => {
    const tr = track();
    const RULING: [RegExp, string, string][] = [
      [/asks for interest on capital at/, 'capital-interest', 'No interest on capital'],
      [/never agreed how to share profits/, 'profit-ratio', 'Equally'],
      [/says nothing about interest on such loans/, 'loan-interest', '6% a year, whether or not the firm makes a profit'],
      [/no agreement on remuneration/, 'salary', 'No salary or other remuneration'],
    ];
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A15.mcq-deed-silent', s);
      const r = RULING.find(([re]) => re.test(q.prompt.text));
      if (!r || !mcqShape(q) || answerText(q) !== r[2]) tr.fail(s, `answer ${answerText(q)}`);
      if (r) tr.hit(r[1]);
    }
    tr.done(RULING.map(([, name]) => name));
  });
});

// ================================================================ long answers

describe('A15 probe: long answers', () => {
  it('one mark a step, current law in the firm-and-LLP answer, both prompt wordings', () => {
    const tr = track();
    const FACTS = [/body corporate/, /unlimited, joint and several/, /agreed contribution/, /Indian Partnership Act, 1932/, /registration is optional/, /Limited Liability Partnership Act, 2008/, /no more than 50/, /two designated partners, one resident in India/, /perpetual succession/];
    for (const id of ['A15.long-firm-vs-llp', 'A15.long-fixed-vs-fluctuating', 'A15.long-deed-silent-rules', 'A15.long-deed-contents']) {
      const prompts = new Set<string>();
      for (const s of SEEDS) {
        const q = build<LongQuestion>(id, s);
        if (q.marks !== q.steps.length || !q.steps.every((st) => st.marks === 1)) tr.fail(s, `${id} marks`);
        if (id === 'A15.long-firm-vs-llp' && !FACTS.every((re) => q.steps.some((st) => re.test(st.text)))) tr.fail(s, 'firm/LLP fact missing');
        if (id === 'A15.long-deed-silent-rules' && !q.steps.some((st) => /6% a year, a charge payable even if there is a loss/.test(st.text))) tr.fail(s, 'loan rule');
        prompts.add(q.prompt.text.replace(/[A-Z]\w+/g, 'N').slice(0, 30));
      }
      if (prompts.size >= 2) tr.hit(`${id}:both-wordings`);
    }
    tr.done(['A15.long-firm-vs-llp:both-wordings', 'A15.long-fixed-vs-fluctuating:both-wordings', 'A15.long-deed-silent-rules:both-wordings', 'A15.long-deed-contents:both-wordings']);
  });
});

// ================================================================ journal entries

const partnerAc = (fixed: boolean) => (x: string) => `${x}’s ${fixed ? 'Current' : 'Capital'} A/c`;

describe('A15 probe: journal entries', () => {
  it('interest on capital through Interest on Capital A/c, to current or capital accounts', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A15.entry-interest-on-capital', s);
      const fixed = isFixed(q);
      const r = iocRate(q);
      const iocs = rows(q).map((row) => int(num(row[1]), r));
      const want = [dr('Interest on Capital A/c', sum(iocs)), ...rows(q).map((row, i) => cr(partnerAc(fixed)(row[0] ?? ''), iocs[i] ?? 0))];
      if (!sameLines(q.answer, want) || !want.every((l) => q.accounts.includes(l.account))) tr.fail(s, 'entry');
      tr.hit(fixed ? 'fixed' : 'fluctuating');
    }
    tr.done(['fixed', 'fluctuating']);
  });

  it('interest on drawings through Interest on Drawings A/c, six months, from current or capital accounts', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A15.entry-interest-on-drawings', s);
      const fixed = isFixed(q);
      const r = iodRate(q);
      const iods = rows(q).map((row) => int(num(row[1]), r, 6));
      const want = [...rows(q).map((row, i) => dr(partnerAc(fixed)(row[0] ?? ''), iods[i] ?? 0)), cr('Interest on Drawings A/c', sum(iods))];
      if (!sameLines(q.answer, want)) tr.fail(s, 'entry');
      tr.hit(fixed ? 'fixed' : 'fluctuating');
    }
    tr.done(['fixed', 'fluctuating']);
  });

  it('a partner’s loan: 6% from its date, credited to the loan account', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A15.entry-loan-interest', s);
      const t = q.prompt.text;
      const L = rupeesIn(t)[0] ?? NaN;
      const date = /On (\d+ \w+ \d{4})/.exec(t)?.[1] ?? '';
      const lender = /On \d+ \w+ \d{4}, (\w+)/.exec(t)?.[1] ?? '';
      const amount = int(L, 6, 12 - monthIdx(date));
      if (!sameLines(q.answer, [dr('Interest on Loan A/c', amount), cr(`${lender}’s Loan A/c`, amount)])) tr.fail(s, 'entry');
      if (!q.conventions.includes('Interest on a partner’s loan is credited to that partner’s loan account.')) tr.fail(s, 'loan-account convention');
      tr.hit(monthIdx(date) === 0 ? 'whole-year' : 'part-year');
      tr.hit(/hoping for/.test(t) ? 'wording-2' : 'wording-1');
    }
    tr.done(['whole-year', 'part-year', 'wording-1', 'wording-2']);
  });

  it('guarantee: guarantor(s) debited, guaranteed partner credited', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A15.entry-guarantee', s);
      const t = q.prompt.text;
      const [x = '', y = '', z = ''] = listed3(t);
      const ratio = ratioOf(t);
      const [G = NaN, P = NaN] = rupeesIn(t);
      const def = G - (P * (ratio[2] ?? 0)) / sum(ratio);
      const stated = /deficiency in the ratio (\d+):(\d+)/.exec(t);
      const alone = new RegExp(`${x} alone bears any deficiency`).test(t);
      const split = alone ? [1, 0] : [Number(stated?.[1]), Number(stated?.[2])];
      const want = nonZero([dr(`${x}’s Capital A/c`, (def * (split[0] ?? 0)) / sum(split)), dr(`${y}’s Capital A/c`, (def * (split[1] ?? 0)) / sum(split)), cr(`${z}’s Capital A/c`, def)]);
      if (!(def > 0) || !sameLines(q.answer, want)) tr.fail(s, 'entry');
      const key = q.errors.find((e) => e.key === true);
      if (alone && !/between \w+ and \w+ in their profit-sharing ratio/.test(key?.mistake ?? '')) tr.fail(s, `key mistake ${key?.mistake}`);
      tr.hit(alone ? 'alone' : 'two-guarantors');
    }
    tr.done(['alone', 'two-guarantors']);
  });

  it('past adjustment: one entry of net effects through current accounts', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A15.entry-past-adjustment', s);
      const t = q.prompt.text;
      const r = Number(/interest on capital at (\d+)% a year/.exec(t)?.[1] ?? NaN);
      const ratio = ratioOf(t);
      const due = rows(q).map((row) => int(num(row[1]), r));
      const net = due.map((d, i) => d - (sum(due) * (ratio[i] ?? 0)) / sum(ratio));
      const want = nonZero(rows(q).map((row, i) => ((net[i] ?? 0) >= 0 ? cr(`${row[0]}’s Current A/c`, net[i] ?? 0) : dr(`${row[0]}’s Current A/c`, -(net[i] ?? 0)))));
      if (!sameLines(q.answer, want)) tr.fail(s, 'entry');
      tr.hit(`${rows(q).length}-partners`);
      if (net.some((v) => Math.round(v) === 0)) tr.hit('a-partner-unaffected');
    }
    tr.done(['2-partners', '3-partners']);
  });
});

// ================================================================ formats and sets

/** The appropriation account worked from the figures, label to cells. */
function appropriation(p: { names: string[]; ratio: number[]; caps: number[]; iods: number[]; r: number; P: number; salaried: string; salary: number; commissioned: string; c: number }): Rows {
  const iocs = p.caps.map((c) => int(c, p.r));
  const commission = (p.P * p.c) / 100;
  const left = p.P + sum(p.iods) - sum(iocs) - 12 * p.salary - commission;
  const out: Rows = {};
  p.names.forEach((x, i) => (out[`To Interest on Capital: ${x}`] = [iocs[i] ?? 0, null]));
  out[`To Salary: ${p.salaried}`] = [12 * p.salary, null];
  out[`To Commission: ${p.commissioned}`] = [commission, null];
  p.names.forEach((x, i) => (out[`To Share of Profit: ${x}`] = [(left * (p.ratio[i] ?? 0)) / sum(p.ratio), null]));
  out['By Profit and Loss A/c'] = [null, p.P];
  p.names.forEach((x, i) => (out[`By Interest on Drawings: ${x}`] = [null, p.iods[i] ?? 0]));
  out.Total = [p.P + sum(p.iods), p.P + sum(p.iods)];
  return out;
}

describe('A15 probe: accounts in form', () => {
  it('appropriation account, two or three partners, both wordings', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A15.format-appropriation-account', s);
      const t = q.prompt.text;
      const [P = NaN, salary = NaN] = rupeesIn(t);
      const want = appropriation({
        names: rows(q).map((row) => row[0] ?? ''),
        ratio: ratioOf(t),
        caps: rows(q).map((row) => num(row[1])),
        iods: rows(q).map((row) => num(row[2])),
        r: iocRate(q),
        P,
        salaried: /a month to (\w+)|(\w+) draws a salary/.exec(t)?.slice(1).find(Boolean) ?? '',
        salary,
        commissioned: /commission to (\w+) of|(\w+) gets a commission/.exec(t)?.slice(1).find(Boolean) ?? '',
        c: Number(/(\d+)% of (?:that|the) net profit/.exec(t)?.[1] ?? NaN),
      });
      const diff = rowsDiffer(q.answer, want);
      if (diff) tr.fail(s, diff);
      if (!q.answer.every((r) => r.given === true || q.labels.includes(r.label))) tr.fail(s, 'label not offered');
      tr.hit(`${rows(q).length}-partners`);
      tr.hit(/^The Profit and Loss Account/.test(t) ? 'wording-2' : 'wording-1');
    }
    tr.done(['2-partners', '3-partners', 'wording-1', 'wording-2']);
  });

  it('fluctuating capital accounts in columnar form', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A15.format-capital-accounts-fluctuating', s);
      const t = q.prompt.text;
      const [sal = NaN, D = NaN] = rupeesIn(t);
      const ratio = ratioOf(t);
      const r = iocRate(q);
      const names = rows(q).map((row) => row[0] ?? '');
      const salaried = /(\w+) gets a salary|(\w+) was paid a salary/.exec(t)?.slice(1).find(Boolean) ?? '';
      const caps = rows(q).map((row) => num(row[1]));
      const want = partnerAccounts(caps, {
        draws: rows(q).map((row) => num(row[2])),
        iods: rows(q).map((row) => num(row[3])),
        iocs: caps.map((c) => int(c, r)),
        salary: names.map((x) => (x === salaried ? 12 * sal : 0)),
        commission: names.map(() => 0),
        profit: ratio.map((x) => (D * x) / sum(ratio)),
      });
      const diff = rowsDiffer(q.answer, want);
      if (diff || !columnsBalance(q.answer, 2)) tr.fail(s, diff ?? 'columns do not balance');
      tr.hit(`salaried-${names.indexOf(salaried)}`);
    }
    tr.done(['salaried-0', 'salaried-1']);
  });

  it('fixed capitals: current accounts from debit and credit openings, closing either way', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A15.format-current-accounts-fixed', s);
      const t = q.prompt.text;
      const [sal = NaN, D = NaN] = rupeesIn(t);
      const ratio = ratioOf(t);
      const r = iocRate(q);
      const r2 = Number(/interest on drawings at (\d+)%|drawings bore interest at (\d+)%/.exec(t)?.slice(1).find(Boolean) ?? NaN);
      const names = rows(q).map((row) => row[0] ?? '');
      const salaried = /a month to (\w+), and|(\w+) was entitled to a salary/.exec(t)?.slice(1).find(Boolean) ?? '';
      const opening = rows(q).map((row) => (/^Debit/.test(row[2] ?? '') ? -1 : 1) * num(row[2]));
      const draws = rows(q).map((row) => num(row[3]));
      const want = partnerAccounts(opening, {
        draws,
        iods: draws.map((d) => int(d, r2, 6)),
        iocs: rows(q).map((row) => int(num(row[1]), r)),
        salary: names.map((x) => (x === salaried ? 12 * sal : 0)),
        commission: names.map(() => 0),
        profit: ratio.map((x) => (D * x) / sum(ratio)),
      });
      const diff = rowsDiffer(q.answer, want);
      if (diff || !columnsBalance(q.answer, 2)) tr.fail(s, diff ?? 'columns do not balance');
      tr.hit(q.answer.some((row) => row.label === 'By Balance c/d') ? 'a-closing-debit' : 'both-closing-credit');
      tr.hit(/^\w+ and \w+ are partners/.test(t) ? 'wording-1' : 'wording-2');
    }
    tr.done(['a-closing-debit', 'both-closing-credit', 'wording-1', 'wording-2']);
  });

  it('journal set: four appropriations through the appropriation account', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A15.set-journalise-appropriations', s);
      const t = q.prompt.text;
      const [P = NaN, sal = NaN] = rupeesIn(t);
      const ratio = ratioOf(t);
      const names = rows(q).map((row) => row[0] ?? '');
      const y = /gives (\w+) a salary/.exec(t)?.[1] ?? '';
      const iocs = rows(q).map((row) => int(num(row[1]), iocRate(q)));
      const iods = rows(q).map((row) => int(num(row[2]), iodRate(q), 6));
      const D = P + sum(iods) - sum(iocs) - 12 * sal;
      const ac = (x: string) => `${x}’s Current A/c`;
      const AP = 'Profit and Loss Appropriation A/c';
      const want = [
        [dr(AP, sum(iocs)), ...names.map((x, i) => cr(ac(x), iocs[i] ?? 0))],
        [...names.map((x, i) => dr(ac(x), iods[i] ?? 0)), cr(AP, sum(iods))],
        [dr(AP, 12 * sal), cr(ac(y), 12 * sal)],
        [dr(AP, D), ...names.map((x, i) => cr(ac(x), (D * (ratio[i] ?? 0)) / sum(ratio)))],
      ];
      if (q.items.length !== 4 || !q.items.every((it, i) => it.kind === 'entry' && it.marks === 2 && sameLines(it.answer, want[i] ?? []))) tr.fail(s, 'set entries');
      tr.hit(`salaried-${names.indexOf(y)}`);
    }
    tr.done(['salaried-1']);
  });

  it('exam-length case: appropriation account and partners’ accounts, fixed or fluctuating, two or three partners', () => {
    const tr = track();
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A15.set-appropriation-and-partners-accounts', s);
      const t = q.prompt.text;
      const fixed = isFixed(q);
      const [P = NaN, salary = NaN] = rupeesIn(t);
      const ratio = ratioOf(t);
      const names = rows(q).map((row) => row[0] ?? '');
      const salaried = /a month to (\w+);/.exec(t)?.[1] ?? '';
      const commissioned = /commission to (\w+) of/.exec(t)?.[1] ?? '';
      const c = Number(/of (\d+)% of the net profit/.exec(t)?.[1] ?? NaN);
      const caps = rows(q).map((row) => num(row[1]));
      const draws = rows(q).map((row) => num(row[fixed ? 3 : 2]));
      const iods = draws.map((d) => int(d, iodRate(q), 6));
      const a = appropriation({ names, ratio, caps, iods, r: iocRate(q), P, salaried, salary, commissioned, c });
      const left = P + sum(iods) - sum(caps.map((x) => int(x, iocRate(q)))) - 12 * salary - (P * c) / 100;
      const opening = fixed ? rows(q).map((row) => (/^Debit/.test(row[2] ?? '') ? -1 : 1) * num(row[2])) : caps;
      const b = partnerAccounts(opening, {
        draws,
        iods,
        iocs: caps.map((x) => int(x, iocRate(q))),
        salary: names.map((x) => (x === salaried ? 12 * salary : 0)),
        commission: names.map((x) => (x === commissioned ? (P * c) / 100 : 0)),
        profit: ratio.map((x) => (left * x) / sum(ratio)),
      });
      const [qa, qb] = q.items;
      if (qa?.kind !== 'format' || qb?.kind !== 'format') {
        tr.fail(s, 'items');
        continue;
      }
      const diff = rowsDiffer(qa.answer, a) ?? rowsDiffer(qb.answer, b);
      if (diff || !columnsBalance(qb.answer, names.length) || q.marks !== 10) tr.fail(s, diff ?? 'balance');
      if (!new RegExp(`Partners’ ${fixed ? 'Current' : 'Capital'} Accounts`).test(qb.title)) tr.fail(s, 'title');
      tr.hit(fixed ? 'fixed' : 'fluctuating');
      tr.hit(`${names.length}-partners`);
      tr.hit(`commission-${c}`);
      if (fixed && opening.some((o) => o < 0)) tr.hit('debit-opening');
      if (fixed && opening.some((o) => o > 0)) tr.hit('credit-opening');
    }
    tr.done(['fixed', 'fluctuating', '2-partners', '3-partners', 'commission-5', 'commission-10', 'debit-opening', 'credit-opening']);
  });
});

describe('A15 probe coverage', () => {
  it('probes every A15 template', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
