/**
 * Examiner's probe for Q02: every answer worked again from the printed text, on seeds beyond the
 * report, by routes that share nothing with the generators. Also sweeps every branch, the wrong
 * options of the rounded templates, and the stems removed for being too close to published ones.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/Q/Q02';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 51);
const L = Math.log10;
const near = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sup = (s: string) => {
  const neg = s.startsWith('⁻');
  const n = [...s.replace('⁻', '')].reduce((v, c) => v * 10 + SUP.indexOf(c), 0);
  return neg ? -n : n;
};
const sub = (s: string) => (s === '' ? 10 : [...s].reduce((v, c) => v * 10 + SUB.indexOf(c), 0));
const num = (s: string | undefined) => Number((s ?? '').replace('−', '-'));

function t(id: string): Template {
  const x = templates.find((y) => y.id === `Q02.${id}`);
  if (!x) throw new Error(id);
  return x;
}
const q = (id: string, seed: number) => buildQuestion(t(id), seed).question as McqQuestion;
const ans = (x: McqQuestion) => x.options.find((o) => o.id === x.answer)?.text ?? '';
const opts = (x: McqQuestion) => x.options.map((o) => o.text);
const wrong = (x: McqQuestion) => x.options.filter((o) => o.id !== x.answer).map((o) => o.text);

/** Plain number, fraction, power, surd form or written-out logarithm; null for symbols. */
function value(s: string): number | null {
  let m;
  if ((m = /^(−?\d+(?:\.\d+)?)(?: years)?$/.exec(s))) return num(m[1]);
  if ((m = /^(−?)(\d+)\/(\d+)$/.exec(s))) return ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]);
  if ((m = /^−(\d+) \+ (0\.\d+)$/.exec(s))) return -Number(m[1]) + Number(m[2]);
  if ((m = /^(\d+)√(\d+)$/.exec(s))) return Number(m[1]) * Math.sqrt(Number(m[2]));
  if ((m = /^√(\d+)$/.exec(s))) return Math.sqrt(Number(m[1]));
  if ((m = /^(\d+) ([+−]) √(\d+)$/.exec(s))) return Number(m[1]) + (m[2] === '+' ? 1 : -1) * Math.sqrt(Number(m[3]));
  if ((m = /^√(\d+) ([+−]) √(\d+)$/.exec(s))) return Math.sqrt(Number(m[1])) + (m[2] === '+' ? 1 : -1) * Math.sqrt(Number(m[3]));
  if ((m = /^(?:\((\d+)\/(\d+)\)|(\d+))\(√(\d+) ([+−]) √(\d+)\)$/.exec(s))) {
    const c = m[3] ? Number(m[3]) : Number(m[1]) / Number(m[2]);
    return c * (Math.sqrt(Number(m[4])) + (m[5] === '+' ? 1 : -1) * Math.sqrt(Number(m[6])));
  }
  if ((m = /^log (\d+)$/.exec(s))) return L(Number(m[1]));
  if ((m = /^log \((\d+)\/(\d+)\)$/.exec(s))) return L(Number(m[1]) / Number(m[2]));
  if ((m = /^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)$/.exec(s))) return Number(m[1]) ** sup(m[2] ?? '');
  return null;
}

/** Every learner-facing string of a question. */
function strings(x: McqQuestion): string[] {
  return [
    x.prompt.text,
    ...x.conventions,
    ...x.hints,
    ...x.working.flatMap((w) => [w.title, w.text]),
    x.explanation,
    ...opts(x),
    ...x.errors.flatMap((e) => [e.mistake, e.why]),
  ];
}

describe('Q02 probe: answers from the printed text', () => {
  const each = (id: string, f: (x: McqQuestion) => void) => {
    it(id, () => {
      for (const s of SEEDS) f(q(id, s));
    });
  };

  each('product-quotient-law', (x) => {
    const m = /Write (\S+?)([⁰¹²³⁴⁵⁶⁷⁸⁹]*) × \S+?([⁰¹²³⁴⁵⁶⁷⁸⁹]*) ÷ \S+?([⁰¹²³⁴⁵⁶⁷⁸⁹]*) as/.exec(x.prompt.text);
    const [a, b, c] = [m?.[2], m?.[3], m?.[4]].map((s) => (s ? sup(s) : 1)) as [number, number, number];
    const e = a + b - c;
    expect(ans(x)).toBe(e === 1 ? m?.[1] : `${m?.[1]}${[...String(e)].map((d) => SUP[Number(d)]).join('')}`);
  });

  each('zero-and-negative-index', (x) => {
    const m = /of (\d+)⁰ \+ (\d+)(\S*)\./.exec(x.prompt.text);
    const i = m?.[3] ? sup(m[3]) : 1;
    expect(value(ans(x))).toBeCloseTo(1 + Number(m?.[2]) ** i, 9);
  });

  each('fractional-index-value', (x) => {
    const m = /of (\d+)\^\((\d+)\/(\d+)\)\./.exec(x.prompt.text);
    expect(value(ans(x))).toBeCloseTo(Number(m?.[1]) ** (Number(m?.[2]) / Number(m?.[3])), 6);
  });

  each('like-surds', (x) => {
    const m = /√(\d+) \+ √(\d+) − √(\d+)\./.exec(x.prompt.text);
    expect(value(ans(x))).toBeCloseTo(Math.sqrt(Number(m?.[1])) + Math.sqrt(Number(m?.[2])) - Math.sqrt(Number(m?.[3])), 9);
  });

  each('equation-same-base', (x) => {
    const m = /(\d+)\^\((\d+)x ([+−]) (\d+)\) = (\d+)\./.exec(x.prompt.text);
    const v = value(ans(x)) ?? NaN;
    expect(Number(m?.[1]) ** (Number(m?.[2]) * v + (m?.[3] === '+' ? 1 : -1) * Number(m?.[4]))).toBeCloseTo(Number(m?.[5]), 6);
  });

  each('value-of-a-logarithm', (x) => {
    const m = /log([₀-₉]*) (\(1\/(\d+)\)|[\d.]+)\./.exec(x.prompt.text);
    const n = m?.[3] ? 1 / Number(m[3]) : Number(m?.[2]);
    expect(value(ans(x))).toBeCloseTo(L(n) / L(sub(m?.[1] ?? '')), 8);
  });

  each('combine-logs', (x) => {
    const m = /log (\d+) \+ log (\d+) − log (\d+)/.exec(x.prompt.text);
    expect(ans(x)).toBe(`log ${(Number(m?.[1]) * Number(m?.[2])) / Number(m?.[3])}`);
  });

  each('read-the-characteristic', (x) => {
    const n = /log ([\d.]+)\?/.exec(x.prompt.text)?.[1] ?? '';
    const int = n.split('.')[0] ?? '';
    const c = int !== '0' ? int.length - 1 : -(((/^0\.(0*)/.exec(n)?.[1] ?? '').length) + 1);
    expect(value(ans(x))).toBe(c);
  });

  each('equation-with-multipliers', (x) => {
    const m = /(\d+) log x = (\d+) log (\d+)\./.exec(x.prompt.text);
    expect(value(ans(x))).toBeCloseTo(Number(m?.[3]) ** (Number(m?.[2]) / Number(m?.[1])), 6);
  });

  each('powers-of-related-bases', (x) => {
    const m = /Write (\d+)(\S*) × (\d+)(\S*) ÷ (\d+)(\S*) as a single power of (\d+)/.exec(x.prompt.text);
    const part = (b?: string, i?: string) => (i ? sup(i) : 1) * L(Number(b));
    const a = ans(x);
    const shown = /^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/.exec(a);
    expect(shown?.[1]).toBe(m?.[7]);
    expect(part(m?.[1], m?.[2]) + part(m?.[3], m?.[4]) - part(m?.[5], m?.[6])).toBeCloseTo(part(shown?.[1], shown?.[2]), 8);
  });

  each('simplify-brackets', (x) => {
    const m = /\(([a-z])(\S*?)([a-z])(\S*?)\)(\S+) × \(([a-z])(\S*?)([a-z])(\S*?)\)(\S+)\.$/.exec(x.prompt.text);
    const ix = (s?: string) => (s ? sup(s) : 1);
    const outer = [ix(m?.[5]), ix(m?.[10])] as [number, number];
    const i = ix(m?.[2]) * outer[0] + ix(m?.[7]) * outer[1];
    const j = ix(m?.[4]) * outer[0] + ix(m?.[9]) * outer[1];
    const a = new RegExp(`^${m?.[1]}(.*)${m?.[3]}(.*)$`).exec(ans(x));
    expect([ix(a?.[1]), ix(a?.[2])]).toEqual([i, j]);
  });

  each('negative-fractional-index', (x) => {
    const m = /\((\d+)\/(\d+)\)\^\(−(\d+)\/(\d+)\)/.exec(x.prompt.text);
    expect(value(ans(x))).toBeCloseTo((Number(m?.[1]) / Number(m?.[2])) ** (-Number(m?.[3]) / Number(m?.[4])), 8);
  });

  each('rationalise-surd', (x) => {
    const m = /of (\d+)\/\(√(\d+) ([+−]) √(\d+)\)\./.exec(x.prompt.text);
    const d = Math.sqrt(Number(m?.[2])) + (m?.[3] === '+' ? 1 : -1) * Math.sqrt(Number(m?.[4]));
    expect(value(ans(x))).toBeCloseTo(Number(m?.[1]) / d, 8);
    // A fractional multiplier is always bracketed, so it cannot be read as sitting over the surd.
    for (const o of opts(x)) expect(o).not.toMatch(/^\d+\/\d+\(/);
  });

  each('square-root-of-surd', (x) => {
    const m = /of (\d+) ([+−]) 2√(\d+)\./.exec(x.prompt.text);
    const v = value(ans(x)) ?? NaN;
    expect(v).toBeGreaterThan(0);
    expect(v * v).toBeCloseTo(Number(m?.[1]) + (m?.[2] === '+' ? 2 : -2) * Math.sqrt(Number(m?.[3])), 8);
  });

  each('equation-related-bases', (x) => {
    const side = (s: string, v: number) => {
      const m = /^(\d+)(?:ˣ|\^\(x ([+−]) (\d+)\))$/.exec(s);
      return (v + (m?.[2] === '−' ? -1 : 1) * Number(m?.[3] ?? 0)) * L(Number(m?.[1]));
    };
    const m = /x: (.+) = (.+)\.$/.exec(x.prompt.text);
    const v = value(ans(x)) ?? NaN;
    expect(side(m?.[1] ?? '', v)).toBeCloseTo(side(m?.[2] ?? '', v), 8);
    expect(x.prompt.text).not.toContain('^(x)');
    expect(x.working.map((w) => w.text).join(' ')).not.toMatch(/\d\(x\)/);
  });

  each('find-base-or-number', (x) => {
    const v = value(ans(x)) ?? NaN;
    const b = /log_x (\d+) = (\d+)\/(\d+)/.exec(x.prompt.text);
    if (b) expect(L(Number(b[1])) / L(v)).toBeCloseTo(Number(b[2]) / Number(b[3]), 8);
    else {
      const n = /log([₀-₉]+) x = (\d+)\/(\d+)/.exec(x.prompt.text);
      expect(L(v) / L(sub(n?.[1] ?? ''))).toBeCloseTo(Number(n?.[2]) / Number(n?.[3]), 8);
    }
  });

  each('log-of-one-and-of-the-base', (x) => {
    const k = /\^\(log\S+ (\d+)\)/.exec(x.prompt.text)?.[1];
    expect(value(ans(x))).toBe(1 + Number(k));
  });

  each('log-from-given-values', (x) => {
    const a = /find log ([\d.]+)\./.exec(x.prompt.text)?.[1] ?? '';
    // True log to four places can differ by at most a few units; the options sit 0.01 apart.
    expect(Math.abs((value(ans(x)) ?? NaN) - L(Number(a)))).toBeLessThan(0.0003);
    for (const o of wrong(x)) expect(Math.abs((value(o) ?? NaN) - (value(ans(x)) ?? NaN))).toBeGreaterThanOrEqual(0.0099);
  });

  each('chain-of-logs', (x) => {
    const ls = [...x.prompt.text.matchAll(/log([₀-₉]+) (\d+)/g)];
    const v = ls.reduce((p, m) => (p * L(Number(m[2]))) / L(sub(m[1] ?? '')), 1);
    expect(value(ans(x))).toBeCloseTo(v, 8);
  });

  each('base-and-number-powers', (x) => {
    const r = /logarithm of (\d+) to the base √(\d+)/.exec(x.prompt.text);
    const m = /log([₀-₉]+) (\d+)\./.exec(x.prompt.text);
    const v = r ? L(Number(r[1])) / (0.5 * L(Number(r[2]))) : L(Number(m?.[2])) / L(sub(m?.[1] ?? ''));
    expect(value(ans(x))).toBeCloseTo(v, 8);
  });

  each('same-digits-same-mantissa', (x) => {
    const m = /Given log ([\d.]+) = ([\d.]+), find log ([\d.]+)\./.exec(x.prompt.text);
    const v = Number(m?.[2]) + Math.round(L(Number(m?.[3]) / Number(m?.[1])));
    expect(value(ans(x))).toBeCloseTo(v, 6);
    expect(Number(m?.[2])).toBeCloseTo(L(Number(m?.[1])), 3);
  });

  each('equation-with-two-logs', (x) => {
    const m = /\(x − (\d+)\) = (\d+)\./.exec(x.prompt.text);
    const v = value(ans(x)) ?? NaN;
    expect(v).toBeGreaterThan(Number(m?.[1]));
    expect(v * (v - Number(m?.[1]))).toBeCloseTo(10 ** Number(m?.[2]), 6);
  });

  each('log-of-a-log', (x) => {
    const m = /log([₀-₉]+) \(log([₀-₉]+) x\) = (\d+)/.exec(x.prompt.text);
    expect(value(ans(x))).toBe(sub(m?.[2] ?? '') ** (sub(m?.[1] ?? '') ** Number(m?.[3])));
  });

  each('surd-and-its-reciprocal', (x) => {
    const m = /= (\d+) \+ √(\d+), find the value of \S+?(²?) \+/.exec(x.prompt.text);
    const a = Number(m?.[1]) + Math.sqrt(Number(m?.[2]));
    expect(value(ans(x))).toBeCloseTo(m?.[3] ? a * a + 1 / (a * a) : a + 1 / a, 5);
  });

  each('equal-powers-relation', (x) => {
    const m = /If (\d+)ˣ = (\d+)ʸ = (\d+)(ᶻ|\^\(−z\))/.exec(x.prompt.text);
    const [X, Y, Z] = [1 / L(Number(m?.[1])), 1 / L(Number(m?.[2])), (m?.[4] === 'ᶻ' ? 1 : -1) / L(Number(m?.[3]))];
    const v = ans(x) === 'z = xy/(x + y)' ? (X * Y) / (X + Y) : ans(x) === 'z = −xy/(x + y)' ? (-X * Y) / (X + Y) : NaN;
    expect(v).toBeCloseTo(Z, 8);
    expect(x.prompt.text).not.toContain('^(z)');
  });

  each('simplify-log-expression', (x) => {
    const m = /½ log (\d+) \+ 2 log (\d+) − log (\d+)\./.exec(x.prompt.text);
    expect(value(ans(x))).toBeCloseTo(0.5 * L(Number(m?.[1])) + 2 * L(Number(m?.[2])) - L(Number(m?.[3])), 9);
    for (const o of opts(x)) expect(o).not.toMatch(/^log \d+\/\d+/);
  });

  each('change-base-with-given-logs', (x) => {
    const m = /find log([₀-₉]+) (\d+)\./.exec(x.prompt.text);
    expect((L(Number(m?.[2])) / L(sub(m?.[1] ?? ''))).toFixed(2)).toBe(ans(x));
  });

  each('digits-from-the-characteristic', (x) => {
    const d = /log (\d) = \S+, how many digits does \d(\S+) have/.exec(x.prompt.text);
    if (d) {
      expect(value(ans(x))).toBe(String(BigInt(Number(d[1])) ** BigInt(sup(d[2] ?? ''))).length);
    } else {
      const z = /log (\d) = \S+, how many zeros come just after the decimal point when \d⁻(\S+) is/.exec(x.prompt.text);
      const v = Number(z?.[1]) ** -sup(z?.[2] ?? '');
      expect(value(ans(x))).toBe(-Math.floor(L(v)) - 1);
    }
  });

  each('antilogarithm', (x) => {
    const m = /whose logarithm is (.+)\.$/.exec(x.prompt.text);
    const raw = m?.[1] ?? '';
    const lg = value(raw) ?? NaN;
    expect(L(value(ans(x)) ?? NaN)).toBeCloseTo(lg, 3);
  });

  each('equation-mixed-bases', (x) => {
    const m = [...x.prompt.text.matchAll(/log([₀-₉]+) x/g)].map((y) => sub(y[1] ?? ''));
    const S = Number(/= (\d+)\./.exec(x.prompt.text)?.[1]);
    const a = /^(\d+)(.*)$/.exec(ans(x));
    const logx = (a?.[2] ? sup(a[2]) : 1) * L(Number(a?.[1]));
    expect(m.reduce((s, b) => s + logx / L(b), 0)).toBeCloseTo(S, 8);
  });

  each('time-by-logarithms', (x) => {
    const m = /× \((\d\.\d+)\)ⁿ.*reach (\d) times.*Take log \S+ = (\S+) and log \d = (\S+)\.$/.exec(x.prompt.text);
    const a = value(ans(x)) ?? NaN;
    expect(a).toBeCloseTo(Number(m?.[4]) / Number(m?.[3]), 1);
    // Printed logs and true logs give one answer, so no second figure is defensible.
    expect((Math.log(Number(m?.[2])) / Math.log(Number(m?.[1]))).toFixed(1)).toBe(a.toFixed(1));
    const g = Number(m?.[1]);
    const k = Number(m?.[2]);
    const slips = [(k - 1) / (g - 1), Number(m?.[4]) / (g - 1), L(k + 1) / Number(m?.[3])].map((v) => v.toFixed(1));
    for (const o of wrong(x)) expect(slips).toContain((value(o) ?? NaN).toFixed(1));
  });

  each('cube-of-index-sum', (x) => {
    const m = /= (\d+)\^\(1\/3\) ([+−]) \d+\^\(−1\/3\), find the value of (\d+)\S+ ([+−]) (\d+)\S+\./.exec(x.prompt.text);
    const c = Math.cbrt(Number(m?.[1]));
    const v = m?.[2] === '+' ? c + 1 / c : c - 1 / c;
    expect(value(ans(x))).toBeCloseTo(Number(m?.[3]) * v ** 3 + (m?.[4] === '+' ? 1 : -1) * Number(m?.[5]) * v, 7);
  });

  each('index-chain-product', (x) => {
    const m = /If (\d)ˣ = (\d), \dʸ = (\d) and \dᶻ = (\d+),/.exec(x.prompt.text);
    expect(value(ans(x))).toBeCloseTo((L(Number(m?.[2])) / L(Number(m?.[1]))) * (L(Number(m?.[3])) / L(Number(m?.[2]))) * (L(Number(m?.[4])) / L(Number(m?.[3]))), 8);
  });

  each('logs-in-the-index', (x) => {
    expect(ans(x)).toBe('1');
    const m = /(\d+)\^\(log (\d+)\) ÷ (\d+)\^\(log (\d+)\)/.exec(x.prompt.text);
    if (m) expect(Number(m[1]) ** L(Number(m[2]))).toBeCloseTo(Number(m[3]) ** L(Number(m[4])), 8);
  });

  each('log-relation-of-two-numbers', (x) => {
    const k = Number(/\)\/(\d+)\)/.exec(x.prompt.text)?.[1]);
    // b = 1 and a found numerically from (a + 1)/k = √a.
    const r = (k + Math.sqrt(k * k - 4)) / 2;
    const a = r * r;
    expect(L((a + 1) / k)).toBeCloseTo(0.5 * L(a), 9);
    expect(value(ans(x))).toBeCloseTo(a + 1 / a, 7);
  });

  each('sum-of-reciprocal-logs', (x) => {
    if (x.prompt.text.includes('log_')) {
      expect(ans(x)).toBe(x.prompt.text.includes('1/(1 +') ? '1' : '2');
      return;
    }
    const plus = x.prompt.text.includes('1/(1 +');
    const ls = [...x.prompt.text.matchAll(/log([₀-₉]+) (\d+)/g)];
    expect(ls).toHaveLength(3);
    const v = ls.reduce((s, m) => s + 1 / ((plus ? 1 : 0) + L(Number(m[2])) / L(sub(m[1] ?? ''))), 0);
    expect(value(ans(x))).toBeCloseTo(v, 8);
  });
});

describe('Q02 probe: across all templates', () => {
  it('nothing prints an ascii minus, the bar or a multiplier of 1', () => {
    for (const tmpl of templates) {
      for (const s of SEEDS) {
        const x = buildQuestion(tmpl, s).question as McqQuestion;
        for (const str of strings(x)) {
          expect(str, `${tmpl.id} ${s}`).not.toMatch(/(^|[\s(=])-\d/);
          expect(str, `${tmpl.id} ${s}`).not.toContain('̄');
          expect(str, `${tmpl.id} ${s}`).not.toMatch(/\b1 log\b/);
        }
      }
    }
  });

  it('no two options of a question have the same value, whatever their form', () => {
    for (const tmpl of templates) {
      for (const s of SEEDS) {
        const x = buildQuestion(tmpl, s).question as McqQuestion;
        const vals = opts(x).map(value).filter((v): v is number => v !== null);
        for (let i = 0; i < vals.length; i++) {
          for (let j = i + 1; j < vals.length; j++) expect(near(vals[i] ?? 0, vals[j] ?? 1), `${tmpl.id} ${s}: ${opts(x).join(' | ')}`).toBe(false);
        }
      }
    }
  });

  it('every branch is reached', () => {
    const seen = (id: string, tests: RegExp[]) => {
      const texts = SEEDS.map((s) => q(id, s).prompt.text);
      for (const r of tests) expect(texts.some((p) => r.test(p)), `${id} ${r}`).toBe(true);
    };
    seen('equation-related-bases', [/x: \d+ˣ = /, / = \d+ˣ\.$/, /\^\(x − \d\) = /, /\^\(x \+ \d\) = /]);
    seen('equal-powers-relation', [/ᶻ/, /\^\(−z\)/]);
    seen('cyclic-indices', [/^Simplify: \w\^\(/, /^Simplify: \(/, /^Simplify: 1\//]);
    seen('sum-of-reciprocal-logs', [/log_\w \w\w\)/, /log_\w\w \(/, /1\/\(1 \+ log[₀-₉]/, /1\/log[₀-₉]+ \d+ \+/]);
    seen('rationalise-surd', [/ \+ √/, / − √/]);
    seen('square-root-of-surd', [/ \+ 2√/, / − 2√/]);
    seen('find-base-or-number', [/log_x/, /log[₀-₉]+ x/]);
    seen('base-and-number-powers', [/to the base √/, /log[₀-₉]+ \d+\./]);
    seen('log-from-given-values', [/find log 0?\d*\.\d+\./, /find log \d+\./]);
    seen('digits-from-the-characteristic', [/how many digits/, /how many zeros/]);
    seen('antilogarithm', [/logarithm is −\d+\.\d+\./, /logarithm is −\d+ \+ 0\.\d+\./, /logarithm is \d\.\d+\./]);
    seen('same-digits-same-mantissa', [/find log 0\./, /find log [1-9]/]);
    seen('logs-in-the-index', [/^Simplify/, /÷/]);
    seen('cube-of-index-sum', [/1\/3\) \+ /, /1\/3\) − /]);
    seen('surd-and-its-reciprocal', [/² \+ 1/, /= \d+ \+ √\d+, find the value of \w \+/]);
  });

  it('stems and figures too close to published exercises never appear', () => {
    const banned: [string, RegExp][] = [
      ['equation-with-two-logs', /log \(x − 3\) = 1\./],
      ['equation-with-multipliers', /^Solve for x: 2 log x = 4 log 3\.$/],
      ['log-of-a-log', /log₂ \(log₃ x\) = 3/],
      ['equation-mixed-bases', /log₂ x \+ log₄ x \+ log₁₆ x/],
      ['value-of-a-logarithm', /log₂ (8|16)\.|log₅ \(1\/125\)|of log 1000\./],
      ['square-root-of-surd', /of 11 \+ 2√30/],
      ['simplify-log-expression', /½ log 25 /],
    ];
    for (const [id, r] of banned) {
      for (let s = 1; s <= 600; s++) expect(q(id, s).prompt.text, id).not.toMatch(r);
    }
  });
});

/** The option text of the shown slip whose mistake starts with `mistake`, or undefined when not shown. */
function slipText(x: McqQuestion, mistake: string): string | undefined {
  const e = x.errors.find((y) => y.mistake.startsWith(mistake));
  return e === undefined ? undefined : x.options.find((o) => o.id === e.value)?.text;
}

describe('Q02 probe: the answer is not always at one end of the options', () => {
  const SPREAD = Array.from({ length: 301 }, (_, i) => i + 1000);
  const spread = (id: string, check: (x: McqQuestion) => boolean) => {
    let middle = 0;
    let shown = 0;
    for (const s of SPREAD) {
      const x = q(id, s);
      const vals = opts(x).map((o) => value(o) ?? NaN);
      const a = value(ans(x)) ?? NaN;
      expect(vals.every(Number.isFinite), opts(x).join(' ; ')).toBe(true);
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) middle += 1;
      if (check(x)) shown += 1;
    }
    expect(middle / SPREAD.length, id).toBeGreaterThanOrEqual(0.25);
    expect(shown, `${id}: the new slip never shows`).toBeGreaterThan(0);
  };

  it('log-of-a-log: the index and the base swapped, (outer value) to the power of the inner base', () => {
    spread('log-of-a-log', (x) => {
      const m = /log([₀-₉]+) \(log([₀-₉]+) x\) = (\d+)/.exec(x.prompt.text);
      const b = sub(m?.[2] ?? '');
      const inner = sub(m?.[1] ?? '') ** Number(m?.[3]);
      const text = slipText(x, `Raised ${inner} to the power ${b}`);
      if (text === undefined) return false;
      expect(value(text)).toBe(inner ** b);
      return true;
    });
  });

  it('simplify-log-expression: 2 log t read as log 2t, below the answer', () => {
    spread('simplify-log-expression', (x) => {
      const m = /½ log (\d+) \+ 2 log (\d+) − log (\d+)\./.exec(x.prompt.text);
      const [s2, t, w] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      const text = slipText(x, `Took 2 log ${t} as log ${2 * t}`);
      if (text === undefined) return false;
      expect(t).not.toBe(2);
      expect(value(text)).toBeCloseTo(0.5 * L(s2) + L(2 * t) - L(w), 9);
      expect(value(text) ?? NaN).toBeLessThan(value(ans(x)) ?? NaN);
      return true;
    });
  });
});
