/**
 * Examiner probe for A18. Every answer is recomputed from the printed question alone (prompt text, tables
 * and conventions) with plain arithmetic written here, for seeds 4 to 304 of every template (the report
 * shows seeds 1 to 3). Each test records which branch each seed took (wording, profit or loss, part or
 * full payment, agreed rate or 6%, two or three instalments, each true/false statement and verdict, ...)
 * and keeps searching further seeds until every branch has appeared, then fails if one never did.
 * True/false statements that turn on a figure are also checked the other way round: the named mistake must
 * lead to the wrong verdict, so a statement is never true under the mistake it names.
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
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A18';

const SEEDS = Array.from({ length: 301 }, (_, i) => 4 + i);
const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

// ---------------------------------------------------------------- reading the printed question

function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  if (cell.trim() === 'Nil') return 0;
  const m = /[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const money = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rows = (q: Question, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];

function fact(q: Question, label: string): string {
  for (const t of q.prompt.tables ?? []) {
    const r = t.rows.find((x) => (x[0] ?? '').startsWith(label));
    if (r) return r[1] ?? '';
  }
  throw new Error(`no fact "${label}" in ${q.prompt.text}`);
}
const factN = (q: Question, label: string) => num(fact(q, label));
const hasFact = (q: Question, label: string) => (q.prompt.tables ?? []).some((t) => t.rows.some((r) => (r[0] ?? '').startsWith(label)));

interface Firm {
  names: string[];
  ratio: number[];
  s: number;
  out: number;
  /** The two continuing partners' indexes, in firm order. */
  a: number;
  b: number;
  L: string;
  A: string;
  B: string;
}

/** Partners, old ratio and the outgoing partner, read from the printed text. */
function firmOf(text: string): Firm {
  const m = /(?:^|\n)([\p{L}, ]+?) (?:are partners in [^,]+, sharing|share) profits in the ratio ([\d:]+)\./u.exec(text);
  if (!m) throw new Error(`no firm sentence: ${text}`);
  const names = (m[1] ?? '').split(/, | and /);
  const ratio = (m[2] ?? '').split(':').map(Number);
  let out = -1;
  for (const w of text.matchAll(/\b(\p{L}+)(?:’s)? (?:retires|retirement|dies|death|is retiring|is about to retire)\b/gu)) {
    out = names.indexOf(w[1] ?? '');
    if (out >= 0) break;
  }
  if (out < 0) throw new Error(`no outgoing partner: ${text}`);
  const [a, b] = [0, 1, 2].filter((i) => i !== out) as [number, number];
  return { names, ratio, s: ratio.reduce((x, y) => x + y, 0), out, a, b, L: names[out] ?? '', A: names[a] ?? '', B: names[b] ?? '' };
}
const t = (f: Firm, i: number) => f.ratio[i] ?? 0;
/** Share of partner i as a number. */
const sh = (f: Firm, i: number) => t(f, i) / f.s;

function gcd(x: number, y: number): number {
  return y === 0 ? Math.abs(x) : gcd(y, x % y);
}
const lowest = (x: number, y: number) => [x / gcd(x, y), y / gcd(x, y)] as [number, number];
/** Two positive fractions as a ratio of whole numbers: the least common denominator found by search. */
function ratioOfNums(x: number, y: number): [number, number] {
  for (let d = 1; d <= 100000; d++) {
    if (Math.abs(x * d - Math.round(x * d)) < 1e-7 && Math.abs(y * d - Math.round(y * d)) < 1e-7) return lowest(Math.round(x * d), Math.round(y * d));
  }
  throw new Error(`no common denominator for ${x} and ${y}`);
}

/** Month index (0 = April) of a printed date, and months from 1 April to its end. */
const monthIdx = (date: string) => MONTHS.findIndex((m) => date.includes(` ${m} `));
const dateIn = (s: string, verb: RegExp) => {
  const m = new RegExp(`(?:${verb.source}) (\\d{1,2} \\p{L}+ \\d{4})`, 'u').exec(s);
  if (!m) throw new Error(`no date after ${verb} in ${s}`);
  return m[1] ?? '';
};
/** Last day of a month in a financial year: 30 April, 31 May, ... 28 or 29 February. */
function isMonthEnd(date: string): boolean {
  const m = /(\d{1,2}) (\p{L}+) (\d{4})/u.exec(date);
  if (!m) return false;
  const [d, mon, y] = [Number(m[1]), m[2] ?? '', Number(m[3])];
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days: Record<string, number> = { April: 30, May: 31, June: 30, July: 31, August: 31, September: 30, October: 31, November: 30, December: 31, January: 31, February: leap ? 29 : 28, March: 31 };
  return days[mon] === d;
}

const close = (x: number, y: number) => Math.abs(x - y) < 1e-6;
const whole = (n: number) => close(n, Math.round(n));

function errorValue<V>(q: { errors: { value: V; mistake: string }[] }, phrase: string): V | undefined {
  return q.errors.find((e) => e.mistake.includes(phrase))?.value;
}
const keyErr = <V,>(q: { errors: { value: V; key?: boolean }[] }) => q.errors.find((e) => e.key === true);

/** The answer is the stated rupee figure and the key mistake is among the shown options. */
function expectRupees(q: NumericQuestion, want: number, seed: number) {
  expect(whole(want), `seed ${seed}: ${want} not whole`).toBe(true);
  expect(q.answer, `seed ${seed}`).toBe(Math.round(want));
  expect(q.unit).toBe('rupees');
  expect(keyErr(q), `seed ${seed}`).toBeDefined();
}
function expectRatio(q: NumericQuestion, want: [number, number], seed: number) {
  const [x, y] = lowest(want[0], want[1]);
  expect(q.display, `seed ${seed}`).toBe(`${x}:${y}`);
  expect(q.answer, `seed ${seed}`).toBeCloseTo(x / y, 9);
}

// entries
const key = (l: EntryLine) => `${l.side}|${l.account}|${Math.round(l.amount)}`;
const sameLines = (x: EntryLine[], y: EntryLine[]) => x.map(key).sort().join() === y.map(key).sort().join();
const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });
const cap = (n: string) => `${n}’s Capital A/c`;
const loan = (n: string) => `${n}’s Loan A/c`;
const exe = (n: string) => `${n}’s Executor’s A/c`;
const showLines = (ls: EntryLine[]) => ls.map(key).sort().join(' ; ');

function expectEntry(q: EntryQuestion, want: EntryLine[], seed: number) {
  for (const l of want) expect(whole(l.amount), `seed ${seed}: ${l.account} ${l.amount}`).toBe(true);
  expect(showLines(q.answer), `seed ${seed}`).toBe(showLines(want.filter((l) => Math.abs(l.amount) > 1e-9)));
  for (const l of q.answer) expect(q.accounts, `seed ${seed}`).toContain(l.account);
  expect(keyErr(q), `seed ${seed}`).toBeDefined();
  for (const e of q.errors) expect(sameLines(e.value, q.answer), `seed ${seed}: ${e.mistake}`).toBe(false);
}

// formats
const showRow = (r: FormatRow) => `${r.label}|${r.cells.map((c) => (c === null || c === undefined ? '-' : Math.round(c))).join('/')}|${r.given ? 'g' : ''}${r.subtotal ? 's' : ''}`;
const row = (label: string, cells: (number | null)[], flags: { given?: boolean; subtotal?: boolean } = {}): FormatRow => ({
  label,
  cells,
  ...(flags.given ? { given: true } : {}),
  ...(flags.subtotal ? { subtotal: true } : {}),
});
const drR = (label: string, n: number) => row(label, [n, null]);
const crR = (label: string, n: number) => row(label, [null, n]);
const totalR = (n: number) => row('Total', [n, n], { subtotal: true });

/** Same rows in any order (a single-segment account), every cell whole and every label offered. */
function expectRowsAnyOrder(q: FormatQuestion, want: FormatRow[], seed: number) {
  for (const r of want) for (const c of r.cells) if (c !== null) expect(whole(c), `seed ${seed}: ${r.label} ${c}`).toBe(true);
  expect(q.answer.map(showRow).sort(), `seed ${seed}`).toEqual(want.map(showRow).sort());
  expect(q.answer.at(-1)?.subtotal, `seed ${seed}`).toBe(true);
  for (const r of q.answer) if (!r.given) expect(q.labels, `seed ${seed}`).toContain(r.label);
}
function expectRowsInOrder(q: FormatQuestion, want: FormatRow[], seed: number) {
  for (const r of want) for (const c of r.cells) if (c !== null) expect(whole(c), `seed ${seed}: ${r.label} ${c}`).toBe(true);
  expect(q.answer.map(showRow), `seed ${seed}`).toEqual(want.map(showRow));
  for (const r of q.answer) if (!r.given) expect(q.labels, `seed ${seed}`).toContain(r.label);
}

// ---------------------------------------------------------------- branch bookkeeping

class Branches {
  private seen = new Set<string>();
  hit(...names: string[]) {
    for (const n of names) this.seen.add(n);
  }
  hasAll(want: string[]) {
    return want.every((w) => this.seen.has(w));
  }
  missing(want: string[]) {
    return want.filter((w) => !this.seen.has(w));
  }
}

/** Seeds 4 to 304, then on (up to 30000) until every branch in `want` has appeared. */
function sweep(want: string[], body: (seed: number, b: Branches) => void) {
  const b = new Branches();
  for (const seed of SEEDS) body(seed, b);
  for (let seed = 305; !b.hasAll(want) && seed <= 30000; seed++) body(seed, b);
  expect(b.missing(want)).toEqual([]);
}
function which(text: string, patterns: RegExp[], prefix = 'w'): string {
  const i = patterns.findIndex((p) => p.test(text));
  if (i < 0) throw new Error(`no wording matched: ${text}`);
  return `${prefix}${i}`;
}
const allOf = (n: number, prefix = 'w') => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

// ---------------------------------------------------------------- revaluation tables

const ITEM_ACCOUNT: Record<string, string> = {
  Building: 'Building A/c',
  Land: 'Land A/c',
  Stock: 'Stock A/c',
  Investments: 'Investments A/c',
  Machinery: 'Machinery A/c',
  Furniture: 'Furniture A/c',
  'Motor van': 'Motor Van A/c',
  'Provision for doubtful debts': 'Provision for Doubtful Debts A/c',
  'Outstanding salary': 'Outstanding Salary A/c',
  'Outstanding rent': 'Outstanding Rent A/c',
  'Outstanding repair bill': 'Outstanding Repairs A/c',
  Creditors: 'Creditors A/c',
  'Computer not recorded': 'Computer A/c',
};

type Kind = 'asset-up' | 'asset-down' | 'provision' | 'unrecorded-liability' | 'unrecorded-asset' | 'creditors-down';
/** Effect on the partners of one printed change: gains positive, losses negative. */
function effectOf(item: string, cell: string): { effect: number; kind: Kind } {
  const v = money(cell);
  let m: RegExpExecArray | null;
  if ((m = /^To be created at (\d+)% on debtors of ₹ [\d,]+$/.exec(cell))) return { effect: -((v[0] ?? NaN) * Number(m[1])) / 100, kind: 'provision' };
  if (/^Not yet recorded: ₹ [\d,]+$/.test(cell)) return { effect: -(v[0] ?? NaN), kind: 'unrecorded-liability' };
  if (/^Not recorded in the books; worth ₹ [\d,]+$/.test(cell)) return { effect: v[0] ?? NaN, kind: 'unrecorded-asset' };
  if (item === 'Creditors' && /^Reduced by ₹ [\d,]+, an amount that will not have to be paid$/.test(cell)) return { effect: v[0] ?? NaN, kind: 'creditors-down' };
  if (/^Value increased by ₹ [\d,]+$/.test(cell)) return { effect: v[0] ?? NaN, kind: 'asset-up' };
  if (/^Value reduced by ₹ [\d,]+$/.test(cell)) return { effect: -(v[0] ?? NaN), kind: 'asset-down' };
  throw new Error(`unreadable change ${item}: ${cell}`);
}
const changes = (rs: string[][]) => rs.map(([item = '', cell = '']) => ({ item, ...effectOf(item, cell) }));

/** Revaluation Account rows from a printed changes table. */
function revaluationAccount(rs: string[][], f: Firm): FormatRow[] {
  const cs = changes(rs);
  const net = cs.reduce((x, c) => x + c.effect, 0);
  const out: FormatRow[] = [];
  for (const c of cs) {
    const acct = ITEM_ACCOUNT[c.item];
    if (acct === undefined) throw new Error(`no account for ${c.item}`);
    out.push(c.effect < 0 ? drR(`To ${acct}`, -c.effect) : crR(`By ${acct}`, c.effect));
  }
  f.names.forEach((n, i) => out.push(net > 0 ? drR(`To ${cap(n)}`, net * sh(f, i)) : crR(`By ${cap(n)}`, -net * sh(f, i))));
  const credits = out.reduce((x, r) => x + (r.cells[1] ?? 0), 0);
  out.push(totalR(credits));
  return out;
}

// ---------------------------------------------------------------- c1 to c4: ratios, revaluation, goodwill, reserves

describe('A18 probe: ratios', () => {
  it('gaining-ratio-no-agreement: the old ratio of the continuing partners', () => {
    sweep(allOf(3), (seed, b) => {
      const q = build<NumericQuestion>('A18.gaining-ratio-no-agreement', seed);
      const f = firmOf(q.prompt.text);
      expect(q.conventions.some((c) => /^Nothing is agreed about the new ratio/.test(c))).toBe(true);
      // Each gain = share in the old ratio of the two, less the old share.
      const ga = t(f, f.a) / (t(f, f.a) + t(f, f.b)) - sh(f, f.a);
      const gb = t(f, f.b) / (t(f, f.a) + t(f, f.b)) - sh(f, f.b);
      expectRatio(q, ratioOfNums(ga, gb), seed);
      expect(errorValue(q, 'taken over equally'), `seed ${seed}`).toBe(1);
      expect(errorValue(q, 'wrong way round')).toBeCloseTo(t(f, f.b) / t(f, f.a), 9);
      b.hit(which(q.prompt.text, [/Find the ratio in which/, /In what ratio do/, /Work out the gaining ratio/]));
    });
  });

  it('gaining-ratio-agreed: new share less old share, with and without the shortcut slip', () => {
    sweep([...allOf(2), 'slip-shown', 'slip-absent'], (seed, b) => {
      const q = build<NumericQuestion>('A18.gaining-ratio-agreed', seed);
      const f = firmOf(q.prompt.text);
      const m = /agree to share future profits in the ratio (\d+):(\d+)/.exec(q.prompt.text);
      const [p, r] = [Number(m?.[1]), Number(m?.[2])];
      const ga = p / (p + r) - sh(f, f.a);
      const gb = r / (p + r) - sh(f, f.b);
      expect(ga > 0 && gb > 0, `seed ${seed}`).toBe(true);
      expectRatio(q, ratioOfNums(ga, gb), seed);
      // The agreed ratio is never the old ratio (else the question would have no new ratio to work).
      expect(p * t(f, f.b) === r * t(f, f.a), `seed ${seed}`).toBe(false);
      expect(keyErr(q)?.value).toBeCloseTo(p / r, 9);
      const slip = errorValue(q, 'without a common denominator');
      if (slip !== undefined) expect(slip).toBeCloseTo((p - t(f, f.a)) / (r - t(f, f.b)), 9);
      b.hit(which(q.prompt.text, [/Find their gaining ratio/, /In what ratio do they gain/]), slip === undefined ? 'slip-absent' : 'slip-shown');
    });
  });

  it('new-ratio-taken-over: old share plus the part taken over, in a ratio or whole by one partner', () => {
    sweep([...allOf(2), 'ratio', 'whole-first', 'whole-second'], (seed, b) => {
      const q = build<NumericQuestion>('A18.new-ratio-taken-over', seed);
      const f = firmOf(q.prompt.text);
      const whole1 = new RegExp(`${f.A} takes over the whole of`).test(q.prompt.text);
      const whole2 = new RegExp(`${f.B} takes over the whole of`).test(q.prompt.text);
      let parts: [number, number];
      if (whole1) parts = [1, 0];
      else if (whole2) parts = [0, 1];
      else {
        const m = /take over .+’s share in the ratio (\d+):(\d+)/.exec(q.prompt.text);
        const [x, y] = [Number(m?.[1]), Number(m?.[2])];
        parts = [x / (x + y), y / (x + y)];
      }
      const na = sh(f, f.a) + sh(f, f.out) * parts[0];
      const nb = sh(f, f.b) + sh(f, f.out) * parts[1];
      expect(close(na + nb, 1)).toBe(true);
      expectRatio(q, ratioOfNums(na, nb), seed);
      // The "whole term to each" slip: its reason must fit the case (one partner alone, or a split).
      const full = q.errors.find((e) => /whole ratio term to each/.test(e.mistake));
      if (full) {
        expect(full.value).toBeCloseTo((t(f, f.a) + t(f, f.out)) / (t(f, f.b) + t(f, f.out)), 9);
        if (whole1 || whole2) expect(full.why, `seed ${seed}`).not.toMatch(/divided between the two/);
      }
      b.hit(which(q.prompt.text, [/Find the new profit-sharing ratio/, /What is the new ratio/]), whole1 ? 'whole-first' : whole2 ? 'whole-second' : 'ratio');
    });
  });

  it('mcq-which-ratio: each situation has the right ratio and the four ratios as options', () => {
    const SIT: [RegExp, string][] = [
      [/general reserve .* is to be distributed/, 'Old ratio'],
      [/Revaluation Account shows a profit/, 'Old ratio'],
      [/debited with .+ share of goodwill/, 'Gaining ratio'],
      [/profits of later years/, 'New ratio'],
      [/Goodwill of .* already appears in the balance sheet/, 'Old ratio'],
      [/debit balance \(an accumulated loss\)/, 'Old ratio'],
    ];
    sweep(allOf(SIT.length, 's'), (seed, b) => {
      const q = build<McqQuestion>('A18.mcq-which-ratio', seed);
      const i = SIT.findIndex(([re]) => re.test(q.prompt.text));
      expect(i, q.prompt.text).toBeGreaterThanOrEqual(0);
      expect(q.options.find((o) => o.id === q.answer)?.text, `seed ${seed}`).toBe(SIT[i]?.[1]);
      expect(q.options.map((o) => o.text).sort()).toEqual(['Gaining ratio', 'New ratio', 'Old ratio', 'Sacrificing ratio']);
      expect(q.errors.some((e) => e.key === true && e.value !== q.answer)).toBe(true);
      b.hit(`s${i}`);
    });
  });

  it('tf-gaining-ratio: every statement and verdict; a named slip never gives the stated figure when true', () => {
    sweep(['old-T', 'old-F', 'agreed-T', 'agreed-F', 'formula-F', 'same-T'], (seed, b) => {
      const q = build<TfQuestion>('A18.tf-gaining-ratio', seed);
      const text = q.prompt.text;
      if (/old share minus the new share/.test(text)) {
        expect(q.answer).toBe(false);
        b.hit('formula-F');
        return;
      }
      if (/nothing is agreed about the future ratio, the new ratio .* and their gaining ratio are the same/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('same-T');
        return;
      }
      const f = firmOf(text);
      const agreed = /agree to share future profits in the ratio (\d+):(\d+)/.exec(text);
      const claim = /(?:in the ratio|gaining ratio is) (\d+):(\d+)\.$/.exec(text);
      const [x, y] = [Number(claim?.[1]), Number(claim?.[2])];
      const next = agreed ? [Number(agreed[1]), Number(agreed[2])] : [t(f, f.a), t(f, f.b)];
      const ga = (next[0] ?? 0) / ((next[0] ?? 0) + (next[1] ?? 0)) - sh(f, f.a);
      const gb = (next[1] ?? 0) / ((next[0] ?? 0) + (next[1] ?? 0)) - sh(f, f.b);
      const truth = close(x * gb, y * ga);
      expect(q.answer, `seed ${seed}`).toBe(truth);
      // The named slip (equal take-over, or the agreed ratio as the gain) must give a different verdict.
      const slip = agreed ? [next[0] ?? 0, next[1] ?? 0] : [1, 1];
      const slipSaysTrue = x * (slip[1] ?? 0) === y * (slip[0] ?? 0);
      expect(slipSaysTrue, `seed ${seed}: the named slip agrees with the verdict: ${text}`).toBe(!truth);
      b.hit(`${agreed ? 'agreed' : 'old'}-${truth ? 'T' : 'F'}`);
    });
  });
});

describe('A18 probe: revaluation', () => {
  it('revaluation-result: gains less losses from the printed changes', () => {
    sweep([...allOf(2), 'profit', 'loss', 'k-provision', 'k-unrecorded-liability', 'k-creditors-down', 'unrecorded-asset'], (seed, b) => {
      const q = build<NumericQuestion>('A18.revaluation-result', seed);
      const cs = changes(rows(q));
      expect(cs).toHaveLength(4);
      expect(new Set(cs.map((c) => c.item)).size).toBe(4);
      const net = cs.reduce((x, c) => x + c.effect, 0);
      expectRupees(q, net, seed);
      expect(q.conventions).toContain('Enter a profit as a positive amount and a loss as a negative amount.');
      const flip = cs.find((c) => c.kind === 'provision' || c.kind === 'unrecorded-liability' || c.kind === 'creditors-down');
      expect(flip).toBeDefined();
      expect(keyErr(q)?.value, `seed ${seed}`).toBe(net - 2 * (flip?.effect ?? 0));
      expect(errorValue(q, 'Treated every change as a gain')).toBe(cs.reduce((x, c) => x + Math.abs(c.effect), 0));
      const first = cs[0];
      const left = errorValue(q, 'Left out the change');
      if (left !== undefined) expect(left).toBe(net - (first?.effect ?? 0));
      b.hit(which(q.prompt.text, [/Find the profit or loss on revaluation/, /What is the result of the Revaluation Account/]), net > 0 ? 'profit' : 'loss', `k-${flip?.kind}`);
      if (cs.some((c) => c.kind === 'unrecorded-asset')) b.hit('unrecorded-asset');
    });
  });

  it('revaluation-share: the outgoing partner’s old-ratio share of the net result', () => {
    sweep([...allOf(2), 'profit', 'loss'], (seed, b) => {
      const q = build<NumericQuestion>('A18.revaluation-share', seed);
      const f = firmOf(q.prompt.text);
      const net = changes(rows(q)).reduce((x, c) => x + c.effect, 0);
      expectRupees(q, net * sh(f, f.out), seed);
      expect(keyErr(q)?.value).toBe(Math.round(net / 3));
      expect(sh(f, f.out)).not.toBeCloseTo(1 / 3, 9);
      b.hit(which(q.prompt.text, [/Find the amount of the revaluation result/, /work out .+’s share of the profit or loss/]), net > 0 ? 'profit' : 'loss');
    });
  });

  it('entry-revaluation-transfer: closed to all three capital accounts in the old ratio', () => {
    sweep([...allOf(2), 'profit', 'loss'], (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-revaluation-transfer', seed);
      const f = firmOf(q.prompt.text);
      const profit = /(?:shows|has) a profit of/.test(q.prompt.text);
      const total = money(q.prompt.text)[0] ?? NaN;
      const want = [profit ? dr('Revaluation A/c', total) : cr('Revaluation A/c', total), ...f.names.map((n, i) => (profit ? cr : dr)(cap(n), total * sh(f, i)))];
      expectEntry(q, want, seed);
      b.hit(which(q.prompt.text, [/Pass the journal entry to close it/, /Journalise its transfer/]), profit ? 'profit' : 'loss');
    });
  });

  it('tf-revaluation: every statement; the figure statement turns on setting the fall in stock off', () => {
    sweep(['shared-F', 'provision-T', 'outstanding-F', 'figure-T', 'figure-F'], (seed, b) => {
      const q = build<TfQuestion>('A18.tf-revaluation', seed);
      const text = q.prompt.text;
      if (/credited only to the continuing partners, in their new ratio/.test(text)) {
        expect(q.answer).toBe(false);
        b.hit('shared-F');
      } else if (/provision for doubtful debts created for the first time is debited to the Revaluation Account/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('provision-T');
      } else if (/outstanding expense not yet recorded in the books is credited to the Revaluation Account/.test(text)) {
        expect(q.answer).toBe(false);
        b.hit('outstanding-F');
      } else {
        const f = firmOf(text);
        const [up = 0, down = 0, claim = 0] = money(text);
        const truth = close((up - down) * sh(f, f.out), claim);
        expect(q.answer, `seed ${seed}`).toBe(truth);
        // The slip (adding the fall in stock) gives the claim exactly when the statement is false.
        expect(close((up + down) * sh(f, f.out), claim), `seed ${seed}`).toBe(!truth);
        b.hit(truth ? 'figure-T' : 'figure-F');
      }
    });
  });

  it('format-revaluation-account: every row rebuilt from the printed changes, profit and loss', () => {
    sweep([...allOf(2), 'profit', 'loss', 'rows-4', 'rows-5'], (seed, b) => {
      const q = build<FormatQuestion>('A18.format-revaluation-account', seed);
      const f = firmOf(q.prompt.text);
      const want = revaluationAccount(rows(q), f);
      expectRowsAnyOrder(q, want, seed);
      const net = changes(rows(q)).reduce((x, c) => x + c.effect, 0);
      b.hit(which(q.prompt.text, [/and the partners agree to the changes below/, /assets and liabilities are revalued as shown below/]), net > 0 ? 'profit' : 'loss', `rows-${rows(q).length}`);
    });
  });
});

describe('A18 probe: goodwill', () => {
  it('goodwill-adjustment-amount: the outgoing share credited, debited in the gaining ratio', () => {
    sweep(['credit', 'debit-first', 'debit-second'], (seed, b) => {
      const q = build<NumericQuestion>('A18.goodwill-adjustment-amount', seed);
      const f = firmOf(q.prompt.text);
      const gw = factN(q, 'Goodwill of the firm');
      const credit = gw * sh(f, f.out);
      const m = /debited to (\p{L}+)’s capital account/u.exec(q.prompt.text);
      if (!m) {
        expectRupees(q, credit, seed);
        b.hit('credit');
        return;
      }
      const i = f.names.indexOf(m[1] ?? '');
      expect([f.a, f.b]).toContain(i);
      // Gain of the partner = share in the old ratio of the two, less the old share.
      const gain = t(f, i) / (t(f, f.a) + t(f, f.b)) - sh(f, i);
      expectRupees(q, gw * gain, seed);
      expect(keyErr(q)?.value).toBe(Math.round(gw * sh(f, i)));
      b.hit(i === f.a ? 'debit-first' : 'debit-second');
    });
  });

  it('goodwill-valued-share: average profit × years’ purchase × the outgoing share', () => {
    sweep(['yp-1.5', 'yp-2'], (seed, b) => {
      const q = build<NumericQuestion>('A18.goodwill-valued-share', seed);
      const f = firmOf(q.prompt.text);
      const yp = /one and a half years’ purchase/.test(q.prompt.text) ? 1.5 : /two years’ purchase/.test(q.prompt.text) ? 2 : NaN;
      const profits = rows(q).map((r) => num(r[1]));
      expect(profits).toHaveLength(3);
      // The three years end on the retirement date and the two years before it.
      const ret = dateIn(q.prompt.text, /retires on/);
      expect(rows(q)[2]?.[0]).toBe(ret);
      expectRupees(q, ((profits.reduce((x, y) => x + y, 0) / 3) * yp * t(f, f.out)) / f.s, seed);
      b.hit(`yp-${yp}`);
    });
  });

  it('hidden-goodwill: the excess over the balance, borne in the gaining ratio, or grossed up for the firm', () => {
    sweep(['firm', 'debit-first', 'debit-second'], (seed, b) => {
      const q = build<NumericQuestion>('A18.hidden-goodwill', seed);
      const f = firmOf(q.prompt.text);
      const [due, paid] = rows(q).map((r) => num(r[1])) as [number, number];
      const excess = paid - due;
      expect(excess).toBeGreaterThan(0);
      const m = /debited to (\p{L}+)’s capital account/u.exec(q.prompt.text);
      if (!m) {
        expectRupees(q, excess / sh(f, f.out), seed);
        b.hit('firm');
        return;
      }
      const i = f.names.indexOf(m[1] ?? '');
      expectRupees(q, (excess * t(f, i)) / (t(f, f.a) + t(f, f.b)), seed);
      b.hit(i === f.a ? 'debit-first' : 'debit-second');
    });
  });

  it('entry-goodwill-gaining: each gaining partner pays goodwill × (new share − old share)', () => {
    sweep(['run'], (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-goodwill-gaining', seed);
      const f = firmOf(q.prompt.text);
      const m = /agree to share future profits in the ratio (\d+):(\d+)/.exec(q.prompt.text);
      const [p, r] = [Number(m?.[1]), Number(m?.[2])];
      const gw = factN(q, 'Goodwill of the firm');
      const ga = p / (p + r) - sh(f, f.a);
      const gb = r / (p + r) - sh(f, f.b);
      expect(ga > 0 && gb > 0).toBe(true);
      expect(q.conventions).toContain('Goodwill is not to appear in the books; it is adjusted through the partners’ capital accounts.');
      expectEntry(q, [dr(cap(f.A), gw * ga), dr(cap(f.B), gw * gb), cr(cap(f.L), gw * sh(f, f.out))], seed);
      b.hit('run');
    });
  });

  it('entry-goodwill-written-off: book goodwill written off by all the partners in the old ratio', () => {
    sweep(allOf(2), (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-goodwill-written-off', seed);
      const f = firmOf(q.prompt.text);
      const v = money(q.prompt.text)[0] ?? NaN;
      expectEntry(q, [...f.names.map((n, i) => dr(cap(n), v * sh(f, i))), cr('Goodwill A/c', v)], seed);
      b.hit(which(q.prompt.text, [/The partners decide to write it off/, /Journalise writing it off/]));
    });
  });

  it('entry-goodwill-with-sacrifice: the gainer pays the outgoing partner and the sacrificing partner', () => {
    sweep(['first-gains', 'second-gains'], (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-goodwill-with-sacrifice', seed);
      const f = firmOf(q.prompt.text);
      const m = /agree to share future profits in the ratio (\d+):(\d+)/.exec(q.prompt.text);
      const [p, r] = [Number(m?.[1]), Number(m?.[2])];
      const gw = factN(q, 'Goodwill of the firm');
      const ga = p / (p + r) - sh(f, f.a);
      const gb = r / (p + r) - sh(f, f.b);
      expect(ga * gb).toBeLessThan(0);
      const [gi, si, g, sc] = ga > 0 ? [f.a, f.b, ga, -gb] : [f.b, f.a, gb, -ga];
      // What the gainer pays equals what the outgoing partner and the sacrificing partner give up.
      expect(close(g, sh(f, f.out) + sc)).toBe(true);
      expectEntry(q, [dr(cap(f.names[gi] ?? ''), gw * g), cr(cap(f.L), gw * sh(f, f.out)), cr(cap(f.names[si] ?? ''), gw * sc)], seed);
      b.hit(gi === f.a ? 'first-gains' : 'second-gains');
    });
  });

  it('tf-goodwill: every statement; the debit figure is never true under its named slip', () => {
    sweep(['book-F', 'gaining-T', 'sacrifice-T', 'figure-T', 'figure-F'], (seed, b) => {
      const q = build<TfQuestion>('A18.tf-goodwill', seed);
      const text = q.prompt.text;
      if (/goodwill already shown in the balance sheet is written off among the continuing partners only/.test(text)) {
        expect(q.answer).toBe(false);
        b.hit('book-F');
      } else if (/share of goodwill is debited to the continuing partners in their gaining ratio/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('gaining-T');
      } else if (/that partner is credited with goodwill for the share given up/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('sacrifice-T');
      } else {
        const f = firmOf(text);
        const [gw = 0, claim = 0] = money(text);
        const who = /(\p{L}+)’s capital account is debited with/u.exec(text)?.[1] ?? '';
        const i = f.names.indexOf(who);
        const right = gw * sh(f, f.out) * (t(f, i) / (t(f, f.a) + t(f, f.b)));
        const truth = close(right, claim);
        expect(q.answer, `seed ${seed}`).toBe(truth);
        // The slip named: debiting the partner's own share of the whole goodwill.
        expect(close(gw * sh(f, i), claim), `seed ${seed}: the slip agrees with the verdict: ${text}`).toBe(!truth);
        b.hit(truth ? 'figure-T' : 'figure-F');
      }
    });
  });
});

describe('A18 probe: reserves', () => {
  it('reserve-share: reserve plus or minus the Profit and Loss balance, never a net debit', () => {
    sweep(['credit-bal', 'debit-bal'], (seed, b) => {
      const q = build<NumericQuestion>('A18.reserve-share', seed);
      const f = firmOf(q.prompt.text);
      const reserve = factN(q, 'General Reserve');
      const plCell = fact(q, 'Profit and Loss Account');
      const debit = /\(debit balance\)$/.test(plCell);
      expect(debit || /\(credit balance\)$/.test(plCell)).toBe(true);
      const net = reserve + (debit ? -1 : 1) * num(plCell);
      // "The net amount credited" must be a credit: the question has no sign convention.
      expect(net, `seed ${seed}`).toBeGreaterThan(0);
      expectRupees(q, net * sh(f, f.out), seed);
      b.hit(debit ? 'debit-bal' : 'credit-bal');
    });
  });

  it('reserve-share-special: only what is left of each special reserve is shared', () => {
    sweep(['run'], (seed, b) => {
      const q = build<NumericQuestion>('A18.reserve-share-special', seed);
      const f = firmOf(q.prompt.text);
      const wcr = factN(q, 'Workmen Compensation Reserve');
      const claim = factN(q, 'Claim for workmen compensation');
      const ifr = factN(q, 'Investment Fluctuation Reserve');
      const fall = factN(q, 'Investments at book value') - factN(q, 'Market value of the investments');
      // Neither the claim nor the fall exceeds its reserve, so nothing spills into revaluation.
      expect(claim).toBeLessThan(wcr);
      expect(fall).toBeGreaterThan(0);
      expect(fall).toBeLessThan(ifr);
      expectRupees(q, (factN(q, 'General Reserve') + wcr - claim + ifr - fall) * sh(f, f.out), seed);
      b.hit('run');
    });
  });

  it('entry-reserves: with and without a Profit and Loss credit balance', () => {
    sweep(['with-pl', 'reserve-only'], (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-reserves', seed);
      const f = firmOf(q.prompt.text);
      const [reserve = 0, pl = 0] = money(q.prompt.text);
      const withPl = /credit balance of ₹ [\d,]+ in the Profit and Loss Account/.test(q.prompt.text);
      const total = reserve + (withPl ? pl : 0);
      expectEntry(q, [dr('General Reserve A/c', reserve), ...(withPl ? [dr('Profit and Loss A/c', pl)] : []), ...f.names.map((n, i) => cr(cap(n), total * sh(f, i)))], seed);
      b.hit(withPl ? 'with-pl' : 'reserve-only');
    });
  });
});

// ---------------------------------------------------------------- c5: settlement

/** Interest rate stated in the conventions: the agreed rate, or 6% under the no-agreement rule. */
function rateOf(q: Question): { rate: number; agreed: boolean } {
  for (const c of q.conventions) {
    const m = /^Interest at (\d+)% a year is agreed on the balance outstanding\.$/.exec(c);
    if (m) return { rate: Number(m[1]), agreed: true };
  }
  const rule = q.conventions.find((c) => /^No rate of interest has been agreed, and the outgoing partner \(or, on a death, the executor\) chooses interest rather than a share of the profits/.test(c));
  if (rule) return { rate: 6, agreed: false };
  throw new Error(`no interest convention: ${q.conventions.join(' | ')}`);
}
/** Whole months from the end of the month of `date` to 31 March. */
const monthsLeft = (date: string) => 11 - monthIdx(date);

describe('A18 probe: settling with the outgoing partner', () => {
  it('amount-due: capital plus shares of reserve, revaluation and goodwill, less drawings', () => {
    sweep(['profit', 'loss'], (seed, b) => {
      const q = build<NumericQuestion>('A18.amount-due', seed);
      const f = firmOf(q.prompt.text);
      const rv = fact(q, 'Result of revaluation');
      const loss = /^Loss of/.test(rv);
      const firmLevel = factN(q, 'General Reserve') + (loss ? -1 : 1) * num(rv) + factN(q, 'Goodwill of the firm');
      const due = factN(q, `Balance of ${f.L}’s capital account`) + firmLevel * sh(f, f.out) - factN(q, `${f.L}’s drawings`);
      expectRupees(q, due, seed);
      b.hit(loss ? 'loss' : 'profit');
    });
  });

  it('loan-interest-default: 6% a year from the date of retirement to 31 March', () => {
    sweep([...allOf(2), 'm6', 'm-other'], (seed, b) => {
      const q = build<NumericQuestion>('A18.loan-interest-default', seed);
      expect(rateOf(q)).toEqual({ rate: 6, agreed: false });
      const date = dateIn(q.prompt.text, /retirement on|retires on/);
      expect(isMonthEnd(date), date).toBe(true);
      const m = monthsLeft(date);
      expect(m).toBeGreaterThanOrEqual(3);
      const due = money(q.prompt.text)[0] ?? NaN;
      expectRupees(q, (due * 0.06 * m) / 12, seed);
      expect(errorValue(q, 'Allowed no interest')).toBe(0);
      b.hit(which(q.prompt.text, [/is transferred to .+’s loan account and is still unpaid/, /is left in the firm as a loan/]), m === 6 ? 'm6' : 'm-other');
    });
  });

  it('entry-settlement: capital closed to the bank and the loan account', () => {
    sweep(allOf(2), (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-settlement', seed);
      const f = firmOf(q.prompt.text);
      const [due = 0, paid = 0] = money(q.prompt.text);
      expect(paid).toBeLessThan(due);
      expectEntry(q, [dr(cap(f.L), due), cr('Bank A/c', paid), cr(loan(f.L), due - paid)], seed);
      b.hit(which(q.prompt.text, [/is paid .* by cheque, and the balance is to be paid later/, /keeps the rest as a loan/]));
    });
  });

  it('capital-adjustment: required capital in the new ratio less the adjusted capital, both directions', () => {
    sweep(['in-first', 'in-second', 'out-first', 'out-second'], (seed, b) => {
      const q = build<NumericQuestion>('A18.capital-adjustment', seed);
      const f = firmOf(q.prompt.text);
      const m = /share future profits in the ratio (\d+):(\d+) and to fix the total capital of the firm at (₹ [\d,]+)/.exec(q.prompt.text);
      const [p, r, total] = [Number(m?.[1]), Number(m?.[2]), num(m?.[3])];
      const who = /Find the amount (\p{L}+) brings in or withdraws/u.exec(q.prompt.text)?.[1] ?? '';
      const i = f.names.indexOf(who);
      expect([f.a, f.b]).toContain(i);
      const term = i === f.a ? p : r;
      const adj = (total * term) / (p + r) - factN(q, `${who}’s capital after all adjustments`);
      expectRupees(q, adj, seed);
      b.hit(`${adj > 0 ? 'in' : 'out'}-${i === f.a ? 'first' : 'second'}`);
    });
  });

  it('mcq-unpaid-balance: a loan account on retirement, the executor’s account on death', () => {
    sweep(['retire', 'death'], (seed, b) => {
      const q = build<McqQuestion>('A18.mcq-unpaid-balance', seed);
      const f = firmOf(q.prompt.text);
      const death = / dies on /.test(q.prompt.text);
      expect(q.options.find((o) => o.id === q.answer)?.text).toBe(death ? exe(f.L) : loan(f.L));
      // No "loan" option on a death: some texts call the executor's balance an executor's loan account.
      if (death) expect(q.options.some((o) => /Loan/.test(o.text))).toBe(false);
      b.hit(death ? 'death' : 'retire');
    });
  });

  it('format-capital-accounts-retirement: columnar accounts rebuilt from the printed figures', () => {
    sweep(['full', 'part', 'profit', 'loss'], (seed, b) => {
      const q = build<FormatQuestion>('A18.format-capital-accounts-retirement', seed);
      const f = firmOf(q.prompt.text);
      const caps = f.names.map((n) => num(rows(q, 0).find((r) => r[0] === n)?.[1]));
      const rv = fact(q, 'Result of revaluation');
      const reval = (/^Loss/.test(rv) ? -1 : 1) * num(rv);
      const reserve = factN(q, 'General Reserve');
      const gw = factN(q, 'Goodwill of the firm');
      const paid = factN(q, `Paid to ${f.L} by cheque`);
      const full = q.conventions.includes('The amount paid settles the whole amount due.');
      expect(full || q.conventions.includes(`Any balance not paid is transferred to ${f.L}’s loan account.`)).toBe(true);
      const want = capitalAccounts(f, caps, reserve, reval, gw, paid);
      expectRowsAnyOrder(q, want.rows, seed);
      expect(close(want.due, paid), `seed ${seed}`).toBe(full);
      b.hit(full ? 'full' : 'part', reval > 0 ? 'profit' : 'loss');
    });
  });

  it('format-loan-schedule: equal instalments of principal, interest on the balance, agreed or 6%', () => {
    sweep(['n2', 'n3', 'agreed', 'six'], (seed, b) => {
      const q = build<FormatQuestion>('A18.format-loan-schedule', seed);
      const f = firmOf(q.prompt.text);
      const P = factN(q, `Amount transferred to ${f.L}’s loan account`);
      const n = Number(fact(q, 'Number of equal yearly instalments'));
      const { rate, agreed } = rateOf(q);
      // Retires on 31 March, first instalment a year later: a full year of interest every year.
      expect(dateIn(q.prompt.text, /retires on/)).toMatch(/^31 March/);
      expectRowsInOrder(q, schedule(`By ${cap(f.L)}`, P, n, rate, 12), seed);
      b.hit(`n${n}`, agreed ? 'agreed' : 'six');
    });
  });

  it('set-journalise-retirement: the four entries and the amount due', () => {
    sweep(['run'], (seed, b) => {
      const q = build<SetQuestion>('A18.set-journalise-retirement', seed);
      const f = firmOf(q.prompt.text);
      const capital = factN(q, `Balance of ${f.L}’s capital account`);
      const reserve = factN(q, 'General Reserve');
      const reval = factN(q, 'Profit on revaluation');
      const gw = factN(q, 'Goodwill of the firm');
      const [ia, ib, ic, id] = q.items as EntryQuestion[];
      const paid = money(id?.prompt.text ?? '')[0] ?? NaN;
      const toAll = (x: number) => f.names.map((n, i) => cr(cap(n), x * sh(f, i)));
      const gain = (i: number) => t(f, i) / (t(f, f.a) + t(f, f.b)) - sh(f, i);
      const due = capital + (reserve + reval + gw) * sh(f, f.out);
      expectEntry(ia as EntryQuestion, [dr('General Reserve A/c', reserve), ...toAll(reserve)], seed);
      expectEntry(ib as EntryQuestion, [dr('Revaluation A/c', reval), ...toAll(reval)], seed);
      expectEntry(ic as EntryQuestion, [dr(cap(f.A), gw * gain(f.a)), dr(cap(f.B), gw * gain(f.b)), cr(cap(f.L), gw * sh(f, f.out))], seed);
      expectEntry(id as EntryQuestion, [dr(cap(f.L), due), cr('Bank A/c', paid), cr(loan(f.L), due - paid)], seed);
      expect(paid).toBeLessThan(due);
      expect(q.items.reduce((x, i) => x + i.marks, 0)).toBe(q.marks);
      b.hit('run');
    });
  });

  it('set-full-retirement: revaluation, columnar capital accounts and the new balance sheet', () => {
    sweep(['profit', 'loss'], (seed, b) => {
      const q = build<SetQuestion>('A18.set-full-retirement', seed);
      const f = firmOf(q.prompt.text);
      const bs = rows(q, 0);
      const liab = (l: string) => num(bs.find((r) => r[0] === l)?.[1]);
      const asset = (l: string) => num(bs.find((r) => r[2] === l)?.[3]);
      // The balance sheet before the retirement balances.
      const lTotal = ['Creditors', 'General Reserve', ...f.names.map((n) => `${n}’s Capital`)].reduce((x, l) => x + liab(l), 0);
      const aTotal = ['Building', 'Machinery', 'Stock', 'Debtors', 'Bank'].reduce((x, l) => x + asset(l), 0);
      expect(lTotal).toBe(aTotal);
      expect(num(bs.at(-1)?.[1])).toBe(lTotal);
      const cs = changes(rows(q, 1));
      const net = cs.reduce((x, c) => x + c.effect, 0);
      const provisionChange = rows(q, 1).find((r) => r[0] === 'Provision for doubtful debts')?.[1] ?? '';
      // The provision is worked on the debtors shown in the balance sheet.
      expect(money(provisionChange)[0]).toBe(asset('Debtors'));
      const gw = factN(q, 'Goodwill of the firm');
      const paid = factN(q, `Paid to ${f.L} by cheque`);
      const [ra, rc, rb] = q.items as FormatQuestion[];
      expectRowsAnyOrder(ra as FormatQuestion, revaluationAccount(rows(q, 1), f), seed);
      const caps = f.names.map((n) => liab(`${n}’s Capital`));
      const ca = capitalAccounts(f, caps, liab('General Reserve'), net, gw, paid);
      expectRowsAnyOrder(rc as FormatQuestion, ca.rows, seed);
      // Balance sheet after: revalued assets, debtors net of the provision, bank less the payment.
      const eff = (item: string) => cs.find((c) => c.item === item)?.effect ?? 0;
      const provision = -eff('Provision for doubtful debts');
      const assets = [
        crR('Building', asset('Building') + eff('Building')),
        crR('Machinery', asset('Machinery') + eff('Machinery')),
        crR('Stock', asset('Stock') + eff('Stock')),
        crR('Debtors less provision for doubtful debts', asset('Debtors') - provision),
        crR('Bank', asset('Bank') - paid),
      ];
      const aSum = assets.reduce((x, r) => x + (r.cells[1] ?? 0), 0);
      const liabs = [
        row('Creditors', [liab('Creditors'), null], { given: true }),
        drR(loan(f.L), ca.due - paid),
        drR(`${f.A}’s Capital`, ca.end[f.a] ?? NaN),
        drR(`${f.B}’s Capital`, ca.end[f.b] ?? NaN),
      ];
      const lSum = liabs.reduce((x, r) => x + (r.cells[0] ?? 0), 0);
      expect(close(lSum, aSum), `seed ${seed}: new balance sheet does not balance`).toBe(true);
      expect(asset('Bank') - paid).toBeGreaterThan(0);
      expect(ca.due - paid).toBeGreaterThan(0);
      expectRowsAnyOrder(rb as FormatQuestion, [...liabs, ...assets, totalR(aSum)], seed);
      expect(q.items.reduce((x, i) => x + i.marks, 0)).toBe(10);
      b.hit(net > 0 ? 'profit' : 'loss');
    });
  });
});

/** Columnar capital accounts on a retirement with nothing new agreed (gaining ratio = old ratio of the two). */
function capitalAccounts(f: Firm, caps: number[], reserve: number, reval: number, gw: number, paid: number) {
  const col = (vals: Record<number, number>) => [0, 1, 2].map((i) => (i in vals ? (vals[i] as number) : null));
  const all = (x: number) => [0, 1, 2].map((i) => x * sh(f, i));
  const credit = gw * sh(f, f.out);
  const pa = (credit * t(f, f.a)) / (t(f, f.a) + t(f, f.b));
  const pb = credit - pa;
  const end = [0, 1, 2].map((i) => (caps[i] ?? 0) + (reserve + reval) * sh(f, i) + (i === f.out ? credit : i === f.a ? -pa : -pb));
  const due = end[f.out] ?? NaN;
  const rs: FormatRow[] = [
    ...(reval < 0 ? [row('To Revaluation A/c', all(-reval))] : []),
    row(`To ${cap(f.L)}`, col({ [f.a]: pa, [f.b]: pb })),
    row('To Bank A/c', col({ [f.out]: paid })),
    ...(due - paid > 1e-6 ? [row(`To ${loan(f.L)}`, col({ [f.out]: due - paid }))] : []),
    row('To Balance c/d', col({ [f.a]: end[f.a] ?? NaN, [f.b]: end[f.b] ?? NaN })),
    row('By Balance b/d', caps, { given: true }),
    row('By General Reserve A/c', all(reserve)),
    ...(reval > 0 ? [row('By Revaluation A/c', all(reval))] : []),
    row(`By ${cap(f.A)}`, col({ [f.out]: pa })),
    row(`By ${cap(f.B)}`, col({ [f.out]: pb })),
  ];
  const totals = [0, 1, 2].map((i) => rs.filter((r) => r.label.startsWith('By ')).reduce((x, r) => x + (r.cells[i] ?? 0), 0));
  const debits = [0, 1, 2].map((i) => rs.filter((r) => r.label.startsWith('To ')).reduce((x, r) => x + (r.cells[i] ?? 0), 0));
  for (let i = 0; i < 3; i++) expect(close(totals[i] ?? NaN, debits[i] ?? NaN)).toBe(true);
  return { rows: [...rs, row('Total', totals, { subtotal: true })], due, end };
}

/** A loan or executor's account repaid in n equal instalments of principal, each with interest to date. */
function schedule(opening: string, P: number, n: number, rate: number, firstMonths: number): FormatRow[] {
  const out: FormatRow[] = [];
  for (let k = 0; k < n; k++) {
    const bal = (P * (n - k)) / n;
    const interest = (bal * rate * (k === 0 ? firstMonths : 12)) / 1200;
    out.push(k === 0 ? row(opening, [null, bal], { given: true }) : crR('By Balance b/d', bal));
    out.push(crR('By Interest A/c', interest));
    out.push(drR('To Bank A/c', P / n + interest));
    if (k < n - 1) out.push(drR('To Balance c/d', bal - P / n));
    out.push(totalR(bal + interest));
  }
  return out;
}

// ---------------------------------------------------------------- c6 to c8: death

describe('A18 probe: profit to the date of death', () => {
  it('death-profit-time: last year’s profit × months to death ÷ 12 × share', () => {
    sweep(['m-early', 'm-late'], (seed, b) => {
      const q = build<NumericQuestion>('A18.death-profit-time', seed);
      const f = firmOf(q.prompt.text);
      const date = dateIn(q.prompt.text, /dies on/);
      expect(isMonthEnd(date)).toBe(true);
      const m = monthIdx(date) + 1;
      expect(m).toBeLessThanOrEqual(11);
      expect(sh(f, f.out)).not.toBeCloseTo(1 / 3, 9);
      expectRupees(q, (num(rows(q)[0]?.[1]) * m * sh(f, f.out)) / 12, seed);
      b.hit(m <= 6 ? 'm-early' : 'm-late');
    });
  });

  it('death-profit-turnover: sales to death × last year’s rate of profit × share', () => {
    sweep(['r5', 'r8', 'r10', 'r12', 'r15', 'r20'], (seed, b) => {
      const q = build<NumericQuestion>('A18.death-profit-turnover', seed);
      const f = firmOf(q.prompt.text);
      const [lastSales, lastProfit, sales] = rows(q).map((r) => num(r[1])) as [number, number, number];
      expect(rows(q)[2]?.[0]).toContain(dateIn(q.prompt.text, /dies on/));
      expectRupees(q, ((sales * lastProfit) / lastSales) * sh(f, f.out), seed);
      b.hit(`r${Math.round((lastProfit / lastSales) * 100)}`);
    });
  });

  it('death-profit-average: the average of the three years before the year of death', () => {
    sweep(['run'], (seed, b) => {
      const q = build<NumericQuestion>('A18.death-profit-average', seed);
      const f = firmOf(q.prompt.text);
      const date = dateIn(q.prompt.text, /dies on/);
      const profits = rows(q).map((r) => num(r[1]));
      // The last year shown ends on the 31 March before the death.
      const y = Number(/\d{4}$/.exec(date)?.[0]) - (monthIdx(date) >= 9 ? 1 : 0);
      expect(rows(q)[2]?.[0]).toBe(`31 March ${y}`);
      expectRupees(q, ((profits.reduce((x, z) => x + z, 0) / 3) * (monthIdx(date) + 1) * sh(f, f.out)) / 12, seed);
      b.hit('run');
    });
  });

  it('entry-profit-suspense: Profit and Loss Suspense A/c Dr; deceased partner’s Capital A/c Cr', () => {
    sweep(['run'], (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-profit-suspense', seed);
      const f = firmOf(q.prompt.text);
      const date = dateIn(q.prompt.text, /dies on/);
      const share = ((money(q.prompt.text)[0] ?? NaN) * (monthIdx(date) + 1) * sh(f, f.out)) / 12;
      expect(q.conventions).toContain('The deceased partner’s share of profit is credited through a Profit and Loss Suspense Account.');
      expectEntry(q, [dr('Profit and Loss Suspense A/c', share), cr(cap(f.L), share)], seed);
      b.hit('run');
    });
  });

  it('tf-death-profit: every statement; the figure is never true under the months-after slip', () => {
    sweep(['figure-T', 'figure-F', 'sales-F', 'suspense-T'], (seed, b) => {
      const q = build<TfQuestion>('A18.tf-death-profit', seed);
      const text = q.prompt.text;
      if (/worked out on the basis of sales, the number of months .* decides the amount/.test(text)) {
        expect(q.answer).toBe(false);
        b.hit('sales-F');
      } else if (/credited through a Profit and Loss Suspense Account, that account is debited and .+ capital account is credited/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('suspense-T');
      } else {
        const f = firmOf(text);
        const m = monthIdx(dateIn(text, /dies on/)) + 1;
        const [profit = 0, claim = 0] = money(text);
        const truth = close((profit * m * sh(f, f.out)) / 12, claim);
        expect(q.answer, `seed ${seed}`).toBe(truth);
        expect(close((profit * (12 - m) * sh(f, f.out)) / 12, claim), `seed ${seed}: the slip agrees with the verdict: ${text}`).toBe(!truth);
        b.hit(truth ? 'figure-T' : 'figure-F');
      }
    });
  });
});

describe('A18 probe: life policies', () => {
  it('entry-jlp-distribution: the policy amount to all the partners in the old ratio', () => {
    sweep(allOf(2), (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-jlp-distribution', seed);
      const f = firmOf(q.prompt.text);
      const policy = money(q.prompt.text)[0] ?? NaN;
      expect(q.conventions.some((c) => /premiums to the Profit and Loss Account/.test(c))).toBe(true);
      expect(q.conventions.some((c) => /credited to the Joint Life Policy Account/.test(c))).toBe(true);
      expectEntry(q, [dr('Joint Life Policy A/c', policy), ...f.names.map((n, i) => cr(cap(n), policy * sh(f, i)))], seed);
      b.hit(which(q.prompt.text, [/The firm holds a joint life policy of/, /the firm receives .* under its joint life policy/]));
    });
  });

  it('separate-policies-share: sum assured on the deceased’s policy plus the others’ surrender values', () => {
    sweep(['out-0', 'out-1', 'out-2'], (seed, b) => {
      const q = build<NumericQuestion>('A18.separate-policies-share', seed);
      const f = firmOf(q.prompt.text);
      const rs = rows(q);
      const claim = rs.reduce((x, r) => x + num(r[0] === f.L ? r[1] : r[2]), 0);
      for (const r of rs) expect(num(r[2])).toBeLessThan(num(r[1]));
      expect(q.conventions.some((c) => /the sum assured on the deceased partner’s policy and the surrender value of each other policy/.test(c))).toBe(true);
      expectRupees(q, claim * sh(f, f.out), seed);
      b.hit(`out-${f.out}`);
    });
  });

  it('tf-life-policies: every statement; the credited figure is never true under the equal-share slip', () => {
    sweep(['only-F', 'first-death-T', 'expense-T', 'figure-T', 'figure-F'], (seed, b) => {
      const q = build<TfQuestion>('A18.tf-life-policies', seed);
      const text = q.prompt.text;
      if (/the policy amount received is credited only to/.test(text)) {
        expect(q.answer).toBe(false);
        b.hit('only-F');
      } else if (/becomes payable on the first death among them or on maturity/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('first-death-T');
      } else if (/the premium is treated as an expense of the firm for the year/.test(text)) {
        expect(q.answer).toBe(true);
        b.hit('expense-T');
      } else {
        const f = firmOf(text);
        const [policy = 0, claim = 0] = money(text);
        const truth = close(policy * sh(f, f.out), claim);
        expect(q.answer, `seed ${seed}`).toBe(truth);
        expect(close(policy / 3, claim), `seed ${seed}: the slip agrees with the verdict: ${text}`).toBe(!truth);
        b.hit(truth ? 'figure-T' : 'figure-F');
      }
    });
  });
});

describe('A18 probe: the deceased partner and the executor', () => {
  it('entry-executor-transfer: the closing balance of the capital account to the executor', () => {
    sweep(['run'], (seed, b) => {
      const q = build<EntryQuestion>('A18.entry-executor-transfer', seed);
      const f = firmOf(q.prompt.text);
      const [c0, p, g, d] = rows(q).map((r) => num(r[1])) as [number, number, number, number];
      expectEntry(q, [dr(cap(f.L), c0 + p + g - d), cr(exe(f.L), c0 + p + g - d)], seed);
      b.hit('run');
    });
  });

  it('executor-interest: interest only on the unpaid part, from the date of death, agreed or 6%', () => {
    sweep(['agreed', 'six'], (seed, b) => {
      const q = build<NumericQuestion>('A18.executor-interest', seed);
      const date = dateIn(q.prompt.text, /dies on/);
      const [due = 0, paid = 0] = money(q.prompt.text);
      const { rate, agreed } = rateOf(q);
      expectRupees(q, ((due - paid) * rate * monthsLeft(date)) / 1200, seed);
      expect(keyErr(q)?.value).toBe(Math.round((due * rate * monthsLeft(date)) / 1200));
      b.hit(agreed ? 'agreed' : 'six');
    });
  });

  it('format-executor-account: first year’s interest only from the date of death, then a full year', () => {
    sweep(['n2', 'n3', 'agreed', 'six', 'short-first', 'long-first'], (seed, b) => {
      const q = build<FormatQuestion>('A18.format-executor-account', seed);
      const f = firmOf(q.prompt.text);
      const date = dateIn(q.prompt.text, /dies on/);
      const P = factN(q, 'Balance transferred on');
      const n = Number(fact(q, 'Number of equal yearly instalments'));
      const { rate, agreed } = rateOf(q);
      const first = monthsLeft(date);
      expectRowsInOrder(q, schedule(`By ${cap(f.L)}`, P, n, rate, first), seed);
      b.hit(`n${n}`, agreed ? 'agreed' : 'six', first <= 6 ? 'short-first' : 'long-first');
    });
  });

  it('format-deceased-capital: every credit and debit, profit or loss on revaluation, balance to the executor', () => {
    sweep(['profit', 'loss'], (seed, b) => {
      const q = build<FormatQuestion>('A18.format-deceased-capital', seed);
      const f = firmOf(q.prompt.text);
      const date = dateIn(q.prompt.text, /dies on/);
      const { rows: want } = deceasedAccount(q, f, date);
      expectRowsAnyOrder(q, want, seed);
      const rv = fact(q, 'Result of revaluation');
      b.hit(/^Loss/.test(rv) ? 'loss' : 'profit');
    });
  });

  it('set-full-death: profit to death, the capital account with the policy, and the executor’s account', () => {
    sweep(['agreed', 'six'], (seed, b) => {
      const q = build<SetQuestion>('A18.set-full-death', seed);
      const f = firmOf(q.prompt.text);
      const date = dateIn(q.prompt.text, /dies on/);
      const m = monthIdx(date) + 1;
      const [qa, qb, qc] = q.items as [NumericQuestion, FormatQuestion, FormatQuestion];
      expectRupees(qa, (factN(q, 'Profit for the year ended') * m * sh(f, f.out)) / 12, seed);
      const { rows: want, due } = deceasedAccount(q, f, date);
      expectRowsAnyOrder(qb, want, seed);
      const payment = money(qc.prompt.text)[0] ?? NaN;
      const { rate, agreed } = rateOf(qc);
      const interest = (due * rate * (12 - m)) / 1200;
      expectRowsAnyOrder(qc, [crR(`By ${cap(f.L)}`, due), crR('By Interest A/c', interest), drR('To Bank A/c', payment), drR('To Balance c/d', due + interest - payment), totalR(due + interest)], seed);
      expect(payment).toBeLessThan(due);
      expect(q.items.reduce((x, i) => x + i.marks, 0)).toBe(10);
      b.hit(agreed ? 'agreed' : 'six');
    });
  });
});

/** The deceased partner's capital account rebuilt from the printed facts. */
function deceasedAccount(q: Question, f: Firm, date: string): { rows: FormatRow[]; due: number } {
  const so = sh(f, f.out);
  const m = monthIdx(date) + 1;
  const reserve = factN(q, 'General Reserve');
  const rvCell = hasFact(q, 'Result of revaluation') ? fact(q, 'Result of revaluation') : '';
  const reval = rvCell === '' ? 0 : (/^Loss/.test(rvCell) ? -1 : 1) * num(rvCell);
  const gw = factN(q, 'Goodwill of the firm');
  const credit = gw * so;
  const policy = hasFact(q, 'Joint life policy amount received') ? factN(q, 'Joint life policy amount received') : 0;
  const credits: FormatRow[] = [
    row('By Balance b/d', [null, factN(q, `${f.L}’s capital on 1 April`)], { given: true }),
    crR('By General Reserve A/c', reserve * so),
    ...(reval > 0 ? [crR('By Revaluation A/c', reval * so)] : []),
    crR('By Profit and Loss Suspense A/c', (factN(q, 'Profit for the year ended') * m * so) / 12),
    crR(`By ${cap(f.A)}`, (credit * t(f, f.a)) / (t(f, f.a) + t(f, f.b))),
    crR(`By ${cap(f.B)}`, (credit * t(f, f.b)) / (t(f, f.a) + t(f, f.b))),
    ...(policy > 0 ? [crR('By Joint Life Policy A/c', policy * so)] : []),
  ];
  const totalCr = credits.reduce((x, r) => x + (r.cells[1] ?? 0), 0);
  const loss = reval < 0 ? -reval * so : 0;
  const drawings = factN(q, `${f.L}’s drawings`);
  const due = totalCr - loss - drawings;
  expect(due).toBeGreaterThan(0);
  return {
    rows: [...(loss > 0 ? [drR('To Revaluation A/c', loss)] : []), drR('To Drawings A/c', drawings), drR(`To ${exe(f.L)}`, due), ...credits, totalR(totalCr)],
    due,
  };
}

// ---------------------------------------------------------------- long answers

describe('A18 probe: long answers', () => {
  const LONGS: [string, RegExp[]][] = [
    ['A18.long-retirement-adjustments', [/is retiring from .+\. Explain the adjustments the firm must make/, /is about to retire\. Explain, point by point/, /ask what has to be done in the books/]],
    ['A18.long-death-adjustments', [/has died during the year\. Besides the adjustments/, /dies part-way through the year/]],
  ];
  for (const [id, wordings] of LONGS) {
    it(`${id}: five one-mark points, every wording`, () => {
      sweep(allOf(wordings.length), (seed, b) => {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(5);
        expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
        expect(q.steps.some((s) => /6% a year when nothing is agreed/.test(s.text))).toBe(true);
        b.hit(which(q.prompt.text, wordings));
      });
    });
  }
});

// ---------------------------------------------------------------- across the topic

describe('A18 probe: across every template', () => {
  it('a two-term ratio shown to the learner is in lowest terms (unless it is reduced in the same sentence)', () => {
    for (const tpl of templates) {
      for (let seed = 1; seed <= 120; seed++) {
        const q = buildQuestion(tpl, seed).question;
        const parts = q.kind === 'set' ? [q, ...q.items] : [q];
        for (const part of parts) {
          for (const s of visibleStrings(part)) {
            for (const m of s.matchAll(/(?<![\d:])(\d+):(\d+)(?![\d:])/g)) {
              const [x, y] = [Number(m[1]), Number(m[2])];
              if (gcd(x, y) === 1) continue;
              const after = s.slice((m.index ?? 0) + m[0].length);
              expect(/^, which is \d+:\d+/.test(after), `${tpl.id} seed ${seed}: "${s}"`).toBe(true);
            }
          }
        }
      }
    }
  });

  it('no learner-facing text names a source, says “the book” or uses a page reference', () => {
    for (const tpl of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(tpl, seed).question;
        const parts = q.kind === 'set' ? [q, ...q.items] : [q];
        for (const part of parts) for (const s of visibleStrings(part)) expect(s, tpl.id).not.toMatch(/\bthe book\b|study material|\bpage \d|\bICAI\b/i);
      }
    }
  });

  it('probes every one of the 44 A18 templates', () => {
    expect(templates).toHaveLength(44);
    expect(templates.map((x) => x.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
