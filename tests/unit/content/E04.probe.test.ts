/**
 * Examiner probe for E04. Answers and slips are recomputed from the printed question alone (prompt
 * text and tables) with plain arithmetic written here, for seeds 1000 to 1400 of every figure
 * template. Each test records the branches a template took and fails if one never appears. It also
 * holds the rulings: a unit worth exactly the price never gets a stop-early option, every stem of a
 * word template appears, each allocation shape keeps its best bundle unique, and the story's
 * lesson figures no longer repeat a printed schedule.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E04';
import { ALLOCATIONS } from '@/generators/E/E04.shared';
import { STORY } from '@/content/E/E04.pack';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === `E04.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const n = (s: string | undefined) => {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
};
const rupeesIn = (s: string) => [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const nums = (s: string) => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
const opt = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answer = (q: McqQuestion) => opt(q, q.answer);
const rows = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const col = (q: McqQuestion, c: number) => rows(q).map((r) => n(r[c]));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const exact = (text: string, v: number) => Number.isFinite(v) && Math.abs(n(text) - v) < 1e-9;

/** Answer and every wrong option against the named slips (mistake text → value). */
function check(q: McqQuestion, expected: number, slips: Record<string, number>) {
  expect(exact(answer(q), expected), `${q.id} answer ${answer(q)} vs ${expected}`).toBe(true);
  expect(q.options.length).toBe(4);
  expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  for (const e of q.errors ?? []) {
    const v = slips[e.mistake];
    expect(v, `${q.id}: unknown mistake ${e.mistake}`).toBeDefined();
    expect(exact(opt(q, e.value), v as number), `${q.id}: ${e.mistake} shows ${opt(q, e.value)}, slip gives ${v}`).toBe(true);
  }
  expect((q.errors ?? []).filter((e) => e.key === true).length).toBe(1);
}

const surplus = (worth: number[], price: number) => sum(worth.map((w) => Math.max(0, w - price)));

describe('E04 probe: utility figures', () => {
  it('marginal-from-total, units 2 to 4', () => {
    const seen = new Set<number>();
    for (const s of SEEDS) {
      const q = build('marginal-from-total', s);
      const u = n(/unit (\d)/.exec(q.prompt.text)?.[0]);
      seen.add(u);
      const tu = col(q, 1);
      const tn = tu[u - 1] as number;
      const tp = tu[u - 2] as number;
      check(q, tn - tp, {
        [`Gave total utility at ${u} units.`]: tn,
        'Gave the average utility per unit.': tn / u,
        [`Used the step to unit ${u + 1}.`]: (tu[u] as number) - tn,
        [`Used the step to unit ${u - 1}.`]: tp - (u >= 3 ? (tu[u - 3] as number) : 0),
        'Added the two totals.': tn + tp,
      });
    }
    expect([...seen].sort()).toEqual([2, 3, 4]);
  });

  it('total-from-marginal, units 3 to 5: at 5 the next unit adds nothing and is never offered', () => {
    const seen = new Set<number>();
    for (const s of SEEDS) {
      const q = build('total-from-marginal', s);
      const u = n(/of (\d) units/.exec(q.prompt.text)?.[0]);
      seen.add(u);
      const mu = col(q, 1);
      const m = mu[u - 1] as number;
      const ans = sum(mu.slice(0, u));
      check(q, ans, {
        'Multiplied the last marginal utility by the units.': m * u,
        'Gave the marginal utility of the last unit.': m,
        'Left out the last unit.': ans - m,
        'Multiplied the first marginal utility by the units.': (mu[0] as number) * u,
        'Added one unit too many.': ans + (mu[u] as number),
      });
    }
    expect([...seen].sort()).toEqual([3, 4, 5]);
  });

  it('gap-in-the-schedule', () => {
    for (const s of SEEDS) {
      const q = build('gap-in-the-schedule', s);
      const r = rows(q);
      const tu2 = n(r[1]?.[1]);
      const mu3 = n(r[2]?.[2]);
      const tu5 = n(r[4]?.[1]);
      const mu5 = n(r[4]?.[2]);
      check(q, tu5 - mu5 - (tu2 + mu3), {
        'Took the total at 5 units as the total at 4.': tu5 - tu2 - mu3,
        'Took the whole step from 2 to 5 units.': tu5 - tu2,
        'Left out the total at 2 units.': tu5 - mu5 - mu3,
        'Took the average of units 3 to 5.': (tu5 - tu2) / 3,
        'Split the step from 3 to 5 units equally between units 4 and 5.': (tu5 - tu2 - mu3) / 2,
      });
    }
  });

  it('schedule-that-shows-the-law: exactly one column diminishes, and each slip is its own shape', () => {
    for (const s of SEEDS) {
      const q = build('schedule-that-shows-the-law', s);
      const head = q.prompt.tables?.[0]?.head ?? [];
      const steps = (name: string) => {
        const tu = col(q, head.indexOf(name));
        return tu.map((t, i) => t - (i === 0 ? 0 : (tu[i - 1] as number)));
      };
      const falling = head.slice(1).filter((h) => steps(h).every((d, i, a) => i === 0 || d < (a[i - 1] as number)));
      expect(falling).toEqual([answer(q)]);
      for (const e of q.errors) {
        const d = steps(opt(q, e.value));
        if (/equal additions/.test(e.mistake)) expect(new Set(d).size).toBe(1);
        else if (/speeds up/.test(e.mistake)) expect(d.every((x, i, a) => i === 0 || x > (a[i - 1] as number))).toBe(true);
        else expect((d[1] as number) > (d[0] as number) && (d[2] as number) < (d[1] as number)).toBe(true);
      }
    }
  });

  it('rearrange-spending: the option follows utility per rupee, and the good with the larger MU is the wrong way', () => {
    for (const s of SEEDS) {
      const q = build('rearrange-spending', s);
      const [a, b] = rows(q) as [string[], string[]];
      const ra = n(a[2]) / n(a[1]);
      const rb = n(b[2]) / n(b[1]);
      expect(ra).not.toBe(rb);
      const [hi, lo] = ra > rb ? [a, b] : [b, a];
      expect(answer(q)).toBe(`Spend more on ${hi[0]} and less on ${lo[0]}`);
      expect(n(hi[2])).toBeLessThan(n(lo[2]));
    }
  });

  it('best-bundle: brute force finds one best bundle; slips are as named', () => {
    const shapes = new Set<string>();
    for (const s of SEEDS) {
      const q = build('best-bundle-from-marginal-utilities', s);
      const [income, px, py] = rupeesIn(q.prompt.text) as [number, number, number];
      const mx = col(q, 1);
      const my = col(q, 2);
      shapes.add(`${mx.map((m) => m / px)}|${my.map((m) => m / py)}`);
      const cost = (t: string) => {
        const [a, b] = nums(t) as [number, number];
        return a * px + b * py;
      };
      let best = -1;
      let at: [number, number][] = [];
      for (let i = 0; i <= 5; i++) {
        for (let j = 0; j <= 5; j++) {
          if (i * px + j * py > income) continue;
          const u = sum(mx.slice(0, i)) + sum(my.slice(0, j));
          if (u > best) {
            best = u;
            at = [[i, j]];
          } else if (u === best) at.push([i, j]);
        }
      }
      expect(at).toHaveLength(1);
      const [a0, b0] = nums(answer(q)) as [number, number];
      expect([a0, b0]).toEqual(at[0]);
      for (const e of q.errors) {
        const [a, b] = nums(opt(q, e.value)) as [number, number];
        const c = cost(opt(q, e.value));
        if (/ignored prices/.test(e.mistake)) {
          expect(mx[a - 1]).toBe(my[b - 1]);
          expect(c).toBe(income);
        } else {
          expect((mx[a - 1] as number) / px).toBe((my[b - 1] as number) / py);
          if (/unspent/.test(e.mistake)) expect(c).toBeLessThan(income);
          else expect(c).toBeGreaterThan(income);
        }
      }
    }
    expect(shapes.size).toBe(ALLOCATIONS.length);
  });
});

describe('E04 probe: consumer surplus', () => {
  it('surplus-on-one-purchase', () => {
    for (const s of SEEDS) {
      const q = build('surplus-on-one-purchase', s);
      const [ready, paid] = rupeesIn(q.prompt.text) as [number, number];
      check(q, ready - paid, {
        'Gave what the consumer was ready to pay.': ready,
        'Gave the price paid.': paid,
        'Added the two amounts.': ready + paid,
        'Halved the difference, as for the triangle under a demand curve.': (ready - paid) / 2,
      });
    }
  });

  it('units-bought: the price never equals a row, so no tie arises', () => {
    for (const s of SEEDS) {
      const q = build('units-bought-at-a-price', s);
      const worth = col(q, 1);
      const price = rupeesIn(q.prompt.text)[0] as number;
      expect(worth).not.toContain(price);
      const u = worth.filter((w) => w >= price).length;
      expect(n(answer(q))).toBe(u);
      for (const e of q.errors) {
        const v = n(opt(q, e.value));
        expect(v).toBe(/past the price/.test(e.mistake) ? u + 1 : /early/.test(e.mistake) ? u - 1 : 6);
      }
    }
  });

  it('surplus-from-a-worth-schedule: a row equals the price; no option is the stop-early figure as a slip', () => {
    for (const s of SEEDS) {
      const q = build('surplus-from-a-worth-schedule', s);
      const worth = col(q, 1);
      const price = rupeesIn(q.prompt.text)[0] as number;
      expect(worth).toContain(price);
      const u = worth.filter((w) => w >= price).length;
      const ans = surplus(worth, price);
      // Stopping at the unit before gives the same surplus, so it can only ever be the answer.
      expect(surplus(worth.slice(0, u - 1), price)).toBe(ans);
      check(q, ans, {
        'Gave the total worth of the units bought.': sum(worth.slice(0, u)),
        'Gave the amount paid.': price * u,
        'Used the first unit’s surplus for every unit.': ((worth[0] as number) - price) * u,
        'Bought one unit past the price.': ans + (worth[u] as number) - price,
      });
    }
  });

  it('surplus-as-a-triangle', () => {
    for (const s of SEEDS) {
      const q = build('surplus-as-a-triangle', s);
      const [top, price, units] = col(q, 1) as [number, number, number];
      check(q, ((top - price) * units) / 2, {
        'Left out the half.': (top - price) * units,
        'Used the market price as the height.': (price * units) / 2,
        'Measured the height from zero.': (top * units) / 2,
        'Gave the amount consumers pay.': price * units,
      });
    }
  });

  it('surplus-after-a-fall-in-price', () => {
    for (const s of SEEDS) {
      const q = build('surplus-after-a-fall-in-price', s);
      const worth = col(q, 1);
      const [p1, p2] = rupeesIn(q.prompt.text) as [number, number];
      expect(worth).toContain(p1);
      expect(worth).toContain(p2);
      const u1 = worth.filter((w) => w >= p1).length;
      const u2 = worth.filter((w) => w >= p2).length;
      const before = surplus(worth, p1);
      const after = surplus(worth, p2);
      check(q, after - before, {
        'Counted only the units already being bought.': (p1 - p2) * u1,
        'Gave the new surplus.': after,
        'Gave the old surplus.': before,
        'Applied the whole price cut to the new quantity.': (p1 - p2) * u2,
      });
    }
  });
});

describe('E04 probe: curves, budget and equilibrium', () => {
  it('mrs-from-a-schedule, every move', () => {
    const moves = new Set<string>();
    for (const s of SEEDS) {
      const q = build('mrs-from-a-schedule', s);
      const m = /from ([A-E]) to ([A-E])/.exec(q.prompt.text) as RegExpExecArray;
      moves.add(m[1] as string);
      const i = 'ABCDE'.indexOf(m[1] as string);
      const xs = col(q, 1);
      const ys = col(q, 2);
      const d = (ys[i] as number) - (ys[i + 1] as number);
      const g = (xs[i + 1] as number) - (xs[i] as number);
      const rates = ys.slice(1).map((y, j) => ((ys[j] as number) - y) / g);
      expect(rates.every((r, j) => j === 0 || r < (rates[j - 1] as number))).toBe(true);
      check(q, d / g, {
        'Gave the units of Y given up without dividing.': d,
        'Gave the units of X gained.': g,
        'Divided the gain in X by the loss of Y.': g / d,
        'Used the next move down the schedule.': rates[i + 1] as number,
        [`Divided Y by X at ${m[2]}.`]: (ys[i + 1] as number) / (xs[i + 1] as number),
      });
    }
    expect([...moves].sort()).toEqual(['A', 'B', 'C']);
  });

  it('mrs-from-marginal-utilities', () => {
    for (const s of SEEDS) {
      const q = build('mrs-from-marginal-utilities', s);
      const [mx, my] = col(q, 1) as [number, number];
      check(q, mx / my, {
        'Divided MU of Y by MU of X.': my / mx,
        'Subtracted the marginal utilities.': mx - my,
        'Gave the marginal utility of X.': mx,
        'Gave the marginal utility of Y.': my,
      });
    }
  });

  it('next-combination: only the answer gives up a smaller, positive amount', () => {
    for (const s of SEEDS) {
      const q = build('next-combination-on-the-curve', s);
      const ys = col(q, 2);
      const xs = col(q, 1);
      const last = (ys[1] as number) - (ys[2] as number);
      expect((ys[0] as number) - (ys[1] as number)).toBeGreaterThan(last);
      const ok = q.options.filter((o) => {
        const [a, b] = nums(o.text) as [number, number];
        const drop = (ys[2] as number) - b;
        return a === (xs[2] as number) + 1 && b > 0 && drop > 0 && drop < last;
      });
      expect(ok.map((o) => o.id)).toEqual([q.answer]);
    }
  });

  it('shape-from-a-schedule: all three branches read correctly from the table', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('shape-from-a-schedule', s);
      const xs = col(q, 1);
      const ys = col(q, 2);
      const dx = xs.slice(1).map((v, i) => v - (xs[i] as number));
      const dy = ys.slice(1).map((v, i) => (ys[i] as number) - v);
      const a = answer(q);
      if (dx.some((d) => d <= 0)) {
        seen.add('complements');
        expect(a).toMatch(/^Perfect complements/);
        expect(new Set(xs).size).toBe(2);
        expect(Math.min(...xs)).toBe(Math.min(...ys));
      } else if (dy.every((d, i) => d === dx[i])) {
        seen.add('substitutes');
        expect(a).toMatch(/^Perfect substitutes/);
      } else {
        seen.add('ordinary');
        expect(a).toMatch(/^Ordinary goods/);
        expect(dy.every((d, i) => i === 0 || d < (dy[i - 1] as number))).toBe(true);
      }
    }
    expect(seen.size).toBe(3);
  });

  it('why-curves-cannot-cross: C beats B on both goods, and A does not rank with C by quantity alone', () => {
    for (const s of SEEDS) {
      const q = build('why-curves-cannot-cross', s);
      const [, bx, cx] = col(q, 1) as [number, number, number];
      const [ay, by, cy] = col(q, 2) as [number, number, number];
      expect(cx).toBeGreaterThan(bx);
      expect(cy).toBeGreaterThan(by);
      expect(ay).toBeGreaterThan(cy);
      expect(answer(q).startsWith('No:')).toBe(true);
      for (const e of q.errors) expect(opt(q, e.value).startsWith('Yes:')).toBe(true);
    }
  });

  it('most-of-one-good', () => {
    for (const s of SEEDS) {
      const q = build('most-of-one-good', s);
      const [b, px, py] = rupeesIn(q.prompt.text) as [number, number, number];
      check(q, b / px, {
        'Divided by the price of the other good.': b / py,
        'Divided by the sum of the two prices.': b / (px + py),
        'Spent only half the income.': b / (2 * px),
        'Added the two end points of the budget line.': b / px + b / py,
      });
    }
  });

  it('bundle-on-the-budget-line: exactly one option costs the income', () => {
    for (const s of SEEDS) {
      const q = build('bundle-on-the-budget-line', s);
      const [income, px, py] = rupeesIn(q.prompt.text) as [number, number, number];
      const cost = (t: string) => {
        const [a, b] = nums(t) as [number, number];
        return a * px + b * py;
      };
      expect(q.options.filter((o) => cost(o.text) === income).map((o) => o.id)).toEqual([q.answer]);
      for (const e of q.errors) {
        const c = cost(opt(q, e.value));
        if (/inside/.test(e.mistake)) expect(c).toBeLessThan(income);
        if (/outside/.test(e.mistake)) expect(c).toBeGreaterThan(income);
      }
    }
  });

  it('budget-after-a-change', () => {
    for (const s of SEEDS) {
      const q = build('budget-after-a-change', s);
      const r = rows(q);
      const [i1, i2] = [n(r[0]?.[1]), n(r[0]?.[2])];
      const [p1, p2] = [n(r[1]?.[1]), n(r[1]?.[2])];
      const py = n(r[2]?.[2]);
      const u = n(/After the change, (\d+)/.exec(q.prompt.text)?.[0]);
      check(q, (i2 - u * p2) / py, {
        'Used the old price of the first good.': (i2 - u * p1) / py,
        'Used the old income.': (i1 - u * p2) / py,
        'Used the old income and the old price.': (i1 - u * p1) / py,
        'Forgot the spending on the first good.': i2 / py,
      });
    }
  });

  it('moving-towards-equilibrium: both directions', () => {
    const dir = new Set<boolean>();
    for (const s of SEEDS) {
      const q = build('moving-towards-equilibrium', s);
      const [px, py] = rupeesIn(q.prompt.text) as [number, number];
      const mrs = n(/give up (\d+)/.exec(q.prompt.text)?.[0]);
      expect(mrs).not.toBe(px / py);
      dir.add(mrs > px / py);
      const firstPrice = /market price of (.+?) is ₹/.exec(q.prompt.text)?.[1] as string;
      expect(answer(q).startsWith(`Buy more of the ${firstPrice}`)).toBe(mrs > px / py);
    }
    expect(dir.size).toBe(2);
  });

  it('equilibrium-from-a-map: the highest curve within the income, with slips as named', () => {
    const incomes = new Set<number>();
    for (const s of SEEDS) {
      const q = build('equilibrium-from-a-map', s);
      const [b, px, py] = rupeesIn(q.prompt.text) as [number, number, number];
      incomes.add(b);
      const all = rows(q).map((r) => ({ name: r[0] as string, x: n(r[1]), y: n(r[2]), curve: n(r[3]), cost: n(r[1]) * px + n(r[2]) * py }));
      const within = all.filter((r) => r.cost <= b);
      const top = Math.max(...within.map((r) => r.curve));
      const best = within.filter((r) => r.curve === top);
      expect(best).toHaveLength(1);
      expect(answer(q)).toBe(best[0]?.name);
      expect(best[0]?.cost).toBe(b);
      // A map is coherent: no point on a lower curve holds at least as much of both as a higher one.
      for (const lo of all) for (const hi of all) if (lo.curve < hi.curve) expect(lo.x >= hi.x && lo.y >= hi.y).toBe(false);
    }
    expect(incomes.size).toBeGreaterThanOrEqual(8);
  });
});

describe('E04 probe: word templates', () => {
  it('every stem of every word template is served', () => {
    const counts: Record<string, number> = {
      'feature-of-wants': 4,
      'classify-want': 5,
      'meaning-of-utility': 3,
      'total-and-marginal-relation': 4,
      'law-of-diminishing-marginal-utility': 3,
      'assumption-of-the-law': 5,
      'equal-marginal-utility-per-rupee': 3,
      'uses-and-limits-of-surplus': 5,
      'meaning-of-indifference-curve': 4,
      'property-of-indifference-curves': 5,
      'shift-of-the-budget-line': 6,
      'condition-for-equilibrium': 4,
    };
    for (const [id, stems] of Object.entries(counts)) {
      const seen = new Set(SEEDS.map((s) => build(id, s).prompt.text));
      expect(seen.size, id).toBe(stems);
    }
  });

  it('yes-or-no stems: no wrong option shares the right conclusion', () => {
    for (const s of SEEDS) {
      const q = build('meaning-of-utility', s);
      if (!answer(q).startsWith('Yes:')) continue;
      for (const e of q.errors) expect(opt(q, e.value).startsWith('No:')).toBe(true);
    }
  });

  it('assumption-of-the-law: the song stem rules out a gap, a change of unit and a change of size', () => {
    const stem = SEEDS.map((s) => build('assumption-of-the-law', s)).find((q) => q.prompt.text.includes('one song'));
    expect(stem?.prompt.text).toMatch(/one evening/);
    expect(answer(stem as McqQuestion)).toMatch(/^Tastes and habits/);
  });
});

describe('E04 probe: the lesson story', () => {
  it('no row is on the far side of satiation, and the curve agrees with the utility schedules', () => {
    const { curve, muP, muL } = STORY;
    for (const [plates] of curve) expect(muP[plates - 1] as number).toBeGreaterThan(0);
    const total = (a: number, b: number) => sum(muP.slice(0, a)) + sum(muL.slice(0, b));
    expect(total(3, 5)).toBe(total(4, 4));
  });
});

describe('E04 probe: the answer’s place among the options', () => {
  const PLACE_SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
  const middle = (q: McqQuestion) => {
    const vs = q.options.map((o) => n(o.text));
    const a = n(answer(q));
    return a !== Math.min(...vs) && a !== Math.max(...vs);
  };
  const slipShown = (q: McqQuestion, mistake: string) => {
    const e = q.errors.find((x) => x.mistake === mistake);
    return e === undefined ? undefined : n(opt(q, e.value));
  };

  it('surplus-on-one-purchase: the halved slip is exact, and the answer is not always the smallest', () => {
    let mid = 0;
    let drawn = 0;
    for (const s of PLACE_SEEDS) {
      const q = build('surplus-on-one-purchase', s);
      if (middle(q)) mid++;
      const [ready, paid] = rupeesIn(q.prompt.text) as [number, number];
      const v = slipShown(q, 'Halved the difference, as for the triangle under a demand curve.');
      if (v !== undefined) {
        drawn++;
        expect(v).toBe((ready - paid) / 2);
      }
    }
    expect(mid / PLACE_SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect(drawn).toBeGreaterThan(0);
  });

  it('gap-in-the-schedule: the split slip is exact, and the answer is not always the smallest', () => {
    let mid = 0;
    let drawn = 0;
    for (const s of PLACE_SEEDS) {
      const q = build('gap-in-the-schedule', s);
      if (middle(q)) mid++;
      const r = rows(q);
      const v = slipShown(q, 'Split the step from 3 to 5 units equally between units 4 and 5.');
      if (v !== undefined) {
        drawn++;
        expect(v).toBe((n(r[4]?.[1]) - n(r[1]?.[1]) - n(r[2]?.[2])) / 2);
      }
    }
    expect(mid / PLACE_SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect(drawn).toBeGreaterThan(0);
  });
});
