/**
 * Examiner probe for Q05. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. Each test also records which branch every seed took (time unit, compounding frequency,
 * what is asked, which case of a gap question) and fails if a branch the template can take never
 * appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q05';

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

/** First number in a string: '₹ 1,20,000', '7.5% a year', '18 months', '10.25%'. */
function num(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rows = (q: McqQuestion, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
const row = (q: McqQuestion, r = 0, t = 0): number[] => (rows(q, t)[r] ?? []).map(num);
const head = (q: McqQuestion, t = 0): string[] => q.prompt.tables?.[t]?.head ?? [];
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const said = (q: McqQuestion) => [q.prompt.text, ...q.conventions].join(' ');
const FREQ: Record<string, number> = { annually: 1, 'half-yearly': 2, quarterly: 4, monthly: 12 };

/** The one compounding frequency named in a text (the first, when `first` is set). */
function freqIn(text: string): number {
  const m = /compounded (annually|half-yearly|quarterly|monthly)/.exec(text);
  if (!m) throw new Error(`no compounding in: ${text}`);
  return FREQ[m[1] as string] as number;
}
const grow = (p: number, ratePct: number, periods: number) => p * (1 + ratePct / 100) ** periods;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * The printed answer is `expected` rounded to the decimals it is shown with, and those decimals
 * match the kind of figure; when the figure had to be rounded, the question states the rounding.
 */
function expectShows(q: McqQuestion, expected: number, where: string, dp: 0 | 1 | 2): void {
  const text = answerText(q);
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  expect(m, where).not.toBeNull();
  expect((m?.[1] ?? '').length, `${where}: decimals of ${text}`).toBe(dp);
  const shown = num(text);
  expect(Math.abs(shown - expected), `${where}: shows ${text}, expected ${expected}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-7 * Math.max(1, expected));
  if (Math.abs(shown - expected) > 1e-6 * Math.max(1, expected)) {
    expect(q.conventions.join(' '), `${where}: rounded without a stated rounding`).toMatch(/nearest rupee|nearest whole|decimal place/);
  }
}

/** Every option list: four distinct options, one key slip on a wrong option, a named slip on every wrong option. */
function expectWellFormed(q: McqQuestion, where: string): void {
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(keys[0]?.value, where).not.toBe(q.answer);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/continuous|\bln\b|log_e|study material|\bthe book\b|\bpage \d/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him)\b/i);
  }
}

/**
 * Run `check` over the probe seeds; `check` returns the branch the seed took. Fails when a seed
 * breaks a rule or when one of `branches` never appears.
 */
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

// ---------------------------------------------------------------- simple interest

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Days from one printed date to another, leaving out the first day and counting the last. */
function daysBetween(from: string, to: string): number {
  const parse = (s: string) => {
    const m = /(\d{1,2}) (\w+) (\d{4})/.exec(s);
    if (!m) throw new Error(`bad date ${s}`);
    // Count calendar days by hand: days in each month of a non-leap 2025 and leap years as they fall.
    const y = Number(m[3]);
    const mo = MONTHS.indexOf(m[2] as string);
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let dayOfYear = Number(m[1]);
    for (let i = 0; i < mo; i++) dayOfYear += lengths[i] as number;
    return { y, dayOfYear, yearLength: leap ? 366 : 365 };
  };
  const a = parse(from);
  const b = parse(to);
  if (a.y === b.y) return b.dayOfYear - a.dayOfYear;
  return a.yearLength - a.dayOfYear + b.dayOfYear;
}

describe('Q05 probe: simple interest', () => {
  it('si-interest: P × r × t ÷ 100 with the time read from the cell', () => {
    probe('Q05.si-interest', ['years', 'months-under-a-year', 'months-over-a-year', 'dates', 'years-months'], (q, where) => {
      const [pCell = '', rCell = '', tCell = ''] = rows(q)[0] ?? [];
      const p = num(pCell);
      const r = num(rCell);
      expect(said(q), where).toMatch(/simple interest/);
      let t: number;
      let branch: string;
      const span = /^(.+) to (.+)$/.exec(tCell);
      const ym = /^(\d+) years? (\d+) months?$/.exec(tCell);
      if (span) {
        t = daysBetween(span[1] as string, span[2] as string) / 365;
        branch = 'dates';
        expect(q.conventions, where).toContain('A year is taken as 365 days.');
        expect(q.conventions.join(' '), where).toMatch(/leaving out the day the money is lent and including the day it is repaid/);
      } else if (ym) {
        t = Number(ym[1]) + Number(ym[2]) / 12;
        branch = 'years-months';
      } else if (/months?$/.test(tCell)) {
        t = num(tCell) / 12;
        branch = num(tCell) < 12 ? 'months-under-a-year' : 'months-over-a-year';
        const key = q.errors.find((e) => e.key === true);
        // The decimal slip: whole years plus the left-over months read as tenths.
        const n = num(tCell);
        const slip = Math.floor(n / 12) + (n % 12) / 10;
        expect(key?.mistake, where).toContain(`as ${slip} years`);
        expect(num(q.options.find((o) => o.id === key?.value)?.text), where).toBeCloseTo((p * r * slip) / 100, 0);
      } else {
        t = num(tCell);
        branch = 'years';
      }
      if (/month/.test(tCell)) expect(q.conventions, where).toContain('A year has 12 months.');
      expectShows(q, (p * r * t) / 100, where, 0);
      return branch;
    });
  });

  it('si-amount: P + P × r × t ÷ 100', () => {
    probe('Q05.si-amount', ['amount'], (q, where) => {
      const [p, r, t] = row(q) as [number, number, number];
      expectShows(q, p + (p * r * t) / 100, where, 0);
      return 'amount';
    });
  });

  it('si-rate: interest × 100 ÷ (P × t)', () => {
    probe('Q05.si-rate', ['rate'], (q, where) => {
      const [p, a, t] = row(q) as [number, number, number];
      expectShows(q, ((a - p) * 100) / (p * t), where, 2);
      return 'rate';
    });
  });

  it('si-time: interest × 100 ÷ (P × r)', () => {
    probe('Q05.si-time', ['time'], (q, where) => {
      const [p, r, a] = row(q) as [number, number, number];
      expectShows(q, ((a - p) * 100) / (p * r), where, 1);
      return 'time';
    });
  });

  it('si-principal: from the amount or from the interest', () => {
    probe('Q05.si-principal', ['from-amount', 'from-interest'], (q, where) => {
      const [given, r, t] = row(q) as [number, number, number];
      if (head(q)[0] === 'Amount') {
        expectShows(q, given / (1 + (r * t) / 100), where, 0);
        return 'from-amount';
      }
      expect(head(q)[0], where).toBe('Interest');
      expectShows(q, (given * 100) / (r * t), where, 0);
      return 'from-interest';
    });
  });

  it('si-two-sums-two-rates: the part at the rate asked about', () => {
    probe('Q05.si-two-sums-two-rates', ['1-year', 'several-years'], (q, where) => {
      const [total, r1, r2, t, interest] = row(q) as [number, number, number, number, number];
      const asked = Number([...q.prompt.text.matchAll(/([\d.]+)%/g)].at(-1)?.[1]);
      expect(asked, where).toBe(r1);
      // x at r1, the rest at r2, for t years: x × r1 × t + (total − x) × r2 × t = 100 × interest.
      const x = (100 * interest - total * r2 * t) / ((r1 - r2) * t);
      expectShows(q, x, where, 0);
      expect(x > 0 && x < total, where).toBe(true);
      return t === 1 ? '1-year' : 'several-years';
    });
  });

  it('si-sum-from-two-periods: the principal or the rate from two balances', () => {
    probe('Q05.si-sum-from-two-periods', ['principal', 'rate'], (q, where) => {
      const [t1, a1] = row(q, 0) as [number, number];
      const [t2, a2] = row(q, 1) as [number, number];
      const yearly = (a2 - a1) / (t2 - t1);
      const p = a1 - yearly * t1;
      if (/rate of interest/.test(q.prompt.text)) {
        expectShows(q, (yearly * 100) / p, where, 2);
        return 'rate';
      }
      expectShows(q, p, where, 0);
      return 'principal';
    });
  });

  it('si-ratio-of-interests: P × r × t with both times in years, in lowest terms', () => {
    probe('Q05.si-ratio-of-interests', ['months:years', 'years:months', 'days:years', 'months:days', 'days:months'], (q, where) => {
      const unit = (cell: string) => (/days/.test(cell) ? 'days' : /month/.test(cell) ? 'months' : 'years');
      const interest = (cells: string[]) => {
        const n = num(cells[3]);
        const yrs = unit(cells[3] ?? '') === 'days' ? n / 365 : unit(cells[3] ?? '') === 'months' ? n / 12 : n;
        return num(cells[1]) * num(cells[2]) * yrs;
      };
      const [r1 = [], r2 = []] = rows(q);
      // Scale to whole numbers: every time here is a whole number of 1/60ths of a year.
      const i1 = Math.round(interest(r1) * 60);
      const i2 = Math.round(interest(r2) * 60);
      const g = gcd(i1, i2);
      expect(answerText(q), where).toBe(`${i1 / g}:${i2 / g}`);
      const units = [unit(r1[3] ?? ''), unit(r2[3] ?? '')];
      if (units.includes('months')) expect(q.conventions, where).toContain('A year has 12 months.');
      else expect(q.conventions, where).not.toContain('A year has 12 months.');
      if (units.includes('days')) expect(q.conventions, where).toContain('A year is taken as 365 days.');
      else expect(q.conventions, where).not.toContain('A year is taken as 365 days.');
      return units.join(':');
    });
  });

  it('definition-mcq: the term and its meaning match', () => {
    const MARK: Record<string, RegExp> = {
      Principal: /first lent, borrowed or deposited/,
      Amount: /together with all the interest/,
      'Simple interest': /original principal only/,
      'Compound interest': /earned on earlier interest/,
      'Conversion period': /interval at the end of which/,
      'Term of the loan': /whole length of time/,
      'Nominal rate': /as quoted, before allowing/,
      'Effective rate': /compounded once a year, gives the same interest/,
    };
    const branches = Object.keys(MARK).flatMap((t) => [`term:${t}`, `meaning:${t}`]);
    probe('Q05.definition-mcq', branches, (q, where) => {
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      if (quoted in MARK) {
        expect(answerText(q), where).toMatch(MARK[quoted] as RegExp);
        return `meaning:${quoted}`;
      }
      const term = Object.keys(MARK).find((t) => (MARK[t] as RegExp).test(q.prompt.text));
      expect(term, where).toBeDefined();
      expect(answerText(q), where).toBe(term);
      return `term:${term}`;
    });
  });

  it('rule-identify-formula: exactly one offered expression equals the amount', () => {
    probe('Q05.rule-identify-formula', ['simple', 'm1', 'm2', 'm4', 'm12'], (q, where) => {
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const n = Number(/for (\d+) years?/.exec(t)?.[1]);
      const r = Number(/at ([\d.]+)% a year/.exec(t)?.[1]);
      const simple = /Interest is simple/.test(said(q));
      const m = simple ? 0 : freqIn(said(q));
      const amount = simple ? p * (1 + (r * n) / 100) : grow(p, r / m, m * n);
      const value = (e: string): number => {
        const c = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
        let x = /^₹ ([\d,]+) × \(1 \+ ([\d.]+)\)\^(\d+)$/.exec(e);
        if (x) return c(x[1]) * (1 + c(x[2])) ** c(x[3]);
        x = /^₹ ([\d,]+) × \(1 \+ ([\d.]+) × (\d+)\)$/.exec(e);
        if (x) return c(x[1]) * (1 + c(x[2]) * c(x[3]));
        x = /^₹ ([\d,]+) × \(1 \+ ([\d.]+)\) × (\d+)$/.exec(e);
        if (x) return c(x[1]) * (1 + c(x[2])) * c(x[3]);
        x = /^₹ ([\d,]+) × ([\d.]+) × (\d+)$/.exec(e);
        if (x) return c(x[1]) * c(x[2]) * c(x[3]);
        throw new Error(`${where}: unreadable expression ${e}`);
      };
      const hits = q.options.filter((o) => Math.abs(value(o.text) - amount) <= 1e-6 * amount);
      expect(hits.map((o) => o.id), where).toEqual([q.answer]);
      return simple ? 'simple' : `m${m}`;
    });
  });
});

// ---------------------------------------------------------------- compound interest

describe('Q05 probe: compound interest', () => {
  it('ci-amount-annual: P × (1 + r/100)^n', () => {
    probe('Q05.ci-amount-annual', ['2-years', '3-years'], (q, where) => {
      const [p, r, n] = row(q) as [number, number, number];
      expect(freqIn(said(q)), where).toBe(1);
      expectShows(q, grow(p, r, n), where, 0);
      return `${n}-years`;
    });
  });

  it('ci-interest-annual-2y: year 1 interest plus year 2 interest on the larger balance', () => {
    probe('Q05.ci-interest-annual-2y', ['ci'], (q, where) => {
      const [p, r] = row(q) as [number, number];
      const y1 = (p * r) / 100;
      const y2 = ((p + y1) * r) / 100;
      expectShows(q, y1 + y2, where, 0);
      return 'ci';
    });
  });

  it('ci-amount-monthly-1y: twelve months at r ÷ 12', () => {
    probe('Q05.ci-amount-monthly-1y', ['monthly'], (q, where) => {
      const [p, r] = row(q) as [number, number];
      expect(freqIn(said(q)), where).toBe(12);
      expectShows(q, grow(p, r / 12, 12), where, 0);
      return 'monthly';
    });
  });

  it('ci-quarterly-amount: r ÷ 4 for every quarter, time in years or months', () => {
    probe('Q05.ci-quarterly-amount', ['years', 'months'], (q, where) => {
      const [pCell, rCell, tCell = ''] = rows(q)[0] ?? [];
      const quarters = /month/.test(tCell) ? num(tCell) / 3 : num(tCell) * 4;
      expect(Number.isInteger(quarters), where).toBe(true);
      expectShows(q, grow(num(pCell), num(rCell) / 4, quarters), where, 0);
      return /month/.test(tCell) ? 'months' : 'years';
    });
  });

  it('ci-halfyearly-interest: r ÷ 2 for 2n half-years, less the principal', () => {
    probe('Q05.ci-halfyearly-interest', ['1-year', '2-years', '3-years'], (q, where) => {
      const [p, r, n] = row(q) as [number, number, number];
      expect(freqIn(said(q)), where).toBe(2);
      expectShows(q, grow(p, r / 2, 2 * n) - p, where, 0);
      return `${n}-year${n === 1 ? '' : 's'}`;
    });
  });

  it('amount-two-successive-rates: one growth factor per year', () => {
    probe('Q05.amount-two-successive-rates', ['2-years', '3-years'], (q, where) => {
      const p = rupeesIn(q.prompt.text)[0] as number;
      const rates = rows(q).map((rw) => num(rw[1]));
      expectShows(q, rates.reduce((a, r) => a * (1 + r / 100), p), where, 0);
      return `${rates.length}-years`;
    });
  });

  it('ci-rate-from-amounts: the n-th root of amount ÷ principal', () => {
    probe('Q05.ci-rate-from-amounts', ['2-years', '3-years'], (q, where) => {
      const [p, a, n] = row(q) as [number, number, number];
      expectShows(q, ((a / p) ** (1 / n) - 1) * 100, where, 2);
      return `${n}-years`;
    });
  });

  it('ci-principal-from-amount: amount ÷ (1 + r/100)^n', () => {
    probe('Q05.ci-principal-from-amount', ['2-years', '3-years'], (q, where) => {
      const [a, r, n] = row(q) as [number, number, number];
      expectShows(q, a / (1 + r / 100) ** n, where, 0);
      return `${n}-years`;
    });
  });

  it('ci-split-sum-equal-amounts: shares in the ratio of the growth for the extra years', () => {
    probe('Q05.ci-split-sum-equal-amounts', ['asks-sooner', 'asks-later'], (q, where) => {
      const t = q.prompt.text;
      const total = rupeesIn(t)[0] as number;
      const r = Number(/at ([\d.]+)% a year/.exec(t)?.[1]);
      const terms = [...t.matchAll(/one for (\S+) that matures after (\d+) years?/g)].map((m) => ({ name: m[1], n: Number(m[2]) }));
      const asked = /deposited for (\S+)\?$/.exec(t)?.[1];
      const mine = terms.find((x) => x.name === asked);
      const theirs = terms.find((x) => x.name !== asked);
      expect(mine && theirs, where).toBeTruthy();
      // x grows for n_mine years, total − x for n_theirs years, to the same amount.
      const gm = (1 + r / 100) ** (mine?.n ?? 0);
      const gt = (1 + r / 100) ** (theirs?.n ?? 0);
      expectShows(q, (total * gt) / (gm + gt), where, 0);
      return (mine?.n ?? 0) < (theirs?.n ?? 0) ? 'asks-sooner' : 'asks-later';
    });
  });

  it('ci-amount-from-factor-table: the printed four-place factors, multiplied', () => {
    probe('Q05.ci-amount-from-factor-table', ['equal-terms', 'different-terms'], (q, where) => {
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const legs = [...t.matchAll(/for (\d+) years? at ([\d.]+)% a year/g)].map((m) => ({ n: Number(m[1]), r: Number(m[2]) }));
      expect(legs, where).toHaveLength(2);
      const h = head(q);
      const factor = (r: number, n: number) => {
        const cell = rows(q)[n - 1]?.[h.indexOf(`${r}%`)] ?? '';
        expect(cell, where).toMatch(/^\d\.\d{4}$/);
        // The printed factor is (1 + r/100)^n to four places.
        expect(Math.abs(Number(cell) - (1 + r / 100) ** n), where).toBeLessThanOrEqual(0.00005 + 1e-12);
        return Number(cell);
      };
      const [a, b] = legs as [{ n: number; r: number }, { n: number; r: number }];
      expect(q.conventions.join(' '), where).toMatch(/four decimal places/);
      expectShows(q, p * factor(a.r, a.n) * factor(b.r, b.n), where, 0);
      return a.n === b.n ? 'equal-terms' : 'different-terms';
    });
  });
});

// ---------------------------------------------------------------- rates

const effective = (r: number, m: number) => ((1 + r / (100 * m)) ** m - 1) * 100;

describe('Q05 probe: effective and nominal rates', () => {
  for (const [id, m] of [['Q05.effective-rate-halfyearly', 2], ['Q05.effective-rate-quarterly', 4]] as const) {
    it(`${id}: (1 + r/${100 * m})^${m} − 1`, () => {
      probe(id, ['effective'], (q, where) => {
        const [rCell, freq] = rows(q)[0] ?? [];
        expect(FREQ[(freq ?? '').toLowerCase()], where).toBe(m);
        expect(freqIn(said(q)), where).toBe(m);
        expectShows(q, effective(num(rCell), m), where, 2);
        return 'effective';
      });
    });
  }

  it('effective-compare-two-offers: the higher effective rate wins, whichever quoted rate it has', () => {
    probe('Q05.effective-compare-two-offers', ['lower-quoted-wins', 'higher-quoted-wins'], (q, where) => {
      const offers = [...q.prompt.text.matchAll(/Deposit ([XY]) pays ([\d.]+)% a year compounded (annually|half-yearly|quarterly|monthly)/g)].map((m) => ({
        label: m[1],
        r: Number(m[2]),
        eff: effective(Number(m[2]), FREQ[m[3] as string] as number),
      }));
      expect(offers, where).toHaveLength(2);
      const [x, y] = offers as [(typeof offers)[0], (typeof offers)[0]];
      const best = x.eff > y.eff ? x : y;
      const other = best === x ? y : x;
      expect(best.eff - other.eff, where).toBeGreaterThan(0.01);
      expect(answerText(q), where).toBe(`Deposit ${best.label}, ${(Math.round(best.eff * 100) / 100).toFixed(2)}%`);
      for (const label of ['X', 'Y']) expect(q.options.filter((o) => o.text.startsWith(`Deposit ${label},`)), where).toHaveLength(2);
      return best.r < other.r ? 'lower-quoted-wins' : 'higher-quoted-wins';
    });
  });

  it('nominal-from-effective: m × ((1 + E)^(1/m) − 1)', () => {
    probe('Q05.nominal-from-effective', ['half-yearly', 'quarterly'], (q, where) => {
      const t = q.prompt.text;
      const e = Number(/effective (?:yearly )?rate of ([\d.]+)%/.exec(t)?.[1]);
      const m = freqIn(t);
      expectShows(q, m * ((1 + e / 100) ** (1 / m) - 1) * 100, where, 2);
      return m === 2 ? 'half-yearly' : 'quarterly';
    });
  });

  it('effective-rate-from-ci-minus-si: the rate from the two-year gap, then its effective rate', () => {
    probe('Q05.effective-rate-from-ci-minus-si', ['half-yearly', 'quarterly'], (q, where) => {
      const t = q.prompt.text;
      const [p, gap] = rupeesIn(t) as [number, number];
      const r = 100 * Math.sqrt(gap / p);
      const m = freqIn(t.slice(t.indexOf('offered')));
      expectShows(q, effective(r, m), where, 2);
      return m === 2 ? 'half-yearly' : 'quarterly';
    });
  });
});

// ---------------------------------------------------------------- the gap between compound and simple interest

describe('Q05 probe: compound minus simple interest', () => {
  it('si-vs-ci-first-year-equal: nothing when compounded yearly, P × (r/200)² when half-yearly', () => {
    probe('Q05.si-vs-ci-first-year-equal', ['annually', 'half-yearly'], (q, where) => {
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const r = Number(/at ([\d.]+)% a year/.exec(t)?.[1]);
      const m = freqIn(t);
      const ci = grow(p, r / m, m) - p;
      const si = (p * r) / 100;
      expectShows(q, ci - si, where, 0);
      return m === 1 ? 'annually' : 'half-yearly';
    });
  });

  it('ci-minus-si-2y: compound interest less simple interest over two years', () => {
    probe('Q05.ci-minus-si-2y', ['gap'], (q, where) => {
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const r = Number(/at ([\d.]+)% a year/.exec(t)?.[1]);
      expect(/2 years/.test(t), where).toBe(true);
      expectShows(q, grow(p, r, 2) - p - (2 * p * r) / 100, where, 0);
      return 'gap';
    });
  });

  it('ci-minus-si-3y: compound interest less simple interest over three years', () => {
    probe('Q05.ci-minus-si-3y', ['gap'], (q, where) => {
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const r = Number(/at ([\d.]+)% a year/.exec(t)?.[1]);
      expect(/3 years/.test(t), where).toBe(true);
      expectShows(q, grow(p, r, 3) - p - (3 * p * r) / 100, where, 0);
      return 'gap';
    });
  });

  it('ci-difference-given-find-principal: two years, three years, or one year compounded half-yearly', () => {
    probe('Q05.ci-difference-given-find-principal', ['two-years', 'three-years', 'half-yearly'], (q, where) => {
      const t = q.prompt.text;
      const gap = rupeesIn(t)[0] as number;
      const r = Number(/at ([\d.]+)% a year/.exec(t)?.[1]);
      // The gap a sum of ₹ 1 gives, worked out in full and scaled.
      let perRupee: number;
      let branch: string;
      if (/compounded half-yearly/.test(t)) {
        perRupee = grow(1, r / 2, 2) - 1 - r / 100;
        branch = 'half-yearly';
      } else if (/3 years/.test(t)) {
        perRupee = grow(1, r, 3) - 1 - (3 * r) / 100;
        branch = 'three-years';
      } else {
        expect(t, where).toMatch(/2 years/);
        perRupee = grow(1, r, 2) - 1 - (2 * r) / 100;
        branch = 'two-years';
      }
      expectShows(q, gap / perRupee, where, 0);
      return branch;
    });
  });

  it('si-ci-mixed-investment: simple part and compound part add to the total interest', () => {
    probe('Q05.si-ci-mixed-investment', ['simple-rate-higher', 'simple-rate-lower'], (q, where) => {
      const t = q.prompt.text;
      const [total, interest] = rupeesIn(t) as [number, number];
      const r1 = Number(/([\d.]+)% a year simple interest/.exec(t)?.[1]);
      const r2 = Number(/([\d.]+)% a year compounded annually/.exec(t)?.[1]);
      const b2 = (1 + r2 / 100) ** 2 - 1;
      const x = (interest - total * b2) / ((2 * r1) / 100 - b2);
      expectShows(q, x, where, 0);
      return r1 > r2 ? 'simple-rate-higher' : 'simple-rate-lower';
    });
  });

  it('loan-equal-rates-comparison: each loan’s interest to the rupee, then the difference', () => {
    const branches = ['simple', 'annual'].flatMap((b) => ['half-yearly', 'quarterly', 'monthly'].map((m) => `${b}/${m}`));
    probe('Q05.loan-equal-rates-comparison', branches, (q, where) => {
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const r = Number(/quote(?:d at)? ([\d.]+)% a year/.exec(t)?.[1]);
      const n = Number(/for (\d+) years?/.exec(t)?.[1]);
      const terms = [...t.matchAll(/charges (simple interest|interest compounded (annually|half-yearly|quarterly|monthly))/g)].map((m) => m[2] ?? 'simple');
      expect(terms, where).toHaveLength(2);
      const cost = (term: string) => Math.round(term === 'simple' ? (p * r * n) / 100 : grow(p, r / (FREQ[term] as number), (FREQ[term] as number) * n) - p);
      expect(q.conventions.join(' '), where).toMatch(/nearest rupee/);
      expectShows(q, Math.abs(cost(terms[1] as string) - cost(terms[0] as string)), where, 0);
      return `${terms[0] === 'simple' ? 'simple' : 'annual'}/${terms[1]}`;
    });
  });
});

// ---------------------------------------------------------------- growth and decline

describe('Q05 probe: growth, doubling and reducing balance', () => {
  it('reducing-balance-value: cost × (1 − r/100)^n', () => {
    probe('Q05.reducing-balance-value', ['2-years', '3-years', '4-years'], (q, where) => {
      const [cost, r, n] = row(q) as [number, number, number];
      expectShows(q, cost * (1 - r / 100) ** n, where, 0);
      return `${n}-years`;
    });
  });

  it('depreciation-find-rate: 1 − the n-th root of value ÷ cost', () => {
    probe('Q05.depreciation-find-rate', ['2-years', '3-years'], (q, where) => {
      const [cost, value, n] = row(q) as [number, number, number];
      expectShows(q, (1 - (value / cost) ** (1 / n)) * 100, where, 2);
      return `${n}-years`;
    });
  });

  it('population-growth: forward or back by (1 + r/100)^n', () => {
    probe('Q05.population-growth', ['forward', 'back'], (q, where) => {
      const t = q.prompt.text;
      const known = num(/is ([\d,]+) in/.exec(t)?.[1]);
      const r = Number(/by ([\d.]+)% a year/.exec(t)?.[1]);
      const yearsIn = [...t.matchAll(/in (\d{4})/g)].map((m) => Number(m[1]));
      const n = Math.abs((yearsIn[1] as number) - (yearsIn[0] as number));
      const back = /earlier/.test(t);
      expectShows(q, back ? known / (1 + r / 100) ** n : known * (1 + r / 100) ** n, where, 0);
      return back ? 'back' : 'forward';
    });
  });

  it('ci-time-from-doubling-log: log k ÷ log g with the printed logs, in years', () => {
    probe('Q05.ci-time-from-doubling-log', ['double/annually', 'double/half-yearly', 'triple/annually', 'triple/half-yearly'], (q, where) => {
      const t = q.prompt.text;
      const k = /double/.test(t) ? 2 : 3;
      const m = freqIn(t);
      const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
      const logK = Number(new RegExp(`log ${k} = (0\\.\\d{4})`).exec(t)?.[1]);
      const g = Number(/log (1\.\d+) = /.exec(t)?.[1]);
      const logG = Number(/log 1\.\d+ = (0\.\d{4})/.exec(t)?.[1]);
      // The printed figures are the true logs to four places, and g is the growth per period.
      expect(Math.abs(logK - Math.log10(k)), where).toBeLessThanOrEqual(0.00005);
      expect(Math.abs(logG - Math.log10(g)), where).toBeLessThanOrEqual(0.00005);
      expect(g, where).toBeCloseTo(1 + r / (100 * m), 10);
      expect(q.conventions.join(' '), where).toMatch(/one decimal place/);
      expectShows(q, logK / logG / m, where, 1);
      // The exact logs give the same answer to one decimal place.
      expect(num(answerText(q)), where).toBeCloseTo(Math.round((Math.log(k) / (m * Math.log(1 + r / (100 * m)))) * 10) / 10, 6);
      return `${k === 2 ? 'double' : 'triple'}/${m === 1 ? 'annually' : 'half-yearly'}`;
    });
  });
});

describe('Q05 probe coverage', () => {
  it('probes every Q05 template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
