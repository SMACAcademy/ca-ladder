/**
 * E02 templates on the production possibility curve (c3): its terms, opportunity cost read from a
 * schedule (the curve is given as a table, since there is no diagram-reading kind), and events
 * classified as a movement along the curve, a shift of it or a move inside it.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { categoryTemplate, termTemplate, type Category, type Term } from './E01.shared';
import { count, err, mcqMeta, numericMcq, OC_MEANS, ON_THE_CURVE, own, readNumber, shows, withRetries, type McqBody, type OptionFormat } from './E02.shared';

// ---------------------------------------------------------------- easy: terms

export const PPC_TERMS: Term[] = [
  { term: 'Production possibility curve', definition: 'The curve of the largest combinations of two goods an economy can make with all its resources fully used and its technology given.', confused: 'Opportunity cost' },
  { term: 'Opportunity cost', definition: 'The amount of one good given up to make one more unit of the other.', confused: 'Production possibility curve' },
  { term: 'Point on the curve', definition: 'A combination at which resources are fully used, so more of one good means less of the other.', confused: 'Point inside the curve' },
  { term: 'Point inside the curve', definition: 'A combination at which some resources are idle or badly used, so more of both goods could be made.', confused: 'Point on the curve' },
  { term: 'Point outside the curve', definition: 'A combination that cannot be reached with the present resources and technology.', confused: 'Point inside the curve' },
  { term: 'Outward shift of the curve', definition: 'The whole curve moves out because resources have grown or technology has improved.', confused: 'Point outside the curve' },
];

export const ppcTermTemplate = own(
  termTemplate({
    name: 'ppc-term',
    conceptId: 'c3',
    difficulty: 'easy',
    terms: PPC_TERMS,
    noun: 'term',
    hint: 'On the curve resources are fully used, inside it they are not, and outside it the combination cannot yet be reached.',
  }),
);

// ---------------------------------------------------------------- medium: opportunity cost from a schedule

export const SCHEDULE_GOODS: readonly { many: string; one: string; other: string }[] = [
  { many: 'tractors', one: 'tractor', other: 'tonnes of rice' },
  { many: 'pumps', one: 'pump', other: 'tonnes of maize' },
  { many: 'bicycles', one: 'bicycle', other: 'bales of jute' },
  { many: 'sewing machines', one: 'sewing machine', other: 'tonnes of pulses' },
  { many: 'solar panels', one: 'solar panel', other: 'tonnes of tea' },
];

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const unitFormat = (unit: string): OptionFormat => ({
  dp: 0,
  text: (n) => `${count(n)} ${unit}`,
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
});

export const opportunityCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('opportunity-cost', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(SCHEDULE_GOODS);
    const step = rng.pick([2, 3, 4, 5]);
    // The rate of sacrifice rises along the curve, because resources suit one good better than the other.
    const rates: number[] = [rng.pick([10, 20, 30])];
    for (let i = 0; i < 3; i++) rates.push((rates[i] as number) + rng.pick([10, 20, 30]));
    const given = rates.map((r) => r * step);
    const start = given.reduce((a, b) => a + b, 0);
    const others = [start, ...given.map((_, i) => start - given.slice(0, i + 1).reduce((a, b) => a + b, 0))];
    const at = rng.int(0, 3);
    const rate = rates[at] as number;
    const from = LETTERS[at] as string;
    const to = LETTERS[at + 1] as string;
    const lost = given[at] as number;
    const stepSlips = rates.flatMap((r, i) =>
      i === at
        ? []
        : [
            err(
              r,
              `Worked out the step from ${LETTERS[i]} to ${LETTERS[i + 1]} instead of the step asked.`,
              `Opportunity cost changes along the curve, so only the step from ${from} to ${to} counts: ${count(lost)} ÷ ${step} = ${count(rate)}.`,
            ),
          ],
    );
    return numericMcq(rng, {
      prompt: rich(`The table gives points on an economy’s production possibility curve. What is the opportunity cost of 1 more ${g.one} in the move from ${from} to ${to}?`, [
        table(
          ['Combination', capital(g.many), capital(g.other)],
          LETTERS.map((l, i) => [l, count(i * step), count(others[i] as number)]),
        ),
      ]),
      conventions: [ON_THE_CURVE, OC_MEANS],
      hints: [`Find what is given up in that one step, then divide by the extra ${g.many} gained.`],
      working: [
        { title: 'Given up in the step', text: `${count(others[at] as number)} − ${count(others[at + 1] as number)} = ${count(lost)} ${g.other}.` },
        { title: 'Gained in the step', text: `${count((at + 1) * step)} − ${count(at * step)} = ${step} ${g.many}.` },
        { title: 'Per unit', text: `${count(lost)} ÷ ${step} = ${count(rate)} ${g.other} for each ${g.one}.` },
      ],
      explanation: `Moving from ${from} to ${to} gives up ${count(lost)} ${g.other} for ${step} more ${g.many}, so each ${g.one} costs ${count(rate)} ${g.other}.`,
      answer: rate,
      errors: [
        err(lost, 'Stopped at the total given up and did not divide by the extra units.', `${count(lost)} is the sacrifice for all ${step} ${g.many}; the question asks for 1 ${g.one}.`, true),
        ...stepSlips,
      ],
      format: unitFormat(g.other),
    });
  }),
  verify(q) {
    const m = /in the move from ([A-E]) to ([A-E])\?$/.exec(q.prompt.text);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const row = (l: string | undefined) => rows.find((r) => r[0] === l);
    const a = row(m?.[1]);
    const b = row(m?.[2]);
    if (a === undefined || b === undefined) return false;
    const sacrifice = readNumber(a[2]) - readNumber(b[2]);
    const gain = readNumber(b[1]) - readNumber(a[1]);
    return gain > 0 && sacrifice > 0 && shows(q, sacrifice / gain);
  },
};

// ---------------------------------------------------------------- complex: along, out, in or inside

export const ALONG = 'A movement along the curve';
export const OUTWARD = 'An outward shift of the curve';
export const INWARD = 'An inward shift of the curve';
export const INSIDE = 'A move to a point inside the curve';

export const PPC_EVENTS: Category[] = [
  {
    name: ALONG,
    meaning: 'Resources and technology are unchanged and fully used, so more of one good comes only with less of the other.',
    confused: OUTWARD,
    scenes: [
      'With every worker and acre in use, a country moves land and labour from sugar to rice: rice output rises and sugar output falls.',
      'A fully employed economy decides to make more trucks, and its output of scooters falls to release the steel and workers.',
      'Resources stay fully used and unchanged, but a country now makes more medicines and fewer toys.',
    ],
  },
  {
    name: OUTWARD,
    meaning: 'Resources grow or technology improves, so more of both goods can be made than before.',
    confused: ALONG,
    scenes: [
      'Years of saving and investment add greatly to a country’s stock of machines, so it can now make more of both of its goods.',
      'New seeds and better irrigation, along with better factory methods, raise the most that can be made of both farm and factory goods.',
      'A large number of trained workers join the labour force of an economy that was already fully employed.',
    ],
  },
  {
    name: INWARD,
    meaning: 'Resources are lost, so less of both goods can be made even with full use of what is left.',
    confused: INSIDE,
    scenes: [
      'An earthquake destroys a fifth of a country’s factories and farmland.',
      'A long war wipes out much of an economy’s railways, plants and skilled workforce.',
      'Rising seas permanently take away a large part of a country’s farmland and the ports and plants on it.',
    ],
  },
  {
    name: INSIDE,
    meaning: 'Resources still exist but are not fully used, so the economy produces less of both goods than it could.',
    confused: INWARD,
    scenes: [
      'A slump leaves a fifth of the workers jobless and many factories idle, though nothing has been destroyed.',
      'A long power shortage keeps sound plants shut and trained workers at home, and when it ends they can all work again.',
      'Good land lies fallow and machines stand unused because of a dispute that will end next year.',
    ],
  },
];

export const ppcEventTemplate = own(
  categoryTemplate({
    name: 'ppc-events',
    conceptId: 'c3',
    difficulty: 'complex',
    categories: PPC_EVENTS,
    ask: 'How does the production possibility curve show this?',
    hint: 'Ask whether resources or technology have changed. If they have, the curve shifts; if not, the economy moves along the curve or sits inside it.',
  }),
);
