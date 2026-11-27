/**
 * E21 figure templates: turning a quote round, cross rates, the direction and size of a change in a
 * rate, real and effective rates, forward premium and discount, arbitrage, the equilibrium rate from a
 * schedule and from straight lines, a change in a par value, and the rupee effect of a rate change on
 * a bill or a foreign loan. Every wrong option is the exact result of a named slip. Each verify reads
 * the printed figures and recomputes by another route (through the reciprocal rate, by substituting in
 * both lines, or by comparing the two prices in one currency).
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  FOREIGN,
  GIVEN,
  HOME,
  NOMINAL_FORM,
  PERCENT,
  PERCENT_RULE,
  PER_DOLLAR,
  REAL_RULE,
  ROUND_2,
  RUPEES,
  answerText,
  count,
  dollars,
  err,
  firm,
  foreignFormat,
  mcqMeta,
  near,
  numericMcq,
  person,
  rate,
  ratioFormat,
  readNumber,
  roundSafe,
  rowNumbers,
  rupeesIn,
  textMcq,
  trim,
  withRetries,
  type Currency,
  type McqBody,
  type OptionFormat,
} from './E21.shared';

const answerIs = (q: McqQuestion, format: OptionFormat, value: number) => Number.isFinite(value) && answerText(q) === format.text(Number(value.toFixed(format.dp + 6)));

/** Exact answer to two places shown as the option shows it, by the option's own text. */
const showsPercent = (q: McqQuestion, value: number) => Number.isFinite(value) && Math.abs(readNumber(answerText(q)) - value) <= 0.005 + 1e-9;

// ---------------------------------------------------------------- c1: turning a quote round

/** Rates in rupees with an exact short reciprocal. */
const CLEAN_RATES = [40, 50, 62.5, 80, 100, 125, 160] as const;

const QUOTE = /(₹|\$|€|£) ([\d.]+) per (₹|\$|€|£) 1/;

function readQuote(s: string) {
  const m = QUOTE.exec(s);
  return m ? { counter: m[1] as string, figure: Number(m[2]), base: m[3] as string } : null;
}

export const invertQuoteTemplate: Template<McqQuestion> = {
  ...mcqMeta('invert-quote', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick(CLEAN_RATES);
    const c = rng.pick(FOREIGN);
    const inverse = Number((1 / r).toFixed(6));
    const toIndirect = rng.bool();
    const conventions = [HOME, GIVEN];
    if (toIndirect) {
      return textMcq(rng, {
        prompt: rich(`A bank in Mumbai quotes ₹ ${trim(r)} per ${c.symbol} 1. What is the same rate as an indirect quote?`),
        conventions,
        hints: ['An indirect quote counts one rupee.', 'Divide 1 by the rate.'],
        working: [{ title: 'Turn the quote round', text: `1 ÷ ${trim(r)} = ${trim(inverse)}, so ${c.symbol} ${trim(inverse)} per ₹ 1` }],
        explanation: 'A direct quote and an indirect quote are reciprocals of each other, with base and counter swapped.',
        correct: `${c.symbol} ${trim(inverse)} per ₹ 1`,
        errors: [
          err(`${c.symbol} ${trim(r)} per ₹ 1`, 'Swapped the currency labels without inverting the figure.', 'The figure must be inverted as well: one rupee is not worth that much foreign currency.', true),
          err(`₹ ${trim(inverse)} per ${c.symbol} 1`, 'Inverted the figure but kept the same base.', 'An indirect quote has the rupee as its base.'),
          err(`${c.symbol} ${trim(inverse * 10)} per ₹ 1`, 'Misplaced the decimal point when inverting.', `1 ÷ ${trim(r)} is ${trim(inverse)}, ten times smaller than this.`),
        ],
      });
    }
    return textMcq(rng, {
      prompt: rich(`A bank in Mumbai quotes ${c.symbol} ${trim(inverse)} per ₹ 1. What is the same rate as a direct quote?`),
      conventions,
      hints: ['A direct quote counts one unit of foreign currency.', 'Divide 1 by the rate.'],
      working: [{ title: 'Turn the quote round', text: `1 ÷ ${trim(inverse)} = ${trim(r)}, so ₹ ${trim(r)} per ${c.symbol} 1` }],
      explanation: 'A direct quote and an indirect quote are reciprocals of each other, with base and counter swapped.',
      correct: `₹ ${trim(r)} per ${c.symbol} 1`,
      errors: [
        err(`₹ ${trim(inverse)} per ${c.symbol} 1`, 'Swapped the currency labels without inverting the figure.', 'The figure must be inverted as well.', true),
        err(`${c.symbol} ${trim(r)} per ₹ 1`, 'Inverted the figure but kept the same base.', 'A direct quote has the foreign currency as its base.'),
        err(`₹ ${trim(r / 10)} per ${c.symbol} 1`, 'Misplaced the decimal point when inverting.', `1 ÷ ${trim(inverse)} is ${trim(r)}, ten times larger than this.`),
      ],
    });
  }),
  verify(q) {
    const given = readQuote(q.prompt.text);
    const got = readQuote(answerText(q));
    if (!given || !got) return false;
    return got.base === given.counter && got.counter === given.base && near(given.figure * got.figure, 1, 1e-9);
  },
};

// ---------------------------------------------------------------- c1: cross rate

const CROSS_PAIRS: [Currency, Currency][] = [
  [FOREIGN[0], FOREIGN[1]],
  [FOREIGN[0], FOREIGN[2]],
  [FOREIGN[1], FOREIGN[2]],
];

export const crossRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('cross-rate', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [low, high] = rng.pick(CROSS_PAIRS);
    const a = rng.pick([50, 60, 80, 90, 100, 120]);
    const ratio = rng.pick([1.2, 1.25, 1.4, 1.5, 1.6]);
    const b = Number((a * ratio).toFixed(6));
    // Half the questions ask the other way: how much of the dearer currency one unit of the cheaper buys.
    const reverse = rng.bool();
    const [unit, asked] = reverse ? [low, high] : [high, low];
    const answer = reverse ? a / b : ratio;
    const exactAnswer = Math.abs(answer * 100 - Math.round(answer * 100)) < 1e-9;
    const shown = (n: number) => n.toFixed(2);
    return numericMcq(rng, {
      prompt: rich(`In Mumbai, ${low.symbol} 1 = ₹ ${trim(a)} and ${high.symbol} 1 = ₹ ${trim(b)}. What is the cross rate: how many ${asked.name}s does ${unit.symbol} 1 buy?`),
      conventions: exactAnswer ? [GIVEN] : [GIVEN, foreignFormat(asked.symbol).roundingNote],
      hints: [`Price both in rupees, then see how many ${asked.name}s the rupees for one ${unit.name} would buy.`],
      working: [
        reverse
          ? { title: 'Cross rate', text: `₹ ${trim(a)} ÷ ₹ ${trim(b)} = ${exactAnswer ? shown(answer) : `${answer.toFixed(4)}, or ${shown(answer)} to two decimal places`}, so ${low.symbol} 1 = ${high.symbol} ${shown(answer)}` }
          : { title: 'Cross rate', text: `₹ ${trim(b)} ÷ ₹ ${trim(a)} = ${shown(ratio)}, so ${high.symbol} 1 = ${low.symbol} ${shown(ratio)}` },
      ],
      explanation: `The rupees that buy one ${unit.name} are divided by the rupees that buy one ${asked.name}.`,
      answer,
      format: foreignFormat(asked.symbol),
      errors: reverse
        ? [
            err(b / a, 'Divided the rates the wrong way round.', `That gives the ${low.name}s bought by one ${high.name}, not the other way.`, true),
            err((b - a) / a, 'Found the percentage gap between the rates.', `The gap as a share of the smaller rate says how much dearer the ${high.name} is, not how much of it one ${low.name} buys.`),
            err((b - a) / b, 'Found the gap as a share of the larger rate.', 'A cross rate is a ratio of the two rates, not a share of the gap.'),
          ]
        : [
            err(a / b, 'Divided the rates the wrong way round.', `That gives the ${high.name}s bought by one ${low.name}, not the other way.`, true),
            err((b - a) / a, 'Found the percentage gap between the rates.', 'The gap as a share of the smaller rate leaves out the whole unit.'),
            err((b - a) / b, 'Found the gap as a share of the larger rate.', 'A cross rate is a ratio of the two rates, not a share of the gap.'),
            err(b - a, 'Subtracted the two rates.', 'A cross rate comes from dividing, and rupees are not the unit asked for.'),
          ],
    });
  }),
  verify(q) {
    const [a, b] = rupeesIn(q.prompt.text);
    const m = /how many (\w+)s does (.) 1 buy/.exec(q.prompt.text);
    if (a === undefined || b === undefined || !m) return false;
    const unitIsLow = q.prompt.text.startsWith(`In Mumbai, ${m[2]} 1`);
    const want = unitIsLow ? a / b : b / a;
    return near(readNumber(answerText(q)), Number(want.toFixed(2)), 1e-6);
  },
};

// ---------------------------------------------------------------- c6: which way did it move

const DEP = 'The rupee has depreciated and the dollar has appreciated';
const APP = 'The rupee has appreciated and the dollar has depreciated';
const BOTH_UP = 'Both currencies have appreciated';
const BOTH_DOWN = 'Both currencies have depreciated';

/** Indirect quotes, dollars per rupee, at a believable size so that a move in a quarter stays believable. */
const INDIRECT = [0.0105, 0.011, 0.0115, 0.012] as const;

export const quoteDirectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('quote-direction', 'c6', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const direct = rng.bool();
    let before: number;
    let after: number;
    if (direct) {
      before = rng.step(76, 96, 2);
      after = before + rng.pick([-8, -6, -4, 4, 6, 8]);
    } else {
      before = rng.pick(INDIRECT);
      after = Number((before + rng.pick([-0.001, -0.0005, 0.0005, 0.001])).toFixed(4));
    }
    const rupeeFalls = direct ? after > before : after < before;
    const show = (x: number) => (direct ? `₹ ${x} per dollar` : `$ ${trim(x)} per rupee`);
    const form = direct ? 'more rupees for a dollar' : 'fewer dollars for a rupee';
    const opposite = direct ? 'fewer rupees for a dollar' : 'more dollars for a rupee';
    const correct = rupeeFalls ? DEP : APP;
    const wrongWay = rupeeFalls ? APP : DEP;
    return textMcq(rng, {
      prompt: rich(`The rate moves from ${show(before)} in June to ${show(after)} in September. Which statement is correct?`),
      conventions: [GIVEN],
      hints: ['Ask what one rupee buys, before and after.'],
      working: [{ title: 'Reading the move', text: `The quote now shows ${rupeeFalls ? form : opposite}, so the rupee has ${rupeeFalls ? 'lost' : 'gained'} value.` }],
      explanation: 'When one currency depreciates against another, the second appreciates against the first at the same time.',
      correct,
      errors: [
        err(wrongWay, direct ? (rupeeFalls ? 'Read a higher rupee figure as a stronger rupee.' : 'Read a lower rupee figure as a weaker rupee.') : 'Read a change in the dollar figure the wrong way round.', 'Ask what one rupee buys in dollars: that shows which way the rupee moved.', true),
        err(BOTH_UP, 'Saw no link between the two currencies.', 'If one currency gains against another, the other must lose.'),
        err(BOTH_DOWN, 'Saw no link between the two currencies.', 'If one currency loses against another, the other must gain.'),
      ],
    });
  }),
  verify(q) {
    const direct = /from ₹ (\d+) per dollar in June to ₹ (\d+) per dollar/.exec(q.prompt.text);
    const indirect = /from \$ ([\d.]+) per rupee in June to \$ ([\d.]+) per rupee/.exec(q.prompt.text);
    let dollarsPerRupeeBefore: number;
    let dollarsPerRupeeAfter: number;
    if (direct) {
      dollarsPerRupeeBefore = 1 / Number(direct[1]);
      dollarsPerRupeeAfter = 1 / Number(direct[2]);
    } else if (indirect) {
      dollarsPerRupeeBefore = Number(indirect[1]);
      dollarsPerRupeeAfter = Number(indirect[2]);
    } else return false;
    return answerText(q) === (dollarsPerRupeeAfter < dollarsPerRupeeBefore ? DEP : APP);
  },
};

// ---------------------------------------------------------------- c6: percentage change

export const percentChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('percent-change', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r0 = rng.step(60, 120, 4);
    const r1 = r0 + rng.pick([-20, -16, -12, -8, -6, 6, 8, 12, 16, 20]);
    if (r0 === 100 || r1 === 100) return null;
    const dollarChange = Math.abs(r1 - r0) / r0;
    const rupeeChange = Math.abs(r0 - r1) / r1;
    const askRupee = rng.bool();
    const dollarUp = r1 > r0;
    const a = (askRupee ? rupeeChange : dollarChange) * 100;
    const other = (askRupee ? dollarChange : rupeeChange) * 100;
    if (roundSafe(a, 2) === null || roundSafe(other, 2) === null) return null;
    const verb = askRupee ? (dollarUp ? 'depreciated' : 'appreciated') : dollarUp ? 'appreciated' : 'depreciated';
    const who = askRupee ? 'rupee' : 'dollar';
    const working = askRupee
      ? [
          { title: 'The rupee’s own price', text: `Before: $ 1 ÷ ${r0} a rupee. After: $ 1 ÷ ${r1} a rupee.` },
          { title: 'Percentage change', text: `(1 ÷ ${r1} − 1 ÷ ${r0}) ÷ (1 ÷ ${r0}), in size, is ${Math.abs(r1 - r0)} ÷ ${r1} = ${a.toFixed(2)}%` },
        ]
      : [{ title: 'The dollar’s own price', text: `${Math.abs(r1 - r0)} ÷ ${r0} = ${a.toFixed(2)}%` }];
    return numericMcq(rng, {
      prompt: rich(`The exchange rate moves from ₹ ${r0} to ₹ ${r1} per dollar. By what percentage has the ${who} ${verb}?`),
      conventions: [PERCENT_RULE, ROUND_2, GIVEN],
      hints: [`Use the ${who}’s own price: ${askRupee ? 'dollars per rupee' : 'rupees per dollar'}.`],
      working,
      explanation: 'The two percentages differ, because each currency is measured from its own old price.',
      answer: a,
      format: PERCENT,
      errors: [
        err(other, askRupee ? 'Gave the dollar’s percentage change, measured in rupees per dollar.' : 'Gave the rupee’s percentage change, measured from the new rate.', 'A currency’s change is measured on its own price, and the base differs for each currency.', true),
        err((Math.abs(r1 - r0) / ((r0 + r1) / 2)) * 100, 'Measured the change from the average of the two rates.', 'The base is the old value of the currency in question.'),
        err(Math.abs(r1 - r0), 'Took the gap in rupees as a percentage.', 'A gap in rupees must be divided by a base before it is a percentage.'),
      ],
    });
  }),
  verify(q) {
    const m = /from ₹ (\d+) to ₹ (\d+) per dollar\. By what percentage has the (rupee|dollar) (\w+)\?/.exec(q.prompt.text);
    if (!m) return false;
    const [r0, r1] = [Number(m[1]), Number(m[2])];
    const before = m[3] === 'rupee' ? 1 / r0 : r0;
    const after = m[3] === 'rupee' ? 1 / r1 : r1;
    const up = after > before;
    return m[4] === (up ? 'appreciated' : 'depreciated') && showsPercent(q, (Math.abs(after - before) / before) * 100);
  },
};

// ---------------------------------------------------------------- c6: against which currency did it fall most

/** Each currency appears near its own order of size in rupees, so no row looks absurd. */
const LOWER_RATE = ['Australian dollar', 'Canadian dollar', 'New Zealand dollar'] as const;
const HIGHER_RATE = ['Euro', 'Pound sterling', 'Swiss franc'] as const;
const FALL_HEAD = ['Currency', 'Rate in March (₹ per unit)', 'Rate in June (₹ per unit)'];

export const fellMostTemplate: Template<McqQuestion> = {
  ...mcqMeta('fell-most', 'c6', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const names = [rng.pick(LOWER_RATE), rng.pick(HIGHER_RATE), 'US dollar', 'Singapore dollar'] as [string, string, string, string];
    const xOld = rng.pick([40, 50, 60]);
    const xNew = xOld + rng.pick([4, 5, 6]);
    const yOld = rng.pick([100, 110, 120]);
    const yNew = yOld + rng.pick([7, 8, 9]);
    const zOld = rng.pick([80, 84, 88, 90]);
    const zNew = zOld + 1;
    const vOld = rng.pick([64, 68, 72]);
    const vNew = vOld - 2;
    const pct = (o: number, n: number) => (n - o) / o;
    if (!(yNew - yOld > xNew - xOld && pct(xOld, xNew) > pct(yOld, yNew) + 0.01)) return null;
    const rows: [string, number, number][] = [
      [names[0], xOld, xNew],
      [names[1], yOld, yNew],
      [names[2], zOld, zNew],
      [names[3], vOld, vNew],
    ];
    return textMcq(rng, {
      prompt: rich('The table gives rupee rates for four currencies. Against which currency has the rupee depreciated by the largest percentage?', [table(FALL_HEAD, rng.shuffle(rows).map(([n, o, c]) => [n, String(o), String(c)]))]),
      conventions: [PERCENT_RULE, GIVEN],
      hints: ['Compare percentages, not rupee gaps.'],
      working: [{ title: 'Rise in each rate', text: rows.map(([n, o, c]) => `${n}: ${c - o > 0 ? '+' : '−'}${Math.abs(c - o)} on ${o}`).join('; ') }, { title: 'Largest percentage', text: `${names[0]} rose by ${((xNew - xOld) / xOld * 100).toFixed(2)}% against the rupee, the largest share of its old rate.` }],
      explanation: 'The rupee has fallen most against the currency whose rupee price rose by the largest percentage, whatever the size of the gap in rupees.',
      correct: names[0],
      errors: [
        err(names[1], 'Compared the gaps in rupees.', 'A gap must be set against the old rate; this currency started from a far higher rate.', true),
        err(names[2], 'Picked the smallest rise.', 'The smallest rise shows the smallest fall of the rupee.'),
        err(names[3], 'Read a fall in the rate as a fall in the rupee.', 'A fall in rupees per unit means the rupee has appreciated against this currency.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    let best = '';
    let top = -Infinity;
    for (const r of rows) {
      const change = 1 - Number(r[1]) / Number(r[2]);
      if (change > top) {
        top = change;
        best = r[0] ?? '';
      }
    }
    return rows.length === 4 && best === answerText(q);
  },
};

// ---------------------------------------------------------------- c3: real rate from one good

export const realRateGoodTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-rate-one-good', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([60, 80, 90, 100, 120]);
    const q0 = rng.pick([2, 3, 4, 5, 6]);
    const k = rng.pick([0.75, 0.8, 1.2, 1.25, 1.5, 2]);
    const p = Number((k * q0 * r).toFixed(6));
    if (!Number.isInteger(p)) return null;
    const good = rng.pick(['kilogram of coffee', 'litre of cooking oil', 'kilogram of sugar', 'metre of cotton cloth']);
    const inDollars = p / r;
    return numericMcq(rng, {
      prompt: rich(`A ${good} costs ₹ ${count(p)} in India and $ ${q0} in the United States. The nominal exchange rate is $ 1 = ₹ ${r}. How many units of the American good trade for one unit of the Indian good?`),
      conventions: ['Goods are identical, and all trade is at these prices.', GIVEN],
      hints: ['First put both prices in one currency.'],
      working: [
        { title: 'Common currency', text: `₹ ${count(p)} ÷ ${r} = $ ${trim(inDollars)}` },
        { title: 'Real rate', text: `$ ${trim(inDollars)} ÷ $ ${q0} = ${k.toFixed(2)}` },
      ],
      explanation: 'The real rate counts goods for goods, so the nominal rate is used only to bring the two prices into one currency.',
      answer: k,
      format: ratioFormat(2),
      errors: [
        err(1 / k, 'Turned the ratio upside down.', 'That gives the Indian units traded for one American unit.', true),
        err(inDollars, 'Stopped at the Indian price in dollars.', 'That is a price, not a number of goods.'),
        err(Math.abs(inDollars - q0), 'Took the gap between the two prices.', 'The real rate is a ratio of the two prices.'),
        err(Math.abs(k - 1), 'Took the gap as a share of the American price.', 'That shows how far the prices differ, not how many goods trade.'),
      ],
    });
  }),
  verify(q) {
    const [p] = rupeesIn(q.prompt.text);
    const usd = /and \$ (\d+) in the United States/.exec(q.prompt.text);
    const r = /\$ 1 = ₹ (\d+)/.exec(q.prompt.text);
    if (p === undefined || !usd || !r) return false;
    return answerIs(q, ratioFormat(2), (p * (1 / Number(r[1]))) / Number(usd[1]));
  },
};

// ---------------------------------------------------------------- c3: real rate from indices

const INDEX_PAIRS: [number, number][] = [
  [110, 100],
  [120, 100],
  [125, 100],
  [150, 100],
  [132, 120],
  [144, 120],
  [150, 120],
  [165, 150],
  [180, 150],
  [96, 120],
  [120, 150],
];

const THREE = ratioFormat(3);

export const realRateIndexTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-rate-indices', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ner = rng.pick([1.6, 1.8, 2, 2.4]);
    const [pd, pf] = rng.pick(INDEX_PAIRS);
    const rer = (ner * pd) / pf;
    return numericMcq(rng, {
      prompt: rich(`One rupee exchanges for ${ner.toFixed(2)} Japanese yen. India’s price index is ${pd} and Japan’s is ${pf}. What is India’s real exchange rate against the yen?`),
      conventions: [REAL_RULE, NOMINAL_FORM, 'India is the domestic country here.', GIVEN],
      hints: ['Multiply the nominal rate by domestic prices ÷ foreign prices.'],
      working: [{ title: 'Real rate', text: `${ner.toFixed(2)} × ${pd} ÷ ${pf} = ${rer.toFixed(3)}` }],
      explanation: 'A higher domestic price level relative to foreign prices raises the real rate, so home goods become dearer in terms of foreign goods.',
      answer: rer,
      format: THREE,
      errors: [
        err((ner * pf) / pd, 'Turned the price ratio upside down.', 'The domestic index goes on top.', true),
        err(ner, 'Ignored the two price levels.', 'That is the nominal rate; the real rate adjusts it for prices.'),
        err(pd / pf, 'Left out the nominal rate.', 'The price ratio has to be multiplied by the nominal rate.'),
        err(pd / pf / ner, 'Divided by the nominal rate.', 'The nominal rate multiplies the price ratio.'),
      ],
    });
  }),
  verify(q) {
    const m = /exchanges for ([\d.]+) Japanese yen\. India’s price index is (\d+) and Japan’s is (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    return answerIs(q, THREE, Number(m[1]) / (Number(m[3]) / Number(m[2])));
  },
};

// ---------------------------------------------------------------- c3: change in the real rate

export const realRateChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-rate-change', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const home = rng.pick([8, 10, 12, 15, 20]);
    const abroad = rng.pick([2, 3, 4, 5]);
    const nominal = rng.pick([0, 2, 5]);
    const exact = ((1 + nominal / 100) * (1 + home / 100)) / (1 + abroad / 100) - 1;
    const a = exact * 100;
    if (roundSafe(a, 2) === null) return null;
    const nominalText = nominal === 0 ? 'The nominal exchange rate does not change' : `The nominal exchange rate rises by ${nominal}%`;
    return numericMcq(rng, {
      prompt: rich(`Over a year, domestic prices rise by ${home}% and foreign prices rise by ${abroad}%. ${nominalText}. By what percentage does the real exchange rate rise?`),
      conventions: [REAL_RULE, NOMINAL_FORM, 'The real rate is found with the price levels, so percentage changes are compounded, not added.', ROUND_2, GIVEN],
      hints: ['Write each change as a factor, such as 1.10 for 10%.'],
      working: [
        { title: 'Factors', text: `${(1 + nominal / 100).toFixed(2)} × ${(1 + home / 100).toFixed(2)} ÷ ${(1 + abroad / 100).toFixed(2)} = ${(1 + exact).toFixed(4)}` },
        { title: 'Rise', text: `${a.toFixed(2)}%` },
      ],
      explanation: 'Domestic inflation above foreign inflation raises the real rate even when the nominal rate stands still, and so erodes competitiveness.',
      answer: a,
      format: PERCENT,
      errors: [
        err(home - abroad + nominal, 'Added and subtracted the percentages.', 'The rate is a product and a ratio, so factors are multiplied and divided.', true),
        err(home + abroad + nominal, 'Added foreign inflation.', 'Foreign prices are in the bottom of the ratio, so they lower the real rate.'),
        err(Math.abs(((1 + nominal / 100) * (1 + abroad / 100)) / (1 + home / 100) - 1) * 100, 'Turned the price ratio upside down and dropped the minus sign.', 'Domestic prices go on top, so the real rate rises here.'),
        err(((1 + nominal / 100) * (1 + home / 100) - 1) * 100, 'Left out foreign prices.', 'The real rate compares prices in both countries.'),
      ],
    });
  }),
  verify(q) {
    const m = /domestic prices rise by (\d+)% and foreign prices rise by (\d+)%\. The nominal exchange rate (?:does not change|rises by (\d+)%)/.exec(q.prompt.text);
    if (!m) return false;
    const before = 100;
    const after = (before * (100 + Number(m[3] ?? 0)) * (100 + Number(m[1]))) / (100 + Number(m[2])) / 100;
    return showsPercent(q, after - before);
  },
};

// ---------------------------------------------------------------- c3: NEER to REER

const NEER_HEAD = ['Partner currency', 'Trade weight (%)', 'Rupee value index'];
const WEIGHTS: [number, number, number][] = [
  [50, 30, 20],
  [40, 40, 20],
  [60, 25, 15],
  [50, 25, 25],
];

export const reerTemplate: Template<McqQuestion> = {
  ...mcqMeta('reer-from-neer', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(WEIGHTS);
    const i = [rng.step(100, 140, 10), rng.step(100, 140, 10), rng.step(100, 140, 10)] as [number, number, number];
    if (new Set(i).size < 3) return null;
    const deflator = rng.pick([110, 120, 125, 150]);
    const neer = (w[0] * i[0] + w[1] * i[1] + w[2] * i[2]) / 100;
    const simple = (i[0] + i[1] + i[2]) / 3;
    const reer = (neer * 100) / deflator;
    if (roundSafe(reer, 2) === null) return null;
    return numericMcq(rng, {
      prompt: rich(`The table gives the rupee’s value index against three partner currencies. The price deflator stands at ${deflator}. What is the real effective exchange rate?`, [
        table(NEER_HEAD, [
          ['Dollar', String(w[0]), String(i[0])],
          ['Euro', String(w[1]), String(i[1])],
          ['Yen', String(w[2]), String(i[2])],
        ]),
      ]),
      conventions: ['NEER is the weighted arithmetic average of the rupee value indices.', 'REER = NEER ÷ (price deflator ÷ 100).', 'Figures in the options are rounded to two decimal places.', GIVEN],
      hints: ['Find the weighted average first.', 'Then divide by the deflator as a ratio to 100.'],
      working: [
        { title: 'NEER', text: `(${w[0]} × ${i[0]} + ${w[1]} × ${i[1]} + ${w[2]} × ${i[2]}) ÷ 100 = ${trim(neer)}` },
        { title: 'REER', text: `${trim(neer)} ÷ ${(deflator / 100).toFixed(2)} = ${reer.toFixed(2)}` },
      ],
      explanation: 'NEER is the weighted average against many currencies; dividing it by a price deflator gives REER.',
      answer: reer,
      format: ratioFormat(2),
      errors: [
        err(neer, 'Stopped at NEER.', 'REER needs the division by the deflator.', true),
        err((simple * 100) / deflator, 'Used a simple average, without the weights.', 'NEER is a weighted average.'),
        err((neer * deflator) / 100, 'Multiplied by the deflator.', 'REER divides NEER by the deflator.'),
        err(simple, 'Used a simple average and stopped there.', 'Weights are needed, and then the deflator.'),
      ],
    });
  }),
  verify(q) {
    const t = rowNumbers(q, 0).length === 3 ? [rowNumbers(q, 0), rowNumbers(q, 1), rowNumbers(q, 2)] : [];
    const d = /deflator stands at (\d+)/.exec(q.prompt.text);
    if (t.length !== 3 || !d) return false;
    const weight = t.reduce((s, r) => s + (r[1] ?? NaN), 0);
    const neer = t.reduce((s, r) => s + ((r[1] ?? NaN) / weight) * (r[2] ?? NaN), 0);
    return answerIs(q, ratioFormat(2), neer / (Number(d[1]) / 100));
  },
};

// ---------------------------------------------------------------- c4: forward premium and discount

export const forwardPremiumTemplate: Template<McqQuestion> = {
  ...mcqMeta('forward-premium', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const spot = rng.step(78, 96, 2);
    const gap = rng.pick([0.5, 1, 1.5, 2]);
    const premium = rng.bool();
    const forward = premium ? spot + gap : spot - gap;
    const word = premium ? 'premium' : 'discount';
    const other = premium ? 'discount' : 'premium';
    return textMcq(rng, {
      prompt: rich(`The spot rate is ₹ ${spot} per dollar and the three-month forward rate is ${rate(forward)} per dollar. What does this show about the dollar?`),
      conventions: ['A forward premium means the forward rate is above the spot rate; a forward discount means it is below.', GIVEN],
      hints: ['Compare the forward rate with the spot rate.'],
      working: [{ title: 'Compare', text: `${rate(forward)} is ${premium ? 'above' : 'below'} ₹ ${spot} by ${rate(gap)}, so the dollar is at a forward ${word}.` }],
      explanation: 'A forward premium occurs when the forward rate is above the spot rate, and a forward discount when it is below.',
      correct: `A forward ${word} of ${rate(gap)} per dollar`,
      errors: [
        err(`A forward ${other} of ${rate(gap)} per dollar`, premium ? 'Took a higher forward rate as a discount.' : 'Took a lower forward rate as a premium.', `The forward rate is ${premium ? 'above' : 'below'} the spot rate here.`, true),
        err(`A forward ${word} of ${rate(gap * 4)} per dollar`, 'Multiplied the gap by four to make it yearly.', 'The question asks for the gap per dollar over the three months.'),
        err(`A forward ${word} of ${rate(forward)} per dollar`, 'Gave the forward rate as the gap.', 'The premium or discount is the gap between the two rates.'),
      ],
    });
  }),
  verify(q) {
    const [s, f] = rupeesIn(q.prompt.text);
    if (s === undefined || f === undefined || s === f) return false;
    return answerText(q) === `A forward ${f > s ? 'premium' : 'discount'} of ${rate(Math.abs(f - s))} per dollar`;
  },
};

// ---------------------------------------------------------------- c4: arbitrage

const CENTRES = ['Mumbai', 'Singapore', 'London', 'Dubai', 'Hong Kong'] as const;

export const arbitrageTemplate: Template<McqQuestion> = {
  ...mcqMeta('arbitrage-profit', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const [one, two] = rng.shuffle(CENTRES) as unknown as [string, string];
    const low = rng.step(78, 96, 2);
    const gap = rng.pick([0.5, 1, 1.5, 2]);
    const high = low + gap;
    const units = rng.step(10_000, 90_000, 10_000);
    const money = low * units;
    const lowFirst = rng.bool();
    const quotes = lowFirst ? `${rate(low)} in ${one} and ${rate(high)} in ${two}` : `${rate(high)} in ${one} and ${rate(low)} in ${two}`;
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} has ${formatRupees(money)} to deal with. At the same moment, the dollar is quoted at ${quotes}. What profit does arbitrage on the full amount give?`),
      conventions: ['Dealing costs are ignored, and both deals are done at the same moment.', GIVEN],
      hints: ['Buy where the dollar is cheaper and sell where it is dearer.'],
      working: [
        { title: 'Buy', text: `${formatRupees(money)} ÷ ${rate(low)} = ${dollars(units)}` },
        { title: 'Sell', text: `${dollars(units)} × ${rate(high)} = ${formatRupees(units * high)}` },
        { title: 'Profit', text: `${formatRupees(units * high)} − ${formatRupees(money)} = ${formatRupees(units * gap)}` },
      ],
      explanation: 'Arbitrage locks in the price gap with no risk, and the buying and selling itself closes the gap between centres.',
      answer: units * gap,
      format: RUPEES,
      errors: [
        err((money * gap) / high, 'Bought at the dearer rate.', 'The money buys dollars at the lower rate.', true),
        err((money * gap) / 100, 'Treated the rupee gap as a percentage.', 'The gap is in rupees per dollar, so it applies to the dollars bought.'),
        err(units * gap * 2, 'Counted the gap on both deals.', 'The gap is earned once, on the whole round trip.'),
        err(units * gap * 0.5, 'Halved the gap as if it were shared between the two centres.', 'The trader keeps the whole gap on each dollar.'),
      ],
    });
  }),
  verify(q) {
    const r = rupeesIn(q.prompt.text);
    const [money, a, b] = r;
    if (money === undefined || a === undefined || b === undefined) return false;
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    return answerIs(q, RUPEES, money * (high / low) - money);
  },
};

// ---------------------------------------------------------------- c5: equilibrium from a schedule

const SCHEDULE_HEAD = ['Rate (₹ per dollar)', 'Dollars demanded ($ million)', 'Dollars supplied ($ million)'];

export const equilibriumScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-from-schedule', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const base = rng.step(76, 88, 2);
    const eq = rng.pick([1, 3]);
    const q0 = rng.step(300, 500, 20);
    const b = rng.pick([10, 15, 20, 25]);
    const s = rng.pick([10, 15, 20, 30]);
    const rates = [0, 1, 2, 3, 4].map((i) => base + 2 * i);
    const rows = rates.map((r, i) => [String(r), count(q0 + b * (eq - i)), count(q0 + s * (i - eq))]);
    const answer = rates[eq] as number;
    return numericMcq(rng, {
      prompt: rich('The table shows the market for dollars in India. What is the equilibrium exchange rate?', [table(SCHEDULE_HEAD, rows)]),
      conventions: ['The rate is free to float.', GIVEN],
      hints: ['Look for the rate at which the two quantities are equal.'],
      working: [{ title: 'Market clears', text: `At ₹ ${answer}, dollars demanded = dollars supplied = $ ${count(q0)} million.` }],
      explanation: 'The equilibrium rate is where the quantity of dollars demanded equals the quantity supplied.',
      answer,
      format: PER_DOLLAR,
      errors: [
        err(rates[0] as number, 'Took the rate with the highest demand.', 'At that rate, demand exceeds supply, so the rate is pushed up.', true),
        err(rates[4] as number, 'Took the rate with the highest supply.', 'At that rate, supply exceeds demand, so the rate is pushed down.'),
        err(rates[2] as number, 'Took the middle rate of the table.', 'The rate clears the market only where the quantities are equal.'),
      ],
    });
  }),
  verify(q) {
    const rows = (q.prompt.tables?.[0]?.rows ?? []).map((_, i) => rowNumbers(q, i));
    const hit = rows.filter((r) => r[1] === r[2]);
    return hit.length === 1 && answerIs(q, PER_DOLLAR, hit[0]?.[0] ?? NaN);
  },
};

// ---------------------------------------------------------------- c5: equilibrium after a shift

type Shift = 'demand-up' | 'demand-down' | 'supply-up' | 'supply-down';

const SHIFT_TEXT: Record<Shift, string> = {
  'demand-up': 'Dollars demanded rise by',
  'demand-down': 'Dollars demanded fall by',
  'supply-up': 'Dollars supplied rise by',
  'supply-down': 'Dollars supplied fall by',
};

const SHIFTS = Object.keys(SHIFT_TEXT) as Shift[];

const lineText = (a: number, b: number, c: number, d: number) => `D = ${count(a)} − ${b}R and S = ${count(c)} + ${d}R`;

function shiftAnswer(s: string): boolean | null {
  const m = /D = ([\d,]+) − (\d+)R and S = ([\d,]+) \+ (\d+)R/.exec(s);
  const k = /(Dollars demanded|Dollars supplied) (rise|fall) by (\d+) million/.exec(s);
  if (!m || !k) return null;
  return k[1] === 'Dollars demanded' ? k[2] === 'rise' : k[2] === 'fall';
}

export const equilibriumShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-after-shift', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r0 = rng.step(80, 100, 2);
    const b = rng.pick([5, 6, 8, 10]);
    const d = rng.pick([3, 4, 5]);
    const q0 = rng.step(800, 1200, 20);
    const a = q0 + b * r0;
    const c = q0 - d * r0;
    const m = rng.pick([2, 3, 4]);
    const shift = rng.pick(SHIFTS);
    const k = (b + d) * m;
    const up = shift === 'demand-up' || shift === 'supply-down';
    const r1 = up ? r0 + m : r0 - m;
    const wrongFigure = up ? r0 - m : r0 + m;
    const alone = k / b;
    if (!Number.isInteger(alone * 100)) return null;
    const aloneRate = up ? r0 + alone : r0 - alone;
    const word = up ? 'depreciates' : 'appreciates';
    const opposite = up ? 'appreciates' : 'depreciates';
    return textMcq(rng, {
      prompt: rich(`In the market for dollars in India, ${lineText(a, b, c, d)}, where D and S are in $ million and R is rupees per dollar. ${SHIFT_TEXT[shift]} ${k} million at every rate. What is the new equilibrium, and what happens to the rupee?`),
      conventions: ['At equilibrium, D = S.', 'The shift changes the constant of the line; the slopes do not change.', GIVEN],
      hints: ['Find the first rate, then change the constant and solve again.'],
      working: [
        { title: 'First rate', text: `${count(a)} − ${b}R = ${count(c)} + ${d}R gives ${b + d}R = ${count(a - c)}, so R = ${r0}` },
        { title: 'After the shift', text: `${b + d}R changes by ${k}, so R moves by ${k} ÷ ${b + d} = ${m}, to ${r1}` },
        { title: 'The rupee', text: `A ${up ? 'higher' : 'lower'} rate means ${up ? 'more' : 'fewer'} rupees per dollar, so the rupee ${word}.` },
      ],
      explanation: 'A shift of either curve moves the rate by the shift ÷ the sum of the two slopes.',
      correct: `₹ ${r1} per dollar; the rupee ${word}`,
      errors: [
        err(`₹ ${r1} per dollar; the rupee ${opposite}`, up ? 'Read a higher rupee price of the dollar as a stronger rupee.' : 'Read a lower rupee price of the dollar as a weaker rupee.', 'A rate in rupees per dollar and the value of the rupee move in opposite directions.', true),
        err(`₹ ${wrongFigure} per dollar; the rupee ${opposite}`, 'Moved the rate the wrong way.', `${up ? 'More demand for, or less supply of, dollars' : 'Less demand for, or more supply of, dollars'} moves the rate ${up ? 'up' : 'down'}.`),
        err(`${rate(aloneRate)} per dollar; the rupee ${word}`, 'Divided the shift by the demand slope alone.', 'Both slopes share the adjustment.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /D = ([\d,]+) − (\d+)R and S = ([\d,]+) \+ (\d+)R/.exec(t);
    const k = /(Dollars demanded|Dollars supplied) (rise|fall) by (\d+) million/.exec(t);
    const up = shiftAnswer(t);
    if (!m || !k || up === null) return false;
    const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
    let [a, c] = [n(m[1]), n(m[3])];
    const [b, d] = [n(m[2]), n(m[4])];
    const by = n(k[3]) * (k[2] === 'rise' ? 1 : -1);
    if (k[1] === 'Dollars demanded') a += by;
    else c += by;
    const r = (a - c) / (b + d);
    if (a - b * r !== c + d * r) return false;
    return answerText(q) === `₹ ${r} per dollar; the rupee ${up ? 'depreciates' : 'appreciates'}`;
  },
};

// ---------------------------------------------------------------- c7: a change in a par value

const PAR_PAIRS: [number, number][] = [
  [40, 50],
  [80, 100],
  [20, 25],
  [30, 40],
  [50, 60],
  [100, 125],
  [48, 60],
  [60, 72],
];

export const parValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('par-value-change', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [low, high] = rng.pick(PAR_PAIRS);
    const down = rng.bool();
    const [from, to] = down ? [low, high] : [high, low];
    const own = (Math.abs(to - from) / to) * 100;
    const dollar = (Math.abs(to - from) / from) * 100;
    if (roundSafe(own, 2) === null || roundSafe(dollar, 2) === null) return null;
    const p = (x: number) => `${x.toFixed(2)}%`;
    const official = down ? 'Devaluation' : 'Revaluation';
    const opposite = down ? 'Revaluation' : 'Devaluation';
    const market = down ? 'Depreciation' : 'Appreciation';
    return textMcq(rng, {
      prompt: rich(`Country Zed keeps a fixed exchange rate. Its central bank formally changes the par value of the zed from ${from} zed per dollar to ${to} zed per dollar. Which description is correct?`),
      conventions: ['The percentage is the change in the value of the zed in dollars ÷ its old value.', ROUND_2, GIVEN],
      hints: ['Who made the change? Then find the zed’s own price in dollars.'],
      working: [
        { title: 'Value of the zed', text: `From $ 1 ÷ ${from} to $ 1 ÷ ${to}, a ${down ? 'fall' : 'rise'} of ${Math.abs(to - from)} ÷ ${to} = ${p(own)}` },
        { title: 'Name', text: `An official ${down ? 'cut' : 'rise'} in a par value is ${official.toLowerCase()}.` },
      ],
      explanation: 'An official change in a fixed par value is devaluation or revaluation, and its size is measured on the home currency’s own value.',
      correct: `${official} of ${p(own)}`,
      errors: [
        err(`${official} of ${p(dollar)}`, 'Measured the change in the dollar’s price, not the zed’s value.', 'The percentage asked for is on the value of the zed in dollars.', true),
        err(`${market} of ${p(own)}`, 'Used the market word for an official act.', 'A central bank changed the par value, so the market words do not apply.'),
        err(`${opposite} of ${p(own)}`, 'Got the direction of the change wrong.', `${down ? 'More' : 'Fewer'} zed per dollar means the zed is worth ${down ? 'less' : 'more'}.`),
      ],
    });
  }),
  verify(q) {
    const m = /from (\d+) zed per dollar to (\d+) zed per dollar/.exec(q.prompt.text);
    if (!m) return false;
    const [old, next] = [1 / Number(m[1]), 1 / Number(m[2])];
    const change = (Math.abs(next - old) / old) * 100;
    return answerText(q).startsWith(next < old ? 'Devaluation of ' : 'Revaluation of ') && showsPercent(q, change);
  },
};

// ---------------------------------------------------------------- c8: a bill in foreign currency

type BillCase = 'importer' | 'exporter' | 'foreign-buyer';

function rateMove(rng: Rng): [number, number] {
  const r0 = rng.step(72, 100, 4);
  const d = rng.pick([-8, -6, -4, 4, 6, 8]);
  return [r0, r0 + d];
}

export const rupeeBillTemplate: Template<McqQuestion> = {
  ...mcqMeta('rupee-bill', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<BillCase>(['importer', 'exporter', 'foreign-buyer']);
    const [r0, r1] = rateMove(rng);
    const name = firm(rng);
    if (kind === 'foreign-buyer') {
      const inDollars = rng.step(100, 500, 50);
      const price = inDollars * r1;
      const after = inDollars;
      const before = price / r0;
      const wrongWay = price / (r0 + (r0 - r1));
      return numericMcq(rng, {
        prompt: rich(`${name} sells a carton of goods at a rupee price of ${formatRupees(price)}. The rate moves from ₹ ${r0} to ₹ ${r1} per dollar. What is the dollar price of the carton to a foreign buyer at the new rate?`),
        conventions: ['The rupee price does not change.', 'Amounts in the options are in dollars, rounded to two decimal places.', GIVEN],
        hints: ['Divide the rupee price by the new rate.'],
        working: [{ title: 'Dollar price', text: `${formatRupees(price)} ÷ ${r1} = $ ${after.toFixed(2)}` }],
        explanation: r1 > r0 ? 'After depreciation, the same rupee price costs the foreign buyer fewer dollars, so exports look cheaper.' : 'After appreciation, the same rupee price costs the foreign buyer more dollars, so exports look dearer.',
        answer: after,
        format: foreignFormat('$'),
        errors: [
          err(before, 'Used the old rate.', 'The price is asked at the new rate.', true),
          err(wrongWay, 'Moved the rate the wrong way.', 'The rate change must be applied in the direction printed.'),
          err((after + before) / 2, 'Took the average of the two dollar prices.', 'Only the new rate applies.'),
        ],
      });
    }
    const amount = rng.step(10_000, 90_000, 5_000);
    const importer = kind === 'importer';
    const after = amount * r1;
    return numericMcq(rng, {
      prompt: rich(
        importer
          ? `${name} imports goods and owes ${dollars(amount)}. When the order was placed the rate was ₹ ${r0} per dollar; on the day of payment it is ₹ ${r1} per dollar. What is the rupee cost of the payment?`
          : `${name} exports goods and will receive ${dollars(amount)}. When the order was taken the rate was ₹ ${r0} per dollar; on the day of receipt it is ₹ ${r1} per dollar. What are the rupee proceeds?`,
      ),
      conventions: ['The amount is not hedged, so the rate on the day of settlement applies.', GIVEN],
      hints: ['Use the rate on the day the dollars change hands.'],
      working: [{ title: 'Rupee amount', text: `${dollars(amount)} × ₹ ${r1} = ${formatRupees(after)}` }],
      explanation: importer ? 'An importer pays more rupees when the rupee depreciates, and fewer when it appreciates.' : 'An exporter receives more rupees when the rupee depreciates, and fewer when it appreciates.',
      answer: after,
      format: RUPEES,
      errors: [
        err(amount * r0, 'Used the rate on the date of the order.', 'The dollars change hands on the later day.', true),
        err(amount * (2 * r0 - r1), 'Moved the rate the wrong way.', 'Apply the rate exactly as printed.'),
        err((amount * (r0 + r1)) / 2, 'Took the average of the two rates.', 'Only the rate on the day of settlement applies.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const rates = [...t.matchAll(/₹ (\d+)(?= to| per dollar)/g)].map((x) => Number(x[1]));
    const r1 = rates[rates.length - 1];
    if (r1 === undefined) return false;
    if (t.includes('rupee price of')) {
      const [price] = rupeesIn(t);
      return price !== undefined && answerIs(q, foreignFormat('$'), price / r1);
    }
    const amount = /\$ ([\d,]+)/.exec(t);
    return amount !== null && answerIs(q, RUPEES, Number((amount[1] ?? '').replace(/,/g, '')) * r1);
  },
};

// ---------------------------------------------------------------- c8: a foreign loan

export const foreignDebtTemplate: Template<McqQuestion> = {
  ...mcqMeta('foreign-debt-burden', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const x = rng.step(100_000, 900_000, 100_000);
    const i = rng.pick([5, 6, 8, 10]);
    const r0 = rng.step(72, 96, 4);
    const r1 = r0 + rng.pick([4, 6, 8, 10]);
    const due = (x * (100 + i)) / 100;
    const answer = due * (r1 - r0);
    return numericMcq(rng, {
      prompt: rich(`${firm(rng)} borrowed ${dollars(x)} abroad at ${i}% a year, when the rate was ₹ ${r0} per dollar, and did not hedge the loan. One year later it repays the loan with the year’s interest, when the rate is ₹ ${r1} per dollar. How much more in rupees does the repayment cost than it would have cost at the old rate?`),
      conventions: ['Interest is simple, paid with the principal at the end of the year.', GIVEN],
      hints: ['Find the dollars due first.', 'Each of those dollars costs more rupees.'],
      working: [
        { title: 'Dollars due', text: `${dollars(x)} + ${i}% = ${dollars(due)}` },
        { title: 'Extra rupees', text: `${dollars(due)} × (₹ ${r1} − ₹ ${r0}) = ${formatRupees(answer)}` },
      ],
      explanation: 'A depreciation raises the rupee cost of principal and interest alike, which raises the debt burden of an unhedged borrower.',
      answer,
      format: RUPEES,
      errors: [
        err(x * (r1 - r0), 'Left the interest out.', 'The interest is also payable in dollars, so it costs more rupees too.', true),
        err(due * r1 - x * r0, 'Compared the full repayment with the principal at the old rate.', 'The comparison is with the same repayment at the old rate.'),
        err((x * i * r1) / 100, 'Took the interest at the new rate only.', 'The whole repayment costs more, not just the interest.'),
        err((x * i * r0) / 100, 'Took the interest at the old rate.', 'That is the interest cost, not the extra cost from the change in the rate.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const x = /borrowed \$ ([\d,]+) abroad at (\d+)%/.exec(t);
    const r = [...t.matchAll(/₹ (\d+) per dollar/g)].map((m) => Number(m[1]));
    if (!x || r.length !== 2) return false;
    const principal = Number((x[1] ?? '').replace(/,/g, ''));
    const atOld = principal * (r[0] as number) * (1 + Number(x[2]) / 100);
    const atNew = principal * (r[1] as number) * (1 + Number(x[2]) / 100);
    return answerIs(q, RUPEES, Math.round(atNew - atOld));
  },
};
