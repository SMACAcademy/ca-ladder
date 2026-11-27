/**
 * Q22 multiplication theorem and conditional probability (c3): two balls without replacement, the
 * formula P(A | B), a two-way staff table, two cards without replacement, two dice given their total,
 * three balls without replacement and the colour of a second ball. Each verify lists the ordered
 * draws (or the cells of a table, or a notional group of 100) and counts.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  AS_FRACTION,
  AT_RANDOM,
  FAIR_DICE,
  FRACTION,
  NO_REPLACEMENT,
  PACK,
  SHUFFLED,
  balls,
  capital,
  deck,
  dicePairs,
  err,
  frac,
  fractionMcq,
  mcqMeta,
  orderedDraws,
  person,
  ratio,
  share,
  showsExactly,
  withRetries,
  type Card,
  type McqBody,
} from './Q22.shared';

const COLOURS = ['red', 'white', 'blue', 'green', 'black', 'yellow'] as const;

/** Colour counts written 'r red, w white and b blue balls' or 'r red and w white balls'. */
function bagIn(text: string): string[] | null {
  const three = /(\d+) (\w+), (\d+) (\w+) and (\d+) (\w+) balls/.exec(text);
  if (three) {
    return balls([
      [three[2] ?? '', Number(three[1])],
      [three[4] ?? '', Number(three[3])],
      [three[6] ?? '', Number(three[5])],
    ]);
  }
  const two = /(\d+) (\w+) and (\d+) (\w+) balls/.exec(text);
  if (!two) return null;
  return balls([
    [two[2] ?? '', Number(two[1])],
    [two[4] ?? '', Number(two[3])],
  ]);
}

// ---------------------------------------------------------------- two balls without replacement

export const drawTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-balls-no-replacement', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [cx, cy] = rng.shuffle(COLOURS) as [string, string];
    const x = rng.int(3, 8);
    const y = rng.int(2, 8);
    const n = x + y;
    const mixed = rng.bool(0.4);
    const pairs = n * (n - 1);
    const answer = mixed ? frac(2 * x * y, pairs) : frac(x * (x - 1), pairs);
    const errors: CommonError<Fraction>[] = mixed
      ? [
          err(frac(x * y, pairs), `Counted only ${cx} first and ${cy} second.`, `${capital(cy)} first and ${cx} second is also one of each: double it.`, true),
          err(frac(2 * x * y, n * n), 'Treated the draws as if the first ball were put back.', `After the first draw only ${n - 1} balls are left.`),
          err(frac(x * (x - 1), pairs), `Found the probability that both are ${cx}.`, 'One of each colour is asked for.'),
          err(frac(x * y, n * n), 'Put the first ball back and counted only one order.', `The first ball is kept out, and the two colours can come in either order.`),
        ]
      : [
          err(frac(x * x, n * n), 'Treated the draws as if the first ball were put back.', `The first ${cx} ball is kept out, so the second draw is from ${x - 1} ${cx} balls among ${n - 1}.`, true),
          err(frac(x, n), 'Found the chance for the first draw only.', 'Both draws must give the colour: multiply the two chances.'),
          err(frac(x - 1, n - 1), 'Found the chance for the second draw only.', `The first draw must be ${cx} too: multiply by ${x}/${n}.`),
          err(frac(2 * x * y, pairs), 'Found the probability of one of each colour.', `Both balls must be ${cx}.`),
        ];
    const want = mixed ? `one ball is ${cx} and the other ${cy}` : `both balls are ${cx}`;
    const text = rng.pick([
      `A bag has ${x} ${cx} and ${y} ${cy} balls. ${who} draws two balls one after the other, without putting the first back. What is the probability that ${want}?`,
      `${who} takes two balls, one at a time and without replacement, from a box of ${x} ${cx} and ${y} ${cy} balls. Find the probability that ${want}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [AT_RANDOM, NO_REPLACEMENT, AS_FRACTION],
      hints: ['P(A and B) = P(A) × P(B | A): the second chance is worked out after the first ball is gone.', mixed ? 'The two colours can come in either order.' : `After one ${cx} ball is out, ${x - 1} ${cx} balls remain among ${n - 1}.`],
      working: mixed
        ? [
            { title: `${capital(cx)} then ${cy}`, text: `${x}/${n} × ${y}/${n - 1} = ${frac(x * y, pairs).toString()}` },
            { title: 'Either order', text: `2 × ${frac(x * y, pairs).toString()} = ${answer.toString()}` },
          ]
        : [{ title: 'Multiplication theorem', text: `${x}/${n} × ${x - 1}/${n - 1} = ${answer.toString()}` }],
      explanation: `By the multiplication theorem the probability that ${want} is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const bag = bagIn(q.prompt.text);
    const mixed = /one ball is (\w+) and the other (\w+)/.exec(q.prompt.text);
    const both = /both balls are (\w+)/.exec(q.prompt.text);
    if (!bag || (!mixed && !both)) return false;
    const draws = orderedDraws(bag, 2);
    const hit = mixed
      ? share(draws, ([u, v]) => (u === mixed[1] && v === mixed[2]) || (u === mixed[2] && v === mixed[1]))
      : share(draws, ([u, v]) => u === both?.[1] && v === both?.[1]);
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- P(A | B) from the formula

const EVENT_PAIRS: { A: string; B: string; a: string; b: string; unit: string }[] = [
  { A: 'C', B: 'S', a: 'the customer buys a phone cover', b: 'the customer buys a screen guard', unit: 'customer of a mobile shop' },
  { A: 'M', B: 'E', a: 'the student passes Mathematics', b: 'the student passes Economics', unit: 'student of a class' },
  { A: 'L', B: 'R', a: 'the office bus is late', b: 'it rains that morning', unit: 'working day' },
  { A: 'U', B: 'D', a: 'the customer pays by UPI', b: 'the customer buys diesel', unit: 'customer at a petrol pump' },
  { A: 'G', B: 'T', a: 'the guest orders a dessert', b: 'the guest orders tea', unit: 'guest at a restaurant' },
];

export const conditionalFormulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('conditional-formula', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ev = rng.pick(EVENT_PAIRS);
    const a = rng.step(20, 70, 5);
    const b = rng.step(20, 70, 5);
    const c = rng.step(5, Math.min(a, b) - 5, 5);
    if (a === b || a + b - c > 100) return null;
    const givenB = rng.bool();
    const [X, Y, px, py] = givenB ? [ev.A, ev.B, a, b] : [ev.B, ev.A, b, a];
    const answer = frac(c, py);
    const p = (h: number) => (h / 100).toFixed(2);
    const errors: CommonError<Fraction>[] = [
      err(frac(c, px), `Divided by P(${X}) instead of P(${Y}).`, `The condition is ${Y}, so divide by P(${Y}): P(${X} | ${Y}) = P(${X} ∩ ${Y}) ÷ P(${Y}).`, true),
      err(frac(c, 100), `Gave P(${X} ∩ ${Y}).`, `The joint probability must be divided by the probability of the condition, ${Y}.`),
      err(frac(px, 100), `Gave P(${X}) and ignored the condition.`, `That would be right only if ${X} and ${Y} were independent; here P(${X} ∩ ${Y}) ≠ P(${X}) × P(${Y}).`),
      err(frac(c, a + b - c), `Divided by P(${ev.A} ∪ ${ev.B}).`, `Given ${Y}, only the cases in ${Y} remain: divide by P(${Y}).`),
    ];
    const [xText, yText] = givenB ? [ev.a, ev.b] : [ev.b, ev.a];
    const text = `For a ${ev.unit} picked at random, ${ev.A} is the event that ${ev.a} and ${ev.B} the event that ${ev.b}. P(${ev.A}) = ${p(a)}, P(${ev.B}) = ${p(b)} and P(${ev.A} ∩ ${ev.B}) = ${p(c)}. Find P(${X} | ${Y}), the probability that ${xText}, given that ${yText}.`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [AS_FRACTION],
      hints: [`P(${X} | ${Y}) = P(${X} ∩ ${Y}) ÷ P(${Y}).`, `The event after the bar, ${Y}, is the condition.`],
      working: [{ title: 'Conditional probability', text: `P(${X} | ${Y}) = ${p(c)} ÷ ${p(py)} = ${ratio(c, py)}` }],
      explanation: `Given ${Y}, only the ${p(py)} of cases in ${Y} remain, and ${p(c)} of them are also in ${X}: ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /P\((\w)\) = ([\d.]+), P\((\w)\) = ([\d.]+) and P\(\w ∩ \w\) = ([\d.]+)\. Find P\((\w) \| (\w)\)/.exec(t);
    if (!m) return false;
    const h = (s: string | undefined) => Math.round(Number(s) * 100);
    const shares: Record<string, number> = { [m[1] ?? '']: h(m[2]), [m[3] ?? '']: h(m[4]) };
    const both = h(m[5]);
    const first = m[1] ?? '';
    // A notional 100 cases: the first `both` are in both events, then the rest of each event.
    const inFirst = (i: number) => i < (shares[first] ?? 0);
    const inSecond = (i: number) => i < both || (i >= (shares[first] ?? 0) && i < (shares[first] ?? 0) + (shares[m[3] ?? ''] ?? 0) - both);
    const cases = Array.from({ length: 100 }, (_, i) => ({ [first]: inFirst(i), [m[3] ?? '']: inSecond(i) }));
    const given = cases.filter((x) => x[m[7] ?? ''] === true);
    return showsExactly(q, FRACTION, share(given, (x) => x[m[6] ?? ''] === true));
  },
};

// ---------------------------------------------------------------- two-way table

const FIRMS = ['Kaveri Traders', 'Noor Textiles', 'Balaji Electricals', 'Ganga Fabrics', 'Sunrise Mobiles', 'Patel Agencies'];
const DEPARTMENTS = ['Sales', 'Accounts', 'Production', 'Purchase', 'Stores'];

export const conditionalTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('conditional-two-way-table', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const depts = rng.shuffle(DEPARTMENTS).slice(0, 3);
    const grads = depts.map(() => rng.int(4, 30));
    const others = depts.map(() => rng.int(4, 30));
    const k = rng.int(0, 2);
    const dept = depts[k] as string;
    const g = grads[k] as number;
    const o = others[k] as number;
    const row = g + o;
    const col = grads.reduce((s, x) => s + x, 0);
    const total = col + others.reduce((s, x) => s + x, 0);
    const askGrad = rng.bool();
    const answer = askGrad ? frac(g, row) : frac(g, col);
    const errors: CommonError<Fraction>[] = askGrad
      ? [
          err(frac(g, col), `Divided by all the graduates instead of by the ${dept} staff.`, `Given that the employee works in ${dept}, only the ${row} ${dept} staff remain.`, true),
          err(frac(g, total), `Gave the probability of being a graduate in ${dept}.`, `The condition cuts the sample space to the ${row} ${dept} staff.`),
          err(frac(col, total), 'Gave the probability of being a graduate and ignored the condition.', `Only the ${dept} staff count once the department is known.`),
          err(frac(o, row), `Found the share of ${dept} staff who are not graduates.`, 'The question asks about graduates.'),
        ]
      : [
          err(frac(g, row), `Divided by the ${dept} staff instead of by all the graduates.`, `Given that the employee is a graduate, only the ${col} graduates remain.`, true),
          err(frac(g, total), `Gave the probability of being a graduate in ${dept}.`, `The condition cuts the sample space to the ${col} graduates.`),
          err(frac(row, total), `Gave the probability of working in ${dept} and ignored the condition.`, 'Only the graduates count once the qualification is known.'),
          err(frac(col - g, col), `Found the share of graduates who are not in ${dept}.`, `The question asks about ${dept}.`),
        ];
    const question = askGrad
      ? `Given that the employee works in ${dept}, what is the probability that the employee is a graduate?`
      : `Given that the employee is a graduate, what is the probability that the employee works in ${dept}?`;
    const text = rng.pick([
      `The staff of ${firm} are classified below by department and qualification. One employee is picked at random. ${question}`,
      `${person(rng)} prepares the table below of the employees of ${firm}. An employee is chosen at random. ${question}`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text, [table(['Department', 'Graduate', 'Not a graduate'], depts.map((d, i) => [d, String(grads[i]), String(others[i])]))]),
      conventions: ['Every employee is equally likely to be picked.', AS_FRACTION],
      hints: ['The condition cuts the sample space down to the people it describes.', askGrad ? `Count the ${dept} staff, then the graduates among them.` : `Count all the graduates, then those in ${dept}.`],
      working: [
        { title: 'Reduced sample space', text: askGrad ? `${dept}: ${g} + ${o} = ${row} employees` : `Graduates: ${grads.join(' + ')} = ${col}` },
        { title: 'Probability', text: ratio(g, askGrad ? row : col) },
      ],
      explanation: `Once the condition is known, only ${askGrad ? `the ${row} ${dept} staff` : `the ${col} graduates`} remain, and ${g} of them fit: ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const staff = rows.flatMap((r) => [
      ...Array.from({ length: Number(r[1]) }, () => ({ dept: r[0], grad: true })),
      ...Array.from({ length: Number(r[2]) }, () => ({ dept: r[0], grad: false })),
    ]);
    const m = /Given that the employee (works in (\w+)|is a graduate), what is the probability that the employee (is a graduate|works in (\w+))\?/.exec(q.prompt.text);
    if (!m || staff.length === 0) return false;
    const dept = m[2] ?? m[4];
    const given = m[2] !== undefined ? staff.filter((s) => s.dept === dept) : staff.filter((s) => s.grad);
    const hit = m[2] !== undefined ? share(given, (s) => s.grad) : share(given, (s) => s.dept === dept);
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- two cards without replacement

interface CardPair {
  want: string;
  first: (c: Card) => boolean;
  second: (c: Card) => boolean;
  /** Counts of cards for the first and second draw (before any is removed) and whether they overlap. */
  n1: number;
  n2: number;
  same: boolean;
  eitherOrder: boolean;
}

const rankIs = (r: number) => (c: Card) => c.rank === r;
const suitIs = (s: string) => (c: Card) => c.suit === s;

const CARD_PAIRS: CardPair[] = [
  { want: 'both cards are aces', first: rankIs(1), second: rankIs(1), n1: 4, n2: 4, same: true, eitherOrder: false },
  { want: 'both cards are kings', first: rankIs(13), second: rankIs(13), n1: 4, n2: 4, same: true, eitherOrder: false },
  { want: 'both cards are hearts', first: suitIs('hearts'), second: suitIs('hearts'), n1: 13, n2: 13, same: true, eitherOrder: false },
  { want: 'both cards are spades', first: suitIs('spades'), second: suitIs('spades'), n1: 13, n2: 13, same: true, eitherOrder: false },
  { want: 'the first card is a king and the second a queen', first: rankIs(13), second: rankIs(12), n1: 4, n2: 4, same: false, eitherOrder: false },
  { want: 'the first card is a heart and the second a club', first: suitIs('hearts'), second: suitIs('clubs'), n1: 13, n2: 13, same: false, eitherOrder: false },
  { want: 'one card is a jack and the other an ace', first: rankIs(11), second: rankIs(1), n1: 4, n2: 4, same: false, eitherOrder: true },
];

export const cardsTwoDrawTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-cards-no-replacement', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const cp = rng.pick(CARD_PAIRS);
    const second = cp.same ? cp.n2 - 1 : cp.n2;
    const order = cp.eitherOrder ? 2 : 1;
    const answer = frac(order * cp.n1 * second, 52 * 51);
    const errors: CommonError<Fraction>[] = [
      err(frac(order * cp.n1 * cp.n2, 52 * 52), 'Treated the draws as if the first card were put back.', 'The first card is not replaced, so the second draw is from 51 cards.', true),
      err(frac(cp.n1, 52), 'Found the chance for the first draw only.', 'Both draws must succeed: multiply the two chances.'),
      cp.eitherOrder
        ? err(frac(cp.n1 * second, 52 * 51), 'Counted only one order of the two cards.', 'The ace can come first or second.')
        : cp.same
          ? err(frac(cp.n1 * cp.n2, 52 * 51), 'Did not reduce the count of favourable cards for the second draw.', `One of the ${cp.n1} has already been drawn, so ${cp.n1 - 1} remain.`)
          : err(frac(2 * cp.n1 * second, 52 * 51), 'Allowed the two cards in either order.', 'The order is fixed by the question.'),
      err(frac(51 * cp.n1 + 52 * second, 52 * 51), 'Added the two chances instead of multiplying them.', '“And” in sequence means multiply: P(first) × P(second | first).'),
    ];
    const text = rng.pick([
      `${who} draws two cards one after the other from a pack of 52, without putting the first back. What is the probability that ${cp.want}?`,
      `Two cards are taken, one at a time and without replacement, from a well-shuffled pack of 52 by ${who}. Find the probability that ${cp.want}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [PACK, SHUFFLED, 'The first card is not put back before the second is drawn.', AS_FRACTION],
      hints: ['P(first and second) = P(first) × P(second | first).', 'After the first draw, 51 cards remain.'],
      working: [
        { title: 'Multiplication theorem', text: `${cp.n1}/52 × ${second}/51${cp.eitherOrder ? ' × 2 orders' : ''} = ${answer.toString()}` },
      ],
      explanation: `The second chance is worked out from the 51 cards left: the probability that ${cp.want} is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const cp = CARD_PAIRS.find((x) => q.prompt.text.includes(`that ${x.want}`));
    if (!cp) return false;
    const cards = deck();
    let pairs = 0;
    let hits = 0;
    cards.forEach((u, i) =>
      cards.forEach((v, j) => {
        if (i === j) return;
        pairs += 1;
        if ((cp.first(u) && cp.second(v)) || (cp.eitherOrder && cp.first(v) && cp.second(u))) hits += 1;
      }),
    );
    return showsExactly(q, FRACTION, frac(hits, pairs));
  },
};

// ---------------------------------------------------------------- two dice given the total

const ways = (s: number) => 6 - Math.abs(s - 7);
const unordered = (s: number) => {
  let w = 0;
  for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) if (a + b === s) w += 1;
  return w;
};

export const diceGivenTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('dice-given-total', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const doublet = rng.bool(0.45);
    const s = doublet ? rng.pick([4, 6, 8, 10]) : rng.int(4, 10);
    const d = rng.int(1, 6);
    const other = s - d;
    if (!doublet && (other < 1 || other > 6)) return null;
    const hits = doublet ? 1 : d === other ? 1 : 2;
    const answer = frac(hits, ways(s));
    const unconditional = doublet ? frac(6, 36) : frac(11, 36);
    /** Smallest face in a pair with this total, for an example of two orders. */
    const low = Math.max(1, s - 6);
    const errors: CommonError<Fraction>[] = [
      err(unconditional, 'Ignored the information about the total.', `Once the total is known to be ${s}, only the ${ways(s)} results with that total remain.`, true),
      err(frac(hits, 36), 'Divided by all 36 results.', `The condition cuts the sample space to the ${ways(s)} results with total ${s}.`),
      err(frac(1, unordered(s)), `Counted unordered pairs, so only ${unordered(s)} results with total ${s}.`, `Ordered results are the equally likely ones: (${low}, ${s - low}) and (${s - low}, ${low}) are different.`),
      err(frac(ways(s) - hits, ways(s)), 'Found the probability that the event does not happen.', 'That is the complement within the reduced sample space.'),
    ];
    const event = doublet ? 'the throw is a doublet (both dice show the same number)' : `at least one die shows ${d}`;
    const text = rng.pick([
      `${who} throws two fair dice and is told only that the total is ${s}. What is the probability that ${event}?`,
      `Two fair dice are rolled, and the total of the numbers shown is ${s}. Given this, find the probability that ${event}.`,
    ]);
    const listed = dicePairs().filter(([a, b]) => a + b === s).map(([a, b]) => `(${a}, ${b})`).join(', ');
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [FAIR_DICE, AS_FRACTION],
      hints: [`List the ordered results with total ${s}: they form the reduced sample space.`, 'P(E | total) = results with E and that total ÷ results with that total.'],
      working: [
        { title: `Total ${s}`, text: `${listed}: ${ways(s)} results` },
        { title: 'Favourable', text: `${hits} of them; probability ${ratio(hits, ways(s))}` },
      ],
      explanation: `Given the total, the sample space shrinks to ${ways(s)} equally likely results, of which ${hits} ${hits === 1 ? 'fits' : 'fit'}: ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const s = Number(/total (?:is|of the numbers shown is) (\d+)/.exec(t)?.[1]);
    if (!Number.isFinite(s)) return false;
    const given = dicePairs().filter(([a, b]) => a + b === s);
    const d = /at least one die shows (\d)/.exec(t);
    const hit = d ? share(given, ([a, b]) => a === Number(d[1]) || b === Number(d[1])) : share(given, ([a, b]) => a === b);
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- three balls without replacement

export const drawThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-balls-no-replacement', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [c1, c2, c3] = rng.shuffle(COLOURS) as [string, string, string];
    const [x, y, z] = [rng.int(3, 7), rng.int(3, 7), rng.int(3, 7)];
    const n = x + y + z;
    const triples = n * (n - 1) * (n - 2);
    const fall = (k: number) => k * (k - 1) * (k - 2);
    const oneEach = rng.bool();
    const answer = oneEach ? frac(6 * x * y * z, triples) : frac(fall(x) + fall(y) + fall(z), triples);
    const errors: CommonError<Fraction>[] = oneEach
      ? [
          err(frac(x * y * z, triples), 'Counted only one order of the three colours.', 'The three colours can come in 3! = 6 orders.', true),
          err(frac(6 * x * y * z, n ** 3), 'Treated the draws as if each ball were put back.', `Each ball drawn is kept out, so the totals fall to ${n - 1} and ${n - 2}.`),
          err(frac(3 * x * y * z, triples), 'Counted 3 orders instead of 6.', 'Three different colours can be arranged in 3 × 2 × 1 = 6 orders.'),
          err(frac(fall(x) + fall(y) + fall(z), triples), 'Found the probability that all three are the same colour.', 'One of each colour is asked for.'),
        ]
      : [
          err(frac(x ** 3 + y ** 3 + z ** 3, n ** 3), 'Treated the draws as if each ball were put back.', 'Each ball drawn is kept out, so both the colour count and the total fall by one each time.', true),
          err(frac(Math.max(fall(x), fall(y), fall(z)), triples), 'Counted only the colour with the most balls.', 'All three of any one colour will do: add the three cases.'),
          err(frac(1, 9), 'Treated the three colours as equally likely.', 'The colours have different numbers of balls, so count balls.'),
          err(frac(6 * x * y * z, triples), 'Found the probability of one of each colour.', 'All three must be the same colour.'),
        ];
    const want = oneEach ? 'the three balls are all of different colours' : 'all three balls are of the same colour';
    const text = rng.pick([
      `A bag has ${x} ${c1}, ${y} ${c2} and ${z} ${c3} balls. ${who} draws three balls one after another without putting any back. What is the probability that ${want}?`,
      `${who} takes three balls at random, one at a time and without replacement, from a box of ${x} ${c1}, ${y} ${c2} and ${z} ${c3} balls. Find the probability that ${want}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [AT_RANDOM, 'No ball drawn is put back.', AS_FRACTION],
      hints: ['Multiply the chances draw by draw, reducing the counts each time.', oneEach ? 'Work out one order of the colours, then multiply by the number of orders.' : 'Add the cases for each colour.'],
      working: oneEach
        ? [
            { title: 'One order', text: `${x}/${n} × ${y}/${n - 1} × ${z}/${n - 2} = ${frac(x * y * z, triples).toString()}` },
            { title: 'All orders', text: `× 3! = 6 gives ${answer.toString()}` },
          ]
        : [
            { title: 'Each colour', text: `${c1}: ${x}·${x - 1}·${x - 2}; ${c2}: ${y}·${y - 1}·${y - 2}; ${c3}: ${z}·${z - 1}·${z - 2}, each over ${n}·${n - 1}·${n - 2}` },
            { title: 'Add', text: `(${fall(x)} + ${fall(y)} + ${fall(z)})/${triples} = ${ratio(fall(x) + fall(y) + fall(z), triples)}` },
          ],
      explanation: `By the multiplication theorem draw by draw, the probability that ${want} is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const bag = bagIn(q.prompt.text);
    if (!bag) return false;
    const draws = orderedDraws(bag, 3);
    const different = /all of different colours/.test(q.prompt.text);
    const hit = share(draws, ([u, v, w]) => (different ? u !== v && v !== w && u !== w : u === v && v === w));
    return showsExactly(q, FRACTION, hit);
  },
};

// ---------------------------------------------------------------- the second ball

export const secondBallTemplate: Template<McqQuestion> = {
  ...mcqMeta('second-ball-colour', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [cx, cy] = rng.shuffle(COLOURS) as [string, string];
    const x = rng.int(3, 9);
    const y = rng.int(3, 9);
    if (x === y) return null;
    const n = x + y;
    const seen = rng.bool();
    const answer = seen ? frac(x, n - 1) : frac(x, n);
    const errors: CommonError<Fraction>[] = seen
      ? [
          err(frac(x, n), `Ignored the news that the first ball was ${cy}.`, `With one ${cy} ball gone, ${x} ${cx} balls remain among ${n - 1}.`, true),
          err(frac(x - 1, n - 1), `Took a ${cx} ball out instead of a ${cy} one.`, `The first ball was ${cy}, so all ${x} ${cx} balls are still there.`),
          err(frac(y * x, n * (n - 1)), `Found the probability that the first is ${cy} and the second ${cx}.`, `The first ball is known to be ${cy}; that is the condition, so divide by its probability.`),
          err(frac(x, n - 2), 'Took two balls away from the total.', 'Only one ball has been drawn.'),
        ]
      : [
          err(frac(x - 1, n - 1), `Assumed the first ball was ${cx}.`, `The first ball is unseen. P = ${x}/${n} × ${x - 1}/${n - 1} + ${y}/${n} × ${x}/${n - 1}, which simplifies to ${x}/${n}.`, true),
          err(frac(x, n - 1), `Assumed the first ball was ${cy}.`, 'The first ball could be either colour; weight both cases.'),
          err(frac(x * (x - 1), n * (n - 1)), `Found the probability that both balls are ${cx}.`, `Only the second ball has to be ${cx}.`),
          err(frac(y, n), `Gave the probability of ${cy}.`, `The question asks about ${cx}.`),
        ];
    const setup = `A bag has ${x} ${cx} and ${y} ${cy} balls. ${who} draws one ball and sets it aside`;
    const text = seen
      ? `${setup}; it is ${cy}. A second ball is then drawn from the rest. What is the probability that the second ball is ${cx}?`
      : `${setup} without looking at it. A second ball is then drawn from the rest. What is the probability that the second ball is ${cx}?`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [AT_RANDOM, NO_REPLACEMENT, AS_FRACTION],
      hints: seen
        ? [`Remove the ${cy} ball and count again.`]
        : ['The first ball could be either colour: add P(first is each colour) × P(second is ' + cx + ' | that).', 'Without any information, every ball is equally likely to be the second one drawn.'],
      working: seen
        ? [{ title: 'Reduced bag', text: `${x} ${cx} and ${y - 1} ${cy}: P = ${x}/${n - 1}` }]
        : [
            { title: 'Two cases', text: `${x}/${n} × ${x - 1}/${n - 1} + ${y}/${n} × ${x}/${n - 1}` },
            { title: 'Simplify', text: `${x}(${x - 1} + ${y})/(${n} × ${n - 1}) = ${ratio(x, n)}` },
          ],
      explanation: seen
        ? `Knowing the first ball was ${cy} leaves ${x} ${cx} balls among ${n - 1}: ${answer.toString()}.`
        : `With the first ball unseen, the second ball is just as likely to be any of the ${n} balls, so the probability is ${ratio(x, n)}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const bag = bagIn(t);
    const want = /second ball is (\w+)\?/.exec(t)?.[1];
    if (!bag || want === undefined) return false;
    const seen = /; it is (\w+)\./.exec(t)?.[1];
    const draws = orderedDraws(bag, 2).filter(([u]) => seen === undefined || u === seen);
    return showsExactly(q, FRACTION, share(draws, ([, v]) => v === want));
  },
};
