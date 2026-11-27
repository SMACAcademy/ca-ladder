/**
 * E09 templates worked from figures: marginal revenue of a price taker (c2), the market price (c2),
 * equilibrium output (c3), profit (c4), the shut-down price and the loss after the best choice (c5),
 * the firm's supply (c6) and the long-run price and number of firms (c7). Wrong options are the
 * exact results of named slips. Each verify reworks the answer from the printed tables alone.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  GOODS,
  LONG_RUN,
  MC_PER_UNIT,
  MR_EQUALS_MC,
  PRICE_TAKER,
  RUPEE2_FIGURE,
  RUPEE_FIGURE,
  TC_COMPLETE,
  TWO_DP,
  amount,
  amountsIn,
  answerText,
  closeTo,
  columnOf,
  count,
  equilibriumIndex,
  err,
  figureMcq,
  firm,
  indexOfMin,
  mcqMeta,
  profits,
  roundedAs,
  rowsOf,
  rupees,
  rupees2,
  schedule,
  shows,
  textMcq,
  twiceSchedule,
  unitsFigure,
  withRetries,
  type Good,
  type McqBody,
  type Schedule,
} from './E09.shared';

const at = <T,>(xs: readonly T[], i: number) => xs[i] as T;

/** Output and total cost, with the zero-output row that gives the fixed cost. */
const totalCostTable = (s: Schedule, good: Good) =>
  table([`Output (${good.units})`, 'Total cost'], [['0', rupees(s.fc)], ...s.q.map((q, i) => [count(q), rupees(at(s.tc, i))])]);

/** Reads a printed output-and-total-cost table back into outputs, total costs and fixed cost. */
function readCostTable(q: McqQuestion, t = 0) {
  const outputs = columnOf(q, 0, t);
  const totals = columnOf(q, 1, t);
  const fc = at(totals, 0);
  return { fc, q: outputs.slice(1), tc: totals.slice(1) };
}

/** Marginal cost per unit of each step of a read-back table. */
function marginals(c: { fc: number; q: number[]; tc: number[] }) {
  return c.q.map((x, i) => (at(c.tc, i) - (i === 0 ? c.fc : at(c.tc, i - 1))) / (x - (i === 0 ? 0 : at(c.q, i - 1))));
}

/** A row of the rising stretch whose marginal cost is above minimum AVC, so the firm stays open. */
function risingRow(rng: Rng, s: Schedule, lastRow = 5): number | null {
  const low = indexOfMin(s.mc);
  const floor = Math.min(...s.avc);
  const rows = s.mc.flatMap((m, i) => (i > low && i <= lastRow && m > floor ? [i] : []));
  return rows.length === 0 ? null : rng.pick(rows);
}

// ---------------------------------------------------------------- c2: marginal revenue

export const marginalRevenueTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-revenue-of-price-taker', 'c2', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.pick([120, 180, 240, 360, 480, 600, 720, 840]);
    const q1 = rng.step(100, 900, 50);
    const d = rng.pick([3, 4, 5, 6]);
    const q2 = q1 + d;
    return figureMcq(rng, {
      prompt: rich(`${firm(rng)} sells ${good.name} in a perfectly competitive market. Its total revenue at two levels of sales is shown below. What is its marginal revenue per ${good.unit}?`, [
        table([`Sales (${good.units})`, 'Total revenue'], [[count(q1), rupees(p * q1)], [count(q2), rupees(p * q2)]]),
      ]),
      conventions: [PRICE_TAKER],
      hints: ['Marginal revenue = change in total revenue ÷ change in units sold.', 'A price taker sells every unit at the same price.'],
      working: [
        { title: 'Change in total revenue', text: `${rupees(p * q2)} − ${rupees(p * q1)} = ${rupees(p * d)}` },
        { title: 'Marginal revenue', text: `${rupees(p * d)} ÷ ${d} = ${rupees(p)}` },
      ],
      explanation: `Each extra ${good.unit} adds its price to total revenue, so marginal revenue = average revenue = price = ${rupees(p)}.`,
      answer: p,
      errors: [
        err(p * d, 'Gave the whole change in total revenue.', `That is the revenue from all ${d} extra units; marginal revenue is per unit.`, true),
        err(p / 2, 'Halved the price, as if the price fell with each extra unit sold.', 'A price taker’s price does not fall as it sells more, so marginal revenue equals the price.'),
        err(p / d, 'Divided the price by the extra units.', 'The change in total revenue is what is divided by the extra units, not the price.'),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const [q1, q2] = columnOf(q, 0);
    const [r1, r2] = columnOf(q, 1);
    if (q1 === undefined || q2 === undefined || r1 === undefined || r2 === undefined) return false;
    return shows(q, r2 / q2) && closeTo(r1 / q1, r2 / q2);
  },
};

// ---------------------------------------------------------------- c2: the market sets the price

export const marketPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-from-market-schedule', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const base = rng.step(1000, 3000, 100);
    const gap = rng.pick([50, 100, 200]);
    const i = rng.int(1, 3);
    const e = rng.step(5000, 20000, 1000);
    const dStep = rng.pick([300, 400, 500, 600]);
    const sStep = rng.pick([300, 400, 500, 700]);
    const rows = [0, 1, 2, 3, 4].map((r) => ({ p: base + r * gap, d: e + (i - r) * dStep, s: e - (i - r) * sStep }));
    const name = firm(rng);
    const price = at(rows, i).p;
    const pick = (r: number) => at(rows, r).p;
    const up = at(rows, i + 1);
    const down = at(rows, i - 1);
    return figureMcq(rng, {
      prompt: rich(`The market schedule for ${good.name} is shown below. ${name} is one of thousands of small sellers of ${good.name}. At what price per ${good.unit} will ${name} sell?`, [
        table(
          [`Price per ${good.unit}`, `Market demand (${good.units})`, `Market supply (${good.units})`],
          rows.map((r) => [rupees(r.p), count(r.d), count(r.s)]),
        ),
      ]),
      conventions: ['The market is perfectly competitive.'],
      hints: ['The firm does not choose the price; the whole market sets it.', 'Find the row where market demand equals market supply.'],
      working: [{ title: 'Market equilibrium', text: `At ${rupees(price)}, demand = supply = ${count(e)} ${good.units}.` }],
      explanation: `The industry’s demand and supply settle the price at ${rupees(price)}, and each firm accepts it as given.`,
      answer: price,
      errors: [
        err(up.p, 'Chose a higher price, at which market supply exceeds demand.', `At ${rupees(up.p)} supply is ${count(up.s)} and demand only ${count(up.d)}, so the price is pushed down.`, true),
        err(down.p, 'Chose a lower price, at which market demand exceeds supply.', `At ${rupees(down.p)} demand is ${count(down.d)} and supply only ${count(down.s)}, so the price is pushed up.`),
        err(pick(0), 'Took the lowest price, thinking a small firm must undercut the market.', 'A firm can sell all it wants at the market price, so it has no reason to cut below it.'),
        err(pick(4), 'Took the highest price in the schedule.', 'A firm charging above the market price loses its buyers to other sellers of an identical good.'),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const row = rowsOf(q).find((r) => amount(r[1]) === amount(r[2]));
    return row !== undefined && shows(q, amount(row[0]));
  },
};

// ---------------------------------------------------------------- c3: output from marginal cost

export const outputFromMcTemplate: Template<McqQuestion> = {
  ...mcqMeta('output-from-mc-table', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = schedule(rng);
    const j = risingRow(rng, s);
    if (j === null) return null;
    const price = at(s.mc, j);
    const low = indexOfMin(s.mc);
    return figureMcq(rng, {
      prompt: rich(`${firm(rng)} sells ${good.name} at the market price of ${rupees(price)} per ${good.unit}. Its marginal cost at each level of output is shown below. What is its equilibrium output?`, [
        table([`Output (${good.units})`, `Marginal cost per ${good.unit}`], s.q.map((q, i) => [count(q), rupees(at(s.mc, i))])),
      ]),
      conventions: [PRICE_TAKER, MC_PER_UNIT, MR_EQUALS_MC, 'The price is above minimum average variable cost, so the firm stays open.'],
      hints: ['For a price taker, marginal revenue is the price.', 'Look for marginal cost equal to the price while marginal cost is rising.'],
      working: [
        { title: 'Marginal revenue', text: `MR = price = ${rupees(price)}` },
        { title: 'MR = MC', text: `MC = ${rupees(price)} at ${count(at(s.q, j))} ${good.units}, on the rising stretch of MC.` },
      ],
      explanation: `The firm expands while MR exceeds MC and stops at ${count(at(s.q, j))} ${good.units}, where MR = MC.`,
      answer: at(s.q, j),
      errors: [
        err(at(s.q, low), 'Chose the output with the lowest marginal cost.', 'Profit is highest where MC equals MR, not where MC is lowest: output beyond this point still adds more to revenue than to cost.', true),
        err(at(s.q, 6), 'Chose the largest output because every unit sells at the same price.', `The last units cost more than the ${rupees(price)} they earn, so they cut profit.`),
        err(at(s.q, j + 1), 'Went one row past MR = MC.', 'On that row MC is above MR, so the last step adds more to cost than to revenue.'),
        err(at(s.q, 0), 'Stopped at the first row.', 'Further output still adds more to revenue than to cost.'),
      ],
      format: unitsFigure(good.units),
    });
  }),
  verify(q) {
    const mc = columnOf(q, 1);
    const outputs = columnOf(q, 0);
    const price = amountsIn(q.prompt.text)[0] ?? NaN;
    const low = mc.indexOf(Math.min(...mc));
    const row = mc.findIndex((m, i) => i > low && m === price);
    return row !== -1 && shows(q, at(outputs, row));
  },
};

export const twoCrossingsTemplate: Template<McqQuestion> = {
  ...mcqMeta('mc-cuts-price-twice', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = twiceSchedule(rng);
    const price = at(s.mc, 1);
    if (at(s.mc, 5) !== price) return null;
    const low = indexOfMin(s.mc);
    return figureMcq(rng, {
      prompt: rich(`${firm(rng)} sells ${good.name} at the market price of ${rupees(price)} per ${good.unit}. Its total cost schedule is shown below. Marginal cost equals the price at two levels of output. What is the firm’s equilibrium output?`, [
        totalCostTable(s, good),
      ]),
      conventions: [PRICE_TAKER, TC_COMPLETE, 'Marginal cost is the change in total cost per unit over each step of output.', 'The price is above minimum average variable cost, so the firm stays open.'],
      hints: ['Work out marginal cost per unit for each step of output.', 'MC must cut MR from below: of the two outputs, choose the one where MC is rising.'],
      working: [
        { title: 'Marginal cost by step', text: s.mc.map((m) => rupees(m)).join(', ') },
        { title: 'Two matches', text: `MC = ${rupees(price)} at ${count(at(s.q, 1))} and at ${count(at(s.q, 5))} ${good.units}.` },
        { title: 'Second condition', text: `MC is falling at ${count(at(s.q, 1))} and rising at ${count(at(s.q, 5))}, so equilibrium is at ${count(at(s.q, 5))}.` },
      ],
      explanation: `Between the two matches each extra unit costs less than the ${rupees(price)} it earns, so the firm goes on to ${count(at(s.q, 5))} ${good.units}, where MC cuts MR from below.`,
      answer: at(s.q, 5),
      errors: [
        err(at(s.q, 1), 'Stopped at the first output where MC equals the price.', 'There MC cuts MR from above, so the second condition fails and the firm gains by producing more.', true),
        err(at(s.q, low), 'Chose the output with the lowest marginal cost.', 'Further units still earn more than they cost, so profit is not yet at its highest.'),
        err(at(s.q, 6), 'Chose the largest output.', 'The last step costs more than the price, so it cuts profit.'),
        err(at(s.q, 0), 'Stopped at the first row.', 'Further output adds more to revenue than to cost.'),
      ],
      format: unitsFigure(good.units),
    });
  }),
  verify(q) {
    const c = readCostTable(q);
    const price = amountsIn(q.prompt.text)[0] ?? NaN;
    const mc = marginals(c);
    const matches = mc.flatMap((m, i) => (m === price ? [i] : []));
    const rising = matches.filter((i) => i > 0 && at(mc, i) > at(mc, i - 1));
    const gains = c.q.map((x, i) => price * x - at(c.tc, i));
    return rising.length === 1 && shows(q, at(c.q, at(rising, 0))) && Math.max(...gains) === at(gains, at(rising, 0));
  },
};

// ---------------------------------------------------------------- c4: profit and loss

export const profitOrLossTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-or-loss-at-equilibrium', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const atc = rng.step(200, 900, 10);
    const avc = atc - rng.pick([40, 50, 60]);
    const m = rng.pick([5, 10, 15, 20, 25]);
    const gain = rng.bool();
    const p = gain ? atc + m : atc - m;
    const q = rng.pick([100, 200, 250, 400, 500, 800]);
    const size = m * q;
    const up = (p - avc) * q;
    const profit = (n: number) => `Supernormal profit of ${rupees(n)}`;
    const loss = (n: number) => `Loss of ${rupees(n)}`;
    return textMcq(rng, {
      prompt: rich(`${firm(rng)} is in short-run equilibrium, producing ${count(q)} ${good.units} of ${good.name}. Its figures per ${good.unit} at that output are shown below. What does it earn in total?`, [
        table(['Item', `Per ${good.unit}`], [['Price (average revenue)', rupees(p)], ['Average total cost', rupees(atc)], ['Average variable cost', rupees(avc)]]),
      ]),
      conventions: [PRICE_TAKER, 'Average total cost includes normal profit.'],
      hints: ['Compare average revenue with average total cost.', 'Multiply the gap by the output.'],
      working: [
        { title: 'Per unit', text: `${rupees(p)} − ${rupees(atc)} = ${gain ? '' : '−'}${rupees(m)}` },
        { title: 'In total', text: `${rupees(m)} × ${count(q)} = ${rupees(size)}` },
      ],
      explanation: gain
        ? `Average revenue is above average total cost, so the firm earns more than normal profit: ${rupees(size)} in all.`
        : `Average revenue is below average total cost, so the firm makes a loss of ${rupees(size)}; it stays open because the price covers average variable cost.`,
      correct: gain ? profit(size) : loss(size),
      errors: [
        err(gain ? loss(size) : profit(size), gain ? 'Read a price above ATC as a loss.' : 'Read a price below ATC as a profit.', 'Average revenue above ATC is a supernormal profit; below ATC it is a loss.', true),
        err(profit(up), 'Compared the price with average variable cost.', 'Profit is measured against average total cost, which also includes fixed cost.'),
        err(gain ? profit(m) : loss(m), 'Stopped at the figure per unit.', `That is per ${good.unit}; the question asks for the total on all units sold.`),
      ],
    });
  }),
  verify(q) {
    const [p, atc] = columnOf(q, 1);
    const units = amount(q.prompt.text);
    if (p === undefined || atc === undefined) return false;
    const gap = (p - atc) * units;
    return answerText(q) === (gap > 0 ? `Supernormal profit of ${rupees(gap)}` : `Loss of ${rupees(-gap)}`);
  },
};

export const maximumProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('maximum-profit-from-tc-table', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = schedule(rng);
    const j = risingRow(rng, s);
    if (j === null) return null;
    const price = at(s.mc, j);
    const gains = profits(s, price);
    const best = at(gains, j);
    if (best <= 0) return null;
    const leastCost = indexOfMin(s.atc);
    return figureMcq(rng, {
      prompt: rich(`${firm(rng)} sells ${good.name} at the market price of ${rupees(price)} per ${good.unit}, and its total cost schedule is shown below. What is the largest profit the firm can earn?`, [totalCostTable(s, good)]),
      conventions: [PRICE_TAKER, TC_COMPLETE, 'Profit here is the supernormal profit: total revenue − total cost.'],
      hints: ['Profit = total revenue − total cost at each output.', 'Or find where marginal cost reaches the price, and work out profit there.'],
      working: [
        { title: 'Equilibrium output', text: `MC = ${rupees(price)} at ${count(at(s.q, j))} ${good.units}.` },
        { title: 'Total revenue', text: `${rupees(price)} × ${count(at(s.q, j))} = ${rupees(price * at(s.q, j))}` },
        { title: 'Profit', text: `${rupees(price * at(s.q, j))} − ${rupees(at(s.tc, j))} = ${rupees(best)}` },
      ],
      explanation: `Profit is highest where MC reaches the price: ${rupees(best)} at ${count(at(s.q, j))} ${good.units}.`,
      answer: best,
      errors: [
        err(best + s.fc, 'Left out fixed cost.', 'Total revenue less variable cost alone overstates profit: fixed cost must be met as well.', true),
        err(at(gains, leastCost), 'Worked out profit at the output with the lowest average total cost.', 'A firm maximises total profit where MC = MR, not where cost per unit is lowest.'),
        err(price * at(s.q, j), 'Gave total revenue as the profit.', 'Total cost has to be taken away from revenue.'),
        err(at(s.tc, j), 'Gave total cost as the profit.', 'Profit is revenue less cost, not cost itself.'),
        err(at(gains, 6), 'Worked out profit at the largest output.', 'The last units cost more than the price, so profit there is lower.'),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const c = readCostTable(q);
    const price = amountsIn(q.prompt.text)[0] ?? NaN;
    return shows(q, Math.max(...c.q.map((x, i) => price * x - at(c.tc, i))));
  },
};

export const normalProfitPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-for-normal-profit', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const q = rng.pick([1500, 2000, 2500, 4000, 5000]);
    const price = rng.step(800, 2400, 40);
    const k = rng.pick([1000000, 1500000, 2000000, 3000000]);
    const r = rng.pick([8, 9, 12]);
    const rent = rng.pick([60000, 90000, 120000, 180000]);
    const ret = (k * r) / 100;
    const paid = price * q - ret - rent;
    if (paid <= 0) return null;
    const name = firm(rng);
    return figureMcq(rng, {
      prompt: rich(`${name} uses its own capital and its own shed, as shown below. At what price per ${good.unit} of ${good.name} will the firm earn exactly normal profit?`, [
        table(['Item', 'Figure'], [
          ['Yearly output', `${count(q)} ${good.units}`],
          ['Costs paid to outsiders', rupees(paid)],
          ['Own capital in the business', rupees(k)],
          ['Return that capital would earn elsewhere', `${r}% a year`],
          ['Yearly rent the shed would earn if let out', rupees(rent)],
        ]),
      ]),
      conventions: [PRICE_TAKER, 'Economic cost includes the return the firm’s own resources could earn elsewhere.', TWO_DP],
      hints: ['Normal profit means average revenue = average total cost.', 'Add what the firm’s own capital and shed could earn elsewhere to the costs paid out.'],
      working: [
        { title: 'Return on own capital', text: `${r}% of ${rupees(k)} = ${rupees(ret)}` },
        { title: 'Total economic cost', text: `${rupees(paid)} + ${rupees(ret)} + ${rupees(rent)} = ${rupees(price * q)}` },
        { title: 'Average total cost', text: `${rupees(price * q)} ÷ ${count(q)} = ${rupees(price)}` },
      ],
      explanation: `At ${rupees(price)} average revenue equals average total cost, the firm’s own resources earn just what they could earn elsewhere, and profit is normal.`,
      answer: price,
      errors: [
        err(paid / q, 'Counted only the costs paid to outsiders.', 'The return the firm’s own capital and shed could earn elsewhere is also a cost.', true),
        err((paid + rent) / q, 'Left out the return on own capital.', 'Own capital could earn a return elsewhere, so that return is a cost.'),
        err((paid + ret) / q, 'Left out the rent of the firm’s own shed.', 'Rent forgone on an owned shed is a cost, though nothing is paid.'),
        err((paid + k + rent) / q, 'Added the whole of the capital instead of its return.', 'Only the return on capital is a yearly cost, not the capital.'),
      ],
      format: RUPEE2_FIGURE,
    });
  }),
  verify(q) {
    const [output, paid, k, r, rent] = columnOf(q, 1);
    if (output === undefined || paid === undefined || k === undefined || r === undefined || rent === undefined) return false;
    return shows(q, (paid + k * (r / 100) + rent) / output);
  },
};

export const priceThenProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-from-market-and-cost-tables', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = schedule(rng);
    const j = risingRow(rng, s);
    if (j === null) return null;
    const price = at(s.mc, j);
    const above = at(s.mc, j + 1);
    const below = at(s.mc, j - 1);
    const top = above + (above - price);
    const best = (p: number) => Math.max(...profits(s, p));
    const answer = best(price);
    if (answer <= 0 || best(below) === answer) return null;
    const e = rng.step(6000, 24000, 1000);
    const dStep = rng.pick([400, 500, 800]);
    const sStep = rng.pick([300, 600, 700]);
    const rows = [below, price, above, top].map((p, r) => [rupees(p), count(e + (1 - r) * dStep), count(e - (1 - r) * sStep)]);
    return figureMcq(rng, {
      prompt: rich(`The first table is the market schedule for ${good.name}. The second is the cost schedule of ${firm(rng)}, a small seller in that market. What is the largest profit the firm can earn at the market price?`, [
        table([`Price per ${good.unit}`, `Market demand (${good.units})`, `Market supply (${good.units})`], rows),
        totalCostTable(s, good),
      ]),
      conventions: [PRICE_TAKER, TC_COMPLETE, 'Profit here is the supernormal profit: total revenue − total cost.'],
      hints: ['First find the price where market demand equals market supply.', 'Then find the firm’s best output at that price.'],
      working: [
        { title: 'Market price', text: `Demand = supply = ${count(e)} ${good.units} at ${rupees(price)}.` },
        { title: 'Firm’s output', text: `MC reaches ${rupees(price)} at ${count(at(s.q, j))} ${good.units}.` },
        { title: 'Profit', text: `${rupees(price * at(s.q, j))} − ${rupees(at(s.tc, j))} = ${rupees(answer)}` },
      ],
      explanation: `The market sets ${rupees(price)}, the firm’s best output at that price is ${count(at(s.q, j))} ${good.units}, and profit is ${rupees(answer)}.`,
      answer,
      errors: [
        err(best(above), 'Used the next price up, where market supply exceeds demand.', `The market clears at ${rupees(price)}, so ${rupees(above)} cannot last.`, true),
        err(answer + s.fc, 'Left out fixed cost.', 'Total revenue less variable cost alone overstates profit.'),
        err(best(below), 'Used the next price down, where market demand exceeds supply.', `The market clears at ${rupees(price)}, so ${rupees(below)} cannot last.`),
        err(price * at(s.q, j), 'Gave total revenue as the profit.', 'Total cost has to be taken away from revenue.'),
        err(price * at(s.q, j + 1) - at(s.tc, j + 1), 'Produced the next output, where marginal cost is above the price.', `The extra output costs more than the ${rupees(price)} it brings in, so profit falls.`),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const row = rowsOf(q, 0).find((r) => amount(r[1]) === amount(r[2]));
    if (row === undefined) return false;
    const price = amount(row[0]);
    const c = readCostTable(q, 1);
    return shows(q, Math.max(...c.q.map((x, i) => price * x - at(c.tc, i))));
  },
};

// ---------------------------------------------------------------- c5: shutting down

export const shutDownPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('shut-down-price-from-table', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = schedule(rng);
    const i = indexOfMin(s.avc);
    const answer = at(s.avc, i);
    return figureMcq(rng, {
      prompt: rich(`The total cost schedule of ${firm(rng)}, a seller of ${good.name} in a perfectly competitive market, is shown below. Below what price per ${good.unit} will the firm stop producing in the short run?`, [totalCostTable(s, good)]),
      conventions: [TC_COMPLETE, 'Average variable cost = (total cost − fixed cost) ÷ output.', 'Amounts in the options are rounded to two decimal places.'],
      hints: ['Fixed cost is already spent, so it plays no part in the decision.', 'Find the lowest average variable cost.'],
      working: [
        { title: 'Fixed cost', text: `Total cost at zero output = ${rupees(s.fc)}` },
        { title: 'Average variable cost by row', text: s.avc.map((a) => rupees2(a)).join(', ') },
        { title: 'Shut-down price', text: `The lowest is ${rupees2(answer)}, at ${count(at(s.q, i))} ${good.units}.` },
      ],
      explanation: `Below ${rupees2(answer)}, the lowest average variable cost, the firm cannot cover even its variable cost and loses less by closing.`,
      answer,
      errors: [
        err(Math.min(...s.atc), 'Used the lowest average total cost.', 'Below that price the firm makes a loss, but it stays open while the price covers average variable cost.', true),
        err(Math.min(...s.mc), 'Used the lowest marginal cost.', 'The test is whether the price covers variable cost per unit, not the cost of one step.'),
        err(at(s.avc, 6), 'Used average variable cost at the largest output.', 'The firm can choose the output with the lowest average variable cost.'),
        err(at(s.avc, 0), 'Used average variable cost at the first output.', 'The firm can choose the output with the lowest average variable cost.'),
      ],
      format: RUPEE2_FIGURE,
    });
  }),
  verify(q) {
    const c = readCostTable(q);
    return shows(q, Math.min(...c.q.map((x, i) => (at(c.tc, i) - c.fc) / x)));
  },
};

export const lossAfterBestChoiceTemplate: Template<McqQuestion> = {
  ...mcqMeta('loss-after-best-choice', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const q = rng.pick([100, 200, 400, 500, 800]);
    const avc = rng.step(300, 900, 10);
    const d = rng.pick([10, 20, 30, 40, 50]);
    const fc = d * q + rng.step(4000, 30000, 1000);
    const open = rng.bool();
    const p = open ? avc + d : avc - d;
    const c = d * q;
    return figureMcq(rng, {
      prompt: rich(`${firm(rng)} sells ${good.name}. The market price has fallen, and the firm’s short-run figures are shown below. If the firm produces, its best output is the one shown. What loss will the firm bear in the short run if it makes the better choice?`, [
        table(['Item', 'Figure'], [
          ['Market price', `${rupees(p)} per ${good.unit}`],
          ['Output if the firm produces', `${count(q)} ${good.units}`],
          ['Average variable cost at that output', `${rupees(avc)} per ${good.unit}`],
          ['Fixed cost', rupees(fc)],
        ]),
      ]),
      conventions: [PRICE_TAKER, 'Fixed cost must be paid in the short run whether or not the firm produces.'],
      hints: ['If it closes, the loss is the fixed cost.', 'If it produces, compare the price with average variable cost.'],
      working: open
        ? [
            { title: 'Price against AVC', text: `${rupees(p)} is above ${rupees(avc)} by ${rupees(d)}.` },
            { title: 'Towards fixed cost', text: `${rupees(d)} × ${count(q)} = ${rupees(c)}` },
            { title: 'Loss if it produces', text: `${rupees(fc)} − ${rupees(c)} = ${rupees(fc - c)}, less than the ${rupees(fc)} lost by closing.` },
          ]
        : [
            { title: 'Price against AVC', text: `${rupees(p)} is below ${rupees(avc)} by ${rupees(d)}.` },
            { title: 'Loss if it produces', text: `${rupees(fc)} + ${rupees(c)} = ${rupees(fc + c)}` },
            { title: 'Loss if it closes', text: `Only the fixed cost: ${rupees(fc)}, the smaller loss.` },
          ],
      explanation: open
        ? `The price covers average variable cost and adds ${rupees(c)} towards fixed cost, so the firm produces and loses ${rupees(fc - c)}.`
        : `The price does not cover average variable cost, so the firm shuts down and loses only its fixed cost, ${rupees(fc)}.`,
      answer: open ? fc - c : fc,
      errors: open
        ? [
            err(fc, 'Shut down although the price covers average variable cost.', 'Closing loses all the fixed cost; producing recovers part of it.', true),
            err(fc + c, 'Added the margin over AVC to fixed cost.', 'The margin over AVC reduces the loss, so it is taken away.'),
            err(c, 'Gave the margin over AVC as the loss.', 'That amount is what the firm recovers towards fixed cost.'),
          ]
        : [
            err(fc + c, 'Kept producing although the price is below average variable cost.', 'Each unit then adds to the loss, so closing is better.', true),
            err(fc - c, 'Took the shortfall below AVC away from fixed cost.', 'A price below AVC adds to the loss; it cannot reduce it.'),
            err(c, 'Gave only the shortfall below AVC as the loss.', 'Fixed cost has to be paid as well.'),
          ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const [p, output, avc, fc] = columnOf(q, 1);
    if (p === undefined || output === undefined || avc === undefined || fc === undefined) return false;
    const ifProduced = avc * output + fc - p * output;
    return shows(q, Math.min(ifProduced, fc));
  },
};

// ---------------------------------------------------------------- c6: the firm's supply

export const supplyFromFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('supply-from-mc-function', 'c6', 'medium', 3),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const a = rng.step(10, 60, 5);
    const b = rng.pick([1, 2, 4, 5]);
    if (a % b !== 0) return null;
    const q = rng.step(20, 200, 10);
    const p = a + b * q;
    const line = `${a} + ${b === 1 ? '' : b}q`;
    return figureMcq(rng, {
      prompt: rich(`The marginal cost of ${firm(rng)} rises steadily with output, as MC = ${line}, where MC is in rupees and q is output in ${good.units} of ${good.name}. The market price is shown below. How much will the firm supply?`, [
        table(['Item', 'Figure'], [
          ['Starting level of marginal cost', rupees(a)],
          [`Rise in marginal cost per extra ${good.unit}`, rupees(b)],
          [`Market price per ${good.unit}`, rupees(p)],
        ]),
      ]),
      conventions: [PRICE_TAKER, 'The price is above minimum average variable cost, so the firm stays open.'],
      hints: ['On its supply curve the firm sets price equal to marginal cost.', `Solve ${p} = ${line}.`],
      working: [
        { title: 'Price = marginal cost', text: `${p} = ${line}` },
        { title: 'Output', text: `q = (${p} − ${a}) ÷ ${b} = ${count(q)}` },
      ],
      explanation: `The firm’s marginal cost curve above minimum average variable cost is its supply curve, so at ${rupees(p)} it supplies ${count(q)} ${good.units}.`,
      answer: q,
      errors: [
        err(p / b, 'Forgot the starting level of marginal cost.', `The price must first cover the ${rupees(a)} starting level, so it is taken away before dividing.`, true),
        err(2 * q, 'Set the price equal to average variable cost.', 'When marginal cost rises in a straight line, average variable cost rises half as fast, so this doubles the output. Supply is read where price equals marginal cost.'),
        err((p + a) / b, 'Added the starting level instead of taking it away.', 'Solving the equation moves the starting level across with a minus sign.'),
        err((p - a) * b, 'Multiplied by the slope instead of dividing.', 'Output is the gap divided by the rise in MC per unit.'),
        err(p / b - a, 'Divided the price by the slope before taking off the starting level.', `The ${rupees(a)} starting level comes off the price first; the whole gap is then divided by the rise per unit.`),
      ],
      format: unitsFigure(good.units),
    });
  }),
  verify(q) {
    const [a, b, p] = columnOf(q, 1);
    if (a === undefined || b === undefined || p === undefined) return false;
    return shows(q, (p - a) / b);
  },
};

/** One option of the supply question: the quantity at each of three prices. */
const supplyLine = (units: string, prices: readonly number[], quantities: readonly number[]) =>
  prices.map((p, i) => `${count(at(quantities, i))} ${units} at ${rupees(p)}`).join('; ');

export const supplyAtThreePricesTemplate: Template<McqQuestion> = {
  ...mcqMeta('supply-at-three-prices', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = schedule(rng);
    const low = indexOfMin(s.mc);
    const [p1, p2, p3] = [at(s.mc, low + 1), at(s.mc, low + 2), at(s.mc, low + 3)];
    const floor = Math.min(...s.avc);
    const full = Math.min(...s.atc);
    if (!(p1 < floor && p2 > floor && p2 < full && p3 > full)) return null;
    const [q1, q2, q3] = [at(s.q, low + 1), at(s.q, low + 2), at(s.q, low + 3)];
    const prices = [p1, p2, p3];
    const line = (a: number, b: number, c: number) => supplyLine(good.units, prices, [a, b, c]);
    return textMcq(rng, {
      prompt: rich(`The costs of ${firm(rng)} are shown below. Which line gives the firm’s short-run supply of ${good.name} at market prices of ${rupees(p1)}, ${rupees(p2)} and ${rupees(p3)}?`, [
        table(
          [`Output (${good.units})`, `MC per ${good.unit}`, `AVC per ${good.unit}`, `ATC per ${good.unit}`],
          s.q.map((q, i) => [count(q), rupees(at(s.mc, i)), rupees2(at(s.avc, i)), rupees2(at(s.atc, i))]),
        ),
      ]),
      conventions: [PRICE_TAKER, MC_PER_UNIT, 'AVC and ATC are rounded to two decimal places.', 'At each price the firm chooses the output on the rising stretch of MC where MC equals the price, unless it shuts down.'],
      hints: ['Find the lowest AVC first: below it the firm supplies nothing.', 'At each price above it, read the output where MC equals the price.'],
      working: [
        { title: 'Shut-down price', text: `Lowest AVC = ${rupees2(floor)}` },
        { title: `At ${rupees(p1)}`, text: 'Below the lowest AVC, so the firm supplies nothing.' },
        { title: `At ${rupees(p2)} and ${rupees(p3)}`, text: `MC equals the price at ${count(q2)} and ${count(q3)} ${good.units}.` },
      ],
      explanation: `The firm’s supply curve is its MC curve above the lowest AVC. Below ${rupees2(floor)} it supplies nothing; a price below ATC but above AVC still brings output.`,
      correct: line(0, q2, q3),
      errors: [
        err(line(q1, q2, q3), 'Read MC at every price and forgot the shut-down point.', `At ${rupees(p1)} the price does not cover the lowest AVC, so the firm supplies nothing.`, true),
        err(line(0, 0, q3), 'Took the lowest ATC as the shut-down point.', `At ${rupees(p2)} the firm makes a loss but covers its AVC, so it keeps producing.`),
        err(line(0, at(s.q, 6), at(s.q, 6)), 'Supplied the largest output at any price above AVC.', 'The firm supplies only up to where MC equals the price.'),
      ],
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const avc = rows.map((r) => amount(r[2]));
    const mc = rows.map((r) => amount(r[1]));
    const outputs = rows.map((r) => amount(r[0]));
    const floor = Math.min(...avc);
    const lowest = mc.indexOf(Math.min(...mc));
    const prices = amountsIn(q.prompt.text).slice(0, 3);
    const units = /Output \((.+)\)/.exec(q.prompt.tables?.[0]?.head[0] ?? '')?.[1] ?? '';
    const supply = prices.map((p) => (p < floor ? 0 : at(outputs, mc.findIndex((m, i) => i > lowest && m === p))));
    return answerText(q) === supplyLine(units, prices, supply);
  },
};

// ---------------------------------------------------------------- c7: the long run

/** Long-run average cost by row: U-shaped, lowest at a row that varies. */
const LAC_SHAPES: readonly (readonly number[])[] = [
  [40, 18, 6, 0, 8, 22],
  [32, 12, 0, 7, 16, 30],
  [50, 28, 14, 5, 0, 12],
];

const longRunLine = (price: number, q: number, units: string) => `Price ${rupees(price)}; ${count(q)} ${units} a firm`;

export const longRunPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('long-run-price-from-lac', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const k = rng.pick([1, 2, 5]);
    const base = rng.step(200, 900, 20);
    const lac = rng.pick(LAC_SHAPES).map((x) => base + x * k);
    const step = rng.pick([100, 200, 500]);
    const q = lac.map((_, i) => (i + 1) * step);
    const i = indexOfMin(lac);
    const current = base + rng.pick([10, 15, 20, 25]) * k;
    const low = at(lac, i);
    const qStar = at(q, i);
    const last = at(q, 5);
    return textMcq(rng, {
      prompt: rich(`Firms selling ${good.name} now earn supernormal profit at a market price of ${rupees(current)} per ${good.unit}. Each firm, old or new, has the long-run average cost (LAC) shown below. What price and output per firm will the long run bring?`, [
        table([`Output (${good.units})`, `LAC per ${good.unit}`], q.map((x, r) => [count(x), rupees(at(lac, r))])),
      ]),
      conventions: [PRICE_TAKER, LONG_RUN],
      hints: ['Supernormal profit brings new firms in, and the price falls.', 'The fall stops when firms earn only normal profit at the lowest LAC.'],
      working: [
        { title: 'Lowest LAC', text: `${rupees(low)} at ${count(qStar)} ${good.units}` },
        { title: 'Long-run equilibrium', text: `Entry takes the price down to ${rupees(low)}, where P = LMC = LAC.` },
      ],
      explanation: `In the long run each firm works at the lowest point of LAC: ${count(qStar)} ${good.units} at a price of ${rupees(low)}, earning only normal profit.`,
      correct: longRunLine(low, qStar, good.units),
      errors: [
        err(longRunLine(current, qStar, good.units), 'Kept the current price.', 'Supernormal profit draws in new firms, so market supply rises and the price falls.', true),
        err(longRunLine(low, last, good.units), 'Took the largest output as the long-run output.', 'Past the lowest point LAC rises, so the price would no longer cover cost.'),
        err(longRunLine(current, last, good.units), 'Kept the current price and the largest output.', 'Entry removes the supernormal profit, and output settles at the lowest LAC.'),
        err(longRunLine(at(lac, 0), at(q, 0), good.units), 'Read the first row of the table.', 'Long-run equilibrium is at the lowest LAC, not the smallest plant.'),
      ],
    });
  }),
  verify(q) {
    const outputs = columnOf(q, 0);
    const lac = columnOf(q, 1);
    const low = Math.min(...lac);
    const units = /Output \((.+)\)/.exec(q.prompt.tables?.[0]?.head[0] ?? '')?.[1] ?? '';
    return answerText(q) === longRunLine(low, at(outputs, lac.indexOf(low)), units);
  },
};

export const numberOfFirmsTemplate: Template<McqQuestion> = {
  ...mcqMeta('number-of-firms-in-long-run', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const qStar = rng.pick([100, 200, 400]);
    const n = rng.step(60, 240, 6);
    const c = rng.pick([1, 2]);
    const b = c * qStar;
    const low = rng.step(100, 500, 10);
    const m = rng.pick([6, 12, 18]);
    const current = low + m / c;
    const a = n * qStar + b * low;
    const outputs = [qStar / 2, qStar, (3 * qStar) / 2, 2 * qStar];
    const extra = [rng.pick([12, 16, 20]), 0, rng.pick([5, 6, 8]), rng.pick([14, 18, 24])];
    const longRun = n * qStar;
    return figureMcq(rng, {
      prompt: rich(`In the market for ${good.name}, demand is Q = ${count(a)} − ${count(b)}P, where P is the price in rupees. The price is ${rupees(current)} now and firms earn supernormal profit. Every firm, old or new, has the long-run average cost (LAC) in the first table. How many firms will the market hold in long-run equilibrium?`, [
        table([`Output (${good.units})`, `LAC per ${good.unit}`], outputs.map((x, r) => [count(x), rupees(low + at(extra, r))])),
        table(['Market demand', 'Figure'], [['Quantity demanded at a price of zero', count(a)], ['Fall in quantity for each ₹ 1 rise in price', count(b)]]),
      ]),
      conventions: [PRICE_TAKER, LONG_RUN],
      hints: ['The long-run price is the lowest LAC.', 'Market quantity at that price ÷ output of one firm = number of firms.'],
      working: [
        { title: 'Long-run price and output', text: `Lowest LAC = ${rupees(low)} at ${count(qStar)} ${good.units}.` },
        { title: 'Market quantity', text: `${count(a)} − ${count(b)} × ${count(low)} = ${count(longRun)}` },
        { title: 'Number of firms', text: `${count(longRun)} ÷ ${count(qStar)} = ${count(n)}` },
      ],
      explanation: `Entry stops when the price reaches ${rupees(low)}. The market then buys ${count(longRun)} ${good.units}, which ${count(n)} firms of ${count(qStar)} each supply.`,
      answer: n,
      errors: [
        err(n - m, 'Used the current price instead of the long-run price.', `Entry pushes the price down to the lowest LAC, ${rupees(low)}, so more is bought.`, true),
        err(a / qStar, 'Took the quantity demanded at a price of zero.', 'Firms sell at the long-run price, not free of charge.'),
        err(2 * n, 'Divided by the smallest output in the table.', 'Each firm produces at the lowest LAC in the long run.'),
        err(n / 2, 'Divided by the largest output in the table.', 'Each firm produces at the lowest LAC in the long run.'),
      ],
      format: unitsFigure('firms'),
    });
  }),
  verify(q) {
    const outputs = columnOf(q, 0);
    const lac = columnOf(q, 1);
    const [a, b] = columnOf(q, 1, 1);
    if (a === undefined || b === undefined) return false;
    const low = Math.min(...lac);
    return shows(q, roundedAs((a - b * low) / at(outputs, lac.indexOf(low)), 6));
  },
};

export const longRunCheckTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-firm-is-in-long-run-equilibrium', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.step(200, 900, 10);
    const d = rng.pick([10, 15, 20, 25, 30]);
    const [a, b, c, e] = rng.shuffle([...new Set(Array.from({ length: 8 }, () => firm(rng)))]);
    if (e === undefined || a === undefined || b === undefined || c === undefined) return null;
    const rows = rng.shuffle([
      [a, p, p, p],
      [b, p, p, p - d],
      [c, p, p - d, p],
      [e, p, p, p + d],
    ] as [string, number, number, number][]);
    return textMcq(rng, {
      prompt: rich(`The table shows four sellers of ${good.name} in a perfectly competitive market. Which firm is in long-run equilibrium?`, [
        table(['Firm', `Price per ${good.unit}`, 'Long-run marginal cost', 'Long-run average cost'], rows.map((r) => [r[0], rupees(r[1]), rupees(r[2]), rupees(r[3])])),
      ]),
      conventions: ['Costs are shown at the output each firm is producing now.'],
      hints: ['Two conditions must hold at once.', 'Price must equal both long-run marginal cost and long-run average cost.'],
      working: [{ title: 'The test', text: `Only ${a} has P = LMC = LAC = ${rupees(p)}.` }],
      explanation: `${a} maximises profit (P = LMC) and earns only normal profit (P = LAC), so it has no reason to change.`,
      correct: a,
      errors: [
        err(b, 'Chose the firm with the highest profit.', `${b} has P above LAC, so it earns supernormal profit, which draws in new firms.`, true),
        err(c, 'Checked only that price equals long-run average cost.', `${c} has P above LMC, so it can still gain by producing more.`),
        err(e, 'Checked only that price equals long-run marginal cost.', `${e} has P below LAC, so it makes a loss and will leave.`),
      ],
    });
  }),
  verify(q) {
    const row = rowsOf(q).filter((r) => amount(r[1]) === amount(r[2]) && amount(r[2]) === amount(r[3]));
    return row.length === 1 && answerText(q) === at(row, 0)[0];
  },
};
