/**
 * E06 production optimisation (c9): isoquant schedules and the marginal rate of technical
 * substitution, iso-cost lines, and the least-cost combination. Each verify recomputes from the
 * printed table or prompt.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { statementTemplate, type Statement } from './E01.shared';
import {
  FACTORIES,
  MRTS_MEANS,
  PLAIN2,
  SAME_OUTPUT,
  TWO_DP,
  WHOLE_OUTLAY,
  answerText,
  count,
  err,
  mcqMeta,
  numbersIn,
  numericMcq,
  own,
  rupeesIn,
  shows,
  textMcq,
  unitsFormat,
  withRetries,
  type McqBody,
} from './E06.shared';
import { formatRupees } from '@/engine/math/money';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Falling steps of Y per unit of X: each smaller than the last, so the isoquant is convex. */
const MRTS_RUNS: readonly (readonly number[])[] = [
  [6, 4, 3, 2],
  [5, 4, 2, 1],
  [8, 5, 3, 2],
  [7, 4, 3, 1],
  [9, 6, 4, 2],
  [10, 6, 3, 2],
];

interface Iso {
  x: number[];
  y: number[];
  dx: number;
  steps: readonly number[];
}

function makeIso(rng: Rng, dx: number): Iso {
  const steps = rng.pick(MRTS_RUNS);
  const low = rng.int(2, 8);
  const x0 = rng.int(1, 4);
  const x = [x0, ...steps.map((_, i) => x0 + (i + 1) * dx)];
  const y = [low];
  for (let i = steps.length - 1; i >= 0; i--) y.unshift((y[0] as number) + (steps[i] as number) * dx);
  return { x, y, dx, steps };
}

const isoTable = (iso: Iso) =>
  table(
    ['Combination', 'Factor X (units)', 'Factor Y (units)'],
    iso.x.map((v, i) => [LETTERS[i] as string, String(v), String(iso.y[i])]),
  );

const readIso = (q: McqQuestion) => {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  return { names: rows.map((r) => r[0] ?? ''), x: rows.map((r) => Number(r[1])), y: rows.map((r) => Number(r[2])) };
};

// ---------------------------------------------------------------- MRTS

export const mrtsTwoCombinationsTemplate: Template<McqQuestion> = {
  ...mcqMeta('mrts-two-combinations', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FACTORIES);
    const dx = rng.pick([1, 2, 3]);
    const iso = makeIso(rng, dx);
    const i = rng.int(0, 3);
    const [x1, x2, y1, y2] = [iso.x[i], iso.x[i + 1], iso.y[i], iso.y[i + 1]] as [number, number, number, number];
    const dy = y1 - y2;
    const answer = dy / dx;
    const a = LETTERS[i] as string;
    const b = LETTERS[i + 1] as string;
    return numericMcq(rng, {
      prompt: rich(`The table gives combinations of two factors with which ${firm} can make the same output. What is the marginal rate of technical substitution of X for Y between ${a} and ${b}?`, [isoTable(iso)]),
      conventions: [SAME_OUTPUT, MRTS_MEANS, TWO_DP],
      hints: ['MRTS = units of Y given up ÷ extra units of X gained.'],
      working: [
        { title: 'Y given up', text: `${y1} − ${y2} = ${dy}` },
        { title: 'X gained', text: `${x2} − ${x1} = ${dx}` },
        { title: 'MRTS', text: `${dy} ÷ ${dx} = ${answer.toFixed(2)}` },
      ],
      explanation: `Between ${a} and ${b}, the firm gives up ${dy} units of Y for ${dx} of X, which is ${answer.toFixed(2)} units of Y per unit of X.`,
      answer,
      errors: [
        err(dx / dy, 'Turned the ratio upside down.', 'The MRTS of X for Y is the Y given up per unit of X gained.', true),
        err(y2 / x2, 'Divided the level of Y by the level of X.', 'MRTS uses the changes between two combinations, not the amounts at one.'),
        err(y1 / x1, 'Divided the starting Y by the starting X.', 'MRTS uses the changes between two combinations.'),
        err(dy, 'Stopped at the change in Y.', `X changes by ${dx} units, so the change in Y is divided by ${dx}.`),
      ],
      format: PLAIN2,
    });
  }),
  verify(q) {
    const { names, x, y } = readIso(q);
    const m = /between ([A-E]) and ([A-E])\?/.exec(q.prompt.text);
    const i = names.indexOf(m?.[1] ?? '');
    const j = names.indexOf(m?.[2] ?? '');
    if (i < 0 || j < 0) return false;
    return shows(q, ((y[i] as number) - (y[j] as number)) / ((x[j] as number) - (x[i] as number)));
  },
};

// ---------------------------------------------------------------- iso-cost lines

const PRICES: readonly [number, number, number][] = [
  [20, 50, 2000],
  [25, 40, 2000],
  [40, 80, 4800],
  [50, 20, 3000],
  [30, 60, 3600],
  [60, 40, 4800],
  [80, 50, 8000],
  [100, 40, 6000],
  [200, 100, 20000],
  [150, 300, 18000],
  [250, 100, 15000],
  [500, 200, 50000],
];

export const isocostEndPointsTemplate: Template<McqQuestion> = {
  ...mcqMeta('isocost-end-points', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FACTORIES);
    const [px, py, c] = rng.pick(PRICES);
    const m = rng.pick([1, 2, 3]);
    const outlay = c * m;
    const askX = rng.bool();
    const [own_, other, name] = askX ? [px, py, 'X'] : [py, px, 'Y'];
    const answer = outlay / own_;
    const fmt = unitsFormat(`units of ${name}`);
    return numericMcq(rng, {
      prompt: rich(`${firm} has an outlay of ${formatRupees(outlay)} to spend on factors X and Y. Factor X costs ${formatRupees(px)} a unit and factor Y costs ${formatRupees(py)} a unit. At the end of its iso-cost line where all the outlay goes on factor ${name}, how many units does it buy?`),
      conventions: [WHOLE_OUTLAY],
      hints: ['At the end of the line, the firm buys only one factor.'],
      working: [{ title: 'Units', text: `${formatRupees(outlay)} ÷ ${formatRupees(own_)} = ${count(answer)}` }],
      explanation: `With all the outlay on factor ${name}, the firm buys ${count(answer)} units.`,
      answer,
      errors: [
        err(outlay / other, 'Divided by the price of the other factor.', `That is the number of units of the other factor; factor ${name} costs ${formatRupees(own_)}.`, true),
        err(outlay / (px + py), 'Divided by the two prices added together.', 'That gives equal units of both factors, not the end of the line.'),
        err((outlay - other) / own_, 'Kept back the price of one unit of the other factor.', 'At the end of the line none of the other factor is bought.'),
        err(outlay / (2 * own_), 'Spent only half the outlay.', 'At the end of the line the whole outlay goes on one factor.'),
      ],
      format: fmt,
    });
  }),
  verify(q) {
    const r = rupeesIn(q.prompt.text);
    const [outlay, px, py] = r;
    const name = /on factor ([XY]), how many/.exec(q.prompt.text)?.[1];
    if (outlay === undefined || px === undefined || py === undefined) return false;
    return Math.abs(numbersIn(answerText(q))[0] as number) === outlay / (name === 'X' ? px : py);
  },
};

export const isocostOtherInputTemplate: Template<McqQuestion> = {
  ...mcqMeta('isocost-other-input', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FACTORIES);
    const [px, py, c] = rng.pick(PRICES);
    const m = rng.pick([1, 2, 3]);
    const outlay = c * m;
    const maxX = outlay / px;
    const x = rng.int(2, Math.floor(maxX) - 2);
    const left = outlay - px * x;
    const answer = left / py;
    if (!Number.isInteger(answer) || answer <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${firm} has an outlay of ${formatRupees(outlay)}. Factor X costs ${formatRupees(px)} a unit and factor Y costs ${formatRupees(py)} a unit. If the firm is on its iso-cost line and buys ${x} units of X, how many units of Y does it buy?`),
      conventions: [WHOLE_OUTLAY],
      hints: ['Take the cost of X out of the outlay, then divide what is left by the price of Y.'],
      working: [
        { title: 'Spent on X', text: `${x} × ${formatRupees(px)} = ${formatRupees(px * x)}` },
        { title: 'Left for Y', text: `${formatRupees(outlay)} − ${formatRupees(px * x)} = ${formatRupees(left)}` },
        { title: 'Units of Y', text: `${formatRupees(left)} ÷ ${formatRupees(py)} = ${count(answer)}` },
      ],
      explanation: `All points on an iso-cost line cost the same, so ${formatRupees(left)} is left for Y and buys ${count(answer)} units.`,
      answer,
      errors: [
        err(outlay / py, 'Spent the whole outlay on Y.', 'Part of the outlay has already gone on X.', true),
        err((outlay - py * x) / px, 'Swapped the two prices.', `X costs ${formatRupees(px)} and Y costs ${formatRupees(py)}.`),
        err((outlay - x) / py, 'Took the units of X away from the rupees.', 'Units must first be turned into rupees by multiplying by the price.'),
        err(left / px, 'Divided what was left by the price of X.', 'What is left is spent on Y.'),
      ],
      format: unitsFormat('units of Y'),
    });
  }),
  verify(q) {
    const [outlay, px, py] = rupeesIn(q.prompt.text);
    const x = Number(/buys (\d+) units of X/.exec(q.prompt.text)?.[1]);
    if (outlay === undefined || px === undefined || py === undefined) return false;
    return numbersIn(answerText(q))[0] === (outlay - px * x) / py;
  },
};

// ---------------------------------------------------------------- least cost

const argMin = (xs: number[]) => xs.indexOf(Math.min(...xs));

export const leastCostCombinationTemplate: Template<McqQuestion> = {
  ...mcqMeta('least-cost-combination', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FACTORIES);
    const iso = makeIso(rng, 1);
    const px = rng.pick([20, 30, 40, 50, 60, 80, 100, 120]);
    const py = rng.pick([10, 20, 25, 30, 40, 50, 60]);
    const costs = iso.x.map((x, i) => px * x + py * (iso.y[i] as number));
    const best = argMin(costs);
    if (costs.filter((c) => c === costs[best]).length !== 1) return null;
    const swappedCosts = iso.x.map((x, i) => py * x + px * (iso.y[i] as number));
    const swapped = argMin(swappedCosts);
    const units = iso.x.map((x, i) => x + (iso.y[i] as number));
    const fewest = argMin(units);
    if (units.filter((u) => u === units[fewest]).length !== 1) return null;
    const combo = (i: number) => `Combination ${LETTERS[i] as string}`;
    const named = [
      { i: swapped, mistake: 'Swapped the prices of X and Y.', why: `X costs ${formatRupees(px)} and Y costs ${formatRupees(py)}.` },
      { i: fewest, mistake: 'Chose the combination with the fewest units in all.', why: 'Units of different factors cost different amounts, so rupees must be compared.' },
      { i: 0, mistake: 'Looked only at the price of X.', why: 'The combination with the least X has a lot of Y, which must also be paid for.' },
      { i: iso.x.length - 1, mistake: 'Looked only at the price of Y.', why: 'The combination with the least Y has a lot of X, which must also be paid for.' },
      { i: best - 1, mistake: 'Stopped substituting one step too soon.', why: 'The next step still saves more on Y than it adds on X.' },
      { i: best + 1, mistake: 'Went one step past the least-cost point.', why: 'That last step adds more on X than it saves on Y.' },
    ];
    const seen = new Set<number>([best]);
    const shown = named
      .filter((n) => {
        if (seen.has(n.i)) return false;
        seen.add(n.i);
        return true;
      })
      .slice(0, 3);
    if (best === 0 || best === iso.x.length - 1 || shown.length !== 3) return null;
    return textMcq(rng, {
      prompt: rich(`The table gives combinations of two factors with which ${firm} can make the same output. Factor X costs ${formatRupees(px)} a unit and factor Y costs ${formatRupees(py)} a unit. Which combination is the producer’s equilibrium?`, [isoTable(iso)]),
      conventions: [SAME_OUTPUT, 'The producer’s equilibrium is the combination that gives this output at the least cost.'],
      hints: ['Cost of a combination = units of X × price of X + units of Y × price of Y.'],
      working: [
        { title: 'Cost of each', text: costs.map((c, i) => `${LETTERS[i] as string}: ${formatRupees(c)}`).join('; ') },
        { title: 'Least', text: `${combo(best)} costs least, at ${formatRupees(costs[best] as number)}.` },
      ],
      explanation: `${combo(best)} gives the output at the lowest outlay, ${formatRupees(costs[best] as number)}. All the others lie on a higher iso-cost line.`,
      correct: combo(best),
      errors: shown.map((n, idx) => err(combo(n.i), n.mistake, n.why, idx === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const { names, x, y } = readIso(q);
    const [px, py] = rupeesIn(q.prompt.text);
    if (px === undefined || py === undefined) return false;
    const costs = x.map((v, i) => px * v + py * (y[i] as number));
    return answerText(q) === `Combination ${names[argMin(costs)] as string}`;
  },
};

const MORE_X = 'Use more X and less Y';
const MORE_Y = 'Use more Y and less X';
const STAY = 'Stay at the present combination';
const SHRINK = 'Cut X and Y in the same proportion';

const unitsY = (n: number) => `${n} ${n === 1 ? 'unit' : 'units'} of Y`;

const PRICE_PAIRS: readonly [number, number][] = [
  [20, 10],
  [30, 10],
  [40, 20],
  [60, 20],
  [50, 25],
  [10, 20],
  [20, 40],
  [25, 50],
  [40, 10],
  [90, 30],
];

export const substituteVerdictTemplate: Template<McqQuestion> = {
  ...mcqMeta('substitute-verdict', 'c9', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FACTORIES);
    const [px, py] = rng.pick(PRICE_PAIRS);
    const ratio = px / py;
    const mrts = rng.pick([0.25, 0.5, 1, 2, 3, 4, 6]);
    const right = mrts > ratio ? MORE_X : mrts < ratio ? MORE_Y : STAY;
    const key = right === STAY ? MORE_X : right === MORE_X ? MORE_Y : MORE_X;
    const flip = [MORE_X, MORE_Y].filter((v) => v !== right);
    const errors = [
      ...flip.map((v) =>
        err(v, v === key && right !== STAY ? 'Read the comparison the wrong way round.' : 'Thought the firm can still cut its cost by changing the mix.', `MRTS is the Y that one unit of X can replace; the price ratio is the Y that one unit of X costs. MRTS here is ${mrts} and the ratio is ${ratio}.`, v === key ? true : undefined),
      ),
      ...(right === STAY ? [] : [err(STAY, 'Thought any point on the isoquant is the best one.', 'The least-cost point is where MRTS equals the price ratio.')]),
      err(SHRINK, 'Cut output to cut cost.', 'The output is fixed, and cutting both inputs would move the firm to a lower output.'),
    ];
    return textMcq(rng, {
      prompt: rich(`${firm} must make a fixed output. At its present combination, the marginal rate of technical substitution of X for Y is ${mrts}. Factor X costs ${formatRupees(px)} a unit and factor Y costs ${formatRupees(py)} a unit. What should it do to make this output at the least cost?`),
      conventions: [MRTS_MEANS, 'The isoquant is convex to the origin, so MRTS falls as more X is used.', 'At the least-cost combination the isoquant touches the iso-cost line, so MRTS equals price of X ÷ price of Y.'],
      hints: ['Compare MRTS with price of X ÷ price of Y.', 'MRTS above the price ratio means X is the better buy; MRTS below it means Y is.'],
      working: [
        { title: 'Price ratio', text: `${formatRupees(px)} ÷ ${formatRupees(py)} = ${ratio}` },
        { title: 'Compare', text: `MRTS is ${mrts} and the price ratio is ${ratio}.` },
      ],
      explanation:
        right === STAY
          ? `MRTS equals the price ratio, so the isoquant touches the iso-cost line here: this is the least-cost combination.`
          : right === MORE_X
            ? `One unit of X can replace ${unitsY(mrts)} but costs only as much as ${unitsY(ratio)}, so X is the better buy: use more X and less Y until the two are equal.`
            : `One unit of X replaces only ${unitsY(mrts)} but costs as much as ${unitsY(ratio)}, so X is the poorer buy: use more Y and less X until the two are equal.`,
      correct: right,
      errors,
    });
  }),
  verify(q) {
    const mrts = Number(/for Y is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    const [px, py] = rupeesIn(q.prompt.text);
    if (px === undefined || py === undefined) return false;
    const diff = mrts * py - px;
    return answerText(q) === (diff > 0 ? MORE_X : diff < 0 ? MORE_Y : STAY);
  },
};

// ---------------------------------------------------------------- properties

export const ISOQUANT_STATEMENTS: Statement[] = [
  { text: 'An isoquant shows all the combinations of inputs that give the same output.', truth: true, reason: 'It is also called an equal-product curve or a production indifference curve.', mistake: 'Thought an isoquant shows combinations of the same cost.', why: 'Equal cost is the iso-cost line.' },
  { text: 'An isoquant slopes downward because, to keep output the same, more of one factor must go with less of the other.', truth: true, reason: 'With both factors productive, having more of both would raise output.', mistake: 'Thought both factors can rise on one isoquant.', why: 'Output would then not stay the same.' },
  { text: 'An isoquant is convex to the origin because MRTS diminishes along it.', truth: true, reason: 'Each extra unit of X replaces less Y than the unit before.', mistake: 'Thought MRTS is constant along an isoquant.', why: 'Diminishing MRTS gives the convex shape.' },
  { text: 'Two isoquants cannot intersect.', truth: true, reason: 'One combination cannot yield two different outputs under the same technology.', mistake: 'Thought isoquants can cross.', why: 'The crossing point would have two output levels.' },
  { text: 'All points on one iso-cost line cost the firm the same amount.', truth: true, reason: 'The line shows the combinations a firm can buy with a given outlay.', mistake: 'Thought the cost differs along the line.', why: 'The outlay is the same along the line.' },
  { text: 'Unlike satisfaction on an indifference curve, the output on an isoquant can be measured in units.', truth: true, reason: 'An isoquant can be labelled with a quantity of output.', mistake: 'Thought an isoquant has only an ordinal meaning.', why: 'Physical output is measurable.' },
  { text: 'A higher isoquant shows a lower output.', truth: false, reason: 'An isoquant farther to the right shows a higher output.', mistake: 'Read the map of isoquants the wrong way round.', why: 'More inputs give more output.' },
  { text: 'The least-cost combination is where the isoquant cuts the iso-cost line twice.', truth: false, reason: 'The least-cost point is the tangency of the isoquant with an iso-cost line.', mistake: 'Took a crossing for the tangency.', why: 'A crossing means a lower iso-cost line can still reach the isoquant.' },
  { text: 'Points on an isoquant all cost the firm the same amount.', truth: false, reason: 'They give the same output; their cost differs, which is why the firm looks for the cheapest.', mistake: 'Mixed up an isoquant with an iso-cost line.', why: 'Equal output does not mean equal cost.' },
  { text: 'An iso-cost line shows the combinations that give the same output.', truth: false, reason: 'It shows the combinations that can be bought with a given outlay.', mistake: 'Mixed up an iso-cost line with an isoquant.', why: 'One shows equal cost, the other equal output.' },
  { text: 'Isoquants slope upward from left to right.', truth: false, reason: 'They slope downward: more of one input goes with less of the other.', mistake: 'Got the slope of an isoquant wrong.', why: 'Output stays the same only if one input falls as the other rises.' },
];

export const isoquantIdeasTemplate = own(
  statementTemplate({
    name: 'isoquant-ideas',
    conceptId: 'c9',
    difficulty: 'easy',
    leads: [() => 'Think about isoquants and iso-cost lines.', (c) => `${c.who} has written four sentences on isoquants.`],
    statements: ISOQUANT_STATEMENTS,
    hints: ['An isoquant is equal output; an iso-cost line is equal outlay. The firm wants the tangency of the two.'],
  }),
);

export const nextRowTemplate: Template<McqQuestion> = {
  ...mcqMeta('isoquant-missing-row', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FACTORIES);
    const dx = rng.pick([2, 3]);
    const iso = makeIso(rng, dx);
    const i = rng.int(0, 2);
    const m = iso.steps[i] as number;
    const y1 = iso.y[i] as number;
    const x1 = iso.x[i] as number;
    const x2 = iso.x[i + 1] as number;
    const answer = iso.y[i + 1] as number;
    return numericMcq(rng, {
      prompt: rich(`${firm} can make a given output with ${x1} units of factor X and ${y1} units of factor Y. Along its isoquant the marginal rate of technical substitution of X for Y is ${m} over this step. How many units of Y does it need to make the same output with ${x2} units of X?`),
      conventions: [MRTS_MEANS],
      hints: ['Y given up = MRTS × extra units of X.'],
      working: [
        { title: 'Extra X', text: `${x2} − ${x1} = ${dx}` },
        { title: 'Y given up', text: `${m} × ${dx} = ${m * dx}` },
        { title: 'Y needed', text: `${y1} − ${m * dx} = ${answer}` },
      ],
      explanation: `${dx} more units of X replace ${m * dx} units of Y, leaving ${answer} units of Y.`,
      answer,
      errors: [
        err(y1 - m, 'Gave up the MRTS only once.', `X rises by ${dx} units, so Y falls by ${m} for each of them.`, true),
        err(y1 + m * dx, 'Added to Y.', 'On an isoquant, more of X goes with less of Y.'),
        err(m * dx, 'Stopped at the Y given up.', 'That is the fall in Y, not the amount left.'),
        err(y1 - m * x2, 'Multiplied the MRTS by all the X, not the extra X.', 'Only the extra units of X replace Y.'),
      ],
      format: unitsFormat('units of Y'),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const x1 = Number(/with (\d+) units of factor X/.exec(t)?.[1]);
    const y1 = Number(/and (\d+) units of factor Y/.exec(t)?.[1]);
    const m = Number(/for Y is (\d+) over/.exec(t)?.[1]);
    const x2 = Number(/output with (\d+) units of X/.exec(t)?.[1]);
    return numbersIn(answerText(q))[0] === y1 - m * (x2 - x1);
  },
};
