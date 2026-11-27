/**
 * Q04 objective functions at corner points (c6) and whole word problems (c7). Every region has
 * whole-number corners, so each verify can walk all whole-number points of the printed region and
 * confirm the best value without using the corner rule the question teaches.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  P,
  cornersOf,
  drawPolygon,
  frac,
  inRegion,
  latticeBest,
  lhs,
  limitText,
  limitsIn,
  lineThrough,
  plainLimitsIn,
  pointList,
  pointsIn,
  pt,
  type Limit,
  type Point,
} from './Q04.math';
import { cleanPolygon } from './Q04.plane';
import {
  COUNT,
  CORNER_RULE,
  HOURS,
  RUPEES,
  answerText,
  err,
  mcqMeta,
  numericMcq,
  person,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type McqBody,
} from './Q04.shared';

/** Read Z = 3x + 2y back from a text. */
function objectiveIn(text: string): { p: number; q: number } | null {
  const m = /Z = (\d*)x \+ (\d*)y/.exec(text);
  if (!m) return null;
  return { p: m[1] === '' ? 1 : Number(m[1]), q: m[2] === '' ? 1 : Number(m[2]) };
}

const allDifferent = (xs: readonly number[]) => new Set(xs).size === xs.length;
const wholeOr = (v: number) => (Number.isInteger(v) ? v : NaN);

// ---------------------------------------------------------------- c6: read the best value from corner points

export const valueAtCornersTemplate: Template<McqQuestion> = {
  ...mcqMeta('value-at-corners', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const g = drawPolygon(rng, rng.pick<1 | 2>([1, 2]), 9, 16);
    if (g === null) return null;
    const [s, t] = [rng.int(1, 5), rng.int(1, 5)];
    const corners = [P(0, 0), P(g.X, 0), ...g.inner, P(0, g.Y)].map((c) => P(c.x + s, c.y + t));
    const p = rng.int(1, 9);
    const q = rng.int(1, 9);
    if (p === q) return null;
    const Z = (c: Point) => p * c.x + q * c.y;
    const values = corners.map(Z);
    if (!allDifferent(values)) return null;
    const want = rng.pick(['maximum', 'minimum'] as const);
    const answer = want === 'maximum' ? Math.max(...values) : Math.min(...values);
    const other = want === 'maximum' ? Math.min(...values) : Math.max(...values);
    const at = corners[values.indexOf(answer)] as Point;
    const sorted = [...values].sort((a, b) => a - b);
    const next = want === 'maximum' ? (sorted.at(-2) as number) : (sorted[1] as number);
    const swapped = corners.map((c) => q * c.x + p * c.y);
    const farX = corners.reduce((b, c) => (c.x > b.x ? c : b));
    const labels = ['A', 'B', 'C', 'D', 'E'];
    const objective = `Z = ${lhs(p, q)}`;
    return numericMcq(rng, {
      prompt: rich(`The corner points of a feasible region are listed below. What is the ${want} value of ${objective} over the region?`, [
        table(['Corner', 'x', 'y'], corners.map((c, i) => [labels[i] as string, String(c.x), String(c.y)])),
      ]),
      conventions: [CORNER_RULE],
      hints: ['Work out Z at every corner.', `Then pick the ${want === 'maximum' ? 'largest' : 'smallest'}.`],
      working: [
        { title: 'Z at each corner', text: corners.map((c, i) => `${labels[i] as string}: ${values[i]}`).join('; ') },
        { title: want === 'maximum' ? 'Largest' : 'Smallest', text: `${answer}, at ${pt(at)}` },
      ],
      explanation: `Over the corners Z runs from ${sorted[0]} to ${sorted.at(-1)}, so the ${want} is ${answer}.`,
      answer,
      errors: [
        err(other, `Gave the ${want === 'maximum' ? 'minimum' : 'maximum'} instead.`, `The question asks for the ${want}.`, true),
        err(want === 'maximum' ? Math.max(...swapped) : Math.min(...swapped), 'Used each coefficient with the wrong letter.', `${objective} takes ${p} with x and ${q} with y.`),
        err(next, 'Missed one corner and took the next best.', 'Every corner must be tested.'),
        err(Z(farX), 'Took the corner with the largest x without testing the others.', 'The best corner depends on the whole of Z, not on x alone.'),
      ],
      format: COUNT,
    });
  }, 300),
  verify(q) {
    const z = objectiveIn(q.prompt.text);
    if (z === null) return false;
    const values = (q.prompt.tables?.[0]?.rows ?? []).map((r) => z.p * Number(r[1]) + z.q * Number(r[2]));
    return shows(q, q.prompt.text.includes('maximum') ? Math.max(...values) : Math.min(...values));
  },
};

// ---------------------------------------------------------------- c6: maximise over a two-line region

export const maximiseOnRegionTemplate: Template<McqQuestion> = {
  ...mcqMeta('maximise-on-region', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second, corner, X, Y, outerX, outerY } = g;
    const p = rng.int(1, 9);
    const q = rng.int(1, 9);
    if (p === q) return null;
    const Z = (c: Point) => p * c.x + q * c.y;
    const corners = [P(X, 0), corner, P(0, Y)];
    const values = corners.map(Z);
    if (!allDifferent(values)) return null;
    const answer = Math.max(...values);
    const atCrossing = answer === Z(corner);
    const axisBest = Math.max(Z(P(X, 0)), Z(P(0, Y)));
    const objective = `Z = ${lhs(p, q)}`;
    return numericMcq(rng, {
      prompt: rich(`Maximise ${objective} subject to ${limitText(first)}, ${limitText(second)}, x ≥ 0 and y ≥ 0. What is the maximum value of Z?`),
      conventions: [CORNER_RULE],
      hints: ['Find every corner: the origin, one point on each axis, and where the two lines meet.', 'Work out Z at each corner.'],
      working: [
        { title: 'Corners', text: pointList([P(0, 0), ...corners]) },
        { title: 'Z at each', text: `0; ${values.join('; ')}` },
        { title: 'Maximum', text: `${answer}, at ${pt(corners[values.indexOf(answer)] as Point)}` },
      ],
      explanation: `Testing all four corners gives a largest value of ${answer}.`,
      answer,
      errors: [
        atCrossing
          ? err(axisBest, 'Tested only the corners on the axes.', `The meeting point ${pt(corner)} is also a corner, and it gives ${Z(corner)}.`, true)
          : err(Z(corner), 'Assumed the best point is always where the two lines meet.', `The corner on the axis gives more, ${answer}.`, true),
        err(q * corner.x + p * corner.y, 'Worked out Z at the meeting point with each coefficient on the wrong letter.', `${objective} takes ${p} with x and ${q} with y.`),
        err(Math.max(p * outerX, q * outerY), 'Used the farther point where a line meets an axis.', 'That point breaks the other limit, so it is outside the region.'),
        err(Math.min(...values), 'Took the smallest of the corner values away from the origin.', 'A maximum is the largest value.'),
      ],
      format: COUNT,
    });
  }, 300),
  verify(q) {
    const z = objectiveIn(q.prompt.text);
    if (z === null) return false;
    const limits = plainLimitsIn(q.prompt.text);
    const reach = Math.max(...limits.map((l) => Math.ceil(l.c / Math.min(l.a, l.b))));
    return shows(q, latticeBest(limits, z.p, z.q, 'max', reach).best);
  },
};

// ---------------------------------------------------------------- c6: the matrix product EC

export const matrixProductTemplate: Template<McqQuestion> = {
  ...mcqMeta('matrix-product-ec', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = drawPolygon(rng, 1, 9, 12);
    if (g === null) return null;
    const corners = [P(0, 0), P(g.X, 0), ...g.inner, P(0, g.Y)];
    const p = rng.int(2, 9);
    const q = rng.int(2, 9);
    if (p === q) return null;
    const list = (f: (c: Point) => number) => corners.map(f).join(', ');
    const correct = list((c) => p * c.x + q * c.y);
    const best = Math.max(...corners.map((c) => p * c.x + q * c.y));
    return textMcq(rng, {
      prompt: rich(`E is the matrix of extreme points of a feasible region, one point on each row. C is the column vector of the coefficients of Z = ${lhs(p, q)}, with first entry ${p} and second entry ${q}. What are the entries of the column EC, from the top row down?`, [
        table(['Row', 'x', 'y'], corners.map((c, i) => [String(i + 1), String(c.x), String(c.y)])),
      ]),
      conventions: ['Each entry of EC is one row of E multiplied by C.'],
      hints: ['A row (x, y) times C gives x × first entry + y × second entry.', 'That is Z worked out at that corner.'],
      working: corners.map((c, i) => ({ title: `Row ${i + 1}`, text: `${c.x} × ${p} + ${c.y} × ${q} = ${p * c.x + q * c.y}` })),
      explanation: `Each entry of EC is the value of Z at that corner, so the largest entry, ${best}, is the maximum of Z.`,
      correct,
      errors: [
        err(list((c) => q * c.x + p * c.y), 'Used the entries of C in the wrong order.', `x goes with the first entry, ${p}.`, true),
        err(list((c) => p * c.x), 'Used only the first column of E.', 'Each row has an x part and a y part.'),
        err(list((c) => c.x + p + c.y + q), 'Added the entries of C to the row instead of multiplying.', 'Matrix multiplication multiplies each pair, then adds.'),
        err(list((c) => q * c.y), 'Used only the second column of E.', 'Each row has an x part and a y part.'),
      ],
    });
  }, 300),
  verify(q) {
    const z = objectiveIn(q.prompt.text);
    if (z === null) return false;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    return answerText(q) === rows.map((r) => z.p * Number(r[1]) + z.q * Number(r[2])).join(', ');
  },
};

// ---------------------------------------------------------------- c6: many best points

export const manyBestPointsTemplate: Template<McqQuestion> = {
  ...mcqMeta('many-best-points', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second, corner, X, Y } = g;
    const useFirst = rng.bool();
    const side = useFirst ? first : second;
    const end = useFirst ? P(X, 0) : P(0, Y);
    const far = useFirst ? P(0, Y) : P(X, 0);
    const m = rng.int(1, 5);
    const p = m * side.a;
    const q = m * side.b;
    const best = m * side.c;
    const low = p * far.x + q * far.y;
    const says = (v: number, where: string) => `Maximum ${v}, ${where}`;
    return textMcq(rng, {
      prompt: rich(`Maximise Z = ${lhs(p, q)} subject to ${limitText(first)}, ${limitText(second)}, x ≥ 0 and y ≥ 0. What is the maximum value of Z, and where is it reached?`),
      conventions: [CORNER_RULE],
      hints: ['Work out Z at every corner.', 'If two neighbouring corners tie, look at the side joining them.'],
      working: [
        { title: 'Corners', text: pointList([P(0, 0), P(X, 0), corner, P(0, Y)]) },
        { title: 'Z at each', text: `0; ${p * X}; ${p * corner.x + q * corner.y}; ${q * Y}` },
        { title: 'Same slope', text: `Z = ${lhs(p, q)} is ${m === 1 ? 'the left side' : `${m} times the left side`} of ${limitText(side)}, so it has the same slope as that side.` },
      ],
      explanation: `Two neighbouring corners tie at ${best}. When Z has the same slope as a side of the region, every point of that side gives the same best value, so there are many optimal solutions with one optimal value.`,
      correct: says(best, `at every point of the side from ${pt(end)} to ${pt(corner)}`),
      errors: [
        err(says(best, `at ${pt(corner)} only`), 'Stopped at the meeting point of the two lines.', `${pt(end)} gives the same value, and so does every point between them.`, true),
        err(says(best, `at ${pt(end)} only`), 'Stopped at the first corner that gave the best value.', `${pt(corner)} gives the same value, and so does every point between them.`),
        err(says(low, `at ${pt(far)} only`), 'Took the value at the far corner on the other axis.', `${low} is below ${best}.`),
      ],
    });
  }, 300),
  verify(q) {
    const z = objectiveIn(q.prompt.text);
    if (z === null) return false;
    const limits = plainLimitsIn(q.prompt.text);
    const reach = Math.max(...limits.map((l) => Math.ceil(l.c / Math.min(l.a, l.b))));
    const { best, at } = latticeBest(limits, z.p, z.q, 'max', reach);
    const text = answerText(q);
    const [e1, e2] = pointsIn(text);
    if (e1 === undefined || e2 === undefined) return false;
    return text.startsWith(`Maximum ${best},`) && [e1, e2].every((e) => at.some((p) => p.x === e.x && p.y === e.y));
  },
};

// ---------------------------------------------------------------- c6: the coefficient that makes a whole side best

/** The value of an option written '12' or '9/2'. */
const optionValue = (s: string) => {
  const [top, bottom] = s.split('/');
  return Number(top) / (bottom === undefined ? 1 : Number(bottom));
};

/** The slips within ten times the answer that keep two units from it and from each other; the key slip comes first. */
function apart(answer: number, slips: CommonError<string>[]): CommonError<string>[] {
  const kept: CommonError<string>[] = [];
  for (const e of slips) {
    const v = optionValue(e.value);
    if (v >= answer / 10 && v <= 10 * answer && [answer, ...kept.map((k) => optionValue(k.value))].every((o) => Math.abs(o - v) >= 2)) kept.push(e);
  }
  return kept;
}

export const coefficientForTieTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-for-tie', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second, corner, X, Y } = g;
    const side = rng.bool() ? first : second;
    if (side.a === side.b) return null;
    const m = rng.int(2, 6);
    const p = m * side.a;
    const k = m * side.b;
    const end = side === first ? P(X, 0) : P(0, Y);
    return textMcq(rng, {
      prompt: rich(`A feasible region has corner points ${pointList([P(0, 0), P(X, 0), corner, P(0, Y)])}. One of its sides, from ${pt(end)} to ${pt(corner)}, lies on the line ${limitText(side).replace('≤', '=')}. Z = ${p}x + ky is to be maximised, and every point of that side gives the same maximum value. What is k?`),
      conventions: ['k is a positive number.'],
      hints: ['Every point of the side gives the same Z only if Z has the same slope as the side.', `So ${p} : k must equal ${side.a} : ${side.b}.`],
      working: [
        { title: 'Same slope', text: `${p} : k = ${side.a} : ${side.b}` },
        { title: 'Solve', text: `k = ${p} × ${side.b} ÷ ${side.a} = ${k}` },
      ],
      explanation: `With k = ${k}, Z is ${m} times the left side of the line, so Z is the same all along that side.`,
      correct: String(k),
      errors: apart(k, [
        err(frac(p * side.a, side.b), 'Turned the ratio of the coefficients upside down.', `${p} goes with ${side.a}, so ${p} : k = ${side.a} : ${side.b}.`, true),
        err(String(side.b), 'Copied the coefficient of y from the line.', `Z’s x coefficient is ${m} times the line’s, so y’s must be too.`),
        err(String(p), 'Made the two coefficients of Z equal.', `Equal coefficients match a side with a slope of −1; here the slope comes from ${side.a} and ${side.b}.`),
        err(String(p + side.b - side.a), 'Matched the differences of the coefficients instead of their ratio.', 'Lines are parallel when their coefficients are in the same ratio.'),
      ]),
    });
  }, 300),
  verify(q) {
    const line = limitsIn(q.prompt.text)[0];
    const p = Number(/Z = (\d+)x/.exec(q.prompt.text)?.[1]);
    const k = Number(answerText(q));
    if (line === undefined || !Number.isInteger(k)) return false;
    return p * line.b === k * line.a;
  },
};

// ---------------------------------------------------------------- scenes for c7

interface Scene {
  a: string;
  b: string;
  process: [string, string, string];
}

const SCENES: Scene[] = [
  { a: 'fans', b: 'mixers', process: ['Assembly', 'Testing', 'Packing'] },
  { a: 'bags', b: 'wallets', process: ['Cutting', 'Stitching', 'Finishing'] },
  { a: 'pots', b: 'lamps', process: ['Moulding', 'Firing', 'Glazing'] },
  { a: 'desks', b: 'shelves', process: ['Sawing', 'Joining', 'Polishing'] },
  { a: 'cake boxes', b: 'pastry trays', process: ['Baking', 'Icing', 'Packing'] },
  { a: 'kurtas', b: 'shirts', process: ['Cutting', 'Stitching', 'Pressing'] },
];

const FIRM = ['Kaveri Works', 'Noor Crafts', 'Balaji Industries', 'Ganga Makers', 'Sai Krupa Units', 'Nilgiri Goods'];

const hoursHead = (s: Scene) => ['Process', `Hours for each of the ${s.a}`, `Hours for each of the ${s.b}`, 'Hours available'];

const hoursRow = (name: string, l: Limit) => [name, String(l.a), String(l.b), String(l.c)];

/** The hour limits of a printed table: first column of figures x, second y, last the hours. */
function limitsOfTable(q: McqQuestion, rows: number, op: Limit['op'] = '≤'): Limit[] {
  const out: Limit[] = [];
  for (let r = 0; r < rows; r++) {
    const [, a, b, c] = rowNumbers(q, r);
    out.push({ a: a as number, b: b as number, c: c as number, op });
  }
  return out;
}

const profitPair = (rng: Rng) => [rng.step(10, 120, 10), rng.step(10, 120, 10)] as const;

// ---------------------------------------------------------------- c7: hours left over

export const spareHoursTemplate: Template<McqQuestion> = {
  ...mcqMeta('spare-hours', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SCENES);
    const firm = rng.pick(FIRM);
    const u = rng.int(2, 12);
    const v = rng.int(2, 12);
    if (u === v) return null;
    // The plan is a true corner: two processes are used in full, and the third has hours to spare.
    const r = rng.int(0, 2);
    const rows = s.process.map((name, i) => {
      const a = rng.int(1, 6);
      const b = rng.int(1, 6);
      return { name, a, b, used: a * u + b * v, have: a * u + b * v + (i === r ? rng.pick([4, 6, 9, 12, 15]) : 0) };
    });
    const row = rows[r] as (typeof rows)[number];
    const one = rows[(r + 1) % 3] as (typeof rows)[number];
    const two = rows[(r + 2) % 3] as (typeof rows)[number];
    if (one.a * two.b === two.a * one.b || row.a === row.b) return null;
    const spare = row.have - row.used;
    return numericMcq(rng, {
      prompt: rich(`The best plan for the week at ${firm} is ${u} ${s.a} and ${v} ${s.b}. How many ${row.name.toLowerCase()} hours stay unused under this plan?`, [
        table(hoursHead(s), rows.map((x) => [x.name, String(x.a), String(x.b), String(x.have)])),
      ]),
      conventions: ['Hours unused = hours available − hours used.'],
      hints: ['Put the plan into that process’s row.', 'Hours used = hours for x units + hours for y units.'],
      working: [
        { title: 'Hours used', text: `${row.a} × ${u} + ${row.b} × ${v} = ${row.used}` },
        { title: 'Hours unused', text: `${row.have} − ${row.used} = ${spare}` },
      ],
      explanation: `The plan uses ${row.used} of the ${row.have} ${row.name.toLowerCase()} hours, so ${spare} stay unused. The other two processes are used in full, and their lines meet at this corner.`,
      answer: spare,
      allowZero: true,
      errors: [
        err(row.used, 'Gave the hours used instead of the hours unused.', `${row.used} hours are used; the question asks what is left of ${row.have}.`, true),
        err(row.have - (row.b * u + row.a * v), 'Multiplied each product’s count by the other product’s hours.', `In this row ${u} goes with the figure ${row.a} and ${v} with the figure ${row.b}.`),
        err(row.have, 'Gave the hours available.', 'The plan uses part of those hours.'),
        err(0, 'Assumed that every limit is met exactly at the best plan.', `Only the limits that meet at the corner are used in full; ${row.name.toLowerCase()} is not one of them.`),
      ],
      format: HOURS,
    });
  }, 60),
  verify(q) {
    const process = /How many (.+?) hours stay/.exec(q.prompt.text)?.[1] ?? '';
    const m = /plan for the week at .+? is (\d+) .+ and (\d+) /.exec(q.prompt.text);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const r = rows.findIndex((x) => (x[0] ?? '').toLowerCase() === process);
    if (!m || r < 0) return false;
    const [, a, b, have] = rowNumbers(q, r) as [number, number, number, number];
    return shows(q, have - a * Number(m[1]) - b * Number(m[2]));
  },
};

// ---------------------------------------------------------------- c7: the best plan from a story

export const storyBestPlanTemplate: Template<McqQuestion> = {
  ...mcqMeta('story-best-plan', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second, corner, X, Y } = g;
    const s = rng.pick(SCENES);
    const firm = rng.pick(FIRM);
    const [p, q] = profitPair(rng);
    const Z = (c: Point) => p * c.x + q * c.y;
    const best = Z(corner);
    if (best <= Z(P(X, 0)) || best <= Z(P(0, Y))) return null;
    if (Z(P(corner.y, corner.x)) === best) return null;
    const plan = (c: Point) => `${s.a.charAt(0).toUpperCase()}${s.a.slice(1)}: ${c.x}; ${s.b}: ${c.y}`;
    const onlyA = Z(P(X, 0)) > Z(P(0, Y));
    return textMcq(rng, {
      prompt: rich(`${firm} makes ${s.a} and ${s.b}, with a profit of ${rupees(p)} on each of the ${s.a} and ${rupees(q)} on each of the ${s.b}. The hours each takes and the hours available in a week are in the table. Which weekly plan gives the largest profit?`, [
        table(hoursHead(s), [hoursRow(s.process[0], first), hoursRow(s.process[1], second)]),
      ]),
      conventions: ['All the hours need not be used.', 'Output cannot be negative.', CORNER_RULE],
      hints: [`With x ${s.a} and y ${s.b}, each row gives a ≤ limit.`, 'Find the corners of the region and work out the profit at each.'],
      working: [
        { title: 'Limits', text: `${limitText(first)}, ${limitText(second)}, x ≥ 0, y ≥ 0` },
        { title: 'Corners', text: pointList([P(0, 0), P(X, 0), corner, P(0, Y)]) },
        { title: 'Profit', text: `${rupees(0)}; ${rupees(Z(P(X, 0)))}; ${rupees(best)}; ${rupees(Z(P(0, Y)))}` },
      ],
      explanation: `The profit is largest where both limits are met exactly, at ${pt(corner)}: ${corner.x} of the ${s.a} and ${corner.y} of the ${s.b} earn ${rupees(best)}.`,
      correct: plan(corner),
      errors: [
        err(onlyA ? plan(P(X, 0)) : plan(P(0, Y)), `Made only the ${onlyA ? s.a : s.b}, the better of the two single-product plans.`, `That earns ${rupees(Math.max(Z(P(X, 0)), Z(P(0, Y))))}, less than the mixed plan’s ${rupees(best)}.`, true),
        err(onlyA ? plan(P(0, Y)) : plan(P(X, 0)), `Made only the ${onlyA ? s.b : s.a}.`, `That earns ${rupees(Math.min(Z(P(X, 0)), Z(P(0, Y))))}, less than the mixed plan’s ${rupees(best)}.`),
        err(plan(P(corner.y, corner.x)), 'Wrote the two quantities the wrong way round.', `x = ${corner.x} is the number of ${s.a}.`),
      ],
    });
  }, 300),
  verify(q) {
    const limits = limitsOfTable(q, 2);
    const [p, r] = rupeesIn(q.prompt.text) as [number, number];
    const reach = Math.max(...limits.map((l) => Math.ceil(l.c / Math.min(l.a, l.b))));
    const { at } = latticeBest(limits, p, r, 'max', reach);
    const m = /^\D+: (\d+); \D+: (\d+)$/.exec(answerText(q));
    return at.length === 1 && at[0]?.x === Number(m?.[1]) && at[0]?.y === Number(m?.[2]);
  },
};

// ---------------------------------------------------------------- c7: three limits, the largest profit

export const threeLimitsTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-limits-profit', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = drawPolygon(rng, 2, 9, 30);
    if (g === null) return null;
    const s = rng.pick(SCENES);
    const firm = rng.pick(FIRM);
    const [p, q] = profitPair(rng);
    const Z = (c: Point) => p * c.x + q * c.y;
    const corners = [P(g.X, 0), ...g.inner, P(0, g.Y)];
    const values = corners.map(Z);
    if (!allDifferent(values)) return null;
    const answer = Math.max(...values);
    const at = corners[values.indexOf(answer)] as Point;
    if (at.y === 0 || at.x === 0) return null;
    const lifted = g.lines
      .map((_, i) => cornersOf(g.lines.filter((__, j) => j !== i)).map(Z))
      .map((vs) => Math.max(...vs))
      .filter((v) => Number.isInteger(v) && v > answer);
    if (lifted.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return numericMcq(rng, {
      prompt: rich(`${firm} makes ${s.a} and ${s.b}, with a profit of ${rupees(p)} on each of the ${s.a} and ${rupees(q)} on each of the ${s.b}. Hours are limited as shown. What is the largest weekly profit?`, [
        table(hoursHead(s), g.lines.map((l, i) => hoursRow(s.process[i] as string, l))),
      ]),
      conventions: ['All the hours need not be used.', 'Output cannot be negative.', CORNER_RULE],
      hints: ['Each row gives a ≤ limit. A point must satisfy all three.', 'Corners come from pairs of lines that meet inside every limit.'],
      working: [
        { title: 'Limits', text: g.lines.map(limitText).join(', ') },
        { title: 'Corners', text: pointList([P(0, 0), ...corners]) },
        { title: 'Profit', text: `${rupees(0)}; ${values.map(rupees).join('; ')}` },
      ],
      explanation: `The best corner is ${pt(at)}, where the profit is ${rupees(answer)}.`,
      answer,
      errors: [
        err(lifted[0] as number, 'Left one of the three limits out.', 'A plan must satisfy every limit at once.', true),
        err(sorted.at(-2) as number, 'Stopped at the next best corner.', 'Every corner must be tested.'),
        err(sorted[0] as number, 'Took the smallest of the corner values away from the origin.', 'The question asks for the largest profit.'),
        err(q * at.x + p * at.y, 'Multiplied each count by the other product’s profit.', `Each of the ${s.a} earns ${rupees(p)}.`),
        err(wholeOr(Math.max(...g.lines.flatMap((l) => [(p * l.c) / l.a, (q * l.c) / l.b]))), 'Used the farther point where a line meets an axis.', 'That point breaks another limit, so it is outside the region.'),
      ],
      format: RUPEES,
    });
  }, 400),
  verify(q) {
    const limits = limitsOfTable(q, 3);
    const [p, r] = rupeesIn(q.prompt.text) as [number, number];
    const reach = Math.max(...limits.map((l) => Math.ceil(l.c / Math.min(l.a, l.b))));
    return shows(q, latticeBest(limits, p, r, 'max', reach).best);
  },
};

// ---------------------------------------------------------------- c7: the least cost when limits are requirements

const FEEDS = [
  ['feed P', 'feed Q', 'Protein', 'Fibre'],
  ['mix R', 'mix S', 'Calcium', 'Iron'],
  ['fodder L', 'fodder M', 'Energy', 'Minerals'],
] as const;

export const storyLeastCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('story-least-cost', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const X = rng.int(6, 24);
    const Y = rng.int(6, 24);
    const u = rng.int(1, X - 1);
    const v = rng.int(1, Y - 1);
    if (u === v) return null;
    const near = lineThrough(P(X, 0), P(u, v), 9);
    const steep = lineThrough(P(u, v), P(0, Y), 9);
    if (near === null || steep === null) return null;
    const lines: Limit[] = [{ ...near, op: '≥' }, { ...steep, op: '≥' }];
    const corners = cornersOf(lines);
    if (corners.length !== 3 || !inRegion(lines, P(X, 0)) || !inRegion(lines, P(0, Y)) || !inRegion(lines, P(u, v))) return null;
    const [c1, c2] = [rng.step(10, 60, 5), rng.step(10, 60, 5)];
    const Z = (c: Point) => c1 * c.x + c2 * c.y;
    const values = corners.map(Z);
    if (!allDifferent(values)) return null;
    const answer = Math.min(...values);
    if (answer !== Z(P(u, v))) return null;
    const [one, two, n1, n2] = rng.pick(FEEDS);
    const sorted = [...values].sort((a, b) => a - b);
    const who = person(rng);
    const row = (name: string, l: Limit) => [name, String(l.a), String(l.b), String(l.c)];
    return numericMcq(rng, {
      prompt: rich(`${who} blends ${one}, costing ${rupees(c1)} a kg, with ${two}, costing ${rupees(c2)} a kg. The table shows the units in each kg and the units the day’s mix must hold at least. What is the least cost of the mix?`, [
        table(['Nutrient', `Units per kg of ${one}`, `Units per kg of ${two}`, 'Units needed, at least'], [row(n1, lines[0] as Limit), row(n2, lines[1] as Limit)]),
      ]),
      conventions: ['Quantities cannot be negative.', 'The feasible region here is unbounded, away from the origin. With positive costs the least cost is still found at a corner point.'],
      hints: ['Requirements give ≥ limits.', 'There are three corners: one on each axis, and where the two lines meet.'],
      working: [
        { title: 'Limits', text: lines.map(limitText).join(', ') },
        { title: 'Corners', text: pointList(corners) },
        { title: 'Cost', text: values.map(rupees).join('; ') },
      ],
      explanation: `The least cost among the three corners is ${rupees(answer)}, at ${pt(P(u, v))}.`,
      answer,
      errors: [
        err(sorted.at(-1) as number, 'Picked the largest corner value, as if maximising.', 'A cost is to be made as small as possible.', true),
        err(sorted[1] as number, 'Stopped at a corner on an axis.', 'Using both meets the two requirements more cheaply here.'),
        err(c2 * u + c1 * v, 'Multiplied each quantity by the other feed’s cost.', `Each kg of ${one} costs ${rupees(c1)}.`),
        err(wholeOr(Math.min((c1 * (lines[1] as Limit).c) / (lines[1] as Limit).a, (c2 * (lines[0] as Limit).c) / (lines[0] as Limit).b)), 'Took the nearer axis point, which falls short of a requirement.', 'That point lies on one line but below the other, so it is outside the region.'),
      ],
      format: RUPEES,
    });
  }, 400),
  verify(q) {
    const limits = limitsOfTable(q, 2, '≥');
    const [c1, c2] = rupeesIn(q.prompt.text) as [number, number];
    const reach = Math.max(...limits.map((l) => Math.ceil(l.c / Math.min(l.a, l.b))));
    return shows(q, latticeBest(limits, c1, c2, 'min', reach).best);
  },
};

// ---------------------------------------------------------------- c7: hours together with a rule on the mix

export const planWithRuleTemplate: Template<McqQuestion> = {
  ...mcqMeta('plan-with-rule', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SCENES);
    const firm = rng.pick(FIRM);
    const a = rng.int(1, 6);
    const b = rng.int(1, 6);
    const k = rng.int(2, 4);
    const u = rng.int(2, 10);
    const hours = (a + b * k) * u;
    if (!Number.isInteger(hours / a)) return null;
    const [p, q] = profitPair(rng);
    if (q * a <= p * b) return null; // the second product must earn more per hour, or the rule never bites
    const best = p * u + q * k * u;
    const axis = (p * hours) / a;
    if (best <= axis) return null;
    const free = (q * hours) / b;
    const reversedY = hours / (a * k + b);
    const reversed = Number.isInteger(reversedY) ? p * k * reversedY + q * reversedY : NaN;
    return numericMcq(rng, {
      prompt: rich(`${firm} makes ${s.a} and ${s.b}, with a profit of ${rupees(p)} on each of the ${s.a} and ${rupees(q)} on each of the ${s.b}. Each of the ${s.a} takes ${a} hours and each of the ${s.b} takes ${b} hours, and ${hours} hours are available. The firm’s rule is not more than ${k} of the ${s.b} for each of the ${s.a}. What is the largest profit?`),
      conventions: ['All the hours need not be used.', 'Output cannot be negative.', CORNER_RULE],
      hints: [`With x ${s.a} and y ${s.b}, the rule is y ≤ ${k}x.`, 'The corners are the origin, a point on the x-axis, and where the rule meets the hours limit.'],
      working: [
        { title: 'Limits', text: `${lhs(a, b)} ≤ ${hours}, y ≤ ${k}x, x ≥ 0, y ≥ 0` },
        { title: 'Meeting point', text: `Put y = ${k}x in the hours limit: ${a + b * k}x = ${hours}, so x = ${u}, y = ${k * u}` },
        { title: 'Profit', text: `At (0, 0): ${rupees(0)}; at (${hours / a}, 0): ${rupees(axis)}; at (${u}, ${k * u}): ${rupees(best)}` },
      ],
      explanation: `The rule stops the firm making only ${s.b}, so the best corner is (${u}, ${k * u}), with a profit of ${rupees(best)}.`,
      answer: best,
      errors: [
        err(wholeOr(free), `Ignored the rule and made only ${s.b}.`, `With no ${s.a} made, the rule allows no ${s.b} at all.`, true),
        err(axis, `Made only ${s.a}.`, `That corner earns ${rupees(axis)}, less than the mixed plan.`),
        err(reversed, 'Put the rule’s figure on the wrong letter.', `The rule is y ≤ ${k}x, not x ≤ ${k}y.`),
        err(q * u + p * k * u, 'Multiplied each count by the other product’s profit.', `${u} ${s.a} earn ${rupees(p)} each.`),
        err(wholeOr(axis + free), 'Added the two single-product plans together.', 'The same hours cannot be spent twice.'),
      ],
      format: RUPEES,
    });
  }, 400),
  verify(q) {
    const [p, r] = rupeesIn(q.prompt.text) as [number, number];
    const text = q.prompt.text;
    const m = /takes (\d+) hours and each of the .+ takes (\d+) hours, and (\d+) hours are available.+not more than (\d+) of/.exec(text);
    if (!m) return false;
    const [a, b, c, k] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    const limits: Limit[] = [
      { a, b, c, op: '≤' },
      { a: -k, b: 1, c: 0, op: '≤' },
    ];
    return shows(q, latticeBest(limits, p, r, 'max', Math.ceil(c / Math.min(a, b))).best);
  },
};

