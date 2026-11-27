import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { apSum, apTerm, gpInfinite, gpSum, gpTerm, sumCubes, sumNatural, sumSquares } from '@/engine/math/progression';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q10';
import { addForEver, apTerms, gpTerms, powerSum } from '@/generators/Q/Q10.math';
import { frac, gcd, numbersIn, ordinal, seqIn, signed } from '@/generators/Q/Q10.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Templates the examiner corrected, raised to version 2. */
const EXAMINER_V2 = new Set([
  'Q10.am-or-gm-of-two',
  'Q10.am-gm-least-sum',
  'Q10.ap-sum-multiples',
  'Q10.recurring-decimal',
  'Q10.term-from-sum',
]);

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q10.ap-nth-term', 'easy', 'c1'],
  ['Q10.ap-which-term', 'easy', 'c1'],
  ['Q10.ap-or-gp', 'easy', 'c1'],
  ['Q10.ap-sum', 'easy', 'c2'],
  ['Q10.gp-nth-term', 'easy', 'c3'],
  ['Q10.gp-sum', 'easy', 'c4'],
  ['Q10.am-or-gm-of-two', 'easy', 'c5'],
  ['Q10.am-gm-least-sum', 'easy', 'c7'],
  ['Q10.infinite-gp-sum', 'easy', 'c6'],
  ['Q10.infinite-sum-exists', 'easy', 'c6'],
  ['Q10.sum-of-squares-or-cubes', 'easy', 'c8'],
  ['Q10.sum-of-first-n', 'easy', 'c8'],
  ['Q10.ap-from-two-terms', 'medium', 'c1'],
  ['Q10.ap-sum-multiples', 'medium', 'c2'],
  ['Q10.ap-savings', 'medium', 'c2'],
  ['Q10.gp-sum-rounds', 'medium', 'c4'],
  ['Q10.gp-from-two-terms', 'medium', 'c3'],
  ['Q10.insert-arithmetic-means', 'medium', 'c5'],
  ['Q10.insert-geometric-means', 'medium', 'c5'],
  ['Q10.am-gm-least-value', 'medium', 'c7'],
  ['Q10.recurring-decimal', 'medium', 'c6'],
  ['Q10.infinite-gp-ratio', 'medium', 'c6'],
  ['Q10.sum-of-k-times-k-plus-c', 'medium', 'c8'],
  ['Q10.term-from-sum', 'complex', 'c2'],
  ['Q10.gp-sum-to-last-term', 'complex', 'c4'],
  ['Q10.gp-sum-fraction-ratio', 'complex', 'c4'],
  ['Q10.gp-growth-total', 'complex', 'c4'],
  ['Q10.gp-three-numbers', 'complex', 'c3'],
  ['Q10.numbers-from-am-gm', 'complex', 'c5'],
  ['Q10.am-gm-fence', 'complex', 'c7'],
  ['Q10.bouncing-ball', 'complex', 'c6'],
  ['Q10.sum-of-powers-from-m', 'complex', 'c8'],
];

/** Templates whose options are words, sequences, term numbers or fractions rather than one figure. */
const TEXT_OPTIONS = new Set([
  'Q10.ap-which-term',
  'Q10.ap-or-gp',
  'Q10.infinite-sum-exists',
  'Q10.recurring-decimal',
  'Q10.infinite-gp-ratio',
  'Q10.numbers-from-am-gm',
]);

/** Templates that print a progression and so must say which kind it is. */
const NAMED = new Set([
  'Q10.ap-nth-term',
  'Q10.ap-which-term',
  'Q10.ap-sum',
  'Q10.ap-from-two-terms',
  'Q10.gp-nth-term',
  'Q10.gp-sum',
  'Q10.gp-from-two-terms',
  'Q10.gp-sum-to-last-term',
  'Q10.gp-sum-fraction-ratio',
  'Q10.gp-three-numbers',
  'Q10.infinite-gp-sum',
  'Q10.infinite-gp-ratio',
  'Q10.insert-arithmetic-means',
  'Q10.insert-geometric-means',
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
/** First signed number or fraction in a string. */
const num = (s: string | undefined) => numbersIn(s ?? '')[0] ?? NaN;
const cells = (q: McqQuestion, row = 0) => q.prompt.tables?.[0]?.rows[row] ?? [];
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const nth = (s: string) => Number(/(\d+)(?:st|nd|rd|th) term/.exec(s)?.[1]);

describe('Q10 progression generators', () => {
  it('Q10 has 32 templates as planned, all MCQ, at least 6 per difficulty', () => {
    expect(templates).toHaveLength(32);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q10');
      expect(t.marks, id).toBe(1);
      expect(t.version, id).toBe(EXAMINER_V2.has(id) ? 2 : 1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('all Q10 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    for (const [id, rate] of Object.entries(result.rejectRate)) expect(rate, id).toBeLessThanOrEqual(0.1);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q10 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      for (const e of q.errors) {
        expect(e.mistake.length, where).toBeGreaterThan(8);
        expect(e.why.length, where).toBeGreaterThan(8);
      }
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
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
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
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        seen.add(JSON.stringify([q.prompt, q.options.map((o) => o.text).sort()]));
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('states the kind of progression, and never asks a sum to infinity of a GP whose ratio is 1 or more in size', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const said = [q.prompt.text, ...q.conventions].join(' ');
      if (NAMED.has(t.id)) expect(said, where).toMatch(/arithmetic|geometric/);
      if (/infinite-gp-sum|bouncing|recurring|infinite-gp-ratio/.test(t.id)) {
        const terms = seqIn(q.prompt.text);
        if (terms.length >= 2) expect(Math.abs((terms[1] ?? 0) / (terms[0] ?? 1)), where).toBeLessThan(1);
      }
      if (t.id === 'Q10.infinite-gp-ratio') expect(Math.abs(num(answerText(q))), where).toBeLessThan(1);
    });
  });

  it('states a rounding for every answer that is not exact', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shown = num(answerText(q));
      expect(Number.isInteger(shown), `${t.id} seed ${seed}: ${answerText(q)}`).toBe(true);
      if (t.id === 'Q10.gp-growth-total') expect(q.conventions.join(' '), `seed ${seed}`).toMatch(/nearest whole number/);
      // Every wrong option is an exact slip: none had to be rounded for display.
      expect(q.conventions.some((c) => /in the options are rounded/.test(c)), `${t.id} seed ${seed}`).toBe(false);
    });
  });

  it('keeps the numbers believable', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const text = [q.prompt.text, ...(q.prompt.tables ?? []).flatMap((x) => x.rows.flat())].join(' ');
      for (const v of numbersIn(text)) expect(Math.abs(v), where).toBeLessThanOrEqual(20_000_000);
      for (const m of text.matchAll(/(\d+)(?:st|nd|rd|th) term/g)) expect(Number(m[1]), where).toBeLessThanOrEqual(60);
    });
  });

  // ------------------------------------------------------------ hand checks against the closed forms

  it('the term-by-term routes match the closed forms', () => {
    expect(apTerms(7, 5, 30).at(-1)).toBe(apTerm(7, 5, 30));
    expect(apTerms(4, 6, 20).reduce((s, x) => s + x, 0)).toBe(apSum(4, 6, 20));
    expect(gpTerms(4, 2, 7).at(-1)).toBe(gpTerm(4, 2, 7));
    expect(gpTerms(2, 3, 6).reduce((s, x) => s + x, 0)).toBe(gpSum(2, 3, 6));
    expect(addForEver(18, 1 / 3)).toBeCloseTo(gpInfinite(18, 1 / 3), 9);
    expect(addForEver(48, 1 / 4)).toBeCloseTo(64, 9);
    expect(powerSum(40, 1)).toBe(sumNatural(40));
    expect(powerSum(15, 2)).toBe(sumSquares(15));
    expect(powerSum(10, 3)).toBe(sumCubes(10));
  });

  it('the shared formats print as a learner reads them', () => {
    expect(signed(-1250)).toBe('−1,250');
    expect(signed(125000)).toBe('1,25,000');
    expect(frac(18, 99)).toBe('2/11');
    expect(frac(-4, 6)).toBe('−2/3');
    expect(frac(12, 4)).toBe('3');
    expect(ordinal(1)).toBe('1st');
    expect(ordinal(12)).toBe('12th');
    expect(ordinal(22)).toBe('22nd');
    expect(ordinal(23)).toBe('23rd');
    expect(numbersIn('5, −3, 1,250 and 2/3')).toEqual([5, -3, 1250, 2 / 3]);
    expect(seqIn('the progression 2,100, 420, 84, … goes on')).toEqual([2100, 420, 84]);
    expect(seqIn('Find 3 + 6 + 12 + … + 384.')).toEqual([3, 6, 12]);
  });

  it('AP and GP answers agree with the closed forms, and the key slip is the n-in-place-of-(n − 1) slip', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.ap-nth-term', seed);
      const [a, b] = seqIn(q.prompt.text) as [number, number];
      const n = nth(q.prompt.text);
      expect(num(answerText(q)), `ap seed ${seed}`).toBe(apTerm(a, b - a, n));
      expect(num(keyText(q)), `ap seed ${seed}`).toBe(apTerm(a, b - a, n + 1));

      const g = build('Q10.gp-nth-term', seed);
      const [ga, gb] = seqIn(g.prompt.text) as [number, number];
      const gn = nth(g.prompt.text);
      expect(num(answerText(g)), `gp seed ${seed}`).toBe(gpTerm(ga, gb / ga, gn));
      expect(num(keyText(g)), `gp seed ${seed}`).toBe(gpTerm(ga, gb / ga, gn + 1));

      const s = build('Q10.ap-sum', seed);
      const [sa, sb] = seqIn(s.prompt.text) as [number, number];
      const sn = Number(/first (\d+) terms/.exec(s.prompt.text)?.[1]);
      expect(num(answerText(s)), `ap-sum seed ${seed}`).toBe(apSum(sa, sb - sa, sn));

      const gs = build('Q10.gp-sum', seed);
      const [gsa, gsb] = seqIn(gs.prompt.text) as [number, number];
      const gsn = Number(/first (\d+) terms/.exec(gs.prompt.text)?.[1]);
      expect(num(answerText(gs)), `gp-sum seed ${seed}`).toBe(gpSum(gsa, gsb / gsa, gsn));
      expect(num(keyText(gs)), `gp-sum seed ${seed}`).toBe(gpSum(gsa, gsb / gsa, gsn - 1));
    }
  });

  it('which-term answers are one more than the steps from the first term', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.ap-which-term', seed);
      const [a, b] = seqIn(q.prompt.text) as [number, number];
      const x = num(/is (?:equal to )?(\d[\d,]*)\?/.exec(q.prompt.text)?.[1]);
      expect(nth(answerText(q)), `seed ${seed}`).toBe((x - a) / (b - a) + 1);
      expect(nth(keyText(q)), `seed ${seed}`).toBe((x - a) / (b - a));
    }
  });

  it('sums to infinity are a ÷ (1 − r), and the key slip divides by r', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.infinite-gp-sum', seed);
      const [a, b] = seqIn(q.prompt.text) as [number, number];
      const r = b / a;
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(gpInfinite(a, r), 6);
      expect(num(keyText(q)), `seed ${seed}`).toBeCloseTo(a / r, 6);
    }
  });

  it('recurring decimals give the fraction in lowest terms and agree with the decimal', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.recurring-decimal', seed);
      const text = answerText(q);
      const [p, d] = text.split('/').map(Number) as [number, number];
      expect(gcd(p, d), `seed ${seed}: ${text}`).toBe(1);
      const digits = (cells(q)[0] ?? '').replace('…', '');
      expect(Math.abs(p / d - Number(digits)), `seed ${seed}: ${text} vs ${digits}`).toBeLessThan(0.0011);
    }
  });

  it('means: the GM squared is the product, the inserted means step evenly, and the AM is not below the GM', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.am-or-gm-of-two', seed);
      const [x, y] = numbersIn(q.prompt.text) as [number, number];
      const v = num(answerText(q));
      if (/geometric/.test(q.prompt.text)) {
        expect(v * v, `seed ${seed}`).toBe(x * y);
        expect(num(keyText(q)), `seed ${seed}`).toBe((x + y) / 2);
      } else {
        expect(2 * v, `seed ${seed}`).toBe(x + y);
        expect(num(keyText(q)) ** 2, `seed ${seed}`).toBe(x * y);
      }
      const n = build('Q10.numbers-from-am-gm', seed);
      const [am, gm] = numbersIn(n.prompt.text) as [number, number];
      expect(am, `seed ${seed}`).toBeGreaterThan(gm);
      const [u, w] = numbersIn(answerText(n)) as [number, number];
      expect([u + w, u * w], `seed ${seed}`).toEqual([2 * am, gm * gm]);
    }
  });

  it('AM ≥ GM least values are 2√(ab), and the fence answer is a quarter of the fence by a half of it', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.am-gm-least-value', seed);
      const m = /(\d+)x \+ (\d+)\/x/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const b = Number(m?.[2]);
      expect(num(answerText(q)), `seed ${seed}`).toBe(2 * Math.sqrt(a * b));
      const f = build('Q10.am-gm-fence', seed);
      const fence = numbersIn(f.prompt.text)[0] ?? 0;
      expect(num(answerText(f)), `seed ${seed}`).toBe((fence / 4) * (fence / 2));
    }
  });

  it('special series match term-by-term addition', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.sum-of-powers-from-m', seed);
      const m = /(\d+)([²³]) \+ \d+[²³] \+ … \+ (\d+)[²³]/.exec(q.prompt.text);
      const p = m?.[2] === '²' ? 2 : 3;
      const from = Number(m?.[1]);
      const to = Number(m?.[3]);
      expect(num(answerText(q)), `seed ${seed}`).toBe(powerSum(to, p) - powerSum(from - 1, p));
      expect(num(keyText(q)), `seed ${seed}`).toBe(powerSum(to, p) - powerSum(from, p));
    }
  });

  it('the bouncing ball travels h(1 + r) ÷ (1 − r)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.bouncing-ball', seed);
      const [h, r] = numbersIn(q.prompt.text) as [number, number];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo((h * (1 + r)) / (1 - r), 6);
    }
  });

  it('the growth total rests on the printed factor', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.gp-growth-total', seed);
      const [base, g] = cells(q).map((c) => num(c)) as [number, number];
      const factor = Number(/= (\d+\.\d{4})/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round((base * (factor - 1)) / (g / 100)));
    }
  });

  it('the AP-or-GP and sum-exists questions have exactly one option of the asked kind', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q10.infinite-sum-exists', seed);
      const ratios = q.options.map((o) => {
        const [x, y] = numbersIn(o.text) as [number, number];
        return Math.abs(y / x);
      });
      expect(ratios.filter((r) => r < 1), `seed ${seed}`).toHaveLength(1);
      expect(ratios.filter((r) => r >= 1), `seed ${seed}`).toHaveLength(3);
    }
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = Math.abs(num(answerText(q)));
        const gap = Math.max(2, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          expect(Math.abs(v), `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(Math.abs(v), `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    // ax + b/x: x = 1 and a dropped square root always lie above the answer and √(ab) below, and the
    // dropped root is often more than ten times the answer, so the answer sits third smallest about
    // five times in six. Accepted by the examiner: every slip is genuine, and the least-sum template
    // (which now has the x + 1/x ≥ 2 slip below the answer) puts its answer second or third.
    const fixedPlace = new Set(['Q10.am-gm-least-value']);
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id) && !fixedPlace.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.8);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });
});
