/**
 * Q04 inequalities in two variables: which side of a boundary line holds a limit (c3), and the common
 * region of several limits, its corner points and whether it is bounded (c4). Regions are described
 * in words and lists of points, never by a picture. Each verify reads the limits back from the printed
 * question and tests points, or finds the corners again by trying every pair of lines.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  P,
  cornersOf,
  drawPolygon,
  frac,
  inRegion,
  isStrict,
  isUpper,
  lhs,
  limitText,
  limitsIn,
  lineText,
  opposite,
  plainLimitsIn,
  pointList,
  pointsIn,
  pt,
  samePoints,
  sgn,
  valueAt,
  compare,
  type Limit,
  type Op,
  type Point,
  type Polygon,
} from './Q04.math';
import { FIRST_QUADRANT, answerText, err, mcqMeta, textMcq, withRetries, type McqBody } from './Q04.shared';

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** A two-line region whose lines both meet the axes at whole numbers. */
export function cleanPolygon(rng: Rng): (Polygon & { first: Limit; second: Limit; outerX: number; outerY: number; corner: Point }) | null {
  const g = drawPolygon(rng, 1, 9, 20);
  if (g === null) return null;
  const [first, second] = g.lines as [Limit, Limit];
  const outerY = first.c / first.b;
  const outerX = second.c / second.a;
  if (!Number.isInteger(outerX) || !Number.isInteger(outerY)) return null;
  const corner = g.inner[0] as Point;
  if (corner.x === corner.y) return null;
  return { ...g, first, second, outerX, outerY, corner };
}

// ---------------------------------------------------------------- c3: which point satisfies a limit

export const whichPointTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-point-satisfies', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 7);
    const b = rng.int(1, 7);
    if (a === b) return null;
    const op = rng.pick<Op>(['≤', '<', '≥', '>']);
    const on = P(rng.int(1, 6), rng.int(1, 6));
    const c = a * on.x + b * on.y;
    const limit: Limit = { a, b, c, op };
    const value = (p: Point) => valueAt(limit, p);
    const grid: Point[] = [];
    for (let x = 0; x <= 12; x++) for (let y = 0; y <= 12; y++) grid.push(P(x, y));
    const holds = (p: Point) => compare(value(p), op, c);
    const right = isStrict(op) || rng.bool() ? rng.pick(grid.filter((p) => holds(p) && value(p) !== c)) : on;
    const fails = grid.filter((p) => !holds(p) && value(p) !== c);
    if (fails.length < 4) return null;
    const swapped = fails.filter((p) => holds(P(p.y, p.x)));
    const slip = (p: Point, key?: true) =>
      err(pt(p), 'Read the inequality the wrong way round.', `At ${pt(p)}, ${lhs(a, b)} comes to ${value(p)}, which fails ${op} ${c}.`, key);
    const pool = [
      ...(isStrict(op)
        ? [err(pt(on), 'Counted a point on the boundary line under a strict sign.', `At ${pt(on)} the left side equals ${c}, and ${op} leaves the line out.`, true as const)]
        : swapped.length > 0
          ? [(() => {
              const s = rng.pick(swapped);
              return err(pt(s), 'Put the point’s x value in for y and its y value in for x.', `At x = ${s.x}, y = ${s.y} the left side is ${value(s)}, which fails ${op} ${c}.`, true as const);
            })()]
          : []),
      ...rng.shuffle(fails).slice(0, 5).map((p) => slip(p)),
    ];
    if (!pool.some((e) => e.key === true)) return null;
    return textMcq(rng, {
      prompt: rich(rng.pick([`Which of these points satisfies ${limitText(limit)}?`, `Which of these points lies in the solution space of ${limitText(limit)}?`])),
      conventions: ['A point is written (x, y).'],
      hints: ['Put each point’s x and y into the left side.', `Then test the result against ${op} ${c}.`],
      working: [{ title: 'Test', text: `At ${pt(right)}: ${a} × ${right.x} + ${b} × ${right.y} = ${value(right)}, and ${value(right)} ${op} ${c} holds.` }],
      explanation: `Only ${pt(right)} makes ${limitText(limit)} true: the left side is ${value(right)}.`,
      correct: pt(right),
      errors: pool,
    });
  }, 30),
  verify(q) {
    const limit = limitsIn(q.prompt.text)[0];
    if (limit === undefined || limit.op === '=') return false;
    const op = limit.op;
    const good = q.options.filter((o) => {
      const p = pointsIn(o.text)[0] as Point;
      return compare(valueAt(limit, p), op, limit.c);
    });
    return good.length === 1 && good[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c3: which side of the line

const SIDE = {
  nearWith: 'The boundary line and all points on the side that holds the origin',
  nearWithout: 'All points on the side that holds the origin, leaving the boundary line out',
  farWith: 'The boundary line and all points on the side away from the origin',
  farWithout: 'All points on the side away from the origin, leaving the boundary line out',
};

export const whichSideTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-side-of-line', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const limit: Limit = { a: rng.int(1, 9), b: rng.int(1, 9), c: rng.int(6, 60), op: rng.pick<Op>(['≤', '<', '≥', '>']) };
    const near = isUpper(limit.op);
    const strict = isStrict(limit.op);
    const correct = near ? (strict ? SIDE.nearWithout : SIDE.nearWith) : strict ? SIDE.farWithout : SIDE.farWith;
    const sameSideOther = near ? (strict ? SIDE.nearWith : SIDE.nearWithout) : strict ? SIDE.farWith : SIDE.farWithout;
    const otherSide = near ? (strict ? SIDE.farWithout : SIDE.farWith) : strict ? SIDE.nearWithout : SIDE.nearWith;
    const otherBoth = near ? (strict ? SIDE.farWith : SIDE.farWithout) : strict ? SIDE.nearWith : SIDE.nearWithout;
    return textMcq(rng, {
      prompt: rich(`Which set of points is the solution space of ${limitText(limit)}?`),
      conventions: ['The origin is the point (0, 0).'],
      hints: ['Test the origin: put x = 0 and y = 0 into the inequality.', `${isStrict(limit.op) ? 'A strict sign leaves the line out.' : 'The sign with “or equal to” keeps the line in.'}`],
      working: [
        { title: 'Test the origin', text: `0 ${limit.op} ${limit.c} is ${near ? 'true' : 'false'}, so the solution space is on the side ${near ? 'that holds' : 'away from'} the origin.` },
        { title: 'The line', text: strict ? `The sign ${limit.op} is strict, so the line is left out.` : `The sign ${limit.op} includes equality, so the line is kept in.` },
      ],
      explanation: `The line ${lineText(limit)} splits the plane in two. The origin test picks the side, and the sign decides whether the line itself belongs.`,
      correct,
      errors: [
        err(sameSideOther, 'Got the side right but mistook the treatment of the boundary line.', strict ? 'A strict sign leaves the line out.' : 'A sign with “or equal to” keeps the line in.', true),
        err(otherSide, 'Took the wrong side of the line.', `Putting in (0, 0) gives 0 ${limit.op} ${limit.c}, which is ${near ? 'true' : 'false'}.`),
        err(otherBoth, 'Took the wrong side and mistook the boundary line as well.', 'Test the origin for the side, then read the sign for the line.'),
      ],
    });
  }),
  verify(q) {
    const limit = limitsIn(q.prompt.text)[0];
    if (limit === undefined || limit.op === '=') return false;
    const text = answerText(q);
    const near = text.includes('holds the origin');
    const lineIn = !text.includes('leaving');
    return near === compare(0, limit.op, limit.c) && lineIn === compare(limit.c, limit.op, limit.c);
  },
};

// ---------------------------------------------------------------- c3: where the boundary line meets the axes

export const axisPointsTemplate: Template<McqQuestion> = {
  ...mcqMeta('boundary-axis-points', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const X = rng.int(2, 15);
    const Y = rng.int(2, 15);
    if (X === Y) return null;
    const g = gcd(X, Y);
    const a = Y / g;
    const b = X / g;
    const c = (X * Y) / g;
    const op = rng.pick<Op>(['≤', '<', '≥', '>']);
    const show = (p: number, q: number) => `(${p}, 0) and (0, ${q})`;
    return textMcq(rng, {
      prompt: rich(`To graph ${limitText({ a, b, c, op })}, its boundary line is drawn first. At which two points does that line meet the axes?`),
      conventions: ['The first point is on the x-axis and the second on the y-axis.'],
      hints: ['On the x-axis y = 0; on the y-axis x = 0.', `The boundary line is ${lineText({ a, b, c })}.`],
      working: [
        { title: 'x-axis', text: `y = 0: ${a === 1 ? '' : a}x = ${c}, so x = ${X}` },
        { title: 'y-axis', text: `x = 0: ${b === 1 ? '' : b}y = ${c}, so y = ${Y}` },
      ],
      explanation: `Replacing the inequality sign by = gives the boundary line. Its two axis points, (${X}, 0) and (0, ${Y}), are enough to draw it.`,
      correct: show(X, Y),
      errors: [
        err(show(Y, X), 'Divided by the wrong coefficient for each axis.', `On the x-axis y is 0, so divide ${c} by the coefficient of x, ${a}.`, true),
        err(show(a, b), 'Read the coefficients as the axis points.', `The axis points come from dividing ${c} by the coefficients.`),
        err(show(c, c), 'Took the right-hand figure as both axis points.', `The figure ${c} must be divided by each coefficient.`),
        err(`(${frac(a, c)}, 0) and (0, ${frac(b, c)})`, 'Divided each coefficient by the right-hand figure.', `The division goes the other way: ${c} ÷ ${a} and ${c} ÷ ${b}.`),
      ].filter((e) => e.value !== show(X, Y)),
    });
  }),
  verify(q) {
    const l = limitsIn(q.prompt.text)[0];
    const [p, r] = pointsIn(answerText(q));
    if (l === undefined || p === undefined || r === undefined) return false;
    return p.y === 0 && r.x === 0 && valueAt(l, p) === l.c && valueAt(l, r) === l.c;
  },
};

// ---------------------------------------------------------------- c4: a line together with an inequality

export const lineWithInequalityTemplate: Template<McqQuestion> = {
  ...mcqMeta('line-with-inequality', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const X = rng.step(4, 24, 2);
    const Y = rng.step(4, 24, 2);
    if (X === Y) return null;
    const g = gcd(X, Y);
    const line = { a: Y / g, b: X / g, c: (X * Y) / g };
    const u = rng.int(1, X - 1);
    const v = (line.c - line.a * u) / line.b;
    if (!Number.isInteger(v) || v <= 0 || u === v) return null;
    const op = rng.pick<Op>(['≤', '≥']);
    const d = u - v;
    const seg = (p: Point, r: Point) => `The part of the line from ${pt(p)} to ${pt(r)}`;
    const nearY = op === '≤';
    const correct = nearY ? seg(P(0, Y), P(u, v)) : seg(P(u, v), P(X, 0));
    const wrongPart = nearY ? seg(P(u, v), P(X, 0)) : seg(P(0, Y), P(u, v));
    const test = nearY ? P(0, Y) : P(X, 0);
    return textMcq(rng, {
      prompt: rich(`x and y must satisfy both ${lineText(line)} and x − y ${op} ${sgn(d)}. What is the solution set?`),
      conventions: [FIRST_QUADRANT],
      hints: ['An equation keeps you on its line, so the answer is a piece of that line.', `Find where ${lineText(line)} meets x − y = ${sgn(d)}, then test an end of the line.`],
      working: [
        { title: 'Ends of the line', text: `With x, y ≥ 0 the line runs from (0, ${Y}) to (${X}, 0).` },
        { title: 'Crossing', text: `${lineText(line)} and x − y = ${sgn(d)} meet at (${u}, ${v}).` },
        { title: 'Test an end', text: `At ${pt(test)}: x − y = ${sgn(test.x - test.y)}, and ${sgn(test.x - test.y)} ${op} ${sgn(d)} holds.` },
      ],
      explanation: `The solution set stays on the line and takes only the piece that also satisfies x − y ${op} ${sgn(d)}: from ${pt(test)} to the crossing (${u}, ${v}).`,
      correct,
      errors: [
        err(wrongPart, 'Took the piece of the line on the wrong side of the crossing.', `At ${pt(test)} the inequality holds, so the piece running to that end is the one wanted.`, true),
        err(`The single point (${u}, ${v})`, 'Treated the inequality as a second equation.', 'Only the equation pins you to a line; the inequality allows a whole stretch of it.'),
        err(`The whole of the line from (0, ${Y}) to (${X}, 0)`, 'Ignored the inequality.', 'Part of the line fails the inequality.'),
      ],
    });
  }),
  verify(q) {
    const [line, limit] = limitsIn(q.prompt.text);
    if (line === undefined || limit === undefined || limit.op === '=') return false;
    const op = limit.op;
    const ends = pointsIn(answerText(q));
    if (ends.length !== 2) return false;
    const [p, r] = ends as [Point, Point];
    const X = line.c / line.a;
    const Y = line.c / line.b;
    // Walk the line in small steps and compare membership with the offered piece.
    for (let i = 0; i <= 2000; i++) {
      const x = (X * i) / 2000;
      const y = Y - (Y * i) / 2000;
      const holds = compare(valueAt(limit, P(x, y)), op, limit.c);
      const inPiece = x >= Math.min(p.x, r.x) - 1e-9 && x <= Math.max(p.x, r.x) + 1e-9;
      if (holds !== inPiece) return false;
    }
    return true;
  },
};

// ---------------------------------------------------------------- c4: the system that gives a described region

export const systemForRegionTemplate: Template<McqQuestion> = {
  ...mcqMeta('system-for-region', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second } = g;
    const pair = (p: Op, s: Op) => `${limitText({ ...first, op: p })} and ${limitText({ ...second, op: s })}`;
    const [p, s] = rng.pick<[Op, Op]>([['≤', '≤'], ['≥', '≥'], ['≤', '≥'], ['≥', '≤']]);
    const limits: Limit[] = [{ ...first, op: p }, { ...second, op: s }];
    const corners = cornersOf(limits);
    const open = p === '≥' && s === '≥';
    return textMcq(rng, {
      prompt: rich(
        `A region in the first quadrant has sides on the lines ${lineText(first)} and ${lineText(second)}. Its corner points are ${pointList(corners)}${open ? ', and it runs on without end away from the origin' : ''}. Which pair of inequalities gives this region?`,
      ),
      conventions: [FIRST_QUADRANT],
      hints: ['Pick any point of the region, away from the lines: the average of the corner points will do.', 'That point must satisfy both inequalities.'],
      working: [
        { title: 'First line', text: `The region lies on the ${p === '≤' ? 'origin' : 'far'} side of ${lineText(first)}, so the sign is ${p}.` },
        { title: 'Second line', text: `The region lies on the ${s === '≤' ? 'origin' : 'far'} side of ${lineText(second)}, so the sign is ${s}.` },
      ],
      explanation: `Testing the corner points against each line fixes the two signs: ${pair(p, s)}.`,
      correct: pair(p, s),
      errors: [
        err(pair(opposite(p), s), 'Took the wrong side of the first line.', `Every corner point must satisfy ${limitText({ ...first, op: p })}.`, true),
        err(pair(p, opposite(s)), 'Took the wrong side of the second line.', `Every corner point must satisfy ${limitText({ ...second, op: s })}.`),
        err(pair(opposite(p), opposite(s)), 'Took the wrong side of both lines.', 'Test a point of the region against each line in turn.'),
      ],
    });
  }, 300),
  verify(q) {
    const shown = pointsIn(q.prompt.text);
    const matches = q.options.filter((o) => samePoints(cornersOf(plainLimitsIn(o.text)), shown));
    return matches.length === 1 && matches[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c4: the corner where two lines meet

export const cornerWhereLinesMeetTemplate: Template<McqQuestion> = {
  ...mcqMeta('corner-where-lines-meet', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second, corner, X, Y } = g;
    return textMcq(rng, {
      prompt: rich(`A corner point of a feasible region is where the lines ${lineText(first)} and ${lineText(second)} meet. Which point is it?`),
      conventions: ['A point is written (x, y).'],
      hints: ['Solve the two equations together.', 'Multiply one equation so that a variable has the same coefficient in both, then subtract.'],
      working: [
        { title: 'Solve together', text: `The two equations give x = ${corner.x} and y = ${corner.y}.` },
        { title: 'Check', text: `${first.a} × ${corner.x} + ${first.b} × ${corner.y} = ${first.c}; ${second.a} × ${corner.x} + ${second.b} × ${corner.y} = ${second.c}` },
      ],
      explanation: `The corner must lie on both lines, so it is the solution of both equations: ${pt(corner)}.`,
      correct: pt(corner),
      errors: [
        err(pt(P(corner.y, corner.x)), 'Wrote the two values the wrong way round.', 'The first number of a point is x.', true),
        err(pt(P(X, 0)), 'Took where the first line meets the x-axis.', `That point is on ${lineText(first)} but not on ${lineText(second)}.`),
        err(pt(P(0, Y)), 'Took where the second line meets the y-axis.', `That point is on ${lineText(second)} but not on ${lineText(first)}.`),
      ],
    });
  }, 300),
  verify(q) {
    const [first, second] = limitsIn(q.prompt.text);
    const p = pointsIn(answerText(q))[0];
    if (first === undefined || second === undefined || p === undefined) return false;
    return valueAt(first, p) === first.c && valueAt(second, p) === second.c;
  },
};

// ---------------------------------------------------------------- c4: list the corner points

export const listCornersTemplate: Template<McqQuestion> = {
  ...mcqMeta('list-corner-points', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second, corner, X, Y, outerX, outerY } = g;
    if (X === Y) return null;
    const [l1, l2] = rng.bool() ? [first, second] : [second, first];
    if (rng.bool(0.4)) {
      // Requirements: every limit is ≥, the region runs on, and the farther axis points are the corners.
      const up = (l: Limit): Limit => ({ ...l, op: '≥' });
      const list = (a: number, m: Point, b: number) => pointList([P(a, 0), m, P(0, b)]);
      return textMcq(rng, {
        prompt: rich(`What are the corner points of the region given by ${limitText(up(l1))} and ${limitText(up(l2))}?`),
        conventions: [FIRST_QUADRANT, 'Corner points are listed from the x-axis round to the y-axis.'],
        hints: ['With ≥ limits, the line met last from the origin is the one that limits the region on each axis.', 'The third corner is where the two lines meet.'],
        working: [
          { title: 'x-axis', text: `The lines meet it at x = ${X} and x = ${outerX}; both limits must hold, so the larger, ${outerX}, is the corner.` },
          { title: 'y-axis', text: `The lines meet it at y = ${Y} and y = ${outerY}; the larger, ${outerY}, is the corner.` },
          { title: 'Lines meet', text: `The two lines meet at ${pt(corner)}.` },
        ],
        explanation: `The region has three corners: (${outerX}, 0), the meeting point ${pt(corner)} and (0, ${outerY}). The origin fails both limits.`,
        correct: list(outerX, corner, outerY),
        errors: [
          err(list(X, corner, Y), 'Took the nearer axis point of each line.', `(${X}, 0) breaks ${limitText(up(second))}, and (0, ${Y}) breaks ${limitText(up(first))}.`, true),
          err(pointList([P(0, 0), P(outerX, 0), corner, P(0, outerY)]), 'Counted the origin as a corner.', 'The origin fails both ≥ limits, so it is not in the region.'),
          err(list(outerX, P(corner.y, corner.x), outerY), 'Wrote the meeting point the wrong way round.', `The lines meet at x = ${corner.x}, y = ${corner.y}.`),
        ],
      });
    }
    const list = (a: number, m: Point, b: number) => pointList([P(0, 0), P(a, 0), m, P(0, b)]);
    return textMcq(rng, {
      prompt: rich(`What are the corner points of the region given by ${limitText(l1)} and ${limitText(l2)}?`),
      conventions: [FIRST_QUADRANT, 'Corner points are listed going round the region from the origin.'],
      hints: ['On each axis, the line met first from the origin is the one that limits the region.', 'The fourth corner is where the two lines meet.'],
      working: [
        { title: 'x-axis', text: `The lines meet it at x = ${X} and x = ${outerX}; both limits must hold, so the smaller, ${X}, is the corner.` },
        { title: 'y-axis', text: `The lines meet it at y = ${Y} and y = ${outerY}; the smaller, ${Y}, is the corner.` },
        { title: 'Lines meet', text: `The two lines meet at ${pt(corner)}.` },
      ],
      explanation: `The region has four corners: the origin, (${X}, 0), the meeting point ${pt(corner)} and (0, ${Y}).`,
      correct: list(X, corner, Y),
      errors: [
        err(list(outerX, corner, outerY), 'Took the farther axis point of each line.', `(${outerX}, 0) breaks ${limitText(first)}, and (0, ${outerY}) breaks ${limitText(second)}.`, true),
        err(list(X, P(corner.y, corner.x), Y), 'Wrote the meeting point the wrong way round.', `The lines meet at x = ${corner.x}, y = ${corner.y}.`),
        err(list(Y, corner, X), 'Divided by the wrong coefficient on each axis.', `On the x-axis the corner is (${X}, 0).`),
      ],
    });
  }, 300),
  verify(q) {
    return samePoints(cornersOf(plainLimitsIn(q.prompt.text)), pointsIn(answerText(q)));
  },
};

// ---------------------------------------------------------------- c4: bounded or unbounded, and how many corners

export const boundedAndCornersTemplate: Template<McqQuestion> = {
  ...mcqMeta('bounded-and-corners', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second } = g;
    const [p, s] = rng.pick<[Op, Op]>([['≤', '≤'], ['≥', '≥'], ['≤', '≥'], ['≥', '≤']]);
    const limits: Limit[] = [{ ...first, op: p }, { ...second, op: s }];
    const n = cornersOf(limits).length;
    const bounded = p === '≤' || s === '≤';
    const says = (b: boolean, k: number) => `${b ? 'Bounded' : 'Unbounded'}, with ${k} corner points`;
    const everyCrossing = 'Counted every place where the lines meet the axes or each other.';
    const pool = bounded
      ? [
          err(says(false, n), p === '≤' && s === '≤' ? 'Saw that the two lines run on and took the region to run on too.' : 'Saw a ≥ sign and took the region to run on without end.', 'The ≤ limit together with x ≥ 0 and y ≥ 0 closes the region in.', true),
          err(says(true, n === 4 ? 3 : 4), n === 4 ? 'Left the origin out of the corner points.' : 'Counted the origin as a corner.', n === 4 ? 'The origin satisfies both limits and two axes meet there, so it is a corner.' : 'The origin fails the ≥ limit, so it is not in the region.'),
          err(says(true, 5), everyCrossing, 'Only points that satisfy every limit are corners of the region.'),
        ]
      : [
          err(says(true, n), 'Took the corner points as closing the region in.', 'With only ≥ limits, the region runs on away from the origin.', true),
          err(says(false, 4), 'Counted the origin as a corner.', 'The origin fails both ≥ limits, so it is not in the region.'),
          err(says(false, 5), everyCrossing, 'Only points that satisfy every limit are corners of the region.'),
        ];
    return textMcq(rng, {
      prompt: rich(`Consider the region given by ${limits.map(limitText).join(' and ')}. Is it bounded, and how many corner points does it have?`),
      conventions: [FIRST_QUADRANT, 'A region is bounded if a large enough circle can enclose all of it.'],
      hints: ['Ask whether x and y can both grow without end and still satisfy every limit.', 'A corner must satisfy every limit.'],
      working: [
        { title: 'Bounded?', text: bounded ? 'A ≤ limit with positive coefficients stops x and y growing without end.' : 'Both limits are ≥, so x and y can grow without end.' },
        { title: 'Corners', text: `The points that satisfy every limit are ${pointList(cornersOf(limits))}.` },
      ],
      explanation: `The region is ${bounded ? 'bounded' : 'unbounded'} and has ${n} corner points: ${pointList(cornersOf(limits))}.`,
      correct: says(bounded, n),
      errors: pool,
    });
  }, 300),
  verify(q) {
    const limits = plainLimitsIn(q.prompt.text);
    const n = cornersOf(limits).length;
    const bounded = !inRegion(limits, P(100000, 100000));
    return answerText(q) === `${bounded ? 'Bounded' : 'Unbounded'}, with ${n} corner points`;
  },
};

// ---------------------------------------------------------------- c4: corners when x and y have their own limits

export const cornersWithCapsTemplate: Template<McqQuestion> = {
  ...mcqMeta('corners-with-caps', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const A = rng.int(3, 15);
    const B = rng.int(3, 15);
    const S = rng.int(Math.max(A, B) + 1, A + B - 1);
    if (A === B || (Math.min(A, B) === 6 && Math.max(A, B) === 7 && S === 12)) return null;
    const limits: Limit[] = [
      { a: 1, b: 0, c: A, op: '≤' },
      { a: 0, b: 1, c: B, op: '≤' },
      { a: 1, b: 1, c: S, op: '≤' },
    ];
    const lower = P(A, S - A);
    const upper = P(S - B, B);
    if (lower.x === upper.x) return null;
    const list = (ps: Point[]) => pointList(ps);
    return textMcq(rng, {
      prompt: rich(`What are the corner points of the region given by x ≤ ${A}, y ≤ ${B} and x + y ≤ ${S}?`),
      conventions: [FIRST_QUADRANT, 'Corner points are listed going round the region from the origin.'],
      hints: ['x ≤ a gives a line parallel to the y-axis, and y ≤ b a line parallel to the x-axis.', `Is (${A}, ${B}) in the region? Test it against x + y ≤ ${S}.`],
      working: [
        { title: 'Axis corners', text: `(${A}, 0) and (0, ${B})` },
        { title: 'x = ' + A + ' meets x + y = ' + S, text: pt(lower) },
        { title: 'y = ' + B + ' meets x + y = ' + S, text: pt(upper) },
        { title: 'Test', text: `(${A}, ${B}) gives ${A + B}, more than ${S}, so it is outside.` },
      ],
      explanation: `The line x + y = ${S} cuts off the corner (${A}, ${B}) and leaves two corners in its place, so the region has five corners.`,
      correct: list([P(0, 0), P(A, 0), lower, upper, P(0, B)]),
      errors: [
        err(list([P(0, 0), P(A, 0), P(A, B), P(0, B)]), 'Kept the point where x and y reach their limits together.', `(${A}, ${B}) gives x + y = ${A + B}, which breaks x + y ≤ ${S}.`, true),
        err(list([P(0, 0), P(S, 0), P(0, S)]), 'Used only the limit on x + y.', `(${S}, 0) breaks x ≤ ${A}.`),
        err(list([P(0, 0), P(A, 0), P(S - A, A), P(B, S - B), P(0, B)]), 'Wrote the two meeting points the wrong way round.', `x = ${A} on the first one, so the point is ${pt(lower)}.`),
      ],
    });
  }, 40),
  verify(q) {
    const m = /x ≤ (\d+), y ≤ (\d+) and x \+ y ≤ (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const limits: Limit[] = [
      { a: 1, b: 0, c: Number(m[1]), op: '≤' },
      { a: 0, b: 1, c: Number(m[2]), op: '≤' },
      { a: 1, b: 1, c: Number(m[3]), op: '≤' },
    ];
    return samePoints(cornersOf(limits), pointsIn(answerText(q)));
  },
};

// ---------------------------------------------------------------- c4: the limit that does not shape the region

const NONE = 'None of them: all three shape the region';

export const redundantLimitTemplate: Template<McqQuestion> = {
  ...mcqMeta('redundant-limit', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = cleanPolygon(rng);
    if (g === null) return null;
    const { first, second } = g;
    const a = rng.int(1, 4);
    const b = rng.int(1, 4);
    const reach = Math.max(...cornersOf([first, second]).map((p) => a * p.x + b * p.y));
    const third: Limit = { a, b, c: reach + rng.int(1, 4), op: '≤' };
    if (third.c >= Math.max(first.c, second.c)) return null;
    if ((a === first.a && b === first.b) || (a === second.a && b === second.b)) return null;
    const biggest = first.c > second.c ? first : second;
    const other = biggest === first ? second : first;
    const order = rng.shuffle([first, second, third]);
    const label = (l: Limit) => `Limit ${order.indexOf(l) + 1}: ${limitText(l)}`;
    const reachPoint = cornersOf([first, second]).find((p) => a * p.x + b * p.y === reach) as Point;
    return textMcq(rng, {
      prompt: rich(`A feasible region is given by the three limits below, with x ≥ 0 and y ≥ 0. Which limit can be removed without changing the region?`, [
        table(['Limit', 'Inequality'], order.map((l, i) => [String(i + 1), limitText(l)])),
      ]),
      conventions: [FIRST_QUADRANT],
      hints: ['Find the corner points given by two limits, then test them against the third.', 'A limit that every corner satisfies with room to spare never touches the region.'],
      working: [
        { title: 'Corners of the other two', text: pointList(cornersOf([first, second])) },
        { title: 'Test', text: `The largest value of ${lhs(a, b)} at these corners is ${reach}, at ${pt(reachPoint)}; that is below ${third.c}.` },
      ],
      explanation: `Every corner made by the other two limits already satisfies ${limitText(third)}, so that line never touches the region.`,
      correct: label(third),
      errors: [
        err(label(biggest), 'Took the limit with the largest right-hand figure as the loosest one.', 'Limits cannot be compared by the figure alone, as their coefficients differ too.', true),
        err(label(other), 'Removed a limit that forms a side of the region.', `Without it, points that break ${limitText(other)} would enter the region.`),
        err(NONE, 'Assumed that every limit must matter.', `No corner of the region lies on ${limitText(third).replace('≤', '=')}.`),
      ],
    });
  }, 300),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const limits = rows.flatMap((r) => plainLimitsIn(r[1] ?? ''));
    if (limits.length !== 3) return false;
    const all = cornersOf(limits);
    const removable = limits.filter((_, i) => samePoints(cornersOf(limits.filter((__, j) => j !== i)), all));
    if (removable.length !== 1) return false;
    return answerText(q).endsWith(limitText(removable[0] as Limit));
  },
};

