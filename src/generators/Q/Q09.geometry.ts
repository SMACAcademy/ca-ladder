/**
 * Q09 counts on points and figures (c8): lines, chords, triangles, diagonals and handshakes, with
 * and without collinear points. Verify counts point pairs and triples one by one.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { countSelections, ncr, npr, pascal, taken, whole } from './Q09.math';
import {
  c,
  cWork,
  count,
  err,
  mcqMeta,
  countMcq,
  shows,
  wholeNumbers,
  withRetries,
  type McqBody,
} from './Q09.shared';

const NONE_COLLINEAR = 'No three of the points lie on one straight line.';

// ---------------------------------------------------------------- c8: lines, chords and triangles from points

export const pointsTemplate: Template<McqQuestion> = {
  ...mcqMeta('lines-chords-triangles', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 14);
    const form = rng.pick(['lines', 'chords', 'triangles'] as const);
    if (n === 8 && form !== 'lines') return null;
    const take = form === 'triangles' ? 3 : 2;
    const answer = ncr(n, take);
    const where = form === 'chords' ? `${n} points are marked on a circle.` : `${n} points are marked on a plane.`;
    const ask = form === 'lines' ? 'How many different straight lines can be drawn through pairs of them?' : form === 'chords' ? 'How many chords can be drawn by joining them in pairs?' : 'How many triangles can be formed with these points as corners?';
    const thing = form === 'lines' ? 'line' : form === 'chords' ? 'chord' : 'triangle';
    return countMcq(rng, {
      prompt: rich(`${where} ${ask}`),
      conventions: form === 'chords' ? ['The points are all different.'] : [NONE_COLLINEAR],
      hints: [`A ${thing} is fixed by ${take} points, and their order does not matter.`],
      working: [{ title: `${take === 2 ? 'Pairs' : 'Triples'} of points`, text: cWork(n, take) }],
      explanation: `Every ${take === 2 ? 'pair' : 'set of three'} of points gives exactly one ${thing}: ${count(answer)}.`,
      answer,
      errors: [
        err(npr(n, take), 'Counted each set of points in every order.', `AB and BA are the same ${thing}, so nPr counts it too many times.`, true),
        err(ncr(n, take === 2 ? 3 : 2), take === 2 ? 'Took three points for each one.' : 'Took two points for each one.', `A ${thing} takes ${take} points.`),
        ...(take === 2 ? [err(whole((n * (n - 3)) / 2), 'Used the rule for diagonals.', 'Nothing is taken off here: there are no sides to leave out.')] : []),
        err(ncr(n - 1, take), 'Left one point out of the count.', `All ${n} points can be used.`),
      ],
    });
  }),
  verify(q) {
    const n = wholeNumbers(q.prompt.text)[0] as number;
    return shows(q, countSelections(n, /triangles/.test(q.prompt.text) ? 3 : 2));
  },
};

// ---------------------------------------------------------------- c8: diagonals

const SHAPE: Record<number, string> = { 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon' };

export const diagonalsTemplate: Template<McqQuestion> = {
  ...mcqMeta('polygon-diagonals', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 20);
    if (n === 10) return null;
    const name = SHAPE[n];
    const shape = name !== undefined ? `${n === 8 ? 'an' : 'a'} ${name} (${n} sides)` : `a polygon with ${n} sides`;
    const pairs = ncr(n, 2);
    const answer = pairs - n;
    return countMcq(rng, {
      prompt: rich(`How many diagonals does ${shape} have?`),
      conventions: ['A diagonal joins two corners that are not next to each other.', 'The polygon is convex, with all its corners different.'],
      hints: ['Any two corners give one line.', 'Take off the n sides.'],
      working: [
        { title: 'Pairs of corners', text: cWork(n, 2) },
        { title: 'Take off the sides', text: `${count(pairs)} − ${n} = ${count(answer)}` },
      ],
      explanation: `Of the ${count(pairs)} lines joining corners, ${n} are sides, so ${count(answer)} are diagonals.`,
      answer,
      errors: [
        err(pairs, 'Did not take off the sides.', 'Lines between neighbouring corners are sides, not diagonals.', true),
        err(n * (n - 3), 'Did not halve.', 'Counting from each corner meets every diagonal twice.'),
        err(pairs + n, 'Added the sides.', 'The sides are taken off.'),
        err(n - 3, 'Counted the diagonals from one corner only.', `Each of the ${n} corners has ${n - 3} diagonals.`),
        err(n * (n - 1), 'Counted ordered pairs of corners.', 'AB and BA are the same line.'),
      ],
    });
  }),
  verify(q) {
    const n = wholeNumbers(q.prompt.text)[0] as number;
    // Corner i joins every corner except itself and its two neighbours; each diagonal is met twice.
    let ends = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i && (j - i + n) % n !== 1 && (i - j + n) % n !== 1) ends += 1;
    return shows(q, ends / 2);
  },
};

// ---------------------------------------------------------------- c8: handshakes, working back to n

export const handshakesTemplate: Template<McqQuestion> = {
  ...mcqMeta('pairs-find-how-many', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20]);
    const h = ncr(n, 2);
    const scene = rng.pick([
      `At a business meet everyone shook hands once with everyone else, and ${count(h)} handshakes were counted.`,
      `In a chess league every player met every other player once, and ${count(h)} games were played.`,
      `In a carrom tournament each player played every other player once, and ${count(h)} boards were played.`,
    ]);
    const ask = /player/.test(scene) ? 'How many players were there?' : 'How many people were there?';
    return countMcq(rng, {
      prompt: rich(`${scene} ${ask}`),
      conventions: ['Each pair is counted once.'],
      hints: ['Each pair counts once, so nC2 is the total.', `n(n − 1) = 2 × ${count(h)}, a product of two numbers that differ by 1.`],
      working: [
        { title: 'Equation', text: `n(n − 1) ÷ 2 = ${count(h)}, so n(n − 1) = ${count(2 * h)}` },
        { title: 'Factors', text: `${count(2 * h)} = ${n} × ${n - 1}, so n = ${n}` },
      ],
      explanation: `${n}C2 = ${count(h)}, so there were ${n}.`,
      answer: n,
      errors: [
        err(n - 1, 'Took the smaller factor as n.', `n(n − 1) has n as its larger factor, here ${n}.`, true),
        err(n + 1, 'Took the larger factor as n − 1.', `n − 1 is the smaller factor, here ${n - 1}.`),
        err(whole(h / (n - 1)), 'Divided the total by the smaller factor, forgetting the 2.', 'The total is n(n − 1) ÷ 2, so first double it.'),
        err(whole(h / n), 'Divided the total by the larger factor, forgetting the 2.', 'The total is n(n − 1) ÷ 2, so first double it.'),
        err(2 * n, 'Doubled the answer as well as the total.', 'Doubling belongs to the total only.'),
      ],
    });
  }),
  verify(q) {
    const h = wholeNumbers(q.prompt.text)[0] as number;
    return shows(q, Array.from({ length: 40 }, (_, n) => n).find((n) => pascal(n, 2) === h) ?? NaN);
  },
};

// ---------------------------------------------------------------- c8: triangles with some points in a line

export const trianglesCollinearTemplate: Template<McqQuestion> = {
  ...mcqMeta('triangles-with-collinear-points', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(9, 14);
    const k = rng.int(4, 7);
    if (n - k < 3 || (n === 12 && (k === 5 || k === 6))) return null;
    const all = ncr(n, 3);
    const line = ncr(k, 3);
    const answer = all - line;
    return countMcq(rng, {
      prompt: rich(`Of ${n} points on a plane, ${k} lie on one straight line and no other three are in a line. How many triangles can be formed with these points as corners?`),
      conventions: ['Three points in a line do not form a triangle.'],
      hints: ['Count every set of three points.', `Take off the sets that lie on the line.`],
      working: [
        { title: 'Every set of three', text: cWork(n, 3) },
        { title: 'Sets on the line', text: cWork(k, 3) },
        { title: 'Triangles', text: `${count(all)} − ${count(line)} = ${count(answer)}` },
      ],
      explanation: `${count(line)} of the ${count(all)} sets of three lie on the line and form no triangle, which leaves ${count(answer)}.`,
      answer,
      errors: [
        err(all, 'Did not take off the sets on the line.', 'Three points on one line form no triangle.', true),
        err(ncr(n - k, 3), 'Left out the points on the line altogether.', 'One or two points of the line can still be corners.'),
        err(all - 1, 'Took off only 1 for the line.', `Every one of the ${count(line)} sets on the line fails, not just one.`),
        err(all - k, 'Took off the number of points on the line.', `The sets to take off number ${c(k, 3)}.`),
        err(all - ncr(k, 2), 'Took off pairs on the line.', 'A triangle needs three points, so sets of three are taken off.'),
      ],
    });
  }),
  verify(q) {
    const [n, k] = wholeNumbers(q.prompt.text);
    if (n === undefined || k === undefined) return false;
    return shows(q, countSelections(n, 3, (has) => taken(has, 0, k) < 3));
  },
};

// ---------------------------------------------------------------- c8: lines with some points in a line

export const linesCollinearTemplate: Template<McqQuestion> = {
  ...mcqMeta('lines-with-collinear-points', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(9, 15);
    const k = rng.int(4, 7);
    if (n - k < 3 || (n === 12 && k === 6)) return null;
    const all = ncr(n, 2);
    const line = ncr(k, 2);
    const answer = all - line + 1;
    return countMcq(rng, {
      prompt: rich(`Of ${n} points on a plane, ${k} lie on one straight line and no other three are in a line. How many different straight lines can be drawn through pairs of these points?`),
      conventions: ['Lines that coincide are counted once.'],
      hints: ['Count every pair.', `The ${c(k, 2)} pairs on the line all give one and the same line.`],
      working: [
        { title: 'Every pair', text: cWork(n, 2) },
        { title: 'Pairs on the line', text: cWork(k, 2) },
        { title: 'Lines', text: `${count(all)} − ${count(line)} + 1 = ${count(answer)}` },
      ],
      explanation: `The ${count(line)} pairs on the line are replaced by the single line through them, giving ${count(answer)}.`,
      answer,
      errors: [
        err(all - line, 'Took off the pairs on the line and did not add back the line itself.', 'Those pairs all give one line, and that line still counts.', true),
        err(all, 'Counted every pair as its own line.', 'Pairs on the one line all give the same line.'),
        err(ncr(n - k, 2), 'Left out the points on the line altogether.', 'Lines through a point on the line and a point off it count too.'),
        err(all - k, 'Took off the number of points on the line.', `The pairs to replace number ${c(k, 2)}.`),
      ],
    });
  }),
  verify(q) {
    const [n, k] = wholeNumbers(q.prompt.text);
    if (n === undefined || k === undefined) return false;
    return shows(q, countSelections(n, 2, (has) => taken(has, 0, k) < 2) + 1);
  },
};
