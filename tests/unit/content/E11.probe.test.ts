/**
 * Examiner probe for E11. Answers and slips are recomputed from the printed question alone (prompt
 * text and tables) with plain arithmetic written here, for seeds 1000 to 1400 of every figure template,
 * and each test records the branches a template took and fails if one never appears. It also holds the
 * rulings: an output with the same profit as the answer is never offered, a kinked schedule is elastic
 * above the prevailing price and inelastic below it, no schedule shows a nonsense row, and every
 * statement of the theory banks can be served.
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E11.pack';
import type { McqQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E11';
import { COMPARE_STATEMENTS, FEATURE_TF, LONG_RUN_STATEMENTS } from '@/generators/E/E11.monopolistic';
import { CARTEL_STATEMENTS, KINKED_STATEMENTS, OLIGOPOLY_STATEMENTS, OLIGOPOLY_TF } from '@/generators/E/E11.oligopoly';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === `E11.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const n = (s: string | undefined) => {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
};
const rupeesIn = (s: string) => [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const opt = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answer = (q: McqQuestion) => opt(q, q.answer);
const col = (q: McqQuestion, c: number) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => n(r[c]));
const at = (xs: number[], i: number) => xs[i] as number;
const argMax = (xs: number[]) => xs.indexOf(Math.max(...xs));
const argMin = (xs: number[]) => xs.indexOf(Math.min(...xs));
const sole = (xs: number[], v: number) => xs.filter((x) => x === v).length === 1;
const expectAll = (seen: Set<unknown>, all: unknown[]) => all.forEach((b) => expect(seen.has(b), `branch ${String(b)} never appeared`).toBe(true));

/** Answer and every wrong option against the named slips (mistake text → value); shown exactly, or rounded to the rupee where allowed. */
function check(q: McqQuestion, expected: number, slips: Record<string, number>, rounded = false) {
  const same = (text: string, v: number) => Math.abs(n(text) - (rounded ? Math.round(v) : v)) < 1e-9;
  expect(same(answer(q), expected), `${q.id} answer ${answer(q)} vs ${expected}`).toBe(true);
  expect(q.options.length).toBe(4);
  expect(q.errors.length).toBe(3);
  for (const e of q.errors) {
    const v = slips[e.mistake];
    expect(v, `${q.id}: unknown mistake ${e.mistake}`).toBeDefined();
    expect(same(opt(q, e.value), v as number), `${q.id}: ${e.mistake} shows ${opt(q, e.value)}, slip gives ${v}`).toBe(true);
  }
  expect(q.errors.filter((e) => e.key === true).length).toBe(1);
}

/** The same check for options that are words. */
function checkText(q: McqQuestion, expected: string, slips: Record<string, string>) {
  expect(answer(q), q.id).toBe(expected);
  expect(q.options.length).toBe(4);
  for (const e of q.errors) {
    expect(slips[e.mistake], `${q.id}: unknown mistake ${e.mistake}`).toBeDefined();
    expect(opt(q, e.value), `${q.id}: ${e.mistake}`).toBe(slips[e.mistake]);
  }
  expect(q.errors.filter((e) => e.key === true).length).toBe(1);
}

describe('E11 probe: counts', () => {
  it('holds the Paper 4 minimums', () => {
    const mcq = templates.filter((t) => t.kind === 'mcq');
    expect(mcq.length).toBeGreaterThanOrEqual(18);
    expect(mcq.length / templates.length).toBeGreaterThanOrEqual(0.7);
    for (const d of ['easy', 'medium', 'complex']) expect(mcq.filter((t) => t.difficulty === d).length).toBeGreaterThanOrEqual(6);
  });
});

describe('E11 probe: monopolistic competition figures', () => {
  it('supernormal-profit', () => {
    const seen = new Set<unknown>();
    for (const s of SEEDS) {
      const q = build('supernormal-profit', s);
      const units = n(/output of ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const [p, ac, mc] = rupeesIn(q.prompt.text) as [number, number, number];
      seen.add(mc > ac ? 'mc above ac' : 'mc below ac');
      expect(mc).toBeLessThan(p);
      check(q, (p - ac) * units, {
        'Took price less marginal cost as the profit per unit.': (p - mc) * units,
        'Gave the total revenue.': p * units,
        'Gave the total cost.': ac * units,
        'Took the gap between average and marginal cost as the profit per unit.': Math.abs(ac - mc) * units,
      });
    }
    expectAll(seen, ['mc above ac', 'mc below ac']);
  });

  it('short-run-loss', () => {
    for (const s of SEEDS) {
      const q = build('short-run-loss', s);
      const units = n(/output of ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const [p, ac, mc] = rupeesIn(q.prompt.text) as [number, number, number];
      expect(ac).toBeGreaterThan(p);
      expect(mc).toBeLessThan(p);
      check(q, (ac - p) * units, {
        'Measured the loss per unit from marginal cost instead of price.': (ac - mc) * units,
        'Took price less marginal cost.': (p - mc) * units,
        'Gave the total cost.': ac * units,
      });
    }
  });

  it('equilibrium-conditions: two crossings, and no output tied with the answer is offered', () => {
    const seen = new Set<unknown>();
    for (const s of SEEDS) {
      const q = build('equilibrium-conditions', s);
      const out = col(q, 0);
      const mr = col(q, 1);
      const mc = col(q, 2);
      const eq = out.flatMap((_, i) => (mr[i] === mc[i] ? [i] : []));
      expect(eq.length).toBe(2);
      const [first, second] = eq as [number, number];
      expect(at(mc, first - 1)).toBeGreaterThan(at(mr, first - 1));
      expect(at(mc, first + 1)).toBeLessThan(at(mr, first + 1));
      expect(at(mc, second - 1)).toBeLessThan(at(mr, second - 1));
      expect(at(mc, second + 1)).toBeGreaterThan(at(mr, second + 1));
      const slips: Record<string, number> = {
        'Took the first output where MC equals MR.': at(out, first),
        'Took the largest output in the table.': at(out, 7),
        'Went one output past the point where MC equals MR.': at(out, second + 1),
        'Took the output with the highest marginal revenue.': at(out, 0),
      };
      if (sole(mc, Math.min(...mc))) slips['Took the output with the lowest marginal cost.'] = at(out, argMin(mc));
      check(q, at(out, second), slips);
      // Profit from the marginal figures, reading each row's MR and MC as the step up to that row.
      let run = 0;
      const profit = out.map((_, i) => (run += at(mr, i) - at(mc, i)));
      const best = at(profit, second);
      expect(Math.max(...profit)).toBe(best);
      for (const e of q.errors) expect(at(profit, out.indexOf(n(opt(q, e.value)))), `${q.id}: ${opt(q, e.value)} ties with the answer`).toBeLessThan(best);
      seen.add(at(out, 1) - at(out, 0));
      seen.add(`second ${second + 1}`);
    }
    expectAll(seen, [50, 100, 200, 'second 5', 'second 6']);
  });

  it('profit-schedule: one best output, and each slip exact', () => {
    const seen = new Set<unknown>();
    for (const s of SEEDS) {
      const q = build('profit-schedule', s);
      const out = col(q, 0);
      const price = col(q, 1);
      const tc = col(q, 2);
      const tr = out.map((x, i) => x * at(price, i));
      const profit = tr.map((t, i) => t - at(tc, i));
      const ac = tc.map((t, i) => t / at(out, i));
      const b = argMax(profit);
      expect(sole(profit, at(profit, b))).toBe(true);
      expect(at(profit, b)).toBeGreaterThan(0);
      for (let i = 1; i < 6; i++) expect(at(price, i)).toBeLessThan(at(price, i - 1));
      check(q, at(profit, b), {
        'Chose the output with the highest total revenue.': at(profit, argMax(tr)),
        'Chose the output with the lowest average cost.': at(profit, argMin(ac)),
        'Gave the total revenue at the best output.': at(tr, b),
        'Sold the output at the highest price in the table.': at(out, b) * at(price, 0) - at(tc, b),
        'Took the largest output in the table.': at(profit, 5),
      });
      seen.add(at(out, 0));
    }
    expectAll(seen, [10, 20, 50]);
  });

  it('excess-capacity: price touches average cost once, on its falling part', () => {
    const seen = new Set<unknown>();
    for (const s of SEEDS) {
      const q = build('excess-capacity', s);
      const out = col(q, 0);
      const price = col(q, 1);
      const ac = col(q, 2);
      const eq = out.flatMap((_, i) => (price[i] === ac[i] ? [i] : []));
      expect(eq.length).toBe(1);
      price.forEach((p, i) => expect(p).toBeLessThanOrEqual(at(ac, i)));
      const e0 = eq[0] as number;
      const least = argMin(ac);
      expect(sole(ac, at(ac, least))).toBe(true);
      expect(least).toBeGreaterThan(e0);
      const step = at(out, 1) - at(out, 0);
      check(q, at(out, least) - at(out, e0), {
        'Gave the least-cost output itself.': at(out, least),
        'Measured up to the last output in the table.': at(out, 6) - at(out, e0),
        'Counted both end outputs, so the gap came out one step too long.': at(out, least) - at(out, e0) + step,
        'Gave the equilibrium output.': at(out, e0),
      });
      seen.add(step);
    }
    expectAll(seen, [20, 50, 100]);
  });

  it('selling-cost-net-gain', () => {
    for (const s of SEEDS) {
      const q = build('selling-cost-net-gain', s);
      const [campaign, p] = rupeesIn(q.prompt.text) as [number, number];
      const q1 = n(q.prompt.tables?.[0]?.rows[0]?.[1]);
      const ac1 = n(q.prompt.tables?.[0]?.rows[0]?.[2]);
      const q2 = n(q.prompt.tables?.[0]?.rows[1]?.[1]);
      const ac2 = n(q.prompt.tables?.[0]?.rows[1]?.[2]);
      const before = (p - ac1) * q1;
      const after = (p - ac2) * q2;
      expect(after - campaign - before).toBeGreaterThan(0);
      check(q, after - campaign - before, {
        'Left out the cost of the campaign.': after - before,
        'Took the extra revenue for the extra profit.': p * (q2 - q1),
        'Took the campaign’s cost off the extra revenue.': p * (q2 - q1) - campaign,
        'Kept the old average production cost at the higher output.': (p - ac1) * q2 - campaign - before,
      });
    }
  });
});

describe('E11 probe: oligopoly figures', () => {
  it('kinked-elasticities: elastic above, inelastic below, from the prevailing figures', () => {
    const seen = new Set<unknown>();
    const pair = (u: number, l: number) => `Above the kink ${u.toFixed(2)}; below the kink ${l.toFixed(2)}`;
    const dp2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;
    for (const s of SEEDS) {
      const q = build('kinked-elasticities', s);
      const [p1, p0, p2] = col(q, 0) as [number, number, number];
      const [q1, q0, q2] = col(q, 1) as [number, number, number];
      const up = (q0 - q1) / q0 / ((p1 - p0) / p0);
      const down = (q2 - q0) / q0 / ((p0 - p2) / p0);
      expect(up).toBeGreaterThan(1);
      expect(down).toBeLessThan(1);
      const newUp = (q0 - q1) / q1 / ((p1 - p0) / p1);
      const newDown = (q2 - q0) / q2 / ((p0 - p2) / p2);
      checkText(q, pair(dp2(up), dp2(down)), {
        'Swapped the two segments.': pair(dp2(down), dp2(up)),
        'Measured the changes from the new price and quantity.': pair(dp2(newUp), dp2(newDown)),
        'Divided the price change by the quantity change.': pair(dp2(1 / up), dp2(1 / down)),
      });
      seen.add(Math.round(((p1 - p0) / p0) * 100));
      seen.add(`cut ${Math.round(((p0 - p2) / p0) * 100)}`);
    }
    expectAll(seen, [5, 10, 'cut 5', 'cut 10']);
  });

  it('kinked-cost-change: same best price at both costs, on a schedule that really is kinked', () => {
    for (const s of SEEDS) {
      const q = build('kinked-cost-change', s);
      const [c1, c2] = rupeesIn(q.prompt.text) as [number, number];
      const [hi, mid, lo] = col(q, 0) as [number, number, number];
      const [qh, qm, ql] = col(q, 1) as [number, number, number];
      expect(hi).toBeGreaterThan(mid);
      expect(lo).toBeLessThan(mid);
      expect((qm - qh) / qm / ((hi - mid) / mid), `${q.id} upper segment`).toBeGreaterThan(1);
      expect((ql - qm) / qm / ((mid - lo) / mid), `${q.id} lower segment`).toBeLessThan(1);
      const prices = [hi, mid, lo];
      const sales = [qh, qm, ql];
      for (const c of [c1, c2]) {
        const profit = prices.map((p, i) => (p - c) * at(sales, i));
        expect(argMax(profit)).toBe(1);
        expect(sole(profit, at(profit, 1))).toBe(true);
        expect(lo, `${q.id}: a price below cost`).toBeGreaterThan(c);
      }
      const t = (a: number, b: number) => (a === b ? `₹ ${a} both before and after` : `₹ ${a} before and ₹ ${b} after`);
      checkText(q, t(mid, mid), {
        'Passed the rise in cost on in a higher price.': t(mid, hi),
        'Looked only at the margin per unit.': t(hi, hi),
        'Looked only at the units sold.': t(lo, lo),
        'Cut the price to win extra sales when the margin narrowed.': t(mid, lo),
      });
    }
  });

  it('cartel-quota-profit: the best joint profit, the quota share and every slip', () => {
    const seen = new Set<unknown>();
    for (const s of SEEDS) {
      const q = build('cartel-quota-profit', s);
      const quotas = [...q.prompt.text.matchAll(/([A-Z][a-z]+ Chemicals) (\d+)%/g)].map((m) => [m[1] as string, Number(m[2])] as const);
      const member = /What is the profit of (.+)\?$/.exec(q.prompt.text)?.[1] ?? '';
      const share = quotas.find(([m]) => m === member)?.[1] as number;
      expect(quotas.reduce((sum, [, x]) => sum + x, 0)).toBe(100);
      const cost = rupeesIn(q.prompt.text)[0] as number;
      const prices = col(q, 0);
      const demand = col(q, 1);
      demand.forEach((d) => expect(d).toBeGreaterThan(0));
      const joint = prices.map((p, i) => (p - cost) * at(demand, i));
      const revenue = prices.map((p, i) => p * at(demand, i));
      const b = argMax(joint);
      expect(sole(joint, at(joint, b))).toBe(true);
      expect(b).toBeGreaterThan(0);
      expect(b).toBeLessThan(5);
      expect(argMax(revenue)).not.toBe(b);
      const j = at(joint, b);
      check(
        q,
        (j * share) / 100,
        {
          'Shared the joint profit equally among the members.': j / quotas.length,
          'Chose the price with the highest total revenue.': (at(joint, argMax(revenue)) * share) / 100,
          'Left out the cost per unit.': (at(revenue, b) * share) / 100,
          'Gave the whole cartel’s profit.': j,
          'Chose the lowest price, to sell the most.': (at(joint, 0) * share) / 100,
        },
        true,
      );
      seen.add(quotas.length);
      seen.add(q.conventions.some((c) => c.includes('nearest rupee')) ? 'rounded' : 'exact');
    }
    expectAll(seen, [3, 4, 'rounded', 'exact']);
  });

  it('fringe-sales: every row leaves the leader something to sell', () => {
    for (const s of SEEDS) {
      const q = build('fringe-sales', s);
      const price = rupeesIn(q.prompt.text)[0] as number;
      const prices = col(q, 0);
      const market = col(q, 1);
      const fringe = col(q, 2);
      market.forEach((d, i) => expect(d, `${q.id} row ${i}: fringe supply above market demand`).toBeGreaterThan(at(fringe, i)));
      const r = prices.indexOf(price);
      expect(r).toBeGreaterThan(0);
      expect(r).toBeLessThan(4);
      check(q, at(market, r) - at(fringe, r), {
        'Gave the whole market demand as the leader’s sales.': at(market, r),
        'Gave the small firms’ supply.': at(fringe, r),
        'Added the small firms’ supply to market demand.': at(market, r) + at(fringe, r),
        'Read the row for the next higher price.': at(market, r + 1) - at(fringe, r + 1),
        'Read the row for the next lower price.': at(market, r - 1) - at(fringe, r - 1),
      });
    }
  });

  it('leader-best-price: one best price inside the table', () => {
    for (const s of SEEDS) {
      const q = build('leader-best-price', s);
      const cost = rupeesIn(q.prompt.text)[0] as number;
      const prices = col(q, 0);
      const market = col(q, 1);
      const fringe = col(q, 2);
      const left = market.map((d, i) => d - at(fringe, i));
      left.forEach((l) => expect(l).toBeGreaterThan(0));
      prices.forEach((p) => expect(p).toBeGreaterThan(cost));
      const profit = left.map((l, i) => l * (at(prices, i) - cost));
      const revenue = left.map((l, i) => l * at(prices, i));
      const b = argMax(profit);
      expect(sole(profit, at(profit, b))).toBe(true);
      expect(b).toBeGreaterThan(0);
      expect(b).toBeLessThan(4);
      const p = at(prices, b);
      check(q, at(profit, b), {
        'Counted the whole market as the leader’s sales.': at(market, b) * (p - cost),
        'Left out the cost per unit.': at(left, b) * p,
        'Used the small firms’ supply as the leader’s sales.': at(fringe, b) * (p - cost),
        'Chose the price with the highest revenue for the leader.': at(profit, argMax(revenue)),
        'Chose the highest price in the table.': at(profit, 4),
        'Chose the lowest price in the table.': at(profit, 0),
      });
    }
  });
});

describe('E11 probe: games', () => {
  const game = (q: McqQuestion) => {
    const t = q.prompt.tables?.[0];
    const rows = t?.rows ?? [];
    const firmA = (t?.head[0] ?? '').replace(' chooses', '');
    const firmB = (t?.head[1] ?? '').replace(' chooses', '');
    const a = [n(rows[0]?.[2]), n(rows[1]?.[2]), n(rows[2]?.[2]), n(rows[3]?.[2])] as [number, number, number, number];
    const b = [n(rows[0]?.[3]), n(rows[1]?.[3]), n(rows[2]?.[3]), n(rows[3]?.[3])] as [number, number, number, number];
    const text = (r: number) => `${firmA}: ${rows[r]?.[0]}; ${firmB}: ${rows[r]?.[1]}`;
    // Rows run (0,0), (0,1), (1,0), (1,1); `other*` is the row a firm reaches by changing alone.
    const otherA = (r: number) => (r + 2) % 4;
    const otherB = (r: number) => r + (r % 2 === 0 ? 1 : -1);
    const nash = [0, 1, 2, 3].filter((r) => at(a, r) > at(a, otherA(r)) && at(b, r) > at(b, otherB(r)));
    const domA = at(a, 0) > at(a, 2) && at(a, 1) > at(a, 3) ? 0 : at(a, 2) > at(a, 0) && at(a, 3) > at(a, 1) ? 1 : null;
    const domB = at(b, 0) > at(b, 1) && at(b, 2) > at(b, 3) ? 0 : at(b, 1) > at(b, 0) && at(b, 3) > at(b, 2) ? 1 : null;
    return { a, b, text, nash, domA, domB, firmA, firmB };
  };

  it('nash-in-table: a true prisoners’ dilemma with one equilibrium', () => {
    for (const s of SEEDS) {
      const q = build('nash-in-table', s);
      const g = game(q);
      expect(g.nash).toEqual([3]);
      expect(g.domA).toBe(1);
      expect(g.domB).toBe(1);
      expect(at(g.a, 0)).toBeGreaterThan(at(g.a, 3));
      expect(at(g.b, 0)).toBeGreaterThan(at(g.b, 3));
      const joint = g.a.map((x, i) => x + at(g.b, i));
      expect(argMax(joint)).toBe(0);
      expect(sole(joint, at(joint, 0))).toBe(true);
      checkText(q, g.text(3), {
        'Picked the outcome with the highest joint profit.': g.text(argMax(joint)),
        [`Picked the outcome that is best for ${g.firmA}.`]: g.text(argMax(g.a)),
        [`Picked the outcome that is best for ${g.firmB}.`]: g.text(argMax(g.b)),
      });
    }
  });

  it('one-dominant-strategy: only the first firm has one, and the outcome is unique', () => {
    const seen = new Set<unknown>();
    for (const s of SEEDS) {
      const q = build('one-dominant-strategy', s);
      const g = game(q);
      expect(g.nash.length).toBe(1);
      expect(g.domA).not.toBeNull();
      expect(g.domB).toBeNull();
      const r = g.nash[0] as number;
      expect(r >> 1).toBe(g.domA);
      const notY = r + (r % 2 === 0 ? 1 : -1);
      const notX = (r + 2) % 4;
      const both = (notY + 2) % 4;
      expect(answer(q)).toBe(g.text(r));
      expect(new Set(q.options.map((o) => o.text))).toEqual(new Set([g.text(r), g.text(notY), g.text(notX), g.text(both)]));
      const key = q.errors.find((e) => e.key === true);
      expect(opt(q, key?.value ?? '')).toBe(g.text(notY));
      seen.add(q.prompt.tables?.[0]?.rows[0]?.[0]);
      seen.add(`dom ${g.domA}`);
      seen.add(`reply ${r % 2}`);
    }
    expectAll(seen, ['Keep price', 'Advertise', 'Launch new model', 'dom 0', 'dom 1', 'reply 0', 'reply 1']);
  });
});

describe('E11 probe: theory banks', () => {
  const statements: [string, { text: string; truth: boolean }[]][] = [
    ['market-compare', COMPARE_STATEMENTS],
    ['long-run-statements', LONG_RUN_STATEMENTS],
    ['oligopoly-statements', OLIGOPOLY_STATEMENTS],
    ['kinked-statements', KINKED_STATEMENTS],
    ['cartel-statements', CARTEL_STATEMENTS],
  ];

  it.each(statements)('%s serves every statement, under both asks, with one right option', (id, bank) => {
    const shown = new Set<string>();
    const asks = new Set<boolean>();
    for (const s of SEEDS) {
      const q = build(id, s);
      const askCorrect = q.prompt.text.endsWith('Which of these statements is correct?');
      asks.add(askCorrect);
      const truths = q.options.map((o) => bank.find((b) => b.text === o.text)?.truth);
      expect(truths.filter((t) => t === askCorrect).length).toBe(1);
      expect(bank.find((b) => b.text === answer(q))?.truth).toBe(askCorrect);
      expect(q.errors.filter((e) => e.key === true).length).toBe(1);
      q.options.forEach((o) => shown.add(o.text));
    }
    expect(asks.size).toBe(2);
    bank.forEach((b) => expect(shown.has(b.text), b.text).toBe(true));
  });

  const tfs: [string, { text: string; truth: boolean }[]][] = [
    ['tf-features', FEATURE_TF],
    ['tf-oligopoly', OLIGOPOLY_TF],
  ];

  it.each(tfs)('%s serves every statement with its own verdict', (id, bank) => {
    const shown = new Set<string>();
    const t = templates.find((x) => x.id === `E11.${id}`);
    if (!t) throw new Error(id);
    for (const s of SEEDS) {
      const q = buildQuestion(t, s).question as TfQuestion;
      const text = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      expect(bank.find((b) => b.text === text)?.truth, text).toBe(q.answer);
      shown.add(text);
    }
    bank.forEach((b) => expect(shown.has(b.text), b.text).toBe(true));
  });

  it('every bank option of every word template is distinct, and the key is shown', () => {
    for (const id of ['feature-term', 'market-scene', 'selling-or-production-cost', 'oligopoly-type', 'other-market-form', 'oligopoly-model', 'leader-kind']) {
      const prompts = new Set<boolean>();
      for (const s of SEEDS) {
        const q = build(id, s);
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        expect(q.errors.filter((e) => e.key === true).length).toBe(1);
        prompts.add(q.prompt.text.startsWith('“'));
      }
      if (['feature-term', 'oligopoly-type', 'other-market-form', 'oligopoly-model'].includes(id)) expect(prompts.size).toBe(2);
    }
  });

  it('the plan’s game-theory words and the chapter’s number of sellers are taught', () => {
    const text = JSON.stringify([pack.lesson, pack.cards]);
    for (const word of ['two to ten', 'Nash', 'dominant strategy', 'relatively elastic', 'highly elastic']) expect(text.toLowerCase()).toContain(word.toLowerCase());
    expect(text).not.toContain('fairly elastic');
  });
});

describe('E11 probe: the answer’s place among the options', () => {
  it('short-run-loss: with total revenue no longer offered, the answer is not always the smallest', () => {
    let mid = 0;
    const range = Array.from({ length: 301 }, (_, i) => 1000 + i);
    for (const s of range) {
      const q = build('short-run-loss', s);
      const vs = q.options.map((o) => n(o.text));
      const a = n(answer(q));
      if (a !== Math.min(...vs) && a !== Math.max(...vs)) mid++;
      expect(q.errors.some((e) => e.mistake === 'Gave the total revenue.')).toBe(false);
    }
    expect(mid / range.length).toBeGreaterThanOrEqual(0.25);
  });
});
