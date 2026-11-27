/**
 * Q24 scatter diagrams and kinds of correlation (c1), and the properties of r with the coefficients
 * of determination and non-determination (c8). Each verify reads the printed figures back and works
 * the answer again: r from the table, r² or 1 − r² from the given r.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, figureMcq, numericMcq, textMcq, withRetries, type McqBody } from '../shared/objective';
import {
  DP2,
  DP4,
  FIRMS,
  PAIR_SCENES,
  PCT2,
  PCT_DP2,
  POS4,
  R2,
  TOWNS,
  after,
  column,
  fig,
  fixed,
  mcqMeta,
  pearson,
  person,
  showsSigned,
} from './Q24.shared';

// ---------------------------------------------------------------- c1: kinds of correlation

type Kind = 'pos1' | 'neg1' | 'pos' | 'neg' | 'zero';

const KIND_TEXT: Record<Kind, string> = {
  pos1: 'r = +1, perfect positive correlation',
  neg1: 'r = −1, perfect negative correlation',
  pos: 'r lies between 0 and +1, positive correlation',
  neg: 'r lies between −1 and 0, negative correlation',
  zero: 'r is close to 0, no linear correlation',
};

const opposite: Record<Kind, Kind> = { pos1: 'neg1', neg1: 'pos1', pos: 'neg', neg: 'pos', zero: 'pos' };

/** The named slips that lead from the right kind to each wrong one. */
function kindErrors(correct: Kind): CommonError<string>[] {
  const out: CommonError<string>[] = [];
  const add = (k: Kind, mistake: string, why: string, key?: true) => out.push(err(KIND_TEXT[k], mistake, why, key));
  const dirWhy = 'Points rising from left to right show y increasing with x (positive); points falling from left to right show y decreasing (negative).';
  if (correct === 'zero') {
    add('pos', 'Read an upward trend into points that have no drift.', 'With no upward or downward drift, r is close to 0.', true);
    add('neg', 'Read a downward trend into points that have no drift.', 'With no upward or downward drift, r is close to 0.');
    add('pos1', 'Took scattered points for a straight line.', 'r = +1 needs every point on one rising straight line.');
    return out;
  }
  const perfect = correct === 'pos1' || correct === 'neg1';
  const positive = correct === 'pos1' || correct === 'pos';
  add(opposite[correct], 'Read the direction of the trend backwards.', dirWhy, true);
  if (perfect) {
    add(positive ? 'pos' : 'neg', 'Missed that every point lies on one straight line.', 'When all the points lie on one straight line, r is exactly +1 or −1.');
  } else {
    add(positive ? 'pos1' : 'neg1', 'Took a band of points for a perfect straight line.', 'r is +1 or −1 only when every point lies on one straight line.');
  }
  add('zero', 'Took a clear trend for no correlation.', 'A steady drift upwards or downwards shows correlation.');
  return out;
}

const PICTURES: Record<Kind, string> = {
  pos1: 'every point lies on one straight line that rises from left to right',
  neg1: 'every point lies on one straight line that falls from left to right',
  pos: 'the points form a band that rises from left to right, though they do not all lie on one line',
  neg: 'the points form a band that falls from left to right, though they do not all lie on one line',
  zero: 'the points are spread over the whole chart with no upward or downward drift',
};

export const scatterPatternTemplate: Template<McqQuestion> = {
  ...mcqMeta('scatter-pattern', 'c1', 'easy'),
  generate(rng): McqBody | null {
    const kind = rng.pick<Kind>(['pos1', 'neg1', 'pos', 'neg', 'zero']);
    const scene = rng.pick(PAIR_SCENES);
    return textMcq(rng, {
      prompt: rich(
        `${scene.intro(rng)} On a scatter diagram with ${scene.x.toLowerCase()} on the horizontal axis and ${scene.y.toLowerCase()} on the vertical axis, ${PICTURES[kind]}. What does the diagram show about the coefficient of correlation r?`,
      ),
      conventions: [],
      hints: ['Look at the direction first: rising or falling from left to right.', 'Then ask whether the points lie exactly on one straight line.'],
      working: [
        { title: 'Direction', text: kind === 'zero' ? 'No drift either way.' : kind.startsWith('pos') ? 'Rising from left to right: positive.' : 'Falling from left to right: negative.' },
        { title: 'Strength', text: kind.endsWith('1') ? 'All points on one straight line: perfect.' : kind === 'zero' ? 'No straight-line pattern: r near 0.' : 'A band, not one line: less than perfect.' },
      ],
      explanation: `When ${PICTURES[kind]}, ${KIND_TEXT[kind].replace(',', ':')}.`,
      correct: KIND_TEXT[kind],
      errors: kindErrors(kind),
    });
  },
  verify(q) {
    const kind = (Object.keys(PICTURES) as Kind[]).find((k) => q.prompt.text.includes(PICTURES[k]));
    return kind !== undefined && answerText(q) === KIND_TEXT[kind];
  },
};

/** Five or six points of a given kind, x ascending; null when the draw misses the kind. */
function pointsOfKind(rng: Rng, kind: Exclude<Kind, 'zero'>): { xs: number[]; ys: number[] } | null {
  const n = rng.int(5, 6);
  const xs = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, n).sort((a, b) => a - b);
  const up = kind === 'pos1' || kind === 'pos';
  const b = rng.pick([2, 3, 4, 5]) * (up ? 1 : -1);
  const a = up ? rng.int(5, 20) : rng.int(70, 90);
  const perfect = kind === 'pos1' || kind === 'neg1';
  const ys = xs.map((x) => a + b * x + (perfect ? 0 : rng.int(-6, 6)));
  if (ys.some((y) => y <= 0)) return null;
  const r = pearson(xs, ys);
  if (!perfect && (Math.abs(r) > 0.98 || Math.abs(r) < 0.4 || Math.sign(r) !== (up ? 1 : -1))) return null;
  return { xs, ys };
}

export const scatterFromDataTemplate: Template<McqQuestion> = {
  ...mcqMeta('scatter-from-data', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<Exclude<Kind, 'zero'>>(['pos1', 'neg1', 'pos', 'neg']);
    const data = pointsOfKind(rng, kind);
    if (data === null) return null;
    const { xs, ys } = data;
    const steps = xs.slice(1).map((x, i) => fig(((ys[i + 1] as number) - (ys[i] as number)) / (x - (xs[i] as number)), 2));
    const constant = new Set(steps).size === 1;
    return textMcq(rng, {
      prompt: rich(`${person(rng)} plotted the pairs below on a scatter diagram, x on the horizontal axis and y on the vertical axis. What kind of correlation do they show?`, [
        table(['x', 'y'], xs.map((x, i) => [String(x), String(ys[i])])),
      ]),
      conventions: [],
      hints: ['Does y rise or fall as x rises?', 'Find the change in y for each unit change in x between neighbouring points: if it never changes, the points lie on one straight line.'],
      working: [
        { title: 'Change in y per unit of x', text: steps.join(', ') },
        { title: 'Reading', text: constant ? 'The rate never changes, so the points lie on one straight line.' : 'The rate varies, so the points do not all lie on one straight line.' },
      ],
      explanation: `${KIND_TEXT[kind].replace(',', ':')}. ${constant ? 'Every point lies on one straight line.' : 'The points follow a trend but not one exact line.'}`,
      correct: KIND_TEXT[kind],
      errors: kindErrors(kind),
    });
  }),
  verify(q) {
    const r = pearson(column(q, 0), column(q, 1));
    const kind: Kind = Math.abs(Math.abs(r) - 1) < 1e-9 ? (r > 0 ? 'pos1' : 'neg1') : r > 0 ? 'pos' : 'neg';
    return answerText(q) === KIND_TEXT[kind];
  },
};

const CURVED = {
  right: 'r = 0: there is no linear correlation, though y depends exactly on x',
  key: 'r = 0: x and y are not related in any way',
  one: 'r = +1: y is fixed exactly by x',
  half: 'r is positive: y rises as x rises beyond the middle value',
  halfNeg: 'r is negative: y falls as x rises beyond the middle value',
};

export const zeroCurvedTemplate: Template<McqQuestion> = {
  ...mcqMeta('zero-r-curved', 'c1', 'complex'),
  generate(rng): McqBody | null {
    const mid = rng.int(4, 12);
    const h = rng.pick([1, 2]);
    const ds = [-2, -1, 0, 1, 2];
    const xs = ds.map((d) => mid + h * d);
    const up = rng.bool();
    const k = rng.int(2, 6);
    const c = up ? rng.int(5, 20) : rng.int(30, 50);
    const ys = ds.map((d) => c + (up ? k : -k) * d * d);
    const firm = rng.pick(FIRMS);
    return textMcq(rng, {
      prompt: rich(
        `At ${firm}, the profit y (₹ thousand) at five levels of daily output x (units) is given below. Find Karl Pearson’s coefficient of correlation and say what it shows.`,
        [table(['x', 'y'], xs.map((x, i) => [String(x), String(ys[i])]))],
      ),
      conventions: [],
      hints: ['x̄ is the middle value of x; find Σdxdy.', 'Look at how y behaves on either side of the middle value.'],
      working: [
        { title: 'Means', text: `x̄ = ${mid}; ȳ = ${fig(ys.reduce((a, b) => a + b, 0) / 5)}` },
        { title: 'Products', text: 'The deviations of x are symmetric about x̄ and y is the same at equal distances on either side, so the products cancel: Σdxdy = 0, and r = 0.' },
        { title: 'Reading', text: `y = ${c} ${up ? '+' : '−'} ${k}((x − ${mid}) ÷ ${h})²: an exact curved relation.` },
      ],
      explanation: 'r measures only straight-line relation. Here y depends exactly on x along a curve, so r = 0 although the two are closely related.',
      correct: CURVED.right,
      errors: [
        err(CURVED.key, 'Took r = 0 to mean that x and y are not related at all.', 'r = 0 rules out only a straight-line relation; y here follows x exactly along a curve.', true),
        err(CURVED.one, 'Thought any exact relation gives r = +1.', 'Only an exact straight-line relation gives r = ±1.'),
        err(up ? CURVED.half : CURVED.halfNeg, 'Looked only at the points to the right of the middle value.', 'On the left of the middle value y moves the other way, and the two halves cancel.'),
      ],
    });
  },
  verify(q) {
    return Math.abs(pearson(column(q, 0), column(q, 1))) < 1e-9 && answerText(q) === CURVED.right;
  },
};

// ---------------------------------------------------------------- c8: coefficient of determination

const RVALS = [0.35, 0.45, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];

export const determinationPercentTemplate: Template<McqQuestion> = {
  ...mcqMeta('determination-percent', 'c8', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick(RVALS) * (rng.bool(0.7) ? 1 : -1);
    const scene = rng.pick(PAIR_SCENES);
    const share = r * r * 100;
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng)} The coefficient of correlation between ${scene.xn} and ${scene.yn} is r = ${fixed(r, 2)}. What percentage of the variation in ${scene.yn} is explained by ${scene.xn}?`),
      conventions: ['The share explained is the coefficient of determination, r².', PCT_DP2],
      hints: ['Square r; the sign does not matter.'],
      working: [{ title: 'Coefficient of determination', text: `r² = (${fixed(r, 2)})² = ${fixed(r * r, 4)}, that is ${share.toFixed(2)}%` }],
      explanation: `The coefficient of determination r² = ${fixed(r * r, 4)}: ${share.toFixed(2)}% of the variation is explained.`,
      answer: share,
      errors: [
        err(Math.abs(r) * 100, 'Took r itself as the share explained.', 'The share explained is r², not r.', true),
        err((1 - r * r) * 100, 'Gave the share left unexplained, 1 − r².', 'The question asks for the share explained, r².'),
        err((1 - Math.abs(r)) * 100, r < 0 ? 'Took 1 − |r|, the size of r taken from 1.' : 'Took 1 − r.', 'The share explained is r².'),
        err(Math.sqrt(Math.abs(r)) * 100, 'Took the square root of r instead of squaring it.', 'The share explained is r², the square of r.'),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const r = after(q, 'r = ');
    const text = answerText(q);
    return Math.abs(Number(text.replace('%', '')) - Math.round(r * r * 10000) / 100) < 1e-9;
  },
};

const R2VALS = [0.09, 0.16, 0.25, 0.36, 0.49, 0.64, 0.81];

export const rFromDeterminationTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-determination', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.pick(R2VALS);
    const down = rng.bool();
    const answer = Math.sqrt(d) * (down ? -1 : 1);
    const town = rng.pick(TOWNS);
    return figureMcq(rng, {
      prompt: rich(
        `In a study of shops in ${town}, the coefficient of determination between the rent paid x and the daily footfall y is ${fixed(d, 2)}. The covariance between x and y is ${down ? 'negative' : 'positive'}. Find the coefficient of correlation r.`,
      ),
      conventions: [DP2],
      hints: ['The coefficient of determination is r².', 'r takes the sign of the covariance.'],
      working: [
        { title: 'Size', text: `|r| = √${fixed(d, 2)} = ${fixed(Math.sqrt(d), 2)}` },
        { title: 'Sign', text: `The covariance is ${down ? 'negative' : 'positive'}, so r = ${fixed(answer, 2)}.` },
      ],
      explanation: `r is the square root of the coefficient of determination with the sign of the covariance: r = ${fixed(answer, 2)}.`,
      answer,
      errors: [
        err(d * (down ? -1 : 1), 'Gave r² as r.', 'The coefficient of determination is r²; take its square root.', true),
        err(-answer, 'Gave r the wrong sign.', `r takes the sign of the covariance, which is ${down ? 'negative' : 'positive'}.`),
        err(Math.sqrt(1 - d) * (down ? -1 : 1), 'Took the square root of 1 − r², the unexplained share.', 'r is the square root of r² itself.'),
        err(d * d * (down ? -1 : 1), 'Squared the coefficient of determination.', 'r² is already the square; take its square root.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const d = Number(/determination between .+? is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    const sign = q.prompt.text.includes('is negative') ? -1 : 1;
    return showsSigned(q, sign * Math.sqrt(d));
  },
};

/** Statements about r: true ones (one is shown) and named false ones. */
const TRUE_STATEMENTS = [
  'r always lies from −1 to +1, both included.',
  'r has no unit: it is a pure number.',
  'Adding the same constant to every value of x leaves r unchanged.',
  'Multiplying every value of x by the same positive number leaves r unchanged.',
  'The correlation of x with y is the same as the correlation of y with x.',
];

function falseStatements(rng: Rng): CommonError<string>[] {
  const r = rng.pick([0.6, 0.7, 0.8, 0.9]);
  return [
    err(`A coefficient r = ${fixed(r, 1)} means that ${Math.round(r * 100)}% of the variation in y is explained by x.`, 'Read r as the share of variation explained.', `The share explained is r² = ${fixed(r * r, 2)}, that is ${Math.round(r * r * 100)}%.`, true),
    err('r = 0 shows that x and y are not related in any way.', 'Took r = 0 to rule out every kind of relation.', 'r measures only straight-line relation; a curved relation can give r = 0.'),
    err('r is measured in the units of x multiplied by the units of y.', 'Confused r with the covariance.', 'The covariance carries the units of x times y; r divides them out.'),
    err('Multiplying every value of x by −2 leaves r unchanged.', 'Forgot that a negative scale factor reverses the sign of r.', 'A negative factor on one series turns r into −r.'),
    err('r can be more than 1 when the two series move together very closely.', 'Thought r has no upper limit.', 'r never goes beyond −1 or +1.'),
    err('A high r proves that changes in x cause changes in y.', 'Read correlation as cause and effect.', 'Two series can move together by chance or because a third factor drives both.'),
  ];
}

export const propertiesTemplate: Template<McqQuestion> = {
  ...mcqMeta('properties-of-r', 'c8', 'easy'),
  generate(rng): McqBody | null {
    const correct = rng.pick(TRUE_STATEMENTS);
    const scene = rng.pick(PAIR_SCENES);
    return textMcq(rng, {
      prompt: rich(`${scene.intro(rng)} Before working out the coefficient of correlation r between the two, a trainee lists some facts about r. Which statement is correct?`),
      conventions: [],
      hints: ['Recall the limits of r and how it reacts to a change of origin and scale.'],
      working: [{ title: 'Correct statement', text: correct }],
      explanation: `${correct} The other statements confuse r with r², with the covariance or with cause and effect, or forget the limits and the sign rule.`,
      correct,
      errors: falseStatements(rng),
    });
  },
  verify(q) {
    return TRUE_STATEMENTS.includes(answerText(q)) && q.options.filter((o) => TRUE_STATEMENTS.includes(o.text)).length === 1;
  },
};

// ---------------------------------------------------------------- c8: coefficient of non-determination

export const nonDeterminationTemplate: Template<McqQuestion> = {
  ...mcqMeta('non-determination', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick(RVALS) * (rng.bool(0.6) ? 1 : -1);
    const scene = rng.pick(PAIR_SCENES);
    const k = 1 - r * r;
    const rt = fixed(r, 2);
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} The coefficient of correlation between ${scene.xn} and ${scene.yn} is r = ${rt}. Find the coefficient of non-determination.`),
      conventions: [DP4],
      hints: ['The coefficient of determination r² is the share of the variation explained.', 'The coefficient of non-determination is the share left unexplained.'],
      working: [
        { title: 'Coefficient of determination', text: `r² = (${rt})² = ${fixed(r * r, 4)}` },
        { title: 'Non-determination', text: `1 − r² = 1 − ${fixed(r * r, 4)} = ${fixed(k, 4)}` },
      ],
      explanation: `The coefficient of non-determination is 1 − r² = ${fixed(k, 4)}: ${(k * 100).toFixed(2)}% of the variation in ${scene.yn} is not explained by ${scene.xn}.`,
      answer: k,
      errors: [
        err(r * r, 'Gave the coefficient of determination, r².', 'r² is the share explained; the coefficient of non-determination is the share left, 1 − r².', true),
        err(1 - Math.abs(r), r < 0 ? 'Took 1 − |r| without squaring r.' : 'Took 1 − r without squaring r.', 'Square r first: the coefficient of non-determination is 1 − r².'),
        err(Math.sqrt(k), 'Took the square root of 1 − r².', '1 − r² is itself the coefficient; no root is taken.'),
        err((1 - Math.abs(r)) ** 2, `Squared 1 − ${r < 0 ? '|r|' : 'r'} instead of taking r² from 1.`, 'The coefficient is 1 − r², not (1 − r)².'),
      ],
      format: POS4,
    });
  }),
  verify(q) {
    const r = after(q, 'r = ');
    return showsSigned(q, 1 - r * r);
  },
};
