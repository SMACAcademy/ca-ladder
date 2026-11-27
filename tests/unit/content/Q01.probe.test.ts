/**
 * Examiner probe for Q01. For seeds 1000 to 1300 of every template, the answer and every wrong
 * option are recomputed from the printed question alone (prompt text, tables, conventions and the
 * named mistake), with plain arithmetic written here. A wrong option whose mistake is not one the
 * probe knows, or whose figure is not the exact result of that mistake, fails. Each template also
 * records the branch every seed took (scenario, what is asked, which key) and fails if a branch it
 * can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q01';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** Whole positive terms in lowest terms, '3:4'. Fractional or non-positive terms give '' (no option). */
function R(...t: number[]): string {
  if (!t.every((x) => Number.isInteger(x) && x > 0)) return '';
  const g = t.reduce((h, x) => gcd(h, x), 0);
  return t.map((x) => x / g).join(':');
}
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const ints = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const ratios = (s: string) => [...s.matchAll(/(?<![\d.])(\d+(?::\d+)+)(?!\d)/g)].map((m) => (m[1] ?? '').split(':').map(Number));
const rows = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const isqrt = (n: number) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : NaN;
};
const icbrt = (n: number) => {
  const r = Math.round(Math.cbrt(n));
  return r ** 3 === n ? r : NaN;
};
const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
/** Months from the first of the named month to 31 March 2027. */
const monthsLeft = (date: string) => 12 - MONTHS.findIndex((m) => date.includes(` ${m} `) || date.startsWith(`${m} `) || date.includes(`1 ${m}`));

type Slip = [RegExp, (m: RegExpMatchArray) => number | string];

/**
 * The answer is `answer`, and each wrong option is the result of the first slip whose pattern
 * matches its mistake. Numbers are compared at `dp` decimals; strings exactly.
 */
function check(q: McqQuestion, where: string, answer: number | string, slips: Slip[], dp = 0): void {
  const shown = answerText(q);
  if (typeof answer === 'string') expect(shown, `${where}: answer`).toBe(answer);
  else expect(Math.abs(num(shown) - answer), `${where}: answer ${shown}, expected ${answer}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-7 * Math.max(1, answer));
  expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
  for (const e of q.errors) {
    const text = q.options.find((o) => o.id === e.value)?.text ?? '';
    const hit = slips.map(([re, f]) => [re.exec(e.mistake), f] as const).find(([m]) => m !== null);
    expect(hit, `${where}: unknown mistake "${e.mistake}"`).toBeDefined();
    const want = hit?.[1](hit[0] as RegExpMatchArray);
    if (typeof want === 'string') expect(text, `${where}: ${e.mistake}`).toBe(want);
    else expect(Math.abs(num(text) - (want ?? NaN)), `${where}: ${e.mistake} shows ${text}, expected ${want}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-7 * Math.max(1, want ?? 0));
  }
}

/** Runs `probe` over the seeds and checks every expected branch was taken. */
function over(id: string, probe: (q: McqQuestion, where: string) => string, branches: string[]): void {
  const seen = new Set<string>();
  for (const seed of SEEDS) seen.add(probe(build(id, seed), `${id} seed ${seed}`));
  for (const b of branches) expect([...seen], `${id}: branch ${b} never taken`).toContain(b);
}

const keyOf = (q: McqQuestion) => q.errors.find((e) => e.key === true)?.mistake ?? '';

// ---------------------------------------------------------------- c1 ratio basics

describe('Q01 probe: ratio basics (c1)', () => {
  it('ratio-different-units: same unit, lowest terms, and each slip as named', () => {
    const toSmall: Record<string, [number, string]> = { hour: [60, 'min'], hours: [60, 'min'], minutes: [1, 'min'], kg: [1000, 'g'], g: [1, 'g'], metre: [100, 'cm'], metres: [100, 'cm'], cm: [1, 'cm'], litre: [1000, 'ml'], litres: [1000, 'ml'], ml: [1, 'ml'] };
    over('Q01.ratio-different-units', (q, where) => {
      const [r0, r1] = rows(q).map((r) => /^(\d+) (\S+)$/.exec(r[1] ?? '') as RegExpExecArray);
      const n0 = Number(r0?.[1]);
      const n1 = Number(r1?.[1]);
      const [f0, u] = toSmall[r0?.[2] ?? ''] ?? [NaN, ''];
      const [f1] = toSmall[r1?.[2] ?? ''] ?? [NaN, ''];
      const bigFirst = f0 > 1;
      check(q, where, R(n0 * f0, n1 * f1), [
        [/without putting them in the same unit/, () => R(n0, n1)],
        [/wrong way round/, () => R(n1 * f1, n0 * f0)],
        [/^Took 1 \S+ as ([\d,]+)/, (m) => {
          const w = Number((m[1] ?? '').replace(/,/g, ''));
          return bigFirst ? R(n0 * w, n1) : R(n0, n1 * w);
        }],
        [/^Multiplied the figure in \S+ by (\d+)/, (m) => (bigFirst ? R(n0, n1 * Number(m[1])) : R(n0 * Number(m[1]), n1))],
      ]);
      return `${u}:${bigFirst ? 'big-first' : 'small-first'}`;
    }, ['min:big-first', 'min:small-first', 'g:big-first', 'g:small-first', 'cm:big-first', 'cm:small-first', 'ml:big-first', 'ml:small-first']);
  });

  it('divide-in-ratio: own parts over all parts; no option exceeds the amount shared', () => {
    over('Q01.divide-in-ratio', (q, where) => {
      const total = rupees(q.prompt.text)[0] ?? NaN;
      const m = /(?:between|among) (.+?) in the ratio/.exec(q.prompt.text);
      const names = (m?.[1] ?? '').split(/, | and /);
      const terms = ratios(q.prompt.text)[0] ?? [];
      const who = /does (\S+) receive/.exec(q.prompt.text)?.[1] ?? '';
      const sum = terms.reduce((s, x) => s + x, 0);
      const t = terms[names.indexOf(who)] ?? NaN;
      check(q, where, (total * t) / sum, [
        [/other parts instead/, () => Math.round((total * t) / (sum - t))],
        [/equally/, () => Math.round(total / terms.length)],
        [/^Gave (\S+)’s share/, (x) => (total * (terms[names.indexOf(x[1] ?? '')] ?? NaN)) / sum],
        [/^Gave what the other/, () => total - (total * t) / sum],
        [/value of one part/, () => total / sum],
      ]);
      for (const o of q.options) expect(num(o.text), `${where}: ${o.text} exceeds the amount shared`).toBeLessThan(total);
      return `${terms.length}:${/equally/.test(keyOf(q)) ? 'key-equal' : 'key-other-parts'}`;
    }, ['2:key-equal', '2:key-other-parts', '3:key-equal', '3:key-other-parts']);
  });

  it('combine-ratios: a:b and b:c joined; singular nouns for one person', () => {
    over('Q01.combine-ratios', (q, where) => {
      const [[a, b], [c, d]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      check(q, where, R(a * c, b * c, b * d), [
        [/side by side/, () => R(a, b, d)],
        [/term from the second ratio/, () => R(a, c, d)],
        [/wrong way round/, () => R(a * c, b * d, b * c)],
      ]);
      expect(q.prompt.text, where).not.toMatch(/’s ages|’s monthly salaries/);
      for (const w of q.working) expect(w.text, where).not.toMatch(/× 1\)|^(\d+(?::\d+)+) = \1$/);
      return /savings|age|marks|salary/.exec(q.prompt.text)?.[0] ?? 'other';
    }, ['savings', 'age', 'marks', 'salary']);
  });

  it('ratio-after-adding: the multiplier found by search', () => {
    over('Q01.ratio-after-adding', (q, where) => {
      const [[a, b], [c, d]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      const k = Number(/(?:When|Adding) (\d+)/.exec(q.prompt.text)?.[1]);
      let x = NaN;
      for (let i = 1; i < 1000 && Number.isNaN(x); i++) if ((a * i + k) * d === (b * i + k) * c) x = i;
      const small = /smaller number/.test(q.prompt.text);
      const ans = (small ? a : b) * x;
      check(q, where, ans, [
        [/multiplier x/, () => x],
        [/^Gave the (larger|smaller) number/, () => (small ? b : a) * x],
        [/after \d+ was added/, () => ans + k],
      ]);
      return small ? 'smaller' : 'larger';
    }, ['smaller', 'larger']);
  });

  it('income-expenditure-savings: two multipliers, equal savings', () => {
    over('Q01.income-expenditure-savings', (q, where) => {
      const [[a, b], [c, d]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      const save = rupees(q.prompt.text)[0] ?? NaN;
      const [p1, p2] = /incomes of (\S+) and (\S+) are/.exec(q.prompt.text)?.slice(1) ?? [];
      const T = /What is (\S+)’s monthly income/.exec(q.prompt.text)?.[1];
      const first = T === p1;
      // a x − c y = b x − d y = save
      const x = (save * (d - c)) / (a * d - b * c);
      const y = (save * (b - a)) / (a * d - b * c);
      const [ti, te] = first ? [a, c] : [b, d];
      check(q, where, ti * x, [
        [/one multiplier/, () => Math.round((ti * save) / (ti - te))],
        [/^Gave (\S+)’s income/, (m) => (m[1] === p1 ? a : b) * x],
        [/expenditure\.$/, () => te * y],
        [/multiplier x/, () => x],
      ]);
      expect(p2, where).toBeDefined();
      return first ? 'first' : 'second';
    }, ['first', 'second']);
  });
});

// ---------------------------------------------------------------- c2 and c3

describe('Q01 probe: duplicate, triplicate and compounded ratios (c2, c3)', () => {
  it('duplicate-triplicate', () => {
    over('Q01.duplicate-triplicate', (q, where) => {
      const [[a, b]] = ratios(q.prompt.text) as [[number, number]];
      const k = /triplicate ratio/.test(q.prompt.text) ? 3 : 2;
      check(q, where, R(a ** k, b ** k), [
        [/^(Doubled|Tripled) each term/, () => R(a, b)],
        [/^Mixed up/, () => R(a ** (5 - k), b ** (5 - k))],
        [/wrong way round/, () => R(b ** k, a ** k)],
        [/only the first term/, () => R(a ** k, b)],
      ]);
      return `${k}:${/tiles|boxes/.test(q.prompt.text) ? 'solid' : 'plain'}`;
    }, ['2:plain', '2:solid', '3:plain', '3:solid']);
  });

  it('sub-duplicate-triplicate', () => {
    over('Q01.sub-duplicate-triplicate', (q, where) => {
      const [[p, s]] = ratios(q.prompt.text) as [[number, number]];
      const k = /sub-triplicate/.test(q.prompt.text) ? 3 : 2;
      const root = k === 2 ? isqrt : icbrt;
      const [ra, rb] = [root(p), root(s)];
      check(q, where, R(ra, rb), [
        [/^Divided each term by/, () => R(p, s)],
        [/^Squared the terms/, () => R(p * p, s * s)],
        [/wrong way round/, () => R(rb, ra)],
        [/of the first term only/, () => R(ra, s)],
      ]);
      expect(q.explanation, where).not.toMatch(/: (\d+:\d+), which is \1 in/);
      return `${k}:${ra === R(ra, rb).split(':').map(Number)[0] ? 'already-lowest' : 'reduced'}`;
    }, ['2:already-lowest', '2:reduced', '3:already-lowest', '3:reduced']);
  });

  it('add-to-reach-duplicate', () => {
    over('Q01.add-to-reach-duplicate', (q, where) => {
      const [[p, s], [m, n]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      const x = (m * m * s - n * n * p) / (n * n - m * m);
      check(q, where, x, [
        [/itself instead of its duplicate/, () => (m * s - n * p) / (n - m)],
        [/triplicate ratio/, () => (m ** 3 * s - n ** 3 * p) / (n ** 3 - m ** 3)],
        [/first term only/, () => (m * m * s) / (n * n) - p],
        [/sum of the squares/, () => (m * m * s - n * n * p) / (n * n + m * m)],
        [/first term of the new ratio/, () => p + x],
        [/second term of the new ratio/, () => s + x],
      ]);
      return `${m}:${n}`;
    }, ['1:2', '1:3', '2:3', '3:4']);
  });

  it('compounded-ratio', () => {
    over('Q01.compounded-ratio', (q, where) => {
      const [[a, b], [c, d]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      check(q, where, R(a * c, b * d), [
        [/Added the terms/, () => R(a + c, b + d)],
        [/Multiplied across/, () => R(a * d, b * c)],
        [/as fractions/, () => R(a * d + b * c, b * d)],
      ]);
      expect(q.explanation, where).not.toMatch(/ is (\d+:\d+), which is \1\./);
      return /wages/.test(q.prompt.text) ? 'wages' : 'plain';
    }, ['wages', 'plain']);
  });

  it('compound-of-powers', () => {
    over('Q01.compound-of-powers', (q, where) => {
      const [[a, b], [c2, d2]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      const k = /triplicate/.test(q.prompt.text) ? 3 : 2;
      const [c, d] = [isqrt(c2), isqrt(d2)];
      check(q, where, R(a ** k * c, b ** k * d), [
        [/as given/, () => R(a * c2, b * d2)],
        [/Added the changed/, () => R(a ** k + c, b ** k + d)],
        [/Squared the second/, () => R(a ** k * c2 * c2, b ** k * d2 * d2)],
        [/terms by (\d) instead of raising/, (m) => R(a * Number(m[1]) * c, b * Number(m[1]) * d)],
      ]);
      return String(k);
    }, ['2', '3']);
  });

  it('missing-ratio-in-compound', () => {
    over('Q01.missing-ratio-in-compound', (q, where) => {
      const [[a, b], [c, d], [P, Q]] = ratios(q.prompt.text) as [[number, number], [number, number], [number, number]];
      check(q, where, R(P * b * d, Q * a * c), [
        [/Multiplied by the known/, () => R(P * a * c, Q * b * d)],
        [/upside down/, () => R(Q * a * c, P * b * d)],
        [/^Divided by (\d+):(\d+) only/, (m) => R(P * Number(m[2]), Q * Number(m[1]))],
        [/compounded ratio itself/, () => R(P, Q)],
      ]);
      return /third ratio/.test(q.prompt.text) ? 'third' : 'unknown';
    }, ['third', 'unknown']);
  });
});

// ---------------------------------------------------------------- c4, c5, c6

describe('Q01 probe: proportion, proportionals, componendo and dividendo (c4 to c6)', () => {
  it('which-are-in-proportion: exactly one set passes ad = bc in the order given', () => {
    over('Q01.which-are-in-proportion', (q, where) => {
      const sets = q.options.map((o) => ({ id: o.id, n: ints(o.text) }));
      const ok = sets.filter((s) => (s.n[0] ?? 0) * (s.n[3] ?? 0) === (s.n[1] ?? 0) * (s.n[2] ?? 0));
      expect(ok.map((s) => s.id), where).toEqual([q.answer]);
      const [a, b, c, d] = ok[0]?.n ?? [];
      check(q, where, `${a}, ${b}, ${c}, ${d}`, [
        [/equal differences/, () => `${a}, ${b}, ${c}, ${(c ?? 0) + (b ?? 0) - (a ?? 0)}`],
        [/turned round/, () => `${a}, ${b}, ${d}, ${c}`],
        [/first × third ÷ second/, () => `${a}, ${b}, ${c}, ${((a ?? 0) * (c ?? 0)) / (b ?? 1)}`],
      ]);
      return /worksheet/.test(q.prompt.text) ? 'worksheet' : /a:b = c:d/.test(q.prompt.text) ? 'defined' : 'plain';
    }, ['worksheet', 'defined', 'plain']);
  });

  it('continued-proportion-ratio', () => {
    over('Q01.continued-proportion-ratio', (q, where) => {
      const [[a, b]] = ratios(q.prompt.text) as [[number, number]];
      check(q, where, R(a * a, b * b), [
        [/same as x:y/, () => R(a, b)],
        [/Cubed/, () => R(a ** 3, b ** 3)],
        [/z:x/, () => R(b * b, a * a)],
        [/only the second term/, () => R(a, b * b)],
      ]);
      return /gold/.test(q.prompt.text) ? 'coins' : 'numbers';
    }, ['coins', 'numbers']);
  });

  it('subtract-to-make-proportion: no negative signs in the working', () => {
    over('Q01.subtract-to-make-proportion', (q, where) => {
      const [P, Q, Rr, S] = ints(q.prompt.text) as [number, number, number, number];
      const x = (P * S - Q * Rr) / (P + S - Q - Rr);
      check(q, where, x, [
        [/first pair and the last pair/, () => (P * Q - Rr * S) / (P + Q - Rr - S)],
        [/first and third/, () => (P * Rr - Q * S) / (P + Rr - Q - S)],
        [/first remainder/, () => P - x],
      ]);
      for (const w of q.working) expect(w.text, where).not.toMatch(/-\d/);
      return P + S > Q + Rr ? 'extremes-larger' : 'means-larger';
    }, ['extremes-larger', 'means-larger']);
  });

  it('continued-proportion-four: the common ratio printed as a whole number when it is one', () => {
    over('Q01.continued-proportion-four', (q, where) => {
      const [a, d] = ints(q.prompt.text) as [number, number];
      const b = icbrt(a * a * d);
      const c = icbrt(a * d * d);
      const second = /second\?|second number/.test(q.prompt.text);
      check(q, where, second ? b : c, [
        [/^Gave the (third|second) number instead/, () => (second ? c : b)],
        [/equal differences/, () => (second ? (2 * a + d) / 3 : (a + 2 * d) / 3)],
        [/by 3 instead of taking its cube root/, () => (second ? d / 3 : (d * d) / (9 * a))],
        [/mean proportional/, () => Math.sqrt(a * d)],
      ]);
      expect(q.working.map((w) => w.text).join(' '), where).not.toMatch(/r = \d+\/1\b/);
      return `${second ? 'second' : 'third'}:${Number.isInteger(b / a) ? 'whole-ratio' : 'fraction-ratio'}`;
    }, ['second:whole-ratio', 'second:fraction-ratio', 'third:whole-ratio', 'third:fraction-ratio']);
  });

  it('fourth-proportional', () => {
    over('Q01.fourth-proportional', (q, where) => {
      const [a, b, c] = ints(q.prompt.text) as [number, number, number];
      check(q, where, (b * c) / a, [
        [/first × third ÷ second/, () => (a * c) / b],
        [/equal differences/, () => c + b - a],
        [/first × second ÷ third/, () => (a * b) / c],
        [/did not divide/, () => b * c],
      ]);
      return /needs a number/.test(q.prompt.text) ? 'story' : 'plain';
    }, ['story', 'plain']);
  });

  it('third-proportional', () => {
    over('Q01.third-proportional', (q, where) => {
      const [a, b] = ints(q.prompt.text) as [number, number];
      check(q, where, (b * b) / a, [
        [/order reversed/, () => (a * a) / b],
        [/equal differences/, () => 2 * b - a],
        [/^Multiplied \d+ by/, () => a],
        [/one step too far/, () => b ** 3 / (a * a)],
        [/mean proportional/, () => Math.sqrt(a * b)],
      ]);
      return a > b ? 'falling' : 'rising';
    }, ['falling', 'rising']);
  });

  it('mean-proportional', () => {
    over('Q01.mean-proportional', (q, where) => {
      const [a, b] = ints(q.prompt.text) as [number, number];
      check(q, where, Math.sqrt(a * b), [
        [/average/, () => (a + b) / 2],
        [/^Gave the third proportional to (\d+) and (\d+)/, (m) => Number(m[2]) ** 2 / Number(m[1])],
        [/Added the square roots/, () => Math.sqrt(a) + Math.sqrt(b)],
        [/square root of (\d+) alone/, (m) => Math.sqrt(Number(m[1]))],
      ]);
      expect(Number.isInteger(Math.sqrt(a)) && Number.isInteger(Math.sqrt(b)), `${where}: both perfect squares`).toBe(true);
      return a < b ? 'rising' : 'falling';
    }, ['rising', 'falling']);
  });

  it('mean-then-third-proportional', () => {
    over('Q01.mean-then-third-proportional', (q, where) => {
      const [P, Q, Rr] = ints(q.prompt.text) as [number, number, number];
      const m = Math.sqrt(P * Q);
      check(q, where, (Rr * Rr) / m, [
        [/order reversed/, () => (m * m) / Rr],
        [/average/, () => (2 * Rr * Rr) / (P + Q)],
        [/equal differences/, () => 2 * Rr - m],
        [/Stopped at the mean/, () => m],
      ]);
      return m > Rr ? 'falling' : 'rising';
    }, ['falling', 'rising']);
  });

  it('componendo-dividendo-value', () => {
    over('Q01.componendo-dividendo-value', (q, where) => {
      const [[p, s]] = ratios(q.prompt.text) as [[number, number]];
      const plus = q.prompt.text.includes('(a + b):(a − b)');
      const [top, bottom] = plus ? [p + s, p - s] : [p - s, p + s];
      check(q, where, R(top, bottom), [
        [/the ratio turned round/, () => R(bottom, top)],
        [/^Divided by b /, () => R(top, s)],
        [/Left the ratio/, () => R(p, s)],
        [/^Divided by a /, () => R(top, p)],
      ]);
      return plus ? 'sum-first' : 'difference-first';
    }, ['sum-first', 'difference-first']);
  });

  it('componendo-dividendo-solve', () => {
    over('Q01.componendo-dividendo-solve', (q, where) => {
      const m = /\(x \+ (\d+)\) ÷ \(x − \d+\) = (\d+)\/(\d+)/.exec(q.prompt.text);
      const [A, p, s] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      const x = (A * (p + s)) / (p - s);
      expect((x + A) * s, where).toBe((x - A) * p);
      check(q, where, x, [
        [/upside down/, () => (A * (p - s)) / (p + s)],
        [/^Cancelled the 2 beside x but kept/, () => 2 * x],
        [/^Cancelled the 2 beside \d+ but kept the 2 beside x/, () => x / 2],
        [/did not multiply/, () => (p + s) / (p - s)],
        [/without componendo/, () => (A * p) / s],
      ]);
      return `${p}/${s}`;
    }, ['5/2', '7/2', '7/3', '9/2']);
  });

  it('componendo-dividendo-roots: the answer satisfies the equation', () => {
    over('Q01.componendo-dividendo-roots', (q, where) => {
      const k = Number(/√\(x \+ (\d+)\)/.exec(q.prompt.text)?.[1]);
      const f = /= (\d+)\/(\d+)\./.exec(q.prompt.text);
      const [p, s] = [Number(f?.[1]), Number(f?.[2])];
      const x = (k * (p * p + s * s)) / (2 * p * s);
      const lhs = (Math.sqrt(x + k) + Math.sqrt(x - k)) / (Math.sqrt(x + k) - Math.sqrt(x - k));
      expect(lhs, where).toBeCloseTo(p / s, 9);
      check(q, where, x, [
        [/Forgot to square/, () => (k * p) / s],
        [/^Cancelled the 2 beside x but kept/, () => 2 * x],
        [/under the first square root/, () => x + k],
        [/under the second square root/, () => x - k],
        [/^Cancelled the 2 beside \d+ but kept the 2 beside x/, () => x / 2],
        [/second componendo-dividendo result upside down/, () => (k * 2 * p * s) / (p * p + s * s)],
      ]);
      return `${p}/${s}`;
    }, ['3/2', '5/2', '4/3', '5/3', '5/4', '6/5']);
  });
});

// ---------------------------------------------------------------- c7 partnership

describe('Q01 probe: partnership (c7)', () => {
  it('profit-by-capital: no option exceeds the profit', () => {
    over('Q01.profit-by-capital', (q, where) => {
      const profit = rupees(q.prompt.text)[0] ?? NaN;
      const names = rows(q).map((r) => r[0] ?? '');
      const caps = rows(q).map((r) => num(r[1]));
      const who = /What is (\S+)’s share/.exec(q.prompt.text)?.[1] ?? '';
      const total = caps.reduce((s, c) => s + c, 0);
      const c = caps[names.indexOf(who)] ?? NaN;
      const share = (profit * c) / total;
      check(q, where, share, [
        [/equally/, () => profit / caps.length],
        [/^Gave (\S+)’s share/, (m) => (profit * (caps[names.indexOf(m[1] ?? '')] ?? NaN)) / total],
        [/^Gave what the other/, () => profit - share],
        [/other capitals/, () => (profit * c) / (total - c)],
      ]);
      for (const o of q.options) expect(num(o.text), `${where}: ${o.text} exceeds the profit`).toBeLessThan(profit);
      expect(q.conventions.join(' '), where).toMatch(/capital × time/);
      return String(caps.length);
    }, ['2', '3']);
  });

  it('profit-capital-time: months counted from the first of the month to 31 March 2027', () => {
    over('Q01.profit-capital-time', (q, where) => {
      const profit = rupees(q.prompt.text)[0] ?? NaN;
      const names = rows(q).map((r) => r[0] ?? '');
      const caps = rows(q).map((r) => num(r[1]));
      const months = rows(q).map((r) => monthsLeft(r[2] ?? ''));
      const w = caps.map((c, i) => c * (months[i] ?? NaN));
      const who = /What is (\S+)’s share/.exec(q.prompt.text)?.[1] ?? '';
      const i = names.indexOf(who);
      const W = w.reduce((s, x) => s + x, 0);
      const share = (profit * (w[i] ?? NaN)) / W;
      check(q, where, share, [
        [/capital alone/, () => (profit * (caps[i] ?? NaN)) / caps.reduce((s, x) => s + x, 0)],
        [/time alone/, () => (profit * (months[i] ?? NaN)) / months.reduce((s, x) => s + x, 0)],
        [/^Gave (\S+)’s share/, (m) => (profit * (w[names.indexOf(m[1] ?? '')] ?? NaN)) / W],
        [/^Gave what the other/, () => profit - share],
      ]);
      expect(q.conventions.join(' '), where).toMatch(/1 April 2026 to 31 March 2027/);
      return String(names.length);
    }, ['2', '3']);
  });

  it('capital-changed-midyear: each part of the year at its own capital', () => {
    over('Q01.capital-changed-midyear', (q, where) => {
      const t = q.prompt.text;
      const [c1, c2, wd, profit] = rupees(t) as [number, number, number, number];
      const [A, B] = /2026, (\S+) and (\S+) start/.exec(t)?.slice(1) ?? [];
      const on = /On (1 \S+ \d{4}), \S+ (?:withdraws|brings)/.exec(t)?.[1] ?? '';
      const withdraws = /withdraws/.test(t);
      const T = /What is (\S+)’s share/.exec(t)?.[1];
      const after = withdraws ? c1 - wd : c1 + wd;
      const k = 12 - monthsLeft(on);
      const wA = c1 * k + after * (12 - k);
      const wB = c2 * 12;
      const forT = (wa: number) => (profit * (T === A ? wa : wB)) / (wa + wB);
      check(q, where, forT(wA), [
        [/opening capital for the whole year/, () => forT(12 * c1)],
        [/after the change for the whole year/, () => forT(12 * after)],
        [/^Averaged/, () => forT(6 * (c1 + after))],
        [/^Gave (\S+)’s share/, () => profit - forT(wA)],
        [/equally/, () => profit / 2],
      ]);
      expect(B, where).toBeDefined();
      return `${withdraws ? 'withdraws' : 'adds'}:${T === A ? 'changer' : 'other'}`;
    }, ['withdraws:changer', 'withdraws:other', 'adds:changer', 'adds:other']);
  });

  it('salary-then-capital-time: salary first, then the rest by capital × months', () => {
    over('Q01.salary-then-capital-time', (q, where) => {
      const [salary, profit] = rupees(q.prompt.text) as [number, number];
      const [r1, r2] = rows(q);
      const w1 = num(r1?.[1]) * num(r1?.[2]);
      const w2 = num(r2?.[1]) * num(r2?.[2]);
      const part = (amount: number) => (amount * w1) / (w1 + w2);
      check(q, where, 12 * salary + part(profit - 12 * salary), [
        [/Left out the salary/, () => part(profit)],
        [/Added the salary but shared the whole/, () => 12 * salary + part(profit)],
        [/share of what is left, without the salary/, () => part(profit - 12 * salary)],
        [/one month only/, () => salary + part(profit - salary)],
      ]);
      return num(r2?.[2]) === 12 ? 'full-year' : 'part-year';
    }, ['full-year', 'part-year']);
  });

  it('late-partner-capital: the late capital from the profit ratio', () => {
    over('Q01.late-partner-capital', (q, where) => {
      const t = q.prompt.text;
      const C1 = rupees(t)[0] ?? NaN;
      const on = /On (1 \S+ \d{4}),/.exec(t)?.[1] ?? '';
      const months = monthsLeft(on);
      const [[a, b]] = ratios(t) as [[number, number]];
      const X = (12 * C1 * b) / (a * months);
      check(q, where, X, [
        [/Ignored the months/, () => (C1 * b) / a],
        [/^Used the (\d+) months before/, (m) => (12 * C1 * b) / (a * Number(m[1]))],
        [/profit ratio the wrong way round/, () => (12 * C1 * a) / (b * months)],
        [/^Swapped the months/, () => (C1 * months * b) / (12 * a)],
      ]);
      return months > 6 ? 'joins-early' : 'joins-late';
    }, ['joins-early', 'joins-late']);
  });
});

// ---------------------------------------------------------------- c8 mixtures

describe('Q01 probe: mixtures (c8)', () => {
  it('mixture-cost-per-kg: every option lies between the two costs', () => {
    over('Q01.mixture-cost-per-kg', (q, where) => {
      const [[, q1, p1], [, q2, p2]] = rows(q).map((r) => r.map(num)) as [[number, number, number], [number, number, number]];
      const total = q1 * p1 + q2 * p2;
      check(q, where, total / (q1 + q2), [
        [/without weighting/, () => (p1 + p2) / 2],
        [/other lot’s quantity/, () => (q2 * p1 + q1 * p2) / (q1 + q2)],
        [/ratio of the two quantities/, () => p1 + ((p2 - p1) * q2) / q1],
        [/larger lot as the cost/, () => (q1 > q2 ? p1 : p2)],
        [/one lot’s quantity only/, () => total / Math.max(q1, q2)],
      ]);
      for (const o of q.options) {
        expect(num(o.text), `${where}: ${o.text}`).toBeGreaterThanOrEqual(Math.min(p1, p2));
        expect(num(o.text), `${where}: ${o.text}`).toBeLessThanOrEqual(Math.max(p1, p2));
      }
      return (q1 > q2) === (p1 > p2) ? 'more-of-dearer' : 'more-of-cheaper';
    }, ['more-of-dearer', 'more-of-cheaper']);
  });

  it('alligation-ratio', () => {
    over('Q01.alligation-ratio', (q, where) => {
      const [lo, mean, hi] = [...q.prompt.text.matchAll(/₹ ([\d,]+) a kg/g)].map((m) => Number((m[1] ?? '').replace(/,/g, ''))).sort((x, y) => x - y) as [number, number, number];
      check(q, where, R(hi - mean, mean - lo), [
        [/own difference/, () => R(mean - lo, hi - mean)],
        [/ratio of the two costs/, () => R(lo, hi)],
        [/whole gap/, () => R(hi - mean, hi - lo)],
        [/mean cost with the dearer/, () => R(mean, hi)],
      ]);
      return /wants a mixture/.test(q.prompt.text) ? 'story' : 'plain';
    }, ['story', 'plain']);
  });

  it('draw-and-replace: V(1 − x/V)^n, exact to two decimals', () => {
    over('Q01.draw-and-replace', (q, where) => {
      const m = /holds (\d+) litres of pure (.+?)\. .+ draws off (\d+) litres .+ does this (twice|three times) in all\. How many litres of (.+?) are/.exec(q.prompt.text);
      const [V, x] = [Number(m?.[1]), Number(m?.[3])];
      const n = m?.[4] === 'twice' ? 2 : 3;
      const pureAsked = m?.[5] === m?.[2];
      const pure = (k: number) => V * (1 - x / V) ** k;
      const asked = (v: number) => (pureAsked ? v : V - v);
      check(q, where, asked(pure(n)), [
        [/off at every draw/, () => asked(V - n * x)],
        [/one draw too few/, () => asked(pure(n - 1))],
        [/one draw too many/, () => asked(pure(n + 1))],
        [/^Gave the .+ instead of/, () => V - asked(pure(n))],
      ], 2);
      expect(Math.abs(pure(n) * 100 - Math.round(pure(n) * 100)), `${where}: exact to 2 dp`).toBeLessThan(1e-6);
      return `${n}:${pureAsked ? 'pure' : 'added'}`;
    }, ['2:pure', '2:added', '3:pure', '3:added']);
  });

  it('two-mixtures-combined', () => {
    over('Q01.two-mixtures-combined', (q, where) => {
      const [[a, b], [c, d]] = ratios(q.prompt.text) as [[number, number], [number, number]];
      const v = /(\d+) litres from can A and (\d+) litres from can B/.exec(q.prompt.text);
      const [v1, v2] = [Number(v?.[1]), Number(v?.[2])];
      // Work in units of 1/((a+b)(c+d)) litre so every amount is whole.
      const mixed = (x1: number, x2: number) => {
        const milk = x1 * a * (c + d) + x2 * c * (a + b);
        const all = (x1 + x2) * (a + b) * (c + d);
        return R(milk, all - milk);
      };
      check(q, where, mixed(v1, v2), [
        [/Added the terms/, () => R(a + c, b + d)],
        [/equal amounts/, () => mixed(1, 1)],
        [/wrong cans/, () => mixed(v2, v1)],
        [/Compounded/, () => R(a * c, b * d)],
      ]);
      return /dairy/.test(q.prompt.text) ? 'dairy' : 'plain';
    }, ['dairy', 'plain']);
  });
});

describe('Q01 probe: coverage', () => {
  it('every template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
