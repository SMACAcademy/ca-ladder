/**
 * Q25 estimating templates (c6), and estimating from two unnamed lines (c5). The rule throughout:
 * estimate y from the line of y on x and x from the line of x on y. The key slip of every template is
 * using the other line. Each verify reads the printed figures back and estimates by another route:
 * from the printed line equations directly, or through the covariance.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { figureMcq, roundSafe, withRetries, type McqBody } from '../shared/objective';
import { RAW_SCENES, bySums, deviations, pairsIn, pairsTable, rawPairs } from './Q25.coefficients';
import {
  DP2,
  NOTATION,
  SIGNED2,
  asBxy,
  asByx,
  decimalPair,
  err,
  exactAt,
  fig,
  fixed,
  identify,
  lineText,
  linePair,
  linesIn,
  mcqMeta,
  paren,
  num,
  scene,
  showsSigned,
  solvedIn,
  solvedText,
  sum,
  valueOf,
  type Line,
} from './Q25.shared';

/** The given value in 'Estimate y when x = 26.' */
function given(text: string): { v: 'x' | 'y'; value: number } | null {
  const m = /when ([xy]) = (−?[\d.,]+)/.exec(text);
  return m ? { v: m[1] as 'x' | 'y', value: num(m[2]) } : null;
}

const offset = (rng: Rng, lo: number, hi: number) => (rng.bool() ? 1 : -1) * rng.int(lo, hi);

// ---------------------------------------------------------------- c6: from the means and both coefficients

export const estimateFromMeansTemplate: Template<McqQuestion> = {
  ...mcqMeta('estimate-from-means', 'c6', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const pair = decimalPair(rng, s.sign);
    if (pair === null) return null;
    const mx = rng.int(10, 40);
    const my = rng.int(10, 60);
    const ofY = rng.bool();
    const [own, from, b, wrongB] = ofY ? [my, mx, pair.byx, pair.bxy] : [mx, my, pair.bxy, pair.byx];
    const at = from + offset(rng, 2, 9);
    const answer = own + b * (at - from);
    // An estimate of a count, a price or a mark below zero is not believable.
    if (answer <= 0) return null;
    const [est, src, coef] = ofY ? ['y', 'x', 'byx'] : ['x', 'y', 'bxy'];
    const bar = (v: string) => (v === 'x' ? 'x̄' : 'ȳ');
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The means are x̄ = ${mx} and ȳ = ${my}; the regression coefficients are byx = ${fig(pair.byx)} and bxy = ${fig(pair.bxy)}. Estimate ${est} when ${src} = ${at}.`),
      conventions: [NOTATION, DP2],
      hints: [`To estimate ${est}, use the line of ${est} on ${src}: ${est} − ${bar(est)} = ${coef}(${src} − ${bar(src)}).`],
      working: [
        { title: 'Line', text: `${est} − ${own} = ${fig(b)}(${src} − ${from})` },
        { title: 'Estimate', text: `${est} = ${own} + ${paren(b)} × (${at} − ${from}) = ${own} ${b * (at - from) < 0 ? '−' : '+'} ${fig(Math.abs(b * (at - from)))} = ${fixed(answer)}` },
      ],
      explanation: `The line of ${est} on ${src} gives ${est} = ${own} + ${paren(b)} × ${paren(at - from)} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(own + wrongB * (at - from), `Used ${ofY ? 'bxy' : 'byx'} to estimate ${est}.`, `${est} is estimated from the line of ${est} on ${src}, whose slope is ${coef}.`, true),
        err(b * (at - from), `Forgot to add the mean ${bar(est)}.`, `The line is ${est} = ${bar(est)} + ${coef}(${src} − ${bar(src)}).`),
        err(own + b * at, `Did not subtract the mean ${bar(src)} from the given ${src}.`, `The coefficient multiplies the deviation ${src} − ${bar(src)}.`),
        err(own - b * (at - from), 'Subtracted the change instead of adding it.', `${coef} × (${src} − ${bar(src)}) is added to ${bar(est)}, sign and all.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const g = given(t);
    if (g === null) return false;
    const mx = valueOf(t, 'x̄');
    const my = valueOf(t, 'ȳ');
    // Build the line in general form and read the estimate off it.
    if (g.v === 'x') {
      const b = valueOf(t, 'byx');
      return showsSigned(q, b * g.value + (my - b * mx));
    }
    const b = valueOf(t, 'bxy');
    return showsSigned(q, b * g.value + (mx - b * my));
  },
};

// ---------------------------------------------------------------- c6: from two named lines in solved form

export const estimateNamedLinesTemplate: Template<McqQuestion> = {
  ...mcqMeta('estimate-from-named-lines', 'c6', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const pair = decimalPair(rng, s.sign);
    if (pair === null) return null;
    const { byx: p, bxy: q } = pair;
    const mx = rng.int(10, 40);
    const my = rng.int(10, 60);
    const a1 = my - p * mx;
    const a2 = mx - q * my;
    if (Math.abs(a1) < 0.5 || Math.abs(a2) < 0.5) return null;
    const ofX = rng.bool();
    const at = (ofX ? my : mx) + offset(rng, 2, 9);
    const answer = ofX ? a2 + q * at : a1 + p * at;
    if (answer <= 0) return null;
    const wrongLine = ofX ? (at - a1) / p : (at - a2) / q;
    const [est, src] = ofX ? ['x', 'y'] : ['y', 'x'];
    const yLine = solvedText('y', a1, p);
    const xLine = solvedText('x', a2, q);
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The regression line of y on x is ${yLine}, and the regression line of x on y is ${xLine}. Estimate ${est} when ${src} = ${at}.`),
      conventions: [DP2],
      hints: [`To estimate ${est}, use the line of ${est} on ${src}.`, `Put ${src} = ${at} into ${ofX ? xLine : yLine}.`],
      working: [{ title: 'Estimate', text: `${est} = ${fig(ofX ? a2 : a1)} + ${paren(ofX ? q : p)} × ${at} = ${fixed(answer)}` }],
      explanation: `The line of ${est} on ${src}, ${ofX ? xLine : yLine}, gives ${est} = ${fixed(answer)} when ${src} = ${at}.`,
      answer,
      errors: [
        err(wrongLine, `Estimated ${est} from the line of ${src} on ${est}, solved for ${est}.`, `That line is fitted to estimate ${src}; ${est} is estimated from the line of ${est} on ${src}.`, true),
        err((ofX ? q : p) * at, 'Left out the constant term of the line.', `The line is ${ofX ? xLine : yLine}; the constant is part of the estimate.`),
        err(ofX ? a1 + p * at : a2 + q * at, `Put ${src} = ${at} into the line of ${src} on ${est} in place of ${est}.`, `That line takes a value of ${est}, not of ${src}, and it is the wrong line for estimating ${est}.`),
        err(ofX ? a2 - q * at : a1 - p * at, 'Subtracted the slope term instead of adding it.', 'Read the sign of the slope term from the line as written.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const g = given(t);
    if (g === null) return false;
    const line = solvedIn(t).find((l) => l.lhs !== g.v);
    if (line === undefined) return false;
    return showsSigned(q, line.constant + line.slope * g.value);
  },
};

// ---------------------------------------------------------------- c6 and c5: from two unnamed lines

/** y from a line given x, or x from a line given y. */
const solveLine = (l: Line, v: 'x' | 'y', value: number) => (v === 'x' ? (l.c - l.a * value) / l.b : (l.c - l.b * value) / l.a);

function unnamedEstimate(rng: Rng, est: 'x' | 'y'): McqBody | null {
  const s = scene(rng);
  const lp = linePair(rng, s.sign, [10, 40], [10, 60]);
  if (lp === null) return null;
  const [l1, l2] = lp.lines;
  const src = est === 'y' ? 'x' : 'y';
  const at = (est === 'y' ? lp.mx : lp.my) + offset(rng, 2, 8);
  const right = est === 'y' ? lp.yx : lp.xy;
  const wrong = est === 'y' ? lp.xy : lp.yx;
  const answer = solveLine(right, src, at);
  if (answer <= 0 || roundSafe(answer, 2) === null) return null;
  const own = est === 'y' ? lp.my : lp.mx;
  const coef = est === 'y' ? asByx(lp.yx) : asBxy(lp.xy);
  const bar = est === 'y' ? 'ȳ' : 'x̄';
  const byx = asByx(lp.yx);
  const bxy = asBxy(lp.xy);
  return figureMcq(rng, {
    prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(l1)} and ${lineText(l2)}. Estimate ${est} when ${src} = ${at}.`),
    conventions: [NOTATION, DP2],
    hints: ['Decide which line is which: byx × bxy must be at most 1.', `Estimate ${est} from the line of ${est} on ${src}.`],
    working: [
      { title: 'Which line is which', text: `y on x: ${lineText(lp.yx)} (byx = ${fig(byx, 4)}); x on y: ${lineText(lp.xy)} (bxy = ${fig(bxy, 4)}); product ${fig(byx * bxy, 4)}, at most 1` },
      { title: 'Estimate', text: `Put ${src} = ${at} into ${lineText(right)}: ${est} = ${fixed(answer)}` },
    ],
    explanation: `The line of ${est} on ${src} is ${lineText(right)}; with ${src} = ${at} it gives ${est} = ${fixed(answer)}.`,
    answer,
    errors: [
      err(solveLine(wrong, src, at), `Estimated ${est} from the line of ${src} on ${est}.`, `That line is fitted to estimate ${src}; for ${est} use the line of ${est} on ${src}.`, true),
      err(own, `Gave the mean ${bar} without using the given ${src}.`, `The estimate moves away from ${bar} by the coefficient times (${src} − ${est === 'y' ? 'x̄' : 'ȳ'}).`),
      err(coef * (at - (est === 'y' ? lp.mx : lp.my)), `Forgot to add the mean ${bar}.`, `The estimate is ${bar} plus the coefficient times the deviation of ${src}.`),
      err(own + coef * at, `Did not subtract the mean of ${src} from the given ${src}.`, `The coefficient multiplies the deviation ${src} − ${est === 'y' ? 'x̄' : 'ȳ'}, not ${src} itself.`),
      err(own - coef * (at - (est === 'y' ? lp.mx : lp.my)), 'Subtracted the change instead of adding it.', `The coefficient times (${src} − ${est === 'y' ? 'x̄' : 'ȳ'}) is added to ${bar}, sign and all.`),
    ],
    format: SIGNED2,
  });
}

function verifyUnnamed(q: McqQuestion): boolean {
  const t = q.prompt.text;
  const g = given(t);
  const ls = linesIn(t);
  if (g === null || ls.length < 2) return false;
  const id = identify(ls[0] as Line, ls[1] as Line);
  if (id === null) return false;
  // Estimate through the means and the coefficient rather than from the line itself.
  const det = id.yx.a * id.xy.b - id.xy.a * id.yx.b;
  const mx = (id.yx.c * id.xy.b - id.xy.c * id.yx.b) / det;
  const my = (id.yx.a * id.xy.c - id.xy.a * id.yx.c) / det;
  return g.v === 'x' ? showsSigned(q, my + id.byx * (g.value - mx)) : showsSigned(q, mx + id.bxy * (g.value - my));
}

export const estimateYUnnamedTemplate: Template<McqQuestion> = {
  ...mcqMeta('estimate-y-from-two-lines', 'c6', 'medium', 2),
  generate: withRetries((rng) => unnamedEstimate(rng, 'y')),
  verify: verifyUnnamed,
};

export const estimateXUnnamedTemplate: Template<McqQuestion> = {
  ...mcqMeta('estimate-x-from-two-lines', 'c5', 'medium', 2),
  generate: withRetries((rng) => unnamedEstimate(rng, 'x')),
  verify: verifyUnnamed,
};

// ---------------------------------------------------------------- c6: from a small table of pairs

export const estimateRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('estimate-from-raw-data', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const sc = rng.pick(RAW_SCENES);
    const data = rawPairs(rng, sc, 5);
    if (data === null) return null;
    const { xs, ys } = data;
    const d = deviations(xs, ys);
    if (d.sxy === 0) return null;
    const r = d.sxy / Math.sqrt(d.sxx * d.syy);
    if (Math.abs(r) < 0.5) return null;
    const ofY = rng.bool();
    const [est, src] = ofY ? ['y', 'x'] : ['x', 'y'];
    const [own, from] = ofY ? [d.my, d.mx] : [d.mx, d.my];
    const b = ofY ? d.sxy / d.sxx : d.sxy / d.syy;
    const other = ofY ? d.sxy / d.syy : d.sxy / d.sxx;
    const at = Math.round(from) + offset(rng, 1, 4);
    if (xs.includes(at) && ofY) return null;
    const answer = own + b * (at - from);
    if (answer <= 0 || roundSafe(answer, 2) === null) return null;
    const what = ofY ? 'byx' : 'bxy';
    const den = ofY ? 'Σdx²' : 'Σdy²';
    return figureMcq(rng, {
      prompt: rich(`${sc.lead(rng)} Using the appropriate regression line, estimate ${est} when ${src} = ${at}.`, [pairsTable(sc, xs, ys)]),
      conventions: [NOTATION, DP2],
      hints: [`Estimate ${est} from the line of ${est} on ${src}.`, `${what} = Σdxdy ÷ ${den}; the line passes through (x̄, ȳ).`],
      working: [
        { title: 'Means', text: `x̄ = ${sum(xs)} ÷ 5 = ${fig(d.mx)}; ȳ = ${sum(ys)} ÷ 5 = ${fig(d.my)}` },
        { title: 'Sums', text: `Σdxdy = ${fig(d.sxy)}; ${den} = ${fig(ofY ? d.sxx : d.syy)}` },
        { title: what, text: `${fig(d.sxy)} ÷ ${fig(ofY ? d.sxx : d.syy)} = ${fig(b, 4)}` },
        { title: 'Estimate', text: `${est} = ${fig(own)} + ${paren(b)} × (${at} − ${fig(from)}) = ${fixed(answer)}` },
      ],
      explanation: `The line of ${est} on ${src} through the means, with ${what} = ${fig(b, 4)}, gives ${est} = ${fixed(answer)} when ${src} = ${at}.`,
      answer,
      errors: [
        err(own + (at - from) / other, `Estimated ${est} from the line of ${src} on ${est}, solved for ${est}.`, `That line is fitted to estimate ${src}; for ${est} use the line of ${est} on ${src}.`, true),
        err(own + other * (at - from), `Used ${ofY ? 'bxy' : 'byx'} as the slope of the line of ${est} on ${src}.`, `The slope of the line of ${est} on ${src} is ${what} = Σdxdy ÷ ${den}.`),
        err(b * (at - from), `Forgot to add the mean of ${est}.`, `The line is ${est} = mean of ${est} + ${what} × (${src} − mean of ${src}).`),
        err(own + b * at, `Did not subtract the mean of ${src} from the given ${src}.`, `${what} multiplies the deviation of ${src} from its mean.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const { xs, ys } = pairsIn(q);
    const g = given(q.prompt.text);
    if (xs.length !== 5 || ys.length !== 5 || g === null) return false;
    const b = bySums(xs, ys);
    const mx = sum(xs) / 5;
    const my = sum(ys) / 5;
    return g.v === 'x' ? showsSigned(q, my + b.byx * (g.value - mx)) : showsSigned(q, mx + b.bxy * (g.value - my));
  },
};

// ---------------------------------------------------------------- c6: from r, the standard deviations and the means

const SDS = [2, 3, 4, 5, 6, 8, 10, 12, 15] as const;

export const estimateFromRTemplate: Template<McqQuestion> = {
  ...mcqMeta('estimate-from-r-and-sds', 'c6', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const r = s.sign * rng.pick([0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9]);
    const sx = rng.pick(SDS);
    const sy = rng.pick(SDS);
    if (sx === sy) return null;
    const byx = (r * sy) / sx;
    const bxy = (r * sx) / sy;
    if (!exactAt(byx, 3) || !exactAt(bxy, 3)) return null;
    const mx = rng.int(10, 40);
    const my = rng.int(10, 60);
    const ofX = rng.bool();
    const [est, src] = ofX ? ['x', 'y'] : ['y', 'x'];
    const [own, from, b, other] = ofX ? [mx, my, bxy, byx] : [my, mx, byx, bxy];
    const at = from + offset(rng, 2, 9);
    const answer = own + b * (at - from);
    if (answer <= 0 || roundSafe(answer, 2) === null) return null;
    const formula = ofX ? 'bxy = r × σx ÷ σy' : 'byx = r × σy ÷ σx';
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The means are x̄ = ${mx} and ȳ = ${my}, the standard deviations σx = ${sx} and σy = ${sy}, and r = ${fig(r)}. Estimate ${est} when ${src} = ${at}.`),
      conventions: [NOTATION, DP2],
      hints: [`Estimate ${est} from the line of ${est} on ${src}.`, formula],
      working: [
        { title: ofX ? 'bxy' : 'byx', text: `${fig(r)} × ${ofX ? sx : sy} ÷ ${ofX ? sy : sx} = ${fig(b, 4)}` },
        { title: 'Estimate', text: `${est} = ${own} + ${paren(b)} × (${at} − ${from}) = ${fixed(answer)}` },
      ],
      explanation: `With ${formula} = ${fig(b, 4)}, the line of ${est} on ${src} gives ${est} = ${fixed(answer)} when ${src} = ${at}.`,
      answer,
      errors: [
        err(own + other * (at - from), `Used ${ofX ? 'byx = r × σy ÷ σx' : 'bxy = r × σx ÷ σy'} as the slope.`, `Estimating ${est} needs the coefficient of ${est} on ${src}: ${formula}.`, true),
        err(own + (at - from) / other, `Estimated ${est} from the line of ${src} on ${est}, solved for ${est}.`, `That line is fitted to estimate ${src}.`),
        err(b * (at - from), `Forgot to add the mean of ${est}.`, `The line passes through the means: ${est} = mean of ${est} + coefficient × (${src} − mean of ${src}).`),
        err(own + r * (at - from), 'Used r as the slope.', `The slope is r times the ratio of the standard deviations: ${formula}.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const g = given(t);
    if (g === null) return false;
    const cov = valueOf(t, 'r') * valueOf(t, 'σx') * valueOf(t, 'σy');
    const mx = valueOf(t, 'x̄');
    const my = valueOf(t, 'ȳ');
    if (g.v === 'y') return showsSigned(q, mx + (cov / valueOf(t, 'σy') ** 2) * (g.value - my));
    return showsSigned(q, my + (cov / valueOf(t, 'σx') ** 2) * (g.value - mx));
  },
};
