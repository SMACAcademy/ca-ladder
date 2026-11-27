/**
 * Examiner's probe for Q14. It works from what the learner sees, with its own arithmetic: each
 * template's answer is recomputed from numbers parsed out of the printed stem (by closed form where
 * one exists, otherwise a numeric derivative or integral of the printed text), and each wrong option
 * is recomputed from the slip its name states. Seeds run past the report's 1 to 3.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question } from '@/content/types';
import { pack } from '@/content/Q/Q14.pack';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q14';

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 4);
const build = (id: string, seed: number) => buildQuestion(templates.find((t) => t.id === `Q14.${id}`)!, seed).question as McqQuestion;
const each = (id: string, fn: (q: McqQuestion, seed: number) => void) => {
  for (const s of SEEDS) fn(build(id, s), s);
};
const answer = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)!.text;
const slip = (q: McqQuestion, name: RegExp) => {
  const e = q.errors.find((x) => name.test(x.mistake));
  return e ? q.options.find((o) => o.id === e.value)!.text : null;
};
const num = (s: string) => Number(s.replace(/,/g, '').replace('−', '-'));
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

/** An independent reader of printed values: '5216/3', '−7', '₹ 1,200'. */
const value = (t: string) => {
  const c = t.replace(/[₹\s,]/g, '').replace('−', '-');
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(c);
  if (!m) throw new Error(`not a value: ${t}`);
  return Number(m[1]) / Number(m[2] ?? 1);
};

describe('Q14 answers recomputed from the printed stem', () => {
  it('power rule', () =>
    each('power-rule', (q) => {
      const m = /∫ (\d+)x(.) dx/.exec(q.prompt.text)!;
      const n = '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(m[2]!);
      const a = Number(m[1]);
      const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
      const d = g(a, n + 1);
      const c = a / d === 1 ? '' : String(a / d);
      const up = '⁰¹²³⁴⁵⁶⁷⁸⁹'[n + 1];
      expect(answer(q)).toBe(`${c}x${up}${(n + 1) / d === 1 ? '' : `/${(n + 1) / d}`} + c`);
    }));

  it('definite polynomial, with each named slip', () =>
    each('definite-polynomial', (q) => {
      const m = /\((\d+)x² \+ (\d+)x(?: \+ (\d+))?\) dx from x = (\d+) to x = (\d+)/.exec(q.prompt.text)!;
      const [p, u, r, a, b] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0), Number(m[4]), Number(m[5])];
      const G = (x: number) => (p * x ** 3) / 3 + (u * x * x) / 2 + r * x;
      const f = (x: number) => p * x * x + u * x + r;
      expect(close(value(answer(q)), G(b) - G(a))).toBe(true);
      const added = slip(q, /Added the two/);
      if (added) expect(close(value(added), G(b) + G(a))).toBe(true);
      const upper = slip(q, /Left out the lower/);
      if (upper) expect(close(value(upper), G(b))).toBe(true);
      const raw = slip(q, /without integrating/);
      if (raw) expect(close(value(raw), f(b) - f(a))).toBe(true);
    }));

  it('given values: all three kinds', () => {
    const seen = new Set<number>();
    each('property-from-given-values', (q) => {
      const t = q.prompt.text;
      const a = value(answer(q));
      let m = /is (\d+), find ∫ (\d+)f\(t\) dt/.exec(t);
      if (m) {
        seen.add(0);
        expect(a).toBe(-Number(m[1]) * Number(m[2]));
        return;
      }
      m = /is (\d+) and ∫ f\(x\) dx from x = \d+ to x = \d+ is (\d+)/.exec(t);
      if (m) {
        seen.add(1);
        expect(a).toBe(Number(m[1]) - Number(m[2]));
        return;
      }
      m = /f\(x \+ (\d+)\).* is (\d+)\. Find .* to x = (\d+)\./.exec(t);
      seen.add(2);
      expect(a).toBe((Number(m![3]) / Number(m![1])) * Number(m![2]));
      expect(value(slip(q, /Added the number/) ?? String(a + 1))).not.toBe(a);
    });
    expect(seen.size).toBe(3);
  });

  it('odd and even parts, both branches', () => {
    let both = 0;
    let odd = 0;
    each('odd-and-even-parts', (q) => {
      const lim = Number(/to x = (\d+)/.exec(q.prompt.text)![1]);
      const m = /\((\d+)x³ \+ (\d+)x² \+ (\d+)x \+ (\d+)\)/.exec(q.prompt.text);
      if (m) {
        both++;
        const [, p, r] = [m[1], Number(m[2]), Number(m[4])] as [string, number, number];
        expect(value(answer(q))).toBe((2 * p * lim ** 3) / 3 + 2 * r * lim);
      } else {
        odd++;
        expect(value(answer(q))).toBe(0);
      }
    });
    expect(both && odd).toBeGreaterThan(0);
  });

  it('corner: closed form, and the one-triangle slip is exact', () =>
    each('split-at-the-corner', (q) => {
      const m = /\|x(?: − (\d+))?\| dx from x = (−?\d+) to x = (\d+)/.exec(q.prompt.text)!;
      const [c, a, b] = [Number(m[1] ?? 0), num(m[2]!), num(m[3]!)];
      expect(value(answer(q))).toBe(((c - a) ** 2 + (b - c) ** 2) / 2);
      const tri = slip(q, /one triangle/);
      if (tri) expect(value(tri)).toBe((b - a) ** 2 / 2);
      expect(c > a && c < b).toBe(true);
    }));

  it('reflection: half the interval, and every shape is defined on it', () => {
    const shapes = new Set<string>();
    each('reflection-a-minus-x', (q) => {
      const m = /∫ (.+?)\/.* dx from x = 0 to x = (\d+)/.exec(q.prompt.text)!;
      shapes.add(m[1]!);
      expect(value(answer(q))).toBe(Number(m[2]) / 2);
    });
    expect(shapes.size).toBe(3);
    expect([...shapes].some((s) => s === 'x²')).toBe(false);
  });

  it('definite by substitution with its slips', () =>
    each('definite-by-substitution', (q) => {
      const m = /x\(x² \+ (\d+)\)² dx from x = 0 to x = (\d+)/.exec(q.prompt.text)!;
      const [b, a] = [Number(m[1]), Number(m[2])];
      const t = a * a + b;
      expect(close(value(answer(q)), (t ** 3 - b ** 3) / 6)).toBe(true);
      expect(q.errors.every((e) => !/ a /.test(e.mistake))).toBe(true);
      const old = slip(q, /old limits/);
      if (old) expect(close(value(old), a ** 3 / 6)).toBe(true);
    }));

  it('cost from a known point, both branches', () => {
    let prop = 0;
    let mc = 0;
    each('cost-from-a-known-point', (q) => {
      const r = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((x) => num(x[1]!));
      const out = [...q.prompt.text.matchAll(/making (\d+) units/gi)].map((x) => Number(x[1]));
      const [x1, x2] = out as [number, number];
      if (/MC = mx/.test(q.prompt.text)) {
        prop++;
        const [fixed, T] = r as [number, number];
        const half = (T - fixed) / (x1 * x1);
        expect(value(answer(q))).toBe(fixed + half * x2 * x2);
        expect(q.prompt.text).not.toMatch(/constant multiple/);
      } else {
        mc++;
        const m = /MC = (\d+) \+ (\d+)x rupees/.exec(q.prompt.text)!;
        const [u, v] = [Number(m[1]), Number(m[2])];
        const T = r[0]!;
        expect(value(answer(q))).toBe(T + u * (x2 - x1) + (v / 2) * (x2 * x2 - x1 * x1));
      }
    });
    expect(prop && mc).toBeGreaterThan(0);
  });

  it('root marginal cost: C(0) is the fixed cost, and the key slip keeps the constant', () =>
    each('marginal-cost-under-a-root', (q) => {
      const m = /MC = ([\d,]+)\/√\((\d)x \+ (\d+)\).*fixed cost is ₹ ([\d,]+)/.exec(q.prompt.text)!;
      const [M, a, b2, fixed] = [num(m[1]!), Number(m[2]), Number(m[3]), num(m[4]!)];
      const lead = (2 * M) / a;
      const k = fixed - lead * Math.sqrt(b2);
      const n = /C\(x\) = ([\d,]+)√\(.*\) ([+−]) ([\d,]+)/.exec(answer(q))!;
      expect(num(n[1]!)).toBe(lead);
      expect((n[2] === '+' ? 1 : -1) * num(n[3]!)).toBe(k);
      expect(k).toBeGreaterThan(0);
    }));

  it('fractional marginal revenue: a clean price, positive up to 10 units', () =>
    each('demand-from-a-fractional-marginal-revenue', (q) => {
      expect(q.prompt.text).not.toMatch(/− 1x|\b1x/);
      expect(q.working.map((w) => w.text).join(' ')).not.toMatch(/ 1x/);
      const m = /MR = ([\d,]+)\/\(x \+ (\d)\)² − (\d) rupees/.exec(q.prompt.text)!;
      const [M, a, d] = [num(m[1]!), Number(m[2]), Number(m[3])];
      const p = (x: number) => M / a / (x + a) - d;
      expect(answer(q)).toBe(`p = ${(M / a).toLocaleString('en-IN')}/(x + ${a}) − ${d}`);
      expect(p(10)).toBeGreaterThan(0);
      // Numeric check that xp(x) has slope MR.
      const R = (x: number) => x * p(x);
      const mr = (x: number) => M / (x + a) ** 2 - d;
      expect(close((R(5.001) - R(4.999)) / 0.002, mr(5), 1e-5)).toBe(true);
    }));

  it('power on e: the slip is the power rule, index and divisor both', () =>
    each('exponential-and-power-of-a-number', (q) => {
      const o = slip(q, /power rule on the index of e/);
      if (o) expect(o).toMatch(/e\^\((−?\d)x \+ 1\)\/\(\1x \+ 1\) \+ c$/);
    }));

  it('curve from slope: the answer has the printed slope and meets the point', () =>
    each('curve-from-its-slope', (q) => {
      const m = /dy\/dx = (\d+)x(?: ([+−]) (\d+))? at every point and passes through \((\d), (−?\d+)\)/.exec(q.prompt.text)!;
      const [two, b, h, y0] = [Number(m[1]), (m[2] === '−' ? -1 : 1) * Number(m[3] ?? 0), Number(m[4]), num(m[5]!)];
      const a = two / 2;
      const c = y0 - a * h * h - b * h;
      const t = answer(q).replace(/\s/g, '');
      const n = /^y=(\d*)x²([+−]\d*)x([+−]\d+)$/.exec(t)!;
      expect(Number(n[1] || 1)).toBe(a);
      expect(num((n[2]!.length === 1 ? `${n[2]}1` : n[2]!).replace('+', ''))).toBe(b);
      expect(num(n[3]!.replace('+', ''))).toBe(c);
    }));
});

const every = (fn: (q: McqQuestion, id: string) => void) => {
  for (const t of templates) for (const s of SEEDS.slice(0, 200)) fn(buildQuestion(t, s).question as McqQuestion, t.id);
};
const textsOf = (q: McqQuestion) =>
  [q.prompt.text, ...q.options.map((o) => o.text), ...q.hints, ...q.working.map((w) => `${w.title} ${w.text}`), q.explanation, ...q.errors.flatMap((e) => [e.mistake, e.why])].join(' | ');

describe('Q14 house rules, over many seeds', () => {
  it('states the base of log wherever log is printed', () => {
    every((q, id) => {
      if (/\blog\b/.test(textsOf(q))) expect(q.conventions, id).toContain('In calculus, log means the natural logarithm, to base e.');
    });
    for (const q of [...pack.handwritten, ...pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []))] as McqQuestion[]) {
      if (/\blog\b/.test(textsOf(q))) expect(q.conventions, q.id).toContain('In calculus, log means the natural logarithm, to base e.');
    }
  });

  it('has no awkward printing', () => {
    every((q, id) => {
      expect(textsOf(q), id).not.toMatch(/\+ −|− −|\b1x\b|\(\d+x[²³]\) log/);
    });
  });

  it('answer places are spread, no place above half of a template', () => {
    for (const t of templates) {
      const n: Record<string, number> = {};
      for (const s of SEEDS) {
        const a = (buildQuestion(t, s).question as McqQuestion).answer;
        n[a] = (n[a] ?? 0) + 1;
      }
      expect(Math.max(...Object.values(n)), t.id).toBeLessThan(SEEDS.length * 0.5);
    }
  });

  it('prints no stem of the source exercises', () => {
    const banned = [/∫ x³ log x dx/, /∫ 5x² dx/, /∫ log x dx\./, /∫ \(2x \+ 3\)⁷/, /∫ \(4x \+ 5\)⁶/, /∫ x\(x² \+ 4\)⁵/, /x²e\^\(3x\)/, /∫ eˣ\(x³ \+ 3x²\)/, /x²\/\(x² \+ \(2 − x\)²\)/, /eˣ\/\(e²ˣ − 4\)/, /MC = 14,000/, /\d\/\(x − 3\)²/, /constant multiple/];
    every((q, id) => {
      for (const re of banned) expect(q.prompt.text, id).not.toMatch(re);
    });
  });
});

describe('Q14 hand-written questions, worked numerically', () => {
  const D = (F: (x: number) => number, x: number) => (F(x + 1e-5) - F(x - 1e-5)) / 2e-5;
  const log = Math.log;
  const cases: [string, (x: number) => number, (x: number) => number, number][] = [
    ['hw 3', (x) => 5 / (6 * (x * x + 5) ** 3) - 1 / (4 * (x * x + 5) ** 2), (x) => x ** 3 / (x * x + 5) ** 4, 1.3],
    ['hw 5', (x) => (1 / 5) * log((Math.exp(x) - 5) / (Math.exp(x) + 5)), (x) => (2 * Math.exp(x)) / (Math.exp(2 * x) - 25), 2.1],
    ['hw 7', (x) => (1 / 10) * log(x ** 5 / (x ** 5 + 2)), (x) => 1 / (x * (x ** 5 + 2)), 1.4],
    ['hw 8', (x) => x ** (2 * x) / 2, (x) => x ** (2 * x) * (1 + log(x)), 1.7],
    ['hw 12', (x) => x * x / 8 - (x / 8) * Math.sqrt(x * x - 4) + 0.5 * log(x + Math.sqrt(x * x - 4)), (x) => 1 / (x + Math.sqrt(x * x - 4)), 3.2],
  ];
  for (const [name, F, f, x] of cases) it(name, () => expect(D(F, x)).toBeCloseTo(f(x), 5));

  it('card and hand-written ids stay in order', () => {
    expect(pack.handwritten.map((q: Question) => q.id).at(-1)).toBe('hw:Q14:12');
    expect(pack.cards.length).toBe(29);
  });
});
