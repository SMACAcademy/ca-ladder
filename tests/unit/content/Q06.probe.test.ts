/**
 * Examiner probe for Q06. Every answer is recomputed from the printed question alone (prompt text,
 * tables, printed factors and conventions) with plain arithmetic written here, for seeds 1000 to
 * 1300 of every template. Every wrong option is recomputed too, from the slip its mistake names, so
 * a distractor that is not the exact result of its named slip fails. Each test records which branch
 * every seed took (payment interval, verdict, which project wins, whether two printed powers
 * coincide, and so on) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q06';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

/** First number in a string: '₹ 1,20,000', '7.5% a year', '6.0 years', '0.7513'. */
function num(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rows = (q: McqQuestion): string[][] => q.prompt.tables?.[0]?.rows ?? [];
const row = (q: McqQuestion, r = 0): number[] => (rows(q)[r] ?? []).map(num);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const yearRateIn = (t: string) => num(/(\d+(?:\.\d+)?)% a year/.exec(t)?.[1]);
const FREQ: Record<string, number> = { annually: 1, 'half-yearly': 2, quarterly: 4, monthly: 12 };
function freqOf(q: McqQuestion): number {
  const m = /compounded (annually|half-yearly|quarterly|monthly)/.exec(q.conventions.join(' '));
  if (!m) throw new Error('no compounding stated');
  return FREQ[m[1] as string] as number;
}
const round = (x: number, dp = 0) => Math.round(x * 10 ** dp + 1e-9) / 10 ** dp;
const r4 = (x: number) => round(x, 4);
const pow = (ratePct: number, n: number) => {
  let v = 1;
  for (let k = 0; k < Math.abs(n); k++) v *= 1 + ratePct / 100;
  return n < 0 ? 1 / v : v;
};

/** Every '(1.08)^5 = 1.4693' printed in the prompt. */
function printedPowers(q: McqQuestion): { base: number; n: number; value: number }[] {
  return [...q.prompt.text.matchAll(/\((\d+(?:\.\d+)?)\)\^(-?\d+) = (\d+\.\d+)/g)].map((m) => ({ base: Number(m[1]), n: Number(m[2]), value: Number(m[3]) }));
}
/** The printed value of (1 + r/100)^n, checked against the true power to four decimals. */
function printed(q: McqQuestion, ratePct: number, n: number, where: string): number {
  const base = 1 + ratePct / 100;
  const hit = printedPowers(q).find((p) => Math.abs(p.base - base) < 1e-9 && p.n === n);
  expect(hit, `${where}: (${base})^${n} not printed in "${q.prompt.text}"`).toBeDefined();
  expect(hit?.value, `${where}: printed (${base})^${n}`).toBeCloseTo(r4(pow(ratePct, n)), 9);
  return hit?.value ?? NaN;
}

const signed = (v: number) => (round(v) < 0 ? `−${formatRupees(-round(v))}` : formatRupees(round(v)));

// ---------------------------------------------------------------- checks

/** The printed answer is `expected` shown to `dp` places; a rounded figure needs a stated rounding. */
function expectShows(q: McqQuestion, expected: number, where: string, dp = 0): void {
  const text = answerText(q);
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  expect((m?.[1] ?? '').length, `${where}: decimals of ${text}`).toBe(dp);
  const shown = num(text);
  expect(Math.abs(shown - expected), `${where}: shows ${text}, expected ${expected}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-7 * Math.max(1, expected));
  if (Math.abs(shown - expected) > 1e-6 * Math.max(1, expected)) {
    expect(q.conventions.join(' '), `${where}: rounded without a stated rounding`).toMatch(/nearest rupee|decimal place|Round each/);
  }
}

/** Four distinct options, one key slip on a wrong option, a named slip on every wrong option, clean text. */
function expectWellFormed(q: McqQuestion, where: string): void {
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/study material|\bthe book\b|\bpage \d|\bchapter\b/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him|hers|himself|herself)\b/i);
  }
  // No power is printed twice in one prompt.
  const ps = printedPowers(q).map((p) => `${p.base}^${p.n}`);
  expect(new Set(ps).size, `${where}: a power printed twice`).toBe(ps.length);
}

type Slip = [RegExp, number | string];

/**
 * Every wrong option is the exact result of the slip its mistake names: numbers to the shown
 * decimals, text options exactly. A mistake that matches no known slip fails.
 */
function expectSlips(q: McqQuestion, where: string, slips: Slip[], dp = 0): void {
  for (const e of q.errors) {
    const shown = optionText(q, e.value);
    const hit = slips.find(([re]) => re.test(e.mistake));
    expect(hit, `${where}: unknown slip "${e.mistake}"`).toBeDefined();
    const want = hit?.[1];
    if (typeof want === 'string') expect(shown, `${where}: ${e.mistake}`).toBe(want);
    else expect(Math.abs(num(shown) - (want ?? NaN)), `${where}: "${e.mistake}" shows ${shown}, slip gives ${want}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-7 * Math.max(1, Math.abs(want ?? 0)));
  }
}

/** Run `check` over the probe seeds; it returns the branch the seed took. Every branch must appear. */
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

const variant = (t: string, labels: [RegExp, string][]): string => labels.find(([re]) => re.test(t))?.[1] ?? 'unknown';

// ---------------------------------------------------------------- c1: words and timing

const DEFINITIONS: Record<string, string> = {
  Annuity: 'A series of equal payments made at equal intervals of time.',
  'Ordinary annuity': 'An annuity whose payments are made at the end of each period.',
  'Annuity due': 'An annuity whose payments are made at the beginning of each period.',
  Perpetuity: 'An annuity whose payments go on for ever.',
  'Sinking fund': 'A fund built up by regular deposits, with interest, to meet a known sum needed at a future date.',
  'Present value': 'The sum which, invested today at the given rate, would grow to a stated future amount.',
  'Future value': 'What a sum, or a series of payments, will have grown to with interest by a later date.',
  'Net present value': 'The present value of a project’s cash inflows less the present value of its cash outflows.',
  'Discount factor': 'The present value of ₹ 1 receivable at the end of a stated number of periods.',
};

describe('Q06 probe: words and timing', () => {
  it('definition-mcq: the term and its meaning match, every wrong option is another term', () => {
    probe('Q06.definition-mcq', ['ask-term', 'ask-meaning'], (q, where) => {
      const t = q.prompt.text;
      const quotedTerm = /“([^”]+)”/.exec(t)?.[1] ?? '';
      if (DEFINITIONS[quotedTerm] !== undefined) {
        expect(answerText(q), where).toBe(DEFINITIONS[quotedTerm]);
        for (const o of q.options) expect(Object.values(DEFINITIONS), where).toContain(o.text);
        return 'ask-meaning';
      }
      const term = Object.keys(DEFINITIONS).find((k) => t.includes(DEFINITIONS[k] as string));
      expect(term, where).toBeDefined();
      expect(answerText(q), where).toBe(term);
      for (const o of q.options) expect(Object.keys(DEFINITIONS), where).toContain(o.text);
      return 'ask-term';
    });
  });

  it('which-value-needed: timing words and the date asked for fix the value', () => {
    const NAMES: Record<string, string> = {
      'fv-ord': 'Future value of an ordinary annuity',
      'pv-ord': 'Present value of an ordinary annuity',
      'fv-due': 'Future value of an annuity due',
      'pv-due': 'Present value of an annuity due',
      'pv-perp': 'Present value of a perpetuity',
      'pv-single': 'Present value of a single sum',
    };
    probe('Q06.which-value-needed', Object.keys(NAMES), (q, where) => {
      const t = q.prompt.text;
      const today = /today/.test(t);
      const later = /when the term ends/.test(t);
      expect(today !== later, where).toBe(true);
      let need: string;
      if (/a single payment/.test(t)) need = 'pv-single';
      else if (/for ever/.test(t)) need = 'pv-perp';
      else if (/at the start of every/.test(t)) need = today ? 'pv-due' : 'fv-due';
      else if (/at the end of every/.test(t)) need = today ? 'pv-ord' : 'fv-ord';
      else throw new Error(`${where}: no timing words`);
      expect(answerText(q), where).toBe(NAMES[need]);
      expect(q.conventions, where).toContain('Interest is compounded annually.');
      return need;
    });
  });

  it('rule-identify-formula: exactly one offered expression equals the value asked for', () => {
    /** My own reading of an offered expression. */
    function value(expr: string): number {
      const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
      let m = /^₹ ([\d,]+) × \[\(([\d.]+)\)\^(\d+) − 1\] ÷ ([\d.]+)(?: × ([\d.]+))?$/.exec(expr);
      if (m) return ((n(m[1]) * (n(m[2]) ** n(m[3]) - 1)) / n(m[4])) * (m[5] ? n(m[5]) : 1);
      m = /^₹ ([\d,]+) × \[1 − \(([\d.]+)\)\^-(\d+)\] ÷ ([\d.]+)(?: × ([\d.]+))?$/.exec(expr);
      if (m) return ((n(m[1]) * (1 - n(m[2]) ** -n(m[3]))) / n(m[4])) * (m[5] ? n(m[5]) : 1);
      m = /^₹ ([\d,]+) × ([\d.]+) ÷ \[\(([\d.]+)\)\^(\d+) − 1\]$/.exec(expr);
      if (m) return (n(m[1]) * n(m[2])) / (n(m[3]) ** n(m[4]) - 1);
      m = /^₹ ([\d,]+) × ([\d.]+) ÷ \[1 − \(([\d.]+)\)\^-(\d+)\]$/.exec(expr);
      if (m) return (n(m[1]) * n(m[2])) / (1 - n(m[3]) ** -n(m[4]));
      m = /^₹ ([\d,]+) × (\d+)$/.exec(expr);
      if (m) return n(m[1]) * n(m[2]);
      m = /^₹ ([\d,]+) ÷ (\d+)$/.exec(expr);
      if (m) return n(m[1]) / n(m[2]);
      m = /^₹ ([\d,]+) × \(([\d.]+)\)\^(-?\d+)$/.exec(expr);
      if (m) return n(m[1]) * n(m[2]) ** Number(m[3]);
      throw new Error(`unreadable expression ${expr}`);
    }
    probe('Q06.rule-identify-formula', ['fv-ord', 'pv-ord', 'fv-due', 'pv-due', 'sinking'], (q, where) => {
      const t = q.prompt.text;
      const a = rupeesIn(t)[0] ?? NaN;
      const r = yearRateIn(t);
      const i = r / 100;
      const n = num(/for (\d+) years|end of (\d+) years/.exec(t)?.slice(1).find((x) => x !== undefined));
      const due = /beginning of each year/.test(t);
      let fvSum = 0;
      for (let k = 0; k < n; k++) fvSum = fvSum * (1 + i) + 1;
      let pvSum = 0;
      for (let k = 1; k <= n; k++) pvSum += pow(r, -k);
      let want: number;
      let branch: string;
      if (/sinking fund/.test(t)) {
        want = a / fvSum;
        branch = 'sinking';
      } else if (/today/.test(t)) {
        want = a * pvSum * (due ? 1 + i : 1);
        branch = due ? 'pv-due' : 'pv-ord';
      } else {
        want = a * fvSum * (due ? 1 + i : 1);
        branch = due ? 'fv-due' : 'fv-ord';
      }
      expect(q.conventions.join(' '), where).toMatch(due ? /beginning of its period/ : /end of its period/);
      const hits = q.options.filter((o) => Math.abs(value(o.text) - want) <= 1e-6 * want);
      expect(hits.map((o) => o.id), where).toEqual([q.answer]);
      return branch;
    });
  });
});

// ---------------------------------------------------------------- c2 and c3: ordinary annuities

describe('Q06 probe: ordinary annuities', () => {
  it('fv-ordinary-annuity: A × (F − 1) ÷ i with the printed F', () => {
    probe('Q06.fv-ordinary-annuity', ['deposit', 'transfer', 'find'], (q, where) => {
      const [a = NaN, r = NaN, n = NaN] = row(q);
      const i = r / 100;
      const F = printed(q, r, n, where);
      const ans = (a * (F - 1)) / i;
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/start of each year/, ans * (1 + i)],
        [/Added the payments/, a * n],
        [/single payment/, a * F],
        [/whole term/, a * n * F],
        [/present value/, (a * (1 - 1 / F)) / i],
      ]);
      return variant(q.prompt.text, [[/deposits/, 'deposit'], [/transfers/, 'transfer'], [/^Find/, 'find']]);
    });
  });

  it('pv-ordinary-annuity: A × (1 − D) ÷ i with the printed D', () => {
    probe('Q06.pv-ordinary-annuity', ['pension', 'offer', 'find'], (q, where) => {
      const [a = NaN, r = NaN, n = NaN] = row(q);
      const i = r / 100;
      const D = printed(q, r, -n, where);
      const ans = (a * (1 - D)) / i;
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/start of each year/, ans * (1 + i)],
        [/Added the payments/, a * n],
        [/for the full/, a * n * D],
        [/future value/, (a * (1 / D - 1)) / i],
        [/only the last/, a * D],
      ]);
      return variant(q.prompt.text, [[/pension/, 'pension'], [/buyer offers/, 'offer'], [/^Find/, 'find']]);
    });
  });

  it('fv-annuity-periodic: rate ÷ m for years × m payments', () => {
    probe('Q06.fv-annuity-periodic', ['2', '4', '12'], (q, where) => {
      const [a = NaN, r = NaN, y = NaN] = row(q);
      const m = freqOf(q);
      const ip = r / m;
      const N = m * y;
      const F = printed(q, ip, N, where);
      const ans = (a * (F - 1)) / (ip / 100);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Added each year/, (a * m * (pow(r, y) - 1)) / (r / 100)],
        [/yearly rate/, (a * (pow(r, N) - 1)) / (r / 100)],
        [/Did not multiply the years/, (a * (pow(ip, y) - 1)) / (ip / 100)],
        [/start of each/, ans * (1 + ip / 100)],
        [/Added the payments/, a * N],
      ]);
      return String(m);
    });
  });

  it('annuity-interest-earned: balance less the deposits', () => {
    probe('Q06.annuity-interest-earned', ['person', 'firm'], (q, where) => {
      const t = q.prompt.text;
      const a = rupeesIn(t)[0] ?? NaN;
      const n = num(/for (\d+) years/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const F = printed(q, r, n, where);
      const fv = (a * (F - 1)) / i;
      expectShows(q, fv - n * a, where);
      expectSlips(q, where, [
        [/every deposit interest for the whole term/, n * a * (F - 1)],
        [/simple interest on each deposit/, (a * i * n * (n - 1)) / 2],
        [/start of each year/, fv * (1 + i) - n * a],
        [/simple interest on all/, n * a * i * n],
        [/final balance/, fv],
      ]);
      return /sets aside/.test(t) ? 'firm' : 'person';
    });
  });

  it('pv-annuity-periodic: rate ÷ m for years × m payments, discounted', () => {
    probe('Q06.pv-annuity-periodic', ['2', '4', '12'], (q, where) => {
      const [a = NaN, r = NaN, y = NaN] = row(q);
      const m = freqOf(q);
      const ip = r / m;
      const N = m * y;
      const D = printed(q, ip, -N, where);
      const ans = (a * (1 - D)) / (ip / 100);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Added each year/, (a * m * (1 - pow(r, -y))) / (r / 100)],
        [/yearly rate/, (a * (1 - pow(r, -N))) / (r / 100)],
        [/Did not multiply the years/, (a * (1 - pow(ip, -y))) / (ip / 100)],
        [/start of each/, ans * (1 + ip / 100)],
        [/Added the payments/, a * N],
      ]);
      return String(m);
    });
  });

  it('loan-instalment-from-pv: loan × i ÷ (1 − D)', () => {
    probe('Q06.loan-instalment-from-pv', ['borrow', 'credit'], (q, where) => {
      const [L = NaN, r = NaN, n = NaN] = row(q);
      const i = r / 100;
      const D = printed(q, r, -n, where);
      const ans = (L * i) / (1 - D);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Divided the loan/, L / n],
        [/simple interest/, (L * (1 + n * i)) / n],
        [/future-value/, (L * i) / (1 / D - 1)],
        [/start of each year/, ans / (1 + i)],
        [/Grew the loan/, L / D / n],
      ]);
      return /borrows/.test(q.prompt.text) ? 'borrow' : 'credit';
    });
  });

  it('pv-deferred-annuity: annuity value a year before the first payment, then discounted, each step rounded', () => {
    probe('Q06.pv-deferred-annuity', ['same-power', 'two-powers'], (q, where) => {
      const [a = NaN, r = NaN, n = NaN, first = NaN] = row(q);
      const i = r / 100;
      const d = first - 1;
      const Dn = printed(q, r, -n, where);
      const Dd = printed(q, r, -d, where);
      expect(q.conventions, where).toContain('Round each step of the working to the nearest rupee.');
      const atD = round((a * (1 - Dn)) / i);
      const ans = round(atD * Dd);
      expectShows(q, ans, where);
      // A true value from each payment discounted on its own, to within the printed factors' rounding.
      let exact = 0;
      for (let t = first; t < first + n; t++) exact += a * pow(r, -t);
      expect(Math.abs(ans - exact), where).toBeLessThanOrEqual((a / i) * 2 * 0.00006 + 2);
      const slips: Slip[] = [
        [/Did not discount for the years/, atD],
        [new RegExp(`Discounted for ${d + 1} years\\.$`), ans / (1 + i)],
        [new RegExp(`Discounted for ${d - 1} years? only`), atD / pow(r, d - 1)],
        [/plain total/, a * n * Dd],
      ];
      expectSlips(q, where, slips);
      return n === d ? 'same-power' : 'two-powers';
    });
  });

  it('loan-balance-after-instalments: present value of the instalments left, with the printed factor', () => {
    probe('Q06.loan-balance-after-instalments', ['k-equals-left', 'k-differs'], (q, where) => {
      const [L = NaN, r = NaN, inst = NaN, n = NaN, k = NaN] = row(q);
      const i = r / 100;
      const left = n - k;
      // The printed instalment repays the loan.
      expect(inst, where).toBe(round((L * i) / (1 - pow(r, -n))));
      const D = printed(q, r, -left, where);
      const ans = (inst * (1 - D)) / i;
      expectShows(q, ans, where);
      // Within a few rupees of rolling the loan forward a year at a time.
      let bal = L;
      for (let j = 0; j < k; j++) bal = bal * (1 + i) - inst;
      expect(Math.abs(round(ans) - bal), where).toBeLessThanOrEqual(L * 0.0003 + 20);
      expectSlips(q, where, [
        [/without allowing for interest/, L - k * inst],
        [/remaining instalments without/, left * inst],
        [/same share/, (L * left) / n],
        [/instalments paid off the loan/, L - (inst * (1 - (k === left ? D : pow(r, -k)))) / i],
      ]);
      return k === left ? 'k-equals-left' : 'k-differs';
    });
  });

  it('annuity-years-by-log: deposits counted year by year reach the target; logs as printed', () => {
    probe('Q06.annuity-years-by-log', ['4', '5', '6', '7', '8', '9', '10'], (q, where) => {
      const t = q.prompt.text;
      const [a = NaN, target = NaN] = rupeesIn(t);
      const r = yearRateIn(t);
      const i = r / 100;
      let bal = 0;
      let n = 0;
      while (bal < target - 0.5) {
        bal = bal * (1 + i) + a;
        n += 1;
      }
      expect(Math.abs(bal - target), where).toBeLessThanOrEqual(0.5);
      const logs = [...t.matchAll(/log (\d+(?:\.\d+)?) = (\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      expect(logs.length, where).toBe(2);
      const [[x, lx] = [NaN, NaN], [b, lb] = [NaN, NaN]] = logs;
      expect(x, where).toBeCloseTo(r4(1 + (target * i) / a), 9);
      expect(lx, where).toBeCloseTo(r4(Math.log10(x)), 9);
      expect(b, where).toBeCloseTo(1 + i, 9);
      expect(lb, where).toBeCloseTo(r4(Math.log10(1 + i)), 9);
      expect(round(lx / lb, 1), where).toBe(n);
      expectShows(q, n, where, 1);
      expectSlips(
        q,
        where,
        [
          [/Divided the target/, target / a],
          [/start of each year/, r4(Math.log10(1 + (target * i) / (a * (1 + i)))) / lb],
          [/logarithm of target/, r4(Math.log10(target / a)) / lb],
          [/Took a year off/, n - 1],
          [/Added a year/, n + 1],
        ],
        1,
      );
      return String(n);
    });
  });

  it('fv-annuity-then-grow: balance after the deposits, then grown as a single sum, each step rounded', () => {
    probe('Q06.fv-annuity-then-grow', ['same-power', 'two-powers'], (q, where) => {
      const t = q.prompt.text;
      const a = rupeesIn(t)[0] ?? NaN;
      const r = yearRateIn(t);
      const i = r / 100;
      const n = num(/for (\d+) years?/.exec(t)?.[1]);
      const k = num(/(?:another|further) (\d+) years?/.exec(t)?.[1]);
      const Fn = printed(q, r, n, where);
      const Fk = printed(q, r, k, where);
      const atN = round((a * (Fn - 1)) / i);
      const ans = round(atN * Fk);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Stopped/, atN],
        [/years of deposits/, (a * (Fn * Fk - 1)) / i],
        [/simple interest/, atN * (1 + k * i)],
        [/Left out the interest earned/, a * n * Fk],
      ]);
      return n === k ? 'same-power' : 'two-powers';
    });
  });
});

// ---------------------------------------------------------------- c4: annuity due

describe('Q06 probe: annuity due', () => {
  it('fv-annuity-due: ordinary value × (1 + i)', () => {
    probe('Q06.fv-annuity-due', ['plan', 'fund', 'find'], (q, where) => {
      const [a = NaN, r = NaN, n = NaN] = row(q);
      const i = r / 100;
      const F = printed(q, r, n, where);
      const ord = (a * (F - 1)) / i;
      expectShows(q, ord * (1 + i), where);
      expectSlips(q, where, [
        [/end of each year/, ord],
        [/two extra years/, ord * (1 + i) ** 2],
        [/Added the payments/, a * n],
        [/extra payment/, ord + a],
        [/whole term/, a * n * F],
      ]);
      return variant(q.prompt.text, [[/savings plan/, 'plan'], [/in a fund/, 'fund'], [/^Find/, 'find']]);
    });
  });

  it('pv-annuity-due: ordinary value × (1 + i)', () => {
    probe('Q06.pv-annuity-due', ['shop', 'lease', 'find'], (q, where) => {
      const [a = NaN, r = NaN, n = NaN] = row(q);
      const i = r / 100;
      const D = printed(q, r, -n, where);
      const ord = (a * (1 - D)) / i;
      expectShows(q, ord * (1 + i), where);
      expectSlips(q, where, [
        [/end of each year/, ord],
        [new RegExp(`Counted ${n + 1} payments`), a + ord],
        [/one extra year/, ord / (1 + i)],
        [/Added the payments/, a * n],
      ]);
      return variant(q.prompt.text, [[/lets out a shop/, 'shop'], [/on lease/, 'lease'], [/^Find/, 'find']]);
    });
  });

  it('fv-due-minus-ordinary: the ordinary value × i, which is A × (F − 1)', () => {
    probe('Q06.fv-due-minus-ordinary', ['person', 'firm'], (q, where) => {
      const t = q.prompt.text;
      const a = rupeesIn(t)[0] ?? NaN;
      const n = num(/for (\d+) years/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const F = printed(q, r, n, where);
      // Annuity due less ordinary annuity, each built a year at a time from the printed factor's base.
      const ans = a * (F - 1);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/just has one more payment/, a],
        [/single payment/, a * i],
        [/payment alone/, a * n * i],
        [/whole value/, ((a * (F - 1)) / i) * (1 + i)],
        [/extra payment at the start/, a * F],
      ]);
      return /can pay/.test(t) ? 'firm' : 'person';
    });
  });

  it('pv-annuity-due-periodic: rate ÷ m, ordinary value × (1 + rate per period)', () => {
    probe('Q06.pv-annuity-due-periodic', ['2', '4', '12'], (q, where) => {
      const [a = NaN, r = NaN, y = NaN] = row(q);
      const m = freqOf(q);
      const ip = r / m;
      const N = m * y;
      const D = printed(q, ip, -N, where);
      const ord = (a * (1 - D)) / (ip / 100);
      expectShows(q, ord * (1 + ip / 100), where);
      expectSlips(q, where, [
        [/paid at the end of each/, ord],
        [/yearly rate/, ((a * (1 - pow(r, -N))) / (r / 100)) * (1 + r / 100)],
        [/Did not multiply the years/, ((a * (1 - pow(ip, -y))) / (ip / 100)) * (1 + ip / 100)],
        [/Added the payments/, a * N],
      ]);
      return String(m);
    });
  });

  it('annuity-due-payment-from-price: price ÷ annuity-due factor', () => {
    probe('Q06.annuity-due-payment-from-price', ['tractor', 'lease'], (q, where) => {
      const t = q.prompt.text;
      const price = rupeesIn(t)[0] ?? NaN;
      const n = num(/for (\d+) (?:equal|years)/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const D = printed(q, r, -n, where);
      const ans = price / (((1 - D) / i) * (1 + i));
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/end of each year/, (price * i) / (1 - D)],
        [/Divided the price/, price / n],
        [/Grew the ordinary payment/, ((price * i) / (1 - D)) * (1 + i)],
        [/future-value/, (price * i) / (1 / D - 1)],
      ]);
      return /tractor/.test(t) ? 'tractor' : 'lease';
    });
  });
});

// ---------------------------------------------------------------- c5: sinking funds

describe('Q06 probe: sinking funds', () => {
  it('sinking-fund-deposit: S × i ÷ (F − 1)', () => {
    probe('Q06.sinking-fund-deposit', ['debentures', 'term loan', 'payment', 'ready'], (q, where) => {
      const t = q.prompt.text;
      const S = rupeesIn(t)[0] ?? NaN;
      const n = num(/end of (\d+) years/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const F = printed(q, r, n, where);
      const ans = (S * i) / (F - 1);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Divided the sum/, S / n],
        [/start of each year/, ans / (1 + i)],
        [/present-value annuity factor/, (S * i) / (1 - 1 / F)],
        [/single sum/, S / F],
      ]);
      return variant(t, [[/debentures/, 'debentures'], [/term loan/, 'term loan'], [/meet a payment/, 'payment'], [/ready/, 'ready']]);
    });
  });

  it('sinking-fund-replacement: (cost − scrap) × i ÷ (F − 1)', () => {
    probe('Q06.sinking-fund-replacement', ['replace', 'buy'], (q, where) => {
      const t = q.prompt.text;
      const [cost = NaN, scrap = NaN] = row(q);
      const n = num(/end of (\d+) years/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const F = printed(q, r, n, where);
      const ans = ((cost - scrap) * i) / (F - 1);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Left out the scrap/, (cost * i) / (F - 1)],
        [/Divided the sum/, (cost - scrap) / n],
        [/Added the scrap/, ((cost + scrap) * i) / (F - 1)],
        [/start of each year/, ans / (1 + i)],
      ]);
      return /plans to buy/.test(t) ? 'buy' : 'replace';
    });
  });

  it('sinking-fund-rising-cost: price grown by the printed factor and rounded, less scrap, then the deposit', () => {
    probe('Q06.sinking-fund-rising-cost', ['owns', 'must'], (q, where) => {
      const t = q.prompt.text;
      const [today = NaN, scrap = NaN] = row(q);
      const n = num(/(?:end of|after) (\d+) years/.exec(t)?.[1]);
      const g = num(/rise by (\d+(?:\.\d+)?)%/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const G = printed(q, g, n, where);
      const F = printed(q, r, n, where);
      const future = round(today * G);
      const ans = ((future - scrap) * i) / (F - 1);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/today’s price/, ((today - scrap) * i) / (F - 1)],
        [/Left out the scrap/, (future * i) / (F - 1)],
        [/Divided the sum/, (future - scrap) / n],
        [/simple interest/, ((today * (1 + (g * n) / 100) - scrap) * i) / (F - 1)],
      ]);
      return /owns/.test(t) ? 'owns' : 'must';
    });
  });
});

// ---------------------------------------------------------------- c6: single sums

describe('Q06 probe: single sums', () => {
  it('pv-single-sum: S ÷ printed (1 + i)^n', () => {
    probe('Q06.pv-single-sum', ['receive', 'expects', 'invest'], (q, where) => {
      const [S = NaN, r = NaN, n = NaN] = row(q);
      const i = r / 100;
      const F = printed(q, r, n, where);
      expectShows(q, S / F, where);
      expectSlips(q, where, [
        [/simple interest/, S / (1 + n * i)],
        [/interest on the sum off/, S * (1 - n * i)],
        [/Grew the sum/, S * F],
        [new RegExp(`Discounted for ${n - 1} years?\\.`), S / pow(r, n - 1)],
        [/discount instead/, S - S / F],
      ]);
      return variant(q.prompt.text, [[/will receive/, 'receive'], [/expects/, 'expects'], [/invest today/, 'invest']]);
    });
  });

  it('discount-factor: 1 divided by (1 + i), n times over, to four decimals', () => {
    probe('Q06.discount-factor', ['table', 'report', 'loan offer'], (q, where) => {
      const t = q.prompt.text;
      const n = num(/(\d+) years?|end of year (\d+)/.exec(t)?.slice(1).find((x) => x !== undefined));
      const r = yearRateIn(t);
      const i = r / 100;
      let v = 1;
      for (let k = 0; k < n; k++) v /= 1 + i;
      expectShows(q, v, where, 4);
      expectSlips(
        q,
        where,
        [
          [/Multiplied by \(1 −/, (1 - i) ** n],
          [/simple interest/, 1 / (1 + n * i)],
          [/compound factor/, pow(r, n)],
          [new RegExp(`Discounted for ${n - 1} years?\\.`), pow(r, -(n - 1))],
          [new RegExp(`Took ${n} ×`), 1 - n * i],
        ],
        4,
      );
      return variant(t, [[/building a table/, 'table'], [/project report/, 'report'], [/loan offer/, 'loan offer']]);
    });
  });

  it('pv-single-sum-periodic: rate ÷ m for years × m periods', () => {
    probe('Q06.pv-single-sum-periodic', ['2', '4'], (q, where) => {
      const [S = NaN, r = NaN, y = NaN] = row(q);
      const m = freqOf(q);
      const ip = r / m;
      const N = m * y;
      const F = printed(q, ip, N, where);
      expectShows(q, S / F, where);
      expectSlips(q, where, [
        [/once a year/, S / pow(r, y)],
        [/Did not multiply the years/, S / pow(ip, y)],
        [/Did not divide/, S / pow(r, N)],
        [/simple interest/, S / (1 + (r * y) / 100)],
      ]);
      return String(m);
    });
  });

  it('pv-two-future-sums: each sum discounted from its own date and rounded, then added', () => {
    probe('Q06.pv-two-future-sums', ['wants', 'must pay'], (q, where) => {
      const t = q.prompt.text;
      const sums = [...t.matchAll(/₹ ([\d,]+) at the end of (\d+) years?/g)].map((m) => [Number((m[1] ?? '').replace(/,/g, '')), Number(m[2])] as const);
      expect(sums.length, where).toBe(2);
      const [[x, n1] = [NaN, NaN], [y, n2] = [NaN, NaN]] = sums;
      const r = yearRateIn(t);
      const i = r / 100;
      const F1 = printed(q, r, n1, where);
      const F2 = printed(q, r, n2, where);
      expect(q.conventions, where).toContain('Round each present value to the nearest rupee before adding them.');
      const p1 = round(x / F1);
      expectShows(q, p1 + round(y / F2), where);
      expectSlips(q, where, [
        [new RegExp(`both sums for ${n2} years`), (x + y) / F2],
        [new RegExp(`both sums for ${n1} years`), (x + y) / F1],
        [/second sum for/, p1 + round(y / (F1 * F2))],
        [/simple interest/, round(x / (1 + n1 * i)) + round(y / (1 + n2 * i))],
        [/without discounting/, x + y],
      ]);
      return /wants/.test(t) ? 'wants' : 'must pay';
    });
  });
});

// ---------------------------------------------------------------- c7: perpetuities

describe('Q06 probe: perpetuities', () => {
  it('perpetuity-pv: payment ÷ rate per period, the first payment one period away', () => {
    probe('Q06.perpetuity-pv', ['1', '2', '4'], (q, where) => {
      const [a = NaN, r = NaN] = row(q);
      const m = freqOf(q);
      const ip = r / m;
      expect(q.conventions.join(' '), where).toMatch(/first payment is made one (year|half-year|quarter) from now/);
      // The payments discounted one by one, for ever.
      let total = 0;
      for (let k = 1, v = 1 / (1 + ip / 100); k < 5000 && a * v > 1e-6; k++, v /= 1 + ip / 100) total += a * v;
      const ans = a / (ip / 100);
      expect(Math.abs(total - ans), where).toBeLessThan(1);
      expectShows(q, ans, where);
      const slips: Slip[] =
        m === 1
          ? [
              [/payment today/, ans + a],
              [/first payment off/, ans - a],
              [/one more year/, ans / (1 + ip / 100)],
            ]
          : [
              [/yearly rate/, a / (r / 100)],
              [/payment today/, ans + a],
              [/Multiplied the payment/, ans * m],
              [/first payment off/, ans - a],
            ];
      expectSlips(q, where, slips);
      return String(m);
    });
  });

  it('growing-perpetuity-pv: next payment ÷ (i − g)', () => {
    probe('Q06.growing-perpetuity-pv', ['fee', 'rent'], (q, where) => {
      const [a1 = NaN, g = NaN, r = NaN] = row(q);
      const ans = (a1 * 100) / (r - g);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Left out the growth/, (a1 * 100) / r],
        [/Added the growth/, (a1 * 100) / (r + g)],
        [/once more/, (a1 * (1 + g / 100) * 100) / (r - g)],
        [/payment today/, ans + a1],
      ]);
      return /licence fee/.test(q.prompt.text) ? 'fee' : 'rent';
    });
  });

  it('perpetuity-payment: fund × rate per period, paid at the compounding interval', () => {
    probe('Q06.perpetuity-payment', ['2', '4'], (q, where) => {
      const t = q.prompt.text;
      const fund = rupeesIn(t)[0] ?? NaN;
      const r = yearRateIn(t);
      const m = freqOf(q);
      const ip = r / m;
      const ans = (fund * ip) / 100;
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/whole year’s interest/, (fund * r) / 100],
        [/made today/, ans / (1 + ip / 100)],
        [/effective yearly rate and divided/, (fund * (pow(ip, m) - 1)) / m],
        [/as an effective yearly rate and took/, fund * ((1 + r / 100) ** (1 / m) - 1)],
      ]);
      return String(m);
    });
  });

  it('growing-perpetuity-rate: next payment ÷ price + g', () => {
    probe('Q06.growing-perpetuity-rate', ['farmland', 'royalty'], (q, where) => {
      const t = q.prompt.text;
      const [price = NaN, a0 = NaN] = rupeesIn(t);
      const g = num(/by (\d+(?:\.\d+)?)% (?:every|each) year/.exec(t)?.[1]);
      const a1 = a0 * (1 + g / 100);
      const ans = (a1 / price) * 100 + g;
      expectShows(q, ans, where, 2);
      expectSlips(
        q,
        where,
        [
          [/just received/, (a0 / price) * 100 + g],
          [/Left out the growth/, (a1 / price) * 100],
          [/once more/, ((a1 * (1 + g / 100)) / price) * 100 + g],
          [/off instead/, Math.abs((a1 / price) * 100 - g)],
        ],
        2,
      );
      return /farmland/.test(t) ? 'farmland' : 'royalty';
    });
  });

  it('deferred-perpetuity: payment ÷ i a year before the first payment, then discounted', () => {
    probe('Q06.deferred-perpetuity', ['2', '3', '4', '5'], (q, where) => {
      const t = q.prompt.text;
      const a = rupeesIn(t)[0] ?? NaN;
      const first = num(/end of year (\d+)/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const d = first - 1;
      const D = printed(q, r, -d, where);
      const level = a / i;
      const ans = round(level * D);
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Did not discount/, level],
        [new RegExp(`Discounted for ${d + 1} years\\.$`), (level * D) / (1 + i)],
        [new RegExp(`Discounted for ${d - 1} years? only`), level / pow(r, d - 1)],
        [/missing payments/, level - d * a],
      ]);
      return String(d);
    });
  });
});

// ---------------------------------------------------------------- c8: NPV (and c3: cash or instalments)

const verdict = (v: number) => (v > 0 ? 'Accept' : 'Reject');
const choice = (v: number) => `${verdict(v)}: NPV ${signed(v)}`;

/** Year rows of a factor table: [year, ...cash columns, factor]. Factors checked against 1 ÷ (1 + i)^t. */
function factorTable(q: McqQuestion, where: string): { cols: number[][]; dfs: number[]; r: number } {
  const t = q.prompt.tables?.[0];
  const head = t?.head ?? [];
  const r = num(/at (\d+(?:\.\d+)?)%/.exec(head[head.length - 1] ?? '')?.[1]);
  const body = (t?.rows ?? []).map((cells) => cells.map(num));
  body.forEach((cells, k) => {
    expect(cells[0], where).toBe(k + 1);
    expect(cells[cells.length - 1], `${where}: factor for year ${k + 1}`).toBeCloseTo(r4(pow(r, -(k + 1))), 9);
  });
  const cols = Array.from({ length: head.length - 2 }, (_, c) => body.map((cells) => cells[c + 1] ?? NaN));
  return { cols, dfs: body.map((cells) => cells[cells.length - 1] ?? NaN), r };
}
const dot = (a: number[], b: number[]) => a.reduce((s, x, k) => s + x * (b[k] ?? NaN), 0);
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

describe('Q06 probe: net present value', () => {
  it('npv-from-present-values: present value of the inflows less the outlay, and the verdict', () => {
    probe('Q06.npv-from-present-values', ['accept', 'reject'], (q, where) => {
      const [outlay = NaN, pvIn = NaN, total = NaN] = row(q);
      const npv = pvIn - outlay;
      expect(answerText(q), where).toBe(choice(npv));
      expectSlips(q, where, [
        [/undiscounted/, choice(total - outlay)],
        [/Added the outlay/, choice(pvIn + outlay)],
        [/in place of the outlay/, choice(pvIn - total)],
        [/Reversed/, `${verdict(-npv)}: NPV ${signed(npv)}`],
        [/Left out the outlay/, choice(pvIn)],
      ]);
      return npv > 0 ? 'accept' : 'reject';
    });
  });

  it('npv-yearly-flows: each inflow × its printed factor, less the outlay', () => {
    probe('Q06.npv-yearly-flows', ['3', '4'], (q, where) => {
      const { cols, dfs } = factorTable(q, where);
      const flows = cols[0] ?? [];
      const outlay = rupeesIn(q.prompt.text)[0] ?? NaN;
      const pv = dot(flows, dfs);
      expectShows(q, pv - outlay, where);
      expectSlips(q, where, [
        [/Did not discount/, sum(flows) - outlay],
        [/Left out the outlay/, pv],
        [/Discounted the outlay/, pv - outlay * (dfs[0] ?? NaN)],
        [/Used the year/, sum(flows) * (dfs[dfs.length - 1] ?? NaN) - outlay],
        [/compound factors/, dot(flows, dfs.map((d) => 1 / d)) - outlay],
      ]);
      return String(flows.length);
    });
  });

  it('npv-accept-or-reject: rounded present value less the outlay, and the verdict', () => {
    probe('Q06.npv-accept-or-reject', ['accept', 'reject'], (q, where) => {
      const { cols, dfs } = factorTable(q, where);
      const flows = cols[0] ?? [];
      const outlay = rupeesIn(q.prompt.text)[0] ?? NaN;
      const pvIn = round(dot(flows, dfs));
      const npv = pvIn - outlay;
      expect(npv, where).not.toBe(0);
      expect(answerText(q), where).toBe(choice(npv));
      expectSlips(q, where, [
        [/Did not discount/, choice(sum(flows) - outlay)],
        [/Reversed/, `${verdict(-npv)}: NPV ${signed(npv)}`],
        [/Left out the outlay/, choice(pvIn)],
        [new RegExp(`Used the year ${flows.length} factor for every inflow`), choice(sum(flows) * (dfs[dfs.length - 1] ?? NaN) - outlay)],
        [/Discounted the outlay as well/, choice(pvIn - outlay * (dfs[0] ?? NaN))],
      ]);
      return npv > 0 ? 'accept' : 'reject';
    });
  });

  it('npv-compare-projects: the higher NPV wins, though the other project has the larger total', () => {
    probe('Q06.npv-compare-projects', ['A', 'B'], (q, where) => {
      const { cols, dfs } = factorTable(q, where);
      const [A = [], B = []] = cols;
      const outlay = rupeesIn(q.prompt.text)[0] ?? NaN;
      const npvA = round(dot(A, dfs)) - outlay;
      const npvB = round(dot(B, dfs)) - outlay;
      expect(npvA, where).not.toBe(npvB);
      const best = npvA > npvB ? 'A' : 'B';
      const [bestFlows, otherFlows, bestNpv, otherNpv] = best === 'A' ? [A, B, npvA, npvB] : [B, A, npvB, npvA];
      const other = best === 'A' ? 'B' : 'A';
      expect(bestNpv, where).toBeGreaterThan(0);
      expect(sum(otherFlows), `${where}: the loser has the larger total`).toBeGreaterThan(sum(bestFlows));
      const opt = (name: string, v: number) => `Project ${name}, with NPV ${signed(v)}`;
      expect(answerText(q), where).toBe(opt(best, bestNpv));
      expectSlips(q, where, [
        [/undiscounted totals/, opt(other, sum(otherFlows) - outlay)],
        [/larger total inflow/, opt(other, otherNpv)],
        [/right project but did not discount/, opt(best, sum(bestFlows) - outlay)],
        [/Left out the outlay/, opt(best, bestNpv + outlay)],
      ]);
      return best;
    });
  });

  it('npv-annuity-and-salvage: inflow × annuity factor + salvage × discount factor − outlay', () => {
    probe('Q06.npv-annuity-and-salvage', ['machine', 'project'], (q, where) => {
      const t = q.prompt.text;
      const [outlay = NaN, a = NaN, s = NaN] = rupeesIn(t);
      const n = num(/for (\d+) years/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const af = num(/annuity factor for \d+ years at [\d.]+% is (\d+\.\d+)/.exec(t)?.[1]);
      const df = num(/discount factor for year \d+ is (\d+\.\d+)/.exec(t)?.[1]);
      let pvA = 0;
      for (let k = 1; k <= n; k++) pvA += pow(r, -k);
      expect(af, where).toBeCloseTo(r4(pvA), 9);
      expect(df, where).toBeCloseTo(r4(pow(r, -n)), 9);
      const ans = a * af + s * df - outlay;
      expectShows(q, ans, where);
      expectSlips(q, where, [
        [/Did not discount the sale/, a * af + s - outlay],
        [/Left out the sale/, a * af - outlay],
        [/any of the inflows/, n * a + s - outlay],
        [/Left out the outlay/, a * af + s * df],
        [/Used the year/, (n * a + s) * df - outlay],
      ]);
      return /buy a machine/.test(t) ? 'machine' : 'project';
    });
  });

  it('cash-or-instalments: down payment + instalments at the printed factor, against the cash price', () => {
    probe('Q06.cash-or-instalments', ['cash cheaper', 'instalments cheaper'], (q, where) => {
      const t = q.prompt.text;
      const [price = NaN, down = NaN, inst = NaN] = rupeesIn(t);
      const n = num(/for (\d+) years/.exec(t)?.[1]);
      const r = yearRateIn(t);
      const i = r / 100;
      const D = printed(q, r, -n, where);
      const af = (1 - D) / i;
      const plan = round(down + inst * af);
      const label = (v: number) => `${v > price ? 'Pay cash' : 'Pay by instalments'}: cheaper by ${formatRupees(round(Math.abs(v - price)))}`;
      expect(answerText(q), where).toBe(label(plan));
      expectSlips(q, where, [
        [/plain total/, label(down + n * inst)],
        [/start of each year/, label(down + inst * af * (1 + i))],
        [/down payment/, label(inst * af)],
        [/dearer/, `${plan > price ? 'Pay by instalments' : 'Pay cash'}: cheaper by ${formatRupees(Math.abs(plan - price))}`],
      ]);
      return plan > price ? 'cash cheaper' : 'instalments cheaper';
    });
  });

  it('decision questions repeat the true figure only through the reversed rule, on about half the seeds, never leave the answer alone in its verdict, and draw every slip', () => {
    const cases: [string, RegExp, RegExp[]][] = [
      ['Q06.npv-from-present-values', /Reversed/, [/Reversed/, /undiscounted/, /Added the outlay/, /Left out the outlay/, /in place of the outlay/]],
      ['Q06.npv-accept-or-reject', /Reversed/, [/Reversed/, /Did not discount/, /Left out the outlay/, /Used the year/, /Discounted the outlay/]],
      ['Q06.cash-or-instalments', /dearer/, [/dearer/, /plain total/, /start of each year/, /down payment/]],
    ];
    for (const [id, reversal, all] of cases) {
      let twin = 0;
      const drawn = new Set<string>();
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const figure = rupeesIn(answerText(q)).at(-1);
        const twins = q.errors.filter((e) => rupeesIn(optionText(q, e.value)).at(-1) === figure);
        for (const e of q.errors) drawn.add(all.find((re) => re.test(e.mistake))?.source ?? e.mistake);
        // The answer is never the only option with its verdict, so the odd verdict out is no cue.
        const head = (t: string) => t.split(':')[0];
        expect(q.options.filter((o) => head(o.text) === head(answerText(q))).length, `${where}: answer's verdict shared`).toBeGreaterThan(1);
        if (twins.length === 0) continue;
        twin += 1;
        expect(twins.map((e) => e.mistake), where).toHaveLength(1);
        expect(twins[0]?.mistake, where).toMatch(reversal);
        expect(twins[0]?.key, `${where}: the reversal is the key when drawn`).toBe(true);
      }
      expect(twin, id).toBeGreaterThan(0.3 * SEEDS.length);
      expect(twin, id).toBeLessThan(0.7 * SEEDS.length);
      expect([...drawn].sort(), id).toEqual(all.map((re) => re.source).sort());
    }
  });
});

describe('Q06 probe coverage', () => {
  it('probes every Q06 template', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
