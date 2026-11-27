/**
 * E04 consumer surplus (c5): one purchase, the units bought at a price, surplus from a worth
 * schedule, surplus as a triangle on a straight-line demand curve, the change when price falls, and
 * the uses and limits of the idea. A unit worth exactly the price adds no surplus, so stopping one
 * unit early never appears as a slip where it would tie with the answer.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  BUY_RULE,
  GOODS,
  LINEAR,
  ONE_PRICE,
  RUPEE_FIGURE,
  WORTH_MEANS,
  amountsIn,
  answerIs,
  columnOf,
  count,
  err,
  figureMcq,
  mcqMeta,
  person,
  qty,
  rupees,
  shows,
  sumTo,
  surplusAt,
  textMcq,
  unitsAt,
  withRetries,
  wordTemplate,
  worthFrom,
  type McqBody,
} from './E04.shared';

const at = <T,>(xs: readonly T[], i: number) => xs[i] as T;

const worthTable = (worth: readonly number[]) => table(['Unit', 'Worth of that unit'], worth.map((w, i) => [String(i + 1), rupees(w)]));

const ONE_PURCHASES: readonly { what: string; low: number; high: number; step: number }[] = [
  { what: 'a pair of sandals', low: 400, high: 900, step: 50 },
  { what: 'a school bag', low: 500, high: 1200, step: 50 },
  { what: 'a table fan', low: 1200, high: 2600, step: 100 },
  { what: 'a wrist watch', low: 800, high: 2000, step: 100 },
  { what: 'a concert ticket', low: 300, high: 800, step: 50 },
];

export const onePurchaseTemplate: Template<McqQuestion> = {
  ...mcqMeta('surplus-on-one-purchase', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const item = rng.pick(ONE_PURCHASES);
    const paid = rng.step(item.low, item.high, item.step);
    const gain = rng.step(item.step, item.step * 8, item.step);
    const ready = paid + gain;
    return figureMcq(rng, {
      prompt: rich(`${person(rng)} is ready to pay up to ${rupees(ready)} for ${item.what} rather than go without it, and buys it for ${rupees(paid)}. What is the consumer surplus on this purchase?`),
      conventions: [],
      hints: ['Consumer surplus = what the consumer is ready to pay − what the consumer actually pays.'],
      working: [{ title: 'Surplus', text: `${rupees(ready)} − ${rupees(paid)} = ${rupees(gain)}` }],
      explanation: `The consumer was ready to pay ${rupees(gain)} more than the price actually paid.`,
      answer: gain,
      errors: [
        err(ready, 'Gave what the consumer was ready to pay.', 'The price actually paid has to come off.', true),
        err(paid, 'Gave the price paid.', 'The surplus is the excess over the price, not the price.'),
        err(ready + paid, 'Added the two amounts.', 'The surplus is the difference between them.'),
        err(gain / 2, 'Halved the difference, as for the triangle under a demand curve.', 'The half is for the triangle between a straight-line demand curve and the price line; one purchase has no triangle, so the whole difference is the surplus.'),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const [ready, paid] = amountsIn(q.prompt.text) as [number, number];
    return shows(q, ready - paid);
  },
};

export const unitsBoughtTemplate: Template<McqQuestion> = {
  ...mcqMeta('units-bought-at-a-price', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const n = rng.int(2, 4);
    const worth = worthFrom(rng, 6, rng.pick([20, 30, 40]), 10);
    const price = at(worth, n) + 5;
    return textMcq(rng, {
      prompt: rich(`The table gives what each successive ${good.one} is worth to ${person(rng)}. The market price is ${rupees(price)}. How many units are bought?`, [worthTable(worth)]),
      conventions: [WORTH_MEANS, BUY_RULE, ONE_PRICE],
      hints: ['Compare each unit’s worth with the price.', 'Stop at the first unit worth less than the price.'],
      working: [
        { title: `Unit ${n}`, text: `Worth ${rupees(at(worth, n - 1))}, above the price of ${rupees(price)}: bought.` },
        { title: `Unit ${n + 1}`, text: `Worth ${rupees(at(worth, n))}, below the price: not bought.` },
      ],
      explanation: `Units up to ${n} are worth more than the price, and the next is worth less.`,
      correct: qty(n, good),
      errors: [
        err(qty(n + 1, good), 'Bought one unit past the price.', `Unit ${n + 1} is worth less than the price, so buying it would be a loss.`, true),
        err(qty(n - 1, good), 'Stopped one unit early.', `Unit ${n} is still worth more than the price.`),
        err(qty(6, good), 'Bought every unit listed.', 'A unit worth less than the price is not bought.'),
      ],
    });
  }),
  verify(q) {
    const worth = columnOf(q, 1);
    const price = at(amountsIn(q.prompt.text), 0);
    const n = unitsAt(worth, price);
    const good = GOODS.find((g) => q.prompt.text.includes(`successive ${g.one} is worth`));
    return good !== undefined && answerIs(q, qty(n, good));
  },
};

export const surplusFromTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('surplus-from-a-worth-schedule', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const worth = worthFrom(rng, 6, rng.pick([10, 20, 30]), 5);
    const n = rng.int(3, 5);
    const price = at(worth, n - 1);
    const ans = surplusAt(worth, price);
    const total = sumTo(worth, n);
    return figureMcq(rng, {
      prompt: rich(`The table gives what each successive ${good.one} is worth to ${person(rng)}. The market price is ${rupees(price)}. What is the total consumer surplus?`, [worthTable(worth)]),
      conventions: [WORTH_MEANS, BUY_RULE, ONE_PRICE],
      hints: ['First find how many units are bought.', 'Add (worth − price) over the units bought.'],
      working: [
        { title: 'Units bought', text: `Unit ${n} is worth exactly the price, so ${n} units are bought.` },
        { title: 'Surplus', text: `${rupees(total)} (worth) − ${n} × ${rupees(price)} (paid) = ${rupees(ans)}` },
      ],
      explanation: 'Surplus is earned on every unit worth more than the price. The last unit bought is worth exactly the price and adds none.',
      answer: ans,
      errors: [
        err(total, 'Gave the total worth of the units bought.', 'The amount paid has to come off.', true),
        err(price * n, 'Gave the amount paid.', 'Surplus is worth less the amount paid.'),
        err((at(worth, 0) - price) * n, 'Used the first unit’s surplus for every unit.', 'Each later unit is worth less, so its surplus is smaller.'),
        err(ans - (price - at(worth, n)), 'Bought one unit past the price.', `Unit ${n + 1} is worth less than the price and is not bought.`),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    return shows(q, surplusAt(columnOf(q, 1), at(amountsIn(q.prompt.text), 0)));
  },
};

export const surplusTriangleTemplate: Template<McqQuestion> = {
  ...mcqMeta('surplus-as-a-triangle', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const top = rng.step(100, 600, 50);
    const price = rng.step(20, top - 20, 10);
    if (price === top / 2 || price < top / 4 || price > (3 * top) / 4) return null;
    const q = rng.step(1000, 20000, 500);
    const ans = ((top - price) * q) / 2;
    return figureMcq(rng, {
      prompt: rich(`The market demand for ${good.many} is a straight line, with the figures given below. What is the total consumer surplus in the market?`, [
        table(['Item', 'Figure'], [
          ['Price at which nothing is bought', rupees(top)],
          ['Market price', rupees(price)],
          ['Units bought at the market price', count(q)],
        ]),
      ]),
      conventions: [LINEAR],
      hints: ['The triangle’s height is the gap between the top price and the market price.', 'Area of a triangle = ½ × base × height.'],
      working: [
        { title: 'Height', text: `${rupees(top)} − ${rupees(price)} = ${rupees(top - price)}` },
        { title: 'Area', text: `½ × ${count(q)} × ${rupees(top - price)} = ${rupees(ans)}` },
      ],
      explanation: 'Consumer surplus is the area below the demand curve and above the price.',
      answer: ans,
      errors: [
        err((top - price) * q, 'Left out the half.', 'The area is a triangle, not a rectangle.', true),
        err((price * q) / 2, 'Used the market price as the height.', 'The height is the gap between the top price and the market price.'),
        err((top * q) / 2, 'Measured the height from zero.', 'The surplus lies above the market price, so the triangle starts there.'),
        err(price * q, 'Gave the amount consumers pay.', 'That area lies below the price; the surplus lies above it.'),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const f = columnOf(q, 1);
    return shows(q, ((at(f, 0) - at(f, 1)) * at(f, 2)) / 2);
  },
};

export const priceFallTemplate: Template<McqQuestion> = {
  ...mcqMeta('surplus-after-a-fall-in-price', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const worth = worthFrom(rng, 7, rng.pick([10, 20, 30]), 5);
    const n1 = rng.int(2, 3);
    const n2 = n1 + rng.int(2, 3);
    const p1 = at(worth, n1 - 1);
    const p2 = at(worth, n2 - 1);
    const before = surplusAt(worth, p1);
    const after = surplusAt(worth, p2);
    const ans = after - before;
    const rect = (p1 - p2) * n1;
    return figureMcq(rng, {
      prompt: rich(`The table gives what each successive ${good.one} is worth to ${person(rng)}. The market price falls from ${rupees(p1)} to ${rupees(p2)}. By how much does consumer surplus rise?`, [worthTable(worth)]),
      conventions: [WORTH_MEANS, BUY_RULE, ONE_PRICE],
      hints: ['Work out the surplus at each price and take the difference.', 'The gain has two parts: the units already bought, and the new units.'],
      working: [
        { title: `At ${rupees(p1)}`, text: `${n1} units, surplus ${rupees(before)}` },
        { title: `At ${rupees(p2)}`, text: `${n2} units, surplus ${rupees(after)}` },
        { title: 'Rise', text: `${rupees(after)} − ${rupees(before)} = ${rupees(ans)}` },
      ],
      explanation: `The ${n1} units already bought gain ${rupees(rect)} from the lower price, and the extra units add ${rupees(ans - rect)}.`,
      answer: ans,
      errors: [
        err(rect, 'Counted only the units already being bought.', 'The extra units bought at the lower price add surplus too.', true),
        err(after, 'Gave the new surplus.', 'The question asks for the rise, so the old surplus comes off.'),
        err(before, 'Gave the old surplus.', 'The question asks for the rise from it.'),
        err((p1 - p2) * n2, 'Applied the whole price cut to the new quantity.', 'The extra units were not being bought at the old price, so they do not gain the full cut.'),
      ],
      format: RUPEE_FIGURE,
    });
  }),
  verify(q) {
    const worth = columnOf(q, 1);
    const [p1, p2] = amountsIn(q.prompt.text) as [number, number];
    return shows(q, surplusAt(worth, p2) - surplusAt(worth, p1));
  },
};

const NOT_MEASURABLE = 'Marginal utilities of different units cannot be measured accurately';
const MONEY_CHANGES = 'The marginal utility of money changes as money is spent';
const NECESSARIES = 'For necessaries the early units have almost limitless marginal utility';
const SUBSTITUTES = 'The surplus from a good is affected by the availability of substitutes';
const USE_FIRM = 'It helps a firm to judge how a price rise will affect its sales';
const USE_DISCRIM = 'It helps a firm to set different prices for different groups of buyers';
const USE_PROJECT = 'It enters the cost-benefit study of a large investment';

const A_USE = ['Took a use of the idea for a limitation.', 'This is a practical use of consumer surplus, not a weakness.'] as const;
const A_LIMIT = ['Took a limitation for a use.', 'This is a weakness of the idea, not a practical use.'] as const;

export const surplusUsesTemplate = wordTemplate('uses-and-limits-of-surplus', 'c5', 'medium', [
  {
    stem: 'Which of these is a limitation of the idea of consumer surplus?',
    correct: MONEY_CHANGES,
    wrong: [err(USE_FIRM, ...A_USE, true), err(USE_DISCRIM, ...A_USE), err(USE_PROJECT, ...A_USE)],
    hints: ['A limitation is a reason the measure cannot be trusted.'],
    working: 'As purchases are made the stock of money falls, so its marginal utility does not stay constant.',
    explanation: 'Measuring surplus in money assumes that money’s marginal utility stays constant, which is unrealistic.',
  },
  {
    stem: 'Which of these is a practical use of the idea of consumer surplus?',
    correct: USE_PROJECT,
    wrong: [err(NOT_MEASURABLE, ...A_LIMIT, true), err(MONEY_CHANGES, ...A_LIMIT), err(NECESSARIES, ...A_LIMIT)],
    hints: ['A use is a decision the idea helps someone to make.'],
    working: 'A project’s benefits to buyers are part of weighing it up.',
    explanation: 'Large investment decisions take account of the surplus a project may bring.',
  },
  {
    stem: 'Why is consumer surplus hard to state for a necessary such as drinking water?',
    correct: NECESSARIES,
    wrong: [
      err(SUBSTITUTES, 'Reached for substitutes.', 'The difficulty here is the very high value of the first units.', true),
      err('Necessaries have no market price', 'Thought necessaries are unpriced.', 'Necessaries have prices; the problem lies in what the first units are worth.'),
      err('Necessaries give no utility', 'Thought necessaries give no satisfaction.', 'The first units of a necessary give the most utility of all.'),
    ],
    hints: ['What would a person pay for the first litre rather than go without?'],
    working: 'The first units are so vital that no finite price measures their worth.',
    explanation: 'For necessaries the marginal utility of the earlier units is so large that the surplus cannot be stated.',
  },
  {
    stem: 'A firm raises the price of its product. By the reasoning of consumer surplus, which customers are the first to stop buying?',
    correct: 'Those who enjoyed only a small surplus',
    wrong: [
      err('Those who enjoyed a large surplus', 'Reversed the reasoning.', 'A large surplus leaves room to absorb the rise.', true),
      err('All customers at the same moment', 'Treated all customers as alike.', 'Customers differ in what they are willing to pay.'),
      err('None, because surplus does not depend on price', 'Thought surplus ignores price.', 'A higher price reduces surplus.'),
    ],
    hints: ['Who has the least room between price and worth?'],
    working: 'A small rise wipes out a small surplus.',
    explanation: 'Customers with little surplus may no longer be willing to buy at the higher price.',
  },
  {
    stem: 'By the reasoning of consumer surplus, on which commodities does a tax, or a rise in tax, cause the least loss of welfare to citizens?',
    correct: 'Commodities yielding a high consumer surplus',
    wrong: [
      err('Commodities yielding a low consumer surplus', 'Reversed the reasoning.', 'Where the surplus is small, a tax soon takes all of it and buyers drop out.', true),
      err('Commodities yielding no consumer surplus at all', 'Took no surplus as nothing to lose.', 'Buyers with no surplus left stop buying as soon as the price rises.'),
      err('Commodities that nobody buys', 'Thought an untraded good can bear a tax.', 'A tax on a good nobody buys collects nothing.'),
    ],
    hints: ['Where is there most surplus for a tax to fall on?'],
    working: 'A high surplus means buyers still gain after the tax.',
    explanation: 'Taxing goods that yield a high surplus keeps the loss of welfare small.',
  },
]);
