import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { compoundAmount, effectiveRate, simpleInterest } from '@/engine/finance/interest';
import { roundTo } from '@/engine/math/money';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q05';
import { PERCENT, RUPEES, err, numericMcq } from '@/generators/shared/objective';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned (with Ruling R8's factor-table template). */
const PLAN: [string, Difficulty, string][] = [
  ['Q05.si-interest', 'easy', 'c7'],
  ['Q05.si-amount', 'easy', 'c1'],
  ['Q05.si-rate', 'easy', 'c2'],
  ['Q05.si-time', 'easy', 'c2'],
  ['Q05.si-principal', 'easy', 'c2'],
  ['Q05.ci-amount-annual', 'easy', 'c3'],
  ['Q05.ci-interest-annual-2y', 'easy', 'c3'],
  ['Q05.effective-rate-halfyearly', 'easy', 'c4'],
  ['Q05.effective-rate-quarterly', 'easy', 'c4'],
  ['Q05.definition-mcq', 'easy', 'c1'],
  ['Q05.reducing-balance-value', 'easy', 'c6'],
  ['Q05.si-vs-ci-first-year-equal', 'easy', 'c5'],
  ['Q05.ci-amount-monthly-1y', 'easy', 'c3'],
  ['Q05.rule-identify-formula', 'easy', 'c7'],
  ['Q05.si-two-sums-two-rates', 'medium', 'c1'],
  ['Q05.si-sum-from-two-periods', 'medium', 'c2'],
  ['Q05.si-ratio-of-interests', 'medium', 'c7'],
  ['Q05.ci-rate-from-amounts', 'medium', 'c2'],
  ['Q05.ci-time-from-doubling-log', 'medium', 'c6'],
  ['Q05.ci-principal-from-amount', 'medium', 'c2'],
  ['Q05.ci-quarterly-amount', 'medium', 'c3'],
  ['Q05.ci-halfyearly-interest', 'medium', 'c3'],
  ['Q05.effective-compare-two-offers', 'medium', 'c4'],
  ['Q05.nominal-from-effective', 'medium', 'c4'],
  ['Q05.ci-minus-si-2y', 'medium', 'c5'],
  ['Q05.ci-minus-si-3y', 'medium', 'c5'],
  ['Q05.population-growth', 'medium', 'c6'],
  ['Q05.depreciation-find-rate', 'medium', 'c6'],
  ['Q05.amount-two-successive-rates', 'medium', 'c3'],
  ['Q05.ci-split-sum-equal-amounts', 'complex', 'c3'],
  ['Q05.ci-difference-given-find-principal', 'complex', 'c5'],
  ['Q05.effective-rate-from-ci-minus-si', 'complex', 'c4'],
  ['Q05.si-ci-mixed-investment', 'complex', 'c5'],
  ['Q05.ci-amount-from-factor-table', 'complex', 'c3'],
  ['Q05.loan-equal-rates-comparison', 'complex', 'c7'],
];

/** Templates whose options are words or expressions rather than a single figure. */
const TEXT_OPTIONS = new Set(['Q05.definition-mcq', 'Q05.rule-identify-formula']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
/** First number in a string such as '₹ 1,20,000', '10.25%' or '7.3 years'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cells = (q: McqQuestion, row = 0) => q.prompt.tables?.[0]?.rows[row] ?? [];

/** Templates whose options are not a single figure: a ratio, or a deposit label with a rate. */
const SPECIAL_VALUES = new Set(['Q05.si-ratio-of-interests', 'Q05.effective-compare-two-offers']);

/** The figure an option stands for: a ratio a:b as a/b, a deposit option by its rate, otherwise its first number. */
function optionValue(id: string, text: string): number {
  if (id === 'Q05.si-ratio-of-interests') {
    const [a = NaN, b = NaN] = text.split(':').map(Number);
    return a / b;
  }
  if (id === 'Q05.effective-compare-two-offers') return Number(/([\d.]+)%/.exec(text)?.[1]);
  return num(text);
}

/** Shape of an option's figures: rupee prefix, decimals of every number, and the words after the last number. */
function shape(text: string): string {
  const nums = [...text.matchAll(/\d[\d,]*(?:\.(\d+))?/g)];
  const last = nums.at(-1);
  const suffix = last === undefined ? text : text.slice((last.index ?? 0) + last[0].length).replace(/^ years?$/, ' years');
  return `${text.startsWith('₹') ? '₹' : ''}|${nums.map((m) => (m[1] ?? '').length).join(',')}|${suffix}`;
}

describe('Q05 interest generators', () => {
  it('Q05 has 35 templates', () => {
    expect(templates).toHaveLength(35);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q05');
      expect(t.marks, id).toBe(1);
    }
  });

  it('all Q05 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q05 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      // Every wrong option carries a named mistake.
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('every option list shows its figures in one format', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toHaveLength(1);
    }, 100);
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('states the interest basis and the compounding frequency', () => {
    each((t, q, seed) => {
      if (t.id === 'Q05.definition-mcq') return;
      const said = [q.prompt.text, ...q.conventions].join(' ');
      if (/compound/i.test(said)) {
        expect(said, `${t.id} seed ${seed}`).toMatch(/compounded (annually|half-yearly|quarterly|monthly)|compounded once a year/);
      }
      if (/interest/i.test(said)) {
        expect(said, `${t.id} seed ${seed}`).toMatch(/simple interest|Interest is simple|compounded/);
      }
    });
  });

  it('never uses continuous compounding and gives every log value it needs', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/continuous|\bln\b|log_e|\be\^/i);
    });
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('Q05.ci-time-from-doubling-log', seed);
      expect(q.prompt.text).toMatch(/log [23] = 0\.\d{4}/);
      expect(q.prompt.text).toMatch(/log 1\.\d+ = 0\.\d{4}/);
      expect(q.conventions.join(' ')).toMatch(/one decimal place/);
    }
  });

  it('states the rounding whenever "approximately" is used', () => {
    each((t, q, seed) => {
      const rounding = q.conventions.some((c) => /nearest rupee|nearest whole|decimal place/.test(c));
      if (visibleStrings(q).some((s) => /approximately/i.test(s))) expect(rounding, `${t.id} seed ${seed}`).toBe(true);
    });
  });

  it('keeps the numbers believable', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const text = [q.prompt.text, ...(q.prompt.tables ?? []).flatMap((x) => x.rows.flat())].join(' ');
      for (const m of text.matchAll(/(\d+(?:\.\d+)?)% (?:a year|a month|per annum)/g)) {
        const r = Number(m[1]);
        expect(r, where).toBeGreaterThanOrEqual(m[0].includes('month') ? 0.5 : 2);
        expect(r, where).toBeLessThanOrEqual(20);
      }
      for (const m of text.matchAll(/(\d+) years\b/g)) expect(Number(m[1]), where).toBeLessThanOrEqual(10);
    });
  });

  // ------------------------------------------------------------ hand checks against the engine

  it('si-interest and si-amount agree with the engine', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q05.si-amount', seed);
      const [p, r, t] = cells(q).map(num);
      expect(num(answerText(q))).toBe((p as number) + simpleInterest(p as number, r as number, t as number));
    }
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q05.si-interest', seed);
      expect(q.conventions.join(' ')).toMatch(/simple interest/);
      if (/days/.test(cells(q)[2] ?? '')) expect(q.conventions).toContain('A year is taken as 365 days.');
    }
  });

  it('ci-amount-annual and effective rates agree with the engine', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q05.ci-amount-annual', seed);
      const [p, r, t] = cells(q).map(num);
      expect(num(answerText(q))).toBe(roundTo(compoundAmount(p as number, r as number, t as number), 0));
    }
    for (const [id, m] of [['Q05.effective-rate-halfyearly', 2], ['Q05.effective-rate-quarterly', 4]] as const) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build(id, seed);
        const r = num(cells(q)[0]);
        expect(answerText(q)).toBe(`${roundTo(effectiveRate(r, m), 2).toFixed(2)}%`);
        expect(q.errors.find((e) => e.key === true)?.mistake).toMatch(/nominal/i);
      }
    }
  });

  it('first-year comparison: equal under yearly compounding, not under half-yearly', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q05.si-vs-ci-first-year-equal', seed);
      const yearly = /compounded annually/.test([q.prompt.text, ...q.conventions].join(' '));
      seen.add(yearly ? 'yearly' : 'other');
      if (yearly) expect(answerText(q)).toBe('₹ 0');
      else expect(q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text).toBe('₹ 0');
    }
    expect(seen.size).toBe(2);
  });

  it('the factor-table question works from the printed four-decimal factors', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q05.ci-amount-from-factor-table', seed);
      const table = q.prompt.tables?.[0];
      expect(table?.head[0]).toMatch(/Years/);
      for (const row of table?.rows ?? []) for (const c of row.slice(1)) expect(c).toMatch(/^\d\.\d{4}$/);
      expect(q.conventions).toContain('Give the answer correct to the nearest rupee.');
    }
  });

  it('equal quoted rates with different conventions never cost the same', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q05.loan-equal-rates-comparison', seed);
      expect(answerText(q)).not.toBe('₹ 0');
      const key = q.errors.find((e) => e.key === true);
      expect(q.options.find((o) => o.id === key?.value)?.text).toBe('₹ 0');
    }
  });

  // ------------------------------------------------------------ the shared option builder

  it('numericMcq adds the rounding note only when a shown option was rounded', () => {
    const base = { prompt: { text: 'Find it.' }, conventions: ['Interest is simple interest, worked out on the original principal only.'], hints: ['h'], working: [{ title: 't', text: 'w' }], explanation: 'e' };
    const exact = numericMcq(makeRng('x'), {
      ...base,
      answer: 1200,
      errors: [err(1500, 'k', 'w', true), err(1000, 'a', 'w'), err(2400, 'b', 'w')],
      format: RUPEES,
    });
    expect(exact?.conventions).toHaveLength(1);
    const rounded = numericMcq(makeRng('x'), {
      ...base,
      answer: 1200,
      errors: [err(1500.4, 'k', 'w', true), err(1000, 'a', 'w'), err(2400, 'b', 'w')],
      format: RUPEES,
    });
    expect(rounded?.conventions).toContain('Amounts in the options are rounded to the nearest rupee.');
    expect(rounded?.options.map((o) => o.text).sort()).toEqual(['₹ 1,000', '₹ 1,200', '₹ 1,500', '₹ 2,400']);
  });

  it('numericMcq rejects a seed whose key slip is lost and shows percentages with one shared precision', () => {
    const base = { prompt: { text: 'Find it.' }, conventions: [], hints: ['h'], working: [{ title: 't', text: 'w' }], explanation: 'e' };
    // The key slip rounds to the answer, so the seed must be rejected.
    expect(
      numericMcq(makeRng('y'), { ...base, answer: 8, errors: [err(8.001, 'k', 'w', true), err(9, 'a', 'w'), err(10, 'b', 'w'), err(11, 'c', 'w')], format: PERCENT }),
    ).toBeNull();
    // Zero is dropped unless allowed.
    expect(numericMcq(makeRng('y'), { ...base, answer: 8, errors: [err(0, 'k', 'w', true), err(9, 'a', 'w'), err(10, 'b', 'w')], format: PERCENT })).toBeNull();
    const q = numericMcq(makeRng('y'), { ...base, answer: 8, errors: [err(12.5, 'k', 'w', true), err(9, 'a', 'w'), err(10.25, 'b', 'w')], format: PERCENT });
    expect(q?.options.map((o) => o.text).sort()).toEqual(['10.25%', '12.50%', '8.00%', '9.00%']);
  });

  it('numericMcq keeps every wrong option at least the minimum gap from the answer and within ten times it', () => {
    const base = { prompt: { text: 'Find it.' }, conventions: [], hints: ['h'], working: [{ title: 't', text: 'w' }], explanation: 'e' };
    // A key slip closer than 0.5% of the answer rejects the seed.
    expect(numericMcq(makeRng('g'), { ...base, answer: 23545, errors: [err(23544, 'k', 'w', true), err(20000, 'a', 'w'), err(30000, 'b', 'w')], format: RUPEES })).toBeNull();
    // A plain slip that close, or more than ten times the answer, is dropped.
    const q = numericMcq(makeRng('g'), {
      ...base,
      answer: 20000,
      errors: [err(25000, 'k', 'w', true), err(20050, 'a', 'w'), err(250000, 'b', 'w'), err(15000, 'c', 'w'), err(30000, 'd', 'w')],
      format: RUPEES,
    });
    expect(q?.options.map((o) => o.text).sort()).toEqual(['₹ 15,000', '₹ 20,000', '₹ 25,000', '₹ 30,000']);
    // A key slip beyond ten times the answer rejects the seed.
    expect(numericMcq(makeRng('g'), { ...base, answer: 1000, errors: [err(12000, 'k', 'w', true), err(2000, 'a', 'w'), err(3000, 'b', 'w')], format: RUPEES })).toBeNull();
  });

  it('numericMcq rounds an exact half up and keeps the wrong options apart from one another', () => {
    const base = { prompt: { text: 'Find it.' }, conventions: [], hints: ['h'], working: [{ title: 't', text: 'w' }], explanation: 'e' };
    // 7,00,925 × 0.7 is 4,90,647.5 on paper but a hair below it in binary.
    const half = numericMcq(makeRng('h'), {
      ...base,
      answer: 530000,
      errors: [err(539173, 'k', 'w', true), err(700925 * (1 - 0.3), 'a', 'w'), err(506418, 'b', 'w')],
      format: RUPEES,
    });
    expect(half?.options.map((o) => o.text)).toContain('₹ 4,90,648');
    // Two plain slips ₹ 2 apart cannot both be shown; with no other pair the seed is rejected.
    expect(
      numericMcq(makeRng('h'), { ...base, answer: 9000, errors: [err(9500, 'k', 'w', true), err(8500, 'a', 'w'), err(8502, 'b', 'w')], format: RUPEES }),
    ).toBeNull();
    // A plain slip too close to the key slip is never shown beside it.
    const q = numericMcq(makeRng('h'), {
      ...base,
      answer: 9000,
      errors: [err(9500, 'k', 'w', true), err(9502, 'a', 'w'), err(8000, 'b', 'w'), err(7000, 'c', 'w')],
      format: RUPEES,
    });
    expect(q?.options.map((o) => o.text).sort()).toEqual(['₹ 7,000', '₹ 8,000', '₹ 9,000', '₹ 9,500']);
  });

  it('every pair of options in a numeric question keeps the minimum gap', () => {
    const numeric = templates.filter((t) => !TEXT_OPTIONS.has(t.id) && !SPECIAL_VALUES.has(t.id));
    for (const t of numeric) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
      }
    }
  });

  it('effective-compare-two-offers keeps the gap within each deposit and never shows one rate for both deposits', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const q = build('Q05.effective-compare-two-offers', seed);
      const answer = optionValue('Q05.effective-compare-two-offers', answerText(q));
      const gap = Math.max(0.02, 0.005 * answer);
      const where = `seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`;
      for (const label of ['X', 'Y']) {
        const rates = q.options.filter((o) => o.text.startsWith(`Deposit ${label},`)).map((o) => optionValue('Q05.effective-compare-two-offers', o.text));
        expect(rates, where).toHaveLength(2);
        expect(Math.abs((rates[0] as number) - (rates[1] as number)), where).toBeGreaterThanOrEqual(gap - 1e-9);
      }
      const all = q.options.map((o) => optionValue('Q05.effective-compare-two-offers', o.text));
      expect(new Set(all).size, where).toBe(4);
      // Every wrong option, the key included, keeps the minimum gap from the correct answer.
      for (const o of q.options.filter((x) => x.id !== q.answer)) {
        expect(Math.abs(optionValue('Q05.effective-compare-two-offers', o.text) - answer), `${where} (${o.text})`).toBeGreaterThanOrEqual(gap - 1e-9);
      }
    }
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template (fix round 1)

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    const numeric = templates.filter((t) => !TEXT_OPTIONS.has(t.id) && !SPECIAL_VALUES.has(t.id));
    for (const t of numeric) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          const v = num(o.text);
          const where = `${t.id} seed ${seed}: ${o.text} vs ${answerText(q)}`;
          expect(Math.abs(v - answer), where).toBeGreaterThanOrEqual(gap - 1e-9);
          if (answer > 0 && v > 0) {
            expect(v, where).toBeLessThanOrEqual(10 * answer);
            expect(v, where).toBeGreaterThanOrEqual(answer / 10);
          }
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => optionValue(t.id, o.text));
        const answer = optionValue(t.id, answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  it('effective-compare-two-offers shows each deposit twice and the answer is not always the highest rate', () => {
    let highest = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('Q05.effective-compare-two-offers', seed);
      for (const label of ['X', 'Y']) expect(q.options.filter((o) => o.text.startsWith(`Deposit ${label},`)), `seed ${seed}`).toHaveLength(2);
      const rates = q.options.map((o) => optionValue('Q05.effective-compare-two-offers', o.text));
      if (optionValue('Q05.effective-compare-two-offers', answerText(q)) === Math.max(...rates)) highest += 1;
    }
    expect(highest).toBeGreaterThan(30);
    expect(highest).toBeLessThan(270);
  });

  it('loan-equal-rates-comparison answers with the difference of the two rounded interests in its working', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('Q05.loan-equal-rates-comparison', seed);
      const line = q.working.find((w) => w.title === 'Difference')?.text ?? '';
      const [b, a, d] = [...line.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
      expect(d, `seed ${seed}`).toBe((b as number) - (a as number));
      expect(num(answerText(q)), `seed ${seed}`).toBe(d);
    }
  });

  it('amount-two-successive-rates uses the first-rate slip as its key, never the near-equal average rate', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('Q05.amount-two-successive-rates', seed);
      expect(q.errors.find((e) => e.key === true)?.mistake).toBe('Used the first year’s rate for every year.');
      for (const e of q.errors) expect(e.mistake).not.toMatch(/average/i);
    }
  });
});
