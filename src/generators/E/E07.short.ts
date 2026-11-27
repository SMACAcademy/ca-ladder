/**
 * E07 short-run costs from figures: total and average costs (c4), marginal cost (c5) and how marginal
 * and average costs move together (c6). Curves are given as tables or in words. Each verify reworks
 * the answer from the printed figures by a different route from the generator's schedule.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import { afcAt, atcAt, avcAt, lowestAt, mcFromTotals, tcAt, totalCosts, tvcAt, vShapedMc, type Schedule } from './E07.math';
import {
  CONSTANT_PRICES,
  RUPEES,
  SHORT_RUN,
  WHOLE_UNITS,
  answerText,
  categoryTemplate,
  count,
  err,
  firm,
  mcqMeta,
  numericMcq,
  readNumber,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type Category,
  type McqBody,
} from './E07.shared';

const rs = (n: number) => `₹ ${count(n)}`;
const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const units = (n: number) => `${count(n)} units`;

/** A schedule of `n` units with its lowest marginal cost at unit `lowest`. */
function schedule(rng: Rng, n: number, lowest: number, tfcLow = 200, tfcHigh = 1500): Schedule {
  return { tfc: rng.step(tfcLow, tfcHigh, 50), mc: vShapedMc(rng, n, lowest) };
}

const totalTable = (s: Schedule) =>
  table(
    ['Output (units)', 'Total cost'],
    totalCosts(s).map((tc, q) => [String(q), rs(tc)]),
  );

/** The total cost column of a printed table, starting at output 0. */
const totalsOf = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => readNumber(r[1]));

/** The figure `n` in a sentence such as 'unit 4' or 'output of 4 units', read with a pattern. */
const after = (q: McqQuestion, re: RegExp) => Number((re.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));

// ---------------------------------------------------------------- c4 easy: average total cost

export const atcFromScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('atc-from-schedule', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = schedule(rng, 6, rng.int(2, 3));
    const q = rng.int(2, 6);
    const tc = tcAt(s, q);
    if (!whole(tc / q)) return null;
    const rows = [q - 1, q, q === 6 ? 5 : q + 1].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} has the short-run costs below. What is the average total cost at an output of ${units(q)}?`, [
        table(['Output (units)', 'Total fixed cost', 'Total variable cost'], rows.map((o) => [String(o), rs(s.tfc), rs(tvcAt(s, o))])),
      ]),
      conventions: [SHORT_RUN],
      hints: ['Total cost = total fixed cost + total variable cost.', 'Average total cost = total cost ÷ output.'],
      working: [
        { title: 'Total cost', text: `${rs(s.tfc)} + ${rs(tvcAt(s, q))} = ${rs(tc)}` },
        { title: 'Average total cost', text: `${rs(tc)} ÷ ${q} = ${rs(tc / q)}` },
      ],
      explanation: `Total cost is ${rs(tc)}, so average total cost is ${rs(tc / q)}: average fixed cost plus average variable cost.`,
      answer: tc / q,
      errors: [
        err(avcAt(s, q), 'Left out the fixed cost.', 'That is average variable cost; average total cost includes fixed cost as well.', true),
        err(afcAt(s, q), 'Left out the variable cost.', 'That is average fixed cost; average total cost includes variable cost as well.'),
        err(tc / (q + 1), 'Divided by the next output.', `The question asks about ${units(q)}, so divide by ${q}.`),
        err(s.tfc + avcAt(s, q), 'Added average variable cost to total fixed cost.', 'The two must be on the same basis: add average to average, or total to total.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const o = after(q, /output of ([\d,]+) units/);
    const row = (q.prompt.tables?.[0]?.rows ?? []).find((r) => Number(r[0]) === o);
    if (row === undefined) return false;
    return shows(q, readNumber(row[1]) / o + readNumber(row[2]) / o);
  },
};

// ---------------------------------------------------------------- c4 easy: AFC at a new output

export const afcNewOutputTemplate: Template<McqQuestion> = {
  ...mcqMeta('afc-at-new-output', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const q1 = rng.pick([20, 30, 40, 50, 60, 80, 100, 120]);
    const q2 = rng.pick([25, 40, 50, 60, 75, 80, 100, 150, 200]);
    const a1 = rng.step(30, 150, 5);
    const tfc = a1 * q1;
    const a2 = tfc / q2;
    if (q1 === q2 || !whole(a2)) return null;
    return numericMcq(rng, {
      prompt: rich(`At an output of ${units(q1)}, the average fixed cost of ${firm(rng)} is ${rs(a1)}. What will it be at an output of ${units(q2)} in the same short run?`),
      conventions: [SHORT_RUN],
      hints: ['Total fixed cost does not change with output in the short run.', 'Average fixed cost = total fixed cost ÷ output.'],
      working: [
        { title: 'Total fixed cost', text: `${rs(a1)} × ${q1} = ${rs(tfc)}` },
        { title: 'New average fixed cost', text: `${rs(tfc)} ÷ ${q2} = ${rs(a2)}` },
      ],
      explanation: `Total fixed cost stays at ${rs(tfc)}, so spreading it over ${units(q2)} gives ${rs(a2)}.`,
      answer: a2,
      errors: [
        err(a1, 'Thought average fixed cost stays the same.', 'Total fixed cost stays the same; the average changes with output.', true),
        err((a1 * q2) / q1, 'Moved the average in the same direction as output.', 'Average fixed cost moves in the opposite direction to output, since the same total is spread differently.'),
        err(tfc / (q1 + q2), 'Divided by the two outputs added together.', `The firm produces ${units(q2)}, not both amounts.`),
        err(a1 + (q1 - q2), 'Changed the average by the change in units.', 'The average changes because the same total is divided by a new output.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a1] = rupeesIn(q.prompt.text);
    const [q1, q2] = [...q.prompt.text.matchAll(/output of ([\d,]+) units/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (a1 === undefined || q1 === undefined || q2 === undefined) return false;
    return shows(q, a1 * (q1 / q2));
  },
};

// ---------------------------------------------------------------- c4 medium: AVC from a total cost column

export const avcFromTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('avc-from-total-cost', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = schedule(rng, 6, rng.int(2, 4));
    const q = rng.int(2, 6);
    const tvc = tvcAt(s, q);
    if (!whole(tvc / q)) return null;
    return numericMcq(rng, {
      prompt: rich(`The table gives the short-run total cost of ${firm(rng)}. What is the average variable cost at an output of ${units(q)}?`, [totalTable(s)]),
      conventions: [SHORT_RUN],
      hints: ['Total cost at zero output is the total fixed cost.', 'Average variable cost = (total cost − total fixed cost) ÷ output.'],
      working: [
        { title: 'Total fixed cost', text: `Total cost at zero output: ${rs(s.tfc)}` },
        { title: 'Total variable cost', text: `${rs(tcAt(s, q))} − ${rs(s.tfc)} = ${rs(tvc)}` },
        { title: 'Average variable cost', text: `${rs(tvc)} ÷ ${q} = ${rs(tvc / q)}` },
      ],
      explanation: `With no output there is no variable cost, so the ${rs(s.tfc)} at zero output is fixed cost. The rest of the total cost, ${rs(tvc)}, spread over ${units(q)}, gives ${rs(tvc / q)}.`,
      answer: tvc / q,
      errors: [
        err(atcAt(s, q), 'Divided the whole of total cost by output.', 'That is average total cost; take out the fixed cost first.', true),
        err(afcAt(s, q), 'Divided the fixed cost by output.', 'That is average fixed cost.'),
        err(s.mc[q - 1] ?? NaN, 'Took the last step in total cost.', 'That is the marginal cost of the last unit, not the average over all units.'),
        err(tvc, 'Forgot to divide by output.', 'That is total variable cost; the average is per unit.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const tc = totalsOf(q);
    const o = after(q, /output of ([\d,]+) units/);
    const steps = mcFromTotals(tc).slice(0, o);
    return shows(q, steps.reduce((a, b) => a + b, 0) / o);
  },
};

// ---------------------------------------------------------------- c4 complex: total cost from two averages

export const totalFromAveragesTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-cost-from-averages', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const q1 = rng.pick([40, 50, 60, 80, 100]);
    const q2 = rng.pick([120, 150, 200, 250, 300]);
    const afc = rng.step(40, 120, 5);
    const avc = rng.step(30, 110, 5);
    const tfc = afc * q1;
    const tvc = avc * q2;
    return numericMcq(rng, {
      prompt: rich(`In the short run, ${firm(rng)} has an average fixed cost of ${rs(afc)} at an output of ${units(q1)} and an average variable cost of ${rs(avc)} at an output of ${units(q2)}. What is its total cost at an output of ${units(q2)}?`),
      conventions: [SHORT_RUN],
      hints: ['Find total fixed cost from the output at which average fixed cost is given.', 'Fixed cost is the same at every output, so add it to the variable cost of the larger output.'],
      working: [
        { title: 'Total fixed cost', text: `${rs(afc)} × ${q1} = ${rs(tfc)}` },
        { title: 'Total variable cost', text: `${rs(avc)} × ${q2} = ${rs(tvc)}` },
        { title: 'Total cost', text: `${rs(tfc)} + ${rs(tvc)} = ${rs(tfc + tvc)}` },
      ],
      explanation: `Total fixed cost is ${rs(tfc)} at every output, so total cost at ${units(q2)} is ${rs(tfc + tvc)}.`,
      answer: tfc + tvc,
      errors: [
        err((afc + avc) * q2, 'Used the same average fixed cost at the larger output.', `Average fixed cost falls as output rises. The ${rs(afc)} holds only at ${units(q1)}; the total, ${rs(tfc)}, is what stays the same.`, true),
        err(tvc, 'Left out the fixed cost.', 'That is total variable cost only.'),
        err((afc + avc) * q1, 'Worked at the smaller output.', `The question asks about ${units(q2)}.`),
        err(tfc, 'Left out the variable cost.', 'That is total fixed cost only.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [afc, avc] = rupeesIn(q.prompt.text);
    const [q1, q2] = [...q.prompt.text.matchAll(/output of ([\d,]+) units/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (afc === undefined || avc === undefined || q1 === undefined || q2 === undefined) return false;
    return shows(q, q2 * (avc + (afc * q1) / q2));
  },
};

// ---------------------------------------------------------------- c5 easy: marginal cost from total cost

export const marginalCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-cost-from-total', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = schedule(rng, 5, rng.int(2, 3));
    const q = rng.int(2, 4);
    const m = s.mc[q - 1] ?? 0;
    return numericMcq(rng, {
      prompt: rich(`The table gives the short-run total cost of ${firm(rng)}. What is the marginal cost of unit ${q}?`, [totalTable(s)]),
      conventions: [SHORT_RUN],
      hints: ['Marginal cost of a unit = total cost with it − total cost without it.'],
      working: [{ title: 'Marginal cost', text: `${rs(tcAt(s, q))} − ${rs(tcAt(s, q - 1))} = ${rs(m)}` }],
      explanation: `Producing unit ${q} adds ${rs(m)} to total cost.`,
      answer: m,
      errors: [
        err(atcAt(s, q), 'Worked out average total cost.', 'Marginal cost is the addition to total cost, not total cost per unit.', true),
        err(s.mc[q] ?? NaN, 'Took the step to the next unit.', `The marginal cost of unit ${q} is the step from output ${q - 1} to output ${q}.`),
        err(tvcAt(s, q), 'Subtracted the cost at zero output.', 'That is total variable cost; marginal cost compares two outputs next to each other.'),
        err(tcAt(s, q), 'Read off total cost.', 'Marginal cost is the change in total cost, not its level.'),
        err(s.mc[q - 2] ?? NaN, 'Took the step to the unit before.', `The step from output ${q - 2} to output ${q - 1} is the marginal cost of unit ${q - 1}.`),
        // Offered only when it is exact, so the option shows the slip without rounding.
        ...(Number.isInteger(avcAt(s, q)) ? [err(avcAt(s, q), 'Worked out average variable cost.', 'Taking off the fixed cost and dividing by output gives cost per unit, not the addition made by one more unit.')] : []),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const tc = totalsOf(q);
    const n = after(q, /marginal cost of unit (\d+)/);
    return shows(q, (tc[n] ?? NaN) - (tc[n - 1] ?? NaN));
  },
};

// ---------------------------------------------------------------- c5 medium: marginal cost over a range

export const mcOverRangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-cost-over-a-range', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const q1 = rng.step(20, 90, 10);
    const dq = rng.pick([2, 4, 5, 8, 10]);
    const m = rng.step(30, 150, 5);
    const tc1 = rng.step(4000, 15000, 100);
    const q2 = q1 + dq;
    const tc2 = tc1 + m * dq;
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} has a total cost of ${rs(tc1)} at an output of ${units(q1)} and ${rs(tc2)} at an output of ${units(q2)}. What is the marginal cost per unit over this range?`),
      conventions: [SHORT_RUN, 'Marginal cost per unit = change in total cost ÷ change in output.'],
      hints: ['Divide the change in total cost by the change in output.'],
      working: [
        { title: 'Change in total cost', text: `${rs(tc2)} − ${rs(tc1)} = ${rs(tc2 - tc1)}` },
        { title: 'Change in output', text: `${q2} − ${q1} = ${dq} units` },
        { title: 'Marginal cost', text: `${rs(tc2 - tc1)} ÷ ${dq} = ${rs(m)}` },
      ],
      explanation: `Total cost rises by ${rs(tc2 - tc1)} for ${units(dq)} more, which is ${rs(m)} a unit.`,
      answer: m,
      errors: [
        err(tc2 - tc1, 'Did not divide by the change in output.', `The rise of ${rs(tc2 - tc1)} is for ${units(dq)}, not for one.`, true),
        err(tc2 / q2, 'Worked out average total cost.', 'Average cost divides the whole total; marginal cost divides only the change.'),
        err((tc2 - tc1) / q2, 'Divided by the whole output.', 'The change in cost goes with the change in output, not with all the units.'),
        err(tc1 / q1, 'Worked out average total cost at the first output.', 'Marginal cost is about the added units, not the ones already made.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [tc1, tc2] = rupeesIn(q.prompt.text);
    const [q1, q2] = [...q.prompt.text.matchAll(/output of ([\d,]+) units/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (tc1 === undefined || tc2 === undefined || q1 === undefined || q2 === undefined) return false;
    return shows(q, (tc2 - tc1) / (q2 - q1));
  },
};

// ---------------------------------------------------------------- c5 medium: marginal cost from average total cost

export const mcFromAveragesTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-cost-from-averages', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 6);
    const a = rng.step(60, 200, 10);
    const d = rng.step(20, 60, 5);
    const b = a + d;
    const answer = n * b - (n - 1) * a;
    return numericMcq(rng, {
      prompt: rich(`The average total cost of ${firm(rng)} is ${rs(a)} at an output of ${units(n - 1)} and ${rs(b)} at an output of ${units(n)}. What is the marginal cost of unit ${n}?`),
      conventions: [SHORT_RUN],
      hints: ['Turn each average into a total first: total cost = average total cost × output.', 'Marginal cost is the difference between the two totals.'],
      working: [
        { title: 'Total costs', text: `${rs(a)} × ${n - 1} = ${rs(a * (n - 1))}, and ${rs(b)} × ${n} = ${rs(b * n)}` },
        { title: 'Marginal cost', text: `${rs(b * n)} − ${rs(a * (n - 1))} = ${rs(answer)}` },
      ],
      explanation: `Total cost goes from ${rs(a * (n - 1))} to ${rs(b * n)}, so unit ${n} adds ${rs(answer)}.`,
      answer,
      errors: [
        err(b - a, 'Subtracted the two averages.', 'Marginal cost is the change in total cost, not the change in average cost.', true),
        err(b, 'Took average total cost as marginal cost.', 'The two are equal only where average total cost is lowest.'),
        err(n * b, 'Took total cost as marginal cost.', 'That is the total cost of all the units.'),
        err((a + b) / 2, 'Took the mean of the two averages.', 'Each average is spread over a different number of units, so turn them into totals first.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, b] = rupeesIn(q.prompt.text);
    const n = after(q, /marginal cost of unit (\d+)/);
    if (a === undefined || b === undefined) return false;
    return shows(q, b + (n - 1) * (b - a));
  },
};

// ---------------------------------------------------------------- c5 complex: where diminishing returns set in

const between = (a: number) => `Between units ${a} and ${a + 1}`;

/** Marginal cost's first rise and average total cost's first rise, as the lower unit of each pair. */
function turningPoints(s: Schedule) {
  const units = s.mc.length;
  const firstRise = s.mc.findIndex((m, i) => i > 0 && m > (s.mc[i - 1] ?? 0));
  return { mcTurn: firstRise, atcTurn: lowestAt(1, units, (q) => atcAt(s, q)) };
}

export const diminishingReturnsTemplate: Template<McqQuestion> = {
  ...mcqMeta('diminishing-returns-from-costs', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = schedule(rng, 8, rng.int(3, 4), 100, 400);
    const { mcTurn: k, atcTurn: j } = turningPoints(s);
    if (j === null || j >= 8 || j < k + 2) return null;
    const mcs = s.mc.map(rs).join(', ');
    return textMcq(rng, {
      prompt: rich(`The table gives the short-run total cost of ${firm(rng)}. Between which two units do diminishing marginal returns to the variable input set in?`, [totalTable(s)]),
      conventions: [SHORT_RUN, CONSTANT_PRICES],
      hints: ['Work out marginal cost for each unit.', 'With input prices constant, marginal cost rises when marginal product falls.'],
      working: [
        { title: 'Marginal costs of units 1 to 8', text: mcs },
        { title: 'First rise', text: `Marginal cost falls up to unit ${k} and first rises from unit ${k} to unit ${k + 1}.` },
      ],
      explanation: `While marginal product rises, marginal cost falls. Marginal cost first rises between units ${k} and ${k + 1}, so that is where marginal product starts to fall.`,
      correct: between(k),
      errors: [
        err(between(j), 'Looked for the rise in average total cost.', 'Diminishing returns show first in marginal cost; average total cost goes on falling until marginal cost has climbed above it.', true),
        err(between(k - 1), 'Picked the last fall in marginal cost.', 'Marginal cost is still falling there, so marginal product is still rising.'),
        err(between(k + 1), 'Picked the second rise in marginal cost.', 'Returns have already started to diminish at the first rise.'),
      ],
    });
  }),
  verify(q) {
    const mc = mcFromTotals(totalsOf(q));
    const at = mc.findIndex((m, i) => i > 0 && m > (mc[i - 1] ?? Infinity));
    return answerText(q) === between(at);
  },
};

// ---------------------------------------------------------------- c5 complex: a rise in fixed cost

const both = (m: number, a: number) => `Marginal cost ${rs(m)}; average total cost ${rs(a)}`;

export const fixedCostRiseTemplate: Template<McqQuestion> = {
  ...mcqMeta('rise-in-fixed-cost', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = schedule(rng, 6, rng.int(2, 3));
    const q = rng.int(2, 5);
    const a = atcAt(s, q);
    const per = rng.step(10, 60, 5);
    const rise = per * q;
    const m = s.mc[q - 1] ?? 0;
    if (!whole(a)) return null;
    return textMcq(rng, {
      prompt: rich(`The table gives the short-run total cost of ${firm(rng)}. Its daily rent then goes up by ${rs(rise)}, and nothing else changes. What are the marginal cost of unit ${q} and the average total cost at an output of ${units(q)} after the rise?`, [totalTable(s)]),
      conventions: [SHORT_RUN, 'The rent is a fixed cost, and the table is for one day.'],
      hints: ['A fixed cost is the same at every output, so what happens to the step from one output to the next?', 'Spread the extra rent over the output to find the change in the average.'],
      working: [
        { title: 'Marginal cost', text: `${rs(tcAt(s, q))} − ${rs(tcAt(s, q - 1))} = ${rs(m)}; the extra rent is in both totals, so this does not change.` },
        { title: 'Average total cost', text: `${rs(a)} + ${rs(rise)} ÷ ${q} = ${rs(a + per)}` },
      ],
      explanation: `Marginal cost depends only on variable cost, so it stays at ${rs(m)}. Average total cost rises by the extra average fixed cost, ${rs(per)}, to ${rs(a + per)}.`,
      correct: both(m, a + per),
      errors: [
        err(both(m + per, a + per), 'Thought a rise in fixed cost raises marginal cost.', 'Marginal cost is independent of fixed cost, because fixed cost does not change with output.', true),
        err(both(m, a), 'Thought a rise in fixed cost leaves average total cost alone.', 'Average total cost includes average fixed cost, which has gone up.'),
        err(both(m + rise, a + rise), 'Added the whole rise to each per-unit figure.', `The rise is one amount for the day; per unit it is ${rs(per)} at this output, and it does not enter marginal cost.`),
      ],
    });
  }),
  verify(q) {
    const tc = totalsOf(q);
    const [rise] = rupeesIn(q.prompt.text);
    const n = after(q, /marginal cost of unit (\d+)/);
    if (rise === undefined) return false;
    return answerText(q) === both((tc[n] ?? NaN) - (tc[n - 1] ?? NaN), ((tc[n] ?? NaN) + rise) / n);
  },
};

// ---------------------------------------------------------------- c6 easy: a curve in words

export const CURVES: Category[] = [
  {
    name: 'Total fixed cost',
    meaning: 'the same amount at every output, so it is a horizontal straight line.',
    confused: 'Average fixed cost',
    scenes: ['A horizontal straight line that starts on the cost axis and stays at the same height at every output.'],
  },
  {
    name: 'Total variable cost',
    meaning: 'zero at no output, then rising, first at a decreasing rate and then at an increasing rate.',
    confused: 'Total cost',
    scenes: ['A curve that starts from the origin and rises throughout, gently at first and then more and more steeply.'],
  },
  {
    name: 'Total cost',
    meaning: 'total fixed cost plus total variable cost, so it starts above zero and has the same slope as total variable cost.',
    confused: 'Total variable cost',
    scenes: ['A curve that starts above zero on the cost axis and rises, keeping a constant vertical distance above total variable cost.'],
  },
  {
    name: 'Average fixed cost',
    meaning: 'a fixed total spread over more and more units, so it falls throughout and never reaches zero.',
    confused: 'Average variable cost',
    scenes: ['A curve that slopes downward along its whole length and comes closer and closer to the output axis without touching it.'],
  },
  {
    name: 'Average variable cost',
    meaning: 'variable cost per unit: it falls, reaches a minimum and rises, and it lies below average total cost.',
    confused: 'Average total cost',
    scenes: ['A U-shaped curve that lies below average total cost, with the gap between the two narrowing as output grows.'],
  },
  {
    name: 'Average total cost',
    meaning: 'average fixed cost plus average variable cost; it is U-shaped and its lowest point is where marginal cost meets it.',
    confused: 'Average variable cost',
    scenes: ['A U-shaped curve whose height at any output is the sum of average fixed cost and average variable cost.'],
  },
  {
    name: 'Marginal cost',
    meaning: 'the addition to total cost from one more unit; it falls and then rises, with its lowest point at the point of inflexion of total cost.',
    confused: 'Average total cost',
    scenes: ['A U-shaped curve that reaches its lowest point where the total cost curve changes from rising at a decreasing rate to rising at an increasing rate.'],
  },
];

export const curveInWordsTemplate = categoryTemplate({
  name: 'cost-curve-in-words',
  conceptId: 'c6',
  difficulty: 'easy',
  categories: CURVES,
  ask: 'Which cost curve is this?',
  hint: 'Ask where the curve starts, whether it rises, falls or does both, and what it stays close to.',
});

// ---------------------------------------------------------------- c6 medium: where average cost goes next

const FALLS = 'It falls, because the next unit costs less than the average so far';
const RISES = 'It rises, because the next unit costs more than the average so far';
const SAME = 'It stays the same, because the next unit costs exactly the average so far';
const RISES_MC = 'It rises, because marginal cost is rising';
const FALLS_AFC = 'It falls, because average fixed cost keeps falling';
const SAME_TFC = 'It stays the same, because total fixed cost does not change';
const FALLS_MISREAD = 'It falls, because marginal cost is below average total cost';

export const atcAfterNextUnitTemplate: Template<McqQuestion> = {
  ...mcqMeta('average-cost-after-next-unit', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const q = rng.int(5, 20);
    const a = rng.step(120, 300, 10);
    const way = rng.pick(['falls', 'rises', 'same'] as const);
    const m0 = a - rng.step(30, 70, 10);
    const m1 = way === 'falls' ? a - rng.step(10, 20, 5) : way === 'same' ? a : a + rng.step(10, 60, 10);
    if (m1 <= m0) return null;
    const next = (q * a + m1) / (q + 1);
    if (way !== 'same' && Math.round(next) === a) return null;
    const correct = way === 'falls' ? FALLS : way === 'rises' ? RISES : SAME;
    const riseWhy = 'A rising marginal cost does not by itself raise the average: what matters is whether the next unit costs more or less than the average.';
    const afcWhy = 'Average fixed cost does keep falling, but average total cost also depends on average variable cost; compare marginal cost with the average to see the net effect.';
    const errors =
      way === 'falls'
        ? [err(RISES_MC, 'Thought a rising marginal cost means a rising average.', riseWhy, true), err(RISES, 'Misread the next unit’s cost as above the average.', `The next unit costs ${rs(m1)}, which is below the average of ${rs(a)}.`), err(SAME_TFC, 'Looked only at fixed cost.', 'Average total cost depends on the cost of the next unit as well.')]
        : way === 'rises'
          ? [err(FALLS_AFC, 'Looked only at average fixed cost.', afcWhy, true), err(FALLS_MISREAD, 'Compared the last unit, not the next one.', `The next unit costs ${rs(m1)}, which is above the average of ${rs(a)}.`), err(SAME_TFC, 'Looked only at fixed cost.', 'Average total cost depends on the cost of the next unit as well.')]
          : [err(RISES_MC, 'Thought a rising marginal cost means a rising average.', riseWhy, true), err(FALLS_AFC, 'Looked only at average fixed cost.', afcWhy), err(FALLS_MISREAD, 'Compared the last unit, not the next one.', `The next unit costs ${rs(m1)}, exactly the average.`)];
    return textMcq(rng, {
      prompt: rich(`The table gives figures for ${firm(rng)}. What happens to average total cost when output goes from ${q} to ${q + 1} units?`, [
        table(
          ['Output (units)', 'Average total cost', 'Marginal cost of the last unit'],
          [
            [String(q), rs(a), rs(m0)],
            [String(q + 1), '—', rs(m1)],
          ],
        ),
      ]),
      conventions: [SHORT_RUN],
      hints: ['Compare the cost of the next unit with the average so far.', 'Think of a batting average: one more innings below the average pulls it down.'],
      working: [
        { title: 'Compare', text: `Unit ${q + 1} costs ${rs(m1)}, against an average of ${rs(a)} so far.` },
        { title: 'Check', text: `New total ${rs(q * a)} + ${rs(m1)} = ${rs(q * a + m1)}, spread over ${q + 1} units, gives ${rs(next)} to the nearest rupee.` },
      ],
      explanation: `What moves an average is how the new unit compares with it. Marginal cost below the average pulls it down, above pushes it up, and equal leaves it alone. Here the new average is ${rs(next)} to the nearest rupee, against ${rs(a)}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const n = readNumber(rows[0]?.[0]);
    const a = readNumber(rows[0]?.[1]);
    const m = readNumber(rows[1]?.[2]);
    const after2 = (n * a + m) / (n + 1);
    const want = after2 < a - 1e-9 ? FALLS : after2 > a + 1e-9 ? RISES : SAME;
    return answerText(q) === want;
  },
};

// ---------------------------------------------------------------- c6 complex: the output of lowest average cost

export const lowestAtcTemplate: Template<McqQuestion> = {
  ...mcqMeta('lowest-average-total-cost', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = schedule(rng, 8, rng.int(2, 3), 200, 900);
    const atc = lowestAt(1, 8, (q) => atcAt(s, q));
    const avc = lowestAt(1, 8, (q) => avcAt(s, q));
    const mc = lowestAt(1, 8, (q) => s.mc[q - 1] ?? 0);
    if (atc === null || avc === null || mc === null || atc >= 8 || new Set([atc, avc, mc]).size < 3) return null;
    const prev = atcAt(s, atc - 1);
    const next = atcAt(s, atc + 1);
    const low = Math.round(atcAt(s, atc));
    if (Math.round(prev) === low || Math.round(next) === low) return null;
    return textMcq(rng, {
      prompt: rich(`The table gives the short-run total cost of ${firm(rng)}. At which output is average total cost the lowest?`, [totalTable(s)]),
      conventions: [SHORT_RUN, WHOLE_UNITS],
      hints: ['Divide total cost by output at each level, leaving out output zero.', 'Average total cost keeps falling as long as marginal cost is below it.'],
      working: [
        { title: 'Near the lowest point', text: `Average total cost is ${rs(Math.round(prev))} at ${units(atc - 1)}, ${rs(low)} at ${units(atc)} and ${rs(Math.round(next))} at ${units(atc + 1)}, each to the nearest rupee.` },
        { title: 'Why it turns there', text: `Unit ${atc + 1} costs ${rs(s.mc[atc] ?? 0)}, which is more than the average at ${units(atc)}, so the average starts to rise.` },
      ],
      explanation: `Average total cost is lowest at ${units(atc)}. Marginal cost reaches its own lowest point earlier, at ${units(mc)}, and average variable cost at ${units(avc)}.`,
      correct: units(atc),
      errors: [
        err(units(mc), 'Took the output of lowest marginal cost.', 'Marginal cost turns up first; average total cost goes on falling until marginal cost climbs above it.', true),
        err(units(avc), 'Took the output of lowest average variable cost.', 'Average total cost includes average fixed cost, which is still falling there, so its lowest point comes later.'),
        err(units(8), 'Thought average cost keeps falling to the largest output.', 'Rising marginal cost pushes the average up in the end.'),
        err('1 unit', 'Took the smallest output, where total cost is lowest.', 'Total cost is lowest there only because so little is made, and the whole fixed cost falls on that one unit.'),
      ],
    });
  }),
  verify(q) {
    const tc = totalsOf(q);
    const avg = tc.map((v, n) => (n === 0 ? Infinity : v / n));
    return readNumber(answerText(q)) === avg.indexOf(Math.min(...avg));
  },
};
