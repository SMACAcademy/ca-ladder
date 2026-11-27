/**
 * E10 monopoly in figures: marginal revenue (c3), equilibrium and profit (c4), the short-run verdict
 * (c5), first-degree pricing (c6), the discriminating monopolist (c7), and the comparison with
 * competition (c8). Demand is printed as a straight line or a table. Each verify reworks the answer
 * from the printed figures.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  CONSTANT_MC,
  LINE_UNITS,
  NO_RESALE,
  RUPEES,
  SINGLE_PRICE,
  answerText,
  count,
  err,
  firm,
  lineText,
  linesIn,
  mcqMeta,
  numericMcq,
  readNumber,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type Line,
  type McqBody,
  type OptionFormat,
} from './E10.shared';

const rs = (n: number) => `₹ ${count(n)}`;
const units = (n: number) => `${count(n)} ${n === 1 ? 'unit' : 'units'}`;
const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const after = (q: McqQuestion, re: RegExp) => Number((re.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
const rows = (q: McqQuestion, t = 0) => q.prompt.tables?.[t]?.rows ?? [];

export const UNITS: OptionFormat = { dp: 0, text: units, roundingNote: 'Quantities in the options are rounded to the nearest whole number.' };

/**
 * A line with whole answers: the monopoly output is `q` and the marginal cost is `c`, so the
 * intercept is c + 2bq. The monopoly price is then c + bq and the competitive output is 2q.
 * With q even and c a multiple of 2b and of 10, every named slip is a whole number too, so no
 * wrong option is ever a rounded figure.
 */
function monopolyCase(rng: Rng): { line: Line; c: number; q: number; price: number } {
  const b = rng.int(1, 5);
  const q = rng.step(10, 60, 10);
  const unit = [10, 20, 30, 40, 10][b - 1] ?? 10;
  const c = unit * rng.int(Math.ceil(20 / unit), Math.floor(120 / unit));
  return { line: { a: c + 2 * b * q, b }, c, q, price: c + b * q };
}

const constantMcPrompt = (rng: Rng, line: Line, c: number, ask: string) =>
  rich(`${firm(rng)} is a monopolist. Its demand is ${lineText(line)} and its marginal cost is ${rs(c)} at every output. ${ask}`);

// ---------------------------------------------------------------- c3 easy: MR from a price schedule

export const mrFromScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('mr-from-schedule', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const q = rng.int(3, 7);
    const drop = rng.step(5, 20, 5);
    const before = rng.step(120, 400, 10);
    const now = before - drop;
    const mr = q * now - (q - 1) * before;
    if (mr <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)}, a monopolist charging one price for all units, can sell the quantities below. What is its marginal revenue from unit ${q}?`, [
        table(
          ['Quantity sold (units)', 'Price per unit'],
          [q - 1, q, q + 1].map((o) => [String(o), rs(before - (o - q + 1) * drop)]),
        ),
      ]),
      conventions: [SINGLE_PRICE],
      hints: ['Marginal revenue is the change in total revenue from one more unit.', 'Total revenue = price × quantity, at each quantity.'],
      working: [
        { title: 'Total revenue', text: `${q - 1} × ${rs(before)} = ${rs((q - 1) * before)}; ${q} × ${rs(now)} = ${rs(q * now)}` },
        { title: 'Marginal revenue', text: `${rs(q * now)} − ${rs((q - 1) * before)} = ${rs(mr)}` },
      ],
      explanation: `Unit ${q} brings in ${rs(now)}, but the ${q - 1} earlier units each sell for ${rs(drop)} less, so marginal revenue is ${rs(mr)}, below the price.`,
      answer: mr,
      errors: [
        err(now, 'Took the price of the unit as marginal revenue.', 'The price cut also applies to all the earlier units, so marginal revenue is less than the price.', true),
        err(before, 'Took the earlier price as marginal revenue.', `${rs(before)} is the price at ${units(q - 1)}, not the addition to revenue.`),
        err(now - q * drop, 'Counted the price cut on all the units, the new one too.', `The cut is lost only on the ${q - 1} earlier units.`),
        err(now - drop, 'Counted the price cut on one unit only.', `The cut is lost on each of the ${q - 1} earlier units.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const n = after(q, /from unit (\d+)\?/);
    const tr = (o: number) => {
      const row = rows(q).find((r) => Number(r[0]) === o);
      return row === undefined ? NaN : o * readNumber(row[1]);
    };
    return shows(q, tr(n) - tr(n - 1));
  },
};

// ---------------------------------------------------------------- c3 easy: MR from a demand line

export const mrFromLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('mr-from-demand-line', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.int(1, 5);
    const q = rng.step(10, 40, 10);
    const a = rng.step(200, 500, 10);
    const mr = a - 2 * b * q;
    if (mr <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`A monopolist’s demand is ${lineText({ a, b })}. What is its marginal revenue at a quantity of ${units(q)}?`),
      conventions: [LINE_UNITS, SINGLE_PRICE],
      hints: ['On a straight-line demand, the marginal revenue line starts at the same price and is twice as steep.'],
      working: [
        { title: 'Marginal revenue line', text: `MR = ${a} − ${2 * b}Q` },
        { title: 'At this quantity', text: `${a} − ${2 * b} × ${q} = ${rs(mr)}` },
      ],
      explanation: `The marginal revenue line has the same intercept and twice the slope of the demand line, so marginal revenue is ${rs(mr)}.`,
      answer: mr,
      errors: [
        err(a - b * q, 'Worked out the price instead.', 'Putting the quantity into the demand line gives average revenue, not marginal revenue.', true),
        err(a - 4 * b * q, 'Doubled the slope twice.', 'The marginal revenue line is twice as steep as demand, not four times.'),
        err(a - (b * q) / 2, 'Halved the slope instead of doubling it.', 'The marginal revenue line is steeper than demand, not flatter.'),
        err(a - 2 * b, 'Left the quantity out of the sum.', 'The slope has to be multiplied by the quantity.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const n = after(q, /quantity of ([\d,]+) units/);
    if (line === undefined) return false;
    // By differencing total revenue across the quantity, instead of using the doubled slope.
    const tr = (x: number) => x * (line.a - line.b * x);
    return shows(q, tr(n + 0.5) - tr(n - 0.5));
  },
};

// ---------------------------------------------------------------- c3 medium: where revenue peaks

export const revenuePeakTemplate: Template<McqQuestion> = {
  ...mcqMeta('revenue-peak-output', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    // A slope of 1 or 2 would make the slip a ÷ 2 equal the answer or the zero-price output.
    const b = rng.pick([3, 4, 5]);
    const q = rng.step(20, 60, 4);
    const a = 2 * b * q;
    return numericMcq(rng, {
      prompt: rich(`A monopolist’s demand is ${lineText({ a, b })}. At what quantity is its total revenue the largest?`),
      conventions: [LINE_UNITS, SINGLE_PRICE],
      hints: ['Total revenue rises while marginal revenue is positive.', 'Find the quantity at which marginal revenue is zero.'],
      working: [
        { title: 'Marginal revenue', text: `MR = ${a} − ${2 * b}Q` },
        { title: 'Set it to zero', text: `Q = ${a} ÷ ${2 * b} = ${q}` },
      ],
      explanation: `Total revenue is largest where marginal revenue is zero, at ${units(q)}. Beyond it, marginal revenue is negative. The price there is ${rs(a - b * q)}, not zero.`,
      answer: q,
      errors: [
        err(a / b, 'Found where the price falls to zero.', 'At that quantity total revenue is zero; it peaks where marginal revenue, not price, is zero.', true),
        err(a / (4 * b), 'Doubled the slope twice.', 'Marginal revenue is twice as steep as demand, not four times.'),
        err(a / 2, 'Left the slope out of the division.', `Divide the intercept by ${2 * b}, the slope of marginal revenue.`),
      ],
      format: UNITS,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    if (line === undefined) return false;
    let best = 0;
    let top = -1;
    for (let x = 0; x * line.b <= line.a; x++) {
      const tr = x * (line.a - line.b * x);
      if (tr > top) {
        top = tr;
        best = x;
      }
    }
    return shows(q, best);
  },
};

// ---------------------------------------------------------------- c4 easy: equilibrium from a table

export const equilibriumTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-from-mr-and-mc', 'c4', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    // With MC rising by b a unit, MR = MC at an odd output q and P = MC at (3q − 1) ÷ 2.
    const q = rng.pick([3, 5]);
    const compete = (3 * q - 1) / 2;
    const b = rng.step(4, 10, 2);
    const last = compete + 1;
    const a = rng.step(b * (2 * last + 1), b * (2 * last + 1) + 200, 10);
    const price = (o: number) => a - b * o;
    const mr = (o: number) => a - b * (2 * o - 1);
    const mc = (o: number) => mr(q) + b * (o - q);
    if (mc(1) <= 0 || mr(last) <= 0) return null;
    return textMcq(rng, {
      prompt: rich(`${firm(rng)} is a monopolist with the schedule below. What is its equilibrium output?`, [
        table(
          ['Output (units)', 'Price', 'Marginal revenue', 'Marginal cost'],
          Array.from({ length: last }, (_, i) => {
            const o = i + 1;
            return [String(o), rs(price(o)), rs(mr(o)), rs(mc(o))];
          }),
        ),
      ]),
      conventions: [SINGLE_PRICE, 'Equilibrium is the output at which marginal revenue equals marginal cost, with marginal cost cutting marginal revenue from below.', 'Where marginal revenue equals marginal cost on a row, that row’s output is the equilibrium output, even if the row above gives the same profit.'],
      hints: ['Compare marginal revenue with marginal cost, not price with marginal cost.'],
      working: [{ title: 'Find the output', text: `At ${units(q)}, marginal revenue and marginal cost are both ${rs(mr(q))}. The row above gives the same profit, since unit ${q} adds as much as it costs, and the rule names this row.` }],
      explanation: `Marginal revenue equals marginal cost at ${units(q)}, and the price there is ${rs(price(q))}, which is above marginal cost.`,
      correct: units(q),
      errors: [
        err(units(compete), 'Set price equal to marginal cost.', 'That is the competitive rule. A monopolist compares marginal revenue with marginal cost.', true),
        err(units(1), 'Chose the output with the lowest marginal cost.', 'Profit depends on comparing revenue with cost, not on cost alone.'),
        err(units(last), 'Kept selling as long as marginal revenue was positive.', 'That looks at revenue alone; beyond equilibrium each unit costs more than it adds to revenue.'),
      ],
    });
  }),
  verify(q) {
    const hit = rows(q).filter((r) => readNumber(r[2]) === readNumber(r[3]));
    return hit.length === 1 && answerText(q) === units(Number(hit[0]?.[0]));
  },
};

// ---------------------------------------------------------------- c4 easy: profit from the averages

export const profitFromAveragesTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-from-averages', 'c4', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const q = rng.step(20, 200, 10);
    // A firm with a wide margin over a low average cost makes total cost come out below the profit.
    const atc = rng.step(70, 200, 10);
    const margin = rng.step(30, 200, 10);
    const mc = atc - rng.step(10, 60, 10);
    const p = atc + margin;
    return numericMcq(rng, {
      prompt: rich(`At the output where marginal revenue equals marginal cost, ${firm(rng)} sells ${units(q)}. Its marginal cost there is ${rs(mc)}, its average total cost is ${rs(atc)} and its price is ${rs(p)}. What is its total profit?`),
      conventions: [SINGLE_PRICE],
      hints: ['Profit per unit = average revenue − average total cost.', 'Multiply by the units sold.'],
      working: [
        { title: 'Profit per unit', text: `${rs(p)} − ${rs(atc)} = ${rs(margin)}` },
        { title: 'Total profit', text: `${rs(margin)} × ${count(q)} = ${rs(margin * q)}` },
      ],
      explanation: `Each unit earns ${rs(margin)} over its average total cost, so total profit is ${rs(margin * q)}.`,
      answer: margin * q,
      errors: [
        err((p - mc) * q, 'Deducted marginal cost in place of average total cost.', 'Profit per unit compares price with average total cost, which includes fixed cost.', true),
        err(p * q, 'Stopped at total revenue.', 'Total cost has to be deducted.'),
        err(atc * q, 'Gave total cost.', 'Average total cost × quantity is what the output costs, not the profit.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const n = after(q, /sells ([\d,]+) units/);
    const [, atc, p] = rupeesIn(q.prompt.text);
    return shows(q, n * ((p ?? NaN) - (atc ?? NaN)));
  },
};

// ---------------------------------------------------------------- c2 medium: natural monopoly

export const naturalMonopolyTemplate: Template<McqQuestion> = {
  ...mcqMeta('natural-monopoly-cost', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const homes = rng.step(20000, 80000, 10000);
    const perHome = rng.step(200, 900, 100);
    const running = rng.step(100, 400, 50);
    const network = homes * perHome;
    const two = 2 * perHome + running;
    return numericMcq(rng, {
      prompt: rich(`A pipe network to serve a town’s ${count(homes)} homes costs ${rs(network)} a year, and running costs are ${rs(running)} a year for each home. One firm could serve the whole town. If instead two firms each laid a full network and each served half the homes, what would be the average cost per home a year?`),
      conventions: ['Each firm bears the whole network cost of its own network. Running cost per home is the same at any size.'],
      hints: ['Two firms means two networks, serving the same homes.'],
      working: [
        { title: 'Cost of two networks', text: `2 × ${rs(network)} = ${rs(2 * network)}, spread over ${count(homes)} homes = ${rs(2 * perHome)} a home` },
        { title: 'Add running cost', text: `${rs(2 * perHome)} + ${rs(running)} = ${rs(two)}` },
      ],
      explanation: `Two networks cost ${rs(two)} per home against ${rs(perHome + running)} with one firm. That duplication is why one supplier is the cheaper way to serve the town: a natural monopoly.`,
      answer: two,
      errors: [
        err(perHome + running, 'Gave the cost with one firm.', 'That is one network; the second network doubles the cost to be spread over the same homes.', true),
        err(perHome / 2 + running, 'Halved the network cost because each firm serves half the homes.', 'A full network costs the same however few homes use it, so sharing the homes does not halve it.'),
        err(2 * perHome, 'Left out the running cost.', 'Running cost per home has to be added.'),
        err(2 * (perHome + running), 'Doubled the running cost too.', 'Each home is served once, so its running cost is not doubled.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const homes = after(q, /town’s ([\d,]+) homes/);
    const [network, running] = rupeesIn(q.prompt.text);
    return shows(q, (2 * (network ?? NaN)) / homes + (running ?? NaN));
  },
};

// ---------------------------------------------------------------- c4 medium: output and price from a line

export const outputFromLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('monopoly-output-from-line', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const { line, c, q } = monopolyCase(rng);
    const { a, b } = line;
    return numericMcq(rng, {
      prompt: constantMcPrompt(rng, line, c, 'What output maximises its profit?'),
      conventions: [LINE_UNITS, SINGLE_PRICE],
      hints: ['Write the marginal revenue line: same intercept, twice the slope.', 'Set marginal revenue equal to marginal cost.'],
      working: [
        { title: 'Marginal revenue', text: `MR = ${a} − ${2 * b}Q` },
        { title: 'MR = MC', text: `${a} − ${2 * b}Q = ${c}, so Q = ${a - c} ÷ ${2 * b} = ${q}` },
      ],
      explanation: `Marginal revenue falls to ${rs(c)} at ${units(q)}. That is half the output at which price would equal marginal cost.`,
      answer: q,
      errors: [
        err((a - c) / b, 'Set price equal to marginal cost.', 'That is the competitive output. A monopolist sets marginal revenue equal to marginal cost.', true),
        err(a / (2 * b), 'Set marginal revenue to zero.', 'That gives the largest revenue; profit also depends on marginal cost.'),
        err((a + c) / (2 * b), 'Added marginal cost in place of subtracting it.', `The equation gives ${2 * b}Q = ${a} − ${c}.`),
        err((a - c) / (4 * b), 'Doubled the slope twice.', 'Marginal revenue is twice as steep as demand, not four times.'),
      ],
      format: UNITS,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const [c] = rupeesIn(q.prompt.text);
    if (line === undefined || c === undefined) return false;
    const profit = (x: number) => x * (line.a - line.b * x - c);
    const n = readNumber(answerText(q));
    return profit(n) > profit(n - 1) && profit(n) > profit(n + 1);
  },
};

export const priceFromLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('monopoly-price-from-line', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const { line, c, q, price } = monopolyCase(rng);
    const { a, b } = line;
    return numericMcq(rng, {
      prompt: constantMcPrompt(rng, line, c, 'What price maximises its profit?'),
      conventions: [LINE_UNITS, SINGLE_PRICE],
      hints: ['First find the output where marginal revenue equals marginal cost.', 'Then read the price from the demand line, not from marginal revenue.'],
      working: [
        { title: 'Output', text: `${a} − ${2 * b}Q = ${c}, so Q = ${q}` },
        { title: 'Price from demand', text: `P = ${a} − ${b} × ${q} = ${rs(price)}` },
      ],
      explanation: `Output is ${units(q)}, and buyers will pay ${rs(price)} for that quantity. The price comes from the demand line, above the point where marginal revenue meets marginal cost.`,
      answer: price,
      errors: [
        err(c, 'Stopped where marginal revenue meets marginal cost.', 'That gives the output. The price is read up on the demand curve, above it.', true),
        err(a / 2, 'Ignored marginal cost.', 'That is the price at which revenue is largest; profit needs marginal cost as well.'),
        err((a - c) / 2, 'Gave the margin over marginal cost.', 'That is price minus marginal cost, not the price.'),
        err(a - (b * q) / 2, 'Used half the output.', `The output is ${q}; put it into the demand line as it is.`),
        err(a, 'Took the top of the demand line.', 'At that price nothing is sold.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const [c] = rupeesIn(q.prompt.text);
    if (line === undefined || c === undefined) return false;
    return shows(q, c + (line.a - c) / 2);
  },
};

// ---------------------------------------------------------------- c4 medium: best output from a schedule

export const bestProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('largest-profit-from-schedule', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.step(10, 20, 5);
    const a = b * rng.int(9, 11);
    const fixed = rng.step(20, 120, 10);
    const m = rng.step(5, 15, 5);
    const step = rng.step(5, 10, 5);
    const outputs = [1, 2, 3, 4, 5, 6, 7, 8];
    const price = (o: number) => a - b * o;
    let tc = fixed;
    const cost = outputs.map((o) => {
      tc += m + step * o;
      return tc;
    });
    const tr = outputs.map((o) => o * price(o));
    const profit = outputs.map((o, i) => (tr[i] ?? 0) - (cost[i] ?? 0));
    const top = Math.max(...profit);
    if (profit.filter((v) => v === top).length !== 1 || top <= 0) return null;
    const best = profit.indexOf(top);
    const maxTr = Math.max(...tr);
    if (tr.filter((v) => v === maxTr).length !== 1) return null;
    const peak = tr.indexOf(maxTr);
    const ac = outputs.map((o, i) => (cost[i] ?? 0) / o);
    const low = ac.indexOf(Math.min(...ac));
    if (ac.filter((v) => v === ac[low]).length !== 1) return null;
    if (peak === best || low === best) return null;
    const o = best + 1;
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} is a monopolist. At each output, its price and total cost are as below. What is the largest profit it can earn?`, [
        table(
          ['Output (units)', 'Price', 'Total cost'],
          outputs.map((x, i) => [String(x), rs(price(x)), rs(cost[i] ?? 0)]),
        ),
      ]),
      conventions: [SINGLE_PRICE, 'Only these outputs are possible.'],
      hints: ['Work out total revenue at each output.', 'Profit is total revenue minus total cost; look for the largest.'],
      working: [
        { title: 'Total revenue', text: outputs.map((x, i) => `${x}: ${rs(tr[i] ?? 0)}`).join('; ') },
        { title: 'Best output', text: `At ${units(o)}: ${rs(tr[best] ?? 0)} − ${rs(cost[best] ?? 0)} = ${rs(top)}` },
      ],
      explanation: `Profit is largest at ${units(o)}, where it is ${rs(top)}. It is not found by making revenue as large as possible, or by making average cost as low as possible.`,
      answer: top,
      errors: [
        err(profit[peak] ?? NaN, 'Chose the output with the largest total revenue.', 'A monopolist looks for the largest profit, not the largest revenue.', true),
        err(profit[low] ?? NaN, 'Chose the output with the lowest average cost.', 'A monopolist need not produce at lowest cost; it compares revenue with cost.'),
        err(tr[best] ?? NaN, 'Stopped at total revenue.', 'Total cost has to be deducted.'),
        ...(whole((cost[best] ?? 0) / o) ? [err(price(o) - (cost[best] ?? 0) / o, 'Gave the profit on one unit.', 'The question asks for the total profit.')] : []),
        err(price(o) * o - (cost[0] ?? 0), 'Deducted the cost of the first unit alone.', 'The whole total cost of the output has to be deducted.'),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const profits = rows(q).map((r) => Number(r[0]) * readNumber(r[1]) - readNumber(r[2]));
    return shows(q, Math.max(...profits));
  },
};

// ---------------------------------------------------------------- c5 medium: the short-run verdict

const keep = (what: string) => `Keep producing: ${what}`;
const close = (what: string) => `Shut down: ${what}`;
const lossOf = (n: number) => `a loss of ${rs(n)}`;
const profitOf = (n: number) => `a profit of ${rs(n)}`;

export const verdictTemplate: Template<McqQuestion> = {
  ...mcqMeta('short-run-verdict', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const q = rng.step(50, 300, 50);
    const avc = rng.step(100, 300, 10);
    const afc = rng.step(40, 120, 10);
    const atc = avc + afc;
    const kind = rng.pick(['profit', 'cover', 'close'] as const);
    const gap = rng.step(10, 30, 10);
    const p = kind === 'profit' ? atc + gap : kind === 'cover' ? avc + gap : avc - gap;
    const fixed = afc * q;
    const result = (p - atc) * q;
    const size = Math.abs(result);
    const base = {
      prompt: rich(`${firm(rng)} is a monopolist. At the output where marginal revenue equals marginal cost, it sells ${units(q)}. Figures per unit there are below. What should it do in the short run, and with what result?`, [
        table(['Price (average revenue)', 'Average total cost', 'Average variable cost'], [[rs(p), rs(atc), rs(avc)]]),
      ]),
      conventions: [SINGLE_PRICE, 'If it shuts down, it still bears its fixed cost and has no revenue.'],
      hints: ['Compare price with average total cost for profit or loss.', 'Compare price with average variable cost for the shut-down decision.'],
    };
    if (kind === 'profit') {
      return textMcq(rng, {
        ...base,
        working: [{ title: 'Compare', text: `Price ${rs(p)} is above average total cost ${rs(atc)}, so the profit is ${rs(p - atc)} × ${count(q)} = ${rs(size)}.` }],
        explanation: `Price is above average total cost, so it earns ${profitOf(size)}.`,
        correct: keep(profitOf(size)),
        errors: [
          err(keep(lossOf(size)), 'Read the comparison the wrong way round.', 'Price above average total cost means a profit.', true),
          err(keep(profitOf((p - avc) * q)), 'Deducted average variable cost only.', 'Profit is measured against average total cost, which includes fixed cost.'),
          err(close(lossOf(fixed)), 'Looked at the fixed cost alone and closed.', 'A firm earning a profit has no reason to shut down.'),
        ],
      });
    }
    if (kind === 'cover') {
      return textMcq(rng, {
        ...base,
        working: [
          { title: 'Profit or loss', text: `Price ${rs(p)} is below average total cost ${rs(atc)}: a loss of ${rs(atc - p)} × ${count(q)} = ${rs(size)}.` },
          { title: 'Shut down?', text: `Price is above average variable cost ${rs(avc)}, so production pays a part of the fixed cost of ${rs(fixed)}.` },
        ],
        explanation: `Shutting down would lose the whole fixed cost of ${rs(fixed)}. Producing loses only ${rs(size)}, so it stays open.`,
        correct: keep(lossOf(size)),
        errors: [
          err(close(lossOf(size)), 'Thought any loss means closing.', 'It closes only when price cannot cover average variable cost.', true),
          err(keep(profitOf(size)), 'Thought a monopolist is sure of a profit.', 'Price below average total cost is a loss, even for a monopolist.'),
          err(keep(lossOf(fixed)), 'Took the fixed cost as the loss.', 'That is the loss from shutting down; producing covers a part of it.'),
        ],
      });
    }
    return textMcq(rng, {
      ...base,
      working: [
        { title: 'Shut down?', text: `Price ${rs(p)} is below average variable cost ${rs(avc)}, so each unit loses money before fixed cost is even counted.` },
        { title: 'Compare', text: `Producing loses ${rs(size)}; shutting down loses the fixed cost, ${rs(fixed)}.` },
      ],
      explanation: `It cannot meet even its average variable cost, so it shuts down and loses ${rs(fixed)} instead of ${rs(size)}.`,
      correct: close(lossOf(fixed)),
      errors: [
        err(keep(lossOf(size)), 'Thought a monopolist has to keep supplying.', 'Producing here loses more than shutting down.', true),
        err(close(lossOf(size)), 'Gave the loss from producing.', 'A closed firm bears only its fixed cost.'),
        err(keep(profitOf(size)), 'Thought a monopolist is sure of a profit.', 'Price is below average total cost, so this is a loss.'),
      ],
    });
  }),
  verify(q) {
    const n = after(q, /sells ([\d,]+) units/);
    const [p = NaN, atc = NaN, avc = NaN] = (rows(q)[0] ?? []).map(readNumber);
    const fixed = (atc - avc) * n;
    const result = (p - atc) * n;
    const expected = p < avc ? close(lossOf(fixed)) : result >= 0 ? keep(profitOf(result)) : keep(lossOf(-result));
    return answerText(q) === expected;
  },
};

// ---------------------------------------------------------------- c7 medium: gain from a transfer

/** In four pairs of six the high elasticity is more than twice the low one, so B's price-MR gap falls below the gain. */
const ELASTICITIES: [number, number][] = [
  [2, 3],
  [3, 4],
  [2, 5],
  [2, 6],
  [3, 10],
  [4, 10],
];

export const transferGainTemplate: Template<McqQuestion> = {
  ...mcqMeta('gain-from-moving-a-unit', 'c7', 'medium', 3),
  generate: withRetries((rng): McqBody | null => {
    const [low, high] = rng.pick(ELASTICITIES);
    const p = 60 * rng.pick([1, 2, 3, 4, 6]);
    const mrLow = p * (1 - 1 / low);
    const mrHigh = p * (1 - 1 / high);
    const gain = mrHigh - mrLow;
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} sells in two separate markets at a single price of ${rs(p)}. The price elasticity of demand at that price is ${low} in market A and ${high} in market B. If it moves one unit of sales from one market to the other in the direction that pays, by how much does its total revenue rise?`),
      conventions: ['Marginal revenue = price × (1 − 1 ÷ elasticity), with elasticity taken as a positive number.', NO_RESALE],
      hints: ['Find marginal revenue in each market.', 'A unit moved loses the marginal revenue of one market and gains that of the other.'],
      working: [
        { title: 'Marginal revenues', text: `A: ${rs(mrLow)}; B: ${rs(mrHigh)}` },
        { title: 'Move one unit from A to B', text: `${rs(mrHigh)} − ${rs(mrLow)} = ${rs(gain)}` },
      ],
      explanation: `Marginal revenue is higher in the more elastic market, so the unit moves from A to B, losing ${rs(mrLow)} and gaining ${rs(mrHigh)}: a rise of ${rs(gain)}.`,
      answer: gain,
      errors: [
        err(mrHigh, 'Counted the gain in market B and forgot the loss in market A.', 'The unit is taken away from A, so the revenue it earned there is lost.', true),
        err(mrLow, 'Gave the marginal revenue of the market that loses the unit.', 'What matters is the difference between the two marginal revenues.'),
        err(p / high, 'Gave the amount by which price is above marginal revenue in market B.', 'That is one market’s gap, not the gain from moving a unit.'),
        err(p / low + p / high, 'Added the two gaps between price and marginal revenue.', 'The gain is the difference between the marginal revenues.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p] = rupeesIn(q.prompt.text);
    const low = after(q, /is (\d+) in market A/);
    const high = after(q, /and (\d+) in market B/);
    return shows(q, ((p ?? NaN) * (high - low)) / (low * high));
  },
};

// ---------------------------------------------------------------- c7 medium: which market pays more?

/** Two groups of buyers of one service, and the firm that sells it. */
export const SEGMENTS: [string, string, string, string][] = [
  ['tourists', 'local residents', 'a ferry crossing', 'Kaveri Island Ferries'],
  ['business travellers', 'students', 'a train seat', 'Deccan Hill Railway'],
  ['factories', 'households', 'a unit of electricity', 'Ganga Power Lines'],
  ['office-goers at peak hours', 'shoppers at off-peak hours', 'a ropeway ride', 'Nilgiri Ropeway'],
  ['subscribers in the city', 'subscribers in the villages', 'a monthly cable connection', 'Konark Cable Network'],
];

export const higherPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-market-pays-more', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [one, two, service, seller] = rng.pick(SEGMENTS);
    const elastic = rng.pick([3, 3.5, 4, 5]);
    const less = rng.pick([1.5, 2, 2.5]);
    const flip = rng.bool();
    const [strong, weak] = flip ? [two, one] : [one, two];
    const moreLabel = (who: string, why: string) => `Charge ${who} more, because their demand is ${why} elastic`;
    return textMcq(rng, {
      prompt: rich(`${seller} is the only seller of ${service}. It can keep two groups of buyers apart. At the present single price, the price elasticity of demand is as below. How should it set its prices to raise its profit?`, [
        table(['Group of buyers', 'Price elasticity of demand'], rng.bool() ? [[strong, String(less)], [weak, String(elastic)]] : [[weak, String(elastic)], [strong, String(less)]]),
      ]),
      conventions: ['Elasticity is taken as a positive number.', 'The cost of serving both groups is the same.', 'No buyer can resell to the other group.'],
      hints: ['Who cuts back less when the price rises?'],
      working: [{ title: 'Compare', text: `Demand of ${strong} is less elastic (${less} against ${elastic}), so they reduce their purchases less when the price rises.` }],
      explanation: `The less elastic market pays the higher price and the more elastic market the lower one, until marginal revenues are equal.`,
      correct: moreLabel(strong, 'less'),
      errors: [
        err(moreLabel(weak, 'more'), 'Charged more where demand is more elastic.', 'Buyers who respond strongly to price are the ones to charge less.', true),
        err(`Charge both groups the same, because the service is the same`, 'Thought the same service must carry the same price.', 'Different elasticities mean different marginal revenues at one price, so profit can be raised.'),
        err(moreLabel(weak, 'less'), 'Read the elasticity figures the wrong way round.', 'A higher figure means more elastic demand.'),
      ],
    });
  }),
  verify(q) {
    const data = rows(q).map((r) => ({ who: r[0] ?? '', e: Number(r[1]) }));
    const less = [...data].sort((x, y) => x.e - y.e)[0];
    return data.length === 2 && answerText(q).startsWith(`Charge ${less?.who} more,`) && answerText(q).endsWith('less elastic');
  },
};

// ---------------------------------------------------------------- c4 complex: a rise in fixed cost

export const fixedCostRiseTemplate: Template<McqQuestion> = {
  ...mcqMeta('rise-in-fixed-cost', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const { line, c, q, price } = monopolyCase(rng);
    const perUnit = rng.step(4, 20, 2);
    const rise = perUnit * q;
    if (line.b * q <= perUnit) return null;
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} is a monopolist with demand ${lineText(line)} and a marginal cost of ${rs(c)} at every output, and it is earning a profit. A new annual licence adds ${rs(rise)} to its fixed cost and leaves its marginal cost unchanged. What will its profit-maximising price now be?`),
      conventions: [LINE_UNITS, SINGLE_PRICE, 'After paying the licence it still earns a profit, so it stays in business.'],
      hints: ['Which of marginal revenue and marginal cost has the licence changed?'],
      working: [
        { title: 'The rule', text: `Marginal revenue and marginal cost are unchanged, so output stays at ${units(q)}.` },
        { title: 'Price', text: `P = ${line.a} − ${line.b} × ${q} = ${rs(price)}` },
      ],
      explanation: `A fixed cost does not enter MR = MC, so output and price stay the same, and the licence comes out of profit.`,
      answer: price,
      errors: [
        err(price + perUnit, 'Added the fixed cost per unit to the price.', 'The monopolist is already at the most profitable price; a fixed cost does not change it.', true),
        err(price + perUnit / 2, 'Passed half of the fixed cost per unit on to buyers.', 'Half of a rise in marginal cost is passed on; a fixed cost is not part of marginal cost.'),
        err(price - perUnit, 'Cut the price to win back the cost.', 'Marginal revenue and marginal cost have not moved, so neither has the price.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const [c] = rupeesIn(q.prompt.text);
    if (line === undefined || c === undefined) return false;
    return shows(q, (line.a + c) / 2);
  },
};

// ---------------------------------------------------------------- c4 complex: a rise in marginal cost

export const marginalCostRiseTemplate: Template<McqQuestion> = {
  ...mcqMeta('rise-in-marginal-cost', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const { line, c, price } = monopolyCase(rng);
    const t = rng.step(4, 30, 2);
    const next = (line.a + c + t) / 2;
    const newOutput = (line.a - c - t) / (2 * line.b);
    if (newOutput <= 0 || !whole(newOutput)) return null;
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} is a monopolist with demand ${lineText(line)} and a marginal cost of ${rs(c)} at every output. Its marginal cost rises by ${rs(t)} a unit, at every output. What is its new profit-maximising price?`),
      conventions: [LINE_UNITS, SINGLE_PRICE],
      hints: ['Find the new output from MR = new MC.', 'Read the price from the demand line.'],
      working: [
        { title: 'New output', text: `${line.a} − ${2 * line.b}Q = ${c + t}, so Q = ${newOutput}` },
        { title: 'New price', text: `P = ${line.a} − ${line.b} × ${newOutput} = ${rs(next)}` },
      ],
      explanation: `The price rises from ${rs(price)} to ${rs(next)}. On a straight-line demand with constant marginal cost, half of the rise in marginal cost reaches the price.`,
      answer: next,
      errors: [
        err(price + t, 'Added the whole rise to the price.', 'Marginal revenue falls twice as fast as price, so output drops and price rises by half the rise in cost.', true),
        err(price, 'Left the price unchanged.', 'That holds for a fixed cost. A rise in marginal cost changes the MR = MC output.'),
        err(price + 2 * t, 'Doubled the rise.', 'The doubled slope belongs to marginal revenue, and it halves the effect on price.'),
        err(c + t, 'Stopped at the new marginal cost.', 'That is where marginal revenue meets marginal cost; the price is read from demand.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const [c, t] = rupeesIn(q.prompt.text);
    if (line === undefined || c === undefined || t === undefined) return false;
    const mc = c + t;
    const x = (line.a - mc) / (2 * line.b);
    return shows(q, line.a - line.b * x);
  },
};

// ---------------------------------------------------------------- c6 complex: first-degree gain

const BUYERS = ['Meera', 'Arjun', 'Farhan', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Kavya'] as const;

export const firstDegreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('first-degree-gain', 'c6', 'complex', 3),
  generate: withRetries((rng): McqBody | null => {
    const names = rng.shuffle(BUYERS).slice(0, 5);
    const worth = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 5).map((v) => 200 + v * 50);
    const mc = rng.step(100, 200, 20);
    const sorted = [...worth].sort((x, y) => y - x);
    const single = sorted.map((p, i) => (p - mc) * (i + 1));
    const best = Math.max(...single);
    if (single.filter((v) => v === best).length !== 1) return null;
    const atPrice = sorted[single.indexOf(best)] ?? NaN;
    const first = sorted.reduce((sum, p) => sum + (p - mc), 0);
    const gain = first - best;
    const revenueGain = sorted.reduce((s, p) => s + p, 0) - atPrice * (single.indexOf(best) + 1);
    const surplusTaken = sorted.slice(0, single.indexOf(best) + 1).reduce((s, p) => s + (p - atPrice), 0);
    return numericMcq(rng, {
      prompt: rich(`${rng.pick(['Malabar Patent Dyes', 'Aravalli Rare Salts'])} has five possible buyers. Each will buy one unit at any price up to the sum below. Each unit costs ${rs(mc)} to supply. How much more profit would it earn by charging each buyer the most that buyer will pay than by charging its best single price?`, [
        table(['Buyer', 'Most the buyer will pay'], names.map((n, i) => [n, rs(worth[i] ?? 0)])),
      ]),
      conventions: ['A buyer buys when the price is at or below the sum shown.', 'There are no fixed costs.'],
      hints: ['Try each buyer’s sum as the single price, and find the profit from it.', 'Under first-degree pricing, each buyer pays that buyer’s own sum.'],
      working: [
        { title: 'Best single price', text: `${rs(atPrice)}, giving a profit of ${rs(best)}` },
        { title: 'Charging each buyer’s most', text: `Profit = ${sorted.map((p) => rs(p - mc)).join(' + ')} = ${rs(first)}` },
        { title: 'Extra profit', text: `${rs(first)} − ${rs(best)} = ${rs(gain)}` },
      ],
      explanation: `Charging each buyer the most that buyer will pay takes all the consumer surplus. Profit rises from ${rs(best)} to ${rs(first)}.`,
      answer: gain,
      errors: [
        err(first, 'Gave the whole profit under first-degree pricing.', 'The question asks for the extra over the best single price.', true),
        err(best, 'Gave the profit at the best single price.', 'That is the base, not the extra.'),
        err(revenueGain, 'Compared revenues and forgot the cost of the extra units sold.', 'First-degree pricing can sell to more buyers, and each of those units costs money to supply.'),
        err(first - (sorted[0] ?? 0) + mc, 'Used the highest sum as the single price.', 'The best single price is the one with the largest profit, not the highest price.'),
        err(first - ((sorted[4] ?? 0) - mc) * 5, 'Used the lowest sum as the single price.', 'The best single price is the one with the largest profit, not the one that sells to all.'),
        err(surplusTaken, 'Counted only the surplus taken from buyers who already buy at the single price.', 'First-degree pricing also sells to the buyers the single price shut out, and each of them adds profit over the cost of a unit.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [mc = NaN] = rupeesIn(q.prompt.text);
    const sums = rows(q).map((r) => readNumber(r[1])).sort((x, y) => x - y);
    const first = sums.reduce((s, p) => s + p - mc, 0);
    let best = 0;
    for (const price of sums) best = Math.max(best, (price - mc) * sums.filter((v) => v >= price).length);
    return shows(q, first - best);
  },
};

// ---------------------------------------------------------------- c7 complex: two prices

const pairText = (x: number, y: number) => `₹ ${count(x)} in market A and ₹ ${count(y)} in market B`;
const samePrice = (x: number) => `₹ ${count(x)} in both markets`;

export const twoMarketPricesTemplate: Template<McqQuestion> = {
  ...mcqMeta('prices-in-two-markets', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = rng.step(20, 80, 10);
    const b1 = rng.int(1, 3);
    const b2 = rng.int(1, 3);
    const q1 = rng.step(10, 40, 5);
    const q2 = rng.step(20, 70, 5);
    const a1 = c + 2 * b1 * q1;
    const a2 = c + 2 * b2 * q2;
    const p1 = c + b1 * q1;
    const p2 = c + b2 * q2;
    if (p1 === p2 || !whole((p1 + p2) / 2)) return null;
    const lineA = { a: a1, b: b1 };
    const lineB = { a: a2, b: b2 };
    return textMcq(rng, {
      prompt: rich(`A monopolist sells in two separate markets. Demand is ${lineText(lineA)} in market A and ${lineText(lineB)} in market B. Its marginal cost is ${rs(c)} at every output. What prices maximise its profit?`),
      conventions: [LINE_UNITS, NO_RESALE],
      hints: ['In each market, set marginal revenue equal to marginal cost.', 'Read each price from that market’s own demand line.'],
      working: [
        { title: 'Market A', text: `${a1} − ${2 * b1}Q = ${c}, so Q = ${q1} and P = ${rs(p1)}` },
        { title: 'Market B', text: `${a2} − ${2 * b2}Q = ${c}, so Q = ${q2} and P = ${rs(p2)}` },
      ],
      explanation: `Marginal revenue equals the same marginal cost in both markets, so total output of ${units(q1 + q2)} is shared with equal marginal revenues, and each market pays its own price.`,
      correct: pairText(p1, p2),
      errors: [
        err(pairText(a1 / 2, a2 / 2), 'Set marginal revenue to zero in each market.', 'That gives the largest revenue; marginal cost has to be brought in.', true),
        err(pairText(p2, p1), 'Swapped the two markets.', 'Each price comes from that market’s own demand line.'),
        err(pairText(c, c), 'Stopped at marginal cost.', 'That is where marginal revenue meets marginal cost; the price is read from demand.'),
        err(samePrice((p1 + p2) / 2), 'Charged the average of the two prices in both markets.', 'Charging different prices is what raises the profit here.'),
      ],
    });
  }),
  verify(q) {
    const lines = linesIn(q.prompt.text);
    const [c] = rupeesIn(q.prompt.text);
    if (lines.length !== 2 || c === undefined) return false;
    const [p1, p2] = lines.map((l) => l.a - l.b * ((l.a - c) / (2 * l.b)));
    return answerText(q) === pairText(p1 ?? NaN, p2 ?? NaN);
  },
};

// ---------------------------------------------------------------- c8 complex: against competition

const gapText = (price: number, output: number, dir: 'higher' | 'lower') => `Price ${rs(price)} ${dir} and output ${units(output)} ${dir === 'higher' ? 'lower' : 'higher'}`;

export const againstCompetitionTemplate: Template<McqQuestion> = {
  ...mcqMeta('monopoly-against-competition', 'c8', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const { line, c, q, price } = monopolyCase(rng);
    const dp = price - c;
    return textMcq(rng, {
      prompt: rich(`An industry has demand ${lineText(line)} and a constant marginal cost of ${rs(c)} at every output, whether it is run by many competitive firms or by one monopolist. How does the monopoly result compare with the competitive result?`),
      conventions: [LINE_UNITS, SINGLE_PRICE, 'Competitive firms produce where price equals marginal cost.'],
      hints: ['Competition: P = MC. Monopoly: MR = MC.', 'Work out the price and output of each, then compare.'],
      working: [
        { title: 'Competition', text: `Price ${rs(c)}; ${line.a} − ${line.b}Q = ${c}, so output is ${units(2 * q)}` },
        { title: 'Monopoly', text: `${line.a} − ${2 * line.b}Q = ${c}, so output is ${units(q)} and price is ${rs(price)}` },
      ],
      explanation: `The monopolist raises the price by ${rs(dp)} and cuts output by ${units(q)} compared with competition. On a straight line with constant marginal cost, output is exactly halved.`,
      correct: gapText(dp, q, 'higher'),
      errors: [
        err(gapText(dp, 2 * q, 'higher'), 'Took the competitive output as the cut in output.', `The cut is the competitive output less the monopoly output of ${units(q)}.`, true),
        err(gapText(line.a - c, q, 'higher'), 'Measured the price gap from the top of the demand line.', 'The monopoly price is on the demand line at the monopoly output, not at its top.'),
        err(gapText(dp, q, 'lower'), 'Got the direction the wrong way round.', 'A monopolist restricts output and raises price.'),
        err(gapText(price, q, 'higher'), 'Gave the monopoly price as the rise.', 'The rise is the monopoly price less the competitive price.'),
      ],
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const [c] = rupeesIn(q.prompt.text);
    if (line === undefined || c === undefined) return false;
    const compete = (line.a - c) / line.b;
    const mono = (line.a - c) / (2 * line.b);
    return answerText(q) === gapText(line.a - line.b * mono - c, compete - mono, 'higher');
  },
};

// ---------------------------------------------------------------- c8 complex: dead-weight loss

export const deadWeightTemplate: Template<McqQuestion> = {
  ...mcqMeta('dead-weight-loss', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.int(1, 4);
    const k = rng.step(5, 30, 5);
    const c = rng.step(20, 120, 10);
    const a = c + 4 * b * k;
    const q = 2 * k;
    const price = c + 2 * b * k;
    const loss = 2 * b * k * k;
    const rise = price - c;
    return numericMcq(rng, {
      prompt: rich(`An industry has demand ${lineText({ a, b })} and a constant marginal cost of ${rs(c)} at every output. It moves from competition to a single monopolist. What is the dead-weight loss?`),
      conventions: [LINE_UNITS, SINGLE_PRICE, 'Competitive firms produce where price equals marginal cost.', 'Dead-weight loss is the value buyers place on the units no longer produced, less what those units would have cost: a triangle under the demand line and above marginal cost.'],
      hints: ['Find both outputs and the monopoly price.', 'Area of the triangle = ½ × price rise × output lost.'],
      working: [
        { title: 'Outputs', text: `Competition: ${units(2 * q)}. Monopoly: ${units(q)}. Output lost: ${units(q)}.` },
        { title: 'Price rise', text: `${rs(price)} − ${rs(c)} = ${rs(rise)}` },
        { title: 'Triangle', text: `½ × ${rs(rise)} × ${q} = ${rs(loss)}` },
      ],
      explanation: `The ${units(q)} no longer produced were worth more to buyers than they cost, and that ${rs(loss)} is lost to everyone. The monopoly profit of ${rs(rise * q)} is a transfer from buyers, not a loss to society as a whole.`,
      answer: loss,
      errors: [
        err(rise * q, 'Gave the rectangle, the monopoly profit.', 'That is a transfer from buyers to the seller. The loss to society is the triangle.', true),
        err((a - c) * q, 'Gave the whole consumer surplus under competition.', 'Buyers keep a part of that, and a part goes to the seller; only the triangle is lost.'),
        err(loss / 2, 'Halved the triangle twice.', 'The ½ in the area is to be used once.'),
        err((price * q) / 2, 'Used the monopoly price in place of the price rise.', 'The height of the triangle is the gap between the monopoly price and marginal cost.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [line] = linesIn(q.prompt.text);
    const [c] = rupeesIn(q.prompt.text);
    if (line === undefined || c === undefined) return false;
    // The surplus at each output, compared directly: total value less total cost under the line.
    const surplus = (x: number) => (line.a - c) * x - (line.b * x * x) / 2;
    const qc = (line.a - c) / line.b;
    return shows(q, surplus(qc) - surplus(qc / 2));
  },
};
