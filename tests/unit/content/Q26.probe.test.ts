/**
 * Examiner probe for Q26. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. Every wrong option is matched to its named mistake and recomputed from the same printed
 * figures, so a wrong option that is not the exact result of its slip fails. Each test also records
 * which branch every seed took (which method or fact is asked, which way a series is carried, whether
 * the years fall before or after the base) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q26';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

/** First number in a string: '₹ 1,20,000', '125.50', '5.80%'. */
function num(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rows = (q: McqQuestion, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
const head = (q: McqQuestion, t = 0): string[] => q.prompt.tables?.[t]?.head ?? [];
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const keyError = (q: McqQuestion) => q.errors.find((e) => e.key === true);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const dot = (a: number[], b: number[]) => sum(a.map((x, i) => x * (b[i] as number)));
/** The text with every rupee amount and every four-digit year taken out, so only indices are left. */
const indicesIn = (s: string): number[] => [...s.replace(/₹ [\d,]+(\.\d+)?/g, '').replace(/\b\d{4}\b/g, '').matchAll(/\b(\d{2,3}(?:\.\d+)?)\b/g)].map((m) => Number(m[1]));

/** A table column by its heading (the nth heading that matches). */
function column(q: McqQuestion, re: RegExp, nth = 0): number[] {
  const i = head(q).map((h, k) => (re.test(h) ? k : -1)).filter((k) => k >= 0)[nth];
  if (i === undefined) return [];
  return rows(q).map((r) => num(r[i]));
}

/** The basket of a question: base and current prices and quantities, read by heading. */
function basket(q: McqQuestion) {
  return { p0: column(q, /^Price/, 0), q0: column(q, /^Quantity/, 0), p1: column(q, /^Price/, 1), q1: column(q, /^Quantity/, 1) };
}

/** Shown figure of an option is `expected` at the decimals it is printed with. */
function expectFigure(text: string, expected: number, where: string): void {
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  expect(m, `${where}: no figure in ${text}`).not.toBeNull();
  const dp = (m?.[1] ?? '').length;
  const shown = num(text);
  expect(Math.abs(shown - expected), `${where}: shows ${text}, expected ${expected}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-7 * Math.max(1, Math.abs(expected)));
}

/** The printed answer is `expected` at `dp` decimals; any rounding is stated. */
function expectShows(q: McqQuestion, expected: number, where: string, dp: 0 | 2): void {
  const text = answerText(q);
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  expect((m?.[1] ?? '').length, `${where}: decimals of ${text}`).toBe(dp);
  expectFigure(text, expected, where);
  if (Math.abs(num(text) - expected) > 1e-6 * Math.max(1, expected)) {
    expect(q.conventions.join(' '), `${where}: rounded without a stated rounding`).toMatch(/nearest rupee|nearest whole|decimal place/);
  }
}

/**
 * Every wrong option is the exact result of its named mistake: each mistake must match one of
 * `slips` (a pattern and the value recomputed here), and the option must show that value. The key
 * mistake must match `key`.
 */
function expectSlips(q: McqQuestion, where: string, key: RegExp, slips: [RegExp, number][]): void {
  expect(keyError(q)?.mistake, `${where}: key slip`).toMatch(key);
  for (const e of q.errors) {
    const hit = slips.find(([re]) => re.test(e.mistake));
    expect(hit, `${where}: no recomputation for “${e.mistake}”`).toBeDefined();
    expectFigure(optionText(q, e.value), hit?.[1] ?? NaN, `${where}: “${e.mistake}”`);
  }
}

/** Word options: each wrong option's text must be the one its mistake names. */
function expectWordSlips(q: McqQuestion, where: string, named: (mistake: string) => string | undefined): void {
  for (const e of q.errors) {
    const want = named(e.mistake);
    expect(want, `${where}: cannot place “${e.mistake}”`).toBeDefined();
    expect(optionText(q, e.value), `${where}: “${e.mistake}”`).toBe(want);
  }
}

/** Every option list: four distinct options, one key slip on a wrong option, a named slip on every wrong option, clean text. */
function expectWellFormed(q: McqQuestion, where: string): void {
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(keys[0]?.value, where).not.toBe(q.answer);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/study material|\bthe book\b|\bpage \d|\bchapter\b|\bICAI\b|S&P/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him|hers|himself|herself)\b/i);
  }
}

/** Run `check` over the probe seeds; `check` returns the branch the seed took. */
function probe(id: string, branches: string[], check: (q: McqQuestion, where: string) => string): void {
  const seen = new Map<string, number>();
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const where = `${id} seed ${seed}`;
    expectWellFormed(q, where);
    const branch = check(q, where);
    seen.set(branch, (seen.get(branch) ?? 0) + 1);
  }
  for (const b of branches) expect(seen.get(b) ?? 0, `${id}: branch "${b}" never appeared (${[...seen.keys()].join(', ')})`).toBeGreaterThan(0);
  for (const b of seen.keys()) expect(branches, `${id}: unexpected branch "${b}"`).toContain(b);
}

const BASE_100 = 'Index numbers are to base 100: the base period has an index of 100.';
const sqrt = Math.sqrt;

// ---------------------------------------------------------------- c1: relatives, aggregates, value

describe('Q26 probe: relatives and aggregates', () => {
  it('price-relative: p₁ ÷ p₀ × 100', () => {
    probe('Q26.price-relative', ['rise', 'fall'], (q, where) => {
      const [, a, b] = rows(q)[0] ?? [];
      const p0 = num(a);
      const p1 = num(b);
      expect(q.conventions, where).toContain(BASE_100);
      expectShows(q, (100 * p1) / p0, where, 2);
      expectSlips(q, where, /base-year price on top/, [
        [/base-year price on top/, (100 * p0) / p1],
        [/rupee change/, 100 + p1 - p0],
        [/percentage change instead/, (100 * (p1 - p0)) / p0],
        [/against the current-year price/, 100 + (100 * (p1 - p0)) / p1],
      ]);
      return p1 > p0 ? 'rise' : 'fall';
    });
  });

  it('quantity-relative: q₁ ÷ q₀ × 100, prices ignored', () => {
    probe('Q26.quantity-relative', ['up', 'down'], (q, where) => {
      const { p0, q0, p1, q1 } = basket(q);
      const [a = NaN, b = NaN, c = NaN, d = NaN] = [p0[0], q0[0], p1[0], q1[0]];
      expectShows(q, (100 * d) / b, where, 2);
      expectSlips(q, where, /base-year quantity on top/, [
        [/base-year quantity on top/, (100 * b) / d],
        [/price relative instead/, (100 * c) / a],
        [/value relative/, (100 * c * d) / (a * b)],
        [/against the current-year quantity/, 100 + (100 * (d - b)) / d],
      ]);
      return d > b ? 'up' : 'down';
    });
  });

  it('simple-aggregate: Σp₁ ÷ Σp₀ × 100', () => {
    probe('Q26.simple-aggregate', ['aggregate'], (q, where) => {
      const { p0, p1 } = basket(q);
      expect(p0).toHaveLength(4);
      expect(q.conventions.join(' '), where).toMatch(/simple aggregative method: no weights/);
      const s0 = sum(p0);
      const s1 = sum(p1);
      expectShows(q, (100 * s1) / s0, where, 2);
      expectSlips(q, where, /base-year total on top/, [
        [/base-year total on top/, (100 * s0) / s1],
        [/Averaged the price relatives/, sum(p1.map((p, i) => (100 * p) / (p0[i] as number))) / 4],
        [/percentage rise instead/, (100 * s1) / s0 - 100],
        [/rupee rise/, 100 + s1 - s0],
      ]);
      return 'aggregate';
    });
  });

  /** Σ products of a basket, worked by hand row by row. */
  function totals(q: McqQuestion) {
    const { p0, q0, p1, q1 } = basket(q);
    return { p0, q0, p1, q1, p0q0: dot(p0, q0), p1q0: dot(p1, q0), p0q1: dot(p0, q1), p1q1: dot(p1, q1), simple: (100 * sum(p1)) / sum(p0) };
  }

  it('value-index: Σp₁q₁ ÷ Σp₀q₀ × 100', () => {
    probe('Q26.value-index', ['3 items', '4 items'], (q, where) => {
      const t = totals(q);
      expect(q.conventions.join(' '), where).toMatch(/Prices are per unit/);
      expectShows(q, (100 * t.p1q1) / t.p0q0, where, 2);
      expectSlips(q, where, /Kept the base-year quantities/, [
        [/Kept the base-year quantities/, (100 * t.p1q0) / t.p0q0],
        [/current-year quantities in both years/, (100 * t.p1q1) / t.p0q1],
        [/base-year value on top/, (100 * t.p0q0) / t.p1q1],
        [/Added the prices/, t.simple],
      ]);
      return `${t.p0.length} items`;
    });
  });

  it('laspeyres-price: Σp₁q₀ ÷ Σp₀q₀ × 100', () => {
    probe('Q26.laspeyres-price', ['3 items', '4 items'], (q, where) => {
      const t = totals(q);
      expectShows(q, (100 * t.p1q0) / t.p0q0, where, 2);
      expectSlips(q, where, /current-year quantities as weights/, [
        [/current-year quantities as weights/, (100 * t.p1q1) / t.p0q1],
        [/Σp₀q₀ on top/, (100 * t.p0q0) / t.p1q0],
        [/Ignored the quantities/, t.simple],
        [/each year’s own quantities/, (100 * t.p1q1) / t.p0q0],
      ]);
      return `${t.p0.length} items`;
    });
  });

  it('paasche-price: Σp₁q₁ ÷ Σp₀q₁ × 100', () => {
    probe('Q26.paasche-price', ['3 items', '4 items'], (q, where) => {
      const t = totals(q);
      expectShows(q, (100 * t.p1q1) / t.p0q1, where, 2);
      expectSlips(q, where, /base-year quantities as weights/, [
        [/base-year quantities as weights/, (100 * t.p1q0) / t.p0q0],
        [/Σp₀q₁ on top/, (100 * t.p0q1) / t.p1q1],
        [/Ignored the quantities/, t.simple],
        [/each year’s own quantities/, (100 * t.p1q1) / t.p0q0],
      ]);
      return `${t.p0.length} items`;
    });
  });

  it('laspeyres-quantity: Σq₁p₀ ÷ Σq₀p₀ × 100', () => {
    probe('Q26.laspeyres-quantity', ['3 items', '4 items'], (q, where) => {
      const t = totals(q);
      expect(q.conventions.join(' '), where).toMatch(/weights the quantities by base-year prices/);
      expectShows(q, (100 * t.p0q1) / t.p0q0, where, 2);
      expectSlips(q, where, /Laspeyres’ price index instead/, [
        [/Laspeyres’ price index instead/, (100 * t.p1q0) / t.p0q0],
        [/current-year prices as the weights/, (100 * t.p1q1) / t.p1q0],
        [/Σq₀p₀ on top/, (100 * t.p0q0) / t.p0q1],
        [/Added the quantities/, (100 * sum(t.q1)) / sum(t.q0)],
      ]);
      return `${t.p0.length} items`;
    });
  });

  it('fisher-from-basket and marshall-edgeworth: worked from the four totals', () => {
    probe('Q26.fisher-from-basket', ['fisher'], (q, where) => {
      const t = totals(q);
      const L = (100 * t.p1q0) / t.p0q0;
      const P = (100 * t.p1q1) / t.p0q1;
      const F = sqrt(L * P);
      expectShows(q, F, where, 2);
      expectSlips(q, where, /Stopped at Laspeyres/, [
        [/Stopped at Laspeyres/, L],
        [/Stopped at Paasche/, P],
        [/arithmetic mean/, (L + P) / 2],
        [/did not take the square root/, (L * P) / 100],
        [/base-year prices on top/, 10000 / F],
      ]);
      return 'fisher';
    });
    probe('Q26.marshall-edgeworth', ['marshall'], (q, where) => {
      const t = totals(q);
      const L = (100 * t.p1q0) / t.p0q0;
      const P = (100 * t.p1q1) / t.p0q1;
      const both = t.q0.map((x, i) => x + (t.q1[i] as number));
      const M = (100 * dot(t.p1, both)) / dot(t.p0, both);
      expectShows(q, M, where, 2);
      expectSlips(q, where, /only the base-year quantities/, [
        [/only the base-year quantities/, L],
        [/only the current-year quantities/, P],
        [/base-year prices on top/, 10000 / M],
        [/Averaged Laspeyres/, (L + P) / 2],
        [/each year’s own quantities/, (100 * t.p1q1) / t.p0q0],
      ]);
      return 'marshall';
    });
  });

  it('fisher-quantity-index: √(Laspeyres’ × Paasche’s quantity indices)', () => {
    probe('Q26.fisher-quantity-index', ['fisher-quantity'], (q, where) => {
      const t = totals(q);
      const QL = (100 * t.p0q1) / t.p0q0;
      const QP = (100 * t.p1q1) / t.p1q0;
      const L = (100 * t.p1q0) / t.p0q0;
      const P = (100 * t.p1q1) / t.p0q1;
      const V = (100 * t.p1q1) / t.p0q0;
      expectShows(q, sqrt(QL * QP), where, 2);
      // The factor reversal check: Fisher's price index × quantity index = value index.
      expect((sqrt(L * P) * sqrt(QL * QP)) / 100, where).toBeCloseTo(V, 8);
      expectSlips(q, where, /value index by Laspeyres’ price index/, [
        [/value index by Laspeyres’ price index/, (100 * V) / L],
        [/Fisher’s price index instead/, sqrt(L * P)],
        [/Stopped at Laspeyres’ quantity/, QL],
        [/Gave the value index/, V],
      ]);
      return 'fisher-quantity';
    });
  });

  it('missing-price-laspeyres: x from Σp₁q₀ = L × Σp₀q₀ ÷ 100, put back to check', () => {
    probe('Q26.missing-price-laspeyres', ['row 1', 'row 2', 'row 3'], (q, where) => {
      const L = Number(/is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1]);
      const r = rows(q);
      const p0 = r.map((x) => num(x[1]));
      const q0 = r.map((x) => num(x[2]));
      const miss = r.findIndex((x) => x[3] === 'x');
      expect(miss, where).toBeGreaterThanOrEqual(0);
      const s0 = dot(p0, q0);
      const known = sum(r.map((x, i) => (i === miss ? 0 : num(x[3]) * (q0[i] as number))));
      const knownPrices = sum(r.map((x, i) => (i === miss ? 0 : num(x[3]))));
      const qm = q0[miss] as number;
      const x = ((L / 100) * s0 - known) / qm;
      // The answer is a whole rupee, and putting it back gives the stated index exactly.
      expect(Number.isInteger(Math.round(x * 1e6) / 1e6), where).toBe(true);
      expectShows(q, x, where, 0);
      expect(((known + num(answerText(q)) * qm) * 100) / s0, where).toBeCloseTo(L, 9);
      expectSlips(q, where, /rose at the rate of the whole index/, [
        [/rose at the rate of the whole index/, ((p0[miss] as number) * L) / 100],
        [/Did not divide/, (L / 100) * s0 - known],
        [/simple aggregate/, (L / 100) * sum(p0) - knownPrices],
        [/Σp₀q₀ × 100 ÷ index/, ((100 * s0) / L - known) / qm],
      ]);
      return `row ${miss + 1}`;
    });
  });
});

// ---------------------------------------------------------------- c2: averages of relatives

describe('Q26 probe: averages of relatives', () => {
  it('simple-mean-of-relatives: mean of p₁ ÷ p₀ × 100', () => {
    probe('Q26.simple-mean-of-relatives', ['mean'], (q, where) => {
      const { p0, p1 } = basket(q);
      const rel = p1.map((p, i) => (100 * p) / (p0[i] as number));
      expect(q.conventions.join(' '), where).toMatch(/simple arithmetic mean of the price relatives/);
      const mean = sum(rel) / 4;
      expectShows(q, mean, where, 2);
      expectSlips(q, where, /total of current prices/, [
        [/total of current prices/, (100 * sum(p1)) / sum(p0)],
        [/base-year price on top/, sum(p0.map((p, i) => (100 * p) / (p1[i] as number))) / 4],
        [/one item fewer/, sum(rel) / 3],
        [/geometric mean/, Math.exp(sum(rel.map(Math.log)) / 4)],
        [/average rise/, mean - 100],
      ]);
      return 'mean';
    });
  });

  it('weighted-mean-of-relatives: ΣRW ÷ ΣW', () => {
    probe('Q26.weighted-mean-of-relatives', ['weighted'], (q, where) => {
      const p0 = column(q, /^Price/, 0);
      const p1 = column(q, /^Price/, 1);
      const w = column(q, /^Weight/);
      const rel = p1.map((p, i) => (100 * p) / (p0[i] as number));
      const RW = dot(rel, w);
      expectShows(q, RW / sum(w), where, 2);
      expectSlips(q, where, /Ignored the weights/, [
        [/Ignored the weights/, sum(rel) / 4],
        [/by 100 instead/, RW / 100],
        [/Weighted the prices/, (100 * dot(p1, w)) / dot(p0, w)],
        [/weighted average rise/, RW / sum(w) - 100],
      ]);
      return 'weighted';
    });
  });

  it('family-budget-method: relatives weighted by p₀q₀', () => {
    probe('Q26.family-budget-method', ['family-budget'], (q, where) => {
      const q0 = column(q, /^Quantity/);
      const p0 = column(q, /^Price/, 0);
      const p1 = column(q, /^Price/, 1);
      expect(q.conventions.join(' '), where).toMatch(/weights are the base-year values p₀q₀/);
      const rel = p1.map((p, i) => (100 * p) / (p0[i] as number));
      const v = p0.map((p, i) => p * (q0[i] as number));
      const v1 = p1.map((p, i) => p * (q0[i] as number));
      expectShows(q, dot(rel, v) / sum(v), where, 2);
      // With base values as weights the method equals Laspeyres' index.
      expect(dot(rel, v) / sum(v), where).toBeCloseTo((100 * dot(p1, q0)) / dot(p0, q0), 9);
      expectSlips(q, where, /quantities as weights/, [
        [/quantities as weights/, dot(rel, q0) / sum(q0)],
        [/Ignored the weights/, sum(rel) / 4],
        [/current-year prices/, dot(rel, v1) / sum(v1)],
        [/Added the prices/, (100 * sum(p1)) / sum(p0)],
      ]);
      return 'family-budget';
    });
  });

  it('missing-weight: solve (ΣIW + I_k w) ÷ (ΣW + w) = I', () => {
    probe('Q26.missing-weight', ['total 50', 'total 100'], (q, where) => {
      const I = Number(/(?:is|to) (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1]);
      const r = rows(q);
      const k = r.findIndex((x) => x[2] === 'w');
      const g = r.map((x) => num(x[1]));
      const known = r.filter((_, i) => i !== k).map((x) => num(x[2]));
      const knownIW = sum(r.map((x, i) => (i === k ? 0 : num(x[1]) * num(x[2]))));
      const Ik = g[k] as number;
      const w = (I * sum(known) - knownIW) / (Ik - I);
      expect(Math.abs(w - Math.round(w)), `${where}: w = ${w}`).toBeLessThan(1e-6);
      expectShows(q, w, where, 0);
      const total = sum(known) + Math.round(w);
      expectSlips(q, where, /Left w out/, [
        [/Left w out/, (I * sum(known) - knownIW) / Ik],
        [/from 100 instead/, (I * sum(known) - knownIW) / (Ik - 100)],
        [/total of all the weights/, total],
        [/average of the other weights/, sum(known) / 3],
      ]);
      return `total ${total}`;
    });
  });
});

// ---------------------------------------------------------------- c4: Fisher from two indices

describe('Q26 probe: Fisher’s index from the other two', () => {
  it('fisher-from-two-indices: √(L × P)', () => {
    probe('Q26.fisher-from-two-indices', ['P below L', 'P above L'], (q, where) => {
      // Leave out only the stated base ('= 100'): Paasche's index itself may be 100.
      const [L = NaN, P = NaN] = indicesIn(q.prompt.text.replace(/= 100/g, ''));
      expectShows(q, sqrt(L * P), where, 2);
      // The arithmetic-mean slip stays clear of the answer.
      expect(Math.abs((L + P) / 2 - sqrt(L * P)) / sqrt(L * P), where).toBeGreaterThanOrEqual(0.005);
      expectSlips(q, where, /arithmetic mean/, [
        [/arithmetic mean/, (L + P) / 2],
        [/harmonic mean/, (2 * L * P) / (L + P)],
        [/did not take the square root/, (L * P) / 100],
        [/larger of the two/, Math.max(L, P)],
      ]);
      return P < L ? 'P below L' : 'P above L';
    });
  });

  it('paasche-from-fisher: P = F² ÷ L', () => {
    probe('Q26.paasche-from-fisher', ['L above F', 'L below F'], (q, where) => {
      const t = q.prompt.text;
      const F = Number(/Fisher’s ideal (?:price )?index(?: for \d{4})?(?: on base \d{4})? (?:is |\()(\d+)/.exec(t)?.[1]);
      const L = Number(/Laspeyres’(?: index)? (?:is |\()(\d+)/.exec(t)?.[1]);
      expectShows(q, (F * F) / L, where, 2);
      expectSlips(q, where, /arithmetic mean/, [
        [/arithmetic mean/, 2 * F - L],
        [/Squared Laspeyres/, (L * L) / F],
        [/Divided Fisher’s index by Laspeyres/, (100 * F) / L],
        [/square root of Fisher’s × Laspeyres/, sqrt(F * L)],
      ]);
      return L > F ? 'L above F' : 'L below F';
    });
  });
});

// ---------------------------------------------------------------- c5: tests

describe('Q26 probe: tests of adequacy', () => {
  it('time-reversal-turn-round: 100 × 100 ÷ P₀₁', () => {
    probe('Q26.time-reversal-turn-round', ['Fisher', 'Marshall-Edgeworth'], (q, where) => {
      const x = Number(/(?:is|be) (\d+(?:\.\d+)?)\. /.exec(q.prompt.text)?.[1]);
      const method = /Fisher/.test(q.prompt.text) ? 'Fisher' : 'Marshall-Edgeworth';
      // Both indices named here do satisfy the time reversal test, and the question says so.
      expect(q.conventions.join(' '), where).toMatch(new RegExp(`${method}.*satisfies the time reversal test`));
      expectShows(q, 10000 / x, where, 2);
      expectSlips(q, where, /off 100/, [
        [/off 100/, 200 - x],
        [/rise in the index instead/, x - 100],
        [/same in both directions/, x],
      ]);
      return method;
    });
  });

  it('factor-reversal-quantity: value ratio ÷ Fisher’s price ratio', () => {
    probe('Q26.factor-reversal-quantity', ['quantity rose', 'quantity fell'], (q, where) => {
      const [t0 = NaN, t1 = NaN] = rupeesIn(q.prompt.text);
      const F = Number(/index for \d{4}(?: \(base \d{4}\)| on base \d{4})? is (\d+)/.exec(q.prompt.text)?.[1]);
      const V = (100 * t1) / t0;
      const Q = (100 * V) / F;
      expectShows(q, Q, where, 2);
      // The key slip names the two percentage rises it subtracts, as printed.
      const key = keyError(q)?.mistake ?? '';
      expect(key, where).toContain(`${F - 100}% rise in prices`);
      expect(num(/from the ([\d.]+)% rise in spending/.exec(key)?.[1]), where).toBeCloseTo(V - 100, 2);
      expectSlips(q, where, /Subtracted the .*% rise in prices from the .*% rise in spending/, [
        [/rise in spending/, V - 100 - (F - 100) + 100],
        [/Divided the price index by the value index/, (100 * F) / V],
        [/Multiplied the value index/, (V * F) / 100],
        [/Gave the value index/, V],
      ]);
      return Q > 100 ? 'quantity rose' : 'quantity fell';
    });
  });
});

// ---------------------------------------------------------------- c6: series

describe('Q26 probe: index series', () => {
  it('percent-change-from-indices: rise ÷ earlier index × 100', () => {
    probe('Q26.percent-change-from-indices', ['earlier below 100', 'earlier above 100'], (q, where) => {
      const t = q.prompt.text;
      const m = /was (\d+) in (\d{4}) and (\d+) in (\d{4})|from (\d+) in (\d{4}) to (\d+) in (\d{4})|at (\d+) in (\d{4}) and at (\d+) in (\d{4})/.exec(t);
      const g = (m?.slice(1).filter((s) => s !== undefined) ?? []).map(Number);
      const [ia = NaN, a = NaN, ic = NaN] = g;
      const b = Number(/base (\d{4})/.exec(t)?.[1]);
      expect(b, where).toBeLessThan(a);
      expectShows(q, ((ic - ia) / ia) * 100, where, 2);
      expectSlips(q, where, /rise in index points as the percentage/, [
        [/rise in index points as the percentage/, ic - ia],
        [/against the later index/, ((ic - ia) / ic) * 100],
        [/from the base year/, ic - 100],
        [/index on base/, (100 * ic) / ia],
      ]);
      return ia < 100 ? 'earlier below 100' : 'earlier above 100';
    });
  });

  /** Year headings and the link-relative row of a link table. */
  function links(q: McqQuestion) {
    const ys = head(q).slice(1).map(Number);
    const l = (rows(q)[0] ?? []).slice(1).map(num);
    return { ys, l };
  }
  const chainOf = (ls: number[]) => ls.reduce((c, x) => (c * x) / 100, 100);

  it('chain-from-link-relatives: links multiplied from the first year', () => {
    probe('Q26.chain-from-link-relatives', ['third year on', 'fourth year on'], (q, where) => {
      const { ys, l } = links(q);
      const target = Number(/(?:index|value) for (\d{4})/.exec(q.prompt.text)?.[1]);
      const ti = ys.indexOf(target);
      expect(Number(new RegExp(`(\\d{4}) (?:= 100|as 100)`).exec(q.prompt.text)?.[1]), where).toBe(ys[0]);
      const used = l.slice(1, ti + 1);
      expectShows(q, chainOf(used), where, 2);
      expectSlips(q, where, /Added the yearly/, [
        [/Added the yearly/, 100 + sum(used.map((x) => x - 100))],
        [/Averaged the link/, sum(used) / used.length],
        [/Gave the link relative/, used[used.length - 1] as number],
        [/Chained every link/, chainOf(l.slice(1))],
      ]);
      return ti === 3 ? 'third year on' : 'fourth year on';
    });
  });

  it('chain-index-later-base: links after the base year only', () => {
    probe('Q26.chain-index-later-base', ['base 2nd year', 'base 3rd year', 'base 4th year'], (q, where) => {
      const { ys, l } = links(q);
      const base = Number(/(?:taking|on base|with) (\d{4})(?: = 100| as the base)/.exec(q.prompt.text)?.[1]);
      const target = ys[ys.length - 1] as number;
      expect(q.prompt.text, where).toContain(String(target));
      const bi = ys.indexOf(base);
      const after = l.slice(bi + 1);
      expectShows(q, chainOf(after), where, 2);
      expectSlips(q, where, /Chained from/, [
        [/Chained from/, chainOf(l.slice(1))],
        [/Included the link relative/, chainOf(l.slice(bi))],
        [/Added the yearly/, 100 + sum(after.map((x) => x - 100))],
        [/Gave the link relative/, l[l.length - 1] as number],
      ]);
      return ['', 'base 2nd year', 'base 3rd year', 'base 4th year'][bi] ?? `base index ${bi}`;
    });
  });

  it('link-relative-from-fixed-base: this year ÷ last year × 100', () => {
    probe('Q26.link-relative-from-fixed-base', ['fourth year', 'fifth year'], (q, where) => {
      const ys = head(q).slice(1).map(Number);
      const s = (rows(q)[0] ?? []).slice(1).map(num);
      const year = Number(/relative (?:for|of) (\d{4})/.exec(q.prompt.text)?.[1]);
      const i = ys.indexOf(year);
      const now = s[i] as number;
      const before = s[i - 1] as number;
      expectShows(q, (100 * now) / before, where, 2);
      expectSlips(q, where, /Added the rise in points/, [
        [/Added the rise in points/, now - before + 100],
        [/last year’s index on top/, (100 * before) / now],
        [/Gave the fixed-base index/, now],
        [/two years before/, (100 * now) / (s[i - 2] as number)],
      ]);
      return i === 3 ? 'fourth year' : 'fifth year';
    });
  });

  it('shift-the-base: divide by the new base year’s index', () => {
    probe('Q26.shift-the-base', ['new base 1st', 'new base 2nd', 'new base 3rd'], (q, where) => {
      const t = q.prompt.text;
      const ys = head(q).slice(1).map(Number);
      const s = (rows(q)[0] ?? []).slice(1).map(num);
      const nb = Number(/(?:base to|below on base|with) (\d{4})/.exec(t)?.[1]);
      const target = Number(/index for (\d{4})|the (\d{4}) index/.exec(t)?.slice(1).find((x) => x !== undefined));
      const iNew = s[ys.indexOf(nb)] as number;
      const iT = s[ys.indexOf(target)] as number;
      expectShows(q, (100 * iT) / iNew, where, 2);
      expectSlips(q, where, /Subtracted the \d{4} index and added 100/, [
        [/Subtracted the \d{4} index and added 100/, iT - iNew + 100],
        [/Divided the new base year’s index/, (100 * iNew) / iT],
        [/Left the index on the old base/, iT],
        [/Multiplied by the new base/, (iT * iNew) / 100],
      ]);
      return ['new base 1st', 'new base 2nd', 'new base 3rd'][ys.indexOf(nb)] ?? 'other';
    });
  });

  it('splice-two-series: carry figures across by the overlap ratio', () => {
    probe('Q26.splice-two-series', ['new on to old base', 'old on to new base'], (q, where) => {
      const ys = head(q).slice(1).map(Number);
      const oldRow = (rows(q)[0] ?? []).slice(1).map(num);
      const newRow = (rows(q)[1] ?? []).slice(1).map(num);
      const o = newRow.findIndex((v) => v === 100);
      const linkOld = oldRow[o] as number;
      const target = Number(/index for (\d{4})/.exec(q.prompt.text)?.[1]);
      const ti = ys.indexOf(target);
      if (ti > o) {
        const v = newRow[ti] as number;
        // The question asks for the old base, which the table's old-series row names.
        expect(q.prompt.text, where).toContain(`base ${num((rows(q)[0] ?? [])[0]?.replace(/^\D+/, ''))} = 100`);
        expectShows(q, (v * linkOld) / 100, where, 2);
        expectSlips(q, where, /Divided by the old series/, [
          [/Divided by the old series/, (v * 100) / linkOld],
          [/Added the points/, v + linkOld - 100],
          [/Left the figure on the new base/, v],
        ]);
        return 'new on to old base';
      }
      const v = oldRow[ti] as number;
      expectShows(q, (v * 100) / linkOld, where, 2);
      expectSlips(q, where, /Multiplied by the old series/, [
        [/Multiplied by the old series/, (v * linkOld) / 100],
        [/Subtracted the points/, v - linkOld + 100],
        [/Left the figure on the old base/, v],
      ]);
      return 'old on to new base';
    });
  });
});

// ---------------------------------------------------------------- c7: deflating

describe('Q26 probe: deflating', () => {
  it('real-wage: money wage ÷ index × 100', () => {
    probe('Q26.real-wage', ['index below 200', 'index 200'], (q, where) => {
      const [W = NaN] = rupeesIn(q.prompt.text);
      const [I = NaN] = indicesIn(q.prompt.text).filter((n) => n !== 100);
      expect(q.conventions.join(' '), where).toMatch(/money wage expressed in base-year prices/);
      const real = (W * 100) / I;
      expectShows(q, real, where, 0);
      expectSlips(q, where, /Multiplied by the index/, [
        [/Multiplied by the index/, (W * I) / 100],
        [/% of the money wage off it/, W - (W * (I - 100)) / 100],
        [/Gave the money wage/, W],
        [/Deflated twice/, (real * 100) / I],
      ]);
      return I === 200 ? 'index 200' : 'index below 200';
    });
  });

  it('purchasing-power-of-rupee: 100 ÷ index', () => {
    probe('Q26.purchasing-power-of-rupee', ['power'], (q, where) => {
      const [I = NaN] = indicesIn(q.prompt.text).filter((n) => n !== 100);
      expectShows(q, 100 / I, where, 2);
      expectSlips(q, where, /Divided the index by 100/, [
        [/Divided the index by 100/, I / 100],
        [/rise in prices off one rupee/, 1 - (I - 100) / 100],
        [/loss in purchasing power/, 1 - 100 / I],
        [/rise in prices per rupee/, (I - 100) / 100],
      ]);
      return 'power';
    });
  });

  it('wage-to-keep-standard: W₁ × I₂ ÷ I₁, with a later base stated clearly', () => {
    probe('Q26.wage-to-keep-standard', ['after the base', 'before a later base'], (q, where) => {
      const t = q.prompt.text;
      const [W1 = NaN] = rupeesIn(t);
      const [I1 = NaN, I2 = NaN] = indicesIn(t).filter((n) => n !== 100);
      const years = [...t.matchAll(/\b(\d{4})\b/g)].map((m) => Number(m[1]));
      const b = Number(/base (\d{4})/.exec(t)?.[1]);
      // Both indices are said to be on the one base, written as base year = 100.
      expect(t, where).toMatch(/\(both (?:indices )?on base \d{4} = 100\)|\(base \d{4} = 100\)/);
      const yMax = Math.max(...years.filter((y) => y !== b));
      expectShows(q, (W1 * I2) / I1, where, 0);
      expectSlips(q, where, /Raised the wage by \d+%, the rise in index points/, [
        [/Raised the wage by/, W1 * (1 + (I2 - I1) / 100)],
        [/wrong way up/, (W1 * I1) / I2],
        [/Ignored the \d{4} index/, (W1 * I2) / 100],
      ]);
      if (I1 < 100) {
        expect(b, where).toBeGreaterThan(yMax);
        return 'before a later base';
      }
      expect(b, where).toBeLessThan(Math.min(...years.filter((y) => y !== b)));
      return 'after the base';
    });
  });

  it('real-wage-change: wage ratio ÷ price ratio − 1', () => {
    probe('Q26.real-wage-change', ['real rise'], (q, where) => {
      const [W1 = NaN, W2 = NaN] = rupeesIn(q.prompt.text);
      const [I1 = NaN, I2 = NaN] = indicesIn(q.prompt.text).filter((n) => n !== 100);
      const r1 = W1 / I1;
      const r2 = W2 / I2;
      expectShows(q, (r2 / r1 - 1) * 100, where, 2);
      const money = (W2 / W1 - 1) * 100;
      const prices = (I2 / I1 - 1) * 100;
      expectSlips(q, where, /Subtracted the percentage rise in prices/, [
        [/Subtracted the percentage rise in prices/, money - prices],
        [/Ignored the rise in prices/, money],
        [/against the later real wage/, (1 - r1 / r2) * 100],
        [/index points from the percentage rise/, money - (I2 - I1)],
      ]);
      return 'real rise';
    });
  });

  it('real-sales-growth: S₂ × I₁ ÷ I₂ − S₁', () => {
    probe('Q26.real-sales-growth', ['after the base', 'before a later base'], (q, where) => {
      const t = q.prompt.text;
      const [S0 = NaN, S2 = NaN] = rupeesIn(t);
      const [I1 = NaN, I2 = NaN] = indicesIn(t).filter((n) => n !== 100);
      const b = Number(/base (\d{4})/.exec(t)?.[1]);
      expect(t, where).toMatch(/\((?:both on )?base \d{4} = 100\)/);
      expectShows(q, (S2 * I1) / I2 - S0, where, 0);
      expectSlips(q, where, /Compared the money values/, [
        [/Compared the money values/, S2 - S0],
        [/upside down/, (S2 * I2) / I1 - S0],
        [/Deflated both years/, (S2 * 100) / I2 - (S0 * 100) / I1],
        [/the rise in index points, off/, S2 * (1 - (I2 - I1) / 100) - S0],
      ]);
      const ys = [...t.matchAll(/\b(\d{4})\b/g)].map((m) => Number(m[1])).filter((y) => y !== b);
      if (I1 < 100) {
        expect(b, where).toBeGreaterThan(Math.max(...ys));
        return 'before a later base';
      }
      expect(b, where).toBeLessThan(Math.min(...ys));
      return 'after the base';
    });
  });
});

// ---------------------------------------------------------------- c8: share indices

describe('Q26 probe: share indices', () => {
  it('share-index-free-float: base value × total today ÷ total on the base date', () => {
    probe('Q26.share-index-free-float', ['base 100', 'base 1000'], (q, where) => {
      const B = Number(/(?:set at|base value of) (\d+)/.exec(q.prompt.text)?.[1]);
      expect(q.conventions.join(' '), where).toContain(`The index is ${B} on the base date`);
      const m0 = rows(q).map((r) => num(r[1]));
      const m1 = rows(q).map((r) => num(r[2]));
      const ratio = sum(m1) / sum(m0);
      expectShows(q, ratio * B, where, 2);
      const other = B === 100 ? 1000 : 100;
      expectSlips(q, where, new RegExp(`base value of ${other} instead of ${B}`), [
        [/Used a base value of/, ratio * other],
        [/Averaged the companies/, (sum(m1.map((m, i) => m / (m0[i] as number))) / 3) * B],
        [/base-date total on top/, (sum(m0) / sum(m1)) * B],
        [/Added the rise to 100/, (ratio - 1) * B + 100],
      ]);
      return `base ${B}`;
    });
  });

  // The facts as they stand today, written here independently of the template.
  const FACTS: [RegExp, string][] = [
    [/How many companies make up the BSE SENSEX/, '30'],
    [/How many companies make up the NIFTY 50/, '50'],
    [/Which stock exchange compiles the SENSEX/, 'BSE (formerly the Bombay Stock Exchange)'],
    [/Which stock exchange compiles the NIFTY 50/, 'National Stock Exchange of India'],
    [/base value of the SENSEX in its base year, 1978-79/, '100'],
    [/base value of the NIFTY 50 on its base date in November 1995/, '1000'],
    [/On what basis are the companies in the SENSEX and the NIFTY 50 weighted/, 'Free-float market capitalisation'],
  ];

  it('share-index-facts: every fact asked, with the current answer', () => {
    probe('Q26.share-index-facts', FACTS.map((_, i) => `fact ${i + 1}`), (q, where) => {
      const i = FACTS.findIndex(([re]) => re.test(q.prompt.text));
      expect(i, where).toBeGreaterThanOrEqual(0);
      expect(answerText(q), where).toBe(FACTS[i]?.[1]);
      // A wrong option that is a number is never the true answer to another reading of the question.
      for (const e of q.errors) expect(optionText(q, e.value), where).not.toBe(FACTS[i]?.[1]);
      return `fact ${i + 1}`;
    });
  });
});

// ---------------------------------------------------------------- word options: formulas, tests, properties, statements

describe('Q26 probe: word options', () => {
  const FORMULA: Record<string, string> = {
    'Laspeyres’ price index': 'Σp₁q₀ ÷ Σp₀q₀ × 100',
    'Paasche’s price index': 'Σp₁q₁ ÷ Σp₀q₁ × 100',
    'Marshall-Edgeworth’s price index': 'Σp₁(q₀ + q₁) ÷ Σp₀(q₀ + q₁) × 100',
    'Fisher’s ideal price index': '√(Σp₁q₀ ÷ Σp₀q₀ × Σp₁q₁ ÷ Σp₀q₁) × 100',
    'Simple aggregative price index': 'Σp₁ ÷ Σp₀ × 100',
    'Value index': 'Σp₁q₁ ÷ Σp₀q₀ × 100',
    'Laspeyres’ quantity index': 'Σq₁p₀ ÷ Σq₀p₀ × 100',
  };
  const names = Object.keys(FORMULA);
  const lower = (n: string) => (/^(Simple|Value)/.test(n) ? `the ${n.charAt(0).toLowerCase()}${n.slice(1)}` : n);

  it('method-from-formula: name from formula and formula from name, every method', () => {
    probe('Q26.method-from-formula', names.flatMap((n) => [`name:${n}`, `formula:${n}`]), (q, where) => {
      const t = q.prompt.text;
      const byFormula = names.find((n) => t.includes(FORMULA[n] as string));
      if (byFormula) {
        expect(answerText(q), where).toBe(byFormula);
        expectWordSlips(q, where, (m) => names.find((n) => m.endsWith(`with ${lower(n)}.`) || m === `Picked ${lower(n)}.`));
        return `name:${byFormula}`;
      }
      const named = names.find((n) => t.includes(`${lower(n)}?`) || t.includes(`${lower(n)}.`) || t.includes(`${lower(n)} for`));
      expect(named, where).toBeDefined();
      expect(answerText(q), where).toBe(FORMULA[named as string]);
      expectWordSlips(q, where, (m) => {
        const n = names.find((x) => m.endsWith(`with ${lower(x)}.`) || m === `Picked ${lower(x)}.`);
        return n ? FORMULA[n] : undefined;
      });
      return `formula:${named}`;
    });
  });

  const TESTS: [string, RegExp][] = [
    ['Time reversal test', /P₀₁ × P₁₀ = 1/],
    ['Factor reversal test', /P₀₁ × Q₀₁ = Σp₁q₁ ÷ Σp₀q₀/],
    ['Circular test', /P₀₁ × P₁₂ × P₂₀ = 1/],
    ['Unit test', /quoted in different units/],
  ];

  it('test-from-statement: every test both ways', () => {
    probe('Q26.test-from-statement', TESTS.flatMap(([n]) => [`name:${n}`, `statement:${n}`]), (q, where) => {
      const t = q.prompt.text;
      const fromStatement = TESTS.find(([, re]) => re.test(t));
      if (fromStatement) {
        expect(answerText(q), where).toBe(fromStatement[0]);
        return `name:${fromStatement[0]}`;
      }
      const named = TESTS.find(([n]) => t.includes(n.toLowerCase()));
      expect(named, where).toBeDefined();
      expect(answerText(q), where).toMatch(named?.[1] as RegExp);
      for (const e of q.errors) expect(optionText(q, e.value), where).not.toMatch(named?.[1] as RegExp);
      return `statement:${named?.[0]}`;
    });
  });

  it('which-index-property: the property decides the index', () => {
    const PROPS: [RegExp, string][] = [
      [/both the time reversal test and the factor reversal test/, 'Fisher’s ideal index'],
      [/time reversal test but not the factor reversal test/, 'Marshall-Edgeworth’s index'],
      [/base-year quantities as weights and satisfies neither/, 'Laspeyres’ index'],
      [/current-year quantities as weights and satisfies neither/, 'Paasche’s index'],
      [/geometric mean of Laspeyres’ and Paasche’s/, 'Fisher’s ideal index'],
      [/sum of the base-year and current-year quantities/, 'Marshall-Edgeworth’s index'],
    ];
    probe('Q26.which-index-property', PROPS.map((_, i) => `property ${i + 1}`), (q, where) => {
      const i = PROPS.findIndex(([re]) => re.test(q.prompt.text));
      expect(i, where).toBeGreaterThanOrEqual(0);
      expect(answerText(q), where).toBe(PROPS[i]?.[1]);
      // The explanations of wrong options never claim a test the index fails.
      for (const e of q.errors) {
        if (/Laspeyres|Paasche/.test(optionText(q, e.value))) expect(e.why, where).toMatch(/neither reversal test/);
        if (/Marshall/.test(optionText(q, e.value))) expect(e.why, where).toMatch(/time reversal test but not the factor reversal test/);
      }
      return `property ${i + 1}`;
    });
  });

  it('true-statement: one true statement, three false ones, every truth reached', () => {
    const TRUTHS = [
      /relative change in a variable/,
      /base period is always 100/,
      /should be a normal period/,
      /more important items count for more/,
      /changes in prices, in quantities and in values/,
      /No single index number serves every purpose/,
      /specialised average/,
      /economic barometers/,
    ];
    const FALSE = [/absolute change, in rupees/, /always 0/, /highest prices/, /never needed/, /only in prices, never/, /One all-purpose index/, /exact change in the price of every item/, /no use for comparing prices between two places/];
    probe('Q26.true-statement', TRUTHS.map((_, i) => `truth ${i + 1}`), (q, where) => {
      const i = TRUTHS.findIndex((re) => re.test(answerText(q)));
      expect(i, where).toBeGreaterThanOrEqual(0);
      for (const e of q.errors) expect(FALSE.some((re) => re.test(optionText(q, e.value))), `${where}: ${optionText(q, e.value)}`).toBe(true);
      // The key myth is the false twin of the truth being asked.
      expect(optionText(q, keyError(q)?.value ?? ''), where).toMatch(FALSE[i] as RegExp);
      return `truth ${i + 1}`;
    });
  });
});

describe('Q26 probe coverage', () => {
  it('probes every Q26 template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
