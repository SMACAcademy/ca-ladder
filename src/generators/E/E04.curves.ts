/**
 * E04 ordinal analysis: indifference curves and MRS (c6), their properties (c7), the budget line
 * (c8) and the consumer's equilibrium (c9). Curves are given as schedules or described in words; no
 * question asks a learner to read a picture. Each figure verify reworks the answer from the print.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  ALL_SPENT,
  DECIMAL,
  GOODS,
  MORE_IS_BETTER,
  MRS_POSITIVE,
  SAME_SATISFACTION,
  amount,
  amountsIn,
  answerIs,
  answerText,
  bundle,
  columnOf,
  count,
  err,
  exactAt,
  figureMcq,
  goodFigure,
  goodPair,
  mcqMeta,
  numbersIn,
  person,
  qty,
  rowsOf,
  rupees,
  shows,
  textMcq,
  withRetries,
  wordTemplate,
  type McqBody,
} from './E04.shared';

const at = <T,>(xs: readonly T[], i: number) => xs[i] as T;

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

// ---------------------------------------------------------------- c6: indifference curves and MRS

export const icMeaningTemplate = wordTemplate('meaning-of-indifference-curve', 'c6', 'easy', [
  {
    stem: 'What does an indifference curve show?',
    correct: 'All combinations of two goods that give the consumer the same satisfaction',
    wrong: [
      err('All combinations of two goods that cost the consumer the same', 'Described the budget line.', 'Equal cost is the budget line; equal satisfaction is the indifference curve.', true),
      err('The quantities of a good bought at different prices', 'Described a demand curve.', 'An indifference curve has quantities of two goods on it, and no prices.'),
      err('Combinations of two goods that give rising satisfaction', 'Took a movement along the curve as a gain.', 'Satisfaction is the same all along one curve.'),
    ],
    hints: ['Indifferent means the consumer does not mind which.'],
    working: 'The consumer does not mind which point on the curve is chosen, because each gives equal satisfaction.',
    explanation: 'An indifference curve joins combinations that are equally desirable. It is also called an equal utility curve.',
  },
  {
    stem: 'How does the indifference curve approach treat utility?',
    correct: 'As ordinal: combinations can be ranked, but satisfaction is not measured',
    wrong: [
      err('As cardinal: satisfaction is measured in money or utils', 'Took the older utility approach for this one.', 'The approach needs only a ranking, not a measure.', true),
      err('As fixed: every consumer ranks combinations alike', 'Ignored that tastes differ.', 'Consumers differ in their scales of preference.'),
      err('As absent: preferences play no part', 'Thought the approach drops preferences.', 'The approach is built on preferences.'),
    ],
    hints: ['Can the consumer say by how much A is better than B?'],
    working: 'The consumer can say A is preferred to B, but not by how much.',
    explanation: 'The approach orders preferences rather than measuring them.',
  },
  {
    stem: 'A consumer prefers combination A to B and B to C. What must follow under the assumptions of indifference curve analysis?',
    correct: 'The consumer prefers A to C',
    wrong: [
      err('The consumer is indifferent between A and C', 'Missed that preferences carry through.', 'Two steps of preference add up to a preference.', true),
      err('The consumer prefers C to A', 'Reversed the order.', 'That would make the choices inconsistent.'),
      err('Nothing can be said about A and C', 'Treated each pair as separate.', 'Choices are assumed to be transitive.'),
    ],
    hints: ['The assumption is called transitivity.'],
    working: 'Transitive choices give A over B over C, so A over C.',
    explanation: 'Transitivity means the consumer’s pattern of choice is consistent.',
  },
  {
    stem: 'Which of these is an advantage of indifference curve analysis over marginal utility analysis?',
    correct: 'It does not need utility to be measured',
    wrong: [
      err('It assumes that the marginal utility of money is constant', 'Gave a weakness of the utility approach.', 'Indifference curve analysis drops this assumption.', true),
      err('It studies only one commodity at a time', 'Reversed the point.', 'It studies more than one commodity at a time.'),
      err('It cannot separate the income effect from the substitution effect', 'Reversed the point.', 'It does separate the two effects.'),
    ],
    hints: ['What was the main complaint against measuring utility?'],
    working: 'A ranking of combinations is enough, so utility need not be measured.',
    explanation: 'It also studies more than one good, does not assume constant marginal utility of money, and separates income and substitution effects.',
  },
]);

const MRS_STEPS = [
  [6, 3, 2, 1],
  [5, 3, 2, 1],
  [4, 3, 2, 1],
  [6, 4, 2, 1],
  [5, 4, 2, 1],
  [8, 4, 2, 1],
] as const;

/** Combinations from X and Y lists: letter, X, Y. */
const comboRows = (xs: readonly number[], ys: readonly number[]) => xs.map((x, i) => [at(LETTERS, i), count(x), count(at(ys, i))]);
const comboHead = ['Combination', 'Units of X', 'Units of Y'];

export const mrsFromScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('mrs-from-a-schedule', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick(MRS_STEPS);
    const s = rng.pick([2, 3, 4, 5]);
    const x0 = rng.int(1, 4);
    const tail = rng.int(2, 6) * s;
    const drops = m.map((v) => v * s);
    const ys = [tail];
    for (let j = drops.length - 1; j >= 0; j--) ys.unshift(at(ys, 0) + at(drops, j));
    const xs = ys.map((_, j) => x0 + j * s);
    const i = rng.int(0, 2);
    const from = at(LETTERS, i);
    const to = at(LETTERS, i + 1);
    const d = at(drops, i);
    const ans = at(m, i);
    return figureMcq(rng, {
      prompt: rich(`${person(rng)}’s indifference schedule between goods X and Y is below. What is the marginal rate of substitution of X for Y in the move from ${from} to ${to}?`, [table(comboHead, comboRows(xs, ys))]),
      conventions: [SAME_SATISFACTION, MRS_POSITIVE],
      hints: ['MRS = units of Y given up ÷ units of X gained.'],
      working: [
        { title: 'Change', text: `Y falls by ${d} and X rises by ${s}.` },
        { title: 'MRS', text: `${d} ÷ ${s} = ${DECIMAL.text(ans)}` },
      ],
      explanation: `The consumer gives up ${DECIMAL.text(ans)} units of Y for each extra unit of X in this move.`,
      answer: ans,
      errors: exactAt(
        [
          err(d, 'Gave the units of Y given up without dividing.', 'The MRS is per unit of X gained.', true),
          err(s, 'Gave the units of X gained.', 'The MRS is Y given up per unit of X, not the gain in X.'),
          err(s / d, 'Divided the gain in X by the loss of Y.', 'The MRS of X for Y is Y given up per unit of X.'),
          err(at(m, i + 1), 'Used the next move down the schedule.', `The question asks about the move from ${from} to ${to}.`),
          err(at(ys, i + 1) / at(xs, i + 1), `Divided Y by X at ${to}.`, 'The MRS uses the changes, not the levels.'),
        ],
        2,
      ),
      format: DECIMAL,
    });
  }),
  verify(q) {
    const xs = columnOf(q, 1);
    const ys = columnOf(q, 2);
    const m = /from ([A-E]) to ([A-E])/.exec(q.prompt.text);
    const i = LETTERS.indexOf((m?.[1] ?? '') as (typeof LETTERS)[number]);
    return shows(q, (at(ys, i) - at(ys, i + 1)) / (at(xs, i + 1) - at(xs, i)));
  },
};

export const mrsFromMuTemplate: Template<McqQuestion> = {
  ...mcqMeta('mrs-from-marginal-utilities', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const muy = rng.pick([4, 8, 12, 16]);
    const r = rng.pick([1.25, 2, 2.5]);
    const mux = muy * r;
    if (!Number.isInteger(mux)) return null;
    return figureMcq(rng, {
      prompt: rich(`At ${person(rng)}’s present combination of goods X and Y, the marginal utilities are as given below. What is the marginal rate of substitution of X for Y?`, [
        table(['Good', 'Marginal utility (utils)'], [
          ['X', count(mux)],
          ['Y', count(muy)],
        ]),
      ]),
      conventions: [MRS_POSITIVE],
      hints: ['Along an indifference curve, the utility lost on Y equals the utility gained on X.', 'MRS of X for Y = MU of X ÷ MU of Y.'],
      working: [{ title: 'MRS', text: `${count(mux)} ÷ ${count(muy)} = ${DECIMAL.text(r)}` }],
      explanation: `One unit of X is worth ${DECIMAL.text(r)} units of Y to this consumer, so that many units of Y can go for one more X with satisfaction unchanged.`,
      answer: r,
      errors: exactAt(
        [
          err(muy / mux, 'Divided MU of Y by MU of X.', 'The MRS of X for Y has MU of X on top.', true),
          err(mux - muy, 'Subtracted the marginal utilities.', 'The MRS is a ratio, not a difference.'),
          err(mux, 'Gave the marginal utility of X.', 'The MRS compares the two marginal utilities.'),
          err(muy, 'Gave the marginal utility of Y.', 'The MRS compares the two marginal utilities.'),
        ],
        2,
      ),
      format: DECIMAL,
    });
  }),
  verify(q) {
    const [mux, muy] = columnOf(q, 1) as [number, number];
    return shows(q, mux / muy);
  },
};

export const nextCombinationTemplate: Template<McqQuestion> = {
  ...mcqMeta('next-combination-on-the-curve', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y] = goodPair(rng);
    const m1 = rng.int(4, 7);
    const m2 = rng.int(2, m1 - 1);
    const m3 = rng.int(1, m2 - 1);
    const x0 = rng.int(1, 4);
    const yEnd = rng.int(m2 + 2, 12);
    const xs = [x0, x0 + 1, x0 + 2];
    const ys = [yEnd + m1 + m2, yEnd + m2, yEnd];
    const nx = x0 + 3;
    return textMcq(rng, {
      prompt: rich(`Each combination below gives ${person(rng)} the same satisfaction. Which further combination can lie on the same indifference curve, with the marginal rate of substitution still diminishing?`, [
        table(['Combination', x.name, y.name], xs.map((v, i) => [at(LETTERS, i), count(v), count(at(ys, i))])),
      ]),
      conventions: [MORE_IS_BETTER],
      hints: ['Work out how much of the second good is given up at each step.', 'The next step must give up less than the last step, but something.'],
      working: [
        { title: 'Steps so far', text: `${m1} units, then ${m2} units, for one more unit of ${x.name} each time.` },
        { title: 'Next step', text: `Giving up ${m3} is less than ${m2}, so the MRS goes on falling.` },
      ],
      explanation: 'On a curve with a diminishing MRS, each extra unit of one good is matched by a smaller fall in the other.',
      correct: bundle(nx, x, yEnd - m3, y),
      errors: [
        err(bundle(nx, x, yEnd - m2, y), 'Kept the last step unchanged.', 'An equal step means a constant MRS, not a diminishing one.', true),
        err(bundle(nx, x, yEnd - m2 - 1, y), 'Gave up more than at the last step.', 'A larger step means a rising MRS.'),
        err(bundle(nx, x, yEnd, y), 'Gave up nothing for the extra unit.', 'More of one good and no less of the other is a better combination, so it lies on a higher curve.'),
      ],
    });
  }),
  verify(q) {
    const xs = columnOf(q, 1);
    const ys = columnOf(q, 2);
    const last = at(ys, 1) - at(ys, 2);
    const fits = (t: string) => {
      const [a, b] = numbersIn(t) as [number, number];
      const drop = at(ys, 2) - b;
      return a === at(xs, 2) + 1 && drop > 0 && drop < last;
    };
    return fits(answerText(q)) && q.options.filter((o) => fits(o.text)).length === 1;
  },
};

// ---------------------------------------------------------------- c7: properties

export const icPropertyTemplate = wordTemplate('property-of-indifference-curves', 'c7', 'easy', [
  {
    stem: 'Why does an indifference curve slope downwards to the right?',
    correct: 'More of one good must be matched by less of the other to keep satisfaction the same',
    wrong: [
      err('The prices of both goods fall along the curve', 'Brought prices onto the curve.', 'An indifference curve carries no prices.', true),
      err('Satisfaction falls along the curve', 'Took a movement along the curve as a loss.', 'Satisfaction is the same all along the curve.'),
      err('The consumer’s income falls along the curve', 'Brought income onto the curve.', 'Income belongs to the budget line.'),
    ],
    hints: ['If the consumer gets more X, what must happen to Y for satisfaction to stay the same?'],
    working: 'A gain in X has to be offset by a loss of Y.',
    explanation: 'With more of both goods, satisfaction would rise and the point would be on a higher curve.',
  },
  {
    stem: 'Why is an ordinary indifference curve convex to the origin?',
    correct: 'The marginal rate of substitution diminishes along it',
    wrong: [
      err('The marginal rate of substitution is constant along it', 'Described perfect substitutes.', 'A constant MRS gives a straight line.', true),
      err('The marginal rate of substitution rises along it', 'Reversed the direction.', 'A rising MRS would bend the curve the other way.'),
      err('The two goods are perfect complements', 'Took the special case for the general one.', 'Perfect complements give an L-shaped curve.'),
    ],
    hints: ['Think of how much Y is given up for each extra X as X piles up.'],
    working: 'As X piles up, the consumer gives up less and less Y for one more X.',
    explanation: 'The want for a good weakens as more of it is held, so the MRS falls and the curve flattens.',
  },
  {
    stem: 'What can be said of any two indifference curves of one consumer?',
    correct: 'They can never touch or cross each other',
    wrong: [
      err('They must be parallel to each other', 'Thought not crossing means parallel.', 'Two curves need not be parallel; they only must not meet.', true),
      err('They meet at one point', 'Allowed a crossing.', 'A shared point would make higher and lower satisfaction equal.'),
      err('They give the same satisfaction', 'Took two curves for one.', 'Each curve stands for a different level of satisfaction.'),
    ],
    hints: ['What would a shared point say about the two levels of satisfaction?'],
    working: 'A shared point would make two different levels of satisfaction equal.',
    explanation: 'Crossing leads to a logical absurdity, so curves of one map do not meet.',
  },
  {
    stem: 'Of two indifference curves in a consumer’s map, what does the one farther from the origin show?',
    correct: 'A higher level of satisfaction',
    wrong: [
      err('A higher money income', 'Mixed up preference and income.', 'The map shows preferences only; income belongs to the budget line.', true),
      err('The same level of satisfaction', 'Took the map for one curve.', 'Each curve of a map stands for a different level.'),
      err('A lower level of satisfaction', 'Reversed the ranking.', 'Curves farther out hold more of one or both goods.'),
    ],
    hints: ['More goods are preferred to fewer.'],
    working: 'Combinations on the outer curve contain more of one or both goods.',
    explanation: 'A higher curve means more goods, and more is preferred to less.',
  },
  {
    stem: 'Why is an indifference curve taken not to touch either axis?',
    correct: 'The consumer is assumed to want some of both goods',
    wrong: [
      err('Prices are never zero', 'Brought prices onto the curve.', 'Touching an axis means a zero quantity of a good, not a zero price.', true),
      err('Income is always limited', 'Brought income onto the curve.', 'Income belongs to the budget line.'),
      err('The two goods are perfect complements', 'Took the special case for the general one.', 'The reason applies to ordinary curves between any two goods.'),
    ],
    hints: ['What does a point on an axis say about the quantity of the other good?'],
    working: 'A point on an axis has none of one good, against the assumption that both are wanted.',
    explanation: 'The analysis assumes that the consumer takes the two goods in combination, in smaller or larger quantities.',
  },
]);

const SUBSTITUTES = 'Perfect substitutes: a straight line with a constant MRS';
const COMPLEMENTS = 'Perfect complements: an L-shaped curve with a right-angle bend';
const ORDINARY = 'Ordinary goods: a curve convex to the origin with a falling MRS';
const CONCAVE = 'A curve concave to the origin with a rising MRS';

export const classifyScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('shape-from-a-schedule', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const branch = rng.pick(['substitutes', 'complements', 'ordinary'] as const);
    const start = rng.int(2, 6);
    let xs: number[];
    let ys: number[];
    if (branch === 'substitutes') {
      const t = rng.int(1, 3);
      xs = [0, 1, 2, 3].map((j) => start + j * t);
      ys = [3, 2, 1, 0].map((j) => start + j * t);
    } else if (branch === 'complements') {
      const extra = rng.int(2, 6);
      const more = rng.int(2, 6);
      xs = [start, start, start + extra];
      ys = [start, start + more, start];
    } else {
      const m = rng.pick(MRS_STEPS);
      xs = [0, 1, 2, 3].map((j) => start + j);
      ys = [m[0] + m[1] + m[2] + start, m[1] + m[2] + start, m[2] + start, start];
    }
    const correct = branch === 'substitutes' ? SUBSTITUTES : branch === 'complements' ? COMPLEMENTS : ORDINARY;
    const reading =
      branch === 'substitutes'
        ? 'Y falls by the same number of units as X rises at every step, so the MRS stays at 1.'
        : branch === 'complements'
          ? 'An extra unit of one good alone adds nothing, so only the matched quantity counts.'
          : 'Y falls by less and less for each extra X, so the MRS is falling.';
    return textMcq(rng, {
      prompt: rich('Every combination below gives the consumer the same satisfaction. Which description fits the indifference curve through them?', [table(comboHead, comboRows(xs, ys))]),
      conventions: [],
      hints: ['See how much Y is given up for each unit of X, row by row.', 'If X or Y rises alone with no loss of satisfaction, the extra unit is useless without the other good.'],
      working: [{ title: 'Reading the table', text: reading }],
      explanation: 'A constant MRS gives a straight line, a falling MRS a convex curve, and fixed proportions an L shape.',
      correct,
      errors: [
        err(SUBSTITUTES, 'Saw the two quantities move and assumed a constant rate.', 'Perfect substitutes need the same exchange at every step.', branch !== 'substitutes' ? true : undefined),
        err(ORDINARY, 'Assumed the usual shape without working the steps.', 'A convex curve needs a falling MRS along a smooth curve.', branch === 'substitutes' ? true : undefined),
        err(COMPLEMENTS, 'Took any two goods used together as complements.', 'Perfect complements have rows in which one good rises alone.'),
        err(CONCAVE, 'Took the steps to be growing.', 'A rising MRS would need Y to fall by more and more.'),
      ],
    });
  }),
  verify(q) {
    const xs = columnOf(q, 1);
    const ys = columnOf(q, 2);
    const dx = xs.slice(1).map((v, i) => v - at(xs, i));
    const dy = ys.slice(1).map((v, i) => at(ys, i) - v);
    if (dx.some((d) => d <= 0) || dy.some((d) => d <= 0)) return answerIs(q, COMPLEMENTS);
    const rate = dy.map((d, i) => d / at(dx, i));
    if (rate.every((r) => r === rate[0])) return answerIs(q, SUBSTITUTES);
    return rate.every((r, i) => i === 0 || r < at(rate, i - 1)) && answerIs(q, ORDINARY);
  },
};

export const intersectLogicTemplate: Template<McqQuestion> = {
  ...mcqMeta('why-curves-cannot-cross', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const ax = rng.int(2, 6);
    const ay = rng.int(10, 16);
    const bx = ax + rng.int(2, 4);
    const by = ay - rng.int(3, 6);
    const cx = bx + rng.int(1, 3);
    const cy = by + rng.int(1, 2);
    const who = person(rng);
    return textMcq(rng, {
      prompt: rich(`${who} says that A and B give equal satisfaction and lie on one indifference curve, and that A and C give equal satisfaction and lie on another. Can both statements stand?`, [table(comboHead, comboRows([ax, bx, cx], [ay, by, cy]))]),
      conventions: [MORE_IS_BETTER],
      hints: ['If A equals B and A equals C, how do B and C compare?', 'Then compare B and C directly from the table.'],
      working: [
        { title: 'From the statements', text: 'A equals B and A equals C, so B would equal C.' },
        { title: 'From the table', text: `C has ${cx} of X and ${cy} of Y; B has ${bx} of X and ${by} of Y. C has more of both, so C is better.` },
      ],
      explanation: 'The two conclusions conflict, which is why two indifference curves can never cross.',
      correct: 'No: C has more of both goods than B, yet the statements make them equal',
      errors: [
        err('Yes: B and C simply give equal satisfaction', 'Stopped at the first conclusion.', 'Equal satisfaction is what the statements imply, but C has more of both goods than B.', true),
        err('Yes: two curves may cross when they are not parallel', 'Took curves that need not be parallel as curves that may cross.', 'Curves need not be parallel, but they can never meet.'),
        err('Yes: C simply lies on a higher curve than A and B', 'Changed what was stated.', 'The statement places A and C on one curve, so neither is higher.'),
      ],
    });
  }),
  verify(q) {
    const xs = columnOf(q, 1);
    const ys = columnOf(q, 2);
    return at(xs, 2) > at(xs, 1) && at(ys, 2) > at(ys, 1) && answerText(q).startsWith('No:');
  },
};

// ---------------------------------------------------------------- c8: the budget line

export const maxQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('most-of-one-good', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y] = goodPair(rng);
    const px = rng.pick([10, 20, 25, 40, 50]);
    const py = rng.pick([10, 20, 25, 40, 50]);
    if (px === py) return null;
    const b = rng.step(200, 2000, 100);
    const ans = b / px;
    if (!Number.isInteger(ans) || !Number.isInteger(b / py)) return null;
    return figureMcq(rng, {
      prompt: rich(`${person(rng)} has ${rupees(b)} to spend. The price of ${x.name} is ${rupees(px)} a unit and the price of ${y.name} is ${rupees(py)} a unit. What is the most ${x.name} that can be bought?`),
      conventions: ['Prices do not change with the quantity bought.'],
      hints: ['Spend everything on that one good.'],
      working: [{ title: 'All income on one good', text: `${rupees(b)} ÷ ${rupees(px)} = ${count(ans)}` }],
      explanation: 'The budget line meets the axis of a good at income ÷ the price of that good.',
      answer: ans,
      errors: exactAt(
        [
          err(b / py, 'Divided by the price of the other good.', 'Each good is bought at its own price.', true),
          err(b / (px + py), 'Divided by the sum of the two prices.', 'That gives equal numbers of each good, not the most of one.'),
          err(b / (2 * px), 'Spent only half the income.', 'The most of one good needs all the income.'),
          err(b / px + b / py, 'Added the two end points of the budget line.', 'The two end points are different bundles, so they cannot both be bought.'),
        ],
        0,
      ),
      format: goodFigure(x),
    });
  }),
  verify(q) {
    const [b, px] = amountsIn(q.prompt.text) as [number, number];
    return shows(q, b / px);
  },
};

export const bundleOnLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('bundle-on-the-budget-line', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y] = goodPair(rng);
    const px = rng.pick([10, 15, 20, 25, 30]);
    const py = rng.pick([10, 15, 20, 25, 30]);
    const a = rng.int(2, 9);
    const b = rng.int(2, 9);
    if (px === py || a === b) return null;
    const income = a * px + b * py;
    return textMcq(rng, {
      prompt: rich(`${person(rng)} has ${rupees(income)}. The price of ${x.name} is ${rupees(px)} a unit and the price of ${y.name} is ${rupees(py)} a unit. Which bundle lies on the budget line?`),
      conventions: [ALL_SPENT],
      hints: ['A bundle is on the line when it costs exactly the income.', 'Multiply each quantity by its own price.'],
      working: [{ title: 'Cost', text: `${a} × ${rupees(px)} + ${b} × ${rupees(py)} = ${rupees(income)}` }],
      explanation: 'Every bundle on the budget line costs exactly the income; a bundle inside it leaves money over, and one outside is out of reach.',
      correct: bundle(a, x, b, y),
      errors: [
        err(bundle(b, x, a, y), 'Matched the quantities with the wrong prices.', `This bundle costs ${rupees(b * px + a * py)}, not ${rupees(income)}.`, true),
        err(bundle(a - 1, x, b, y), 'Chose a bundle inside the line.', 'It costs less than the income, so money is left over.'),
        err(bundle(a + 1, x, b, y), 'Chose a bundle outside the line.', 'It costs more than the income, so it is out of reach.'),
      ],
    });
  }),
  verify(q) {
    const [income, px, py] = amountsIn(q.prompt.text) as [number, number, number];
    const cost = (t: string) => {
      const [a, b] = numbersIn(t) as [number, number];
      return a * px + b * py;
    };
    return cost(answerText(q)) === income && q.options.filter((o) => cost(o.text) === income).length === 1;
  },
};

const PARALLEL_OUT = 'It shifts outwards, parallel to the old line';
const PARALLEL_IN = 'It shifts inwards, parallel to the old line';
const PIVOT_X = 'It swings outwards along the X-axis, with its end on the Y-axis fixed';
const PIVOT_Y = 'It swings outwards along the Y-axis, with its end on the X-axis fixed';
const NO_MOVE = 'It stays where it is';

const SHIFT_WRONG = [
  err(PARALLEL_OUT, 'Read it as a rise in income alone.', 'A parallel outward shift needs more buying power with relative prices unchanged.'),
  err(PARALLEL_IN, 'Read it as a fall in income alone.', 'A parallel inward shift needs less buying power with relative prices unchanged.'),
  err(PIVOT_X, 'Read it as a fall in the price of X alone.', 'The line swings along the X-axis only when X alone gets cheaper.'),
  err(PIVOT_Y, 'Read it as a fall in the price of Y alone.', 'The line swings along the Y-axis only when Y alone gets cheaper.'),
  err(NO_MOVE, 'Thought nothing has changed.', 'The line stays put only when income and both prices all change in the same proportion.'),
];

const shiftItem = (stem: string, correct: string, working: string) => ({
  stem,
  correct,
  wrong: SHIFT_WRONG.filter((e) => e.value !== correct).map((e, i) => (i === 0 ? { ...e, key: true as const } : e)),
  hints: ['Work out what happens to income ÷ price at each end of the line.'],
  working,
  explanation: 'The ends of the line are income ÷ price of X and income ÷ price of Y; the line moves as those two move.',
});

export const budgetShiftTemplate = wordTemplate('shift-of-the-budget-line', 'c8', 'medium', [
  shiftItem('A consumer’s money income rises while the prices of X and Y stay the same. What happens to the budget line?', PARALLEL_OUT, 'Both ends move out in the same proportion, so the slope is unchanged.'),
  shiftItem('A consumer’s money income falls while the prices of X and Y stay the same. What happens to the budget line?', PARALLEL_IN, 'Both ends move in by the same proportion, so the slope is unchanged.'),
  shiftItem('The price of X falls while income and the price of Y stay the same. X is on the X-axis. What happens to the budget line?', PIVOT_X, 'More X can be bought, and the most Y that can be bought is unchanged.'),
  shiftItem('The price of Y falls while income and the price of X stay the same. Y is on the Y-axis. What happens to the budget line?', PIVOT_Y, 'More Y can be bought, and the most X that can be bought is unchanged.'),
  shiftItem('Income and the prices of both goods all double. What happens to the budget line?', NO_MOVE, 'Income ÷ price is unchanged at both ends.'),
  shiftItem('The prices of both goods double while income stays the same. What happens to the budget line?', PARALLEL_IN, 'Both ends halve, and the ratio of prices is unchanged.'),
]);

export const budgetAfterChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('budget-after-a-change', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y] = goodPair(rng);
    const py = rng.pick([10, 20, 25, 50]);
    const newPx = py * rng.int(1, 3);
    const drop = py * rng.int(1, 2);
    const px = newPx + drop;
    const n = rng.int(2, 6);
    const ans = rng.int(4, 14);
    const income2 = n * newPx + ans * py;
    const raise = py * rng.int(1, 4);
    const income = income2 - raise;
    if (income <= n * px) return null;
    return figureMcq(rng, {
      prompt: rich(`${person(rng)}’s income and the prices change as below. After the change, ${qty(n, x)} are bought and the rest of the income goes on ${y.name}. What quantity of ${y.name} is bought?`, [
        table(['Item', 'Before', 'After'], [
          ['Income', rupees(income), rupees(income2)],
          [`Price of ${x.name}`, rupees(px), rupees(newPx)],
          [`Price of ${y.name}`, rupees(py), rupees(py)],
        ]),
      ]),
      conventions: [ALL_SPENT],
      hints: ['Use only the “After” column.', 'Income left = income − spending on the first good.'],
      working: [
        { title: `Spent on ${x.name}`, text: `${n} × ${rupees(newPx)} = ${rupees(n * newPx)}` },
        { title: `Left for ${y.name}`, text: `${rupees(income2)} − ${rupees(n * newPx)} = ${rupees(ans * py)}` },
        { title: 'Quantity', text: `${rupees(ans * py)} ÷ ${rupees(py)} = ${count(ans)}` },
      ],
      explanation: 'The new budget line uses the new income and the new prices together.',
      answer: ans,
      errors: exactAt(
        [
          err((income2 - n * px) / py, 'Used the old price of the first good.', 'After the change every unit is bought at the new price.', true),
          err((income - n * newPx) / py, 'Used the old income.', 'The rise in income is part of the new budget.'),
          err((income - n * px) / py, 'Used the old income and the old price.', 'The new budget line uses the figures after the change.'),
          err(income2 / py, 'Forgot the spending on the first good.', 'Only the income left over goes on the second good.'),
        ],
        0,
      ),
      format: goodFigure(y),
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const income = amount(at(rows, 0)[2]);
    const px = amount(at(rows, 1)[2]);
    const py = amount(at(rows, 2)[2]);
    const n = amount(/After the change, (\d+)/.exec(q.prompt.text)?.[0]);
    return shows(q, (income - n * px) / py);
  },
};

// ---------------------------------------------------------------- c9: equilibrium

export const equilibriumConditionTemplate = wordTemplate('condition-for-equilibrium', 'c9', 'easy', [
  {
    stem: 'In indifference curve analysis, where is the consumer in equilibrium?',
    correct: 'Where the budget line is tangent to the highest indifference curve it can reach',
    wrong: [
      err('Where the budget line cuts an indifference curve', 'Took a crossing for the best point.', 'Where the line cuts a curve, a higher curve can still be reached along the line.', true),
      err('Where two indifference curves meet', 'Allowed curves to meet.', 'Indifference curves never meet.'),
      err('Where the budget line meets the X-axis', 'Spent all the income on one good.', 'The best point generally has some of both goods.'),
    ],
    hints: ['The consumer wants the highest curve that income allows.'],
    working: 'Moving along the budget line, the consumer climbs to higher curves until the line only touches one.',
    explanation: 'At the tangency point the highest affordable curve is reached.',
  },
  {
    stem: 'Which equality holds at the consumer’s equilibrium with two goods X and Y?',
    correct: 'MRS of X for Y = price of X ÷ price of Y',
    wrong: [
      err('MRS of X for Y = price of Y ÷ price of X', 'Inverted the price ratio.', 'The slope of the budget line is the price of X over the price of Y.', true),
      err('MRS of X for Y = 1', 'Thought the two goods are always equal in value.', 'The MRS matches the ratio of prices, which need not be 1.'),
      err('Price of X = price of Y', 'Equated the prices.', 'Prices are given; the consumer adjusts quantities.'),
    ],
    hints: ['Two slopes are equal at a tangency.'],
    working: 'The slope of the curve is the MRS, and the slope of the budget line is the ratio of prices.',
    explanation: 'What the consumer is willing to trade equals what the market allows.',
  },
  {
    stem: 'What does it mean to say that a consumer is in equilibrium?',
    correct: 'The consumer gets the maximum possible satisfaction and has no reason to rearrange purchases',
    wrong: [
      err('The consumer has spent as little as possible', 'Took thrift for the aim.', 'The aim is the greatest satisfaction from a given income.', true),
      err('The consumer has reached every indifference curve', 'Ignored the budget.', 'Curves beyond the budget line are out of reach.'),
      err('The consumer buys equal quantities of each good', 'Took balance for equal quantities.', 'Quantities depend on tastes and prices, and need not be equal.'),
    ],
    hints: ['Would any change of purchases help?'],
    working: 'At equilibrium, no rearranging of purchases raises satisfaction.',
    explanation: 'A consumer in equilibrium is deriving the greatest satisfaction possible with the given income and prices.',
  },
  {
    stem: 'A consumer is at equilibrium. Why does the consumer not move to a higher indifference curve?',
    correct: 'It lies beyond the budget line, so it is out of reach',
    wrong: [
      err('A higher curve gives no more satisfaction', 'Forgot the ranking of curves.', 'A higher curve gives more satisfaction, and that is why the consumer would like it.', true),
      err('The consumer has no wish for more goods', 'Dropped the more-is-better assumption.', 'The consumer does prefer more to less.'),
      err('A higher curve would cross the present one', 'Allowed curves to cross.', 'Curves never cross, and the higher one simply lies farther out.'),
    ],
    hints: ['What limits the consumer?'],
    working: 'Income and prices fix the budget line, and the higher curve lies wholly beyond it.',
    explanation: 'The consumer may wish to reach it, but cannot pay for any combination on it.',
  },
]);

export const adjustTemplate: Template<McqQuestion> = {
  ...mcqMeta('moving-towards-equilibrium', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y] = goodPair(rng);
    const py = rng.pick([10, 20, 25, 50]);
    const ratio = rng.int(2, 4);
    const px = py * ratio;
    const mrs = rng.pick([ratio - 1, ratio + 1, ratio + 2]);
    if (mrs < 2) return null;
    const more = mrs > ratio;
    const [up, down] = more ? [x, y] : [y, x];
    return textMcq(rng, {
      prompt: rich(`At the present bundle, ${person(rng)} would just give up ${qty(mrs, y)} for one more ${x.one}. The market price of ${x.name} is ${rupees(px)} a unit and of ${y.name} ${rupees(py)} a unit. How should the bundle change to raise satisfaction?`),
      conventions: [ALL_SPENT],
      hints: ['Compare what the consumer would give up with what the market asks.', `The market asks for price ÷ price = ${qty(ratio, y)} for one ${x.one}.`],
      working: [
        { title: 'Market rate', text: `${rupees(px)} ÷ ${rupees(py)} = ${qty(ratio, y)} for one ${x.one}` },
        { title: 'Compare', text: more ? `The consumer would give up ${mrs}, more than the market asks, so ${x.name} is the bargain.` : `The consumer would give up only ${mrs}, less than the market asks, so ${y.name} is the bargain.` },
      ],
      explanation: 'The consumer adjusts until the MRS equals the ratio of prices.',
      correct: `Buy more of the ${up.name} and less of the ${down.name}`,
      errors: [
        err(`Buy more of the ${down.name} and less of the ${up.name}`, 'Reversed the comparison.', 'Move towards the good that the market gives more cheaply than the consumer values it.', true),
        err('Keep the present bundle', 'Took this as the equilibrium.', 'At equilibrium the MRS equals the ratio of prices, and here it does not.'),
        err('Buy less of both goods', 'Thought cutting both helps.', 'The whole income is spent, and the gain comes from shifting between the goods.'),
      ],
    });
  }),
  verify(q) {
    const [px, py] = amountsIn(q.prompt.text) as [number, number];
    const mrs = amount(/give up (\d+)/.exec(q.prompt.text)?.[0]);
    const x = GOODS.find((g) => q.prompt.text.includes(`for one more ${g.one}.`));
    const y = GOODS.find((g) => q.prompt.text.includes(` ${g.many} for one more`));
    if (x === undefined || y === undefined || mrs === px / py) return false;
    const [up, down] = mrs > px / py ? [x, y] : [y, x];
    return answerIs(q, `Buy more of the ${up.name} and less of the ${down.name}`);
  },
};

/**
 * Consistent maps at base prices: `best` costs the income exactly on the middle curve; `other` is
 * on the same curve at a higher cost, `high` on the top curve beyond the income, `onLine` on the low
 * curve at exactly the income, and `inside` on the low curve below the income. Each lower-curve
 * point holds no more of both goods than a higher-curve point.
 */
const MAPS = [
  { px: 10, py: 20, b: 200, best: [8, 6], other: [4, 9], high: [10, 6], onLine: [2, 9], inside: [6, 4] },
  { px: 20, py: 10, b: 300, best: [10, 10], other: [7, 18], high: [10, 12], onLine: [13, 4], inside: [8, 8] },
  { px: 5, py: 15, b: 150, best: [12, 6], other: [6, 9], high: [12, 8], onLine: [3, 9], inside: [9, 4] },
  { px: 30, py: 20, b: 480, best: [8, 12], other: [6, 16], high: [9, 12], onLine: [12, 6], inside: [6, 10] },
] as const;

export const equilibriumFromTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-from-a-map', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick(MAPS);
    const t = rng.int(1, 3);
    const [px, py, b] = [m.px * t, m.py * t, m.b * t];
    const [lp, lq, lr, ls, lt] = rng.shuffle(['P', 'Q', 'R', 'S', 'T']) as [string, string, string, string, string];
    const rows = rng.shuffle([
      [`Combination ${lp}`, m.best, 'IC2'],
      [`Combination ${lq}`, m.other, 'IC2'],
      [`Combination ${lr}`, m.high, 'IC3'],
      [`Combination ${ls}`, m.onLine, 'IC1'],
      [`Combination ${lt}`, m.inside, 'IC1'],
    ] as [string, readonly [number, number], string][]);
    return textMcq(rng, {
      prompt: rich(`${person(rng)} has an income of ${rupees(b)}. The price of X is ${rupees(px)} a unit and the price of Y is ${rupees(py)} a unit. IC3 is the highest of the three indifference curves below and IC1 the lowest. Which combination does the consumer choose?`, [
        table(['Combination', 'Units of X', 'Units of Y', 'Indifference curve'], rows.map(([n, [x, y], c]) => [n, count(x), count(y), c])),
      ]),
      conventions: [ALL_SPENT],
      hints: ['Cost each combination at the given prices.', 'Among those within the income, take the one on the highest curve.'],
      working: [
        { title: `Combination ${lp}`, text: `${m.best[0]} × ${rupees(px)} + ${m.best[1]} × ${rupees(py)} = ${rupees(b)}, on IC2` },
        { title: `Combination ${lr}`, text: `It costs ${rupees(m.high[0] * px + m.high[1] * py)}, above the income.` },
      ],
      explanation: 'The chosen combination lies on the budget line and on the highest curve that can be reached.',
      correct: `Combination ${lp}`,
      errors: [
        err(`Combination ${lr}`, 'Chose the highest curve and ignored the budget.', 'It costs more than the income, so it is out of reach.', true),
        err(`Combination ${ls}`, 'Stopped at a combination that costs the income but lies on a low curve.', `It is affordable, but combination ${lp} costs the same and lies on a higher curve.`),
        err(`Combination ${lt}`, 'Chose a combination that leaves income unspent.', 'It is inside the budget line and on the lowest curve.'),
      ],
    });
  }),
  verify(q) {
    const [b, px, py] = amountsIn(q.prompt.text) as [number, number, number];
    const rows = rowsOf(q).map((r) => ({ name: r[0] ?? '', cost: amount(r[1]) * px + amount(r[2]) * py, curve: amount(r[3]) }));
    const within = rows.filter((r) => r.cost <= b);
    const top = Math.max(...within.map((r) => r.curve));
    const best = within.filter((r) => r.curve === top);
    return best.length === 1 && best[0]?.cost === b && answerIs(q, best[0].name);
  },
};
