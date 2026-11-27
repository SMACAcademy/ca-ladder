/**
 * E11 game theory basics (c9): payoff tables of two rival firms. Every option is one of the four
 * outcomes, and the slips are the outcomes a learner reaches by a named wrong step. Payoffs are drawn
 * so that no firm is ever indifferent between its two choices, and verify works out the equilibrium
 * again from the printed table by testing all four cells.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { dominantA, dominantB, jointAt, nashCells, type Game } from './E11.math';
import { NO_AGREEMENT, RIVALS, answerText, err, mcqMeta, rowNumbers, textMcq, withRetries, type McqBody } from './E11.shared';

const PAYOFF_UNIT = 'Profits are in ₹ lakh for the same period.';

const MOVES: [string, string][] = [
  ['Keep price', 'Cut price'],
  ['Advertise', 'Do not advertise'],
  ['Launch new model', 'Stay with old model'],
];

/** The four outcomes as a table: one row per cell, so a phone need not fit a grid. */
function payoffTable(g: Game, a: string, b: string, moves: [string, string]) {
  const cell = (i: number, j: number) => [moves[i] as string, moves[j] as string, String((g.a[i] as number[])[j]), String((g.b[i] as number[])[j])];
  return table([`${a} chooses`, `${b} chooses`, `${a}’s profit`, `${b}’s profit`], [cell(0, 0), cell(0, 1), cell(1, 0), cell(1, 1)]);
}

/** Reads the game back from the printed table. */
function readGame(q: McqQuestion): Game {
  const rows = [0, 1, 2, 3].map((r) => rowNumbers(q, r));
  const num = (r: number, c: number) => rows[r]?.[c] as number;
  return { a: [[num(0, 2), num(1, 2)], [num(2, 2), num(3, 2)]], b: [[num(0, 3), num(1, 3)], [num(2, 3), num(3, 3)]] };
}

const label = (firmA: string, firmB: string, x: string, y: string) => `${firmA}: ${x}; ${firmB}: ${y}`;

/** The option text of the printed game's cell (i, j). */
function cellText(q: McqQuestion, i: number, j: number): string {
  const t = q.prompt.tables?.[0];
  const row = t?.rows[2 * i + j] ?? [];
  const firmA = (t?.head[0] ?? '').replace(' chooses', '');
  const firmB = (t?.head[1] ?? '').replace(' chooses', '');
  return label(firmA, firmB, row[0] ?? '', row[1] ?? '');
}

/** Four different whole numbers, largest first. */
function ladder(rng: Rng): [number, number, number, number] {
  const s = rng.int(4, 12);
  const p = s + rng.int(3, 8);
  const r = p + rng.int(4, 10);
  const t = r + rng.int(2, 6);
  return [t, r, p, s];
}

// ---------------------------------------------------------------- medium: the prisoners' dilemma of a price cut

export const nashInTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('nash-in-table', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [firmA, firmB] = rng.pick(RIVALS);
    const moves: [string, string] = ['Keep price', 'Cut price'];
    const [ta, ra, pa, sa] = ladder(rng);
    const [tb, rb, pb, sb] = ladder(rng);
    // First move: co-operate. Second move: cut. The joint best is both keeping the price.
    const g: Game = { a: [[ra, sa], [ta, pa]], b: [[rb, tb], [sb, pb]] };
    if (ra + rb <= Math.max(ta + sb, sa + tb)) return null;
    const [keep, cut] = moves;
    const both = label(firmA, firmB, cut, cut);
    return textMcq(rng, {
      prompt: rich(`Two rivals, ${firmA} and ${firmB}, each decide whether to keep or cut their price. The table shows each firm’s profit for the four possible outcomes. Which outcome is the Nash equilibrium?`, [payoffTable(g, firmA, firmB, moves)]),
      conventions: [NO_AGREEMENT, PAYOFF_UNIT],
      hints: ['Take each outcome in turn: could either firm do better by changing only its own choice?', 'Compare each firm’s profit from keeping and from cutting, whatever the other does.'],
      working: [
        { title: `${firmA}’s best choice`, text: `If ${firmB} keeps its price, ${firmA} earns ${ta} by cutting against ${ra} by keeping. If ${firmB} cuts, ${firmA} earns ${pa} by cutting against ${sa} by keeping. Cutting is better either way.` },
        { title: `${firmB}’s best choice`, text: `If ${firmA} keeps its price, ${firmB} earns ${tb} by cutting against ${rb} by keeping. If ${firmA} cuts, ${firmB} earns ${pb} by cutting against ${sb} by keeping. Cutting is better either way.` },
        { title: 'Equilibrium', text: `With both cutting, neither gains by changing alone. Yet both would earn more (${ra} and ${rb}) if both kept their prices: this is the prisoners’ dilemma.` },
      ],
      explanation: `Both firms cut: cutting is a dominant strategy for each, so neither can gain by moving alone, even though both keeping their prices would pay each firm more.`,
      correct: both,
      errors: [
        err(label(firmA, firmB, keep, keep), 'Picked the outcome with the highest joint profit.', 'Each firm can gain by cutting alone from there, so that outcome does not hold without an agreement.', true),
        err(label(firmA, firmB, cut, keep), `Picked the outcome that is best for ${firmA}.`, `${firmB} would gain by cutting too, so that outcome does not last.`),
        err(label(firmA, firmB, keep, cut), `Picked the outcome that is best for ${firmB}.`, `${firmA} would gain by cutting too, so that outcome does not last.`),
      ],
    });
  }),
  verify(q) {
    const g = readGame(q);
    const cells = nashCells(g);
    const [i, j] = cells[0] ?? [0, 0];
    const jointBest = Math.max(jointAt(g, 0, 0), jointAt(g, 0, 1), jointAt(g, 1, 0), jointAt(g, 1, 1));
    return (
      cells.length === 1 &&
      dominantA(g) === i &&
      dominantB(g) === j &&
      jointAt(g, i, j) < jointBest &&
      answerText(q) === cellText(q, i, j) &&
      q.options.every((o) => [0, 1].some((x) => [0, 1].some((y) => cellText(q, x, y) === o.text)))
    );
  },
};

// ---------------------------------------------------------------- complex: only one firm has a dominant strategy

export const oneDominantTemplate: Template<McqQuestion> = {
  ...mcqMeta('one-dominant-strategy', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [firmA, firmB] = rng.pick(RIVALS);
    const moves = rng.pick(MOVES);
    const dom = rng.int(0, 1);
    const reply = rng.int(0, 1);
    // The first firm's move `dom` beats its other move in both columns.
    const low = rng.int(6, 14);
    const a = [low, low + rng.int(4, 8), low + rng.int(9, 13), low + rng.int(14, 18)] as [number, number, number, number];
    const worse = rng.shuffle([a[0], a[1]]) as [number, number];
    const better = rng.shuffle([a[2], a[3]]) as [number, number];
    // The second firm's best reply to `dom` is `reply`, and to the other move it is the other reply.
    const b = [rng.int(5, 9), rng.int(10, 14), rng.int(15, 19), rng.int(20, 24)] as [number, number, number, number];
    const payA: Game['a'] = dom === 0 ? [better, worse] : [worse, better];
    const toDom: [number, number] = reply === 0 ? [b[3], b[1]] : [b[1], b[3]];
    const toOther: [number, number] = reply === 0 ? [b[0], b[2]] : [b[2], b[0]];
    const payB: Game['b'] = dom === 0 ? [toDom, toOther] : [toOther, toDom];
    const g: Game = { a: payA, b: payB };
    const x = moves[dom] as string;
    const notX = moves[1 - dom] as string;
    const y = moves[reply] as string;
    const notY = moves[1 - reply] as string;
    return textMcq(rng, {
      prompt: rich(`${firmA} and ${firmB} are rivals. The table shows each firm’s profit for the four possible outcomes. Both firms know the whole table and each acts rationally. What is the outcome?`, [payoffTable(g, firmA, firmB, moves)]),
      conventions: [NO_AGREEMENT, PAYOFF_UNIT],
      hints: ['See whether either firm has one choice that is better whatever the other does.', 'A rational rival expects that choice, and replies to it.'],
      working: [
        { title: `${firmA}’s dominant strategy`, text: `“${x}” pays ${firmA} more than “${notX}” whatever ${firmB} does.` },
        { title: `${firmB} has none`, text: `${firmB}’s best choice depends on ${firmA}, so ${firmB} expects “${x}” and replies with its best answer to it, “${y}”.` },
        { title: 'Outcome', text: `Neither firm can then gain by changing alone.` },
      ],
      explanation: `${firmA} plays its dominant strategy “${x}”, and ${firmB}’s best reply to that is “${y}”. Neither gains by changing alone, so this is the Nash equilibrium.`,
      correct: label(firmA, firmB, x, y),
      errors: [
        err(label(firmA, firmB, x, notY), `Gave ${firmB}’s reply to the move ${firmA} will not make.`, `${firmB} should reply to “${x}”, the move ${firmA} is sure to choose.`, true),
        err(label(firmA, firmB, notX, y), `Missed ${firmA}’s dominant strategy.`, `“${x}” pays ${firmA} more whatever ${firmB} does, so ${firmA} will not choose “${notX}”.`),
        err(label(firmA, firmB, notX, notY), `Missed ${firmA}’s dominant strategy and started from its other move.`, `${firmB} is content there only if ${firmA} chooses “${notX}”, which it will not.`),
      ],
    });
  }),
  verify(q) {
    const g = readGame(q);
    const cells = nashCells(g);
    const [i, j] = cells[0] ?? [0, 0];
    return cells.length === 1 && dominantA(g) === i && dominantB(g) === null && answerText(q) === cellText(q, i, j);
  },
};
