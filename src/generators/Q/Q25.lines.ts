/**
 * Q25 templates on the regression lines themselves: their equations and slopes (c1), the means where
 * they cross (c4) and telling the two lines apart (c5). Each verify reads the printed lines back:
 * it solves them by substitution where the generator built them from the means, and tells them apart
 * with the product test on the printed equations.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { figureMcq, roundSafe, textMcq, withRetries, type McqBody } from '../shared/objective';
import {
  DECIMALS,
  DP2,
  EQ_DP2,
  NOTATION,
  SIGNED2,
  asBxy,
  asByx,
  decimalPair,
  err,
  exactAt,
  fig,
  fixed,
  fractionPair,
  identify,
  op,
  paren,
  termOf,
  lineText,
  linePair,
  linesIn,
  mcqMeta,
  scene,
  showsSigned,
  showsText,
  signSlip,
  solvedIn,
  solvedText,
  valueOf,
  xOnY,
  yOnX,
  type Line,
} from './Q25.shared';

const MX: [number, number] = [5, 40];
const MY: [number, number] = [5, 60];

const two = (ls: Line[]): [Line, Line] | null => (ls.length >= 2 ? [ls[0] as Line, ls[1] as Line] : null);

/** The point where two lines cross, found by substitution: y from the first, put into the second. */
function crossBySubstitution(l1: Line, l2: Line): { x: number; y: number } {
  // From l1: y = (c1 − a1x) ÷ b1. Into l2: a2x + b2(c1 − a1x) ÷ b1 = c2.
  const x = (l2.c - (l2.b * l1.c) / l1.b) / (l2.a - (l2.b * l1.a) / l1.b);
  return { x, y: (l1.c - l1.a * x) / l1.b };
}

// ---------------------------------------------------------------- c1: the coefficient read off a named line

export const slopeFromEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-equation', 'c1', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const pair = fractionPair(rng, s.sign);
    if (pair === null) return null;
    const mx = rng.int(...MX);
    const my = rng.int(...MY);
    const useYx = rng.bool();
    const line = useYx ? yOnX(pair.p, mx, my) : xOnY(pair.q, mx, my);
    if (line.c === 0 || Math.abs(line.c) > 999) return null;
    const answer = useYx ? asByx(line) : asBxy(line);
    if (roundSafe(answer, 2) === null) return null;
    const [what, solveFor, other] = useYx ? ['byx', 'y', 'x'] : ['bxy', 'x', 'y'];
    const [mine, theirs] = useYx ? [line.b, line.a] : [line.a, line.b];
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The regression line of ${useYx ? 'y on x' : 'x on y'} is ${lineText(line)}. Find ${what}.`),
      conventions: [NOTATION, DP2],
      hints: [`Rewrite the line with ${solveFor} alone on the left.`, `${what} is the coefficient of ${other} once the line reads ${solveFor} = constant + ${what} × ${other}.`],
      working: [
        { title: `Solve for ${solveFor}`, text: `${termOf(mine, solveFor)} = ${fig(line.c)} ${theirs < 0 ? '+' : '−'} ${termOf(Math.abs(theirs), other)}` },
        { title: what, text: `${fig(-theirs)} ÷ ${paren(mine)} = ${fixed(answer)}` },
      ],
      explanation: `Solving ${lineText(line)} for ${solveFor} gives ${what} = ${fig(-theirs)} ÷ ${paren(mine)} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(1 / answer, `Solved the line for ${other}, which reads it as the line of ${other} on ${solveFor}.`, `The line of ${useYx ? 'y on x' : 'x on y'} is solved for ${solveFor}.`, true),
        err(-answer, `Moved the ${other} term across without changing its sign.`, 'A term changes sign when it moves to the other side of the equation.'),
        err(-theirs, `Moved the ${other} term across but did not divide by the coefficient of ${solveFor}.`, `${solveFor} must stand alone, so divide through by ${fig(mine)}.`),
        err(line.c / mine, 'Gave the constant term instead of the coefficient.', `The constant fixes where the line sits; ${what} is its slope.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const line = linesIn(t)[0];
    if (line === undefined) return false;
    // Take two points on the line and measure the change in one variable per unit of the other.
    if (t.includes('line of y on x')) {
      const y = (x: number) => (line.c - line.a * x) / line.b;
      return showsSigned(q, y(1) - y(0));
    }
    const x = (y: number) => (line.c - line.b * y) / line.a;
    return showsSigned(q, x(1) - x(0));
  },
};

// ---------------------------------------------------------------- c1: the line from the means and a coefficient

const bar = (v: string) => (v === 'x' ? 'x̄' : 'ȳ');

function lineOptions(lhs: 'x' | 'y', mOwn: number, mOther: number, b: number, coefName: string): { correct: string; errors: CommonError<string>[] } {
  const v = lhs === 'y' ? 'x' : 'y';
  const other = lhs === 'y' ? 'x' : 'y';
  return {
    correct: solvedText(lhs, mOwn - b * mOther, b),
    errors: [
      err(solvedText(other, mOther - b * mOwn, b), `Wrote the line of ${other} on ${lhs} with ${coefName}.`, `${coefName} belongs to the line of ${lhs} on ${v}: ${lhs} − ${bar(lhs)} = ${coefName}(${v} − ${bar(v)}).`, true),
      err(solvedText(lhs, mOwn + b * mOther, b), `Added ${coefName} × ${bar(v)} instead of subtracting it.`, `${lhs} = ${bar(lhs)} + ${coefName}(${v} − ${bar(v)}), so the constant is ${bar(lhs)} − ${coefName} × ${bar(v)}.`),
      err(solvedText(lhs, mOwn, b), `Used ${bar(lhs)} as the constant, forgetting ${coefName} × ${bar(v)}.`, `Opening the bracket ${coefName}(${v} − ${bar(v)}) gives a second constant term.`),
      err(solvedText(lhs, mOther - b * mOwn, b), 'Swapped the two means.', `The line passes through (x̄, ȳ): ${bar(lhs)} stands with ${lhs} and ${bar(v)} with ${v}.`),
    ],
  };
}

export const lineFromSummaryTemplate: Template<McqQuestion> = {
  ...mcqMeta('line-from-means-and-coefficient', 'c1', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const mx = rng.int(...MX);
    const my = rng.int(...MY);
    if (mx === my) return null;
    const b = s.sign * rng.pick(DECIMALS);
    const useYx = rng.bool();
    const [lhs, coefName] = useYx ? (['y', 'byx'] as const) : (['x', 'bxy'] as const);
    const v = useYx ? 'x' : 'y';
    const [mOwn, mOther] = useYx ? [my, mx] : [mx, my];
    const opts = lineOptions(lhs, mOwn, mOther, b, coefName);
    return textMcq(rng, {
      prompt: rich(`${s.lead(rng)} The means are x̄ = ${mx} and ȳ = ${my}, and ${coefName} = ${fig(b)}. Which is the regression line of ${lhs} on ${v}?`),
      conventions: [NOTATION, EQ_DP2],
      hints: [`The line of ${lhs} on ${v} is ${lhs} − ${bar(lhs)} = ${coefName}(${v} − ${bar(v)}).`, 'Open the bracket and collect the constants.'],
      working: [
        { title: 'Through the means', text: `${lhs} − ${mOwn} = ${fig(b)}(${v} − ${mOther})` },
        { title: 'Solved form', text: `${lhs} = ${mOwn} ${b * mOther < 0 ? '+' : '−'} ${fig(Math.abs(b * mOther))} ${b < 0 ? '−' : '+'} ${fig(Math.abs(b))}${v}, that is ${opts.correct}` },
      ],
      explanation: `The line of ${lhs} on ${v} passes through the means with slope ${coefName}: ${opts.correct}.`,
      correct: opts.correct,
      errors: opts.errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const mx = valueOf(t, 'x̄');
    const my = valueOf(t, 'ȳ');
    const yx = /line of y on x\?/.test(t);
    const b = yx ? valueOf(t, 'byx') : valueOf(t, 'bxy');
    const ans = solvedIn(q.options.find((o) => o.id === q.answer)?.text ?? '')[0];
    if (ans === undefined || ans.lhs !== (yx ? 'y' : 'x')) return false;
    // The answer line must pass through (x̄, ȳ) with slope b.
    const own = yx ? my : mx;
    const other = yx ? mx : my;
    const right = Math.abs(ans.slope - b) < 1e-9 && Math.abs(ans.constant + ans.slope * other - own) < 1e-6;
    return right && q.options.filter((o) => o.text === answerOf(q)).length === 1;
  },
};

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

const SDS = [2, 3, 4, 5, 6, 8, 10, 12, 15] as const;

export const lineFromRTemplate: Template<McqQuestion> = {
  ...mcqMeta('line-from-r-and-sds', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const r = s.sign * rng.pick([0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9]);
    const sx = rng.pick(SDS);
    const sy = rng.pick(SDS);
    if (sx === sy) return null;
    const byx = (r * sy) / sx;
    const bxy = (r * sx) / sy;
    if (!exactAt(byx, 2) || !exactAt(bxy, 2)) return null;
    const mx = rng.int(...MX);
    const my = rng.int(...MY);
    if (mx === my) return null;
    const useYx = rng.bool();
    const [lhs, coefName] = useYx ? (['y', 'byx'] as const) : (['x', 'bxy'] as const);
    const v = useYx ? 'x' : 'y';
    const b = useYx ? byx : bxy;
    const wrongB = useYx ? bxy : byx;
    const [mOwn, mOther] = useYx ? [my, mx] : [mx, my];
    const opts = lineOptions(lhs, mOwn, mOther, b, coefName);
    const errors: CommonError<string>[] = [
      err(solvedText(lhs, mOwn - wrongB * mOther, wrongB), `Used ${useYx ? 'bxy = r × σx ÷ σy' : 'byx = r × σy ÷ σx'} as the slope.`, `The line of ${lhs} on ${v} needs ${coefName} = r × σ${lhs} ÷ σ${v}.`, true),
      ...opts.errors.map((e) => err(e.value, e.mistake, e.why)),
    ];
    return textMcq(rng, {
      prompt: rich(`${s.lead(rng)} The means are x̄ = ${mx} and ȳ = ${my}, the standard deviations σx = ${sx} and σy = ${sy}, and the correlation coefficient r = ${fig(r)}. Which is the regression line of ${lhs} on ${v}?`),
      conventions: [NOTATION, EQ_DP2],
      hints: [`${coefName} = r × σ${lhs} ÷ σ${v}.`, `The line is ${lhs} − ${bar(lhs)} = ${coefName}(${v} − ${bar(v)}).`],
      working: [
        { title: coefName, text: `${fig(r)} × ${useYx ? sy : sx} ÷ ${useYx ? sx : sy} = ${fig(b)}` },
        { title: 'Through the means', text: `${lhs} − ${mOwn} = ${fig(b)}(${v} − ${mOther}), so ${opts.correct}` },
      ],
      explanation: `${coefName} = ${fig(b)}, and the line of ${lhs} on ${v} through the means is ${opts.correct}.`,
      correct: opts.correct,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const mx = valueOf(t, 'x̄');
    const my = valueOf(t, 'ȳ');
    const sx = valueOf(t, 'σx');
    const sy = valueOf(t, 'σy');
    const r = valueOf(t, 'r');
    const yx = /line of y on x\?/.test(t);
    const cov = r * sx * sy;
    const b = yx ? cov / (sx * sx) : cov / (sy * sy);
    const ans = solvedIn(answerOf(q))[0];
    if (ans === undefined || ans.lhs !== (yx ? 'y' : 'x')) return false;
    const own = yx ? my : mx;
    const other = yx ? mx : my;
    const right = Math.abs(ans.slope - b) < 1e-9 && Math.abs(ans.constant + ans.slope * other - own) < 1e-6;
    return right && q.options.filter((o) => o.text === answerOf(q)).length === 1;
  },
};

// ---------------------------------------------------------------- c4: the means from two lines in general form

export const meansFromLinesTemplate: Template<McqQuestion> = {
  ...mcqMeta('means-from-lines', 'c4', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const lp = linePair(rng, s.sign, MX, MY);
    if (lp === null || lp.mx === lp.my) return null;
    const [l1, l2] = lp.lines;
    const askX = rng.bool();
    const answer = askX ? lp.mx : lp.my;
    const added = askX ? (l1.c * l2.b + l2.c * l1.b) / (l1.a * l2.b + l2.a * l1.b) : (l1.a * l2.c + l2.a * l1.c) / (l1.a * l2.b + l2.a * l1.b);
    const want = askX ? 'x̄' : 'ȳ';
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(l1)} and ${lineText(l2)}. Find the mean of ${askX ? 'x' : 'y'}.`),
      conventions: [DP2],
      hints: ['Both regression lines pass through the point of means (x̄, ȳ).', 'Solve the two equations together.'],
      working: [
        { title: 'Solve together', text: `${lineText(l1)} and ${lineText(l2)} meet where x = ${lp.mx} and y = ${lp.my}.` },
        { title: want, text: `${want} = ${fixed(answer)}` },
      ],
      explanation: `The lines cross at the means, (x̄, ȳ) = (${lp.mx}, ${lp.my}), so ${want} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(askX ? lp.my : lp.mx, `Gave the mean of ${askX ? 'y' : 'x'}.`, `The point of means is (x̄, ȳ): the x-value is the mean of x.`, true),
        err(askX ? l1.c / l1.a : l1.c / l1.b, `Put ${askX ? 'y' : 'x'} = 0 in the first equation.`, 'The means satisfy both equations at once; neither variable is 0 there.'),
        err(added, 'Made a sign slip in eliminating the other variable: combined the equations so that its terms did not cancel, then dropped them anyway.', 'Elimination works only when the matched terms cancel, so check their signs before adding or subtracting.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const ls = two(linesIn(q.prompt.text));
    if (ls === null) return false;
    const m = crossBySubstitution(ls[0], ls[1]);
    return showsSigned(q, /mean of x\./.test(q.prompt.text) ? m.x : m.y);
  },
};

// ---------------------------------------------------------------- c4: the means from two solved lines

export const meansFromSolvedTemplate: Template<McqQuestion> = {
  ...mcqMeta('means-from-solved-lines', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const pair = decimalPair(rng, s.sign);
    if (pair === null) return null;
    const { byx: p, bxy: q } = pair;
    const mx = rng.int(...MX);
    const my = rng.int(...MY);
    if (mx === my) return null;
    const a1 = my - p * mx;
    const a2 = mx - q * my;
    if (Math.abs(a1) < 0.5 || Math.abs(a2) < 0.5) return null;
    const askX = rng.bool();
    const answer = askX ? mx : my;
    const want = askX ? 'x̄' : 'ȳ';
    const lines = rng.bool() ? [solvedText('y', a1, p), solvedText('x', a2, q)] : [solvedText('x', a2, q), solvedText('y', a1, p)];
    const plusDen = askX ? (a2 + q * a1) / (1 + p * q) : (a1 + p * a2) / (1 + p * q);
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lines[0]} and ${lines[1]}. Find the mean of ${askX ? 'x' : 'y'}.`),
      conventions: [DP2],
      hints: ['The point of means lies on both lines.', askX ? 'Put y from the first line into the line for x.' : 'Put x from the line for x into the line for y.'],
      working: askX
        ? [
            { title: 'Substitute', text: `x = ${fig(a2)} ${op(q)}(${fig(a1)} ${op(p)}x)` },
            { title: 'Collect', text: `x(1 − ${fig(p * q, 4)}) = ${fig(a2 + q * a1, 4)}, so x̄ = ${fixed(mx)}` },
          ]
        : [
            { title: 'Substitute', text: `y = ${fig(a1)} ${op(p)}(${fig(a2)} ${op(q)}y)` },
            { title: 'Collect', text: `y(1 − ${fig(p * q, 4)}) = ${fig(a1 + p * a2, 4)}, so ȳ = ${fixed(my)}` },
          ],
      explanation: `Solving the two lines together gives the point of means (${mx}, ${my}), so ${want} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(askX ? a2 : a1, `Took the constant term of the line for ${askX ? 'x' : 'y'} as its mean.`, 'The constant is the value when the other variable is 0, not the mean.', true),
        err(askX ? my : mx, `Gave the mean of ${askX ? 'y' : 'x'}.`, 'The point of means is (x̄, ȳ).'),
        err(plusDen, 'Used 1 + byx × bxy in the denominator.', 'Collecting the terms subtracts the product: 1 − byx × bxy.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const ls = solvedIn(q.prompt.text);
    const ly = ls.find((l) => l.lhs === 'y');
    const lx = ls.find((l) => l.lhs === 'x');
    if (ly === undefined || lx === undefined) return false;
    // As general lines: −p x + y = a1 and x − q y = a2, solved by determinants.
    const det = -ly.slope * -lx.slope - 1;
    const x = (ly.constant * -lx.slope - lx.constant * 1) / det;
    const y = (-ly.slope * lx.constant - 1 * ly.constant) / det;
    return showsSigned(q, /mean of x\./.test(q.prompt.text) ? x : y);
  },
};

// ---------------------------------------------------------------- c4: a missing constant from one mean

const lineWithK = (l: Line) => `${l.a === 1 ? '' : l.a}x ${l.b < 0 ? '−' : '+'} ${Math.abs(l.b) === 1 ? '' : Math.abs(l.b)}y = k`;

export const missingConstantTemplate: Template<McqQuestion> = {
  ...mcqMeta('missing-constant-from-mean', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const lp = linePair(rng, s.sign, MX, MY);
    if (lp === null || lp.mx === lp.my) return null;
    const [l1, l2] = lp.lines;
    const giveX = rng.bool();
    const answer = l2.c;
    // The slip in solving the first line for the other mean: the known term moved across unchanged in sign.
    const otherWrong = giveX ? (l1.c + l1.a * lp.mx) / l1.b : (l1.c + l1.b * lp.my) / l1.a;
    const kWrong = giveX ? l2.a * lp.mx + l2.b * otherWrong : l2.a * otherWrong + l2.b * lp.my;
    const given = giveX ? `x̄ = ${lp.mx}` : `ȳ = ${lp.my}`;
    const found = giveX ? `ȳ = ${lp.my}` : `x̄ = ${lp.mx}`;
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(l1)} and ${lineWithK(l2)}, where k is a constant. The mean of ${giveX ? 'x' : 'y'} is ${given}. Find k.`),
      conventions: [DP2],
      hints: ['Both lines pass through (x̄, ȳ).', `Put ${given} into the first line to find the other mean, then put both means into the second line.`],
      working: [
        { title: 'Other mean', text: `${lineText(l1)} with ${given} gives ${found}` },
        { title: 'k', text: `k = ${l2.a} × ${lp.mx} ${l2.b < 0 ? '−' : '+'} ${Math.abs(l2.b)} × ${lp.my} = ${fig(answer)}` },
      ],
      explanation: `The means (${lp.mx}, ${lp.my}) lie on both lines, so k = ${fixed(answer)}.`,
      answer,
      errors: [
        err(kWrong, 'Moved the known term across without changing its sign when solving the first line.', 'A term changes sign when it moves to the other side.', true),
        err(giveX ? l2.a * lp.mx : l2.b * lp.my, `Left out the ${giveX ? 'y' : 'x'} term of the second line.`, 'Both means must be put into the second line.'),
        err(giveX ? (l2.a + l2.b) * lp.mx : (l2.a + l2.b) * lp.my, `Took the mean of ${giveX ? 'y' : 'x'} equal to the given mean.`, 'The two means are different; find the other one from the first line.'),
        err(l2.a * lp.mx - l2.b * lp.my, 'Changed the sign of the y term in the second line.', 'Put the means into the line exactly as it is written.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const l1 = linesIn(t)[0];
    const m = /(\d*)x ([+−]) (\d*)y = k/.exec(t);
    if (l1 === undefined || m === null) return false;
    const a2 = m[1] === '' ? 1 : Number(m[1]);
    const b2 = (m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : Number(m[3]));
    const gx = valueOf(t, 'x̄');
    const gy = valueOf(t, 'ȳ');
    const mx = Number.isFinite(gx) ? gx : (l1.c - l1.b * gy) / l1.a;
    const my = Number.isFinite(gy) ? gy : (l1.c - l1.a * gx) / l1.b;
    return showsSigned(q, a2 * mx + b2 * my);
  },
};

// ---------------------------------------------------------------- c5: which line is which

export const identifyLinesTemplate: Template<McqQuestion> = {
  ...mcqMeta('identify-lines', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const lp = linePair(rng, s.sign, MX, MY);
    if (lp === null) return null;
    const [l1, l2] = lp.lines;
    const askYx = rng.bool();
    const correct = lineText(askYx ? lp.yx : lp.xy);
    const wrongLine = lineText(askYx ? lp.xy : lp.yx);
    const swapped = asByx(lp.xy) * asBxy(lp.yx);
    const truth = asByx(lp.yx) * asBxy(lp.xy);
    return textMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(l1)} and ${lineText(l2)}. Which is the regression line of ${askYx ? 'y on x' : 'x on y'}?`),
      conventions: [NOTATION],
      hints: ['Try one assignment: read byx from the line taken as y on x and bxy from the other.', 'The right assignment gives byx × bxy = r², at most 1.'],
      working: [
        { title: 'Try one way', text: `Taking ${lineText(lp.yx)} as y on x and ${lineText(lp.xy)} as x on y: byx × bxy = ${paren(asByx(lp.yx))} × ${paren(asBxy(lp.xy))} = ${fig(truth, 4)}, at most 1.` },
        { title: 'The other way', text: `Swapping them gives ${paren(asByx(lp.xy))} × ${paren(asBxy(lp.yx))} = ${fig(swapped, 4)}, more than 1, so it is impossible.` },
      ],
      explanation: `Only one assignment keeps byx × bxy at most 1, so the line of ${askYx ? 'y on x' : 'x on y'} is ${correct}.`,
      correct,
      errors: [
        err(wrongLine, 'Assigned the lines the wrong way round.', `Then byx × bxy = ${fig(swapped, 4)}, which is more than 1 and cannot be r².`, true),
        err('Either of them: the two lines give the same estimates', 'Thought the two regression lines are interchangeable.', 'The lines differ unless r = ±1, and each is fitted to estimate one variable.'),
        err(`Neither: a line of ${askYx ? 'y on x' : 'x on y'} must pass through the origin`, 'Thought a regression line passes through the origin.', 'Regression lines pass through the means (x̄, ȳ), not the origin.'),
        err('They cannot be told apart without the original data', 'Thought the lines cannot be identified from their equations.', 'The product test on the coefficients tells them apart.'),
      ],
    });
  }),
  verify(q) {
    const ls = two(linesIn(q.prompt.text));
    if (ls === null) return false;
    const id = identify(ls[0], ls[1]);
    if (id === null) return false;
    return showsText(q, lineText(/line of y on x\?/.test(q.prompt.text) ? id.yx : id.xy));
  },
};

// ---------------------------------------------------------------- c5: r from two unnamed lines

export const rFromLinesTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-two-lines', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const lp = linePair(rng, s.sign, MX, MY);
    if (lp === null) return null;
    const [l1, l2] = lp.lines;
    const byx = asByx(lp.yx);
    const bxy = asBxy(lp.xy);
    const answer = s.sign * Math.sqrt(byx * bxy);
    if (roundSafe(answer, 2) === null) return null;
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(l1)} and ${lineText(l2)}. Find the correlation coefficient r.`),
      conventions: [NOTATION, DP2],
      hints: ['Decide which line is y on x: the coefficients must multiply to at most 1.', 'r = ±√(byx × bxy), with the sign of the coefficients.'],
      working: [
        { title: 'Which line is which', text: `y on x: ${lineText(lp.yx)}, byx = ${fig(byx, 4)}; x on y: ${lineText(lp.xy)}, bxy = ${fig(bxy, 4)}` },
        { title: 'r', text: `${s.sign < 0 ? '−' : ''}√(${fig(byx * bxy, 4)}) = ${fixed(answer)}` },
      ],
      explanation: `With the lines the right way round, byx × bxy = ${fig(byx * bxy, 4)}, so r = ${fixed(answer)}.`,
      answer,
      errors: [
        err(s.sign / Math.sqrt(byx * bxy), 'Assigned the lines the wrong way round.', `That gives byx × bxy = ${fig(1 / (byx * bxy), 4)}, above 1, so r would exceed 1, which is impossible.`, true),
        err(byx * bxy, 'Gave the product of the coefficients, not its square root.', 'The product of the coefficients is r².'),
        err((byx + bxy) / 2, 'Took the arithmetic mean of the coefficients.', 'r is the geometric mean of the coefficients.'),
        err(s.sign * Math.sqrt(byx / bxy), 'Solved the line of x on y for y, so bxy was read upside down.', 'bxy is the coefficient of y once the line of x on y is solved for x.'),
        ...signSlip(answer, 'r'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const ls = two(linesIn(q.prompt.text));
    if (ls === null) return false;
    const id = identify(ls[0], ls[1]);
    if (id === null) return false;
    return showsSigned(q, Math.sign(id.byx) * Math.sqrt(id.byx * id.bxy));
  },
};

// ---------------------------------------------------------------- c5: a coefficient from two unnamed lines

export const coefficientFromLinesTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-two-lines', 'c5', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const lp = linePair(rng, s.sign, MX, MY);
    if (lp === null) return null;
    const [l1, l2] = lp.lines;
    const askYx = rng.bool();
    const byx = asByx(lp.yx);
    const bxy = asBxy(lp.xy);
    const answer = askYx ? byx : bxy;
    if (roundSafe(answer, 2) === null) return null;
    const what = askYx ? 'byx' : 'bxy';
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(l1)} and ${lineText(l2)}. Find ${what}.`),
      conventions: [NOTATION, DP2],
      hints: ['First decide which line is which: byx × bxy must be at most 1.', askYx ? 'Solve the line of y on x for y.' : 'Solve the line of x on y for x.'],
      working: [
        { title: 'Which line is which', text: `y on x: ${lineText(lp.yx)}; x on y: ${lineText(lp.xy)}; byx × bxy = ${fig(byx * bxy, 4)}, at most 1` },
        { title: what, text: askYx ? `${lineText(lp.yx)} gives y = ${fig(lp.yx.c / lp.yx.b, 4)} ${byx < 0 ? '−' : '+'} ${fig(Math.abs(byx), 4)}x, so byx = ${fixed(answer)}` : `${lineText(lp.xy)} gives x = ${fig(lp.xy.c / lp.xy.a, 4)} ${bxy < 0 ? '−' : '+'} ${fig(Math.abs(bxy), 4)}y, so bxy = ${fixed(answer)}` },
      ],
      explanation: `With the lines the right way round, byx = ${fig(byx, 4)} and bxy = ${fig(bxy, 4)}, so ${what} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(askYx ? asByx(lp.xy) : asBxy(lp.yx), `Read ${what} from the wrong line.`, `With the lines swapped the coefficients multiply to ${fig(1 / (byx * bxy), 4)}, more than 1, which is impossible.`, true),
        err(askYx ? asBxy(lp.yx) : asByx(lp.xy), `Solved the right line for the wrong variable.`, askYx ? 'byx comes from solving the line of y on x for y.' : 'bxy comes from solving the line of x on y for x.'),
        err(askYx ? bxy : byx, `Gave ${askYx ? 'bxy' : 'byx'} instead.`, `The question asks for ${what}.`),
        ...signSlip(answer, what),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const ls = two(linesIn(q.prompt.text));
    if (ls === null) return false;
    const id = identify(ls[0], ls[1]);
    if (id === null) return false;
    return showsSigned(q, /Find byx\./.test(q.prompt.text) ? id.byx : id.bxy);
  },
};
