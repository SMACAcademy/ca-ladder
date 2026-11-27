/**
 * Q22 classical and axiomatic probability (c1): coins, dice, a single card, a single ball, valid
 * probability assignments, the 53-weekday puzzle, committees chosen at random and seating at random.
 * Each generate counts with a formula; each verify lists the sample space and counts it outcome by
 * outcome from the printed question.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  AS_FRACTION,
  AT_RANDOM,
  FAIR_COINS,
  FAIR_DICE,
  FRACTION,
  PACK,
  SHUFFLED,
  balls,
  capital,
  choose,
  deck,
  dicePairs,
  err,
  frac,
  fractionMcq,
  isFace,
  isRed,
  mcqMeta,
  people,
  person,
  ratio,
  share,
  showsExactly,
  subsets,
  textMcq,
  tossSequences,
  withRetries,
  type Card,
  type McqBody,
} from './Q22.shared';

// ---------------------------------------------------------------- coins

type Bound = 'exactly' | 'at least' | 'at most';

const headsWord = (k: number) => `${k} ${k === 1 ? 'head' : 'heads'}`;

export const coinsHeadsTemplate: Template<McqQuestion> = {
  ...mcqMeta('coins-heads', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.pick([3, 4, 5]);
    const bound = rng.pick<Bound>(['exactly', 'at least', 'at most']);
    const k = rng.int(1, n - 1);
    const total = 2 ** n;
    const ways = (from: number, to: number) => {
      let w = 0;
      for (let j = Math.max(0, from); j <= Math.min(n, to); j++) w += choose(n, j);
      return w;
    };
    const [lo, hi] = bound === 'exactly' ? [k, k] : bound === 'at least' ? [k, n] : [0, k];
    const good = ways(lo, hi);
    const answer = frac(good, total);
    const counts = hi - lo + 1;
    const equalCounts = err(
      frac(counts, n + 1),
      `Treated the ${n + 1} possible numbers of heads (0 to ${n}) as equally likely.`,
      `The numbers of heads are not equally likely: ${n} coins give ${total} equally likely results, and ${headsWord(k)} can turn up in ${choose(n, k)} of them.`,
      bound === 'exactly' ? true : undefined,
    );
    let errors: CommonError<Fraction>[];
    if (bound === 'exactly') {
      errors = [
        equalCounts,
        err(frac(1, total), `Counted only one order of the ${headsWord(k)}.`, `${headsWord(k)} can fall on any ${k} of the ${n} coins: ${choose(n, k)} different orders.`),
        err(frac(ways(k, n), total), `Counted ${headsWord(k)} or more.`, `The question asks for exactly ${headsWord(k)}.`),
        err(frac(choose(n, k), 2 * n), `Took the sample space as 2 × ${n} = ${2 * n} results.`, `Each coin doubles the number of results: 2 multiplied by itself ${n} times is ${total}.`),
      ];
    } else if (bound === 'at least') {
      errors = [
        err(frac(ways(k + 1, n), total), `Read “at least ${headsWord(k)}” as “more than ${headsWord(k)}”.`, `At least ${k} includes exactly ${k}.`, true),
        err(frac(choose(n, k), total), `Counted only exactly ${headsWord(k)}.`, `At least ${k} also includes every larger number of heads up to ${n}.`),
        equalCounts,
        err(frac(ways(0, k - 1), total), `Found the probability of fewer than ${headsWord(k)}.`, 'That is the complement of the event asked for.'),
      ];
    } else {
      errors = [
        err(frac(ways(0, k - 1), total), `Read “at most ${headsWord(k)}” as “fewer than ${headsWord(k)}”.`, `At most ${k} includes exactly ${k}.`, true),
        err(frac(choose(n, k), total), `Counted only exactly ${headsWord(k)}.`, `At most ${k} also includes every smaller number of heads down to none.`),
        equalCounts,
        err(frac(ways(k + 1, n), total), `Found the probability of more than ${headsWord(k)}.`, 'That is the complement of the event asked for.'),
      ];
    }
    const event = `${bound} ${headsWord(k)}`;
    const text = rng.pick([
      `${who} tosses ${n} fair coins together. What is the probability of getting ${event}?`,
      `A fair coin is tossed ${n} times by ${who}. What is the probability that the tosses show ${event}?`,
      `In a game at a college fest, ${who} tosses ${n} fair coins at once. Find the probability of ${event}.`,
    ]);
    const listed = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [FAIR_COINS, AS_FRACTION],
      hints: [`${n} coins give 2 × 2 × … = 2^${n} = ${total} equally likely results.`, `The number of results with exactly j heads is the number of ways of choosing which j coins show heads.`],
      working: [
        { title: 'Sample space', text: `2^${n} = ${total} equally likely results` },
        { title: 'Favourable results', text: listed.length === 1 ? `C(${n}, ${k}) = ${good}` : `${listed.map((j) => `C(${n}, ${j}) = ${choose(n, j)}`).join('; ')}; in all ${good}` },
        { title: 'Probability', text: ratio(good, total) },
      ],
      explanation: `${good} of the ${total} equally likely results show ${event}, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const text = q.prompt.text;
    const n = Number(/(\d) fair coins|tossed (\d) times/.exec(text)?.slice(1).find((x) => x !== undefined));
    const m = /(exactly|at least|at most) (\d) heads?/.exec(text);
    if (!m || !Number.isFinite(n)) return false;
    const k = Number(m[2]);
    const seqs = tossSequences(n);
    const hit = share(seqs, (s) => {
      const h = [...s].filter((c) => c === 'H').length;
      return m[1] === 'exactly' ? h === k : m[1] === 'at least' ? h >= k : h <= k;
    });
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- two dice

/** Ways two dice can show a total of `s`. */
const sumWays = (s: number) => (s < 2 || s > 12 ? 0 : 6 - Math.abs(s - 7));
/** Unordered pairs {a, b} with a ≤ b that total `s`. */
const unorderedWays = (s: number) => {
  let w = 0;
  for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) if (a + b === s) w += 1;
  return w;
};

export const diceSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('dice-sum', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const bound = rng.pick<Bound>(['exactly', 'at least', 'at most']);
    const s = bound === 'exactly' ? rng.int(3, 11) : bound === 'at least' ? rng.int(8, 11) : rng.int(3, 6);
    const [lo, hi] = bound === 'exactly' ? [s, s] : bound === 'at least' ? [s, 12] : [2, s];
    const range = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const good = range.reduce((a, t) => a + sumWays(t), 0);
    const unordered = range.reduce((a, t) => a + unorderedWays(t), 0);
    const answer = frac(good, 36);
    const errors: CommonError<Fraction>[] = [
      err(frac(range.length, 11), 'Treated the 11 possible totals (2 to 12) as equally likely.', 'The totals are not equally likely: a total of 7 can be made 6 ways but a total of 2 only 1 way. Count the 36 ordered results.', true),
      err(frac(unordered, 21), 'Counted unordered pairs, as if there were only 21 results.', 'The 21 unordered pairs are not equally likely: (2, 5) can happen as 2 then 5 or as 5 then 2. Use the 36 ordered results.'),
      err(frac(unordered, 36), 'Counted each pair of different numbers only once out of 36.', 'Out of 36 ordered results, a pair such as 2 and 5 appears twice: (2, 5) and (5, 2).'),
    ];
    if (bound === 'exactly') {
      errors.push(err(frac(s - 1, 36), `Took the number of ways to make ${s} as ${s} − 1.`, `That pattern holds only up to 7; a total of ${s} can be made in ${sumWays(s)} ways.`));
    } else if (bound === 'at least') {
      errors.push(err(frac(good - sumWays(s), 36), `Read “at least ${s}” as “more than ${s}”.`, `At least ${s} includes a total of exactly ${s}.`));
    } else {
      errors.push(err(frac(good - sumWays(s), 36), `Read “at most ${s}” as “less than ${s}”.`, `At most ${s} includes a total of exactly ${s}.`));
    }
    const event = `${bound} ${s}`;
    const text = rng.pick([
      `${who} throws two fair dice. What is the probability that the total of the two numbers is ${event}?`,
      `Two fair dice are rolled together in a board game played by ${who}. Find the probability that the total shown is ${event}.`,
      `In a stall game, ${who} wins if two fair dice show a total of ${event}. What is the probability of winning?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [FAIR_DICE, AS_FRACTION],
      hints: ['List the results as ordered pairs (first die, second die): there are 6 × 6 = 36.', `Count the ordered pairs whose total is ${event}.`],
      working: [
        { title: 'Ways for each total', text: range.map((t) => `total ${t}: ${sumWays(t)}`).join('; ') },
        { title: 'Probability', text: `${good}/36 = ${answer.toString()}` },
      ],
      explanation: `${good} of the 36 equally likely ordered results give a total of ${event}, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const m = /total (?:of the two numbers |shown )?(?:is |of )(exactly|at least|at most) (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const s = Number(m[2]);
    const hit = share(dicePairs(), ([a, b]) => (m[1] === 'exactly' ? a + b === s : m[1] === 'at least' ? a + b >= s : a + b <= s));
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- one card

interface CardEvent {
  name: string;
  test: (c: Card) => boolean;
  good: number;
  /** Slips as [count of cards out of 52, mistake, why, key]. */
  slips: [number, string, string, boolean][];
  explain: string;
}

const CARD_EVENTS: CardEvent[] = [
  {
    name: 'a face card',
    test: isFace,
    good: 12,
    explain: 'There are 3 face cards (jack, queen, king) in each of the 4 suits: 12 cards.',
    slips: [
      [16, 'Counted the aces as face cards.', 'The face cards are only the jack, queen and king; an ace is not one.', true],
      [3, 'Counted the face cards of one suit only.', 'Each of the 4 suits has 3 face cards.', false],
      [8, 'Left out the jacks.', 'The jack is a face card too, with the queen and king.', false],
      [4, 'Counted only the kings.', 'The face cards are the jack, queen and king of every suit.', false],
    ],
  },
  {
    name: 'a red king',
    test: (c) => isRed(c) && c.rank === 13,
    good: 2,
    explain: 'Only the king of hearts and the king of diamonds are red kings: 2 cards.',
    slips: [
      [4, 'Counted all four kings.', 'The kings of clubs and spades are black.', true],
      [26, 'Counted every red card.', 'The card must be both red and a king.', false],
      [28, 'Counted cards that are red or a king.', 'A red king must be red and a king at the same time.', false],
      [1, 'Counted only one red king.', 'Both red suits, hearts and diamonds, have a king.', false],
    ],
  },
  {
    name: 'a black card numbered 2 to 10',
    test: (c) => !isRed(c) && c.rank >= 2 && c.rank <= 10,
    good: 18,
    explain: 'Each black suit has the 9 numbers 2 to 10, and there are 2 black suits: 18 cards.',
    slips: [
      [20, 'Counted 2 to 10 as 10 numbers.', 'From 2 to 10 there are 9 numbers: 2, 3, 4, 5, 6, 7, 8, 9, 10.', true],
      [36, 'Counted the numbered cards of all four suits.', 'Only clubs and spades are black.', false],
      [9, 'Counted the numbered cards of one black suit only.', 'There are two black suits, clubs and spades.', false],
      [26, 'Counted every black card.', 'The aces and face cards are not numbered 2 to 10.', false],
    ],
  },
  {
    name: 'a diamond',
    test: (c) => c.suit === 'diamonds',
    good: 13,
    explain: 'One suit of 13 cards is diamonds.',
    slips: [
      [26, 'Counted every red card.', 'Hearts are red too, but they are not diamonds.', true],
      [1, 'Counted only one diamond.', 'Every card of the suit, ace to king, is a diamond: 13 cards.', false],
      [12, 'Left out the ace of diamonds.', 'A suit has 13 cards including its ace.', false],
      [3, 'Counted only the diamond face cards.', 'Any of the 13 diamonds will do.', false],
    ],
  },
  {
    name: 'a black queen or a black jack',
    test: (c) => !isRed(c) && (c.rank === 12 || c.rank === 11),
    good: 4,
    explain: 'The queen and jack of clubs and of spades: 4 cards.',
    slips: [
      [8, 'Counted the queens and jacks of all four suits.', 'Only clubs and spades are black.', true],
      [2, 'Counted only the black queens.', 'The black jacks count too.', false],
      [6, 'Counted the black kings as well.', 'Only queens and jacks are asked for.', false],
      [30, 'Counted every black card and every queen and jack.', 'The card must be black and also a queen or a jack.', false],
    ],
  },
  {
    name: 'a card numbered 7 or above but below 10',
    test: (c) => c.rank >= 7 && c.rank <= 9,
    good: 12,
    explain: 'The numbers 7, 8 and 9 in each of the 4 suits: 12 cards.',
    slips: [
      [16, 'Counted 10 as below 10.', 'Below 10 means 9 at most: the numbers are 7, 8 and 9.', true],
      [8, 'Left out the 7s.', '“7 or above” includes 7.', false],
      [3, 'Counted one suit only.', 'Every suit has a 7, an 8 and a 9.', false],
      [28, 'Counted every card from 7 up to the king.', 'The card must be below 10.', false],
    ],
  },
];

export const cardSingleTemplate: Template<McqQuestion> = {
  ...mcqMeta('card-single', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const ev = rng.pick(CARD_EVENTS);
    const answer = frac(ev.good, 52);
    const text = rng.pick([
      `${who} draws one card at random from a pack of 52 playing cards. What is the probability that it is ${ev.name}?`,
      `One card is drawn from a well-shuffled pack of 52 cards for a card game hosted by ${who}. Find the probability that the card is ${ev.name}.`,
      `A card is picked at random from a full pack of 52 playing cards by ${who}. What is the chance that it is ${ev.name}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [PACK, SHUFFLED, AS_FRACTION],
      hints: ['Probability = favourable cards ÷ 52.', 'Count the favourable cards suit by suit.'],
      working: [
        { title: 'Favourable cards', text: ev.explain },
        { title: 'Probability', text: `${ev.good}/52 = ${answer.toString()}` },
      ],
      explanation: `${ev.explain} So the probability is ${ev.good}/52 = ${answer.toString()}.`,
      answer,
      errors: ev.slips.map(([c, mistake, why, key]) => err(frac(c, 52), mistake, why, key ? true : undefined)),
      show: FRACTION,
    });
  }),
  verify(q) {
    const ev = CARD_EVENTS.find((e) => q.prompt.text.includes(`is ${e.name}?`) || q.prompt.text.includes(`is ${e.name}.`));
    if (!ev) return false;
    return showsExactly(q, FRACTION, share(deck(), ev.test));
  },
};

// ---------------------------------------------------------------- one ball

const COLOURS = ['red', 'white', 'blue', 'green', 'black', 'yellow'] as const;

export const urnSingleTemplate: Template<McqQuestion> = {
  ...mcqMeta('ball-single', 'c1', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [c1, c2, c3] = rng.shuffle(COLOURS) as [string, string, string];
    const [n1, n2, n3] = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9)];
    if (n1 === n2 && n2 === n3) return null;
    const n = n1 + n2 + n3;
    const variant = rng.pick(['not', 'or', 'neither'] as const);
    const neither = variant === 'neither';
    const good = neither ? n1 : n2 + n3;
    const answer = frac(good, n);
    const event = variant === 'not' ? `not ${c1}` : variant === 'or' ? `${c2} or ${c3}` : `neither ${c2} nor ${c3}`;
    const colours = err(frac(neither ? 1 : 2, 3), 'Treated the three colours as equally likely.', 'The colours have different numbers of balls, so count balls, not colours.');
    const errors: CommonError<Fraction>[] =
      variant === 'not'
        ? [
            err(frac(n1, n), `Gave the probability that the ball is ${c1}.`, `“Not ${c1}” is the complement: 1 − ${n1}/${n}.`, true),
            err(frac(n2, n), `Counted only the ${c2} balls.`, `Every ball that is not ${c1} counts: the ${c3} balls too.`),
            err(frac(n3, n), `Counted only the ${c3} balls.`, `Every ball that is not ${c1} counts: the ${c2} balls too.`),
            colours,
          ]
        : variant === 'or'
          ? [
              err(frac(n2 * n3, n * n), 'Multiplied the two probabilities.', 'One ball cannot be both colours; for “or” between events that cannot happen together, add the probabilities.', true),
              err(frac(n1, n), `Gave the probability of the third colour, ${c1}.`, `${capital(c1)} is the one colour that does not count.`),
              err(frac(n2, n), `Counted only the ${c2} balls.`, `A ${c3} ball counts too.`),
              err(frac(n3, n), `Counted only the ${c3} balls.`, `A ${c2} ball counts too.`),
              colours,
            ]
          : [
              err(frac(n2 + n3, n), `Found the probability that it is ${c2} or ${c3}.`, `“Neither ${c2} nor ${c3}” is the complement of “${c2} or ${c3}”: only the ${c1} balls count.`, true),
              err(frac(n1 + n2, n), `Left out only the ${c3} balls.`, `The ${c2} balls must be left out too.`),
              err(frac(n1 + n3, n), `Left out only the ${c2} balls.`, `The ${c3} balls must be left out too.`),
              colours,
            ];
    const text = rng.pick([
      `A bag holds ${n1} ${c1}, ${n2} ${c2} and ${n3} ${c3} balls. ${who} draws one ball at random. What is the probability that it is ${event}?`,
      `At a fair, ${who} picks one ball at random from a box of ${n1} ${c1}, ${n2} ${c2} and ${n3} ${c3} balls. Find the probability that the ball is ${event}.`,
      `In a jar, ${n1} ${c1}, ${n2} ${c2} and ${n3} ${c3} balls are mixed, and ${who} takes out one at random. What is the probability that it is ${event}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [AT_RANDOM, AS_FRACTION],
      hints: [
        `There are ${n1} + ${n2} + ${n3} = ${n} balls in all.`,
        variant === 'not' ? `P(not ${c1}) = 1 − P(${c1}).` : variant === 'or' ? 'Count the balls of either colour.' : `Only a ${c1} ball is neither ${c2} nor ${c3}.`,
      ],
      working: [
        { title: 'Total', text: `${n1} + ${n2} + ${n3} = ${n} balls` },
        {
          title: 'Favourable',
          text: variant === 'not' ? `${n} − ${n1} = ${good} balls are not ${c1}` : variant === 'or' ? `${n2} + ${n3} = ${good} balls are ${c2} or ${c3}` : `${good} balls are ${c1}, the only colour left`,
        },
        { title: 'Probability', text: ratio(good, n) },
      ],
      explanation: `${good} of the ${n} equally likely balls are ${event}, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /(\d+) (\w+), (\d+) (\w+) and (\d+) (\w+) balls/i.exec(t);
    const ask = /(?:it is|ball is) (neither (\w+) nor (\w+)|not (\w+)|(\w+) or (\w+))[?.]/.exec(t);
    if (!m || !ask) return false;
    const bag = balls([
      [m[2] ?? '', Number(m[1])],
      [m[4] ?? '', Number(m[3])],
      [m[6] ?? '', Number(m[5])],
    ]);
    const hit =
      ask[2] !== undefined
        ? share(bag, (b) => b !== ask[2] && b !== ask[3])
        : ask[4] !== undefined
          ? share(bag, (b) => b !== ask[4])
          : share(bag, (b) => b === ask[5] || b === ask[6]);
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- valid assignment (axioms)

const MINUS = '−';
const hundredths = (h: number) => `${h < 0 ? MINUS : ''}${(Math.abs(h) / 100).toFixed(2)}`;

interface Setting {
  intro: (who: string) => string;
  outcomes: [string, string, string, string];
}

const SETTINGS: Setting[] = [
  { intro: (who) => `A spinner at a stall run by ${who} has four sections: red, green, blue and yellow.`, outcomes: ['red', 'green', 'blue', 'yellow'] },
  { intro: (who) => `${who} records how each student reaches college: by bus, train, cycle or on foot. One student is picked at random.`, outcomes: ['bus', 'train', 'cycle', 'foot'] },
  { intro: (who) => `A shop owned by ${who} sells tea, coffee, juice and lassi, and every customer buys exactly one of them. One customer is picked at random.`, outcomes: ['tea', 'coffee', 'juice', 'lassi'] },
  { intro: (who) => `A courier firm owned by ${who} delivers each parcel early, on time, late or not at all. One parcel is picked at random.`, outcomes: ['early', 'on time', 'late', 'not at all'] },
];

const assignmentText = (outs: readonly string[], hs: number[]) => outs.map((o, i) => `P(${o}) = ${hundredths(hs[i] ?? 0)}`).join(', ');

export const axiomValidTemplate: Template<McqQuestion> = {
  ...mcqMeta('axiom-valid-assignment', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const setting = rng.pick(SETTINGS);
    // Four positive multiples of 0.05 adding to 1.
    const a = rng.step(5, 45, 5);
    const b = rng.step(5, 45, 5);
    const c = rng.step(5, 40, 5);
    const d = 100 - a - b - c;
    if (d < 5) return null;
    const right = [a, b, c, d];
    const order = rng.shuffle([0, 1, 2, 3]);
    const [i, j, k] = order as [number, number, number];
    const over = [...right];
    over[i] = (over[i] ?? 0) + 10;
    const negative = [...right];
    const neg = rng.pick([5, 10]);
    negative[j] = -neg;
    negative[k] = (negative[k] ?? 0) + (right[j] ?? 0) + neg;
    const under = [...right];
    const big = right.findIndex((h) => h >= 20);
    if (big === -1) return null;
    under[big] = (under[big] ?? 0) - 10;
    const outs = setting.outcomes;
    const correct = assignmentText(outs, right);
    return textMcq(rng, {
      prompt: rich(`${setting.intro(who)} Which of these sets of probabilities for the four outcomes is a valid assignment?`),
      conventions: ['The four outcomes are the only ones possible, and no two can happen together.'],
      hints: ['Every probability must lie between 0 and 1.', 'The probabilities of all the outcomes of a sample space must add up to exactly 1.'],
      working: [
        { title: 'Rule 1', text: 'No probability may be negative or above 1.' },
        { title: 'Rule 2', text: 'The four probabilities must add up to 1.' },
        { title: 'Valid set', text: `${correct}: all between 0 and 1, and ${right.map(hundredths).join(' + ')} = 1.00` },
      ],
      explanation: `Only ${correct} has every value between 0 and 1 with a total of exactly 1.`,
      correct,
      errors: [
        err(assignmentText(outs, over), 'Missed that the probabilities add up to more than 1.', `Each value is between 0 and 1, but the total is ${hundredths(110)}; the outcomes of a sample space must total exactly 1.`, true),
        err(assignmentText(outs, negative), 'Accepted a negative probability because the total is 1.', `A probability can never be below 0, so ${hundredths(-neg)} is impossible even though the total is 1.`),
        err(assignmentText(outs, under), 'Missed that the probabilities add up to less than 1.', `The total is only ${hundredths(90)}; one of the four outcomes must happen, so they must total exactly 1.`),
      ],
    });
  }),
  verify(q) {
    const valid = (s: string) => {
      const hs = [...s.matchAll(/= (−?)(\d+)\.(\d{2})/g)].map((m) => (m[1] === MINUS ? -1 : 1) * (Number(m[2]) * 100 + Number(m[3])));
      return hs.length === 4 && hs.every((h) => h >= 0 && h <= 100) && hs.reduce((x, y) => x + y, 0) === 100;
    };
    const ok = q.options.filter((o) => valid(o.text));
    return ok.length === 1 && ok[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- 53 weekdays in a year

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

/** Days of the week that occur 53 times in a year of `length` days starting on day index `start`. */
function fiftyThree(start: number, length: number): Set<number> {
  const tally = Array.from({ length: 7 }, () => 0);
  for (let d = 0; d < length; d++) {
    const i = (start + d) % 7;
    tally[i] = (tally[i] ?? 0) + 1;
  }
  return new Set(tally.flatMap((n, i) => (n === 53 ? [i] : [])));
}

export const leapYearTemplate: Template<McqQuestion> = {
  ...mcqMeta('fifty-three-days', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const leap = rng.bool(0.6);
    const two = rng.bool(0.6);
    const x = rng.int(0, 6);
    const y = two ? (rng.bool() ? (x + 1) % 7 : (x + rng.int(2, 5)) % 7) : x;
    const dx = DAYS[x] as string;
    const dy = DAYS[y] as string;
    const adjacent = two && (x + 1) % 7 === y;
    const extra = leap ? 2 : 1;
    const days = leap ? 366 : 365;
    // Favourable starting days among 7.
    const goodOne = extra; // 53 occurrences of one named day
    const good = !two ? goodOne : leap ? (adjacent ? 3 : 4) : 2;
    const answer = frac(good, 7);
    const yearWord = leap ? 'a leap year' : 'a year that is not a leap year';
    const event = two ? `53 ${dx}s or 53 ${dy}s` : `53 ${dx}s`;
    const errors: CommonError<Fraction>[] = [];
    if (!two) {
      errors.push(
        leap
          ? err(frac(1, 7), 'Allowed for only one day beyond the 52 full weeks.', '366 days are 52 weeks and 2 days, and either of the 2 extra days can be a ' + dx + '.', true)
          : err(frac(2, 7), 'Allowed two days beyond the 52 full weeks, as in a leap year.', '365 days are 52 weeks and only 1 day.', true),
        err(frac(53, days), `Divided 53 by the ${days} days of the year.`, 'The question is about which day of the week the extra days fall on, not about single days of the year.'),
        err(frac(7 - goodOne, 7), `Gave the probability of only 52 ${dx}s.`, 'That is the complement of the event asked for.'),
      );
    } else if (leap && adjacent) {
      errors.push(
        err(frac(4, 7), 'Added 2/7 and 2/7 without taking away the pair of extra days that gives both.', `The pair (${dx}, ${dy}) is counted in both, so P = 2/7 + 2/7 − 1/7 = 3/7.`, true),
        err(frac(2, 7), 'Found the probability for one of the days only.', `Either day having 53 occurrences will do.`),
        err(frac(1, 7), 'Found the probability that both days occur 53 times.', '“Or” asks for at least one of the two.'),
      );
    } else if (leap) {
      errors.push(
        err(frac(3, 7), 'Took away an overlap that cannot happen.', `The two extra days of a leap year are next to each other, so ${dx} and ${dy} cannot both occur 53 times.`, true),
        err(frac(2, 7), 'Found the probability for one of the days only.', 'Either day having 53 occurrences will do.'),
        err(frac(106, 366), 'Divided 53 by 366 for each day and added.', 'The question is about which day of the week the 2 extra days fall on.'),
      );
    } else {
      const asLeap = adjacent ? 3 : 4;
      errors.push(
        err(frac(asLeap, 7), 'Allowed two days beyond the 52 full weeks, as in a leap year.', '365 days are 52 weeks and only 1 day.', true),
        err(frac(1, 7), 'Found the probability for one of the days only.', 'Either day having 53 occurrences will do.'),
        err(frac(106, 365), 'Divided 53 by 365 for each day and added.', 'The question is about which day of the week the extra day falls on.'),
      );
    }
    const text = rng.pick([
      `A calendar year is chosen at random. Given that it is ${yearWord}, what is the probability that it has ${event}?`,
      `${person(rng)} picks ${yearWord} at random. What is the probability that the year has ${event}?`,
      `What is the probability that ${yearWord}, chosen at random, contains ${event}?`,
    ]);
    const extraText = leap ? `366 = 52 × 7 + 2, so 2 days beyond 52 full weeks; the pair of extra days is one of 7 equally likely pairs (Monday-Tuesday, …, Sunday-Monday)` : '365 = 52 × 7 + 1, so 1 day beyond 52 full weeks; it is one of the 7 days, each equally likely';
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['A year that is not a leap year has 365 days; a leap year has 366.', 'Each of the seven days of the week is equally likely to be the first day of the year.', AS_FRACTION],
      hints: ['52 full weeks give every day of the week 52 times.', leap ? 'The 2 extra days are consecutive days of the week.' : 'There is only 1 extra day.'],
      working: [
        { title: 'Extra days', text: extraText },
        { title: 'Favourable cases', text: `${good} of the 7 cases give ${event}` },
        { title: 'Probability', text: `${good}/7` },
      ],
      explanation: `Every day occurs 52 times in 52 weeks; the year has ${event} only when ${leap ? 'the pair of extra days' : 'the extra day'} includes ${two ? 'either day' : 'that day'}, which happens in ${good} of the 7 equally likely cases.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const leap = !/not a leap year/.test(t);
    const m = /53 (\w+)s(?: or 53 (\w+)s)?\?/.exec(t);
    if (!m) return false;
    const named = [m[1], m[2]].filter((d): d is string => d !== undefined).map((d) => DAYS.indexOf(d as (typeof DAYS)[number]));
    if (named.some((i) => i < 0)) return false;
    let good = 0;
    for (let start = 0; start < 7; start++) {
      const s = fiftyThree(start, leap ? 366 : 365);
      if (named.some((i) => s.has(i))) good += 1;
    }
    return showsExactly(q, FRACTION, frac(good, 7));
  },
};

// ---------------------------------------------------------------- committee chosen at random

/** Each group as [plural, singular]. */
const GROUPS: [[string, string], [string, string]][] = [
  [['chartered accountants', 'chartered accountant'], ['engineers', 'engineer']],
  [['students from Pune', 'student from Pune'], ['students from Nagpur', 'student from Nagpur']],
  [['senior officers', 'senior officer'], ['junior officers', 'junior officer']],
  [['doctors', 'doctor'], ['nurses', 'nurse']],
  [['members from Kochi', 'member from Kochi'], ['members from Madurai', 'member from Madurai']],
];

export const committeeTemplate: Template<McqQuestion> = {
  ...mcqMeta('committee-at-random', 'c1', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const [[ga, ga1], [gb, gb1]] = rng.pick(GROUPS);
    const many = (k: number, plural: string, one: string) => `${k} ${k === 1 ? one : plural}`;
    const m = rng.int(3, 7);
    const n = rng.int(3, 7);
    const N = m + n;
    const r = rng.int(2, 4);
    const all = rng.bool(0.3);
    const j = all ? r : rng.int(1, r - 1);
    if (j > m || r - j > n) return null;
    const total = choose(N, r);
    const good = choose(m, j) * choose(n, r - j);
    const answer = frac(good, total);
    const who = person(rng);
    const binom = frac(choose(r, j) * m ** j * n ** (r - j), N ** r);
    const errors: CommonError<Fraction>[] = all
      ? [
          err(frac(m ** r, N ** r), `Multiplied ${m}/${N} by itself ${r} times, as if the same person could be chosen again.`, `Once someone is chosen, fewer remain: ${m}/${N} × ${m - 1}/${N - 1} × …, which is C(${m}, ${r}) ÷ C(${N}, ${r}).`, true),
          err(frac(m, N), 'Found the chance for one member only.', `All ${r} members must be ${ga}.`),
          err(frac(choose(n, r), total), `Found the chance that all ${r} are ${gb}.`, `The question asks for all ${ga}.`),
          err(
            frac(Array.from({ length: r }, (_, i) => m - i).reduce((x, y) => x * y, 1), N ** r),
            `Reduced the number of ${ga} after each choice but not the total.`,
            `After each choice both counts fall by one: ${m}/${N} × ${m - 1}/${N - 1} × …`,
          ),
        ]
      : [
          err(binom, 'Treated each choice as independent, as if the same person could be chosen again.', 'A committee is chosen without replacement, so count selections: C(m, j) × C(n, r − j) ÷ C(N, r).', true),
          err(frac(choose(m, j), total), `Forgot to choose the ${many(r - j, gb, gb1)}.`, `Each choice of ${ga} pairs with every choice of ${gb}: multiply C(${m}, ${j}) by C(${n}, ${r - j}).`),
          err(frac(choose(m, j) + choose(n, r - j), total), 'Added the two selections instead of multiplying them.', 'Choosing from both groups together is “this and that”, so multiply the counts.'),
          err(frac(choose(m, r - j) * choose(n, j), total), `Swapped the numbers taken from the two groups.`, `The question wants ${many(j, ga, ga1)} and ${many(r - j, gb, gb1)}.`),
        ];
    const want = all ? `all ${r} members are ${ga}` : `exactly ${many(j, ga, ga1)} and ${many(r - j, gb, gb1)} are chosen`;
    const text = rng.pick([
      `A committee of ${r} is chosen at random from ${m} ${ga} and ${n} ${gb}. What is the probability that ${want}?`,
      `${who} draws lots to pick ${r} people at random from a group of ${m} ${ga} and ${n} ${gb}. Find the probability that ${want}.`,
      `From ${m} ${ga} and ${n} ${gb}, a panel of ${r} is selected at random. What is the probability that ${want}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Every selection of people is equally likely, and nobody can be chosen twice.', AS_FRACTION],
      hints: [`Total selections: C(${N}, ${r}).`, `Favourable selections: choose the ${ga} and the ${gb} separately and multiply.`],
      working: [
        { title: 'Total selections', text: `C(${N}, ${r}) = ${total}` },
        { title: 'Favourable selections', text: all ? `C(${m}, ${r}) = ${good}` : `C(${m}, ${j}) × C(${n}, ${r - j}) = ${choose(m, j)} × ${choose(n, r - j)} = ${good}` },
        { title: 'Probability', text: ratio(good, total) },
      ],
      explanation: `${good} of the ${total} equally likely selections have ${all ? `only ${ga}` : `${many(j, ga, ga1)} and ${many(r - j, gb, gb1)}`}, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const r = Number(/(?:committee|panel) of (\d+)|pick (\d+) people/.exec(t)?.slice(1).find((x) => x !== undefined));
    // The groups appear as 'from m A and n B' (or 'From m A and n B').
    const g = /[Ff]rom (?:a group of )?(\d+) ([A-Za-z ]+?) and (\d+) ([A-Za-z ]+?)[.,]/.exec(t);
    if (!g || !Number.isFinite(r)) return false;
    const m = Number(g[1]);
    const n = Number(g[3]);
    const exactly = /exactly (\d+) /.exec(t);
    const j = exactly ? Number(exactly[1]) : r;
    const picks = subsets(m + n, r);
    return showsExactly(q, FRACTION, share(picks, (s) => s.filter((i) => i < m).length === j));
  },
};

// ---------------------------------------------------------------- seating at random

export const seatingTemplate: Template<McqQuestion> = {
  ...mcqMeta('seated-together', 'c1', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 9);
    const [a, b] = people(rng, 2) as [string, string];
    const variant = rng.pick(['row-together', 'row-apart', 'round-together'] as const);
    const round = variant === 'round-together';
    const together = round ? frac(2, n - 1) : frac(2, n);
    const answer = variant === 'row-apart' ? frac(n - 2, n) : together;
    let errors: CommonError<Fraction>[];
    if (variant === 'row-together') {
      errors = [
        err(frac(1, n), `Forgot that ${a} and ${b} can sit side by side in either order.`, `Treat the pair as one block: (${n} − 1)! × 2 arrangements out of ${n}!, which is 2/${n}.`, true),
        err(frac(2, n - 1), 'Used the count for a round table.', 'In a row the end chairs have only one neighbour; the round-table count does not apply.'),
        err(frac(n - 2, n), 'Found the probability that they do not sit together.', 'That is the complement of the event asked for.'),
        err(frac(1, n - 1), `Took ${b}’s chair as one of ${n - 1} with only one next to ${a}.`, `A chair in the middle of the row has two neighbours.`),
      ];
    } else if (variant === 'row-apart') {
      errors = [
        err(frac(2, n), 'Found the probability that they sit together.', 'The question asks for them not to sit next to each other: 1 − 2/' + n + '.', true),
        err(frac(n - 1, n), `Took the chance of sitting together as 1/${n}, forgetting the two orders.`, `Together has probability 2/${n}, so apart is 1 − 2/${n}.`),
        err(frac(n - 3, n - 1), 'Used the count for a round table.', `In a row, together has probability 2/${n}.`),
        err(frac(n - 2, n - 1), `Took ${b}’s chair as one of ${n - 1} with only one next to ${a}, so together as 1/${n - 1}.`, `A chair in the middle of the row has two neighbours; together has probability 2/${n}.`),
      ];
    } else {
      errors = [
        err(frac(2, n), 'Counted the arrangements as for a row.', `At a round table fix ${a}’s seat; ${b} then has ${n - 1} equally likely seats, 2 of them next to ${a}.`, true),
        err(frac(1, n - 1), `Counted only one seat next to ${a}.`, `${a} has a neighbour on each side.`),
        err(frac(n - 3, n - 1), 'Found the probability that they do not sit together.', 'That is the complement of the event asked for.'),
        err(frac(2, n - 2), `Left ${a} and ${b} both out of the seats ${b} could take.`, `With ${a} seated, ${b} can take any of the other ${n - 1} seats.`),
      ];
    }
    const place = round ? `around a round table with ${n} seats` : `in a row of ${n} chairs`;
    const want = variant === 'row-apart' ? `${a} and ${b} do not sit next to each other` : `${a} and ${b} sit next to each other`;
    const text = rng.pick([
      `A group of ${n} friends, including ${a} and ${b}, sit down at random ${place}. What is the probability that ${want}?`,
      `At a meeting, ${n} people, among them ${a} and ${b}, take their seats at random ${place}. Find the probability that ${want}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Every seating arrangement is equally likely.', AS_FRACTION],
      hints: round ? [`At a round table only the order around the table matters: fix ${a}’s seat first.`] : ['Treat the two as one block, then remember the block can be in two orders.', `Total arrangements: ${n}!.`],
      working: round
        ? [
            { title: 'Seats for ' + b, text: `With ${a} seated, ${b} has ${n - 1} equally likely seats, 2 of them beside ${a}.` },
            { title: 'Probability', text: ratio(2, n - 1) },
          ]
        : [
            { title: 'Together', text: `Treat the pair as one block: 2 × ${n - 1}! arrangements out of ${n}!, which is ${ratio(2, n)}.` },
            { title: 'Probability', text: variant === 'row-apart' ? `1 − 2/${n} = ${answer.toString()}` : ratio(2, n) },
          ],
      explanation: round
        ? `Fixing ${a}’s seat, 2 of the ${n - 1} seats left for ${b} are beside ${a}, so the probability is ${answer.toString()}.`
        : `Sitting together has probability 2 × (${n} − 1)! ÷ ${n}! = 2/${n}; the answer is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const n = Number(/of (\d+) friends|, (\d+) people/.exec(t)?.slice(1).find((x) => x !== undefined));
    if (!Number.isFinite(n)) return false;
    const round = /round table/.test(t);
    const apart = /do not sit/.test(t);
    let pairs = 0;
    let next = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        pairs += 1;
        const gap = Math.abs(i - j);
        const beside = round ? gap === 1 || gap === n - 1 : gap === 1;
        if (beside !== apart) next += 1;
      }
    }
    return showsExactly(q, FRACTION, frac(next, pairs));
  },
};

/** Exposed for tests. */
export const _internal = { sumWays, unorderedWays, fiftyThree, CARD_EVENTS };
