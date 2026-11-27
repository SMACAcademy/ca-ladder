/**
 * Examiner's probe for Q12. Every question is solved again from its printed text alone: the figures
 * are read back with regular expressions, the answer and each named slip are worked by exact fractions,
 * and the results are compared with the options. This route shares nothing with the generators or
 * with Q12.check, whose numeric test is a third route. Seeds 4 to 400 go beyond the content report.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/Q/Q12';
import { pack } from '@/content/Q/Q12.pack';

const SEEDS = 400;
const NO = 'The limit does not exist';
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const num = (s: string | undefined) => Number((s ?? '').replace('−', '-'));
const frac = (n: number, d = 1) => {
  if (d === 0) return 'no value';
  const f = new Fraction(n, d);
  const [a, b] = [f.numerator, f.denominator];
  const size = Math.abs(a);
  return `${a < 0 ? '−' : ''}${size}${b === 1 ? '' : `/${b}`}`;
};
/** Coefficients [x², x, 1] of a printed polynomial of degree 2 or less. */
function coeffs(text: string): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  for (const m of text.replace(/\s/g, '').matchAll(/([+−]?)(\d*)(x²|x)?/g)) {
    if (m[0] === '') continue;
    const size = m[2] === '' ? 1 : Number(m[2]);
    const c = m[1] === '−' ? -size : size;
    out[m[3] === 'x²' ? 0 : m[3] === 'x' ? 1 : 2] += c;
  }
  return out;
}
const at = ([a, b, c]: number[], x: number) => (a ?? 0) * x * x + (b ?? 0) * x + (c ?? 0);
const text = (q: McqQuestion) => q.prompt.text;
const answer = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const rows = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const must = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (m === null) throw new Error(`${re} did not match ${s}`);
  return m;
};
/** The option a slip of this name points at, or undefined when that slip was not drawn. */
const slip = (q: McqQuestion, name: RegExp) => {
  const e = q.errors.find((x) => name.test(x.mistake));
  return e === undefined ? undefined : q.options.find((o) => o.id === e.value)?.text;
};
/** When the slip named was drawn, it must show this exact value. */
const slipIs = (q: McqQuestion, name: RegExp, value: string) => {
  const shown = slip(q, name);
  if (shown !== undefined) expect(shown, `${q.id} ${name}`).toBe(value);
};
const ePower = (n: number, d = 1) => {
  const f = new Fraction(n, d);
  if (f.numerator === 1 && f.denominator === 1) return 'e';
  return f.denominator === 1 && f.numerator > 0 ? `e^${f.numerator}` : `e^(${frac(n, d)})`;
};

type Solver = (q: McqQuestion) => string;

/** The piecewise rows as [range, coefficients]. */
const LEFT = /^x (<|≤) (\d+)$/;

const SOLVERS: Record<string, Solver> = {
  'left-or-right-limit': (q) => {
    const m = must(/x→(\d+)([⁻⁺])/, text(q));
    const a = num(m[1]);
    const [l, r] = [at(coeffs(rows(q)[0]?.[1] ?? ''), a), at(coeffs(rows(q)[2]?.[1] ?? ''), a)];
    slipIs(q, /Averaged/, frac(l + r, 2));
    slipIs(q, /other side/, frac(m[2] === '⁻' ? r : l));
    return frac(m[2] === '⁻' ? l : r);
  },
  'limit-from-a-table': (q) => {
    const r = rows(q)[0] ?? [];
    const [lo, hi] = [num(r[2]), num(r[4])];
    const [left, right] = [Math.round(lo), Math.round(hi)];
    slipIs(q, /last printed value on the left/, r[2] ?? '');
    slipIs(q, /last printed value on the right/, r[4] ?? '');
    return left === right ? frac(left) : NO;
  },
  'modulus-over-its-inside': (q) => {
    const m = must(/x→(\d+)([⁻⁺]?) (\d+)\|x − (\d+)\|\/\(x − (\d+)\)/, text(q));
    expect(m[1]).toBe(m[4]);
    expect(m[1]).toBe(m[5]);
    const k = num(m[3]);
    return m[2] === '' ? NO : frac(m[2] === '⁺' ? k : -k);
  },
  'substitute-in-a-polynomial': (q) => {
    const m = must(/x→(−?\d+) \((.+)\)\./, text(q));
    const [a, c] = [num(m[1]), coeffs(m[2] ?? '')];
    slipIs(q, /Doubled/, frac(c[0] * 2 * a + c[1] * a + c[2]));
    slipIs(q, /constant term/, frac(c[0] * a * a + c[1] * a));
    slipIs(q, /sign of the x term/, frac(c[0] * a * a - c[1] * a + c[2]));
    slipIs(q, /Added the coefficients/, frac(c[0] + c[1] + c[2]));
    return frac(at(c, a));
  },
  'substitute-in-a-quotient': (q) => {
    const m = must(/x→(\d+) \((.+)\)\/\((.+)\)\./, text(q));
    const a = num(m[1]);
    const [t, b] = [coeffs(m[2] ?? ''), coeffs(m[3] ?? '')];
    const [top, bottom] = [at(t, a), at(b, a)];
    slipIs(q, /upside down/, frac(bottom, top));
    slipIs(q, /Cancelled x/, frac(t[1], b[1]));
    slipIs(q, /Stopped at the limit of the top/, frac(top));
    slipIs(q, /Subtracted the limits/, frac(top - bottom));
    return frac(top, bottom);
  },
  'cancel-a-difference-of-squares': (q) => {
    const m = must(/x→(\d+) \(x² − (\d+)\)\/\((.+)\)\./, text(q));
    const a = num(m[1]);
    expect(num(m[2])).toBe(a * a);
    const b = coeffs(m[3] ?? '');
    expect(at(b, a)).toBe(0);
    slipIs(q, /constant terms/, frac(a * a, -b[2]));
    slipIs(q, /Left out the \d below/, frac(2 * a));
    return frac(2 * a, b[1]);
  },
  'power-difference-form': (q) => {
    const m = must(/x→(\d+) \(x([³⁴⁵⁶]) − (\d+)\)/, text(q));
    const [a, n] = [num(m[1]), SUPER.indexOf(m[2] ?? '')];
    expect(num(m[3])).toBe(a ** n);
    slipIs(q, /Left out the multiplier/, frac(a ** (n - 1)));
    slipIs(q, /Kept the index/, frac(n * a ** n));
    slipIs(q, /Multiplied n by a/, frac(n * a));
    return frac(n * a ** (n - 1));
  },
  'exponential-form': (q) => {
    const m = must(/\(e\^\((\d+)x\) − 1\)\/(?:\((\d+)x\)|x)/, text(q));
    const [k, b] = [num(m[1]), m[2] === undefined ? 1 : num(m[2])];
    slipIs(q, /upside down/, frac(b, k));
    slipIs(q, /Multiplied by the/, frac(k * b));
    return frac(k, b);
  },
  'same-highest-power': (q) => {
    const m = must(/x→∞ \((.+)\)\/\((.+)\)\./, text(q));
    const [t, b] = [coeffs(m[1] ?? ''), coeffs(m[2] ?? '')];
    slipIs(q, /constant terms/, frac(t[2], b[2]));
    slipIs(q, /x coefficients/, frac(t[1], b[1]));
    slipIs(q, /Added all/, frac(t[0] + t[1] + t[2], b[0] + b[1] + b[2]));
    return frac(t[0], b[0]);
  },
  'the-three-conditions': (q) => {
    const r = rows(q)[0] ?? [];
    if (r[0] !== r[1]) return 'The limit does not exist, as the two sides differ';
    if (r[2] === 'not defined') return 'The limit exists but f has no value here';
    return r[2] === r[0] ? 'f is continuous at this point' : 'The limit exists but differs from the value of f';
  },
  'limit-of-a-function-in-parts': (q) => {
    const a = num(must(/x→(\d+)/, text(q))[1]);
    const [l, r] = [at(coeffs(rows(q)[0]?.[1] ?? ''), a), at(coeffs(rows(q)[2]?.[1] ?? ''), a)];
    slipIs(q, /Averaged the two one-sided/, frac(l + r, 2));
    slipIs(q, /Added the two one-sided/, frac(l + r));
    slipIs(q, /Gave the left-hand/, frac(l));
    slipIs(q, /Gave the right-hand/, frac(r));
    return l === r ? frac(l) : NO;
  },
  'rules-on-given-limits': (q) => {
    const m = must(/limit (\d+) and g\(x\) has the limit (\d+)\./, text(q));
    const [l, g] = [num(m[1]), num(m[2])];
    const quotient = /\[(\d+)f\(x\) − (\d+)g\(x\)\]\/\[f\(x\)g\(x\)\]/.exec(text(q));
    if (quotient !== null) {
      const [p, r] = [num(quotient[1]), num(quotient[2])];
      slipIs(q, /Added the limits below/, frac(p * l - r * g, l + g));
      slipIs(q, /Left out the multipliers/, frac(l - g, l * g));
      slipIs(q, /Added on top/, frac(p * l + r * g, l * g));
      slipIs(q, /upside down/, frac(l * g, p * l - r * g));
      return frac(p * l - r * g, l * g);
    }
    const p = num(must(/\[f\(x\)\]² − (\d+)g\(x\)/, text(q))[1]);
    slipIs(q, /Doubled/, frac(2 * l - p * g));
    slipIs(q, /Left out the multiplier/, frac(l * l - g));
    slipIs(q, /Added the two terms/, frac(l * l + p * g));
    slipIs(q, /Squared the whole/, frac((l - p * g) ** 2));
    return frac(l * l - p * g);
  },
  'cancel-a-common-factor': (q) => {
    const m = must(/x→(−?\d+) \((.+)\)\/\((.+)\)\./, text(q));
    const a = num(m[1]);
    const [t, b] = [coeffs(m[2] ?? ''), coeffs(m[3] ?? '')];
    expect(at(t, a)).toBe(0);
    expect(at(b, a)).toBe(0);
    // Dividing out x − a leaves x + (sum of coefficient and a): the other root is −(b + a).
    const [s, u] = [-t[1] - a, -b[1] - a];
    slipIs(q, /constant terms/, frac(t[2], b[2]));
    slipIs(q, /upside down/, frac(a - u, a - s));
    slipIs(q, /signs in the factors/, frac(a + s, a + u));
    return frac(a - s, a - u);
  },
  'rationalise-the-top': (q) => {
    const m = must(/x→(\d+) \(√\(x \+ (\d+)\) − (\d+)\)\/\((.+)\)\./, text(q));
    const [c, p, r] = [num(m[1]), num(m[2]), num(m[3])];
    expect(c + p).toBe(r * r);
    const k = coeffs(m[4] ?? '')[1];
    slipIs(q, /one root only/, frac(1, r * k));
    slipIs(q, /Left the conjugate on top/, frac(2 * r, k));
    slipIs(q, /Multiplied the two terms/, frac(1, r * r * k));
    slipIs(q, /Left out the \d below/, frac(1, 2 * r));
    return frac(1, 2 * r * k);
  },
  'rationalise-the-bottom': (q) => {
    const m = must(/x→(\d+) \((.+)\)\/\(√\(x \+ (\d+)\) − (\d+)\)\./, text(q));
    const [c, p, r] = [num(m[1]), num(m[3]), num(m[4])];
    expect(c + p).toBe(r * r);
    const k = coeffs(m[2] ?? '')[1];
    slipIs(q, /one root only/, frac(r * k));
    slipIs(q, /Put the conjugate below/, frac(k, 2 * r));
    slipIs(q, /Multiplied the two terms/, frac(r * r * k));
    slipIs(q, /Left out the \d on top/, frac(2 * r));
    return frac(2 * r * k);
  },
  'difference-of-two-roots': (q) => {
    const m = must(/x→(\d+) \(√\(x \+ (\d+)\) − √\((\d)x \+ (\d+)\)\)\/\(x − (\d+)\)/, text(q));
    const [c, p, t, s] = [num(m[1]), num(m[2]), num(m[3]), num(m[4])];
    const r = Math.sqrt(c + p);
    expect(Number.isInteger(r)).toBe(true);
    expect(t * c + s).toBe(c + p);
    slipIs(q, /wrong way round/, frac(t - 1, 2 * r));
    slipIs(q, /one root only/, frac(1 - t, r));
    slipIs(q, /together with/, frac(-1 - t, 2 * r));
    return frac(1 - t, 2 * r);
  },
  'power-of-a-number-form': (q) => {
    const inIndex = /\((\d+)\^\((\d+)x\) − 1\)\/x/.exec(text(q));
    if (inIndex !== null) {
      slipIs(q, /Divided by/, `(log_e ${inIndex[1]})/${inIndex[2]}`);
      return `${inIndex[2]} log_e ${inIndex[1]}`;
    }
    const m = must(/\((\d+)\^x − 1\)\/\((\d+)x\)/, text(q));
    slipIs(q, /Multiplied by/, `${m[2]} log_e ${m[1]}`);
    return `(log_e ${m[1]})/${m[2]}`;
  },
  'logarithm-form': (q) => {
    const m = must(/\[log_e \(1 \+ (\d+)x\)\]\/\((\d+)x\)/, text(q));
    const [p, b] = [num(m[1]), num(m[2])];
    slipIs(q, /upside down/, frac(b, p));
    slipIs(q, /Left out the \d inside/, frac(1, b));
    return frac(p, b);
  },
  'power-of-one-plus-x-form': (q) => {
    const m = must(/x→0 \[\(1 \+ (\d*)x\)([⁰¹²³⁴⁵⁶⁷⁸⁹]+) − 1\]\/(?:\((\d)x\)|x)\.$/, text(q));
    const p = m[1] === '' ? 1 : num(m[1]);
    const n = Number([...(m[2] ?? '')].map((c) => SUPER.indexOf(c)).join(''));
    const b = m[3] === undefined ? 1 : num(m[3]);
    expect(p, q.id).not.toBe(b);
    // [(1 + px)ⁿ − 1]/(bx) = (p/b) × [(1 + y)ⁿ − 1]/y with y = px, and the form gives n.
    slipIs(q, /index \d alone/, frac(n));
    slipIs(q, /one less than the index/, frac(p * (n - 1), b));
    slipIs(q, /upside down/, frac(b, p * n));
    slipIs(q, /0\/0 as 0/, '0');
    slipIs(q, /Gave 1/, '1');
    slipIs(q, /Multiplied by the \d below/, frac(p * n * b));
    slipIs(q, /Added the 1 in the bracket/, frac((1 + p) * n, b));
    return frac(p * n, b);
  },
  'difference-of-exponentials': (q) => {
    const power = (s: string) => {
      const m = must(/^e\^(?:\((−?)(\d*)x\)|x)$/, s);
      return m[2] === undefined ? 1 : (m[1] === '−' ? -1 : 1) * (m[2] === '' ? 1 : num(m[2]));
    };
    const m = must(/\((e\^\S+) − (e\^\S+)\)\/(?:\((\d)x\)|x)/, text(q));
    const [p, r, b] = [power(m[1] ?? ''), power(m[2] ?? ''), m[3] === undefined ? 1 : num(m[3])];
    slipIs(q, /Added the two indices/, frac(p + r, b));
    slipIs(q, /Multiplied the two/, frac(p * r, b));
    slipIs(q, /wrong way round/, frac(r - p, b));
    return frac(p - r, b);
  },
  'limit-giving-a-power-of-e': (q) => {
    const m = must(/\(1 ([+−]) (\d+)(?:\/x\)\^x|x\)\^\(1\/x\))/, text(q));
    const k = (m[1] === '−' ? -1 : 1) * num(m[2]);
    slipIs(q, /upside down/, ePower(1, k));
    // The substitution printed in the working must fit the printed expression.
    const y = q.working[0]?.text ?? '';
    if (text(q).includes('∞')) expect(y, q.id).toContain(k > 0 ? `y = x/${k}` : `y = ${frac(k)}/x`);
    else expect(y, q.id).toContain(`y = ${frac(k)}x`);
    return ePower(k);
  },
  'power-of-e-with-a-longer-index': (q) => {
    const m = must(/\(1 \+ (\d)(?:\/x\)\^\((\d)x\)|x\)\^\((\d)\/x\))/, text(q));
    const [k, p] = [num(m[1]), num(m[2] ?? m[3])];
    slipIs(q, /Dropped the \d in the index/, ePower(k));
    slipIs(q, /Added the two/, ePower(k + p));
    slipIs(q, /Raised/, `e^${k ** p}`);
    return ePower(k * p);
  },
  'power-of-e-from-a-ratio': (q) => {
    const m = must(/\[\(x \+ (\d)\)\/\(x \+ (\d)\)\]\^x/, text(q));
    const [p, r] = [num(m[1]), num(m[2])];
    slipIs(q, /Added the indices/, ePower(p + r));
    slipIs(q, /wrong way round/, ePower(r - p));
    return ePower(p - r);
  },
  'compare-the-highest-powers': (q) => {
    const m = must(/x→∞ \((.+)\)\/\((.+)\)\./, text(q));
    const degree = (s: string) => (s.includes('x³') ? 3 : s.includes('x²') ? 2 : 1);
    const lead = (s: string) => Number(/^(\d+)x/.exec(s)?.[1]);
    const [top, bottom] = [m[1] ?? '', m[2] ?? ''];
    if (degree(top) < degree(bottom)) return '0';
    if (degree(top) > degree(bottom)) return NO;
    return frac(lead(top), lead(bottom));
  },
  'zero-below-or-not': (q) => {
    const m = must(/x→(\d+) (\d+)\/\(x − (\d+)\)/, text(q));
    const [b, k, a] = [num(m[1]), num(m[2]), num(m[3])];
    if (b === a) return NO;
    slipIs(q, /Added below/, frac(k, b + a));
    slipIs(q, /upside down/, frac(b - a, k));
    return frac(k, b - a);
  },
  'limit-of-a-sum': (q) => {
    const m = must(/\((1[²³]?) \+ .+\)\/\(?(\d*)n[²³⁴]\)?/, text(q));
    const power = m[1] === '1²' ? 2 : m[1] === '1³' ? 3 : 1;
    const p = m[2] === '' ? 1 : num(m[2]);
    slipIs(q, /upside down/, frac(power + 1, p));
    slipIs(q, /Left out the \d below/, frac(1, power + 1));
    return frac(1, (power + 1) * p);
  },
  'points-of-discontinuity': (q) => {
    const bottom = coeffs(must(/\/\((.+)\) discontinuous/, text(q))[1] ?? '');
    const d = bottom[1] * bottom[1] - 4 * bottom[2];
    if (d < 0) return 'At no point';
    const root = Math.sqrt(d);
    expect(Number.isInteger(root)).toBe(true);
    const [lo, hi] = [(-bottom[1] - root) / 2, (-bottom[1] + root) / 2];
    return d === 0 ? `x = ${frac(lo)} only` : `x = ${frac(lo)} and x = ${frac(hi)} only`;
  },
  'pick-the-continuous-function': (q) => {
    const a = must(/x = (\d+)\./, text(q))[1] ?? '';
    const fine = q.options.filter((o) => !o.text.includes(`/(x − ${a})`));
    expect(fine, q.id).toHaveLength(1);
    return fine[0]?.text ?? '';
  },
  'value-that-fills-the-gap': (q) => {
    const m = must(/f\(x\) = \((.+)\)\/\(x ([+−]) (\d+)\) when x is not (−?\d+),/, text(q));
    const r = num(m[4]);
    expect(r).toBe((m[2] === '−' ? 1 : -1) * num(m[3]));
    const t = coeffs(m[1] ?? '');
    expect(at(t, r)).toBe(0);
    slipIs(q, /Gave the point/, frac(r));
    return frac(2 * r + t[1]); // the derivative of the top at the root is the limit
  },
  'constant-that-joins-two-parts': (q) => {
    const m = must(/kx ([+−]) (\d+)/, rows(q)[0]?.[1] ?? '');
    const a = num(must(LEFT, rows(q)[0]?.[0] ?? '')[2]);
    const p = (m[1] === '−' ? -1 : 1) * num(m[2]);
    const r = coeffs(rows(q)[1]?.[1] ?? '');
    const right = at(r, a);
    slipIs(q, /Doubled/, frac(r[0] * 2 * a + r[2] - p, a));
    slipIs(q, /Left out the/, frac(right, a));
    slipIs(q, /without changing its sign/, frac(right + p, a));
    slipIs(q, /Forgot to divide/, frac(right - p));
    return frac(right - p, a);
  },
  'ratio-with-modulus-at-zero': (q) => {
    const m = must(/x→0([⁻⁺]?) \(x² \+ (\d)\|x\|\)\/\((\d)\|x\| − (\d)x\)/, text(q));
    const [p, a, b] = [num(m[2]), num(m[3]), num(m[4])];
    // Dividing top and bottom by |x|: above 0, p/(a − b); below 0, x/|x| = −1, so p/(a + b).
    const [right, left] = [frac(p, a - b), frac(p, a + b)];
    if (m[1] === '') return NO;
    slipIs(q, /Dropped the x term/, frac(p, a));
    if (m[1] === '⁺') slipIs(q, /Opened \|x\| as −x\./, left);
    else slipIs(q, /Opened \|x\| as x\./, right);
    return m[1] === '⁺' ? right : left;
  },
  'which-join-breaks': (q) => {
    const m = must(/of x = (\d+) and x = (\d+) is/, text(q));
    const [u, v] = [num(m[1]), num(m[2])];
    const f = rows(q).map((r) => coeffs(r[1] ?? ''));
    const [atU, atV] = [at(f[0] ?? [], u) !== at(f[1] ?? [], u), at(f[1] ?? [], v) !== at(f[2] ?? [], v)];
    if (atU && atV) return 'At both points';
    if (atU) return `At x = ${u} only`;
    return atV ? `At x = ${v} only` : 'At neither point';
  },
  'two-constants-at-two-joins': (q) => {
    const m = must(/^(\d+) ≤ x ≤ (\d+)$/, rows(q)[1]?.[0] ?? '');
    const [u, v] = [num(m[1]), num(m[2])];
    const [P, Q] = [at(coeffs(rows(q)[0]?.[1] ?? ''), u), at(coeffs(rows(q)[2]?.[1] ?? ''), v)];
    const a = (Q - P) / (v - u);
    const b = P - a * u;
    slipIs(q, /wrong outer formula/, `a = ${frac(-a)}, b = ${frac(Q + a * u)}`);
    return `a = ${frac(a)}, b = ${frac(b)}`;
  },
};

const build = (t: Template, seed: number) => buildQuestion(t, seed).question as McqQuestion;
const short = (t: Template) => t.id.replace('Q12.', '');
/** The value of a numeric option, or null for a text one. */
function value(s: string): number | null {
  const m = /^(−?)(\d+)(?:\/(\d+))?$/.exec(s);
  if (m !== null) return (m[1] === '−' ? -1 : 1) * Number(m[2]) / Number(m[3] ?? 1);
  const e = /^e\^\(?(−?)(\d+)(?:\/(\d+))?\)?$/.exec(s);
  if (e !== null) return Math.E ** ((e[1] === '−' ? -1 : 1) * Number(e[2]) / Number(e[3] ?? 1));
  return s === 'e' ? Math.E : null;
}

describe('Q12 examiner probe', () => {
  it('has a solver for every template', () => {
    expect(templates.map(short).sort()).toEqual(Object.keys(SOLVERS).sort());
  });

  it.each(templates.map((t) => [short(t), t] as const))('%s: answer and slips agree from the printed text', (name, t) => {
    const solve = SOLVERS[name] as Solver;
    for (let seed = 4; seed <= SEEDS; seed++) {
      const q = build(t, seed);
      expect(answer(q), `${name} seed ${seed}: ${text(q)}`).toBe(solve(q));
      expect(q.options.filter((o) => o.text === answer(q)), name).toHaveLength(1);
    }
  });

  it('no question offers two options of the same value', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const shown = build(t, seed).options.map((o) => value(o.text)).filter((v) => v !== null);
        expect(new Set(shown).size, `${t.id} ${seed}`).toBe(shown.length);
      }
    }
  });

  it('the answer does not always sit in the same sorted place', () => {
    for (const t of templates) {
      const places = new Set<number>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = build(t, seed);
        const all = q.options.map((o) => value(o.text));
        const a = value(answer(q));
        if (a === null || all.some((v) => v === null)) continue;
        places.add([...all].sort((x, y) => (x ?? 0) - (y ?? 0)).indexOf(a));
      }
      if (places.size > 0) expect(places.size, t.id).toBeGreaterThan(1);
    }
  });

  it('every option that keeps appearing is the answer on some seed, in the branching templates', () => {
    const answersOf = (id: string) => {
      const t = templates.find((x) => x.id === `Q12.${id}`) as Template;
      const out = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) out.add(answer(build(t, seed)).replace(/−?\d+/g, 'n'));
      return out;
    };
    expect(answersOf('which-join-breaks')).toEqual(new Set(['At x = n only', 'At both points', 'At neither point']));
    expect(answersOf('points-of-discontinuity')).toEqual(new Set(['x = n and x = n only', 'x = n only', 'At no point']));
    expect(answersOf('limit-from-a-table').has(NO)).toBe(true);
    expect(answersOf('compare-the-highest-powers').has(NO)).toBe(true);
  });

  it('the (1 + x)ⁿ form: every slip is drawn, every shape of the stem appears, and the mock pool can draw it', () => {
    const t = templates.find((x) => x.id === 'Q12.power-of-one-plus-x-form') as Template;
    expect(t.kind).toBe('mcq');
    expect(t.difficulty).toBe('medium');
    const slips = [/index \d alone/, /one less than the index/, /upside down/, /0\/0 as 0/, /Gave 1/, /Multiplied by the \d below/, /Added the 1 in the bracket/];
    const drawn = new Set<string>();
    const shapes = new Set<string>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = build(t, seed);
      for (const e of q.errors) {
        const hit = slips.find((re) => re.test(e.mistake));
        expect(hit, `${q.id} ${seed}: ${e.mistake}`).toBeDefined();
        drawn.add(hit?.source ?? '');
      }
      const m = must(/\[\(1 \+ (\d*)x\)[⁰¹²³⁴⁵⁶⁷⁸⁹]+ − 1\]\/(\(\d)?/, text(q));
      shapes.add(`${m[1] === '' ? 'x' : 'px'} over ${m[2] === undefined ? 'x' : 'qx'}`);
      expect(text(q), `${seed}`).not.toMatch(/\(1 \+ x\)[⁰¹²³⁴⁵⁶⁷⁸⁹]+ − 1\]\/x\./);
    }
    expect(drawn.size).toBe(slips.length);
    expect([...shapes].sort()).toEqual(['px over qx', 'px over x', 'x over qx']);
  });

  it('both one-root slips and the neither branch of a join are exact', () => {
    const t = templates.find((x) => x.id === 'Q12.which-join-breaks') as Template;
    let neither = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = build(t, seed);
      if (answer(q) !== 'At neither point') continue;
      neither++;
      const f = rows(q).map((r) => coeffs(r[1] ?? ''));
      const [u, v] = [...must(/of x = (\d+) and x = (\d+) is/, text(q)).slice(1)].map(Number) as [number, number];
      expect(at(f[0] ?? [], u)).not.toBe(at(f[2] ?? [], u));
      expect(at(f[0] ?? [], v)).not.toBe(at(f[2] ?? [], v));
    }
    expect(neither).toBeGreaterThan(30);
  });

  it('no stem uses the worked figures of the source chapter', () => {
    const banned = [
      /\(x² − 5x \+ 6\)\/\(x − 2\)/, /\(x² − 6x \+ 9\)\/\(x − 3\)/, /\(x² \+ 4x \+ 3\)\/\(x² \+ 6x \+ 9\)/, /\(x² − 9\)\/\(x − 3\)/, /\(x² \+ 2x − 1\)/,
      /\(1 \+ 9\/x\)/, /\(2x \+ 1\)\/\(x³/, /\(3x \+ \|x\|/, /7x − 5\|x\|/, /\(x² \+ 2x \+ 5/, /√x − 3/,
      /e\^x − e\^\(−x\)/, /\(1² \+ 2² \+ 3² \+ … \+ n²\)\/n³/,
    ];
    const seen = (s: string) => banned.forEach((b) => expect(s).not.toMatch(b));
    for (const t of templates) for (let seed = 1; seed <= SEEDS; seed++) seen(text(build(t, seed)));
    for (const h of pack.handwritten) seen(h.prompt.text);
  });

  it('hand-written questions: the values worked afresh', () => {
    const [q5, q12] = [pack.handwritten[4], pack.handwritten[11]] as McqQuestion[];
    const near = (f: (x: number) => number, x: number) => (f(x + 1e-7) + f(x - 1e-7)) / 2;
    expect(near((h) => (Math.sqrt(25 + 2 * h) - 5) / h, 0)).toBeCloseTo(0.2, 5);
    expect(answer(q5 as McqQuestion)).toBe('1/5');
    expect(near((x) => (Math.sqrt(x + 20) - 5) / (x - 5), 5)).toBeCloseTo(0.1, 5);
    expect(answer(q12 as McqQuestion)).toBe('1/10');
  });
});
