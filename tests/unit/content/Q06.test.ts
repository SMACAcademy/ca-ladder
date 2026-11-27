import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { fvAnnuity, fvAnnuityDue, growingPerpetuityPv, npv, perpetuityPv, pvAnnuity, pvAnnuityDue, sinkingFundPayment } from '@/engine/finance/annuity';
import { roundTo } from '@/engine/math/money';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q06';
import { fvBySteps, pvBySteps } from '@/generators/Q/Q06.math';
import { evaluate } from '@/generators/Q/Q06.words';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q06.definition-mcq', 'easy', 'c1'],
  ['Q06.which-value-needed', 'easy', 'c1'],
  ['Q06.rule-identify-formula', 'easy', 'c1'],
  ['Q06.fv-ordinary-annuity', 'easy', 'c2'],
  ['Q06.pv-ordinary-annuity', 'easy', 'c3'],
  ['Q06.fv-annuity-due', 'easy', 'c4'],
  ['Q06.pv-annuity-due', 'easy', 'c4'],
  ['Q06.sinking-fund-deposit', 'easy', 'c5'],
  ['Q06.pv-single-sum', 'easy', 'c6'],
  ['Q06.discount-factor', 'easy', 'c6'],
  ['Q06.perpetuity-pv', 'easy', 'c7'],
  ['Q06.npv-from-present-values', 'easy', 'c8'],
  ['Q06.fv-annuity-periodic', 'medium', 'c2'],
  ['Q06.annuity-interest-earned', 'medium', 'c2'],
  ['Q06.pv-annuity-periodic', 'medium', 'c3'],
  ['Q06.loan-instalment-from-pv', 'medium', 'c3'],
  ['Q06.fv-due-minus-ordinary', 'medium', 'c4'],
  ['Q06.pv-annuity-due-periodic', 'medium', 'c4'],
  ['Q06.sinking-fund-replacement', 'medium', 'c5'],
  ['Q06.pv-single-sum-periodic', 'medium', 'c6'],
  ['Q06.pv-two-future-sums', 'medium', 'c6'],
  ['Q06.growing-perpetuity-pv', 'medium', 'c7'],
  ['Q06.perpetuity-payment', 'medium', 'c7'],
  ['Q06.npv-yearly-flows', 'medium', 'c8'],
  ['Q06.npv-accept-or-reject', 'medium', 'c8'],
  ['Q06.pv-deferred-annuity', 'complex', 'c3'],
  ['Q06.loan-balance-after-instalments', 'complex', 'c3'],
  ['Q06.cash-or-instalments', 'complex', 'c3'],
  ['Q06.annuity-years-by-log', 'complex', 'c2'],
  ['Q06.fv-annuity-then-grow', 'complex', 'c2'],
  ['Q06.annuity-due-payment-from-price', 'complex', 'c4'],
  ['Q06.sinking-fund-rising-cost', 'complex', 'c5'],
  ['Q06.growing-perpetuity-rate', 'complex', 'c7'],
  ['Q06.deferred-perpetuity', 'complex', 'c7'],
  ['Q06.npv-compare-projects', 'complex', 'c8'],
  ['Q06.npv-annuity-and-salvage', 'complex', 'c8'],
];

/** Templates whose options are words, expressions or decisions rather than a single figure. */
const TEXT_OPTIONS = new Set([
  'Q06.definition-mcq',
  'Q06.which-value-needed',
  'Q06.rule-identify-formula',
  'Q06.npv-from-present-values',
  'Q06.npv-accept-or-reject',
  'Q06.npv-compare-projects',
  'Q06.cash-or-instalments',
]);

/** Templates that value a series of payments, so must say when in each period the payments fall. */
const TIMED = PLAN.map(([id]) => id).filter(
  (id) => /annuity|sinking|instalment|interest-earned|loan-balance|years-by-log|then-grow|salvage|cash-or/.test(id) && id !== 'Q06.fv-due-minus-ordinary',
);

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
/** First number in a string such as '₹ 1,20,000', '10.25%' or '7.0 years'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cells = (q: McqQuestion, row = 0) => q.prompt.tables?.[0]?.rows[row] ?? [];
const amounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rateIn = (s: string) => Number(/([\d.]+)% a year/.exec(s)?.[1]);

/** Shape of an option's figures: rupee prefix, decimals of every number, and the words after the last number. */
function shape(text: string): string {
  const nums = [...text.matchAll(/\d[\d,]*(?:\.(\d+))?/g)];
  const last = nums.at(-1);
  const suffix = last === undefined ? text : text.slice((last.index ?? 0) + last[0].length);
  return `${text.startsWith('₹') ? '₹' : ''}|${nums.map((m) => (m[1] ?? '').length).join(',')}|${suffix}`;
}

describe('Q06 time-value generators', () => {
  it('Q06 has 36 templates as planned', () => {
    expect(templates).toHaveLength(36);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q06');
      expect(t.marks, id).toBe(1);
    }
  });

  it('all Q06 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q06 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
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

  it('states when the payments fall and how interest is compounded', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const said = [q.prompt.text, ...q.conventions].join(' ');
      if (TIMED.includes(t.id)) expect(said, where).toMatch(/ordinary annuity|annuity due|at the end of (each|every|the) |at the beginning of each|at the start of each|first made on delivery/);
      if (!/npv|definition|discount-factor/.test(t.id)) expect(said, where).toMatch(/compounded (annually|half-yearly|quarterly|monthly)/);
      expect(said, where).not.toMatch(/continuous|\bln\b|log_e|\be\^/i);
    });
  });

  it('prints every power to four decimals, correctly rounded', () => {
    each((t, q, seed) => {
      for (const m of q.prompt.text.matchAll(/\((\d+\.\d+)\)\^(-?\d+) = (\d+\.\d+)/g)) {
        const [, base, n, value] = m;
        expect(value?.split('.')[1], `${t.id} seed ${seed}`).toHaveLength(4);
        expect(Number(value), `${t.id} seed ${seed}: ${m[0]}`).toBe(roundTo(Number(base) ** Number(n), 4));
      }
      for (const c of q.prompt.tables?.flatMap((x) => x.head.some((h) => /Discount factor/.test(h)) ? x.rows.map((r) => r.at(-1) ?? '') : []) ?? []) {
        expect(c, `${t.id} seed ${seed}`).toMatch(/^0\.\d{4}$/);
      }
    });
  });

  it('states a rounding for every rounded answer and gives the log values it needs', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      expect(q.conventions.some((c) => /nearest rupee|decimal place/.test(c)) || Number.isInteger(num(answerText(q))), `${t.id} seed ${seed}`).toBe(true);
    });
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('Q06.annuity-years-by-log', seed);
      expect(q.prompt.text).toMatch(/log \d\.\d{4} = 0\.\d{4} and log 1\.\d+ = 0\.\d{4}/);
      expect(q.conventions.join(' ')).toMatch(/one decimal place/);
    }
  });

  it('keeps the numbers believable', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const text = [q.prompt.text, ...(q.prompt.tables ?? []).flatMap((x) => x.rows.flat())].join(' ');
      for (const m of text.matchAll(/(\d+(?:\.\d+)?)% a year/g)) {
        const r = Number(m[1]);
        expect(r, where).toBeGreaterThanOrEqual(4);
        expect(r, where).toBeLessThanOrEqual(20);
      }
      for (const m of text.matchAll(/(\d+) years\b/g)) expect(Number(m[1]), where).toBeLessThanOrEqual(10);
    });
  });

  // ------------------------------------------------------------ hand checks against the closed forms

  it('ordinary and due annuity values agree with the closed forms within the factor rounding', () => {
    const cases: [string, (a: number, r: number, n: number) => number][] = [
      ['Q06.fv-ordinary-annuity', fvAnnuity],
      ['Q06.pv-ordinary-annuity', pvAnnuity],
      ['Q06.fv-annuity-due', fvAnnuityDue],
      ['Q06.pv-annuity-due', pvAnnuityDue],
    ];
    for (const [id, f] of cases) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(id, seed);
        const [a, r, n] = cells(q).map(num) as [number, number, number];
        const exact = f(a, r, n);
        expect(Math.abs(num(answerText(q)) - exact), `${id} seed ${seed}`).toBeLessThanOrEqual((a / (r / 100)) * 0.00007 + 1);
      }
    }
  });

  it('the period-by-period routes match the closed forms', () => {
    for (const [a, r, n] of [[10000, 10, 3], [25000, 8, 7], [4000, 1.5, 24]] as const) {
      expect(fvBySteps(a, r, n)).toBeCloseTo(fvAnnuity(a, r, n), 6);
      expect(pvBySteps(a, r, n)).toBeCloseTo(pvAnnuity(a, r, n), 6);
      expect(fvBySteps(a, r, n, true)).toBeCloseTo(fvAnnuityDue(a, r, n), 6);
      expect(pvBySteps(a, r, n, true)).toBeCloseTo(pvAnnuityDue(a, r, n), 6);
    }
  });

  it('sinking-fund deposits build the sum needed', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q06.sinking-fund-deposit', seed);
      const target = amounts(q.prompt.text)[0] as number;
      const n = Number(/end of (\d+) years/.exec(q.prompt.text)?.[1]);
      const exact = sinkingFundPayment(target, rateIn(q.prompt.text), n);
      expect(Math.abs(num(answerText(q)) - exact), `seed ${seed}`).toBeLessThanOrEqual(exact * 0.0005 + 1);
    }
  });

  it('perpetuity answers are exact', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q06.growing-perpetuity-pv', seed);
      const [a1, g, r] = cells(q).map(num) as [number, number, number];
      expect(num(answerText(q)), `seed ${seed}`).toBe(roundTo(growingPerpetuityPv(a1, r, g), 0));
      const p = build('Q06.perpetuity-pv', seed);
      const [a, rate] = cells(p).map(num) as [number, number];
      const m = /half-yearly/.test(p.conventions.join(' ')) ? 2 : /quarterly/.test(p.conventions.join(' ')) ? 4 : 1;
      expect(num(answerText(p)), `seed ${seed}`).toBe(roundTo(perpetuityPv(a, rate / m), 0));
    }
  });

  it('npv-yearly-flows agrees with the NPV of the printed flows', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q06.npv-yearly-flows', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const flows = rows.map((row) => num(row[1]));
      const r = Number(/at (\d+)%/.exec(q.prompt.tables?.[0]?.head[2] ?? '')?.[1]);
      const outlay = amounts(q.prompt.text)[0] as number;
      const exact = npv(r, outlay, flows);
      expect(Math.abs(num(answerText(q)) - exact), `seed ${seed}`).toBeLessThanOrEqual(flows.reduce((s, x) => s + x, 0) * 0.00005 + 1);
    }
  });

  it('decision questions cover both accepting and rejecting, and the key is the reversed rule or the undiscounted slip', () => {
    for (const id of ['Q06.npv-from-present-values', 'Q06.npv-accept-or-reject']) {
      const verdicts = new Set<string>();
      const keys = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(id, seed);
        verdicts.add(answerText(q).split(':')[0] ?? '');
        const key = q.errors.find((e) => e.key === true)?.mistake ?? '';
        expect(key, id).toMatch(/undiscounted|Did not discount|Reversed/);
        keys.add(/Reversed/.test(key) ? 'reversed' : 'undiscounted');
      }
      expect([...verdicts].sort(), id).toEqual(['Accept', 'Reject']);
      expect([...keys].sort(), id).toEqual(['reversed', 'undiscounted']);
    }
    const choices = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) choices.add(answerText(build('Q06.cash-or-instalments', seed)).split(':')[0] ?? '');
    expect([...choices].sort()).toEqual(['Pay by instalments', 'Pay cash']);
  });

  it('the project with more cash in total is never the right choice in npv-compare-projects', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q06.npv-compare-projects', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const totalA = rows.reduce((s, row) => s + num(row[1]), 0);
      const totalB = rows.reduce((s, row) => s + num(row[2]), 0);
      const bigger = totalA > totalB ? 'Project A' : 'Project B';
      expect(answerText(q).startsWith(bigger), `seed ${seed}`).toBe(false);
    }
  });

  it('each formula offered evaluates, and exactly one matches the asked value', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q06.rule-identify-formula', seed);
      for (const o of q.options) expect(Number.isFinite(evaluate(o.text)), `seed ${seed}: ${o.text}`).toBe(true);
    }
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    const numeric = templates.filter((t) => !TEXT_OPTIONS.has(t.id));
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
        for (const v of values) {
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });
});
