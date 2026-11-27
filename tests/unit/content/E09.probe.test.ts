/**
 * Examiner probe for E09. Answers and slips are recomputed from the printed question alone (prompt
 * text and tables) with plain arithmetic written here, for seeds 1000 to 1300 of every figure
 * template. Each test records the branches a template took and fails if one never appears. It also
 * holds the rulings on ties: a row with the same profit as the answer is never offered as a wrong
 * option, a shown slip is exact (never rounded), and no question sets the price at the lowest AVC.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E09';
import { pack } from '@/content/E/E09.pack';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === `E09.${id}`);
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
const col = (q: McqQuestion, c: number, t = 0) => (q.prompt.tables?.[t]?.rows ?? []).map((r) => n(r[c]));
const dpOf = (s: string) => (/\d\.(\d+)/.exec(s)?.[1] ?? '').length;
const near = (text: string, value: number) => Number.isFinite(value) && Math.abs(n(text) - value) <= 0.5 * 10 ** -dpOf(text) + 1e-9;
/** The option shows the slip exactly, not rounded. */
const exact = (text: string, value: number) => Number.isFinite(value) && Math.abs(n(text) - value) < 1e-9;

/** Answer and every wrong option against the named slips (mistake text → value). */
function check(q: McqQuestion, expected: number, slips: Record<string, number>, show = near) {
  expect(show(answer(q), expected), `${q.id} answer ${answer(q)} vs ${expected}`).toBe(true);
  expect(q.options.length).toBe(4);
  for (const e of q.errors ?? []) {
    const v = slips[e.mistake];
    expect(v, `${q.id}: unknown mistake ${e.mistake}`).toBeDefined();
    expect(show(opt(q, e.value), v as number), `${q.id}: ${e.mistake} shows ${opt(q, e.value)}, slip gives ${v}`).toBe(true);
  }
  expect((q.errors ?? []).filter((e) => e.key === true).length).toBe(1);
}

function table(q: McqQuestion, t = 0) {
  const outputs = col(q, 0, t);
  const totals = col(q, 1, t);
  const fc = totals[0] as number;
  const qs = outputs.slice(1);
  const tc = totals.slice(1);
  const mc = qs.map((x, i) => ((tc[i] as number) - (i === 0 ? fc : (tc[i - 1] as number))) / (x - (i === 0 ? 0 : (qs[i - 1] as number))));
  return { fc, q: qs, tc, mc };
}
const profitsAt = (t: ReturnType<typeof table>, p: number) => t.q.map((x, i) => p * x - (t.tc[i] as number));
const best = (t: ReturnType<typeof table>, p: number) => Math.max(...profitsAt(t, p));
const expectAll = (seen: Set<unknown>, all: unknown[]) => all.forEach((b) => expect(seen.has(b), `branch ${String(b)} never appeared`).toBe(true));

describe('E09 probe: counts', () => {
  it('meets the Paper 4 minimums', () => {
    expect(templates.every((t) => t.kind === 'mcq')).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length).toBeGreaterThanOrEqual(6);
    expect(new Set(templates.map((t) => t.conceptId)).size).toBe(pack.concepts.length);
  });
});

describe('E09 probe: figures', () => {
  it('marginal-revenue-of-price-taker', () => {
    const ds = new Set<number>();
    for (const s of SEEDS) {
      const q = build('marginal-revenue-of-price-taker', s);
      const [q1, q2] = col(q, 0) as [number, number];
      const [r1, r2] = col(q, 1) as [number, number];
      const d = q2 - q1;
      const mr = (r2 - r1) / d;
      ds.add(d);
      expect(r1 / q1).toBeCloseTo(r2 / q2, 9);
      check(q, mr, { 'Gave the whole change in total revenue.': r2 - r1, 'Halved the price, as if the price fell with each extra unit sold.': mr / 2, 'Divided the price by the extra units.': mr / d }, exact);
    }
    expectAll(ds, [3, 4, 5, 6]);
  });

  it('price-from-market-schedule', () => {
    const places = new Set<number>();
    for (const s of SEEDS) {
      const q = build('price-from-market-schedule', s);
      const prices = col(q, 0);
      const d = col(q, 1);
      const su = col(q, 2);
      const i = d.findIndex((x, r) => x === su[r]);
      places.add(i);
      expect(d.filter((x, r) => x === su[r]).length).toBe(1);
      check(q, prices[i] as number, {
        'Chose a higher price, at which market supply exceeds demand.': prices[i + 1] as number,
        'Chose a lower price, at which market demand exceeds supply.': prices[i - 1] as number,
        'Took the lowest price, thinking a small firm must undercut the market.': prices[0] as number,
        'Took the highest price in the schedule.': prices[4] as number,
      }, exact);
    }
    expectAll(places, [1, 2, 3]);
  });

  it('output-from-mc-table: the tied row above is never offered', () => {
    const rows = new Set<number>();
    for (const s of SEEDS) {
      const q = build('output-from-mc-table', s);
      const outputs = col(q, 0);
      const mc = col(q, 1);
      const price = rupeesIn(q.prompt.text)[0] as number;
      const low = mc.indexOf(Math.min(...mc));
      const j = mc.findIndex((m, i) => i > low && m === price);
      rows.add(j);
      expect(j).toBeGreaterThan(low + 1);
      const step = (outputs[1] as number) - (outputs[0] as number);
      const tvc = mc.map((_, i) => mc.slice(0, i + 1).reduce((a, m) => a + m * step, 0));
      const avc = tvc.map((v, i) => v / (outputs[i] as number));
      expect(price).toBeGreaterThan(Math.min(...avc));
      check(q, outputs[j] as number, {
        'Chose the output with the lowest marginal cost.': outputs[low] as number,
        'Chose the largest output because every unit sells at the same price.': outputs[6] as number,
        'Went one row past MR = MC.': outputs[j + 1] as number,
        'Stopped at the first row.': outputs[0] as number,
      }, exact);
      expect(q.options.some((o) => n(o.text) === outputs[j - 1])).toBe(false);
    }
    expectAll(rows, [4, 5]);
  });

  it('mc-cuts-price-twice: only the rising match wins, and no tied row is offered', () => {
    for (const s of SEEDS) {
      const q = build('mc-cuts-price-twice', s);
      const t = table(q);
      const price = rupeesIn(q.prompt.text)[0] as number;
      const matches = t.mc.flatMap((m, i) => (m === price ? [i] : []));
      expect(matches.length).toBe(2);
      const [first, second] = matches as [number, number];
      expect(t.mc[first] as number).toBeLessThan(t.mc[first - 1] as number);
      expect(t.mc[second] as number).toBeGreaterThan(t.mc[second - 1] as number);
      const gains = profitsAt(t, price);
      expect(gains[second]).toBe(Math.max(...gains));
      const low = t.mc.indexOf(Math.min(...t.mc));
      expect(price).toBeGreaterThan(Math.min(...t.mc.map((_, i) => ((t.tc[i] as number) - t.fc) / (t.q[i] as number))));
      check(q, t.q[second] as number, {
        'Stopped at the first output where MC equals the price.': t.q[first] as number,
        'Chose the output with the lowest marginal cost.': t.q[low] as number,
        'Chose the largest output.': t.q[6] as number,
        'Stopped at the first row.': t.q[0] as number,
      }, exact);
      expect(q.options.some((o) => n(o.text) === t.q[second - 1])).toBe(false);
    }
  });

  it('profit-or-loss-at-equilibrium', () => {
    const sides = new Set<boolean>();
    for (const s of SEEDS) {
      const q = build('profit-or-loss-at-equilibrium', s);
      const [p, atc, avc] = col(q, 1) as [number, number, number];
      const units = n(q.prompt.text);
      const gain = p > atc;
      sides.add(gain);
      expect(p).toBeGreaterThan(avc);
      const size = Math.abs(p - atc) * units;
      expect(answer(q)).toBe(`${gain ? 'Supernormal profit' : 'Loss'} of ₹ ${size.toLocaleString('en-IN')}`);
      const slip = q.errors?.find((e) => e.mistake === 'Compared the price with average variable cost.');
      if (slip) expect(n(opt(q, slip.value).replace(/^[^₹]*/, ''))).toBe((p - avc) * units);
    }
    expectAll(sides, [true, false]);
  });

  it('maximum-profit-from-tc-table', () => {
    for (const s of SEEDS) {
      const q = build('maximum-profit-from-tc-table', s);
      const t = table(q);
      const price = rupeesIn(q.prompt.text)[0] as number;
      const gains = profitsAt(t, price);
      const top = Math.max(...gains);
      const j = gains.lastIndexOf(top);
      expect(t.mc[j]).toBe(price);
      const atc = t.tc.map((c, i) => c / (t.q[i] as number));
      check(q, top, {
        'Left out fixed cost.': top + t.fc,
        'Worked out profit at the output with the lowest average total cost.': gains[atc.indexOf(Math.min(...atc))] as number,
        'Gave total revenue as the profit.': price * (t.q[j] as number),
        'Gave total cost as the profit.': t.tc[j] as number,
        'Worked out profit at the largest output.': gains[6] as number,
      }, exact);
    }
  });

  it('price-for-normal-profit: rates and outputs avoid a published example', () => {
    const rates = new Set<number>();
    for (const s of SEEDS) {
      const q = build('price-for-normal-profit', s);
      const [output, paid, k, r, rent] = col(q, 1) as [number, number, number, number, number];
      rates.add(r);
      expect(output).not.toBe(1000);
      const ret = (k * r) / 100;
      check(q, (paid + ret + rent) / output, {
        'Counted only the costs paid to outsiders.': paid / output,
        'Left out the return on own capital.': (paid + rent) / output,
        'Left out the rent of the firm’s own shed.': (paid + ret) / output,
        'Added the whole of the capital instead of its return.': (paid + k + rent) / output,
      });
    }
    expectAll(rates, [8, 9, 12]);
  });

  it('profit-from-market-and-cost-tables', () => {
    for (const s of SEEDS) {
      const q = build('profit-from-market-and-cost-tables', s);
      const prices = col(q, 0);
      const d = col(q, 1);
      const su = col(q, 2);
      const i = d.findIndex((x, r) => x === su[r]);
      const t = table(q, 1);
      const price = prices[i] as number;
      const top = best(t, price);
      const j = profitsAt(t, price).lastIndexOf(top);
      check(q, top, {
        'Used the next price up, where market supply exceeds demand.': best(t, prices[i + 1] as number),
        'Left out fixed cost.': top + t.fc,
        'Used the next price down, where market demand exceeds supply.': best(t, prices[i - 1] as number),
        'Gave total revenue as the profit.': price * (t.q[j] as number),
        'Produced the next output, where marginal cost is above the price.': profitsAt(t, price)[j + 1] as number,
      }, exact);
    }
  });

  it('shut-down-price-from-table', () => {
    for (const s of SEEDS) {
      const q = build('shut-down-price-from-table', s);
      const t = table(q);
      const avc = t.tc.map((c, i) => (c - t.fc) / (t.q[i] as number));
      const atc = t.tc.map((c, i) => c / (t.q[i] as number));
      check(q, Math.min(...avc), {
        'Used the lowest average total cost.': Math.min(...atc),
        'Used the lowest marginal cost.': Math.min(...t.mc),
        'Used average variable cost at the largest output.': avc[6] as number,
        'Used average variable cost at the first output.': avc[0] as number,
      });
    }
  });

  it('loss-after-best-choice: both choices', () => {
    const sides = new Set<boolean>();
    for (const s of SEEDS) {
      const q = build('loss-after-best-choice', s);
      const [p, output, avc, fc] = col(q, 1) as [number, number, number, number];
      const open = p > avc;
      sides.add(open);
      const c = Math.abs(p - avc) * output;
      expect(fc).toBeGreaterThan(c);
      check(q, open ? fc - c : fc, open
        ? { 'Shut down although the price covers average variable cost.': fc, 'Added the margin over AVC to fixed cost.': fc + c, 'Gave the margin over AVC as the loss.': c }
        : { 'Kept producing although the price is below average variable cost.': fc + c, 'Took the shortfall below AVC away from fixed cost.': fc - c, 'Gave only the shortfall below AVC as the loss.': c }, exact);
    }
    expectAll(sides, [true, false]);
  });

  it('supply-from-mc-function: every shown slip is exact, and a slope of 1 is not printed', () => {
    const slopes = new Set<number>();
    for (const s of SEEDS) {
      const q = build('supply-from-mc-function', s);
      const [a, b, p] = col(q, 1) as [number, number, number];
      slopes.add(b);
      expect(q.prompt.text).toContain(b === 1 ? `MC = ${a} + q,` : `MC = ${a} + ${b}q,`);
      const supply = (p - a) / b;
      // Linear MC gives AVC = a + (b/2)q, so price = AVC doubles the output.
      check(q, supply, {
        'Forgot the starting level of marginal cost.': p / b,
        'Set the price equal to average variable cost.': (p - a) / (b / 2),
        'Added the starting level instead of taking it away.': (p + a) / b,
        'Multiplied by the slope instead of dividing.': (p - a) * b,
        'Divided the price by the slope before taking off the starting level.': p / b - a,
      }, exact);
    }
    expectAll(slopes, [1, 2, 4, 5]);
  });

  it('supply-at-three-prices', () => {
    for (const s of SEEDS) {
      const q = build('supply-at-three-prices', s);
      const outputs = col(q, 0);
      const mc = col(q, 1);
      const avc = col(q, 2);
      const atc = col(q, 3);
      const [p1, p2, p3] = rupeesIn(q.prompt.text) as [number, number, number];
      const low = mc.indexOf(Math.min(...mc));
      const floor = Math.min(...avc);
      expect(p1).toBeLessThan(floor);
      expect(p2).toBeGreaterThan(floor);
      expect(p2).toBeLessThan(Math.min(...atc));
      expect(p3).toBeGreaterThan(Math.min(...atc));
      const rowOf = (p: number) => outputs[mc.findIndex((m, i) => i > low && m === p)] as number;
      const nums = [...answer(q).matchAll(/([\d,]+) \w+ at/g)].map((m) => n(m[1]));
      expect(nums).toEqual([0, rowOf(p2), rowOf(p3)]);
    }
  });

  it('long-run-price-from-lac: the price falls to the lowest LAC', () => {
    for (const s of SEEDS) {
      const q = build('long-run-price-from-lac', s);
      const outputs = col(q, 0);
      const lac = col(q, 1);
      const current = rupeesIn(q.prompt.text)[0] as number;
      const low = Math.min(...lac);
      expect(current).toBeGreaterThan(low);
      expect(rupeesIn(answer(q))[0]).toBe(low);
      expect(answer(q)).toContain(`; ${(outputs[lac.indexOf(low)] as number).toLocaleString('en-IN')} `);
    }
  });

  it('number-of-firms-in-long-run', () => {
    for (const s of SEEDS) {
      const q = build('number-of-firms-in-long-run', s);
      const outputs = col(q, 0);
      const lac = col(q, 1);
      const [a, b] = col(q, 1, 1) as [number, number];
      const current = rupeesIn(q.prompt.text)[0] as number;
      const low = Math.min(...lac);
      const qStar = outputs[lac.indexOf(low)] as number;
      expect(current).toBeGreaterThan(low);
      check(q, (a - b * low) / qStar, {
        'Used the current price instead of the long-run price.': (a - b * current) / qStar,
        'Took the quantity demanded at a price of zero.': a / qStar,
        'Divided by the smallest output in the table.': (a - b * low) / (outputs[0] as number),
        'Divided by the largest output in the table.': (a - b * low) / (outputs[3] as number),
      }, exact);
    }
  });

  it('which-firm-is-in-long-run-equilibrium', () => {
    for (const s of SEEDS) {
      const q = build('which-firm-is-in-long-run-equilibrium', s);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const hits = rows.filter((r) => n(r[1]) === n(r[2]) && n(r[2]) === n(r[3]));
      expect(hits.length).toBe(1);
      expect(answer(q)).toBe(hits[0]?.[0]);
    }
  });
});

describe('E09 probe: words', () => {
  it('price-against-costs: the right verdict, and never a price at the lowest AVC', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('price-against-costs', s);
      const [p, avc, atc] = col(q, 1) as [number, number, number];
      expect(p).not.toBe(avc);
      const want = p < avc ? 'Shut down' : p < atc ? 'Keep producing at a loss' : p === atc ? 'Keep producing and earn normal' : 'Keep producing and earn supernormal';
      seen.add(want);
      expect(answer(q).startsWith(want)).toBe(true);
    }
    expect(seen.size).toBe(4);
  });

  it('entry-exit-adjustment: the direction follows the gap', () => {
    const sides = new Set<boolean>();
    for (const s of SEEDS) {
      const q = build('entry-exit-adjustment', s);
      const [price, low] = rupeesIn(q.prompt.text) as [number, number];
      sides.add(price > low);
      expect(answer(q).startsWith(price > low ? 'New firms enter' : 'Firms leave')).toBe(true);
      expect(rupeesIn(answer(q))[0]).toBe(low);
    }
    expectAll(sides, [true, false]);
  });

  it('pure-or-perfect-competition: no answer rests on a condition of pure competition', () => {
    for (const s of SEEDS) {
      const q = build('pure-or-perfect-competition', s);
      expect(answer(q)).toMatch(/perfect knowledge|Very low costs|Factors of production/);
      for (const e of q.errors ?? []) expect(opt(q, e.value)).toMatch(/identical good|large number|free to enter/);
    }
  });

  it('every other word template offers four distinct options and a key slip', () => {
    const ids = ['feature-of-perfect-competition', 'closest-real-market', 'firm-demand-curve', 'equilibrium-conditions', 'long-run-condition', 'price-taker-reason', 'which-part-is-supply'];
    for (const id of ids) {
      for (const s of SEEDS) {
        const q = build(id, s);
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        expect(q.errors?.filter((e) => e.key === true).length).toBe(1);
      }
    }
  });
});

describe('E09 probe: the pack', () => {
  const story = { fc: 6000, mc: [3000, 2000, 1500, 1800, 2500, 3500, 5000] };
  const tc = story.mc.map((_, i) => story.fc + story.mc.slice(0, i + 1).reduce((a, m) => a + m * 10, 0));

  it('lesson check 1 offers no output that ties with the answer', () => {
    const check1 = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question as McqQuestion] : []))[0] as McqQuestion;
    const profit = (q: number) => 2500 * q - (tc[q / 10 - 1] as number);
    const right = n(answer(check1));
    expect(right).toBe(50);
    for (const o of check1.options) {
      if (o.id !== check1.answer) expect(profit(n(o.text))).toBeLessThan(profit(right));
    }
  });

  it('hand-written questions 5 and 9 recompute', () => {
    const hw = (k: number) => pack.handwritten[k - 1] as McqQuestion;
    const q5 = hw(5);
    const paid = 1000000;
    const ret = (1250000 * 8) / 100;
    expect(n(answer(q5))).toBe((paid + ret) / 2500);
    expect(q5.options.map((o) => n(o.text))).toEqual([paid / 2500, (paid * 1.08) / 2500, (paid + ret) / 2500, (paid + 1250000) / 2500]);
    const q9 = hw(9);
    expect(n(answer(q9))).toBe(60000 / 500);
    expect(q9.options.map((o) => n(o.text))).toEqual([45000 / 500, 52500 / 500, 60000 / 500, 60000 / 750]);
  });
});

describe('E09 probe: the answer’s place among the options', () => {
  const middle = (q: McqQuestion) => {
    const vs = q.options.map((o) => n(o.text));
    const a = n(answer(q));
    return a !== Math.min(...vs) && a !== Math.max(...vs);
  };
  const shownSlip = (q: McqQuestion, mistake: string) => {
    const e = q.errors.find((x) => x.mistake === mistake);
    return e === undefined ? undefined : opt(q, e.value);
  };

  it('supply-from-mc-function: dividing first is exact, and the answer is not always the smallest', () => {
    let mid = 0;
    let drawn = 0;
    for (const s of SEEDS) {
      const q = build('supply-from-mc-function', s);
      if (middle(q)) mid++;
      const [a, b, p] = col(q, 1) as [number, number, number];
      const text = shownSlip(q, 'Divided the price by the slope before taking off the starting level.');
      if (text !== undefined) {
        drawn++;
        expect(exact(text, p / b - a)).toBe(true);
      }
    }
    expect(mid / SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect(drawn).toBeGreaterThan(0);
  });

  it('profit-from-market-and-cost-tables: the next output is exact, and the answer is not always the smallest', () => {
    let mid = 0;
    let drawn = 0;
    for (const s of SEEDS) {
      const q = build('profit-from-market-and-cost-tables', s);
      if (middle(q)) mid++;
      const i = col(q, 1).findIndex((x, r) => x === col(q, 2)[r]);
      const t = table(q, 1);
      const price = col(q, 0)[i] as number;
      const j = profitsAt(t, price).lastIndexOf(best(t, price));
      const text = shownSlip(q, 'Produced the next output, where marginal cost is above the price.');
      if (text !== undefined) {
        drawn++;
        expect(exact(text, profitsAt(t, price)[j + 1] as number)).toBe(true);
      }
    }
    expect(mid / SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect(drawn).toBeGreaterThan(0);
  });
});
