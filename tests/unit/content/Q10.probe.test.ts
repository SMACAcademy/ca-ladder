/**
 * Examiner probe for Q10. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. Each test also records which branch every seed took (AP or GP asked, AM or GM, square or
 * cube, pure or mixed recurring decimal, scenario wording, sign of the ratio, optional slips) and
 * fails if a branch the template can take never appears. The last tests pin the examiner's
 * corrections: no calculus-flavoured slip, no "keyed" calculator slip, a varied answer place in the
 * least-sum template, and the limits slip of the multiples template only when it is exact.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q10';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

/** Every signed number (fractions as one number) in a text. */
function nums(s: string): number[] {
  return [...s.matchAll(/([−-]?)(\d[\d,]*(?:\.\d+)?)(?:\/(\d+))?/g)].map((m) => {
    const v = Number((m[2] ?? '').replace(/,/g, '')) / (m[3] === undefined ? 1 : Number(m[3]));
    return m[1] === '' ? v : -v;
  });
}
const first = (s: string) => nums(s)[0] ?? NaN;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const ans = (q: McqQuestion) => first(answerText(q));
const cells = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows[0] ?? []).map(first);
/** The terms printed before '…' (comma or plus separated). */
function shownTerms(s: string): number[] {
  const m = /((?:[−-]?\d[\d,]*(?:\.\d+)?(?:, | \+ ))+)…/.exec(s);
  if (!m) return [];
  return (m[1] ?? '')
    .split(/, | \+ /)
    .filter((x) => x !== '')
    .map(first);
}
const ordinalN = (s: string, re = /(\d+)(?:st|nd|rd|th) term/) => Number(re.exec(s)?.[1]);
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sumTo = (n: number, p: number) => {
  let s = 0;
  for (let k = 1; k <= n; k++) s += k ** p;
  return s;
};
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Runs every seed, collecting branch labels; fails on any label in `need` that never appeared. */
function probe(id: string, check: (q: McqQuestion, where: string) => string[], need: string[]): void {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build(id, seed);
    for (const b of check(q, `${id} seed ${seed}`)) seen.add(b);
  }
  for (const b of need) expect(seen.has(b), `${id}: branch "${b}" never appeared`).toBe(true);
}

// ---------------------------------------------------------------- c1 and c2: arithmetic progressions

describe('Q10 probe: arithmetic progressions', () => {
  it('ap-nth-term: a + (n − 1)d from the printed terms', () => {
    probe(
      'Q10.ap-nth-term',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const d = (t[1] ?? 0) - (t[0] ?? 0);
        expect((t[3] ?? 0) - (t[2] ?? 0), w).toBe(d);
        const n = ordinalN(q.prompt.text);
        expect(ans(q), w).toBe((t[0] ?? 0) + (n - 1) * d);
        return [d < 0 ? 'falling' : 'rising', (t[0] ?? 0) < 0 ? 'a<0' : 'a>=0', /notebook/.test(q.prompt.text) ? 'person' : 'plain'];
      },
      ['falling', 'rising', 'a<0', 'a>=0', 'person', 'plain'],
    );
  });

  it('ap-which-term: (x − a) ÷ d + 1', () => {
    probe(
      'Q10.ap-which-term',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const x = first(/(?:is|equal to|reaching) (\d[\d,]*)/.exec(q.prompt.text)?.[1] ?? '');
        const d = (t[1] ?? 0) - (t[0] ?? 0);
        const n = ((x - (t[0] ?? 0)) / d) + 1;
        expect(Number.isInteger(n), w).toBe(true);
        expect(ordinalN(answerText(q)), w).toBe(n);
        return [q.errors.some((e) => /without taking off/.test(e.mistake)) ? 'divide slip' : 'no divide slip'];
      },
      ['divide slip', 'no divide slip'],
    );
  });

  it('ap-or-gp: exactly one option is of the kind asked', () => {
    const isAp = (xs: number[]) => xs.every((x, i) => i === 0 || x - (xs[i - 1] ?? 0) === (xs[1] ?? 0) - (xs[0] ?? 0));
    const isGp = (xs: number[]) => xs.every((x, i) => i === 0 || x * (xs[0] ?? 0) === (xs[i - 1] ?? 0) * (xs[1] ?? 0));
    probe(
      'Q10.ap-or-gp',
      (q, w) => {
        const wantAp = /arithmetic/.test(q.prompt.text);
        const fits = q.options.filter((o) => (wantAp ? isAp(nums(o.text)) : isGp(nums(o.text))));
        expect(fits.map((o) => o.id), w).toEqual([q.answer]);
        return [wantAp ? 'AP' : 'GP'];
      },
      ['AP', 'GP'],
    );
  });

  it('ap-sum: n terms added one by one', () => {
    probe(
      'Q10.ap-sum',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const n = Number(/first (\d+) terms/.exec(q.prompt.text)?.[1]);
        const d = (t[1] ?? 0) - (t[0] ?? 0);
        let s = 0;
        for (let k = 0; k < n; k++) s += (t[0] ?? 0) + k * d;
        expect(ans(q), w).toBe(s);
        return [q.errors.some((e) => /a instead of 2a/.test(e.mistake)) ? 'a for 2a' : 'other slips'];
      },
      ['a for 2a', 'other slips'],
    );
  });

  it('ap-from-two-terms: d from the gap, then step to the asked term', () => {
    probe(
      'Q10.ap-from-two-terms',
      (q, w) => {
        const ords = [...q.prompt.text.matchAll(/(\d+)(?:st|nd|rd|th)/g)].map((m) => Number(m[1]));
        const vals = nums(q.prompt.text.replace(/\d+(?:st|nd|rd|th)/g, ''));
        const [p, qq, t] = ords as [number, number, number];
        const [tp, tq] = vals as [number, number];
        const d = (tq - tp) / (qq - p);
        expect(Number.isInteger(d), w).toBe(true);
        expect(ans(q), w).toBe(tp + (t - p) * d);
        return [d < 0 ? 'falling' : 'rising'];
      },
      ['falling', 'rising'],
    );
  });

  it('ap-sum-multiples: the multiples strictly between the limits, added', () => {
    probe(
      'Q10.ap-sum-multiples',
      (q, w) => {
        const [low, high] = /between (\d+) and (\d+)/.exec(q.prompt.text)!.slice(1).map(Number) as [number, number];
        const k = Number(/(?:by|multiple of) (\d+)/.exec(q.prompt.text)?.[1]);
        let s = 0;
        for (let x = low + 1; x < high; x++) if (x % k === 0) s += x;
        expect(ans(q), w).toBe(s);
        const limits = q.errors.find((e) => /as the first and last terms/.test(e.mistake));
        if (limits) {
          // Correction: offered only when the limits are a whole number of steps apart, as an exact count.
          expect((high - low) % k, w).toBe(0);
          const shown = first(q.options.find((o) => o.id === limits.value)?.text ?? '');
          expect(shown, w).toBe((((high - low) / k + 1) * (low + high)) / 2);
        }
        return [limits ? 'limits slip' : 'no limits slip'];
      },
      ['limits slip', 'no limits slip'],
    );
  });

  it('ap-savings: monthly amounts added month by month', () => {
    probe(
      'Q10.ap-savings',
      (q, w) => {
        const [a, d, n] = cells(q) as [number, number, number];
        let s = 0;
        for (let m = 0; m < n; m++) s += a + m * d;
        expect(ans(q), w).toBe(s);
        return [/saves/.test(q.prompt.text) ? 'saves' : /supplier/.test(q.prompt.text) ? 'supplier' : 'loan'];
      },
      ['saves', 'supplier', 'loan'],
    );
  });

  it('term-from-sum: S(m) − S(m − 1), and no slip that needs calculus', () => {
    probe(
      'Q10.term-from-sum',
      (q, w) => {
        const m = /(\d*)n² ([+−]) (\d*)n/.exec(q.prompt.text)!;
        const p = m[1] === '' ? 1 : Number(m[1]);
        const c = (m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : Number(m[3]));
        const t = ordinalN(q.prompt.text);
        const S = (n: number) => p * n * n + c * n;
        expect(ans(q), w).toBe(S(t) - S(t - 1));
        for (const e of q.errors) expect(e.mistake, w).not.toMatch(/rate of change/);
        expect(q.options.map((o) => first(o.text)), w).not.toContain(2 * p * t + c);
        return [c < 0 ? 'c<0' : 'c>0', p === 1 ? 'p=1' : 'p>1'];
      },
      ['c<0', 'c>0', 'p=1', 'p>1'],
    );
  });
});

// ---------------------------------------------------------------- c3 and c4: geometric progressions

describe('Q10 probe: geometric progressions', () => {
  it('gp-nth-term: a × r^(n − 1)', () => {
    probe(
      'Q10.gp-nth-term',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const r = (t[1] ?? 0) / (t[0] ?? 1);
        expect(ans(q), w).toBe((t[0] ?? 0) * r ** (ordinalN(q.prompt.text) - 1));
        return [`r=${r}`];
      },
      ['r=2', 'r=3', 'r=4'],
    );
  });

  it('gp-sum: n terms multiplied out and added', () => {
    probe(
      'Q10.gp-sum',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const r = (t[1] ?? 0) / (t[0] ?? 1);
        const n = Number(/first (\d+) terms/.exec(q.prompt.text)?.[1]);
        let s = 0;
        for (let k = 0; k < n; k++) s += (t[0] ?? 0) * r ** k;
        expect(ans(q), w).toBe(s);
        return [`r=${r}`];
      },
      ['r=2', 'r=3', 'r=4'],
    );
  });

  it('gp-sum-rounds: rounds added from the table', () => {
    probe(
      'Q10.gp-sum-rounds',
      (q, w) => {
        const [a, r, n] = cells(q) as [number, number, number];
        let s = 0;
        for (let k = 0; k < n; k++) s += a * r ** k;
        expect(ans(q), w).toBe(s);
        return [/notice/.test(q.prompt.text) ? 'notice' : 'farmers'];
      },
      ['notice', 'farmers'],
    );
  });

  it('gp-from-two-terms: the whole ratio that links the two terms', () => {
    probe(
      'Q10.gp-from-two-terms',
      (q, w) => {
        const ords = [...q.prompt.text.matchAll(/(\d+)(?:st|nd|rd|th)/g)].map((m) => Number(m[1]));
        const [p, qq, t] = ords as [number, number, number];
        const [tp, tq] = nums(q.prompt.text.replace(/\d+(?:st|nd|rd|th)/g, '')) as [number, number];
        const r = Math.round((tq / tp) ** (1 / (qq - p)));
        expect(tp * r ** (qq - p), w).toBe(tq);
        expect(ans(q), w).toBe(tq * r ** (t - qq));
        return [`r=${r}`, `gap=${qq - p}`];
      },
      ['r=2', 'r=3', 'gap=2', 'gap=3'],
    );
  });

  it('gp-three-numbers: middle is the cube root, the largest from the remaining sum and product', () => {
    probe(
      'Q10.gp-three-numbers',
      (q, w) => {
        const [product, sum] = nums(q.prompt.text) as [number, number];
        const a = Math.round(Math.cbrt(product));
        expect(a ** 3, w).toBe(product);
        const s = sum - a;
        const big = (s + Math.sqrt(s * s - 4 * a * a)) / 2;
        expect(ans(q), w).toBe(big);
        return [/^Three/.test(q.prompt.text) ? 'v1' : 'v2'];
      },
      ['v1', 'v2'],
    );
  });

  it('gp-sum-to-last-term: count the terms up to the last one written, then add', () => {
    probe(
      'Q10.gp-sum-to-last-term',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const last = first(/\+ … \+ (\d[\d,]*)/.exec(q.prompt.text)?.[1] ?? '');
        const r = (t[1] ?? 0) / (t[0] ?? 1);
        let s = 0;
        for (let x = t[0] ?? 0; x <= last; x *= r) s += x;
        expect(ans(q), w).toBe(s);
        return [`r=${r}`];
      },
      ['r=2', 'r=3'],
    );
  });

  it('gp-sum-fraction-ratio: n falling terms added', () => {
    probe(
      'Q10.gp-sum-fraction-ratio',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const r = (t[1] ?? 0) / (t[0] ?? 1);
        const n = Number(/first (\d+) terms/.exec(q.prompt.text)?.[1]);
        let s = 0;
        for (let k = 0; k < n; k++) s += (t[0] ?? 0) * r ** k;
        expect(close(ans(q), s), w).toBe(true);
        return [`r=${Math.round(r * 60)}/60`];
      },
      ['r=20/60', 'r=40/60', 'r=45/60', 'r=24/60', 'r=36/60'],
    );
  });

  it('gp-growth-total: the printed factor, rounded to the nearest whole number', () => {
    probe(
      'Q10.gp-growth-total',
      (q, w) => {
        const [base, g, n] = cells(q) as [number, number, number];
        const m = /Take \((\d+\.\d+)\)\^(\d+) = (\d+\.\d{4})/.exec(q.prompt.text)!;
        expect(Number(m[1]), w).toBe(1 + g / 100);
        expect(Number(m[2]), w).toBe(n);
        const factor = Number(m[3]);
        expect(Math.abs(factor - (1 + g / 100) ** n), w).toBeLessThanOrEqual(0.00005 + 1e-12);
        expect(ans(q), w).toBe(Math.round((base * (factor - 1)) / (g / 100)));
        expect(q.conventions.join(' '), w).toMatch(/nearest whole number/);
        return [/dairy/.test(q.prompt.text) ? 'dairy' : 'printing', `g=${g}`];
      },
      ['dairy', 'printing', 'g=5', 'g=8', 'g=10', 'g=12', 'g=15', 'g=20'],
    );
  });
});

// ---------------------------------------------------------------- c5 and c7: means and AM ≥ GM

describe('Q10 probe: means and AM ≥ GM', () => {
  it('am-or-gm-of-two: the middle term; the halving slip is a written slip, not a keyed one', () => {
    probe(
      'Q10.am-or-gm-of-two',
      (q, w) => {
        const [x, y] = nums(q.prompt.text) as [number, number];
        const gm = /geometric/.test(q.prompt.text);
        expect(ans(q), w).toBe(gm ? Math.sqrt(x * y) : (x + y) / 2);
        for (const e of q.errors) expect(e.mistake, w).not.toMatch(/^Keyed/);
        const halfSlip = q.errors.some((e) => /halved only the second/.test(e.mistake));
        return [gm ? 'GM' : 'AM', /, [GA] and/.test(q.prompt.text) ? 'letter' : 'named', halfSlip ? 'half slip' : 'no half slip'];
      },
      ['GM', 'AM', 'letter', 'named', 'half slip', 'no half slip'],
    );
  });

  it('insert-arithmetic-means: the j-th term after the start', () => {
    probe(
      'Q10.insert-arithmetic-means',
      (q, w) => {
        const [k, a, b] = nums(q.prompt.text) as [number, number, number];
        const j = Number(/(\d+)(?:st|nd|rd|th) (?:of these means|number inserted)/.exec(q.prompt.text)?.[1]);
        expect(ans(q), w).toBe(a + (j * (b - a)) / (k + 1));
        return [/inserts/.test(q.prompt.text) ? 'person' : 'plain'];
      },
      ['person', 'plain'],
    );
  });

  it('insert-geometric-means: the j-th term after the start', () => {
    probe(
      'Q10.insert-geometric-means',
      (q, w) => {
        const [k, a, b] = nums(q.prompt.text) as [number, number, number];
        const j = Number(/(\d+)(?:st|nd|rd|th) (?:of these means|number inserted)/.exec(q.prompt.text)?.[1]);
        const r = Math.round((b / a) ** (1 / (k + 1)));
        expect(a * r ** (k + 1), w).toBe(b);
        expect(ans(q), w).toBe(a * r ** j);
        return [`r=${r}`, /inserts/.test(q.prompt.text) ? 'person' : 'plain'];
      },
      ['r=2', 'r=3', 'person', 'plain'],
    );
  });

  it('numbers-from-am-gm: sum 2 × AM, product GM²', () => {
    probe(
      'Q10.numbers-from-am-gm',
      (q, w) => {
        const [am, gm] = nums(q.prompt.text) as [number, number];
        const [u, v] = nums(answerText(q)) as [number, number];
        expect(u + v, w).toBe(2 * am);
        expect(u * v, w).toBe(gm * gm);
        return [/^The/.test(q.prompt.text) ? 'v1' : 'v2'];
      },
      ['v1', 'v2'],
    );
  });

  it('am-gm-least-sum: 2√k, with the answer place no longer fixed', () => {
    const place = [0, 0, 0, 0];
    probe(
      'Q10.am-gm-least-sum',
      (q, w) => {
        const k = nums(q.prompt.text).find((v) => v > 1) as number;
        let best = Infinity;
        for (let x = 1; x <= k; x++) best = Math.min(best, x + k / x);
        expect(ans(q), w).toBe(best);
        expect(best, w).toBe(2 * Math.sqrt(k));
        const values = q.options.map((o) => first(o.text));
        place[values.filter((v) => v < best).length]! += 1;
        return [/^For/.test(q.prompt.text) ? 'v1' : 'v2', /^x \+/.test(/(x \+ \d+\/x|\d+\/x \+ x)/.exec(q.prompt.text)?.[1] ?? '') ? 'x first' : 'k first'];
      },
      ['v1', 'v2', 'x first', 'k first'],
    );
    // Correction: the 'x + 1/x ≥ 2' slip sits below the answer, so it is not always second smallest.
    expect(place[1], place.join('/')).toBeGreaterThan(50);
    expect(place[2], place.join('/')).toBeGreaterThan(50);
  });

  it('am-gm-least-value: 2√(ab) for ax + b/x', () => {
    probe(
      'Q10.am-gm-least-value',
      (q, w) => {
        const m = /(\d+)x \+ (\d+)\/x/.exec(q.prompt.text)!;
        const a = Number(m[1]);
        const b = Number(m[2]);
        expect(ans(q), w).toBe(2 * Math.sqrt(a * b));
        return [q.errors.some((e) => /value of x/.test(e.mistake)) ? 'x slip' : 'no x slip'];
      },
      ['x slip', 'no x slip'],
    );
  });

  it('am-gm-fence: the greatest x(F − 2x) over whole x', () => {
    probe(
      'Q10.am-gm-fence',
      (q, w) => {
        const f = first(q.prompt.text.replace(/^[^\d]*/, ''));
        let best = 0;
        for (let x = 1; x < f / 2; x++) best = Math.max(best, x * (f - 2 * x));
        expect(ans(q), w).toBe(best);
        const side = /river/.test(q.prompt.text) ? 'river' : /wall/.test(q.prompt.text) ? 'wall' : 'canal';
        return [side, /patch/.test(q.prompt.text) ? 'patch' : 'person'];
      },
      ['river', 'wall', 'canal', 'patch', 'person'],
    );
  });
});

// ---------------------------------------------------------------- c6: infinite GPs

describe('Q10 probe: sums to infinity', () => {
  it('infinite-gp-sum: a ÷ (1 − r) from the printed terms', () => {
    probe(
      'Q10.infinite-gp-sum',
      (q, w) => {
        const t = shownTerms(q.prompt.text);
        const r = (t[1] ?? 0) / (t[0] ?? 1);
        expect(close((t[2] ?? 0) / (t[1] ?? 1), r), w).toBe(true);
        expect(close(ans(q), (t[0] ?? 0) / (1 - r)), w).toBe(true);
        return [/keeps adding/.test(q.prompt.text) ? 'person' : 'plain'];
      },
      ['person', 'plain'],
    );
  });

  it('infinite-sum-exists: only the answer has |r| < 1', () => {
    probe(
      'Q10.infinite-sum-exists',
      (q, w) => {
        const fits = q.options.filter((o) => {
          const [x, y] = nums(o.text) as [number, number];
          return Math.abs(y / x) < 1;
        });
        expect(fits.map((o) => o.id), w).toEqual([q.answer]);
        const [x, y] = nums(answerText(q)) as [number, number];
        return [y / x < 0 ? 'negative r' : 'positive r'];
      },
      ['negative r', 'positive r'],
    );
  });

  it('recurring-decimal: the fraction equals the decimal, in lowest terms, with no idle "= x" step', () => {
    probe(
      'Q10.recurring-decimal',
      (q, w) => {
        const [, before, block] = q.prompt.tables?.[0]?.rows[0] ?? [];
        const pure = before === '—';
        const value = pure ? Number(block) / 99 : Number(before) / 10 + Number(block) / 90;
        const [p, d] = answerText(q).split('/').map(Number) as [number, number];
        expect(close(p / (d ?? 1), value, 1e-12), w).toBe(true);
        expect(gcd(p, d ?? 1), w).toBe(1);
        // A repeating 9 (0.4999… = 0.5) is excluded: no mixed decimal repeats 9 and no block is 99.
        expect(pure ? block : Number(block), w).not.toBe(pure ? '99' : 9);
        for (const s of q.working) {
          const parts = s.text.split(' = ');
          for (let i = 1; i < parts.length; i++) expect(parts[i], `${w}: ${s.text}`).not.toBe(parts[i - 1]);
        }
        const raw = pure ? Number(block) : 9 * Number(before) + Number(block);
        return [pure ? 'pure' : 'mixed', gcd(raw, pure ? 99 : 90) > 1 ? 'reduces' : 'already lowest'];
      },
      ['pure', 'mixed', 'reduces', 'already lowest'],
    );
  });

  it('infinite-gp-ratio: r with a ÷ (1 − r) equal to the sum', () => {
    probe(
      'Q10.infinite-gp-ratio',
      (q, w) => {
        const a = first(/first term (?:is )?(\d[\d,]*)/.exec(q.prompt.text)?.[1] ?? '');
        const sum = first(/infinity (?:of a geometric progression )?(?:is )?(\d[\d,]*)/.exec(q.prompt.text)?.[1] ?? '');
        const r = ans(q);
        expect(Math.abs(r), w).toBeLessThan(1);
        expect(close(a / (1 - r), sum), w).toBe(true);
        return [r < 0 ? 'negative r' : 'positive r'];
      },
      ['negative r', 'positive r'],
    );
  });

  it('bouncing-ball: first drop plus every rebound twice', () => {
    probe(
      'Q10.bouncing-ball',
      (q, w) => {
        const [h, r] = nums(q.prompt.text.replace(/^[^\d]*/, '')) as [number, number];
        expect(close(ans(q), h + (2 * h * r) / (1 - r)), w).toBe(true);
        return [/balcony/.test(q.prompt.text) ? 'balcony' : 'plain'];
      },
      ['balcony', 'plain'],
    );
  });
});

// ---------------------------------------------------------------- c8: special series

describe('Q10 probe: special series', () => {
  it('sum-of-squares-or-cubes: added term by term', () => {
    probe(
      'Q10.sum-of-squares-or-cubes',
      (q, w) => {
        const m = /1([²³]) \+ .* \+ (\d+)[²³]/.exec(q.prompt.text)!;
        const p = m[1] === '²' ? 2 : 3;
        expect(ans(q), w).toBe(sumTo(Number(m[2]), p));
        return [`p=${p}`];
      },
      ['p=2', 'p=3'],
    );
  });

  it('sum-of-first-n: natural, odd and even numbers added', () => {
    probe(
      'Q10.sum-of-first-n',
      (q, w) => {
        const m = /(\d+) \+ (\d+) \+ (\d+) \+ … \+ (\d+)/.exec(q.prompt.text)!;
        const [a, b, , l] = m.slice(1).map(Number) as [number, number, number, number];
        let s = 0;
        for (let x = a; x <= l; x += b - a) s += x;
        expect(ans(q), w).toBe(s);
        return [b - a === 1 ? 'natural' : a === 1 ? 'odd' : 'even'];
      },
      ['natural', 'odd', 'even'],
    );
  });

  it('sum-of-k-times-k-plus-c: products added', () => {
    probe(
      'Q10.sum-of-k-times-k-plus-c',
      (q, w) => {
        const m = /1 × (\d+) \+ .* \+ (\d+) × (\d+)/.exec(q.prompt.text)!;
        const c = Number(m[1]) - 1;
        const n = Number(m[2]);
        let s = 0;
        for (let k = 1; k <= n; k++) s += k * (k + c);
        expect(ans(q), w).toBe(s);
        return [`c=${c}`];
      },
      ['c=1', 'c=2', 'c=3'],
    );
  });

  it('sum-of-powers-from-m: added from the first term shown', () => {
    probe(
      'Q10.sum-of-powers-from-m',
      (q, w) => {
        const m = /(\d+)([²³]) \+ (?:\d+[²³] \+ )*… \+ (\d+)[²³]/.exec(q.prompt.text)!;
        const p = m[2] === '²' ? 2 : 3;
        const lo = Number(m[1]);
        const hi = Number(m[3]);
        let s = 0;
        for (let k = lo; k <= hi; k++) s += k ** p;
        expect(ans(q), w).toBe(s);
        return [`p=${p}`];
      },
      ['p=2', 'p=3'],
    );
  });
});

// ---------------------------------------------------------------- every template, and the text

describe('Q10 probe: coverage', () => {
  it('every template was probed, and no learner text names a source', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
    for (const t of templates) {
      const q = build(t.id, 1000);
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/study material|the book|ICAI|page \d/i);
    }
  });
});
