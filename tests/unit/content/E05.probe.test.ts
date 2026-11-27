import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/E/E05';
import { pack } from '@/content/E/E05.pack';

/**
 * Examiner's probe: seeds beyond the report (4 to 400). Every figure is recomputed from the printed
 * prompt alone, every wrong figure is recomputed from its named mistake, and every generator branch
 * is forced to appear.
 */
const SEEDS = 400;
const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const each = (id: string, fn: (q: McqQuestion, seed: number) => void) => {
  for (let seed = 4; seed <= SEEDS; seed++) fn(buildQuestion(byId(id), seed).question as McqQuestion, seed);
};
const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const num = (s: string | undefined) => {
  const m = /([−-])?(\d[\d,]*(?:\.\d+)?)/.exec(s ?? '');
  return m ? (m[1] ? -1 : 1) * n(m[2]) : NaN;
};
const answer = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => n(m[1]));
const cell = (q: McqQuestion, r: number, c: number) => num(q.prompt.tables?.[0]?.rows[r]?.[c]);
/** Half-up rounding as a person would do it, guarding against binary noise. */
const hand = (x: number, dp: number) => Math.round(Number((x * 10 ** dp).toFixed(6))) / 10 ** dp;
const market = (t: string) => {
  const d = /Qd = ([\d,]+) − (\d+)P/.exec(t);
  const s = /Qs = (−)?([\d,]+) \+ (\d+)P/.exec(t);
  return { a: n(d?.[1]), b: n(d?.[2]), i: (s?.[1] ? -1 : 1) * n(s?.[2]), d: n(s?.[3]) };
};

/** Every wrong option must be the exact result of its named mistake, as listed in `slips`. */
function slipsHold(q: McqQuestion, seed: number, dp: number, slips: Record<string, number>) {
  const answerValue = num(answer(q));
  for (const e of q.errors) {
    const want = slips[e.mistake];
    const where = `seed ${seed}: ${q.prompt.text} | ${e.mistake}`;
    expect(want, where).toBeDefined();
    const shown = num(q.options.find((o) => o.id === e.value)?.text);
    expect(shown, where).toBeCloseTo(hand(want as number, dp), 6);
    expect(shown, where).not.toBe(answerValue);
  }
}

describe('E05 probe: answers and slips from the printed question', () => {
  it('arc elasticity, both directions of price', () => {
    const seen = new Set<string>();
    each('E05.arc-supply-elasticity', (q, seed) => {
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      seen.add(p2 > p1 ? 'rise' : 'fall');
      const dq = Math.abs(q2 - q1);
      const dpr = Math.abs(p2 - p1);
      const arc = (dq / (q1 + q2)) * ((p1 + p2) / dpr);
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand(arc, 2), 6);
      slipsHold(q, seed, 2, {
        'Used the percentage method, dividing by the original values.': dq / q1 / (dpr / p1),
        'Took the new price and quantity as the base.': dq / q2 / (dpr / p2),
        'Divided the price term by the quantity term.': 1 / arc,
        'Divided the quantity change by the average but used the sum for price.': 2 * arc,
        'Divided the quantity change by the sum but used the average for price.': arc / 2,
      });
    });
    expect(seen.size).toBe(2);
  });

  it('percentage method and quantity change', () => {
    each('E05.percent-method-supply-elasticity', (q, seed) => {
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      const dq = Math.abs(q2 - q1);
      const dpr = Math.abs(p2 - p1);
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand(dq / q1 / (dpr / p1), 2), 6);
      slipsHold(q, seed, 2, {
        'Took the new price and quantity as the base.': dq / q2 / (dpr / p2),
        'Used the arc formula.': dq / (q1 + q2) / (dpr / (p1 + p2)),
        'Divided the price change by the quantity change.': dpr / p1 / (dq / q1),
        'Divided the change in units by the change in rupees.': dq / dpr,
      });
    });
    each('E05.quantity-change-from-supply-elasticity', (q, seed) => {
      const t = q.prompt.text;
      const e = Number(/ is (\d+\.\d+)\./.exec(t)?.[1]);
      const [p1, p2] = rupees(t) as [number, number];
      const dpr = Math.abs(p2 - p1);
      const pc = (dpr / p1) * 100;
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand(e * pc, 2), 6);
      slipsHold(q, seed, 2, {
        'Measured the price change from the new price.': e * (dpr / p2) * 100,
        'Divided the price change by the elasticity.': pc / e,
        'Took quantity to change by the same percentage as price.': pc,
        'Multiplied the elasticity by the change in rupees.': e * dpr,
      });
    });
  });

  it('point elasticity, positive and negative intercepts, and the price for a given elasticity', () => {
    const signs = new Set<boolean>();
    each('E05.point-supply-elasticity-from-function', (q, seed) => {
      const { i, d } = market(q.prompt.text);
      const p = rupees(q.prompt.text)[0] as number;
      const Q = i + d * p;
      signs.add(i < 0);
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand((d * p) / Q, 2), 6);
      slipsHold(q, seed, 2, {
        'Turned the formula upside down.': Q / (d * p),
        'Multiplied the slope by Q ÷ P.': (d * Q) / p,
        'Left out the slope.': p / Q,
        'Stopped at the slope.': d,
      });
    });
    expect(signs.size).toBe(2);
    each('E05.price-for-given-supply-elasticity', (q, seed) => {
      const { i, d } = market(q.prompt.text);
      const c = -i;
      const k = Number(/equal to (\d+\.\d+)\?/.exec(q.prompt.text)?.[1]);
      const p = (k * c) / (d * (k - 1));
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand(p, 0), 6);
      slipsHold(q, seed, 0, {
        'Forgot the minus one when rearranging.': (k * c) / d,
        'Found the price at which supply starts.': c / d,
        'Forgot to multiply by the elasticity on the right.': c / (d * (k - 1)),
        'Took the elasticity as slope × Q ÷ P.': (d * c) / (d * d - k),
      });
    });
    each('E05.supply-elasticity-at-equilibrium', (q, seed) => {
      const { a, b, i, d } = market(q.prompt.text);
      const p = (a - i) / (b + d);
      const Q = a - b * p;
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand((d * p) / Q, 2), 6);
      slipsHold(q, seed, 2, {
        'Used the slope of the demand function.': (b * p) / Q,
        'Turned the formula upside down.': Q / (d * p),
        'Multiplied the slope by Q ÷ P.': (d * Q) / p,
        'Left out the slope.': p / Q,
      });
    });
  });

  it('equilibrium from functions: price, quantity and excess at a price', () => {
    each('E05.equilibrium-price-from-functions', (q, seed) => {
      const { a, b, i, d } = market(q.prompt.text);
      const c = -i;
      expect(num(answer(q)), `seed ${seed}`).toBe((a + c) / (b + d));
      slipsHold(q, seed, 0, {
        'Dropped the minus sign on the supply intercept.': (a - c) / (b + d),
        'Left out the supply intercept.': a / (b + d),
        'Left out the slope of the demand function.': (a + c) / d,
        'Left out the slope of the supply function.': (a + c) / b,
        'Subtracted the slopes.': (a + c) / Math.abs(d - b),
      });
    });
    each('E05.equilibrium-quantity-from-functions', (q, seed) => {
      const { a, b, i, d } = market(q.prompt.text);
      const c = -i;
      const p = (a + c) / (b + d);
      const slip = (a - c) / (b + d);
      expect(num(answer(q)), `seed ${seed}`).toBe(a - b * p);
      slipsHold(q, seed, 0, {
        'Left out the supply intercept when substituting.': d * p,
        'Used a price found with the wrong sign on the supply intercept.': a - b * slip,
        'Took only the price term of the demand function.': b * p,
        'Added the two intercepts and stopped.': a + c,
        'Put a price with the wrong sign on the supply intercept into the supply function.': d * slip - c,
        'Used the slope of supply in the demand function.': a - d * p,
        'Used the slope of demand in the supply function.': b * p - c,
        'Left out the supply intercept when solving for the price, then used the supply function.': (d * a) / (b + d) - c,
        'Added the price term in the demand function.': a + b * p,
      });
    });
    const sides = new Set<string>();
    each('E05.excess-demand-or-supply-at-a-price', (q, seed) => {
      const { a, b, i, d } = market(q.prompt.text);
      const p = rupees(q.prompt.text)[0] as number;
      const qd = a - b * p;
      const qs = i + d * p;
      const excessSupply = qs > qd;
      sides.add(excessSupply ? 's' : 'd');
      expect(answer(q), `seed ${seed}`).toMatch(new RegExp(`^Excess ${excessSupply ? 'supply' : 'demand'} of `));
      expect(answer(q), `seed ${seed}`).toMatch(excessSupply ? /fall$/ : /rise$/);
      expect(num(answer(q)), `seed ${seed}`).toBe(Math.abs(qd - qs));
    });
    expect(sides.size).toBe(2);
  });

  it('shifts: demand both ways, and the unit tax with its slips', () => {
    const ways = new Set<boolean>();
    each('E05.new-equilibrium-after-demand-shift', (q, seed) => {
      const t = q.prompt.text;
      const { a, b, i, d } = market(t);
      const up = /raises the quantity/.test(t);
      ways.add(up);
      const s = n(/by ([\d,]+) units at every/.exec(t)?.[1]);
      const pe = (a - i) / (b + d);
      const p2 = (a + (up ? s : -s) - i) / (b + d);
      expect(num(answer(q)), `seed ${seed}`).toBe(p2);
      slipsHold(q, seed, 0, {
        'Gave the old equilibrium price.': pe,
        'Held the quantity at the old level and read the price from the new demand function.': pe + (up ? s : -s) / b,
        'Moved the quantity by the whole shift and read the price from the supply function.': pe + (up ? s : -s) / d,
        'Moved the price the wrong way.': 2 * pe - p2,
      });
    });
    expect(ways.size).toBe(2);
    each('E05.new-equilibrium-after-unit-tax', (q, seed) => {
      const t = q.prompt.text;
      const { a, b, i, d } = market(t);
      const c = -i;
      const tax = rupees(t)[0] as number;
      const pe = (a + c) / (b + d);
      const p2 = (a + c + d * tax) / (b + d);
      expect(num(answer(q)), `seed ${seed}`).toBeCloseTo(hand(p2, 0), 6);
      expect(p2, `seed ${seed}`).toBeLessThan(pe + tax);
      slipsHold(q, seed, 0, {
        'Added the whole tax to the old price.': pe + tax,
        'Left the price unchanged.': pe,
        'Took the tax off the supply function without multiplying it by the slope.': (a + c + tax) / (b + d),
        'Left out the slope of the demand function.': (a + c + d * tax) / d,
        'Left out the slope of the supply function.': (a + c + d * tax) / b,
        'Gave the price sellers keep.': p2 - tax,
        'Replaced P by (P + tax) in the supply function.': (a + c - d * tax) / (b + d),
      });
    });
    const seen = new Set<string>();
    each('E05.new-equilibrium-from-schedule', (q, seed) => {
      seen.add(/better method/.test(q.prompt.text) ? 'up' : 'down');
      const rows = q.prompt.tables?.[0]?.rows.length ?? 0;
      const hits = [];
      for (let r = 0; r < rows; r++) if (cell(q, r, 1) === cell(q, r, 3)) hits.push(r);
      expect(hits, `seed ${seed}`).toHaveLength(1);
      const r = hits[0] as number;
      expect(num(answer(q)), `seed ${seed}`).toBe(cell(q, r, 0));
      expect(answer(q), `seed ${seed}`).toContain(` and ${q.prompt.tables?.[0]?.rows[r]?.[1]} `);
    });
    expect(seen.size).toBe(2);
  });

  it('both curves: every branch, direction always that of a worked linear market', () => {
    const branches = new Set<string>();
    each('E05.both-curves-shift', (q, seed) => {
      const m = /want ([\d,]+) .*? (more|less) at every price, and sellers now offer ([\d,]+) /.exec(q.prompt.text);
      const sign = m?.[2] === 'more' ? 1 : -1;
      const sd = n(m?.[1]);
      const ss = n(m?.[3]);
      branches.add(`${sign}:${Math.sign(sd - ss)}`);
      for (const [b, d] of [[1, 1], [2, 9], [9, 2]] as [number, number][]) {
        const p0 = 9000 / (b + d);
        const p1 = (9000 + sign * (sd - ss)) / (b + d);
        const q0 = 5000 - b * p0;
        const q1 = 5000 + sign * sd - b * p1;
        const price = p1 > p0 ? 'Price rises' : p1 < p0 ? 'Price falls' : 'Price stays the same';
        expect(answer(q), `seed ${seed}`).toBe(`${price} and quantity ${q1 > q0 ? 'rises' : 'falls'}`);
      }
    });
    expect(branches.size).toBe(6);
  });

  it('surpluses: all branches, whole figures, working adds up', () => {
    const asks = new Set<string>();
    each('E05.social-surplus-at-equilibrium', (q, seed) => {
      const t = q.prompt.text;
      const { a, b, i, d } = market(t);
      const p = (a - i) / (b + d);
      const Q = a - b * p;
      const cs = (Q * (a / b - p)) / 2;
      const ps = (Q * (p + i / d)) / 2;
      expect(Number.isInteger(cs) && Number.isInteger(ps), `seed ${seed}`).toBe(true);
      const ask = /social surplus/.test(t) ? 'all' : /producer surplus/.test(t) ? 'ps' : 'cs';
      asks.add(ask);
      const want = ask === 'all' ? cs + ps : ask === 'ps' ? ps : cs;
      expect(num(answer(q)), `seed ${seed}`).toBe(want);
      const common = { 'Forgot the half in the area of a triangle.': 2 * want, 'Gave the total spending at equilibrium.': p * Q };
      slipsHold(
        q,
        seed,
        0,
        ask === 'all'
          ? { ...common, 'Gave consumer surplus alone.': cs, 'Gave producer surplus alone.': ps }
          : { ...common, 'Gave the whole social surplus.': cs + ps, 'Gave consumer surplus instead.': cs, 'Gave producer surplus instead.': ps },
      );
    });
    expect(asks.size).toBe(3);
    const lists = new Set<boolean>();
    each('E05.surplus-from-a-list', (q, seed) => {
      const sellers = /producer surplus\?/.test(q.prompt.text);
      lists.add(sellers);
      const p = rupees(q.prompt.text)[0] as number;
      let total = 0;
      for (let r = 0; r < 5; r++) {
        const limit = cell(q, r, 1);
        total += Math.max(0, sellers ? p - limit : limit - p);
      }
      expect(num(answer(q)), `seed ${seed}`).toBe(total);
    });
    expect(lists.size).toBe(2);
    each('E05.producer-surplus-of-a-seller', (q, seed) => {
      const [least, p] = rupees(q.prompt.text) as [number, number];
      const u = n(/sells ([\d,]+) /.exec(q.prompt.text)?.[1]);
      expect(num(answer(q)), `seed ${seed}`).toBe(u * (p - least));
      slipsHold(q, seed, 0, {
        'Gave the total receipts.': p * u,
        'Gave the least amount the seller would accept.': least * u,
        'Stopped at the gain on one unit.': p - least,
        'Added the two prices.': (p + least) * u,
        'Halved the result as if for a triangle.': (u * (p - least)) / 2,
      });
    });
  });

  it('capacity schedule: both elasticities, the slip options exact to two places', () => {
    each('E05.limited-capacity-supply-schedule', (q, seed) => {
      const [p1, q1, p2, q2, p3, q3] = [cell(q, 0, 0), cell(q, 0, 1), cell(q, 1, 0), cell(q, 1, 1), cell(q, 2, 0), cell(q, 2, 1)] as number[] as [number, number, number, number, number, number];
      const e1 = (q2 / q1 - 1) / (p2 / p1 - 1);
      const e2 = (q3 / q2 - 1) / (p3 / p2 - 1);
      const label = (x: number, y: number) => `Es = ${hand(x, 2).toFixed(2)} from the first to the second price and ${hand(y, 2).toFixed(2)} from the second to the third`;
      expect(answer(q).startsWith(label(e1, e2)), `seed ${seed}`).toBe(true);
      expect(q.conventions.join(' '), `seed ${seed}`).toMatch(/two decimal places/);
      const high = q.errors.find((e) => /from the higher price/.test(e.mistake));
      if (high) {
        const text = q.options.find((o) => o.id === high.value)?.text ?? '';
        expect(text.startsWith(label((q2 / q1 - 1) / (1 - p1 / p2), (q3 / q2 - 1) / (1 - p2 / p3))), `seed ${seed}: ${text}`).toBe(true);
      }
    });
  });

  it('function shift, market supply, supply value and the schedule', () => {
    const asks = new Set<boolean>();
    each('E05.supply-function-shift-or-movement', (q, seed) => {
      const t = q.prompt.text;
      const m = /\+ (\d+)P − (\d+)W/.exec(t);
      const [p1, p2, w1, w2] = rupees(t) as [number, number, number, number];
      const shift = n(m?.[2]) * (w2 - w1);
      const move = n(m?.[1]) * (p2 - p1);
      const askShift = /wage rise alone/.test(t);
      asks.add(askShift);
      expect(num(answer(q)), `seed ${seed}`).toBe(askShift ? shift : move);
    });
    expect(asks.size).toBe(2);
    const cols = new Set<number>();
    each('E05.market-supply-from-firms', (q, seed) => {
      const p = rupees(q.prompt.text)[0] as number;
      const col = (q.prompt.tables?.[0]?.head ?? []).findIndex((h, k) => k > 0 && num(h) === p);
      cols.add(col);
      const total = [0, 1, 2].reduce((s, r) => s + cell(q, r, col), 0);
      expect(num(answer(q)), `seed ${seed}`).toBe(total);
      const avg = q.errors.find((e) => /average/.test(e.mistake));
      expect(num(q.options.find((o) => o.id === avg?.value)?.text), `seed ${seed}`).toBe(hand(total / 3, 0));
    });
    expect(cols.size).toBe(3);
    each('E05.supply-function-value', (q, seed) => {
      const { i, d } = market(q.prompt.text);
      expect(num(answer(q)), `seed ${seed}`).toBe(i + d * (rupees(q.prompt.text)[0] as number));
    });
    each('E05.equilibrium-from-schedule', (q, seed) => {
      const hits = [0, 1, 2, 3, 4].filter((r) => cell(q, r, 1) === cell(q, r, 2));
      expect(hits, `seed ${seed}`).toHaveLength(1);
      expect(num(answer(q)), `seed ${seed}`).toBe(cell(q, hits[0] as number, 0));
    });
  });

  it('word templates reach every scenario', () => {
    const reach = (id: string, classify: (q: McqQuestion) => string, size: number) => {
      const seen = new Set<string>();
      each(id, (q) => seen.add(classify(q)));
      expect(seen.size, id).toBe(size);
    };
    reach('E05.straight-line-supply-reading', (q) => answer(q), 3);
    reach('E05.degree-of-supply-elasticity', (q) => answer(q), 5);
    reach('E05.movement-or-shift-of-supply', (q) => answer(q), 4);
    reach('E05.time-period-and-supply-elasticity', (q) => answer(q), 2);
    reach('E05.law-of-supply-reason-and-exception', (q) => answer(q), 2);
    reach('E05.determinant-of-supply', (q) => (/not a determinant/.test(q.prompt.text) ? 'not' : 'is'), 2);
    reach('E05.what-decides-supply-elasticity', (q) => answer(q), 16);
    reach('E05.effect-of-a-shift-on-equilibrium', (q) => answer(q), 4);
    reach('E05.which-change-shifts-supply', (q) => (/right\?/.test(q.prompt.text) ? 'r' : 'l'), 2);
    reach('E05.direction-of-a-determinant', (q) => answer(q), 2);
  });

  it('teaches two measures only, and never marks the printed wording on surplus as wrong', () => {
    const text = (q: McqQuestion) => JSON.stringify(q);
    for (const t of templates) {
      for (let seed = 1; seed <= 60; seed++) {
        const s = text(buildQuestion(t, seed).question as McqQuestion);
        expect(s, t.id).not.toMatch(/geometric/i);
        expect(s, t.id).not.toMatch(/Qs = −100 \+ 10P/);
        expect(s, t.id).not.toMatch(/surplus (disappears|is zero)/i);
      }
    }
    expect(JSON.stringify(pack), 'pack').not.toMatch(/geometric/i);
  });

  it('the Paper 4 minimums still hold', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.length).toBeGreaterThanOrEqual(30);
  });
});
