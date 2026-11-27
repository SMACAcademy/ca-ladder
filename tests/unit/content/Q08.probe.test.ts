/**
 * Examiner's probe for Q08. For every template it re-reads the printed prompt, recounts the answer
 * by listing arrangements with its own code (nothing is imported from the generators but the
 * templates), and recomputes each wrong option from the words of its named mistake. Seeds run past
 * the report, and the probe then checks that every named slip and every branch was really reached,
 * that the answer's rank among the options is not fixed, and that no stem uses a published figure set.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q08';
import { pack } from '@/content/Q/Q08.pack';

const f = (n: number): number => (n <= 1 ? 1 : n * f(n - 1));
const P = (n: number, r: number): number => (r > n ? 0 : f(n) / f(n - r));
const nums = (s: string) => [...s.matchAll(/\d+(?:,\d{2,3})*/g)].map((m) => Number(m[0].replace(/,/g, '')));
const val = (s: string) => Number(s.replace(/n = /, '').replace('−', '-').replace(/,/g, ''));
const word = (s: string) => /\b[A-Z]{4,}\b/.exec(s)?.[0] ?? '';
const digits = (s: string) => (/digits ((?:\d, )+\d)/.exec(s)?.[1] ?? '').split(', ').map(Number);
const VOWEL = /[AEIOU]/;

/** Every order of `items`; alike items give repeated orders, removed by the Set where that matters. */
function* orders<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items;
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const o of orders(rest)) yield [items[i] as T, ...o];
  }
}

const memo = new Map<string, number>();
function once(key: string, compute: () => number): number {
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const v = compute();
  memo.set(key, v);
  return v;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const countWhere = (n: number, ok: (o: number[]) => boolean) => {
  let c = 0;
  for (const o of orders(range(n))) if (ok(o)) c += 1;
  return c;
};
/** Different strings from the letters of `w` that pass `ok`. */
const words = (w: string, ok: (s: string) => boolean = () => true) => {
  const seen = new Set<string>();
  for (const o of orders([...w])) {
    const s = o.join('');
    if (ok(s)) seen.add(s);
  }
  return seen.size;
};
/** Ordered picks of `r` from `items`. */
function* picks<T>(items: T[], r: number): Generator<T[]> {
  if (r === 0) {
    yield [];
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const o of picks(rest, r - 1)) yield [items[i] as T, ...o];
  }
}
const repeats = (w: string) => {
  const m = new Map<string, number>();
  for (const c of w) m.set(c, (m.get(c) ?? 0) + 1);
  return [...m.entries()].filter(([, k]) => k > 1);
};
const div = (w: string) => repeats(w).reduce((d, [, k]) => d * f(k), 1);

type Spec = (q: McqQuestion, text: string) => { answer: number; slips: [RegExp, number][] };

const SPEC: Record<string, Spec> = {
  'Q08.multiply-choices': (_q, t) => {
    const [a = 0, b = 0, c = 0] = nums(t);
    const m = /\d+ (.+?), \d+ (.+?) and \d+ /.exec(t);
    return {
      answer: a * b * c,
      slips: [
        [/^Added the three/, a + b + c],
        [/^Stopped after/, a * b],
        [/skip a list/, (a + 1) * (b + 1) * (c + 1)],
        [new RegExp(`^Left out the ${m?.[1]}`), b * c],
        [new RegExp(`^Left out the ${m?.[2]}`), a * c],
      ],
    };
  },
  'Q08.add-alternatives': (_q, t) => {
    const [a = 0, b = 0, c = 0] = nums(t);
    return {
      answer: a + b + c,
      slips: [
        [/^Multiplied the three/, a * b * c],
        [/^Left out the flights/, a + b],
        [/^Left out the trains/, b + c],
        [/^Left out the buses/, a + c],
        [/^Multiplied the trains by/, a * b + c],
      ],
    };
  },
  'Q08.route-through-or-direct': (_q, t) => {
    const [a = 0, b = 0, c = 0] = nums(t);
    return {
      answer: a * b + c,
      slips: [
        [/^Added all three/, a + b + c],
        [/^Multiplied all three/, a * b * c],
        [/^Left out the direct/, a * b],
        [/^Added the two legs/, a + b],
      ],
    };
  },
  'Q08.factorial-quotient': (_q, t) => {
    const [a = 0, b = 0] = nums(t);
    const k = a - b;
    return {
      answer: f(a) / f(b),
      slips: [
        [/^Kept \d+ factors? instead/, P(a, k - 1)],
        [/as a factor as well/, P(a, k + 1)],
        [/^Started the product/, P(a - 1, k)],
        [/^Added the factors/, range(k).reduce((s, i) => s + a - i, 0)],
      ],
    };
  },
  'Q08.solve-factorial-equation': (_q, t) => {
    const k = /= (\d+) ×/.exec(t)?.[1] ?? '0';
    const K = Number(k);
    const root = (g: (n: number) => number) => range(200).find((n) => g(n) === K) ?? NaN;
    return {
      answer: root((n) => n * (n + 1)),
      slips: [
        [/as n and n − 1/, root((n) => n * (n - 1))],
        [/as n \+ 1 and n \+ 2/, root((n) => (n + 1) * (n + 2))],
        [/left only n \+ 1/, root((n) => n + 1)],
        [/negative root/, -root((n) => n * (n - 1))],
      ],
    };
  },
  'Q08.factorial-fractions': (_q, t) => {
    const [, a = 0] = nums(t);
    const top = f(a + 2);
    const big = top / f(a);
    return {
      answer: big + top / f(a + 1),
      slips: [
        [/^Left out the second/, big],
        [/first fraction as 1/, 1 + a + 2],
        [/top of each fraction/, 2 * big],
        [/^Multiplied the first top/, big * a + a + 2],
      ],
    };
  },
  'Q08.fill-named-posts': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    const r = t.includes('Spokesperson') ? 4 : t.includes('Auditor') ? 3 : 2;
    return {
      answer: P(n, r),
      slips: [
        [/same member/, n ** r],
        [/^Ignored which post/, P(n, r) / f(r)],
        [/^Filled only/, P(n, r - 1)],
        [/^Multiplied the members/, n * r],
        [/one member too few/, P(n - 1, r)],
        [/^Multiplied by the \d posts/, r * P(n, r)],
      ],
    };
  },
  'Q08.find-n-from-npr-ratio': (_q, t) => {
    const K = nums(t)[1] ?? 0;
    const root = (g: (n: number) => number) => range(60).find((n) => n >= 3 && g(n) === K) ?? NaN;
    return {
      answer: root((n) => P(n, 4) / P(n, 2)),
      slips: [
        [/\(n − 1\)\(n − 2\)/, root((n) => (n - 1) * (n - 2))],
        [/\(n − 3\)\(n − 4\)/, root((n) => (n - 3) * (n - 4))],
        [/left as n\(n − 1\)/, root((n) => n * (n - 1))],
        [/\(n − 4\)\(n − 5\)/, root((n) => (n - 4) * (n - 5))],
      ],
    };
  },
  'Q08.npr-recurrence': (_q, t) => {
    const K = nums(t).at(-1) ?? 0;
    const root = (g: (n: number) => number) => range(60).find((n) => n >= 2 && g(n) === K) ?? NaN;
    return {
      answer: root((n) => (n >= 4 ? P(n, 3) - P(n - 1, 3) : -1)),
      slips: [
        [/3 × nP2/, root((n) => 3 * P(n, 2))],
        [/3 × \(n − 2\)P2/, root((n) => 3 * P(n - 2, 2))],
        [/3 × \(n − 3\)P2/, root((n) => 3 * P(n - 3, 2))],
        [/3 × \(n \+ 1\)P2/, root((n) => 3 * P(n + 1, 2))],
      ],
    };
  },
  'Q08.words-of-given-length': (_q, t) => {
    const n = word(t).length;
    const r = t.includes('three-letter') ? 3 : 4;
    return {
      answer: once(`w${word(t)}${r}`, () => {
        let c = 0;
        for (const _ of picks([...word(t)], r)) c += 1;
        return c;
      }),
      slips: [
        [/used again/, n ** r],
        [/^Ignored the order/, P(n, r) / f(r)],
        [/^Filled \d places/, P(n, r - 1)],
        [/^Started with/, P(n - 1, r)],
        [/^Multiplied by the \d places/, r * P(n, r)],
      ],
    };
  },
  'Q08.one-person-fixed': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    return {
      answer: once(`fix${n}`, () => countWhere(n, (o) => o[0] === 0)),
      slips: [
        [/^Ignored the condition/, f(n)],
        [/^Removed two/, f(n - 2)],
        [/^Allowed either end/, 2 * f(n - 1)],
        [/away from the left end/, once(`nofix${n}`, () => countWhere(n, (o) => o[0] !== 0))],
      ],
    };
  },
  'Q08.two-people-at-the-ends': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    return {
      answer: once(`ends${n}`, () => countWhere(n, (o) => o[0]! < 2 && o[n - 1]! < 2)),
      slips: [
        [/can swap ends/, f(n - 2)],
        [/one person too many/, 2 * f(n - 1)],
        [/^Ignored the condition/, f(n)],
        [/^Fixed only one/, f(n - 1)],
        [/one person too few/, 2 * f(n - 3)],
      ],
    };
  },
  'Q08.particular-thing-always-or-never': (_q, t) => {
    const [n = 0, r = 0] = nums(t);
    const items = range(n);
    const count = (ok: (o: number[]) => boolean) => {
      let c = 0;
      for (const o of picks(items, r)) if (ok(o)) c += 1;
      return c;
    };
    const always = once(`al${n}${r}`, () => count((o) => o.includes(0)));
    const never = once(`ne${n}${r}`, () => count((o) => !o.includes(0)));
    return t.includes('must always')
      ? {
          answer: always,
          slips: [
            [/can take any of the/, P(n - 1, r - 1)],
            [/^Ignored the condition/, P(n, r)],
            [/leave the item out/, never],
            [/^Did not take the item out/, r * P(n, r - 1)],
          ],
        }
      : {
          answer: never,
          slips: [
            [/^Ignored the condition/, P(n, r)],
            [/always show the item/, always],
            [/^Filled \d places/, P(n - 1, r - 1)],
            [/^Took two items/, P(n - 2, r)],
          ],
        };
  },
  'Q08.two-always-together': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    const together = once(`tog${n}`, () => countWhere(n, (o) => Math.abs(o.indexOf(0) - o.indexOf(1)) === 1));
    return {
      answer: together,
      slips: [
        [/can swap places/, f(n - 1)],
        [/^Ignored the condition/, f(n)],
        [/two apart/, f(n) - together],
        [/without tying/, 2 * f(n)],
        [/out of the row/, 2 * f(n - 2)],
      ],
    };
  },
  'Q08.two-never-together': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    const apart = once(`apa${n}`, () => countWhere(n, (o) => Math.abs(o.indexOf(0) - o.indexOf(1)) !== 1));
    return {
      answer: apart,
      slips: [
        [/^Stopped at the count/, f(n) - apart],
        [/^Ignored the condition/, f(n)],
        [/can swap when subtracting/, f(n) - f(n - 1)],
        [/n − 3 as the multiplier/, (n - 3) * f(n - 1)],
        [/\(n − 2\)! in the factored/, (n - 2) * f(n - 2)],
      ],
    };
  },
  'Q08.groups-kept-in-blocks': (_q, t) => {
    const [a = 0, b = 0, c = 0] = nums(t);
    const inner = f(a) * f(b) * f(c);
    return {
      answer: 6 * inner,
      slips: [
        [/^Forgot to arrange the blocks/, inner],
        [/^Used 2 orders/, 2 * inner],
        [/numbers of talks/, 6 * a * b * c],
        [/^Added the arrangements/, 6 * (f(a) + f(b) + f(c))],
        [/3\^3/, 27 * inner],
        [/order of the blocks twice/, 36 * inner],
      ],
    };
  },
  'Q08.no-two-next-to-each-other': (_q, t) => {
    const [m = 0, k = 0] = nums(t);
    const answer = once(`gap${m}${k}`, () =>
      countWhere(m + k, (o) => o.every((x, i) => i === 0 || !(x >= m && (o[i - 1] ?? 0) >= m))),
    );
    return {
      answer,
      slips: [
        [/all the .* in one block/, f(m + k) - f(m + 1) * f(k)],
        [/one gap fewer/, f(m) * P(m, k)],
        [/both end gaps/, f(m) * P(m - 1, k)],
        [/share a gap/, f(m) * (m + 1) ** k],
      ],
    };
  },
  'Q08.two-groups-alternate': (_q, t) => {
    const [a = 0, b = 0] = nums(t);
    const answer = once(`alt${a}${b}`, () => {
      // Patterns of groups first, then the orders inside: a full 10! walk is not needed for this check.
      let patterns = 0;
      const go = (x: number, y: number, last: string) => {
        if (x === 0 && y === 0) patterns += 1;
        if (x > 0 && last !== 'x') go(x - 1, y, 'x');
        if (y > 0 && last !== 'y') go(x, y - 1, 'y');
      };
      go(a, b, '');
      return patterns * f(a) * f(b);
    });
    return a === b
      ? {
          answer,
          slips: [
            [/either group can start/, f(a) * f(b)],
            [/only the lawyers apart/, f(a) * f(a + 1)],
            [/^Added the two groups/, f(a) + f(b)],
            [/one accountant too few/, 2 * f(a - 1) * f(b)],
          ],
        }
      : {
          answer,
          slips: [
            [/^Allowed either group/, 2 * f(a) * f(b)],
            [/same size/, f(a) * f(a)],
            [/only the lawyers apart/, f(a) * P(a + 1, b)],
            [/one accountant too few/, f(a - 1) * f(b)],
            [/^Added the two groups/, f(a) + f(b)],
          ],
        };
  },
  'Q08.round-table': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    return {
      answer: once(`rt${n}`, () => countWhere(n, (o) => o[0] === 0)),
      slips: [
        [/count for a row/, f(n)],
        [/as the same/, f(n - 1) / 2],
        [/^Fixed two/, f(n - 2)],
        [/^Multiplied by 2/, 2 * f(n - 1)],
      ],
    };
  },
  'Q08.round-table-two-together': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    const answer = once(`rtt${n}`, () => countWhere(n, (o) => o[0] === 0 && (o[1] === 1 || o[n - 1] === 1)));
    return {
      answer,
      slips: [
        [/can swap/, f(n - 2)],
        [/row count/, 2 * f(n - 1)],
        [/^Ignored the condition/, f(n - 1)],
        [/two apart/, f(n - 1) - answer],
        [/one item too few/, 2 * f(n - 3)],
      ],
    };
  },
  'Q08.necklace-or-same-neighbours': (_q, t) => {
    const n = nums(t)[0] ?? 0;
    const answer = once(`nk${n}`, () => countWhere(n, (o) => o[0] === 0 && (o[1] ?? 0) < (o[n - 1] ?? 0)));
    return {
      answer,
      slips: [
        [/^Did not halve/, f(n - 1)],
        [/count for a row/, f(n) / 2],
        [/^Fixed two/, f(n - 2)],
        [/^Halved twice/, f(n - 1) / 4],
      ],
    };
  },
  'Q08.repetition-allowed': (q, t) => {
    const [r = 0, n = 0] = nums(t);
    const shared: [RegExp, number][] = t.includes('lock')
      ? [
          [/^Stopped a digit/, P(n, r)],
          [/^Swapped/, r ** n],
          [/^Multiplied the digits/, n * r],
          [/^Removed a digit/, (n - 1) ** r],
        ]
      : [
          [/^Let each box/, r ** n],
          [/only one letter/, P(n, r)],
          [/^Multiplied the boxes/, n * r],
          [/^Removed a box/, (n - 1) ** r],
        ];
    return { answer: n ** r, slips: shared };
  },
  'Q08.codes-with-a-repeat': (_q, t) => {
    const n = Number(/1 to (\d+)/.exec(t)?.[1]);
    const r = Number(/(\d)-digit/.exec(t)?.[1]);
    return {
      answer: once(`cod${n}${r}`, () => {
        let c = 0;
        for (let i = 0; i < n ** r; i++) {
          const s = new Set(range(r).map((p) => Math.floor(i / n ** p) % n));
          if (s.size < r) c += 1;
        }
        return c;
      }),
      slips: [
        [/^Counted every/, n ** r],
        [/no repeat/, P(n, r)],
        [/one digit used throughout/, n ** r - n],
        [/groups of digits/, n ** r - P(n, r) / f(r)],
      ],
    };
  },
  'Q08.letters-alike': (_q, t) => {
    const w = word(t);
    const n = w.length;
    const reps = repeats(w);
    const sum = reps.reduce((s, [, k]) => s + k, 0);
    const first = reps[0] ?? ['', 1];
    return {
      answer: once(`la${w}`, () => words(w)),
      slips: [
        [/^Treated all/, f(n)],
        [/^Divided for the repeated/, f(n) / f(first[1])],
        [/sum of the repeat counts/, f(n) / sum],
        [/repeat counts, not their factorials/, f(n) / reps.reduce((s, [, k]) => s * k, 1)],
        [/^Arranged \d+ letters/, f(n - 1) / div(w)],
        [/one factorial for all/, f(n) / f(sum)],
      ],
    };
  },
  'Q08.alike-letters-together-or-apart': (_q, t) => {
    const w = word(t);
    const n = w.length;
    const L = /two ([A-Z])s/.exec(t)?.[1] ?? '';
    const all = f(n) / div(w);
    const tog = once(`at${w}${L}`, () => words(w, (s) => s.includes(L + L)));
    return t.includes('never next')
      ? {
          answer: all - tog,
          slips: [
            [/s together\.$/, tog],
            [/^Ignored the condition/, all],
            [/^Doubled the count/, all - 2 * tog],
            [/^Took the total/, f(n) - tog],
          ],
        }
      : {
          answer: tog,
          slips: [
            [/^Multiplied by 2/, 2 * tog],
            [/^Ignored the condition/, all],
            [/^Forgot the other/, f(n - 1)],
            [/s apart\.$/, all - tog],
          ],
        };
  },
  'Q08.vowels-together': (_q, t) => {
    const w = word(t);
    const n = w.length;
    const v = [...w].filter((c) => VOWEL.test(c)).length;
    const answer = once(`vt${w}`, () =>
      words(w, (s) => {
        const at = [...s].flatMap((c, i) => (VOWEL.test(c) ? [i] : []));
        return (at.at(-1) ?? 0) - (at[0] ?? 0) === v - 1;
      }),
    );
    return {
      answer,
      slips: [
        [/^Forgot to arrange the vowels/, answer / f(v)],
        [/^Ignored the condition/, f(n)],
        [/but not the block/, f(n - v) * f(v)],
        [/not all together/, f(n) - answer],
      ],
    };
  },
  'Q08.vowels-in-odd-or-even-places': (_q, t) => {
    const w = word(t);
    const n = w.length;
    const v = [...w].filter((c) => VOWEL.test(c)).length;
    const odd = t.includes('odd places');
    const p = odd ? Math.ceil(n / 2) : Math.floor(n / 2);
    const answer = once(`vp${w}${odd}`, () =>
      words(w, (s) => [...s].every((c, i) => !VOWEL.test(c) || (i % 2 === 0) === odd)),
    );
    return {
      answer,
      slips: [
        [/among themselves/, f(v) * f(n - v)],
        [/take any place/, P(n, v) * f(n - v)],
        [/^Doubled/, 2 * answer],
        [/^Put the vowels in the/, P(n - p, v) * f(n - v)],
        [/other kind/, P(p, v) * f(n - p)],
      ],
    };
  },
  'Q08.place-in-dictionary-order': (_q, t) => {
    const w = word(t);
    const list = once(`rk${w}`, () => {
      const all = [...orders([...w])].map((o) => o.join('')).sort();
      return all.indexOf(w) + 1;
    });
    const n = w.length;
    let usedToo = 1;
    [...w].forEach((c, i) => {
      usedToo += [...w].filter((x) => x < c).length * f(n - 1 - i);
    });
    return {
      answer: list,
      slips: [
        [/^Stopped at the words/, list - 1],
        [/from the end/, f(n) + 1 - list],
        [/letters already used/, usedToo],
      ],
    };
  },
  'Q08.even-numbers-from-digits': (_q, t) => {
    const d = digits(t);
    const n = d.length;
    const e = d.filter((x) => x % 2 === 0).length;
    return {
      answer: once(`ev${d.join('')}`, () => {
        let c = 0;
        for (const o of picks(d, 3)) if ((o[2] ?? 1) % 2 === 0) c += 1;
        return c;
      }),
      slips: [
        [/word even/, P(n, 3)],
        [/units digit out/, e * P(n, 2)],
        [/odd numbers/, (n - e) * P(n - 1, 2)],
        [/digits to repeat/, e * n * n],
      ],
    };
  },
  'Q08.numbers-with-zero-among-digits': (_q, t) => {
    const d = digits(t);
    const n = d.length;
    const r = t.includes('three-digit') ? 3 : 4;
    const count = (ok: (o: number[]) => boolean) => once(`nz${d.join('')}${r}${ok.toString().length}`, () => {
      let c = 0;
      for (const o of picks(d, r)) if (ok(o)) c += 1;
      return c;
    });
    return {
      answer: count((o) => o[0] !== 0),
      slips: [
        [/begin with 0/, P(n, r)],
        [/^Left 0 out/, count((o) => !o.includes(0))],
        [/^Did not take the first/, (n - 1) * P(n, r - 1)],
        [/last place as well/, count((o) => o[0] !== 0 && o.at(-1) !== 0)],
      ],
    };
  },
  'Q08.numbers-above-a-limit': (_q, t) => {
    const d = digits(t);
    const n = d.length;
    const limit = nums(t)[0] ?? 0;
    const value = (o: number[]) => o.reduce((a, x) => 10 * a + x, 0);
    const above = once(`ab${d.join('')}${limit}`, () => {
      let c = 0;
      for (const o of picks(d, 4)) if (value(o) > limit) c += 1;
      return c;
    });
    const fromT = once(`abt${d.join('')}${limit}`, () => {
      let c = 0;
      for (const o of picks(d, 4)) if ((o[0] ?? 0) === limit / 1000) c += 1;
      return c;
    });
    return {
      answer: above,
      slips: [
        [/^Ignored the limit/, P(n, 4)],
        [/^Left out numbers starting/, above - fromT],
        [/below the limit/, P(n, 4) - above],
        [/^Did not take the first/, (above / P(n - 1, 3)) * P(n, 3)],
      ],
    };
  },
  'Q08.numbers-of-mixed-lengths': (_q, t) => {
    const d = digits(t);
    const limit = nums(t)[0] ?? 0;
    const value = (o: number[]) => o.reduce((a, x) => 10 * a + x, 0);
    const counts = once(`ml${d.join('')}${limit}`, () => {
      let c = 0;
      for (let len = 1; len <= 5; len++) for (const o of picks(d, len)) if (value(o) > limit) c += 1;
      return c;
    });
    const four = counts - 120;
    return {
      answer: counts,
      slips: [
        [/five-digit/, four],
        [/^Left out the four-digit/, 120],
        [/^Ignored the limit/, 240],
        [/^Left out four-digit numbers starting/, 120 + four - 24],
      ],
    };
  },
  'Q08.sum-of-all-the-numbers': (_q, t) => {
    const d = digits(t);
    const s = d.reduce((a, b) => a + b, 0);
    return {
      answer: once(`sum${d.join('')}`, () => {
        let total = 0;
        for (const o of orders(d)) total += o.reduce((a, x) => 10 * a + x, 0);
        return total;
      }),
      slips: [
        [/24 times/, 24 * s * 1111],
        [/once in each place/, s * 1111],
        [/2! for the times/, 2 * s * 1111],
        [/4P2 for the times/, 12 * s * 1111],
      ],
    };
  },
};

const SEEDS = 500;

describe('Q08 probe', () => {
  it('has a recount for every template', () => {
    expect(Object.keys(SPEC).sort()).toEqual(templates.map((t) => t.id).sort());
  });

  for (const t of templates) {
    it(`${t.id}: answer and every slip recomputed; every slip reached; rank not fixed`, () => {
      const spec = SPEC[t.id];
      if (!spec) throw new Error('no spec');
      const hit = new Set<string>();
      const ranks = new Set<number>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const text = q.prompt.text;
        const { answer, slips } = spec(q, text);
        const shown = q.options.find((o) => o.id === q.answer)?.text ?? '';
        expect(val(shown), `${q.id} ${text}`).toBe(answer);
        for (const e of q.errors) {
          const opt = q.options.find((o) => o.id === e.value)?.text ?? '';
          const slip = slips.find(([re]) => re.test(e.mistake));
          expect(slip, `${q.id}: no recount for "${e.mistake}"`).toBeDefined();
          expect(val(opt), `${q.id} ${e.mistake}`).toBe(slip?.[1]);
          hit.add(String(slip?.[0]));
        }
        const values = q.options.map((o) => val(o.text)).sort((a, b) => a - b);
        expect(new Set(values).size).toBe(4);
        ranks.add(values.indexOf(val(shown)));
      }
      expect(ranks.size, 'answer always in the same sorted place').toBeGreaterThan(1);
      // Dead-branch check: every slip pattern with a stable text must have been drawn at least once.
      const all = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        for (const [re] of spec(q, q.prompt.text).slips) all.add(String(re));
      }
      const unreached = [...all].filter((re) => !hit.has(re));
      expect(unreached, 'slips never drawn').toEqual([]);
    }, 120000);
  }

  it('reaches every branch', () => {
    const texts = (id: string) => {
      const t = templates.find((x) => x.id === id);
      if (!t) throw new Error(id);
      return Array.from({ length: SEEDS }, (_, i) => (buildQuestion(t, i + 1).question as McqQuestion).prompt.text);
    };
    const pairs = new Set(texts('Q08.two-groups-alternate').map((s) => nums(s).slice(0, 2).join(',')));
    expect([...pairs].sort()).toEqual(['3,2', '3,3', '4,3', '4,4', '5,4', '5,5']);
    const gaps = new Set(texts('Q08.no-two-next-to-each-other').map((s) => nums(s).slice(0, 2).join(',')));
    expect(gaps.size).toBe(4);
    const alike = new Set(texts('Q08.letters-alike').map(word));
    expect(alike.size).toBe(9);
    const necklace = texts('Q08.necklace-or-same-neighbours');
    expect(necklace.some((s) => s.includes('necklace'))).toBe(true);
    expect(necklace.some((s) => s.includes('neighbours'))).toBe(true);
    const always = texts('Q08.particular-thing-always-or-never');
    expect(always.some((s) => s.includes('always'))).toBe(true);
    expect(always.some((s) => s.includes('never'))).toBe(true);
    const apart = texts('Q08.alike-letters-together-or-apart');
    expect(apart.some((s) => s.includes('never next'))).toBe(true);
    expect(apart.some((s) => !s.includes('never next'))).toBe(true);
    const places = texts('Q08.vowels-in-odd-or-even-places');
    expect(places.some((s) => s.includes('odd places'))).toBe(true);
    expect(places.some((s) => s.includes('even places'))).toBe(true);
    const box = texts('Q08.repetition-allowed');
    expect(box.some((s) => s.includes('lock'))).toBe(true);
    expect(box.some((s) => s.includes('letter boxes'))).toBe(true);
  });

  it('keeps away from published figure sets and from the later topic', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const s = q.prompt.text;
        const [a = 0, b = 0, c = 0] = nums(s);
        expect([q.prompt.text, ...q.conventions, ...q.hints, q.explanation].join(' '), q.id).not.toMatch(/nCr|combination/i);
        if (t.id === 'Q08.round-table') expect([7, 8]).not.toContain(a);
        if (t.id === 'Q08.round-table-two-together') expect([7, 8]).not.toContain(a);
        if (t.id === 'Q08.two-people-at-the-ends') expect(a).not.toBe(7);
        if (t.id === 'Q08.groups-kept-in-blocks') expect([a, b, c].join()).not.toBe('2,2,2');
        if (t.id === 'Q08.necklace-or-same-neighbours') {
          if (s.includes('necklace')) expect(a).not.toBe(8);
          else expect(a).not.toBe(6);
        }
        if (t.id === 'Q08.fill-named-posts') expect(s).not.toMatch(/President|\b10 members.*Auditor(?!.*Spokesperson)|\b12 members.*Auditor(?!.*Spokesperson)/);
      }
    }
  });

  it('pack worked figures recount', () => {
    const q = pack.handwritten as McqQuestion[];
    const hw = (n: number) => q.find((x) => x.id === `hw:Q08:${String(n).padStart(2, '0')}`) as McqQuestion;
    const ans = (n: number) => val(hw(n).options.find((o) => o.id === hw(n).answer)?.text ?? '');
    expect(ans(1)).toBe(7 * 6);
    expect(ans(4)).toBe(words('RRRGGB'));
    expect(ans(5)).toBe(words('RANCHI', (s) => Math.abs(s.indexOf('A') - s.indexOf('I')) !== 1));
    expect(ans(6)).toBe(countWhere(6, (o) => o[0] === 0 && o[1] !== 1 && o[5] !== 1));
    // Ten seats around the table: accountants on one alternate set, with turns counted once.
    expect(ans(7)).toBe(countWhere(5, (o) => o[0] === 0) * f(5));
    let below = 0;
    for (let len = 1; len <= 3; len++) for (const _ of picks([2, 4, 5, 7], len)) below += 1;
    expect(ans(8)).toBe(below);
    let both = 0;
    for (const o of picks(range(9), 4)) if (o.includes(0) && o.includes(1)) both += 1;
    expect(ans(9)).toBe(both);
  });
});
