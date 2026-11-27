/**
 * E05 recognition and reasoning templates: what supply is and what decides it (c1), the law of
 * supply (c2), movement along versus shift of the curve (c3), the degrees of elasticity (c4), what
 * decides elasticity (c6), and which way the market moves when a curve shifts (c8). Each verify
 * classifies the prompt on its own, from the printed words or figures, without the generator's choice.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  FARMERS,
  GOODS,
  MARKET_FIXED,
  NORMAL_CURVES,
  OTHERS_FIXED,
  amountOf,
  answerText,
  count,
  err,
  figureMcq,
  isWhole,
  mcqMeta,
  producer,
  rupees,
  showsValue,
  textMcq,
  unitsFormat,
  withRetries,
  type McqBody,
} from './E05.shared';

const lower = (s: string) => `${s.charAt(0).toLowerCase()}${s.slice(1)}`;

// ---------------------------------------------------------------- c1: supply is what is offered

export const offeredNotSoldTemplate: Template<McqQuestion> = {
  ...mcqMeta('supply-is-offered-not-sold', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const who = producer(rng);
    const p = rng.pick(good.prices);
    const stock = rng.step(1000, 9000, 100);
    const offered = stock * rng.pick([0.2, 0.3, 0.4, 0.6, 0.7, 0.8]);
    const sold = offered * rng.pick([0.5, 0.6, 0.75, 0.9]);
    if (!isWhole(offered) || !isWhole(sold)) return null;
    const text = `${who} holds a stock of ${amountOf(good, stock)}. At a price of ${rupees(p)} a ${good.unit}, it offers ${count(offered)} ${good.units} for sale during the week, and buyers take ${count(sold)} ${good.units}. What is its supply of ${good.name} for the week at this price?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Supply is about what sellers are willing and able to offer at a price.', 'What is offered may not all be sold.'],
      working: [
        { title: 'What supply means', text: 'The amount offered for sale at a price during a period.' },
        { title: 'Reading the figures', text: `${count(offered)} ${good.units} were offered, so that is the supply at ${rupees(p)}.` },
      ],
      explanation: `Supply is the ${count(offered)} ${good.units} offered for sale in the week. The stock is what could be offered later, and the sales are what buyers happened to take.`,
      answer: offered,
      errors: [
        err(sold, 'Took the quantity actually sold as the supply.', 'Supply is what is offered for sale, not what succeeds in being sold.', true),
        err(stock, 'Took the whole stock as the supply.', 'Stock is what the firm holds; supply is the part it offers at this price in this period.'),
        err(offered - sold, 'Gave the unsold part of the offer.', 'The unsold part is the gap between the offer and the sales, not the supply.'),
        err(stock - offered, 'Gave the stock held back.', 'That is what was not offered; supply is what was offered.'),
      ],
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const offered = Number(/it offers ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
    return showsValue(q, offered);
  },
};

// ---------------------------------------------------------------- c1: determinants of supply

const SUPPLY_FACTORS: [string, string][] = [
  ['The prices of the inputs used to make it', 'Input prices change the cost of production, so they change supply.'],
  ['The state of the technology used to produce it', 'Technology changes the cost of production, so it changes supply.'],
  ['The taxes and subsidies on its production', 'Taxes raise the cost of production and subsidies lower it, so they change supply.'],
  ['The number of sellers in the market', 'More sellers offer more at each price, so their number changes market supply.'],
  ['Sellers’ expectations of its future price', 'Sellers compare today’s price with the expected one when deciding how much to offer now.'],
  ['The prices of other goods the firm could make with the same resources', 'A dearer alternative draws resources away, so it changes supply.'],
];

const DEMAND_FACTORS: [string, string][] = [
  ['The income of its buyers', 'Income decides what buyers can afford: a demand factor.'],
  ['The tastes and preferences of its buyers', 'Tastes decide what buyers want: a demand factor.'],
  ['The number of buyers in the market', 'The number of buyers changes market demand, not what sellers offer.'],
  ['The credit available to its buyers', 'Easy loans let buyers purchase more: a demand factor.'],
];

export const determinantTemplate: Template<McqQuestion> = {
  ...mcqMeta('determinant-of-supply', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const askNot = rng.bool();
    const who = producer(rng);
    let correct: string;
    let errors: CommonError<string>[];
    if (askNot) {
      [correct] = rng.pick(DEMAND_FACTORS);
      errors = rng.shuffle(SUPPLY_FACTORS).slice(0, 3).map(([f, why], k) => err(f, `Took “${lower(f)}” as something that does not decide supply.`, why, k === 0 ? true : undefined));
    } else {
      [correct] = rng.pick(SUPPLY_FACTORS);
      errors = rng.shuffle(DEMAND_FACTORS).slice(0, 3).map(([f, why], k) => err(f, 'Picked a factor that works on demand, not supply.', why, k === 0 ? true : undefined));
    }
    const text = askNot
      ? `The planning team at ${who} is listing what decides the supply of ${good.name}. Which of these is not a determinant of supply?`
      : `The planning team at ${who} is listing what decides the supply of ${good.name}. Which of these is a determinant of supply?`;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Supply is about sellers: their costs, their alternatives and what they expect.', 'Factors that work on buyers decide demand.'],
      working: [{ title: 'Buyers or sellers?', text: `${correct} works on ${askNot ? 'buyers (demand)' : 'sellers (supply)'}.` }],
      explanation: askNot
        ? `${correct} works on buyers, so it is a determinant of demand, not of supply.`
        : `${correct} works on sellers, so it is a determinant of supply; the others work on buyers.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const a = answerText(q);
    const list = / not a determinant/.test(q.prompt.text) ? DEMAND_FACTORS : SUPPLY_FACTORS;
    return list.some(([f]) => f === a);
  },
};

// ---------------------------------------------------------------- c1: which way a determinant works

interface Direction {
  event: (good: string) => string;
  up: boolean;
  why: string;
}

const DIRECTIONS: Direction[] = [
  { event: (g) => `the government announces a new subsidy for producers of ${g}`, up: true, why: 'A subsidy lowers the cost of production, so more is offered at each price.' },
  { event: (g) => `new firms enter the ${g} industry`, up: true, why: 'More sellers mean more is offered at each price.' },
  { event: (g) => `automation lowers the cost of producing ${g}`, up: true, why: 'Better technology lowers cost, so more is offered at each price.' },
  { event: (g) => `producers of ${g} expect the price to fall sharply next month`, up: true, why: 'Sellers who expect a lower price later offer more now.' },
  { event: (g) => `the main raw material used for ${g} becomes cheaper`, up: true, why: 'A cheaper input lowers cost, so more is offered at each price.' },
  { event: (g) => `the price of another good, made with the same machines and workers as ${g}, falls sharply`, up: true, why: 'The alternative pays less, so resources move towards this good.' },
  { event: (g) => `the excise duty on ${g} is raised`, up: false, why: 'A commodity tax raises the cost of supplying the good, so less is offered at each price.' },
  { event: (g) => `wages in the ${g} industry rise steeply`, up: false, why: 'Wages are a cost of production, so less is offered at each price.' },
  { event: (g) => `producers of ${g} expect the price to rise sharply next month`, up: false, why: 'Sellers who expect a higher price later hold back and offer less now.' },
  { event: (g) => `an import quota cuts the inputs available for ${g}`, up: false, why: 'Restricted inputs make production fall.' },
  { event: (g) => `the price of another good, made with the same machines and workers as ${g}, rises sharply`, up: false, why: 'The alternative pays more, so resources move away from this good.' },
];

const SUPPLY_UP = 'Supply increases: the supply curve shifts to the right';
const SUPPLY_DOWN = 'Supply decreases: the supply curve shifts to the left';
const EXPANSION = 'Expansion of supply: an upward movement along the same supply curve';
const CONTRACTION = 'Contraction of supply: a downward movement along the same supply curve';

export const directionTemplate: Template<McqQuestion> = {
  ...mcqMeta('direction-of-a-determinant', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const d = rng.pick(DIRECTIONS);
    const text = `Suppose ${d.event(good.name)}, while the price of ${good.name} itself has not yet changed. What happens to the supply of ${good.name} today?`;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['Only the change named takes place.'],
      hints: ['Does the change make supplying this good more or less attractive at a given price?', 'The good’s own price has not changed, so think of the whole curve.'],
      working: [{ title: 'Reasoning', text: d.why }],
      explanation: `${d.why} The own price has not changed, so the whole supply curve shifts to the ${d.up ? 'right' : 'left'}.`,
      correct: d.up ? SUPPLY_UP : SUPPLY_DOWN,
      errors: [
        err(d.up ? SUPPLY_DOWN : SUPPLY_UP, 'Got the direction of the shift wrong.', d.why, true),
        err(EXPANSION, 'Treated it as a movement along the curve.', 'A movement along the curve needs a change in the good’s own price.'),
        err(CONTRACTION, 'Treated it as a movement along the curve.', 'A movement along the curve needs a change in the good’s own price.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const d = DIRECTIONS.find((x) => GOODS.some((g) => t.startsWith(`Suppose ${x.event(g.name)},`)));
    return d !== undefined && answerText(q) === (d.up ? SUPPLY_UP : SUPPLY_DOWN);
  },
};

// ---------------------------------------------------------------- c2: the law and its exception

const LAW_HOLDS: [string, string][] = [
  ['A farmer brings more wheat to the market after the wheat price rises', 'More is offered at a higher price: this is the law of supply at work.'],
  ['An oil mill offers less oil after the oil price falls', 'Less is offered at a lower price: this is the law of supply at work.'],
  ['A firm offers more at the same price after its input costs fall', 'The own price did not change: this is a shift of the curve, not a failure of the law.'],
  ['A firm offers less at the same price after a new tax on its product', 'The own price did not change: this is a shift of the curve, not a failure of the law.'],
];

const REASONS_WRONG: [string, string, string][] = [
  ['A higher price raises the cost of making the good', 'Took price as a cost.', 'Price is what the seller receives; a higher price widens the gap over cost.'],
  ['A higher price lowers the number of buyers', 'Gave a reason from the demand side.', 'That explains the law of demand, not why sellers offer more.'],
  ['Sellers are required to offer more when the price rises', 'Took the law as a rule imposed on sellers.', 'The law describes a choice made for profit, not a legal duty.'],
  ['Technology improves whenever the price rises', 'Confused the price with a determinant that shifts the curve.', 'Technology shifts the curve; the law is about the good’s own price.'],
];

const LAW_REASON = 'A higher price means greater profit, and so a greater incentive to produce and offer the good for sale';
const LABOUR = 'At very high wages, workers offer fewer hours of work than before';

export const lawTemplate: Template<McqQuestion> = {
  ...mcqMeta('law-of-supply-reason-and-exception', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = rng.pick(FARMERS);
    const good = rng.pick(GOODS);
    if (rng.bool()) {
      const shown = rng.shuffle(LAW_HOLDS);
      return textMcq(rng, {
        prompt: rich(`${who} is revising the law of supply for ${good.name} and for other markets. Other things remaining the same, which of these runs against the law of supply?`),
        conventions: [],
        hints: ['The law says quantity supplied moves in the same direction as the own price.', 'Look for a case where a higher price brings a smaller quantity offered.'],
        working: [{ title: 'Testing each case', text: 'Only the labour case shows a higher price (wage) bringing a smaller quantity offered.' }],
        explanation: 'Very high wages can lead workers to offer less work, because extra income matters less to them than leisure. That is the usual exception to the law of supply.',
        correct: LABOUR,
        errors: shown.slice(0, 3).map(([f, why], k) => err(f, 'Picked a case that does not break the law of supply.', why, k === 0 ? true : undefined)),
      });
    }
    return textMcq(rng, {
      prompt: rich(`${who} asks why producers of ${good.name} offer more for sale at a higher price, other things remaining the same. Which reason is right?`),
      conventions: [],
      hints: ['Why do firms produce at all?'],
      working: [{ title: 'The reason', text: 'Firms produce for profit, and at given costs a higher price means a higher profit.' }],
      explanation: 'With costs given, a higher price raises the profit from selling, so the incentive to produce and offer the good rises.',
      correct: LAW_REASON,
      errors: rng.shuffle(REASONS_WRONG).slice(0, 3).map(([f, mistake, why], k) => err(f, mistake, why, k === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    return answerText(q) === (/runs against/.test(q.prompt.text) ? LABOUR : LAW_REASON);
  },
};

// ---------------------------------------------------------------- c3: movement or shift

interface Change {
  text: (good: string, by: string) => string;
  answer: string;
}

const CHANGES: Change[] = [
  { text: (g, by) => `The market price of ${g} rises because buyers want more, and ${by} offers more for sale.`, answer: EXPANSION },
  { text: (g, by) => `The market price of ${g} falls, and ${by} offers less for sale.`, answer: CONTRACTION },
  { text: (g, by) => `${by} installs machines that lower the cost of making ${g}, and offers more at every price.`, answer: SUPPLY_UP },
  { text: (g, by) => `A raw material for ${g} becomes cheaper, and ${by} offers more at every price.`, answer: SUPPLY_UP },
  { text: (g, by) => `A flood damages the plant that ${by} uses for ${g}, and less is offered at every price.`, answer: SUPPLY_DOWN },
  { text: (g, by) => `A new tax is placed on ${g}, and ${by} offers less at every price.`, answer: SUPPLY_DOWN },
];

export const movementOrShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('movement-or-shift-of-supply', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const change = rng.pick(CHANGES);
    const answer = change.answer;
    const own = answer === EXPANSION || answer === CONTRACTION;
    const opposite: Record<string, string> = { [EXPANSION]: CONTRACTION, [CONTRACTION]: EXPANSION, [SUPPLY_UP]: SUPPLY_DOWN, [SUPPLY_DOWN]: SUPPLY_UP };
    const twin: Record<string, string> = { [EXPANSION]: SUPPLY_UP, [CONTRACTION]: SUPPLY_DOWN, [SUPPLY_UP]: EXPANSION, [SUPPLY_DOWN]: CONTRACTION };
    const twinText = twin[answer] as string;
    const rest = [EXPANSION, CONTRACTION, SUPPLY_UP, SUPPLY_DOWN].filter((x) => x !== answer && x !== twinText && x !== opposite[answer]);
    return textMcq(rng, {
      prompt: rich(`${change.text(good.name, producer(rng))} How is this change described?`),
      conventions: [],
      hints: ['Has the good’s own price changed, or something else?', 'Own price: a movement along the curve. Anything else: a shift of the curve.'],
      working: [{ title: 'Own price or another determinant?', text: own ? 'The good’s own price changed, so sellers move along the same curve.' : 'Something other than own price changed, so the whole curve shifts.' }],
      explanation: own ? 'A change in the good’s own price is a movement along the supply curve, called expansion or contraction.' : 'A change in any determinant other than own price shifts the supply curve, called an increase or decrease in supply.',
      correct: answer,
      errors: [
        err(twinText, own ? 'Treated a change in own price as a shift of the curve.' : 'Treated a change in another determinant as a movement along the curve.', own ? 'Only a change in another determinant shifts the curve.' : 'Only a change in the good’s own price moves sellers along the curve.', true),
        err(opposite[answer] as string, 'Got the direction wrong.', 'Check whether more or less is offered.'),
        ...rest.map((x) => err(x, 'Mixed up both the type and the direction of the change.', own ? 'The own price changed, so this is a movement.' : 'Another determinant changed, so this is a shift.')),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = answerText(q);
    const raised = /offers more/.test(t);
    const ownPrice = /^The market price of/.test(t);
    if (ownPrice) return a === (raised ? EXPANSION : CONTRACTION);
    return a === (raised ? SUPPLY_UP : SUPPLY_DOWN);
  },
};

const SHIFT_RIGHT: [string, string][] = [
  ['Producers adopt a cheaper method of production', 'A cheaper method lowers cost: more is offered at each price.'],
  ['The government gives producers a subsidy', 'A subsidy lowers cost: more is offered at each price.'],
  ['Several new firms enter the industry', 'More sellers offer more at each price.'],
  ['A key input becomes cheaper', 'A cheaper input lowers cost: more is offered at each price.'],
];
const SHIFT_LEFT: [string, string][] = [
  ['The government raises the excise duty on the good', 'A commodity tax raises cost: less is offered at each price.'],
  ['Wages in the industry rise', 'Wages are a cost: less is offered at each price.'],
  ['Several firms leave the industry', 'Fewer sellers offer less at each price.'],
  ['A labour strike stops many plants', 'A strike cuts what can be offered at each price.'],
];
const NO_SHIFT: [string, string, string][] = [
  ['The price of the good itself rises', 'Took a change in own price as a shift.', 'A change in own price is a movement along the curve.'],
  ['The price of the good itself falls', 'Took a change in own price as a shift.', 'A change in own price is a movement along the curve.'],
  ['Buyers’ incomes rise', 'Took a change on the demand side as a shift of supply.', 'Income moves the demand curve, not the supply curve.'],
];

export const whichShiftsTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-change-shifts-supply', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const right = rng.bool();
    const [correct, why] = rng.pick(right ? SHIFT_RIGHT : SHIFT_LEFT);
    const [opposite, oppositeWhy] = rng.pick(right ? SHIFT_LEFT : SHIFT_RIGHT);
    const others = rng.shuffle(NO_SHIFT).slice(0, 2);
    return textMcq(rng, {
      prompt: rich(`In the market for ${good.name}, which of these shifts the supply curve to the ${right ? 'right' : 'left'}?`),
      conventions: [],
      hints: ['A shift needs a change in something other than the good’s own price, on the sellers’ side.', `To the ${right ? 'right means more' : 'left means less'} is offered at each price.`],
      working: [{ title: 'Reasoning', text: why }],
      explanation: `${why} That is ${right ? 'an increase' : 'a decrease'} in supply.`,
      correct,
      errors: [
        err(opposite, 'Got the direction of the shift wrong.', oppositeWhy, true),
        ...others.map(([f, mistake, w]) => err(f, mistake, w)),
      ],
    });
  }),
  verify(q) {
    const a = answerText(q);
    const list = /to the right\?/.test(q.prompt.text) ? SHIFT_RIGHT : SHIFT_LEFT;
    return list.some(([f]) => f === a);
  },
};

// ---------------------------------------------------------------- c4: degrees of elasticity

const ZERO = 'Perfectly inelastic: Es = 0';
const LESS = 'Relatively less elastic: Es between 0 and 1';
const UNIT = 'Unit elastic: Es = 1';
const MORE = 'Relatively greater elastic: Es above 1';
const INFINITE = 'Perfectly elastic: Es is infinite';
const DEGREES = [ZERO, LESS, UNIT, MORE, INFINITE];

const degreeOf = (dp: number, dq: number) => (dq === 0 ? ZERO : dq < dp ? LESS : dq === dp ? UNIT : MORE);

export const degreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('degree-of-supply-elasticity', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const who = producer(rng);
    const kind = rng.pick(['zero', 'less', 'unit', 'more', 'infinite'] as const);
    const dp = rng.pick([5, 10, 15, 20, 25]);
    let text: string;
    let correct: string;
    let reason: string;
    if (kind === 'infinite') {
      const p = rng.pick(good.prices);
      text = `Sellers of ${good.name} will supply any quantity buyers ask for at ${rupees(p)} a ${good.unit}, and nothing at all at a lower price. How is this supply described?`;
      correct = INFINITE;
      reason = 'A tiny change in price brings a very large change in quantity supplied, and the curve is horizontal.';
    } else {
      const dq = kind === 'zero' ? 0 : kind === 'unit' ? dp : kind === 'less' ? dp - rng.pick([1, 2, 4]) : dp + rng.pick([5, 10, 15]);
      text = dq === 0
        ? `The price of ${good.name} rises by ${dp}%, but ${who} and every other seller offer exactly the same quantity as before. How is this supply described?`
        : `The price of ${good.name} rises by ${dp}%, and the quantity offered for sale by ${who} rises by ${dq}%. How is this supply described?`;
      correct = degreeOf(dp, dq);
      reason = dq === 0 ? 'Quantity does not respond at all, and the curve is vertical.' : `Es = ${dq}% ÷ ${dp}%, compared with 1.`;
    }
    const at = DEGREES.indexOf(correct);
    const near = (DEGREES[at + 1] ?? DEGREES[at - 1]) as string;
    const others = rng.shuffle(DEGREES.filter((x) => x !== correct && x !== near));
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [OTHERS_FIXED],
      hints: ['Es = percentage change in quantity supplied ÷ percentage change in price.', 'Compare the result with 0 and with 1.'],
      working: [{ title: 'Degree', text: reason }],
      explanation: `${reason} This is ${lower(correct)}.`,
      correct,
      errors: [
        err(near, 'Picked the neighbouring degree.', 'Compare the two percentage changes again.', true),
        ...others.map((x) => err(x, 'Misread the size of the response.', 'Compare the two percentage changes, or read what sellers do at the price.')),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = answerText(q);
    if (/any quantity/.test(t)) return a === INFINITE;
    const dp = Number(/rises by (\d+)%/.exec(t)?.[1]);
    if (/exactly the same quantity/.test(t)) return a === ZERO;
    const dq = Number(/for sale by .+? rises by (\d+)%/.exec(t)?.[1]);
    return a === degreeOf(dp, dq);
  },
};

// ---------------------------------------------------------------- c6: what decides elasticity

const MORE_ELASTIC: string[] = [
  'Firms are working well below full capacity',
  'Extra output adds very little to cost',
  'The good can be stored cheaply without losing value',
  'Key raw materials are easily and cheaply available',
  'Workers and machines can switch easily from making other goods',
  'The good is simple to make and takes little time to produce',
  'There are many producers and few barriers to entry',
  'Firms hold large stocks of materials and finished goods',
];
const LESS_ELASTIC: string[] = [
  'Firms are already working at full capacity',
  'Extra output raises cost sharply',
  'The good spoils quickly and cannot be stored',
  'Key raw materials are scarce and slow to arrive',
  'The work needs highly specialised workers who take years to train',
  'The good is complex to make and takes a long time to produce',
  'There are few producers and high barriers to entry',
  'Firms hold almost no stocks of materials or finished goods',
];

export const elasticityFactorTemplate: Template<McqQuestion> = {
  ...mcqMeta('what-decides-supply-elasticity', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const askMore = rng.bool();
    const pick = rng.int(0, MORE_ELASTIC.length - 1);
    const correct = (askMore ? MORE_ELASTIC : LESS_ELASTIC)[pick] as string;
    const against = askMore ? LESS_ELASTIC : MORE_ELASTIC;
    const pair = against[pick] as string;
    const rest = rng.shuffle(against.filter((x) => x !== pair)).slice(0, 2);
    const why = askMore ? 'That fact makes supply harder to adjust, so it lowers elasticity.' : 'That fact makes supply easier to adjust, so it raises elasticity.';
    return textMcq(rng, {
      prompt: rich(`Other things being equal, which of these makes the supply of ${good.name} ${askMore ? 'more' : 'less'} elastic?`),
      conventions: [],
      hints: ['The more easily sellers can change the quantity they produce, the more elastic supply is.'],
      working: [{ title: 'Ease of adjusting', text: `${correct}: supply is ${askMore ? 'easier' : 'harder'} to adjust when the price changes.` }],
      explanation: `${correct}, so sellers ${askMore ? 'can respond readily' : 'cannot respond readily'} to a change in price, and supply is ${askMore ? 'more' : 'less'} elastic.`,
      correct,
      errors: [
        err(pair, 'Picked the opposite fact.', why, true),
        ...rest.map((x) => err(x, 'Read the effect the wrong way round.', why)),
      ],
    });
  }),
  verify(q) {
    const a = answerText(q);
    return (/ more elastic\?/.test(q.prompt.text) ? MORE_ELASTIC : LESS_ELASTIC).includes(a);
  },
};

const VERY_SHORT = 'Within a day or two, before any more can be produced';
const SHORT = 'Over a few months, with the existing plants used more intensively';
const LONG = 'Over several years, when new plants can be built and new firms can enter';
const SAME = 'The response is the same over every period';

export const timePeriodTemplate: Template<McqQuestion> = {
  ...mcqMeta('time-period-and-supply-elasticity', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const askMost = rng.bool();
    const correct = askMost ? LONG : VERY_SHORT;
    const opposite = askMost ? VERY_SHORT : LONG;
    return textMcq(rng, {
      prompt: rich(`The price of ${good.name} rises and stays higher. Over which period is the quantity supplied likely to respond ${askMost ? 'most' : 'least'}?`),
      conventions: [OTHERS_FIXED],
      hints: ['What can sellers change when they have more time?'],
      working: [{ title: 'Time to adjust', text: 'The longer the period, the more sellers can find resources, build plants and enter the market.' }],
      explanation: 'The longer the period, the more responsive the quantity supplied and the greater the elasticity of supply.',
      correct,
      errors: [
        err(opposite, 'Read the effect of time the wrong way round.', 'A longer period gives sellers more room to adjust, so supply is more elastic.', true),
        err(SHORT, 'Stopped at the middle period.', 'The response grows as the period lengthens, so the extreme period is the answer.'),
        err(SAME, 'Ignored the time needed to adjust.', 'Supply takes time to adjust, so the response differs with the period.'),
      ],
    });
  }),
  verify(q) {
    return answerText(q) === (/respond most\?/.test(q.prompt.text) ? LONG : VERY_SHORT);
  },
};

// ---------------------------------------------------------------- c8: which way the market moves

const PRICE_UP_Q_UP = 'Price rises and quantity rises';
const PRICE_DOWN_Q_DOWN = 'Price falls and quantity falls';
const PRICE_UP_Q_DOWN = 'Price rises and quantity falls';
const PRICE_DOWN_Q_UP = 'Price falls and quantity rises';

interface Shock {
  text: (good: string) => string;
  curve: 'demand' | 'supply';
  up: boolean;
}

const SHOCKS: Shock[] = [
  { text: (g) => `Floods damage many of the units producing ${g}`, curve: 'supply', up: false },
  { text: (g) => `The excise duty on ${g} is raised`, curve: 'supply', up: false },
  { text: (g) => `A strike closes many plants making ${g}`, curve: 'supply', up: false },
  { text: (g) => `A better method lowers the cost of making ${g}`, curve: 'supply', up: true },
  { text: (g) => `New firms start producing ${g}`, curve: 'supply', up: true },
  { text: (g) => `Buyers’ tastes move strongly in favour of ${g}`, curve: 'demand', up: true },
  { text: (g) => `Buyers’ tastes move strongly away from ${g}`, curve: 'demand', up: false },
  { text: (g) => `The market for ${g} gains many new buyers`, curve: 'demand', up: true },
  { text: (g) => `Many buyers of ${g} leave the market`, curve: 'demand', up: false },
];

const effectOf = (s: Shock) =>
  s.curve === 'demand' ? (s.up ? PRICE_UP_Q_UP : PRICE_DOWN_Q_DOWN) : s.up ? PRICE_DOWN_Q_UP : PRICE_UP_Q_DOWN;

export const shiftEffectTemplate: Template<McqQuestion> = {
  ...mcqMeta('effect-of-a-shift-on-equilibrium', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const s = rng.pick(SHOCKS);
    const correct = effectOf(s);
    const opposite: Record<string, string> = { [PRICE_UP_Q_UP]: PRICE_DOWN_Q_DOWN, [PRICE_DOWN_Q_DOWN]: PRICE_UP_Q_UP, [PRICE_UP_Q_DOWN]: PRICE_DOWN_Q_UP, [PRICE_DOWN_Q_UP]: PRICE_UP_Q_DOWN };
    const others = [PRICE_UP_Q_UP, PRICE_DOWN_Q_DOWN, PRICE_UP_Q_DOWN, PRICE_DOWN_Q_UP].filter((x) => x !== correct && x !== opposite[correct]);
    const moved = `${s.curve === 'demand' ? 'Demand' : 'Supply'} ${s.up ? 'increases' : 'decreases'}`;
    return textMcq(rng, {
      prompt: rich(`${s.text(good.name)}. What happens to the equilibrium price and quantity of ${good.name}?`),
      conventions: [MARKET_FIXED, NORMAL_CURVES],
      hints: ['First decide which curve moves, and in which direction.', 'Then ask whether there is excess demand or excess supply at the old price.'],
      working: [
        { title: 'Which curve', text: `${moved}, so the ${s.curve} curve shifts to the ${s.up ? 'right' : 'left'}.` },
        { title: 'At the old price', text: correct.startsWith('Price rises') ? 'Buyers want more than sellers offer, so the price is pushed up.' : 'Sellers offer more than buyers want, so the price is pushed down.' },
      ],
      explanation: `${moved}. The market settles where the new curve meets the other one: ${lower(correct)}.`,
      correct,
      errors: [
        err(opposite[correct] as string, 'Moved the curve the wrong way.', `${moved}, so the ${s.curve} curve shifts to the ${s.up ? 'right' : 'left'}.`, true),
        ...others.map((x) => err(x, `Treated a change in ${s.curve} as a change in ${s.curve === 'demand' ? 'supply' : 'demand'}.`, s.curve === 'demand' ? 'A shift of demand moves price and quantity in the same direction.' : 'A shift of supply moves price and quantity in opposite directions.')),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const s = SHOCKS.find((x) => GOODS.some((g) => t.startsWith(`${x.text(g.name)}.`)));
    return s !== undefined && answerText(q) === effectOf(s);
  },
};

const UNCHANGED_UP = 'Price stays the same and quantity rises';
const UNCHANGED_DOWN = 'Price stays the same and quantity falls';

export const bothShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('both-curves-shift', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const up = rng.bool();
    const dShift = rng.step(100, 600, 50);
    const sShift = rng.pick([dShift, dShift + rng.step(50, 200, 50), Math.max(50, dShift - rng.step(50, 200, 50))]);
    const way = up ? 'more' : 'less';
    const text = `In the market for ${good.name}, buyers now want ${count(dShift)} ${good.units} ${way} at every price, and sellers now offer ${count(sShift)} ${good.units} ${way} at every price. What happens to the equilibrium price and quantity?`;
    const correct = equalOrWhich(up, dShift, sShift);
    const wrongDirection = up ? PRICE_UP_Q_DOWN : PRICE_DOWN_Q_UP;
    const rival = dShift === sShift ? (up ? PRICE_UP_Q_UP : PRICE_DOWN_Q_DOWN) : correct === PRICE_UP_Q_UP || correct === PRICE_DOWN_Q_DOWN ? (up ? PRICE_DOWN_Q_UP : PRICE_UP_Q_DOWN) : up ? PRICE_UP_Q_UP : PRICE_DOWN_Q_DOWN;
    const flat = up ? UNCHANGED_UP : UNCHANGED_DOWN;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [MARKET_FIXED, NORMAL_CURVES],
      hints: ['Both curves move the same way, so quantity must move that way too.', 'Price depends on which shift is larger at the old price.'],
      working: [
        { title: 'Quantity', text: `Both curves shift to the ${up ? 'right' : 'left'}, so the quantity traded ${up ? 'rises' : 'falls'}.` },
        { title: 'Price', text: dShift === sShift ? 'At the old price the two changes cancel, so no shortage or surplus appears.' : `At the old price the market has excess ${(dShift > sShift) === up ? 'demand' : 'supply'} of ${count(Math.abs(dShift - sShift))} ${good.units}.` },
      ],
      explanation: dShift === sShift
        ? 'With equal shifts the market still clears at the old price, and only the quantity changes.'
        : `The gap at the old price pushes the price ${(dShift > sShift) === up ? 'up' : 'down'}, while the quantity ${up ? 'rises' : 'falls'} because both curves moved the same way.`,
      correct,
      errors: [
        dShift === sShift
          ? err(rival, 'Let the price move although the two shifts are equal.', 'Equal shifts leave no gap between buyers and sellers at the old price, so the price stays.', true)
          : err(rival, 'Compared the two shifts the wrong way round.', 'A larger rise in demand than in supply leaves a shortage at the old price; a larger rise in supply leaves a surplus. Falls work the other way.', true),
        err(wrongDirection, 'Let quantity move against both curves.', 'When both curves shift the same way, quantity moves that way.'),
        ...(correct === flat ? [err(up ? PRICE_DOWN_Q_DOWN : PRICE_UP_Q_UP, 'Moved both curves the wrong way.', 'Read whether more or less is wanted and offered.')] : [err(flat, 'Assumed the two shifts cancel on price.', 'They cancel only when the two shifts are equal.')]),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /want ([\d,]+) .*? (more|less) at every price, and sellers now offer ([\d,]+) /.exec(t);
    const d = Number(m?.[1]?.replace(/,/g, ''));
    const s = Number(m?.[3]?.replace(/,/g, ''));
    return answerText(q) === equalOrWhich(m?.[2] === 'more', d, s);
  },
};

/** Both curves shift the same way by `d` and `s` units at every price. */
function equalOrWhich(up: boolean, d: number, s: number): string {
  if (d === s) return up ? UNCHANGED_UP : UNCHANGED_DOWN;
  const gapUp = up ? d > s : s > d; // excess demand at the old price
  if (up) return gapUp ? PRICE_UP_Q_UP : PRICE_DOWN_Q_UP;
  return gapUp ? PRICE_UP_Q_DOWN : PRICE_DOWN_Q_DOWN;
}
