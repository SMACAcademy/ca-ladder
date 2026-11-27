import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q12';
import { number, parse, limitOf, sides } from '@/generators/Q/Q12.check';
import { NO_LIMIT, ePow, int, lim, poly, sup, val, whole } from '@/generators/Q/Q12.shared';
import { Fraction } from '@/engine/math/fraction';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q12.left-or-right-limit', 'easy', 'c1'],
  ['Q12.limit-from-a-table', 'easy', 'c1'],
  ['Q12.modulus-over-its-inside', 'easy', 'c1'],
  ['Q12.substitute-in-a-polynomial', 'easy', 'c2'],
  ['Q12.substitute-in-a-quotient', 'easy', 'c2'],
  ['Q12.cancel-a-difference-of-squares', 'easy', 'c3'],
  ['Q12.power-difference-form', 'easy', 'c5'],
  ['Q12.exponential-form', 'easy', 'c5'],
  ['Q12.same-highest-power', 'easy', 'c7'],
  ['Q12.the-three-conditions', 'easy', 'c8'],
  ['Q12.limit-of-a-function-in-parts', 'medium', 'c1'],
  ['Q12.rules-on-given-limits', 'medium', 'c2'],
  ['Q12.cancel-a-common-factor', 'medium', 'c3'],
  ['Q12.rationalise-the-top', 'medium', 'c4'],
  ['Q12.rationalise-the-bottom', 'medium', 'c4'],
  ['Q12.power-of-a-number-form', 'medium', 'c5'],
  ['Q12.logarithm-form', 'medium', 'c5'],
  ['Q12.power-of-one-plus-x-form', 'medium', 'c5'],
  ['Q12.limit-giving-a-power-of-e', 'medium', 'c6'],
  ['Q12.compare-the-highest-powers', 'medium', 'c7'],
  ['Q12.zero-below-or-not', 'medium', 'c7'],
  ['Q12.points-of-discontinuity', 'medium', 'c8'],
  ['Q12.pick-the-continuous-function', 'medium', 'c8'],
  ['Q12.value-that-fills-the-gap', 'medium', 'c9'],
  ['Q12.constant-that-joins-two-parts', 'medium', 'c9'],
  ['Q12.ratio-with-modulus-at-zero', 'complex', 'c1'],
  ['Q12.difference-of-two-roots', 'complex', 'c4'],
  ['Q12.difference-of-exponentials', 'complex', 'c5'],
  ['Q12.power-of-e-with-a-longer-index', 'complex', 'c6'],
  ['Q12.power-of-e-from-a-ratio', 'complex', 'c6'],
  ['Q12.limit-of-a-sum', 'complex', 'c7'],
  ['Q12.which-join-breaks', 'complex', 'c8'],
  ['Q12.two-constants-at-two-joins', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** Every string a learner reads in a question. */
function strings(q: McqQuestion): string[] {
  return [
    q.prompt.text,
    ...q.conventions,
    ...q.hints,
    q.explanation,
    ...q.working.flatMap((w) => [w.title, w.text]),
    ...q.options.map((o) => o.text),
    ...q.errors.flatMap((e) => [e.mistake, e.why]),
    ...(q.prompt.tables ?? []).flatMap((t) => [...t.head, ...t.rows.flat()]),
  ];
}

describe('Q12 helpers', () => {
  it('prints expressions and limits', () => {
    expect(poly([2, -3, 1])).toBe('2x² − 3x + 1');
    expect(poly([1, 0, -25])).toBe('x² − 25');
    expect(poly([-1, 4])).toBe('−x + 4');
    expect(sup(12)).toBe('¹²');
    expect(int(-4)).toBe('−4');
    expect(val(new Fraction(-3, 8))).toBe('−3/8');
    expect(lim(3, 'f(x)', '⁻')).toBe('lim x→3⁻ f(x)');
    expect(lim('∞', '1/x')).toBe('lim x→∞ 1/x');
    expect(ePow(whole(1))).toBe('e');
    expect(ePow(whole(3))).toBe('e^3');
    expect(ePow(whole(-3))).toBe('e^(−3)');
    expect(ePow(new Fraction(1, 3))).toBe('e^(1/3)');
  });

  it('reads printed expressions as a learner would', () => {
    expect(parse('2x² − 3x + 1')(3)).toBe(10);
    expect(parse('(x² − 25)/(2x − 10)')(1)).toBe(3);
    expect(parse('√(x + 5) − 2')(4)).toBe(1);
    expect(parse('3|x − 2|/(x − 2)')(1)).toBe(-3);
    expect(parse('(5x + |x|)/(2x − 7|x|)')(-1)).toBeCloseTo(4 / 9, 10);
    expect(parse('[log_e (1 + 3x)]/(2x)')(1)).toBeCloseTo(Math.log(4) / 2, 10);
    expect(parse('(e^(3x) − e^(−2x))/x')(1)).toBeCloseTo(Math.E ** 3 - Math.E ** -2, 10);
    expect(parse('(5^(2x) − 1)/x')(1)).toBe(24);
    expect(number('(log_e 5)/2')).toBeCloseTo(Math.log(5) / 2, 10);
    expect(number('3 log_e 2')).toBeCloseTo(3 * Math.log(2), 10);
    expect(number('−6.997')).toBeCloseTo(-6.997, 10);
    expect(number('3e')).toBeCloseTo(3 * Math.E, 10);
    expect(number('e^(1/3)')).toBeCloseTo(Math.E ** (1 / 3), 10);
    expect(() => parse('2x)')).toThrow();
  });

  it('tests limits numerically', () => {
    expect(limitOf(sides(parse('(x² − 25)/(x − 5)'), 5))).toBeCloseTo(10, 3);
    expect(limitOf(sides(parse('4|x − 2|/(x − 2)'), 2))).toBeNull();
    expect(limitOf(sides(parse('3/(x − 2)'), 2))).toBeNull();
    expect(limitOf(sides(parse('(1 + 3/x)^x'), '∞'))).toBeCloseTo(Math.E ** 3, 3);
    expect(limitOf(sides(parse('(x² + 1)/(x + 2)'), '∞'))).toBeNull();
  });
});

describe('Q12 templates', () => {
  it('match the plan: ids, difficulties and concepts', () => {
    expect(templates.map((t) => [t.id, t.difficulty, t.conceptId])).toEqual(PLAN);
    for (const t of templates) {
      expect(t.kind, t.id).toBe('mcq');
      expect(t.marks, t.id).toBe(1);
    }
  });

  it.each(templates.map((t) => [t.id, t] as const))('%s passes the 300-seed harness', (_id, t) => {
    const report = runHarness([t], { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(report.issues.slice(0, 5)).toEqual([]);
  });

  it('every question marks its own answer right and every other option wrong', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 25; seed++) {
        const q = build(t.id, seed);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, `${t.id} ${seed}`).toBe(true);
        for (const o of q.options) {
          if (o.id !== q.answer) expect(mark(q, { kind: 'mcq', option: o.id as OptionId }).correct, `${t.id} ${seed}`).toBe(false);
        }
      }
    }
  });

  it('every wrong option has its slip, and one is the key slip', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.id);
        expect(q.errors.map((e) => e.value).sort(), `${t.id} ${seed}`).toEqual([...wrong].sort());
        expect(q.errors.filter((e) => e.key === true).length, `${t.id} ${seed}`).toBe(1);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 15; seed++) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} ${seed}`).toBe(true);
        for (const o of q.options) {
          if (o.id !== q.answer) expect(t.verify({ ...q, answer: o.id } as McqQuestion), `${t.id} ${seed} ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('uses a true minus sign and no combining marks', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const s of strings(build(t.id, seed))) {
          expect(s, t.id).not.toMatch(/\p{M}/u);
          expect(s, t.id).not.toMatch(/(^|[\s(=/^])-\d/);
          expect(s, t.id).not.toMatch(/\+ −|− −/);
        }
      }
    }
  });

  it('the no-limit option states one exact thing in each question', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        expect(q.options.filter((o) => o.text === NO_LIMIT).length, t.id).toBeLessThanOrEqual(1);
        if (answerText(q) === NO_LIMIT) expect(q.conventions.join(' '), t.id).toMatch(/one finite number/);
      }
    }
  });

  it('works the printed cases by hand', () => {
    const q = build('Q12.cancel-a-difference-of-squares', 1);
    const m = /\(x² − (\d+)\)\/\((\d*)x − (\d+)\)/.exec(q.prompt.text);
    const a = Math.sqrt(Number(m?.[1]));
    const k = m?.[2] === '' ? 1 : Number(m?.[2]);
    expect(answerText(q)).toBe(val(new Fraction(2 * a, k)));

    for (let seed = 1; seed <= 20; seed++) {
      const p = build('Q12.power-difference-form', seed);
      const f = /\(x([³⁴⁵⁶]) − (\d+)\)\/\(x − (\d+)\)/.exec(p.prompt.text);
      const n = '⁰¹²³⁴⁵⁶'.indexOf(f?.[1] ?? '');
      const b = Number(f?.[3]);
      expect(Number(f?.[2])).toBe(b ** n);
      expect(answerText(p)).toBe(String(n * b ** (n - 1)));
    }

    for (let seed = 1; seed <= 20; seed++) {
      const p = build('Q12.power-of-one-plus-x-form', seed);
      const f = /\[\(1 \+ (\d*)x\)([³⁴⁵⁸⁹]) − 1\]\/(?:\((\d)x\)|x)/.exec(p.prompt.text);
      const k = f?.[1] === '' ? 1 : Number(f?.[1]);
      const n = '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(f?.[2] ?? '');
      const below = f?.[3] === undefined ? 1 : Number(f[3]);
      expect(answerText(p), p.prompt.text).toBe(val(new Fraction(k * n, below)));
      // The limit, worked from small x on both sides.
      const g = (x: number) => ((1 + k * x) ** n - 1) / (below * x);
      expect((g(1e-5) + g(-1e-5)) / 2).toBeCloseTo((k * n) / below, 4);
    }
  });
});

describe('Q12 branches', () => {
  /** Distinct results of `key` on the questions of seeds 1 to 300. */
  const seen = (id: string, key: (q: McqQuestion) => string) => {
    const out = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) out.add(key(build(id, seed)));
    return [...out].sort();
  };
  const side = (q: McqQuestion) => /x→−?\d+([⁻⁺]?) /.exec(q.prompt.text)?.[1] ?? '';

  it('reaches every branch of every template that has branches', () => {
    expect(seen('Q12.left-or-right-limit', side)).toHaveLength(2);
    expect(seen('Q12.modulus-over-its-inside', side)).toHaveLength(3);
    expect(seen('Q12.ratio-with-modulus-at-zero', side)).toHaveLength(3);
    expect(seen('Q12.rules-on-given-limits', (q) => (q.prompt.text.includes('[f(x)]²') ? 'square' : 'quotient'))).toHaveLength(2);
    expect(seen('Q12.limit-of-a-function-in-parts', (q) => String(answerText(q) === NO_LIMIT))).toHaveLength(2);
    expect(seen('Q12.zero-below-or-not', (q) => String(answerText(q) === NO_LIMIT))).toHaveLength(2);
    expect(seen('Q12.compare-the-highest-powers', (q) => (answerText(q) === NO_LIMIT ? 'none' : answerText(q) === '0' ? 'zero' : 'ratio'))).toHaveLength(3);
    expect(seen('Q12.the-three-conditions', answerText)).toHaveLength(4);
    expect(seen('Q12.which-join-breaks', (q) => answerText(q).replace(/\d/g, ''))).toHaveLength(3);
    expect(seen('Q12.limit-from-a-table', (q) => String(answerText(q) === NO_LIMIT))).toHaveLength(2);
    expect(seen('Q12.points-of-discontinuity', (q) => answerText(q).replace(/−?\d+/g, 'n'))).toHaveLength(3);
    expect(seen('Q12.power-of-a-number-form', (q) => String(q.prompt.text.includes('/x')))).toHaveLength(2);
    expect(seen('Q12.limit-giving-a-power-of-e', (q) => String(q.prompt.text.includes('∞')))).toHaveLength(2);
    expect(seen('Q12.limit-of-a-sum', (q) => /[²³]/.exec(q.prompt.text.split('/')[0] ?? '')?.[0] ?? 'plain')).toHaveLength(3);
  });
});

describe('Q12 originality guards', () => {
  it('avoids worked figures of the familiar kind', () => {
    for (let seed = 1; seed <= 300; seed++) {
      expect(build('Q12.power-of-e-with-a-longer-index', seed).prompt.text).not.toContain('9/x');
      expect(build('Q12.limit-giving-a-power-of-e', seed).prompt.text).not.toContain('9/x');
      expect(build('Q12.ratio-with-modulus-at-zero', seed).prompt.text).toContain('(x² + ');
      expect(build('Q12.value-that-fills-the-gap', seed).prompt.text).not.toContain('(x² − 9)/(x − 3)');
    }
  });
});
