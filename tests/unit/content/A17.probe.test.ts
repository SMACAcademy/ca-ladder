/**
 * Examiner probe for A17 (admission of a partner). Every answer and every named wrong answer is
 * recomputed from the printed question alone (opening and deal sentences, revaluation table, balance
 * sheet, capital table) with plain floating-point arithmetic written here, for seeds 1000 to 1300 of
 * every template. Nothing from the generators' engine or readers is used. Each test records the
 * branches its seeds took (how the new share is given up, two or three old partners, each revaluation
 * item, profit or loss, premium in cash or through capital, surplus or shortfall, each true/false
 * statement, each MCQ scenario) and keeps sweeping past seed 1300 until every branch has appeared.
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
  Table,
  TfQuestion,
} from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A17';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

// ---------------------------------------------------------------- arithmetic and text

const EPS = 1e-6;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** Whole rupees as a learner types them: halves away from zero. */
const R = (x: number) => Math.sign(x) * Math.round(Math.abs(x) + 1e-9) + 0;
function gcd(a: number, b: number): number {
  let [x, y] = [Math.abs(a), Math.abs(b)];
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/** '₹ 1,20,000' (or any text holding the figure) as 120000. */
function amt(s: string | undefined): number {
  const m = /[\d,]+/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** 120000 as '₹ 1,20,000'. */
function inr(n: number): string {
  const s = String(Math.abs(Math.round(n)));
  const last = s.slice(-3);
  const rest = s.slice(0, -3);
  return `₹ ${rest === '' ? last : `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last}`}`;
}

/** Smallest whole terms in the proportion of the given (rational) shares. */
function terms(shares: readonly number[]): number[] {
  for (let d = 1; d <= 20000; d++) {
    const t = shares.map((x) => x * d);
    if (t.every((v) => Math.abs(v - Math.round(v)) < 1e-7)) {
      const r = t.map((v) => Math.round(v));
      const g = r.reduce((a, b) => gcd(a, b), 0);
      return r.map((v) => v / g);
    }
  }
  throw new Error(`no whole terms for ${shares.join(', ')}`);
}
const ratioText = (shares: readonly number[]) => terms(shares).join(':');

/** The statement of a true/false question (after the instruction line). */
const statement = (q: TfQuestion) => q.prompt.text.split('\n\n')[1] ?? '';

const cap = (n: string) => `${n}'s Capital A/c`;
const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });
const lineKey = (l: EntryLine) => `${l.side}|${l.account}|${Math.round(l.amount * 100) / 100}`;
const sameLines = (a: EntryLine[], b: EntryLine[]) => a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();
const flip = (ls: EntryLine[]) => ls.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }) as EntryLine);
const credits = (names: string[], xs: number[]) => names.map((n, i) => cr(cap(n), xs[i] ?? NaN));
const debits = (names: string[], xs: number[]) => names.map((n, i) => dr(cap(n), xs[i] ?? NaN));
const split = (amount: number, weights: number[]) => weights.map((w) => (amount * w) / sum(weights));

const show = (r: FormatRow) => `${r.label}|${r.cells.map((c) => (c === null ? '-' : Math.round(c * 100) / 100)).join('/')}|${r.given ? 'g' : ''}${r.subtotal ? 's' : ''}`;

// ---------------------------------------------------------------- branches

/** Collects the branches seen and checks, at the end, that every expected branch appeared. */
class Branches {
  private seen = new Set<string>();
  hit(...names: string[]) {
    for (const n of names) this.seen.add(n);
  }
  hasAll(want: string[]) {
    return want.every((w) => this.seen.has(w));
  }
  expectAll(want: string[]) {
    expect(want.filter((w) => !this.seen.has(w))).toEqual([]);
  }
}

/** Runs `body` for seeds 1000 to 1300, then keeps going (up to seed 30000) until every branch in `want` has appeared. */
function sweep(want: string[], body: (seed: number, b: Branches) => void) {
  const b = new Branches();
  for (const seed of SEEDS) body(seed, b);
  for (let seed = 1301; !b.hasAll(want) && seed <= 30000; seed++) body(seed, b);
  b.expectAll(want);
}

/** Index of the first pattern matching the text, as a branch name. */
function which(text: string, patterns: RegExp[], prefix = 'w'): string {
  const i = patterns.findIndex((p) => p.test(text));
  if (i < 0) throw new Error(`no wording matched: ${text}`);
  return `${prefix}${i}`;
}
const allOf = (n: number, prefix = 'w') => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

// ---------------------------------------------------------------- reading the admission from the prompt

type Kind = 'oldRatio' | 'equal' | 'ownPart' | 'wholePart' | 'stated';
const KINDS: Kind[] = ['oldRatio', 'equal', 'ownPart', 'wholePart', 'stated'];

interface Deal {
  olds: string[];
  incoming: string;
  /** Old ratio terms and shares. */
  old: number[];
  oldSh: number[];
  kind: Kind;
  /** New partner's share. */
  s: number;
  /** New shares, old partners first. */
  shares: number[];
  /** Old share less new share. */
  sac: number[];
  /** Fractions given up (ownPart: of own share; wholePart: of the firm's profit). */
  f: number[];
}

/**
 * The admission as worked by hand from the opening and deal sentences. Also checks the deal is believable:
 * the new partner takes at most 2/5, every old partner keeps at least 2/5 of the old share and gives
 * something up, and the new ratio has at most 60 in its terms.
 */
function deal(text: string): Deal {
  const head = /([A-Z][a-z]+(?:, [A-Z][a-z]+)* and [A-Z][a-z]+) are partners in [^,.]+, sharing profits in the ratio (\d+(?::\d+)+)\./.exec(text);
  if (!head) throw new Error(`no opening in ${text}`);
  const olds = (head[1] ?? '').split(/, | and /);
  const old = (head[2] ?? '').split(':').map(Number);
  expect(olds.length).toBe(old.length);
  const n = olds.length;
  const oldSh = old.map((t) => t / sum(old));
  let kind: Kind;
  let incoming: string;
  let s: number;
  let shares: number[];
  let f: number[] = [];
  let m: RegExpExecArray | null;
  if ((m = /([A-Z][a-z]+) is admitted for a (\d+)\/(\d+) share of future profits, given up by the old partners in their old ratio\./.exec(text))) {
    kind = 'oldRatio';
    incoming = m[1] ?? '';
    s = Number(m[2]) / Number(m[3]);
    shares = [...oldSh.map((x) => x * (1 - s)), s];
  } else if ((m = /([A-Z][a-z]+) is admitted for a (\d+)\/(\d+) share of future profits, given up equally by the old partners\./.exec(text))) {
    kind = 'equal';
    incoming = m[1] ?? '';
    s = Number(m[2]) / Number(m[3]);
    shares = [...oldSh.map((x) => x - s / n), s];
  } else if ((m = /([A-Z][a-z]+) is admitted as a partner, and the new profit-sharing ratio of (.+?) is agreed at (\d+(?::\d+)+)\./.exec(text))) {
    kind = 'stated';
    incoming = m[1] ?? '';
    expect(m[2]).toBe(n === 2 ? `${olds[0]}, ${olds[1]} and ${incoming}` : `${olds[0]}, ${olds[1]}, ${olds[2]} and ${incoming}`);
    const t = (m[3] ?? '').split(':').map(Number);
    expect(t).toHaveLength(n + 1);
    expect(t.reduce((a, b) => gcd(a, b), 0)).toBe(1);
    shares = t.map((x) => x / sum(t));
    s = shares[n] ?? NaN;
  } else if ((m = /([A-Z][a-z]+) is admitted as a partner\. (.+?), (both|all) in favour of ([A-Z][a-z]+)\./.exec(text))) {
    incoming = m[1] ?? '';
    expect(m[4]).toBe(incoming);
    expect(m[3]).toBe(n === 2 ? 'both' : 'all');
    const body = m[2] ?? '';
    if (body.includes('’s own share')) {
      kind = 'ownPart';
      f = olds.map((a) => {
        const g = new RegExp(`${a} gives up (\\d+)/(\\d+) of ${a}’s own share`).exec(body);
        return g ? Number(g[1]) / Number(g[2]) : NaN;
      });
      const given = oldSh.map((x, i) => x * (f[i] ?? NaN));
      shares = [...oldSh.map((x, i) => x - (given[i] ?? NaN)), sum(given)];
    } else {
      kind = 'wholePart';
      f = olds.map((a) => {
        const g = new RegExp(`${a} gives up a (\\d+)/(\\d+) share of the firm’s profit`).exec(body);
        return g ? Number(g[1]) / Number(g[2]) : NaN;
      });
      shares = [...oldSh.map((x, i) => x - (f[i] ?? NaN)), sum(f)];
    }
    s = shares[n] ?? NaN;
  } else throw new Error(`no deal in ${text}`);
  const sac = oldSh.map((x, i) => x - (shares[i] ?? NaN));
  expect(shares.every((x) => Number.isFinite(x) && x > 0), text).toBe(true);
  expect(near(sum(shares), 1), text).toBe(true);
  expect(s, text).toBeLessThanOrEqual(0.4 + EPS);
  oldSh.forEach((x, i) => {
    expect(shares[i] ?? NaN, text).toBeGreaterThanOrEqual(0.4 * x - EPS);
    expect(sac[i] ?? NaN, text).toBeGreaterThan(EPS);
  });
  expect(sum(terms(shares)), text).toBeLessThanOrEqual(60);
  expect(olds).not.toContain(incoming);
  return { olds, incoming, old, oldSh, kind, s, shares, sac, f };
}

/** Sacrificing ratio differs from the old ratio. */
const sacDiffers = (d: Deal) => d.sac.some((x, i) => !near(x / sum(d.sac), d.oldSh[i] ?? NaN));

// ---------------------------------------------------------------- reading a revaluation table

type RevKind = 'up' | 'down' | 'revalue' | 'provision' | 'newLiability' | 'newAsset' | 'liabilityDown';
const REV_KINDS: RevKind[] = ['up', 'down', 'revalue', 'provision', 'newLiability', 'newAsset', 'liabilityDown'];

interface Item {
  name: string;
  book: number | null;
  kind: RevKind;
  /** Size of the change. */
  change: number;
  /** Signed effect on the revaluation result. */
  effect: number;
  /** The item's figure after revaluation (a provision: debtors less the provision). */
  after: number;
}

function revItems(t: Table | undefined): Item[] {
  expect(t?.head).toEqual(['Item', 'Book value', 'Change agreed']);
  return (t?.rows ?? []).map(([name = '', bookCell = '', detail = '']) => {
    const book = bookCell === '—' ? null : amt(bookCell);
    let m: RegExpExecArray | null;
    if ((m = /^Increase by (\d+)%$/.exec(detail)) && book !== null) {
      const c = (book * Number(m[1])) / 100;
      return { name, book, kind: 'up', change: c, effect: c, after: book + c };
    }
    if ((m = /^Reduce by (\d+)%$/.exec(detail)) && book !== null) {
      const c = (book * Number(m[1])) / 100;
      return { name, book, kind: 'down', change: c, effect: -c, after: book - c };
    }
    if ((m = /^Revalue at (₹ [\d,]+)$/.exec(detail)) && book !== null) {
      const a = amt(m[1]);
      expect(a).toBeLessThan(book);
      return { name, book, kind: 'revalue', change: book - a, effect: a - book, after: a };
    }
    if ((m = /^Reduce by (₹ [\d,]+) no longer payable$/.exec(detail)) && book !== null) {
      const c = amt(m[1]);
      expect(name).toBe('Sundry Creditors');
      return { name, book, kind: 'liabilityDown', change: c, effect: c, after: book - c };
    }
    if ((m = /^Provide (\d+)% for doubtful debts$/.exec(detail)) && book !== null) {
      const c = (book * Number(m[1])) / 100;
      expect(name).toBe('Sundry Debtors');
      return { name, book, kind: 'provision', change: c, effect: -c, after: book - c };
    }
    if ((m = /^Record an unrecorded liability of (₹ [\d,]+)$/.exec(detail)) && book === null) {
      const c = amt(m[1]);
      return { name, book, kind: 'newLiability', change: c, effect: -c, after: c };
    }
    if ((m = /^Record an unrecorded asset of (₹ [\d,]+)$/.exec(detail)) && book === null) {
      const c = amt(m[1]);
      return { name, book, kind: 'newAsset', change: c, effect: c, after: c };
    }
    throw new Error(`unread revaluation row ${name} | ${bookCell} | ${detail}`);
  });
}

const revAccount = (i: Item) => (i.kind === 'provision' ? 'Provision for Doubtful Debts A/c' : `${i.name} A/c`);
const revLabel = (i: Item) => `${i.effect > 0 ? 'By' : 'To'} ${revAccount(i)}`;
const REVAL = 'Revaluation A/c';

/** Revaluation Account rows: losses, then (profit) the transfers, then gains, then (loss) the transfers, then the total. */
function revaluationRows(items: Item[], olds: string[], oldSh: number[]): FormatRow[] {
  const net = sum(items.map((i) => i.effect));
  const parts = oldSh.map((x) => net * x);
  const rows: FormatRow[] = [];
  for (const i of items) if (i.effect < 0) rows.push({ label: revLabel(i), cells: [i.change, null] });
  if (net > 0) olds.forEach((n, j) => rows.push({ label: `To ${cap(n)}`, cells: [parts[j] ?? NaN, null] }));
  for (const i of items) if (i.effect > 0) rows.push({ label: revLabel(i), cells: [null, i.change] });
  if (net < 0) olds.forEach((n, j) => rows.push({ label: `By ${cap(n)}`, cells: [null, -(parts[j] ?? NaN)] }));
  const t = sum(rows.map((r) => r.cells[0] ?? 0));
  expect(near(t, sum(rows.map((r) => r.cells[1] ?? 0)))).toBe(true);
  rows.push({ label: 'Total', cells: [t, t], subtotal: true });
  return rows;
}

// ---------------------------------------------------------------- checking named mistakes

type NumSpec = [RegExp, number, boolean?];

/** Every wrong value is the exact (rupees: rounded) result of the mistake it names; the key mistake is the one expected. */
function numErrors(q: NumericQuestion, specs: NumSpec[], seed: number) {
  expect(q.errors.filter((e) => e.key === true), `seed ${seed}`).toHaveLength(1);
  for (const e of q.errors) {
    const spec = specs.find(([p]) => p.test(e.mistake));
    expect(spec, `seed ${seed}: unexpected mistake ${e.mistake}`).toBeDefined();
    const want = q.unit === 'rupees' ? R(spec?.[1] ?? NaN) : (spec?.[1] ?? NaN);
    if (q.unit === 'rupees') expect(e.value, `seed ${seed}: ${e.mistake}`).toBe(want);
    else expect(Math.abs(e.value - want), `seed ${seed}: ${e.mistake}`).toBeLessThan(1e-9);
    expect(e.key === true, `seed ${seed}: key flag of ${e.mistake}`).toBe(spec?.[2] === true);
  }
}

type EntrySpec = [RegExp, EntryLine[], boolean?];

function entryErrors(q: EntryQuestion, specs: EntrySpec[], seed: number) {
  expect(q.errors.filter((e) => e.key === true), `seed ${seed}`).toHaveLength(1);
  for (const e of q.errors) {
    const spec = specs.find(([p]) => p.test(e.mistake));
    expect(spec, `seed ${seed}: unexpected mistake ${e.mistake}`).toBeDefined();
    expect(sameLines(e.value, spec?.[1] ?? []), `seed ${seed}: ${e.mistake}\n${e.value.map(lineKey).join(' ')}\n${(spec?.[1] ?? []).map(lineKey).join(' ')}`).toBe(true);
    expect(e.key === true, `seed ${seed}: key flag of ${e.mistake}`).toBe(spec?.[2] === true);
  }
}

function entryIs(q: EntryQuestion, want: EntryLine[], seed: number) {
  expect(sameLines(q.answer, want), `seed ${seed}\n${q.answer.map(lineKey).join(' ')}\n${want.map(lineKey).join(' ')}`).toBe(true);
  for (const l of q.answer) {
    expect(q.accounts).toContain(l.account);
    expect(Number.isInteger(l.amount) && l.amount > 0, `seed ${seed}`).toBe(true);
  }
}

type McqSpec = [RegExp, string, boolean?];

function mcqIs(q: McqQuestion, correct: string, specs: McqSpec[], seed: number) {
  const text = (id: string) => q.options.find((o) => o.id === id)?.text ?? '';
  expect(text(q.answer), `seed ${seed}`).toBe(correct);
  expect(q.errors.filter((e) => e.key === true), `seed ${seed}`).toHaveLength(1);
  for (const e of q.errors) {
    const spec = specs.find(([p]) => p.test(e.mistake));
    expect(spec, `seed ${seed}: unexpected mistake ${e.mistake}`).toBeDefined();
    expect(text(e.value), `seed ${seed}: ${e.mistake}`).toBe(spec?.[1]);
    expect(e.key === true, `seed ${seed}: key flag of ${e.mistake}`).toBe(spec?.[2] === true);
  }
}

function rowsAre(q: FormatQuestion, want: FormatRow[], seed: number) {
  expect(q.answer.map(show), `seed ${seed}`).toEqual(want.map(show));
  for (const r of q.answer) if (!r.given) expect(q.labels, `seed ${seed}`).toContain(r.label);
  // Every named mistake points at a row the answer has, and there is one key mistake.
  for (const e of q.errors) expect(q.answer.map((r) => r.label), `seed ${seed}: ${e.mistake}`).toContain(e.value);
  expect(q.errors.filter((e) => e.key === true), `seed ${seed}`).toHaveLength(1);
}

const nOld = (d: Deal) => `n${d.olds.length}`;

// ---------------------------------------------------------------- c1: ratios

describe('A17 probe: new and sacrificing ratios', () => {
  it('mcq-new-ratio-old-ratio: old share × (1 − s), and every distractor', () => {
    sweep(['n2', 'n3', 'unchanged', 'equally', 'alone', 'left-equally'], (seed, b) => {
      const q = build<McqQuestion>('A17.mcq-new-ratio-old-ratio', seed);
      const d = deal(q.prompt.text);
      expect(d.kind).toBe('oldRatio');
      const names = [...d.olds, d.incoming];
      expect(q.prompt.text).toContain(`What is the new profit-sharing ratio of ${names.slice(0, -1).join(', ')} and ${d.incoming}, in that order?`);
      const n = d.olds.length;
      const [o0 = NaN, ...rest] = d.oldSh;
      mcqIs(q, ratioText(d.shares), [
        [/^Left the old shares unchanged/, ratioText([...d.oldSh, d.s]), true],
        [/^Took the new share equally from the old partners/, ratioText([...d.oldSh.map((x) => x - d.s / n), d.s])],
        [new RegExp(`^Took the whole new share from ${d.olds[0]} alone`), ratioText([o0 - d.s, ...rest, d.s])],
        [/^Split what is left equally/, ratioText([...d.olds.map(() => (1 - d.s) / n), d.s])],
      ], seed);
      const m = q.errors.map((e) => e.mistake).join(' ');
      b.hit(nOld(d), ...[['unchanged', /unchanged/], ['equally', /equally from/], ['alone', /alone/], ['left-equally', /left equally/]].filter(([, p]) => (p as RegExp).test(m)).map(([k]) => k as string));
    });
  });

  it('mcq-new-ratio-equal: each old partner gives up s ÷ n, and every distractor', () => {
    sweep(['n2', 'n3', 'oldratio', 'unchanged', 'whole-each', 'equal-new'], (seed, b) => {
      const q = build<McqQuestion>('A17.mcq-new-ratio-equal', seed);
      const d = deal(q.prompt.text);
      expect(d.kind).toBe('equal');
      expect(d.old.every((t) => t === d.old[0])).toBe(false);
      const n = d.olds.length;
      mcqIs(q, ratioText(d.shares), [
        [/^Took the new share from the old partners in their old ratio/, ratioText([...d.oldSh.map((x) => x * (1 - d.s)), d.s]), true],
        [/^Left the old shares unchanged/, ratioText([...d.oldSh, d.s])],
        [/^Took the whole \d+\/\d+ from each old partner/, ratioText([...d.oldSh.map((x) => x - d.s), d.s])],
        [/^Gave the old partners equal new shares/, ratioText([...d.olds.map(() => (1 - d.s) / n), d.s])],
      ], seed);
      const m = q.errors.map((e) => e.mistake).join(' ');
      b.hit(nOld(d), ...[['oldratio', /old ratio/], ['unchanged', /unchanged/], ['whole-each', /from each/], ['equal-new', /equal new/]].filter(([, p]) => (p as RegExp).test(m)).map(([k]) => k as string));
    });
  });

  it('mcq-new-ratio-surrender: fractions of own shares and of the whole profit, and every distractor', () => {
    sweep(['ownPart', 'wholePart', 'n2', 'n3', 'unchanged', 'only-first', 'added'], (seed, b) => {
      const q = build<McqQuestion>('A17.mcq-new-ratio-surrender', seed);
      const d = deal(q.prompt.text);
      expect(['ownPart', 'wholePart']).toContain(d.kind);
      const own = d.kind === 'ownPart';
      const given = own ? d.oldSh.map((x, i) => x * (d.f[i] ?? NaN)) : d.f;
      const [o0 = NaN, ...rest] = d.oldSh;
      const g0 = given[0] ?? NaN;
      mcqIs(q, ratioText(d.shares), [
        own
          ? [/^Took each fraction as a share of the firm’s whole profit/, ratioText([...d.oldSh.map((x, i) => x - (d.f[i] ?? NaN)), sum(d.f)]), true]
          : [/^Took each fraction as a part of the partner’s own share/, ratioText([...d.oldSh.map((x, i) => x - x * (d.f[i] ?? NaN)), sum(d.oldSh.map((x, i) => x * (d.f[i] ?? NaN)))]), true],
        [/^Left the old shares unchanged/, ratioText([...d.oldSh, sum(given)])],
        [new RegExp(`^Counted only what ${d.olds[0]} gives up`), ratioText([o0 - g0, ...rest, g0])],
        ...(own ? ([[/^Added the fractions given up/, ratioText([...d.shares.slice(0, -1), sum(d.f)])]] as McqSpec[]) : []),
      ], seed);
      const m = q.errors.map((e) => e.mistake).join(' ');
      b.hit(d.kind, nOld(d), ...[['unchanged', /unchanged/], ['only-first', /Counted only/], ['added', /Added the fractions/]].filter(([, p]) => (p as RegExp).test(m)).map(([k]) => k as string));
    });
  });

  it('sacrificing-ratio-stated: old share − agreed new share, typed in lowest terms', () => {
    sweep(['common-denominator', 'no-common-denominator'], (seed, b) => {
      const q = build<NumericQuestion>('A17.sacrificing-ratio-stated', seed);
      const d = deal(q.prompt.text);
      expect(d.kind).toBe('stated');
      expect(d.olds).toHaveLength(2);
      expect(sacDiffers(d)).toBe(true);
      const [s0 = NaN, s1 = NaN] = d.sac;
      const [o0 = NaN, o1 = NaN] = d.old;
      const [n0 = NaN, n1 = NaN] = terms(d.shares);
      expect(q.unit).toBe('ratio');
      expect(q.display, `seed ${seed}`).toBe(ratioText([s0, s1]));
      expect(Math.abs(q.answer - s0 / s1)).toBeLessThan(1e-9);
      expect(q.conventions).toContain('Type the ratio in its lowest terms, in the order the partners are named, for example 3:2.');
      numErrors(q, [
        [/^Used the old ratio/, o0 / o1, true],
        [/^Used the old partners’ terms of the new ratio/, n0 / n1],
        [/^Subtracted the ratio terms without a common denominator/, o0 > n0 && o1 > n1 ? (o0 - n0) / (o1 - n1) : NaN],
        [/^Wrote the ratio in the reverse order/, s1 / s0],
      ], seed);
      b.hit(q.errors.some((e) => /common denominator/.test(e.mistake)) ? 'common-denominator' : 'no-common-denominator');
    });
  });

  it('sacrificing-ratio-surrender: what each gives up, both wordings', () => {
    sweep(['ownPart', 'wholePart'], (seed, b) => {
      const q = build<NumericQuestion>('A17.sacrificing-ratio-surrender', seed);
      const d = deal(q.prompt.text);
      expect(['ownPart', 'wholePart']).toContain(d.kind);
      expect(sacDiffers(d)).toBe(true);
      const [s0 = NaN, s1 = NaN] = d.sac;
      const [f0 = NaN, f1 = NaN] = d.f;
      const [o0 = NaN, o1 = NaN] = d.oldSh;
      const own = d.kind === 'ownPart';
      expect(q.display, `seed ${seed}`).toBe(ratioText([s0, s1]));
      expect(Math.abs(q.answer - s0 / s1)).toBeLessThan(1e-9);
      numErrors(q, [
        own ? [/^Took the fractions given up as the ratio/, f0 / f1, true] : [/^Multiplied each fraction by the partner’s old share/, (o0 * f0) / (o1 * f1), true],
        [/^Used the old ratio/, o0 / o1],
        [/^Wrote the ratio in the reverse order/, s1 / s0],
        [/^Compared the fractions of their own shares that the partners keep/, own ? (1 - f0) / (1 - f1) : NaN],
      ], seed);
      b.hit(d.kind);
    });
  });

  it('new-ratio-profit-share: profit × the partner’s new share, every deal kind', () => {
    sweep(['oldRatio', 'equal', 'ownPart', 'wholePart', 'n2', 'n3'], (seed, b) => {
      const q = build<NumericQuestion>('A17.new-ratio-profit-share', seed);
      const d = deal(q.prompt.text);
      const profit = amt(/earns a profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const who = /How much of it is ([A-Z][a-z]+)’s share\?/.exec(q.prompt.text)?.[1] ?? '';
      const i = d.olds.indexOf(who);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(profit).toBeGreaterThanOrEqual(200000);
      expect(profit).toBeLessThanOrEqual(2400000);
      const ans = profit * (d.shares[i] ?? NaN);
      expect(near(q.answer, ans), `seed ${seed}: ${q.answer}`).toBe(true);
      expect(near(ans, R(ans))).toBe(true);
      const n = d.olds.length;
      const o = d.oldSh[i] ?? NaN;
      const fi = d.f[i] ?? NaN;
      const alt = { oldRatio: o - d.s / n, equal: o * (1 - d.s), ownPart: o - fi, wholePart: o - o * fi, stated: NaN }[d.kind];
      const altPhrase = {
        oldRatio: /^Took the new share equally from the old partners/,
        equal: /^Took the new share from the old partners in their old ratio/,
        ownPart: /^Took each fraction given up as a share of the whole profit/,
        wholePart: /^Took each fraction given up as a part of the partner’s own share/,
        stated: /^Misread/,
      }[d.kind];
      numErrors(q, [
        [/^Used the old ratio/, profit * o, true],
        [/^Shared the profit equally between all partners/, profit / (n + 1)],
        [altPhrase, alt > 0 ? profit * alt : NaN],
        [new RegExp(`^Gave ${who} the new partner’s share`), profit * d.s],
      ], seed);
      const eq = q.errors.find((e) => /equally between all partners/.test(e.mistake));
      if (eq) expect(eq.why).toBe('The partners have agreed how profits are shared after the admission, so the Partnership Act’s rule of equal sharing does not apply.');
      b.hit(d.kind, nOld(d));
    });
  });

  it('tf-sacrificing-ratio: every statement, verdict worked from the deal', () => {
    sweep(['def', 'whatever', 'claim-true', 'claim-false'], (seed, b) => {
      const q = build<TfQuestion>('A17.tf-sacrificing-ratio', seed);
      const st = statement(q);
      let want: boolean;
      let branch: string;
      if (/each old partner’s sacrifice is that partner’s old share less the new share\.$/.test(st)) [want, branch] = [true, 'def'];
      else if (/must give up the new share in their old ratio, whatever they agree\.$/.test(st)) [want, branch] = [false, 'whatever'];
      else {
        const d = deal(st);
        const claimed = (/The sacrificing ratio of [A-Z][a-z]+ and [A-Z][a-z]+ is (\d+:\d+)\.$/.exec(st)?.[1] ?? '').split(':').map(Number);
        want = ratioText(claimed) === ratioText(d.sac);
        branch = want ? 'claim-true' : 'claim-false';
        expect(d.kind).toBe(want ? 'oldRatio' : 'equal');
      }
      expect(q.answer, `seed ${seed}: ${st}`).toBe(want);
      expect(q.errors).toEqual([expect.objectContaining({ value: !want, key: true })]);
      expect(q.reason.length).toBeGreaterThan(30);
      b.hit(branch);
    });
  });
});

// ---------------------------------------------------------------- c2: revaluation

describe('A17 probe: revaluation', () => {
  it('revaluation-result: gains less losses, every item kind, profit and loss', () => {
    sweep([...REV_KINDS, 'profit', 'loss'], (seed, b) => {
      const q = build<NumericQuestion>('A17.revaluation-result', seed);
      const items = revItems(q.prompt.tables?.[0]);
      expect(items).toHaveLength(3);
      const net = sum(items.map((i) => i.effect));
      const byName = (x: string) => items.find((i) => i.name === x);
      expect(near(q.answer, net), `seed ${seed}: ${q.answer}`).toBe(true);
      expect(q.display).toBe(`${net > 0 ? 'Profit' : 'Loss'} of ${inr(Math.abs(net))}`);
      expect(q.conventions).toEqual(expect.arrayContaining(['Enter a profit as a positive amount and a loss as a negative amount.', 'Assets and liabilities are revalued in the books through a Revaluation Account.']));
      for (const e of q.errors) {
        let want: number;
        let m: RegExpExecArray | null;
        if (/^Treated the provision for doubtful debts as a gain\.$/.test(e.mistake)) want = net + 2 * (items.find((i) => i.kind === 'provision')?.change ?? NaN);
        else if ((m = /^Treated the new liability for (.+) as a gain\.$/.exec(e.mistake))) want = net + 2 * (byName(m[1] ?? '')?.change ?? NaN);
        else if ((m = /^Treated the (?:rise|fall) in (.+) as a loss\.$/.exec(e.mistake))) want = net - 2 * (byName(m[1] ?? '')?.effect ?? NaN);
        else if ((m = /^Left out the (.+) not yet in the books\.$/.exec(e.mistake))) want = net - (byName(m[1] ?? '')?.effect ?? NaN);
        else if (/^Added every change as a gain\.$/.test(e.mistake)) want = sum(items.map((i) => i.change));
        else throw new Error(`unexpected mistake ${e.mistake}`);
        expect(e.value, `seed ${seed}: ${e.mistake}`).toBe(R(want));
        expect(e.key === true).toBe(/as a gain\.$/.test(e.mistake) && !/every change/.test(e.mistake));
      }
      b.hit(...items.map((i) => i.kind), net > 0 ? 'profit' : 'loss');
    });
  });

  it('revaluation-partner-share: the old ratio, whatever the deal', () => {
    sweep(['oldRatio', 'equal', 'stated', 'ownPart', 'n2', 'n3', 'profit', 'loss'], (seed, b) => {
      const q = build<NumericQuestion>('A17.revaluation-partner-share', seed);
      const d = deal(q.prompt.text);
      const items = revItems(q.prompt.tables?.[0]);
      const net = sum(items.map((i) => i.effect));
      const who = /Find ([A-Z][a-z]+)’s share of the profit or loss on revaluation\./.exec(q.prompt.text)?.[1] ?? '';
      const i = d.olds.indexOf(who);
      const o = d.oldSh[i] ?? NaN;
      expect(near(q.answer, net * o), `seed ${seed}: ${q.answer}`).toBe(true);
      expect(q.display).toBe(`${net > 0 ? 'Profit' : 'Loss'} of ${inr(Math.abs(net * o))}`);
      const lossLike = (x: string) => (x === 'the provision for doubtful debts' ? items.find((it) => it.kind === 'provision') : items.find((it) => `the new liability for ${it.name}` === x));
      const sacShare = (d.sac[i] ?? NaN) / sum(d.sac);
      for (const e of q.errors) {
        let want: number;
        let m: RegExpExecArray | null;
        if (new RegExp(`^Shared the result in the new ratio, including ${d.incoming}\\.$`).test(e.mistake)) want = net * (d.shares[i] ?? NaN);
        else if (/^Shared the result equally between the old partners\.$/.test(e.mistake)) want = net / d.olds.length;
        else if (/^Shared the result in the sacrificing ratio\.$/.test(e.mistake)) want = net * sacShare;
        else if ((m = /^Treated (.+) as a gain\.$/.exec(e.mistake))) want = (net + 2 * (lossLike(m[1] ?? '')?.change ?? NaN)) * o;
        else throw new Error(`unexpected mistake ${e.mistake}`);
        expect(e.value, `seed ${seed}: ${e.mistake}`).toBe(R(want));
        expect(e.key === true).toBe(/new ratio/.test(e.mistake));
      }
      b.hit(d.kind, nOld(d), net > 0 ? 'profit' : 'loss');
    });
  });

  it('entry-revaluation-item: one entry per item kind, with each named slip', () => {
    sweep(REV_KINDS, (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-revaluation-item', seed);
      const [item] = revItems(q.prompt.tables?.[0]);
      if (item === undefined) throw new Error('no item');
      const acc = revAccount(item);
      const gain = item.effect > 0;
      const want = gain ? [dr(acc, item.change), cr(REVAL, item.change)] : [dr(REVAL, item.change), cr(acc, item.change)];
      entryIs(q, want, seed);
      const revised = item.book === null || item.kind === 'provision' ? null : gain ? [dr(acc, item.after), cr(REVAL, item.after)] : [dr(REVAL, item.after), cr(acc, item.after)];
      entryErrors(q, [
        [gain ? /^Recorded the gain as a loss\.$/ : /^Recorded the loss as a gain\.$/, flip(want), true],
        [/^Credited Sundry Debtors A\/c\.$/, item.kind === 'provision' ? [dr(REVAL, item.change), cr('Sundry Debtors A/c', item.change)] : []],
        [/^Recorded the revised figure instead of the change\.$/, revised ?? []],
      ], seed);
      if (item.kind === 'provision') expect(q.errors.some((e) => /Credited Sundry Debtors/.test(e.mistake))).toBe(true);
      if (revised !== null) expect(q.errors.some((e) => /revised figure/.test(e.mistake))).toBe(true);
      b.hit(item.kind);
    });
  });

  it('entry-revaluation-transfer: closed to the old partners in their old ratio', () => {
    sweep(['oldRatio', 'equal', 'stated', 'n2', 'n3', 'profit', 'loss'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-revaluation-transfer', seed);
      const d = deal(q.prompt.text);
      const m = /the Revaluation Account shows a (profit|loss) of (₹ [\d,]+)\./.exec(q.prompt.text);
      const a = amt(m?.[2]);
      const profit = m?.[1] === 'profit';
      const close = (names: string[], xs: number[]) => (profit ? [dr(REVAL, a), ...credits(names, xs)] : [...debits(names, xs), cr(REVAL, a)]);
      const want = close(d.olds, d.oldSh.map((x) => a * x));
      entryIs(q, want, seed);
      entryErrors(q, [
        [new RegExp(`^Shared the (profit|loss) in the new ratio, including ${d.incoming}\\.$`), close([...d.olds, d.incoming], d.shares.map((x) => a * x)), true],
        [/^Shared it equally between the old partners\.$/, close(d.olds, d.olds.map(() => a / d.olds.length))],
        [profit ? /^Debited the capital accounts with the profit\.$/ : /^Credited the capital accounts with the loss\.$/, flip(want)],
      ], seed);
      b.hit(d.kind, nOld(d), profit ? 'profit' : 'loss');
    });
  });

  it('format-revaluation-account: row by row, profit and loss, two and three old partners', () => {
    sweep(['n2', 'n3', 'profit', 'loss', 'items4', 'items5', 'oldRatio', 'equal', 'stated', ...REV_KINDS], (seed, b) => {
      const q = build<FormatQuestion>('A17.format-revaluation-account', seed);
      const d = deal(q.prompt.text);
      const items = revItems(q.prompt.tables?.[0]);
      const net = sum(items.map((i) => i.effect));
      expect(q.columns).toEqual(['Dr ₹', 'Cr ₹']);
      rowsAre(q, revaluationRows(items, d.olds, d.oldSh), seed);
      const key = q.errors.find((e) => e.key === true);
      expect(key?.value).toBe(`${net > 0 ? 'To' : 'By'} ${cap(d.olds[0] ?? '')}`);
      expect(key?.mistake).toBe(`Shared the ${net > 0 ? 'profit' : 'loss'} with ${d.incoming} in the new ratio.`);
      const prov = items.find((i) => i.kind === 'provision');
      expect(q.errors.some((e) => e.value === 'To Provision for Doubtful Debts A/c')).toBe(prov !== undefined);
      const unrec = items.find((i) => i.book === null);
      const ue = q.errors.find((e) => /not yet in the books/.test(e.mistake));
      expect(ue === undefined).toBe(unrec === undefined);
      if (unrec && ue) {
        expect(ue.value).toBe(revLabel(unrec));
        expect(ue.mistake).toBe(`Left out the ${unrec.name} not yet in the books.`);
      }
      b.hit(nOld(d), net > 0 ? 'profit' : 'loss', `items${items.length}`, d.kind, ...items.map((i) => i.kind));
    });
  });

  it('mcq-revaluation-effect: only the change is recorded, on the right side', () => {
    sweep(['up', 'down', 'revalue', 'provision', 'liabilityDown'], (seed, b) => {
      const q = build<McqQuestion>('A17.mcq-revaluation-effect', seed);
      const [item] = revItems(q.prompt.tables?.[0]);
      if (item === undefined || item.book === null) throw new Error('no item in the books');
      const gain = item.effect > 0;
      const side = (g: boolean, n: number) => `${g ? 'Credit' : 'Debit'} the Revaluation Account with ${inr(n)}`;
      mcqIs(q, side(gain, item.change), [
        [gain ? /^Took the gain for a loss\.$/ : /^Took the loss for a gain\.$/, side(!gain, item.change), true],
        [/^Recorded the revised figure instead of the change\.$/, side(gain, item.after)],
        [/^Recorded the revised figure on the wrong side\.$/, side(!gain, item.after)],
        [/^Recorded the book value instead of the change\.$/, side(gain, item.book)],
      ], seed);
      b.hit(item.kind);
    });
  });

  it('tf-revaluation: every statement', () => {
    const W = [/in the new ratio\.$/, /was never recorded\. Recording it reduces the profit on revaluation by (₹ [\d,]+)\.$/, /provision for doubtful debts is created on the debtors\. The provision is credited to the Revaluation Account\.$/, /shows a loss, the loss is debited to the old partners’ capital accounts in their old ratio\.$/];
    const V = [false, true, false, true];
    sweep(allOf(4), (seed, b) => {
      const q = build<TfQuestion>('A17.tf-revaluation', seed);
      const st = statement(q);
      const w = which(st, W);
      const i = Number(w.slice(1));
      expect(q.answer, `seed ${seed}: ${st}`).toBe(V[i]);
      if (i === 1) {
        const m = W[1]?.exec(st);
        expect(amt(/outstanding salary of (₹ [\d,]+)/.exec(st)?.[1])).toBe(amt(m?.[1]));
      }
      expect(q.errors).toEqual([expect.objectContaining({ value: !V[i], key: true })]);
      b.hit(w);
    });
  });
});

// ---------------------------------------------------------------- c3: reserves and accumulated profits or losses

describe('A17 probe: reserves and accumulated profits or losses', () => {
  it('entry-reserve-transfer: reserve and any accumulated profit to the old partners in the old ratio', () => {
    sweep(['with-pl', 'reserve-only', 'oldRatio', 'equal', 'stated', 'n2', 'n3'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-reserve-transfer', seed);
      const d = deal(q.prompt.text);
      const r = amt(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const plText = /a credit balance of (₹ [\d,]+) in the Profit and Loss Account/.exec(q.prompt.text)?.[1];
      const p = plText === undefined ? 0 : amt(plText);
      const dl = [dr('General Reserve A/c', r), ...(p > 0 ? [dr('Profit and Loss A/c', p)] : [])];
      const t = r + p;
      entryIs(q, [...dl, ...credits(d.olds, d.oldSh.map((x) => t * x))], seed);
      entryErrors(q, [
        [new RegExp(`^Shared it in the new ratio, including ${d.incoming}\\.$`), [...dl, ...credits([...d.olds, d.incoming], d.shares.map((x) => t * x))], true],
        [/^Shared it equally between the old partners\.$/, [...dl, ...credits(d.olds, d.olds.map(() => t / d.olds.length))]],
        [/^Left out the accumulated profit\.$/, p > 0 ? [dr('General Reserve A/c', r), ...credits(d.olds, d.oldSh.map((x) => r * x))] : []],
      ], seed);
      b.hit(p > 0 ? 'with-pl' : 'reserve-only', d.kind, nOld(d));
    });
  });

  it('entry-accumulated-loss: debited to the old partners in the old ratio', () => {
    sweep(['oldRatio', 'equal', 'stated', 'n2', 'n3'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-accumulated-loss', seed);
      const d = deal(q.prompt.text);
      const l = amt(/a debit balance of (₹ [\d,]+) in the Profit and Loss Account, on the assets side/.exec(q.prompt.text)?.[1]);
      const want = [...debits(d.olds, d.oldSh.map((x) => l * x)), cr('Profit and Loss A/c', l)];
      entryIs(q, want, seed);
      entryErrors(q, [
        [/^Treated the debit balance as a profit\.$/, flip(want), true],
        [new RegExp(`^Shared the loss in the new ratio, including ${d.incoming}\\.$`), [...debits([...d.olds, d.incoming], d.shares.map((x) => l * x)), cr('Profit and Loss A/c', l)]],
        [/^Shared the loss equally between the old partners\.$/, [...debits(d.olds, d.olds.map(() => l / d.olds.length)), cr('Profit and Loss A/c', l)]],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('reserve-partner-share: reserve ± profit and loss balance, old ratio', () => {
    sweep(['credit', 'debit', 'oldRatio', 'equal', 'stated', 'n2', 'n3'], (seed, b) => {
      const q = build<NumericQuestion>('A17.reserve-partner-share', seed);
      const d = deal(q.prompt.text);
      const r = amt(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const m = /and a (debit|credit) balance of (₹ [\d,]+) in the Profit and Loss Account/.exec(q.prompt.text);
      const debit = m?.[1] === 'debit';
      const p = amt(m?.[2]);
      const net = r + (debit ? -p : p);
      expect(net).toBeGreaterThan(0);
      const who = /By how much does ([A-Z][a-z]+)’s capital account rise/.exec(q.prompt.text)?.[1] ?? '';
      const i = d.olds.indexOf(who);
      const o = d.oldSh[i] ?? NaN;
      expect(near(q.answer, net * o), `seed ${seed}: ${q.answer}`).toBe(true);
      numErrors(q, [
        [new RegExp(`^Shared the amount in the new ratio, including ${d.incoming}\\.$`), net * (d.shares[i] ?? NaN), true],
        [debit ? /^Left out the debit balance/ : /^Left out the credit balance/, r * o],
        [debit ? /^Added the debit balance as if it were a profit\.$/ : /^Deducted the credit balance as if it were a loss\.$/, (r + (debit ? p : -p)) * o],
        [/^Shared the amount equally between the old partners\.$/, net / d.olds.length],
      ], seed);
      b.hit(debit ? 'debit' : 'credit', d.kind, nOld(d));
    });
  });

  it('tf-reserves: every statement', () => {
    const W = [/is entitled to a share of this reserve in the new profit-sharing ratio\.$/, /debit balance in the Profit and Loss Account .* is written off to the old partners’ capital accounts in their old ratio\.$/, /the general reserve is credited to the old partners in their sacrificing ratio\.$/];
    const V = [false, true, false];
    sweep(allOf(3), (seed, b) => {
      const q = build<TfQuestion>('A17.tf-reserves', seed);
      const w = which(statement(q), W);
      const i = Number(w.slice(1));
      expect(q.answer, `seed ${seed}`).toBe(V[i]);
      expect(q.errors).toEqual([expect.objectContaining({ value: !V[i], key: true })]);
      b.hit(w);
    });
  });
});

// ---------------------------------------------------------------- c4: goodwill

const goodwillOf = (text: string) => amt(/goodwill of the firm is valued at (₹ [\d,]+)/.exec(text)?.[1]);
const PREMIUM = 'Premium for Goodwill A/c';
const BANK = 'Bank A/c';

describe('A17 probe: goodwill on admission', () => {
  it('premium-amount: goodwill × the new share, every deal kind', () => {
    sweep([...KINDS, 'n2', 'n3'], (seed, b) => {
      const q = build<NumericQuestion>('A17.premium-amount', seed);
      const d = deal(q.prompt.text);
      const g = goodwillOf(q.prompt.text);
      const ans = g * d.s;
      expect(near(q.answer, ans), `seed ${seed}: ${q.answer}`).toBe(true);
      expect(q.conventions).toContain('Goodwill is not to be raised in the books.');
      numErrors(q, [
        [/^Took the old partners’ combined share of goodwill\.$/, g - ans, true],
        [/^Charged the whole of the firm’s goodwill\.$/, g],
        [/^Divided the goodwill equally between all the partners\.$/, g / (d.olds.length + 1)],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('premium-credit: goodwill × the partner’s sacrifice', () => {
    sweep(['equal', 'stated', 'ownPart', 'wholePart', 'n2', 'n3'], (seed, b) => {
      const q = build<NumericQuestion>('A17.premium-credit', seed);
      const d = deal(q.prompt.text);
      expect(sacDiffers(d)).toBe(true);
      const g = goodwillOf(q.prompt.text);
      const premium = g * d.s;
      const who = /credited to ([A-Z][a-z]+)’s capital account\?/.exec(q.prompt.text)?.[1] ?? '';
      const i = d.olds.indexOf(who);
      expect(near(q.answer, g * (d.sac[i] ?? NaN)), `seed ${seed}: ${q.answer}`).toBe(true);
      const keep = d.shares.slice(0, -1);
      numErrors(q, [
        [/^Shared the premium in the old ratio\.$/, premium * (d.oldSh[i] ?? NaN), true],
        [/^Shared the premium in the old partners’ new ratio\.$/, (premium * (keep[i] ?? NaN)) / sum(keep)],
        [/^Shared the premium equally between the old partners\.$/, premium / d.olds.length],
        [/^Shared the firm’s whole goodwill in the old ratio\.$/, g * (d.oldSh[i] ?? NaN)],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('entry-capital-and-premium: bank, the new partner’s capital and the Premium for Goodwill A/c', () => {
    sweep(['oldRatio', 'equal', 'stated', 'n2', 'n3'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-capital-and-premium', seed);
      const d = deal(q.prompt.text);
      const g = goodwillOf(q.prompt.text);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+) as capital and the share of goodwill in cash`).exec(q.prompt.text)?.[1]);
      const p = g * d.s;
      const n = cap(d.incoming);
      entryIs(q, [dr(BANK, k + p), cr(n, k), cr(PREMIUM, p)], seed);
      expect(q.conventions).toContain('Premium for goodwill brought in cash is first credited to a Premium for Goodwill Account.');
      entryErrors(q, [
        [new RegExp(`^Credited the premium to ${d.incoming}'s Capital A/c\\.$`), [dr(BANK, k + p), cr(n, k + p)], true],
        [/^Recorded the capital only\.$/, [dr(BANK, k), cr(n, k)]],
        [/^Took the firm’s whole goodwill as the premium\.$/, [dr(BANK, k + g), cr(n, k), cr(PREMIUM, g)]],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('entry-premium-distribution: the premium closed to the sacrificing partners', () => {
    sweep(['equal', 'stated', 'ownPart', 'wholePart', 'n2', 'n3'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-premium-distribution', seed);
      const d = deal(q.prompt.text);
      expect(sacDiffers(d)).toBe(true);
      const g = goodwillOf(q.prompt.text);
      const p = g * d.s;
      const want = [dr(PREMIUM, p), ...credits(d.olds, d.sac.map((x) => g * x))];
      entryIs(q, want, seed);
      entryErrors(q, [
        [/^Shared the premium in the old ratio\.$/, [dr(PREMIUM, p), ...credits(d.olds, d.oldSh.map((x) => p * x))], true],
        [new RegExp(`^Shared the premium in the new ratio, including ${d.incoming}\\.$`), [dr(PREMIUM, p), ...credits([...d.olds, d.incoming], d.shares.map((x) => p * x))]],
        [/^Reversed the debit and the credit\.$/, flip(want)],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('entry-goodwill-not-brought: the new partner’s capital debited, sacrificing partners credited', () => {
    sweep(['equal', 'stated', 'ownPart', 'wholePart', 'n2', 'n3'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-goodwill-not-brought', seed);
      const d = deal(q.prompt.text);
      expect(sacDiffers(d)).toBe(true);
      const g = goodwillOf(q.prompt.text);
      const share = g * d.s;
      const n = cap(d.incoming);
      const want = [dr(n, share), ...credits(d.olds, d.sac.map((x) => g * x))];
      entryIs(q, want, seed);
      expect(q.accounts).not.toContain(undefined);
      entryErrors(q, [
        [/^Credited the old partners in their old ratio\.$/, [dr(n, share), ...credits(d.olds, d.oldSh.map((x) => share * x))], true],
        [new RegExp(`^Debited ${d.incoming} with the firm’s whole goodwill\\.$`), [dr(n, g), ...credits(d.olds, split(g, d.sac))]],
        [/^Reversed the debit and the credit\.$/, flip(want)],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('entry-goodwill-partly-brought: premium cleared, the rest charged to capital, full share credited', () => {
    sweep(['equal', 'stated', 'ownPart', 'wholePart'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-goodwill-partly-brought', seed);
      const d = deal(q.prompt.text);
      expect(sacDiffers(d)).toBe(true);
      const g = goodwillOf(q.prompt.text);
      const paid = amt(/can bring only (₹ [\d,]+) of the share of goodwill in cash/.exec(q.prompt.text)?.[1]);
      const share = g * d.s;
      expect(paid).toBeLessThan(share);
      const n = cap(d.incoming);
      entryIs(q, [dr(PREMIUM, paid), dr(n, share - paid), ...credits(d.olds, d.sac.map((x) => g * x))], seed);
      entryErrors(q, [
        [/^Credited the old partners with the cash brought in only\.$/, [dr(PREMIUM, paid), ...credits(d.olds, split(paid, d.sac))], true],
        [/^Credited the old partners in their old ratio\.$/, [dr(PREMIUM, paid), dr(n, share - paid), ...credits(d.olds, d.oldSh.map((x) => share * x))]],
        [/^Charged .*’s capital with the full share as well as taking the cash\.$/, [dr(PREMIUM, paid), dr(n, share), ...credits(d.olds, split(paid + share, d.sac))]],
      ], seed);
      b.hit(d.kind);
    });
  });

  it('entry-existing-goodwill: written off to the old partners in the old ratio', () => {
    sweep(['equal', 'stated', 'ownPart', 'wholePart', 'n2', 'n3'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-existing-goodwill', seed);
      const d = deal(q.prompt.text);
      const a = amt(/shows Goodwill of (₹ [\d,]+)\./.exec(q.prompt.text)?.[1]);
      const want = [...debits(d.olds, d.oldSh.map((x) => a * x)), cr('Goodwill A/c', a)];
      entryIs(q, want, seed);
      expect(q.conventions).toContain('Goodwill already in the books is written off on admission.');
      entryErrors(q, [
        [new RegExp(`^Wrote it off in the new ratio, including ${d.incoming}\\.$`), [...debits([...d.olds, d.incoming], d.shares.map((x) => a * x)), cr('Goodwill A/c', a)], true],
        [/^Wrote it off in the sacrificing ratio\.$/, [...debits(d.olds, split(a, d.sac)), cr('Goodwill A/c', a)]],
        [/^Credited the capital accounts\.$/, flip(want)],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('mcq-goodwill-treatment: every scenario, each wrong treatment matching its named slip', () => {
    const CORRECT: [RegExp, string, string][] = [
      [/credited to a Premium for Goodwill Account\. How is the premium then treated\?$/, 'cash', 'Credit the premium to the old partners’ capital accounts in their sacrificing ratio'],
      [/cannot bring the share of goodwill in cash\. How is goodwill adjusted\?$/, 'capital', 'Debit the new partner’s capital account with that share of goodwill and credit the old partners in their sacrificing ratio'],
      [/pays the share of goodwill privately to the old partners, outside the business\. What entry is passed in the firm’s books\?$/, 'private', 'Pass no entry in the firm’s books'],
      [/goodwill already appears in the balance sheet .* and the partners decide to write it off\. How is it written off\?$/, 'existing', 'Write it off to the old partners’ capital accounts in their old ratio'],
    ];
    sweep(['cash', 'capital', 'private', 'existing'], (seed, b) => {
      const q = build<McqQuestion>('A17.mcq-goodwill-treatment', seed);
      const c = CORRECT.find(([p]) => p.test(q.prompt.text));
      expect(c, q.prompt.text).toBeDefined();
      const text = (id: string) => q.options.find((o) => o.id === id)?.text ?? '';
      expect(text(q.answer)).toBe(c?.[2]);
      expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
      for (const e of q.errors) {
        const t = text(e.value);
        expect(t).not.toBe(c?.[2]);
        if (/in the old ratio|in their old ratio/.test(e.mistake)) expect(t).toMatch(/old ratio$/);
        else if (/new ratio|with the new partner/.test(e.mistake)) expect(t).toMatch(/new ratio$/);
        else if (/sacrificing ratio/.test(e.mistake)) expect(t).toMatch(/sacrificing ratio$/);
        else if (/no entry|Left the goodwill in the books/.test(e.mistake)) expect(t).toBe('Pass no entry in the firm’s books');
        else if (/^Recorded a payment made outside the firm\.$/.test(e.mistake)) expect(t).toMatch(/^Credit the premium .* sacrificing ratio$/);
        else if (/^Charged the new partner’s capital/.test(e.mistake)) expect(t).toMatch(/^Debit the new partner’s capital account/);
        else throw new Error(`unexpected mistake ${e.mistake}`);
      }
      expect(q.conventions).toContain('Goodwill is not to be raised in the books.');
      b.hit(c?.[1] ?? '');
    });
  });

  it('tf-goodwill: every statement', () => {
    const W = [/The premium is always credited to the old partners in their old ratio\.$/, /cannot bring a premium for goodwill .* capital account is debited with .* share of goodwill and the sacrificing partners are credited\.$/, /privately\. The payment is recorded through the Premium for Goodwill Account\.$/];
    const V = [false, true, false];
    sweep(allOf(3), (seed, b) => {
      const q = build<TfQuestion>('A17.tf-goodwill', seed);
      const w = which(statement(q), W);
      const i = Number(w.slice(1));
      expect(q.answer, `seed ${seed}`).toBe(V[i]);
      expect(q.errors).toEqual([expect.objectContaining({ value: !V[i], key: true })]);
      b.hit(w);
    });
  });
});

// ---------------------------------------------------------------- c5: hidden goodwill

const capsOf = (q: Question) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => amt(r[1]));
const PROPORTION = /brings capital but no premium for goodwill, and the capital is to be in proportion to [A-Z][a-z]+’s share of profit\./;

describe('A17 probe: hidden goodwill', () => {
  it('hidden-goodwill: capital ÷ share − (old adjusted capitals + new capital)', () => {
    sweep(['oldRatio', 'equal', 'stated', 'n2', 'n3'], (seed, b) => {
      const q = build<NumericQuestion>('A17.hidden-goodwill', seed);
      expect(q.prompt.text).toMatch(PROPORTION);
      const d = deal(q.prompt.text);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+)\\.`).exec(q.prompt.text)?.[1]);
      const caps = capsOf(q);
      expect(q.prompt.tables?.[0]?.rows.map((r) => r[0])).toEqual(d.olds);
      const implied = k / d.s;
      const hidden = implied - sum(caps) - k;
      expect(hidden).toBeGreaterThan(0);
      expect(near(q.answer, hidden), `seed ${seed}: ${q.answer}`).toBe(true);
      numErrors(q, [
        [new RegExp(`^Left ${d.incoming}’s own capital out of the actual capital\\.$`), implied - sum(caps), true],
        [new RegExp(`^Gave ${d.incoming}’s share of the goodwill\\.$`), hidden * d.s],
        [/^Took the implied total capital as the goodwill\.$/, implied],
        [/^Worked out the total capital from the old partners’ capitals\.$/, sum(caps) / (1 - d.s) - sum(caps) - k],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('hidden-goodwill-share: capitals adjusted for reserve and revaluation profit first', () => {
    sweep(['oldRatio', 'equal', 'stated'], (seed, b) => {
      const q = build<NumericQuestion>('A17.hidden-goodwill-share', seed);
      expect(q.prompt.text).toMatch(PROPORTION);
      const d = deal(q.prompt.text);
      const before = capsOf(q);
      const reserve = amt(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const reval = amt(/Revaluation on admission shows a profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+)\\.`).exec(q.prompt.text)?.[1]);
      const adjusted = sum(before) + reserve + reval;
      const implied = k / d.s;
      const hidden = implied - adjusted - k;
      expect(hidden).toBeGreaterThan(0);
      expect(near(q.answer, hidden * d.s), `seed ${seed}: ${q.answer}`).toBe(true);
      expect(q.conventions).toEqual(expect.arrayContaining(['Reserves and accumulated profits or losses shown in the books are not carried into the new firm’s balance sheet.', 'Goodwill is not to be raised in the books.']));
      numErrors(q, [
        [/^Used the capitals before the reserve and revaluation profit\.$/, (implied - sum(before) - k) * d.s, true],
        [/^Charged the firm’s whole hidden goodwill\.$/, hidden],
        [new RegExp(`^Left ${d.incoming}’s own capital out of the actual capital\\.$`), (implied - adjusted) * d.s],
        [/^Added the reserve but left out the revaluation profit\.$/, (implied - sum(before) - reserve - k) * d.s],
      ], seed);
      b.hit(d.kind);
    });
  });

  it('entry-hidden-goodwill: the new partner charged with the share of hidden goodwill, sacrificing ratio', () => {
    sweep(['equal', 'stated', 'ownPart', 'wholePart'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-hidden-goodwill', seed);
      expect(q.prompt.text).toMatch(PROPORTION);
      const d = deal(q.prompt.text);
      expect(sacDiffers(d)).toBe(true);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+)\\.`).exec(q.prompt.text)?.[1]);
      const caps = capsOf(q);
      const hidden = k / d.s - sum(caps) - k;
      const n = cap(d.incoming);
      const share = hidden * d.s;
      entryIs(q, [dr(n, share), ...credits(d.olds, d.sac.map((x) => hidden * x))], seed);
      const noK = k / d.s - sum(caps);
      entryErrors(q, [
        [new RegExp(`^Charged ${d.incoming} with the firm’s whole hidden goodwill\\.$`), [dr(n, hidden), ...credits(d.olds, split(hidden, d.sac))], true],
        [/^Credited the old partners in their old ratio\.$/, [dr(n, share), ...credits(d.olds, d.oldSh.map((x) => share * x))]],
        [new RegExp(`^Left ${d.incoming}’s own capital out of the actual capital\\.$`), [dr(n, noK * d.s), ...credits(d.olds, d.sac.map((x) => noK * x))]],
      ], seed);
      b.hit(d.kind);
    });
  });

  it('tf-hidden-goodwill: the proportion condition, and claimed figures right and wrong', () => {
    sweep(['when', 'numbers-true', 'numbers-false'], (seed, b) => {
      const q = build<TfQuestion>('A17.tf-hidden-goodwill', seed);
      const st = statement(q);
      if (/nothing is said about the capital being in proportion/.test(st)) {
        expect(q.answer).toBe(false);
        b.hit('when');
      } else {
        expect(st).toMatch(PROPORTION);
        const d = deal(st);
        const m = /brings (₹ [\d,]+), and the old partners’ capitals after all adjustments total (₹ [\d,]+)\. The hidden goodwill of the firm is (₹ [\d,]+)\.$/.exec(st);
        const k = amt(m?.[1]);
        const truth = k / d.s - amt(m?.[2]) - k;
        const want = near(truth, amt(m?.[3]));
        expect(q.answer, `seed ${seed}`).toBe(want);
        if (!want) expect(amt(m?.[3])).toBe(k / d.s - amt(m?.[2]));
        b.hit(want ? 'numbers-true' : 'numbers-false');
      }
      expect(q.errors).toEqual([expect.objectContaining({ value: !q.answer, key: true })]);
    });
  });
});

// ---------------------------------------------------------------- c6: adjusting capitals

describe('A17 probe: adjusting capitals', () => {
  it('new-partner-capital: old adjusted capital ÷ old combined share × new share', () => {
    sweep(['oldRatio', 'equal', 'stated', 'n2', 'n3'], (seed, b) => {
      const q = build<NumericQuestion>('A17.new-partner-capital', seed);
      const d = deal(q.prompt.text);
      const t = sum(capsOf(q));
      const r = d.s / (1 - d.s);
      expect(near(q.answer, R(t * r)), `seed ${seed}: ${q.answer}`).toBe(true);
      expect(near(q.answer, t * r)).toBe(true);
      numErrors(q, [
        [/^Took \d+\/\d+ of the old partners’ capital\.$/, t * d.s, true],
        [/^Gave the new partner the average old capital\.$/, t / d.olds.length],
        [/^Turned the fraction upside down\.$/, (t * (1 - d.s)) / d.s],
      ], seed);
      b.hit(d.kind, nOld(d));
    });
  });

  it('new-partner-capital-adjusted: reserve, revaluation profit and premium added before grossing up', () => {
    sweep(['oldRatio', 'equal', 'stated'], (seed, b) => {
      const q = build<NumericQuestion>('A17.new-partner-capital-adjusted', seed);
      const d = deal(q.prompt.text);
      const caps = sum(capsOf(q));
      const reserve = amt(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const reval = amt(/Revaluation on admission shows a profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const g = goodwillOf(q.prompt.text);
      expect(q.prompt.text).toContain('brings the share of goodwill in cash, which is credited to the old partners.');
      expect(q.conventions).toContain('Cash brought in by the new partner stays in the business.');
      const premium = g * d.s;
      const adjusted = caps + reserve + reval + premium;
      const r = d.s / (1 - d.s);
      expect(near(q.answer, adjusted * r), `seed ${seed}`).toBe(true);
      numErrors(q, [
        [/^Used the capitals before any adjustment\.$/, caps * r, true],
        [/^Left out the premium credited to the old partners\.$/, (adjusted - premium) * r],
        [/^Took \d+\/\d+ of the old partners’ adjusted capital\.$/, adjusted * d.s],
        [/^Left out the revaluation profit\.$/, (adjusted - reval) * r],
      ], seed);
      b.hit(d.kind);
    });
  });

  it('old-capital-adjustment: total from the new partner’s capital, surplus and shortfall, signed', () => {
    // An old-ratio deal is never drawn here: its key mistake (old partners' part split in the old ratio) would equal the answer.
    sweep(['equal', 'stated', 'ownPart', 'n2', 'n3', 'in', 'out'], (seed, b) => {
      const q = build<NumericQuestion>('A17.old-capital-adjustment', seed);
      const d = deal(q.prompt.text);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+) as capital\\.`).exec(q.prompt.text)?.[1]);
      const who = /How much cash does ([A-Z][a-z]+) bring in or withdraw\?/.exec(q.prompt.text)?.[1] ?? '';
      const i = d.olds.indexOf(who);
      const adj = capsOf(q)[i] ?? NaN;
      const total = k / d.s;
      const required = total * (d.shares[i] ?? NaN);
      const ans = required - adj;
      expect(near(q.answer, ans), `seed ${seed}`).toBe(true);
      expect(q.display).toBe(ans > 0 ? `${inr(ans)} brought in` : `${inr(-ans)} withdrawn`);
      expect(q.conventions).toContain('Enter an amount the partner brings in as a positive amount and an amount the partner withdraws as a negative amount.');
      numErrors(q, [
        [/^Split the old partners’ part of the capital in their old ratio\.$/, (total - k) * (d.oldSh[i] ?? NaN) - adj, true],
        [/^Reversed the sign\.$/, -ans],
        [/^Gave the required capital instead of the cash to settle\.$/, required],
        [/^Applied the new share to the old partners’ part of the capital only\.$/, (total - k) * (d.shares[i] ?? NaN) - adj],
      ], seed);
      b.hit(d.kind, nOld(d), ans > 0 ? 'in' : 'out');
    });
  });

  it('entry-capital-adjustment: shortfall brought in, surplus withdrawn', () => {
    sweep(['oldRatio', 'equal', 'stated', 'in', 'out'], (seed, b) => {
      const q = build<EntryQuestion>('A17.entry-capital-adjustment', seed);
      const d = deal(q.prompt.text);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+) as capital\\.`).exec(q.prompt.text)?.[1]);
      const who = /Pass the journal entry for ([A-Z][a-z]+)’s adjustment\./.exec(q.prompt.text)?.[1] ?? '';
      const i = d.olds.indexOf(who);
      const req = (k / d.s) * (d.shares[i] ?? NaN);
      const gap = req - (capsOf(q)[i] ?? NaN);
      const c = cap(who);
      const pair = (x: number) => (gap > 0 ? [dr(BANK, x), cr(c, x)] : [dr(c, x), cr(BANK, x)]);
      const want = pair(Math.abs(gap));
      entryIs(q, want, seed);
      entryErrors(q, [
        [gap > 0 ? /^Treated the shortfall as a surplus\.$/ : /^Treated the surplus as a shortfall\.$/, flip(want), true],
        [/^Used the required capital as the amount\.$/, pair(req)],
      ], seed);
      b.hit(d.kind, gap > 0 ? 'in' : 'out');
    });
  });

  it('tf-capital-adjustment: every statement', () => {
    sweep(['surplus', 'total', 'times'], (seed, b) => {
      const q = build<TfQuestion>('A17.tf-capital-adjustment', seed);
      const st = statement(q);
      const m = /brings (₹ [\d,]+) for a (\d+)\/(\d+) share, and the old partners’ capitals are to be fixed on the basis of this capital\. The total capital of the new firm is (₹ [\d,]+)\.$/.exec(st);
      if (/more than the required capital must bring in the difference in cash\.$/.test(st)) {
        expect(q.answer).toBe(false);
        b.hit('surplus');
      } else if (m) {
        expect(q.answer).toBe(near((amt(m[1]) * Number(m[3])) / Number(m[2]), amt(m[4])));
        b.hit('total');
      } else {
        expect(st).toMatch(/it equals the old partners’ total capital multiplied by [A-Z][a-z]+’s share\.$/);
        expect(q.answer).toBe(false);
        b.hit('times');
      }
      expect(q.errors).toEqual([expect.objectContaining({ value: !q.answer, key: true })]);
    });
  });
});

// ---------------------------------------------------------------- c7: capital accounts, balance sheet, sets

interface CapFacts {
  olds: string[];
  incoming: string;
  opening: number[];
  reserve: number[];
  reval: number[];
  goodwill: number[];
  cash: boolean;
  k: number;
}

function closing(f: CapFacts): number[] {
  return [...f.olds.map((_, i) => (f.opening[i] ?? 0) + (f.reserve[i] ?? 0) + (f.reval[i] ?? 0) + (f.goodwill[i] ?? 0)), f.k - (f.cash ? 0 : sum(f.goodwill))];
}

/** Columnar capital accounts as laid out in the answer: debits, balances carried down, then credits and the total. */
function capRows(f: CapFacts): FormatRow[] {
  const oc = (xs: number[]) => [...xs, null];
  const nc = (x: number) => [...f.olds.map(() => null), x];
  const loss = f.reval.some((v) => v < 0);
  const rows: FormatRow[] = [];
  if (loss) rows.push({ label: `To ${REVAL}`, cells: oc(f.reval.map((v) => -v)) });
  if (!f.cash) f.olds.forEach((o, i) => rows.push({ label: `To ${cap(o)}`, cells: nc(f.goodwill[i] ?? NaN) }));
  rows.push({ label: 'To Balance c/d', cells: closing(f) });
  rows.push({ label: 'By Balance b/d', cells: oc(f.opening), given: true });
  if (sum(f.reserve) > 0) rows.push({ label: 'By General Reserve A/c', cells: oc(f.reserve) });
  if (!loss) rows.push({ label: `By ${REVAL}`, cells: oc(f.reval) });
  rows.push({ label: f.cash ? 'By Premium for Goodwill A/c' : `By ${cap(f.incoming)}`, cells: oc(f.goodwill) });
  rows.push({ label: 'By Bank A/c', cells: nc(f.k) });
  const credit = (j: number) => sum(rows.filter((r) => r.label.startsWith('By ')).map((r) => r.cells[j] ?? 0));
  const debit = (j: number) => sum(rows.filter((r) => r.label.startsWith('To ')).map((r) => r.cells[j] ?? 0));
  const cols = f.olds.length + 1;
  for (let j = 0; j < cols; j++) expect(near(credit(j), debit(j))).toBe(true);
  rows.push({ label: 'Total', cells: Array.from({ length: cols }, (_, j) => credit(j)), subtotal: true });
  return rows;
}

/** The key mistake of the capital accounts: goodwill row when the sacrificing ratio differs, else the reserve row, else the revaluation row. */
function capKey(f: CapFacts, d: Deal): string {
  if (sacDiffers(d)) return f.cash ? 'By Premium for Goodwill A/c' : `By ${cap(f.incoming)}`;
  if (sum(f.reserve) > 0) return 'By General Reserve A/c';
  return sum(f.reval) >= 0 ? `By ${REVAL}` : `To ${REVAL}`;
}

/** Balance sheet before admission read back: rows in printed order. */
function bsBefore(t: Table | undefined): { liabilities: [string, number][]; assets: [string, number][] } {
  expect(t?.head).toEqual(['Liabilities', '₹', 'Assets', '₹']);
  const liabilities: [string, number][] = [];
  const assets: [string, number][] = [];
  for (const [ln = '—', la = '—', an = '—', aa = '—'] of t?.rows ?? []) {
    if (ln === 'Total') {
      expect(an).toBe('Total');
      expect(amt(la)).toBe(amt(aa));
      continue;
    }
    if (ln !== '—') liabilities.push([ln, amt(la)]);
    if (an !== '—') assets.push([an, amt(aa)]);
  }
  expect(sum(liabilities.map((x) => x[1]))).toBe(sum(assets.map((x) => x[1])));
  return { liabilities, assets };
}

interface Full {
  d: Deal;
  items: Item[];
  facts: CapFacts;
  reval: FormatRow[];
  caps: FormatRow[];
  bs: FormatRow[];
}

/** The whole admission worked from the prompt: revaluation, capital accounts and the new balance sheet. */
function fullFrom(q: Question): Full {
  const text = q.prompt.text;
  const d = deal(text);
  expect(d.olds).toHaveLength(2);
  const before = bsBefore(q.prompt.tables?.[0]);
  const items = revItems(q.prompt.tables?.[1]);
  const net = sum(items.map((i) => i.effect));
  const reserve = before.liabilities.find(([n]) => n === 'General Reserve')?.[1] ?? 0;
  const opening = d.olds.map((n) => before.liabilities.find(([x]) => x === `${n}'s Capital`)?.[1] ?? NaN);
  const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+) as capital\\.`).exec(text)?.[1]);
  const g = goodwillOf(text);
  const cash = new RegExp(`${d.incoming} also brings the share of goodwill in cash\\.`).test(text);
  if (!cash) expect(text).toContain(`${d.incoming} cannot bring any premium for goodwill.`);
  const facts: CapFacts = {
    olds: d.olds,
    incoming: d.incoming,
    opening,
    reserve: d.oldSh.map((x) => reserve * x),
    reval: d.oldSh.map((x) => net * x),
    goodwill: d.sac.map((x) => g * x),
    cash,
    k,
  };
  const close = closing(facts);
  // New balance sheet: unchanged items given, revalued items at their new figures, no reserve, new capitals.
  const byName = (n: string) => items.find((i) => i.name === n && i.book !== null);
  const rows: FormatRow[] = [];
  for (const [n, x] of before.liabilities) {
    if (n === 'General Reserve' || n.endsWith("'s Capital")) continue;
    const it = byName(n);
    rows.push(it ? { label: n, cells: [it.after, null] } : { label: n, cells: [x, null], given: true });
  }
  for (const i of items) if (i.kind === 'newLiability') rows.push({ label: i.name, cells: [i.after, null] });
  [...d.olds, d.incoming].forEach((n, j) => rows.push({ label: `${n}'s Capital`, cells: [close[j] ?? NaN, null] }));
  for (const [n, x] of before.assets) {
    if (n === 'Cash at Bank') continue;
    const it = byName(n);
    if (it?.kind === 'provision') rows.push({ label: 'Sundry Debtors less provision for doubtful debts', cells: [null, it.after] });
    else rows.push(it ? { label: n, cells: [null, it.after] } : { label: n, cells: [null, x], given: true });
  }
  for (const i of items) if (i.kind === 'newAsset') rows.push({ label: i.name, cells: [null, i.after] });
  const bank = (before.assets.find(([n]) => n === 'Cash at Bank')?.[1] ?? NaN) + k + (cash ? g * d.s : 0);
  rows.push({ label: 'Cash at Bank', cells: [null, bank] });
  const tl = sum(rows.map((r) => r.cells[0] ?? 0));
  const ta = sum(rows.map((r) => r.cells[1] ?? 0));
  expect(near(tl, ta), `balance sheet totals ${tl} ${ta}`).toBe(true);
  rows.push({ label: 'Total', cells: [tl, ta], subtotal: true });
  return { d, items, facts, reval: revaluationRows(items, d.olds, d.oldSh), caps: capRows(facts), bs: rows };
}

const CAP_CONV = 'Show the capital accounts in columnar form: a To row is a debit and a By row is a credit in each partner’s column; the Total row shows each column’s equal totals.';

describe('A17 probe: capital accounts, balance sheet and the exam-length sets', () => {
  it('format-capital-accounts: every column, cash and capital, profit and loss, with and without a reserve', () => {
    sweep(['cash', 'capital', 'profit', 'loss', 'reserve', 'no-reserve', 'key-goodwill', 'key-reserve', 'key-reval', 'oldRatio', 'equal', 'stated', 'ownPart'], (seed, b) => {
      const q = build<FormatQuestion>('A17.format-capital-accounts', seed);
      const text = q.prompt.text;
      const d = deal(text);
      expect(d.olds).toHaveLength(2);
      const opening = capsOf(q);
      const reserve = amt(/General Reserve of (₹ [\d,]+)/.exec(text)?.[1]);
      const rm = /Revaluation on admission shows a (profit|loss) of (₹ [\d,]+)\./.exec(text);
      const net = (rm?.[1] === 'profit' ? 1 : -1) * amt(rm?.[2]);
      const k = amt(new RegExp(`${d.incoming} brings (₹ [\\d,]+) as capital\\.`).exec(text)?.[1]);
      const g = goodwillOf(text);
      const cash = new RegExp(`${d.incoming} also brings the share of goodwill in cash\\.`).test(text);
      if (!cash) expect(text).toContain(`${d.incoming} cannot bring any premium for goodwill.`);
      const r = Number.isNaN(reserve) ? 0 : reserve;
      const f: CapFacts = { olds: d.olds, incoming: d.incoming, opening, reserve: d.oldSh.map((x) => r * x), reval: d.oldSh.map((x) => net * x), goodwill: d.sac.map((x) => g * x), cash, k };
      expect(q.columns).toEqual([...d.olds, d.incoming].map((n) => `${n} ₹`));
      expect(q.conventions[0]).toBe(CAP_CONV);
      expect(q.conventions.includes('Premium for goodwill brought in cash is first credited to a Premium for Goodwill Account.')).toBe(cash);
      expect(q.conventions.includes('Cash brought in by the new partner stays in the business.')).toBe(cash);
      rowsAre(q, capRows(f), seed);
      const key = capKey(f, d);
      expect(q.errors.find((e) => e.key === true)?.value, `seed ${seed}`).toBe(key);
      b.hit(cash ? 'cash' : 'capital', net > 0 ? 'profit' : 'loss', r > 0 ? 'reserve' : 'no-reserve', key.includes('Goodwill') || key.endsWith(`${d.incoming}'s Capital A/c`) ? 'key-goodwill' : key.includes('Reserve') ? 'key-reserve' : 'key-reval', d.kind);
    });
  });

  it('format-balance-sheet: revalued figures, no reserve, new capitals, bank with every rupee brought in', () => {
    sweep(['cash', 'capital', 'profit', 'loss', 'oldRatio', 'equal', 'stated', ...REV_KINDS], (seed, b) => {
      const q = build<FormatQuestion>('A17.format-balance-sheet', seed);
      const f = fullFrom(q);
      expect(q.columns).toEqual(['Liabilities ₹', 'Assets ₹']);
      expect(q.conventions.includes('Cash brought in by the new partner stays in the business.')).toBe(f.facts.cash);
      rowsAre(q, f.bs, seed);
      expect(q.errors.find((e) => e.key === true)?.value).toBe('Cash at Bank');
      expect(q.answer.some((r) => /General Reserve|Goodwill|Revaluation/.test(r.label))).toBe(false);
      const net = sum(f.items.map((i) => i.effect));
      b.hit(f.facts.cash ? 'cash' : 'capital', net > 0 ? 'profit' : 'loss', f.d.kind, ...f.items.map((i) => i.kind));
    });
  });

  it('set-full-admission: Revaluation Account, capital accounts and balance sheet agree with the prompt', () => {
    sweep(['cash', 'capital', 'profit', 'loss', 'oldRatio', 'equal', 'stated', 'ownPart', ...REV_KINDS], (seed, b) => {
      const q = build<SetQuestion>('A17.set-full-admission', seed);
      const f = fullFrom(q);
      expect(q.marks).toBe(10);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([['format', 3], ['format', 4], ['format', 3]]);
      const [a, c, s] = q.items as FormatQuestion[];
      if (!a || !c || !s) throw new Error('missing item');
      q.items.forEach((it, j) => expect(it.id).toBe(`gen:A17.set-full-admission:1:${seed}#${j + 1}`));
      rowsAre(a, f.reval, seed);
      const net = sum(f.items.map((i) => i.effect));
      expect(a.errors.find((e) => e.key === true)?.value).toBe(`${net > 0 ? 'To' : 'By'} ${cap(f.d.olds[0] ?? '')}`);
      rowsAre(c, f.caps, seed);
      expect(c.errors.find((e) => e.key === true)?.value).toBe(capKey(f.facts, f.d));
      rowsAre(s, f.bs, seed);
      b.hit(f.facts.cash ? 'cash' : 'capital', net > 0 ? 'profit' : 'loss', f.d.kind, ...f.items.map((i) => i.kind));
    });
  });

  it('set-journalise-admission: four entries, old ratio for revaluation and reserve, sacrificing ratio for the premium', () => {
    sweep(['equal', 'stated', 'ownPart', 'profit', 'loss'], (seed, b) => {
      const q = build<SetQuestion>('A17.set-journalise-admission', seed);
      const d = deal(q.prompt.text);
      expect(d.olds).toHaveLength(2);
      expect(sacDiffers(d)).toBe(true);
      const g = goodwillOf(q.prompt.text);
      expect(q.marks).toBe(8);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([['entry', 2], ['entry', 2], ['entry', 2], ['entry', 2]]);
      const [ea, eb, ec, ed] = q.items as EntryQuestion[];
      if (!ea || !eb || !ec || !ed) throw new Error('missing item');
      const rm = /^\(a\) Close the Revaluation Account, which shows a (profit|loss) of (₹ [\d,]+)\.$/.exec(ea.prompt.text);
      const v = amt(rm?.[2]);
      const profit = rm?.[1] === 'profit';
      const closeR = (names: string[], xs: number[]) => (profit ? [dr(REVAL, v), ...credits(names, xs)] : [...debits(names, xs), cr(REVAL, v)]);
      entryIs(ea, closeR(d.olds, d.oldSh.map((x) => v * x)), seed);
      entryErrors(ea, [[/^Shared it in the new ratio, including/, closeR([...d.olds, d.incoming], d.shares.map((x) => v * x)), true]], seed);
      const r = amt(/^\(b\) Transfer the General Reserve of (₹ [\d,]+)\.$/.exec(eb.prompt.text)?.[1]);
      entryIs(eb, [dr('General Reserve A/c', r), ...credits(d.olds, d.oldSh.map((x) => r * x))], seed);
      entryErrors(eb, [[/^Shared it in the new ratio, including/, [dr('General Reserve A/c', r), ...credits([...d.olds, d.incoming], d.shares.map((x) => r * x))], true]], seed);
      const k = amt(new RegExp(`^\\(c\\) Record the cash ${d.incoming} brings: (₹ [\\d,]+) as capital and the share of goodwill as premium\\.$`).exec(ec.prompt.text)?.[1]);
      const p = g * d.s;
      entryIs(ec, [dr(BANK, k + p), cr(cap(d.incoming), k), cr(PREMIUM, p)], seed);
      entryErrors(ec, [[/^Credited the premium to/, [dr(BANK, k + p), cr(cap(d.incoming), k + p)], true]], seed);
      expect(ed.prompt.text).toBe('(d) Transfer the premium for goodwill to the partners entitled to it.');
      entryIs(ed, [dr(PREMIUM, p), ...credits(d.olds, d.sac.map((x) => g * x))], seed);
      entryErrors(ed, [[/^Shared the premium in the old ratio\.$/, [dr(PREMIUM, p), ...credits(d.olds, d.oldSh.map((x) => p * x))], true]], seed);
      q.items.forEach((it, j) => expect(it.id).toBe(`gen:A17.set-journalise-admission:1:${seed}#${j + 1}`));
      b.hit(d.kind, profit ? 'profit' : 'loss');
    });
  });

  const LONGS: [string, number, RegExp[]][] = [
    ['A17.long-adjustments-on-admission', 5, [/are about to admit [A-Z][a-z]+\. Explain the adjustments/, /List and explain the matters/, /^What adjustments are needed in the books of/]],
    ['A17.long-why-revalue', 4, [/is joining .*\. Explain why the assets and liabilities of the firm are revalued/, /Give four reasons\.$/, /^Explain to [A-Z][a-z]+, who is being admitted/]],
  ];
  for (const [id, marks, wordings] of LONGS) {
    it(`${id}: one mark a step, the ratios named, every wording`, () => {
      sweep(allOf(wordings.length), (seed, b) => {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(marks);
        expect(q.steps.map((s) => s.marks)).toEqual(Array.from({ length: marks }, () => 1));
        for (const s of q.steps) expect(s.text.length).toBeGreaterThan(40);
        const all = q.steps.map((s) => s.text).join(' ');
        expect(all).toMatch(/old ratio/);
        if (marks === 5) expect(all).toMatch(/sacrificing ratio; goodwill is not raised in the books/);
        b.hit(which(q.prompt.text, wordings));
      });
    });
  }
});

describe('A17 probe: coverage', () => {
  it('probes every one of the 42 A17 templates', () => {
    expect(templates).toHaveLength(42);
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
