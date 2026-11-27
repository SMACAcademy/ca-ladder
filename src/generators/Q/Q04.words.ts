/**
 * Q04 turning words into inequalities (c5): "at most" and "at least" limits, a rule on the mix of two
 * kinds, and a whole table of limits. Each verify recomputes the correct inequality from the figures
 * in the printed question and compares it with the option as written.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { lhs, limitText, limitsIn, type Limit } from './Q04.math';
import { NON_NEGATIVE_LEFT_OUT, answerText, cellsOf, err, mcqMeta, readNumber, textMcq, withRetries, type McqBody } from './Q04.shared';

interface Scene {
  one: string;
  two: string;
  /** The sentence, with {a}, {b} and {n} for the figures. */
  text: string;
}

const AT_MOST: Scene[] = [
  { one: 'chairs', two: 'tables', text: 'A carpenter has at most {n} hours of work a month. Each chair takes {a} hours and each table takes {b} hours.' },
  { one: 'shirts', two: 'kurtas', text: 'A boutique has no more than {n} metres of cloth. Each shirt uses {a} metres and each kurta uses {b} metres.' },
  { one: 'cakes', two: 'pastry trays', text: 'A bakery’s oven can run for at most {n} hours a week. Each cake needs {a} hours and each pastry tray needs {b} hours.' },
  { one: 'cartons', two: 'crates', text: 'A delivery van can carry not more than {n} kg. Each carton weighs {a} kg and each crate weighs {b} kg.' },
  { one: 'desks', two: 'shelves', text: 'A workshop can spend up to {n} hours on polishing in a week. Each desk takes {a} hours and each shelf takes {b} hours.' },
];

const AT_LEAST: Scene[] = [
  { one: 'kg of feed P', two: 'kg of feed Q', text: 'A dairy needs at least {n} units of protein a day. Feed P gives {a} units per kg and feed Q gives {b} units per kg.' },
  { one: 'hours of machine I', two: 'hours of machine II', text: 'A press must print no fewer than {n} bundles. Machine I prints {a} bundles an hour and machine II prints {b} bundles an hour.' },
  { one: 'full-time staff', two: 'part-time staff', text: 'A call centre must handle a minimum of {n} calls an hour. Each full-time employee handles {a} calls an hour and each part-time employee handles {b}.' },
  { one: 'large buses', two: 'small buses', text: 'A college trip needs seats for at least {n} students. A large bus seats {a} and a small bus seats {b}.' },
];

const fill = (s: string, a: number, b: number, n: number) => s.replace('{a}', String(a)).replace('{b}', String(b)).replace('{n}', String(n));

function wordsTemplate(name: string, difficulty: 'easy', scenes: Scene[], op: '≤' | '≥'): Template<McqQuestion> {
  const strict = op === '≤' ? '<' : '>';
  const wrong = op === '≤' ? '≥' : '≤';
  return {
    ...mcqMeta(name, 'c5', difficulty),
    generate: withRetries((rng): McqBody | null => {
      const s = rng.pick(scenes);
      const a = rng.int(2, 9);
      const b = rng.int(2, 9);
      if (a === b) return null;
      const n = rng.int(4, 24) * rng.pick([5, 6, 10]);
      const limit: Limit = { a, b, c: n, op };
      return textMcq(rng, {
        prompt: rich(`${fill(s.text, a, b, n)} Let x be the number of ${s.one} and y the number of ${s.two}. Which inequality states this?`),
        conventions: [NON_NEGATIVE_LEFT_OUT],
        hints: [`x ${s.one} account for ${a}x, and y ${s.two} for ${b}y.`, op === '≤' ? 'The total may reach the limit but may not pass it.' : 'The total may equal the requirement or pass it.'],
        working: [
          { title: 'Total', text: `${a}x + ${b}y` },
          { title: 'Limit', text: `${op === '≤' ? 'It cannot pass' : 'It must reach'} ${n}, so ${limitText(limit)}.` },
        ],
        explanation: `The total is ${lhs(a, b)}, and the words allow exactly ${n} as well, so the sign is ${op}.`,
        correct: limitText(limit),
        errors: [
          err(limitText({ ...limit, op: wrong }), `Read “${op === '≤' ? 'at most' : 'at least'}” the wrong way round.`, op === '≤' ? 'A limit on what is available is an upper limit.' : 'A requirement is a lower limit: the total must reach it.', true),
          err(limitText({ ...limit, a: b, b: a }), 'Attached each figure to the wrong letter.', `x counts ${s.one}, which take ${a} each.`),
          err(limitText({ ...limit, a: 1, b: 1 }), 'Counted the items and ignored the figure for each.', `${s.one.charAt(0).toUpperCase()}${s.one.slice(1)} and ${s.two} count ${a} and ${b} each towards the total.`),
          err(limitText({ ...limit, op: strict }), 'Used a strict sign.', `The words allow a total of exactly ${n}.`),
        ],
      });
    }),
    verify(q) {
      const [n, a, b] = [...q.prompt.text.matchAll(/\b(\d+)\b/g)].map((m) => Number(m[1]));
      const shown = limitsIn(answerText(q))[0];
      return shown !== undefined && shown.a === a && shown.b === b && shown.c === n && shown.op === op;
    },
  };
}

export const expressAtMostTemplate = wordsTemplate('express-at-most', 'easy', AT_MOST, '≤');
export const expressAtLeastTemplate = wordsTemplate('express-at-least', 'easy', AT_LEAST, '≥');

// ---------------------------------------------------------------- c5: a rule on the mix of two kinds

const PAIRS = [
  ['accountants', 'accountant', 'trainees', 'trainee'],
  ['nurses', 'nurse', 'ward assistants', 'ward assistant'],
  ['skilled workers', 'skilled worker', 'helpers', 'helper'],
  ['supervisors', 'supervisor', 'packers', 'packer'],
  ['drivers', 'driver', 'conductors', 'conductor'],
] as const;

type Rule = 'second-most' | 'first-most' | 'first-least';

export const expressRatioRuleTemplate: Template<McqQuestion> = {
  ...mcqMeta('express-ratio-rule', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [first, oneFirst, second, oneSecond] = rng.pick(PAIRS);
    const k = rng.int(2, 8);
    const rule = rng.pick<Rule>(['second-most', 'first-most', 'first-least']);
    const correct = rule === 'second-most' ? `y ≤ ${k}x` : rule === 'first-most' ? `x ≤ ${k}y` : `x ≥ ${k}y`;
    const sentence =
      rule === 'second-most'
        ? `There may be not more than ${k} ${second} for each ${oneFirst}.`
        : rule === 'first-most'
          ? `There may be not more than ${k} ${first} for each ${oneSecond}.`
          : `There must be at least ${k} ${first} for each ${oneSecond}.`;
    const pool =
      rule === 'second-most'
        ? [
            err(`x ≤ ${k}y`, 'Put the figure on the wrong letter.', `With x = 1, the rule allows y up to ${k}, so the ${k} goes beside x.`, true),
            err(`y ≥ ${k}x`, 'Turned “not more than” into “at least”.', 'The rule sets an upper limit on y.'),
            err(`x ≥ ${k}y`, 'Put the figure on the wrong letter and turned the sign.', `With x = 1, the rule allows y up to ${k}.`),
          ]
        : rule === 'first-most'
          ? [
              err(`y ≤ ${k}x`, 'Put the figure on the wrong letter.', `With y = 1, the rule allows x up to ${k}.`, true),
              err(`x ≥ ${k}y`, 'Turned “not more than” into “at least”.', 'The rule sets an upper limit on x.'),
              err(`y ≥ ${k}x`, 'Put the figure on the wrong letter and turned the sign.', `With y = 1, the rule allows x up to ${k}.`),
            ]
          : [
              err(`y ≥ ${k}x`, 'Put the figure on the wrong letter.', `With y = 1, the rule needs x of ${k} or more.`, true),
              err(`x ≤ ${k}y`, 'Turned “at least” into “not more than”.', 'The rule sets a lower limit on x.'),
              err(`y ≤ ${k}x`, 'Put the figure on the wrong letter and turned “at least” into “not more than”.', `With y = 1, x = 1 would pass y ≤ ${k}x, yet the rule needs x of ${k} or more.`),
            ];
    return textMcq(rng, {
      prompt: rich(`A firm employs x ${first} and y ${second}. ${sentence} Which inequality states this rule?`),
      conventions: [NON_NEGATIVE_LEFT_OUT],
      hints: ['Try it with small numbers: take one of the second group and see how many of the first are allowed.', 'Then write the rule so that those numbers satisfy it.'],
      working: [{ title: 'Try numbers', text: rule === 'second-most' ? `With x = 1, y can go up to ${k}: y ≤ ${k}x.` : rule === 'first-most' ? `With y = 1, x can go up to ${k}: x ≤ ${k}y.` : `With y = 1, x must be ${k} or more: x ≥ ${k}y.` }],
      explanation: `Testing with one person of the other group shows the rule is ${correct}.`,
      correct,
      errors: pool,
    });
  }),
  verify(q) {
    const text = q.prompt.text;
    const k = readNumber(/(?:more than|at least) (\d+)/.exec(text)?.[1]);
    const names = /employs x (.+?) and y (.+?)\./.exec(text);
    const [first, second] = [names?.[1] ?? '', names?.[2] ?? ''];
    const correct = text.includes(`not more than ${k} ${second}`) ? `y ≤ ${k}x` : text.includes(`not more than ${k} ${first}`) ? `x ≤ ${k}y` : `x ≥ ${k}y`;
    return answerText(q) === correct;
  },
};

// ---------------------------------------------------------------- c5: a table of limits

interface TableScene {
  head: string;
  rows: [string, string];
  /** Column titles of the two kinds. */
  kinds: [string, string];
  last: string;
  op: '≤' | '≥';
}

const TABLES: TableScene[] = [
  { head: 'Process', rows: ['Cutting', 'Stitching'], kinds: ['Bag', 'Wallet'], last: 'Hours available', op: '≤' },
  { head: 'Process', rows: ['Moulding', 'Firing'], kinds: ['Pot', 'Lamp'], last: 'Hours available', op: '≤' },
  { head: 'Process', rows: ['Assembly', 'Testing'], kinds: ['Fan', 'Mixer'], last: 'Hours available', op: '≤' },
  { head: 'Nutrient', rows: ['Protein', 'Fibre'], kinds: ['Feed P', 'Feed Q'], last: 'Units needed, at least', op: '≥' },
  { head: 'Nutrient', rows: ['Calcium', 'Iron'], kinds: ['Mix R', 'Mix S'], last: 'Units needed, at least', op: '≥' },
];

export const systemFromTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('system-from-table', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(TABLES);
    const [a1, b1, a2, b2] = [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
    if (a1 === b1 || a2 === b2 || a1 === a2 || b1 === b2 || a2 === b1 || a1 * b2 === a2 * b1) return null;
    const c1 = rng.int(6, 30) * 5;
    const c2 = rng.int(6, 30) * 5;
    if (c1 === c2) return null;
    const op = s.op;
    const pair = (p: Limit, r: Limit) => `${limitText(p)} and ${limitText(r)}`;
    const L = (a: number, b: number, c: number, o: Limit['op'] = op): Limit => ({ a, b, c, op: o });
    const wrong = op === '≤' ? '≥' : '≤';
    const unit = op === '≤' ? 'a unit' : 'a kg';
    return textMcq(rng, {
      prompt: rich(`The table shows what ${unit} of each kind ${op === '≤' ? 'takes' : 'gives'}. Let x and y be the quantities of ${s.kinds[0]} and ${s.kinds[1]}, in that order. Which pair of inequalities states the conditions?`, [
        table([s.head, ...s.kinds, s.last], [
          [s.rows[0], String(a1), String(b1), String(c1)],
          [s.rows[1], String(a2), String(b2), String(c2)],
        ]),
      ]),
      conventions: [NON_NEGATIVE_LEFT_OUT],
      hints: ['Each row of the table gives one inequality.', op === '≤' ? 'Hours available are an upper limit.' : 'Units needed are a lower limit.'],
      working: [
        { title: s.rows[0], text: limitText(L(a1, b1, c1)) },
        { title: s.rows[1], text: limitText(L(a2, b2, c2)) },
      ],
      explanation: `Read across each row: the first figure goes with x, the second with y, and the last column is the ${op === '≤' ? 'upper' : 'lower'} limit.`,
      correct: pair(L(a1, b1, c1), L(a2, b2, c2)),
      errors: [
        err(pair(L(a1, b1, c1, wrong), L(a2, b2, c2, wrong)), op === '≤' ? 'Read hours available as a requirement.' : 'Read units needed as an upper limit.', op === '≤' ? 'Hours used cannot pass the hours available.' : 'The mix must reach the units needed.', true),
        err(pair(L(a1, a2, c1), L(b1, b2, c2)), 'Read the table down the columns instead of across the rows.', 'A limit belongs to a row, so its inequality takes that row’s figures.'),
        err(pair(L(a1, b1, c2), L(a2, b2, c1)), 'Put each limit with the other row.', `${s.rows[0]} has the limit ${c1}.`),
        err(pair(L(b1, a1, c1), L(b2, a2, c2)), 'Attached each column to the wrong letter.', `x is the quantity of ${s.kinds[0]}, the first column of figures.`),
      ],
    });
  }, 40),
  verify(q) {
    const r1 = cellsOf(q, 0).map(readNumber);
    const r2 = cellsOf(q, 1).map(readNumber);
    const [p, r] = limitsIn(answerText(q));
    const op = q.prompt.tables?.[0]?.head.at(-1)?.includes('least') ? '≥' : '≤';
    if (p === undefined || r === undefined) return false;
    return p.a === r1[1] && p.b === r1[2] && p.c === r1[3] && p.op === op && r.a === r2[1] && r.b === r2[2] && r.c === r2[3] && r.op === op;
  },
};
