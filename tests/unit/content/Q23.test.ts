import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q23';
import { tableArea } from '@/generators/Q/Q23.shared';
import { loadDenylist } from '../../../scripts/audit-originality';
import { mark } from '@/play/marking';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q23.binomial-exactly', 'easy', 'c1'],
  ['Q23.binomial-fair-coin', 'easy', 'c1'],
  ['Q23.binomial-mean', 'easy', 'c2'],
  ['Q23.binomial-standard-deviation', 'easy', 'c2'],
  ['Q23.poisson-single-term', 'easy', 'c3'],
  ['Q23.poisson-zero-from-variance', 'easy', 'c3'],
  ['Q23.normal-points-of-inflexion', 'easy', 'c5'],
  ['Q23.normal-properties', 'easy', 'c5'],
  ['Q23.normal-standard-variate', 'easy', 'c6'],
  ['Q23.normal-tail-area', 'easy', 'c6'],
  ['Q23.binomial-at-least-one', 'medium', 'c1'],
  ['Q23.binomial-at-most', 'medium', 'c1'],
  ['Q23.binomial-mode', 'medium', 'c2'],
  ['Q23.poisson-at-most', 'medium', 'c3'],
  ['Q23.poisson-mean-from-ratio', 'medium', 'c4'],
  ['Q23.normal-quartiles', 'medium', 'c5'],
  ['Q23.normal-qd-md-sd', 'medium', 'c5'],
  ['Q23.normal-between-either-side', 'medium', 'c6'],
  ['Q23.normal-between-same-side', 'medium', 'c6'],
  ['Q23.normal-two-tails', 'medium', 'c6'],
  ['Q23.binomial-at-least-k', 'complex', 'c1'],
  ['Q23.binomial-die-throws', 'complex', 'c1'],
  ['Q23.binomial-two-modes', 'complex', 'c2'],
  ['Q23.binomial-p-from-mean-sd', 'complex', 'c2'],
  ['Q23.poisson-mean-two-apart', 'complex', 'c4'],
  ['Q23.poisson-fit-expected-frequency', 'complex', 'c4'],
  ['Q23.normal-expected-count-two-tails', 'complex', 'c6'],
  ['Q23.normal-mean-sd-from-tails', 'complex', 'c7'],
  ['Q23.normal-cut-off-value', 'complex', 'c7'],
  ['Q23.normal-mean-from-tail', 'complex', 'c7'],
];

/** Templates whose options are words, pairs or exact fractions rather than one decimal figure. */
const TEXT_OPTIONS = new Set([
  'Q23.binomial-fair-coin',
  'Q23.binomial-die-throws',
  'Q23.binomial-mode',
  'Q23.binomial-two-modes',
  'Q23.normal-points-of-inflexion',
  'Q23.normal-properties',
  'Q23.normal-mean-sd-from-tails',
]);

/** Templates that print a table of normal areas. */
const NORMAL_TABLE = new Set([
  'Q23.normal-tail-area',
  'Q23.normal-between-either-side',
  'Q23.normal-between-same-side',
  'Q23.normal-two-tails',
  'Q23.normal-expected-count-two-tails',
  'Q23.normal-mean-sd-from-tails',
  'Q23.normal-cut-off-value',
  'Q23.normal-mean-from-tail',
]);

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
const num = (s: string | undefined) => {
  const m = /(−)?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace('−', '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
const round = (x: number, dp: number) => Math.round(x * 10 ** dp + 1e-9) / 10 ** dp;
const choose = (n: number, r: number) => {
  let out = 1;
  for (let i = 1; i <= r; i++) out = (out * (n - r + i)) / i;
  return Math.round(out);
};
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const areas = (q: McqQuestion) => new Map((q.prompt.tables?.find((t) => t.head[0] === 'z')?.rows ?? []).map((r) => [Number(r[0]), Number(r[1])]));
const exps = (q: McqQuestion) => new Map((q.prompt.tables?.find((t) => t.head[0] === 'm')?.rows ?? []).map((r) => [Number(r[0]), Number(r[1])]));

/** Area from 0 to z by Simpson's rule, a route independent of the series in the shared module. */
function simpson(z: number): number {
  const n = 2000;
  const h = z / n;
  const f = (t: number) => Math.exp((-t * t) / 2) / Math.sqrt(2 * Math.PI);
  let s = f(0) + f(z);
  for (let i = 1; i < n; i++) s += (i % 2 === 1 ? 4 : 2) * f(i * h);
  return (s * h) / 3;
}

function shape(text: string): string {
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  return `${(m?.[1] ?? '').length}|${m ? text.slice((m.index ?? 0) + m[0].length) : text}`;
}

describe('Q23 theoretical distribution generators', () => {
  it('Q23 has 30 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(30);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q23');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as Difficulty[]) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all Q23 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('the printed normal areas agree with the curve to four decimal places', () => {
    for (let k = 1; k <= 300; k++) {
      const z = k / 100;
      expect(Math.abs(tableArea(z) - round(simpson(z), 4)), String(z)).toBeLessThan(1e-9);
    }
  });

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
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

  it('every figure option list shows its figures in one format', () => {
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.id === 'Q23.normal-properties' ? 7 : 12);
    }
  });

  it('the correct figure does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const k = values.filter((v) => v < num(answerText(q))).length;
        tally[k] = (tally[k] ?? 0) + 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  it('every question that needs normal areas prints them, with the rounding stated', () => {
    for (const id of NORMAL_TABLE) {
      for (let seed = 1; seed <= 50; seed++) {
        const q = build(id, seed);
        const t = areas(q);
        expect(t.size, `${id} seed ${seed}`).toBeGreaterThan(0);
        for (const [z, a] of t) expect(a, `${id} seed ${seed} z ${z}`).toBe(round(simpson(z), 4));
        expect(q.conventions.join(' '), id).toMatch(/to four decimal places/);
      }
    }
  });

  it('states the rounding wherever the answer can need it', () => {
    each((t, q) => {
      if (['Q23.binomial-fair-coin', 'Q23.binomial-die-throws'].includes(t.id)) expect(q.conventions.join(' ')).toMatch(/lowest terms/);
      else if (!['Q23.binomial-mode', 'Q23.binomial-two-modes', 'Q23.normal-points-of-inflexion', 'Q23.normal-properties'].includes(t.id))
        expect(q.conventions.join(' '), t.id).toMatch(/decimal places|nearest whole number/);
    });
  });

  it('never needs a later topic: no correlation, regression or index numbers in the text', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/correlation|regression|index number/i);
    });
  });

  it('probabilities in the options lie between 0 and 1', () => {
    each((t, q, seed) => {
      if (!/binomial-(exactly|at-)|poisson-(single|zero|at-most)|normal-(tail|between|two-tails)/.test(t.id)) return;
      for (const o of q.options) {
        expect(num(o.text), `${t.id} seed ${seed}`).toBeGreaterThan(0);
        expect(num(o.text), `${t.id} seed ${seed}`).toBeLessThan(1);
      }
    });
  });

  // ------------------------------------------------------------ hand checks from the printed question

  it('binomial-exactly agrees with nCr p^r q^(n − r) worked from the prompt', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q23.binomial-exactly', seed);
      const t = q.prompt.text;
      const n = num(/(\d+) (?:bulbs|shots|seeds|calls|customers)\b/.exec(t)?.[1]);
      const p = num(/probability (0\.\d+)/.exec(t)?.[1]);
      const r = num(/exactly (\d+)/.exec(t)?.[1]);
      expect(answerText(q), t).toBe(round(choose(n, r) * p ** r * (1 - p) ** (n - r), 4).toFixed(4));
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text;
      expect(key).toBe(round(choose(n, r) * (1 - p) ** r * p ** (n - r), 4).toFixed(4));
    }
  });

  it('binomial-mean offers npq as its key slip and binomial-sd offers the variance', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const id of ['Q23.binomial-mean', 'Q23.binomial-standard-deviation']) {
        const q = build(id, seed);
        const t = q.prompt.text;
        const n = num(/(\d+) (?:bulbs|shots|seeds|calls|customers)\b/.exec(t)?.[1]);
        const p = num(/probability (0\.\d+)/.exec(t)?.[1]);
        const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text;
        expect(key, id).toBe(round(n * p * (1 - p), 2).toFixed(2));
        expect(answerText(q), id).toBe(round(id.endsWith('mean') ? n * p : Math.sqrt(n * p * (1 - p)), 2).toFixed(2));
      }
    }
  });

  it('binomial modes agree with the largest term of the distribution', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const id of ['Q23.binomial-mode', 'Q23.binomial-two-modes']) {
        const q = build(id, seed);
        const t = q.prompt.text;
        const n = t.includes('n = ') ? num(/n = (\d+)/.exec(t)?.[1]) : num(/(\d+) (?:bulbs|shots|seeds|calls|customers)\b/.exec(t)?.[1]);
        const p = t.includes('p = ') ? num(/p = ([\d.]+)/.exec(t)?.[1]) : num(/probability (0\.\d+)/.exec(t)?.[1]);
        const terms = Array.from({ length: n + 1 }, (_, k) => choose(n, k) * p ** k * (1 - p) ** (n - k));
        const top = Math.max(...terms);
        const modes = terms.flatMap((v, k) => (Math.abs(v - top) < 1e-12 * top ? [k] : []));
        expect(answerText(q), `${id} ${t}`).toBe(modes.join(' and '));
      }
    }
  });

  it('poisson-single-term and poisson-at-most agree with e^−m m^r ÷ r! from the printed table', () => {
    for (let seed = 1; seed <= 60; seed++) {
      let q = build('Q23.poisson-single-term', seed);
      let m = num(/with mean ([\d.]+)/.exec(q.prompt.text)?.[1]);
      let e = exps(q).get(m) as number;
      expect(e).toBe(round(Math.exp(-m), 4));
      const r = num(/exactly (\d+)/.exec(q.prompt.text)?.[1]);
      expect(answerText(q)).toBe(round((e * m ** r) / fact(r), 4).toFixed(4));

      q = build('Q23.poisson-at-most', seed);
      m = num(/with mean ([\d.]+)/.exec(q.prompt.text)?.[1]);
      e = exps(q).get(m) as number;
      const k = num(/at most (\d+)/.exec(q.prompt.text)?.[1]);
      let s = 0;
      for (let i = 0; i <= k; i++) s += (e * m ** i) / fact(i);
      expect(answerText(q)).toBe(round(s, 4).toFixed(4));
    }
  });

  it('poisson-zero-from-variance takes the mean equal to the variance, and offers m = √variance as its key slip', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q23.poisson-zero-from-variance', seed);
      const v = num(/with variance ([\d.]+)/.exec(q.prompt.text)?.[1]);
      expect(answerText(q)).toBe((exps(q).get(v) as number).toFixed(4));
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text;
      expect(key).toBe((exps(q).get(round(Math.sqrt(v), 4)) as number).toFixed(4));
    }
  });

  it('poisson-fit uses the mean of the observed table', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q23.poisson-fit-expected-frequency', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const n = rows.reduce((a, r) => a + Number(r[1]), 0);
      const m = rows.reduce((a, r) => a + Number(r[0]) * Number(r[1]), 0) / n;
      const e = exps(q).get(round(m, 4)) as number;
      expect(e).toBeDefined();
      const r = num(/expected frequency of (\d+)/.exec(q.prompt.text)?.[1]);
      expect(answerText(q)).toBe(String(Math.round((n * e * m ** r) / fact(r))));
    }
  });

  it('normal tail and between-limit answers add and subtract the printed areas', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q23.normal-two-tails', seed);
      const a = [...areas(q).values()];
      // One printed area is the one used: the answer is 1 − 2A or 2A for it.
      expect(a.some((x) => [round(1 - 2 * x, 4), round(2 * x, 4)].map((y) => y.toFixed(4)).includes(answerText(q)))).toBe(true);
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text;
      if (/by more than/.test(q.prompt.text)) expect(a.some((x) => round(0.5 - x, 4).toFixed(4) === key)).toBe(true);
    }
  });

  it('normal-standard-variate and normal-expected-count offer the variance as the divisor in the key or a named slip', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q23.normal-standard-variate', seed);
      const mu = num(/with mean ([\d.]+)/.exec(q.prompt.text)?.[1]);
      const v = num(/and variance ([\d.]+)/.exec(q.prompt.text)?.[1]);
      const x = num(/a value of ([\d.,]+)/.exec(q.prompt.text)?.[1]);
      expect(answerText(q)).toBe(round((x - mu) / Math.sqrt(v), 2).toFixed(2));
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text;
      expect(key).toBe(round((x - mu) / v, 2).toFixed(2));
    }
  });
});
