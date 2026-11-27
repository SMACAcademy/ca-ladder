/**
 * E03 recognition and reasoning templates: determinants of demand (c1), the law and its exceptions
 * (c2), movement along versus shift of the curve (c3), degrees of elasticity (c4), the total outlay
 * method (c6) and the classes of goods by income elasticity (c7). Each verify classifies the prompt
 * on its own, from marker words or by recomputing outlays, without the generator's choice.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  GOODS,
  OTHERS_FIXED,
  amountOf,
  answerText,
  count,
  err,
  mcqMeta,
  numbersIn,
  person,
  rowOf,
  rupees,
  seller,
  textMcq,
  withRetries,
  type McqBody,
} from './E03.shared';

const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const CITIES = ['Pune', 'Indore', 'Kochi', 'Nagpur', 'Mysuru', 'Guwahati', 'Surat', 'Patna', 'Vijayawada', 'Ludhiana'] as const;

// ---------------------------------------------------------------- c1: determinants of demand

const DEMAND_FACTORS: [string, string][] = [
  ['The income of buyers', 'Income decides what buyers can afford, so it changes demand.'],
  ['The prices of substitute goods', 'A dearer substitute sends buyers to this good, so it changes demand.'],
  ['The prices of complementary goods', 'A dearer complement makes using this good costlier, so it changes demand.'],
  ['Buyers’ tastes and preferences', 'Tastes decide how much buyers want the good at each price.'],
  ['Buyers’ expectations about future prices', 'Expecting a price rise, buyers buy more now, so expectations change demand.'],
  ['The size and make-up of the population', 'More buyers, or more buyers of a certain age, change market demand.'],
  ['How income is distributed among households', 'A more equal or less equal spread of income changes what is bought.'],
  ['The availability of credit to buyers', 'Easy loans let buyers purchase more, especially of costly durable goods.'],
  ['Government subsidies paid to buyers of the good', 'A consumer subsidy encourages buying, so government policy changes demand.'],
];

const SUPPLY_FACTORS: [string, string][] = [
  ['The cost of the raw materials used to make it', 'Raw-material costs change what sellers offer: a supply factor.'],
  ['The technology used to produce it', 'Technology changes the cost of producing the good: a supply factor.'],
  ['The number of firms producing it', 'The number of producers changes what is offered for sale: a supply factor.'],
  ['The wages paid to the workers who make it', 'Wages are a cost of production: a supply factor.'],
];

export const determinantTemplate: Template<McqQuestion> = {
  // v2: government policy (a subsidy paid to buyers) is one of the determinants of demand.
  ...mcqMeta('determinant-of-demand', 'c1', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const askNot = rng.bool();
    const who = person(rng);
    const city = rng.pick(CITIES);
    let correct: string;
    let errors: CommonError<string>[];
    if (askNot) {
      const [c] = rng.pick(SUPPLY_FACTORS);
      correct = c;
      errors = rng.shuffle(DEMAND_FACTORS).slice(0, 3).map(([f, why], k) => err(f, `Took “${f.charAt(0).toLowerCase()}${f.slice(1)}” as a supply factor.`, why, k === 0 ? true : undefined));
    } else {
      const [c] = rng.pick(DEMAND_FACTORS);
      correct = c;
      errors = rng.shuffle(SUPPLY_FACTORS).slice(0, 3).map(([f, why], k) => err(f, 'Picked a factor that works on supply, not demand.', why, k === 0 ? true : undefined));
    }
    const text = askNot
      ? `${who} is listing what decides the demand for ${good.name} in ${city}. Which of these is not a determinant of demand?`
      : `${who} is listing what decides the demand for ${good.name} in ${city}. Which of these is a determinant of demand?`;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Demand is about buyers: what they want, can afford and expect.', 'Factors that change the cost of making the good work on supply.'],
      working: [{ title: 'Buyers or sellers?', text: `${correct} works on ${askNot ? 'sellers (supply)' : 'buyers (demand)'}.` }],
      explanation: askNot
        ? `${correct} changes the cost of producing the good, so it is a determinant of supply, not of demand.`
        : `${correct} works on buyers, so it is a determinant of demand; the others change the cost of production and so work on supply.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const supply = SUPPLY_FACTORS.map(([f]) => f);
    const demand = DEMAND_FACTORS.map(([f]) => f);
    const a = answerText(q);
    return / not a determinant/.test(q.prompt.text) ? supply.includes(a) : demand.includes(a);
  },
};

// ---------------------------------------------------------------- c2: the law and its exceptions

type Exception = 'giffen' | 'veblen' | 'necessity' | 'expect' | 'normal';

const EXCEPTION_TEXT: Record<Exception, string> = {
  giffen: 'A Giffen good',
  veblen: 'A Veblen (conspicuous) good',
  necessity: 'A conspicuous necessity',
  expect: 'Expectation of a further price change',
  normal: 'No exception: the law of demand holds',
};

const EXCEPTION_WHY: Record<Exception, string> = {
  giffen: 'A Giffen good is an inferior staple whose price rise makes poor buyers buy more of it, because they can no longer afford dearer foods.',
  veblen: 'A Veblen good is bought for show: a higher price makes it a stronger sign of status.',
  necessity: 'A conspicuous necessity is bought even at a higher price because it has become part of the expected standard of living.',
  expect: 'When buyers expect the price to rise further, they buy more now, even at a higher price.',
  normal: 'When quantity demanded moves opposite to price, the law of demand holds.',
};

const CONFUSED: Record<Exception, Exception> = {
  giffen: 'veblen',
  veblen: 'giffen',
  necessity: 'veblen',
  expect: 'giffen',
  normal: 'giffen',
};

function exceptionScene(rng: Rng, kind: Exception): string {
  const city = rng.pick(CITIES);
  switch (kind) {
    case 'giffen': {
      const staple = rng.pick(['coarse millet', 'broken rice', 'jowar', 'cheap bread']);
      const dear = rng.pick(['vegetables and pulses', 'milk and fruit', 'eggs and pulses']);
      return `In a poor district near ${city}, the price of ${staple} rises. Families who spend most of their income on it can no longer afford ${dear}, so they buy more ${staple}, not less.`;
    }
    case 'veblen': {
      const item = rng.pick(['a designer handbag label', 'a luxury watch brand', 'a rare imported perfume', 'a diamond jewellery line']);
      return `A store in ${city} raises the price of ${item}, and wealthy buyers buy more of it, because the higher price makes it a sign of status.`;
    }
    case 'necessity': {
      const item = rng.pick(['refrigerators', 'smartphones', 'television sets', 'washing machines']);
      return `The price of ${item} has risen, yet households in ${city} keep buying them as before, because they have become part of the standard of living everyone expects.`;
    }
    case 'expect': {
      const item = rng.pick(['onions', 'gold', 'cooking oil', 'cement']);
      return `The price of ${item} rises in ${city}, and buyers, expecting it to rise further next week, buy more now.`;
    }
    case 'normal': {
      const item = rng.pick(['apples', 'notebooks', 'bananas', 'biscuits']);
      return `The price of ${item} falls in ${city}, and buyers there buy more of them.`;
    }
  }
}

/** Marker words that pick out each scene. */
const EXCEPTION_MARKER: [Exception, RegExp][] = [
  ['giffen', /spend most of their income/],
  ['veblen', /sign of status/],
  ['necessity', /standard of living/],
  ['expect', /expecting it to rise further/],
  ['normal', /falls in .+, and buyers there buy more/],
];

export const exceptionTemplate: Template<McqQuestion> = {
  ...mcqMeta('law-exception-identify', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<Exception>(['giffen', 'veblen', 'necessity', 'expect', 'normal']);
    const others = (Object.keys(EXCEPTION_TEXT) as Exception[]).filter((k) => k !== kind);
    const errors = others.map((k) =>
      err(EXCEPTION_TEXT[k], `Took the case as ${EXCEPTION_TEXT[k].charAt(0).toLowerCase()}${EXCEPTION_TEXT[k].slice(1)}.`, EXCEPTION_WHY[k], k === CONFUSED[kind] ? true : undefined),
    );
    return textMcq(rng, {
      prompt: rich(`${exceptionScene(rng, kind)} Which of these best describes the case?`),
      conventions: [],
      hints: ['First ask whether quantity moved with price or against it.', 'Then ask why: poverty, show, habit of living standard, or expectation.'],
      working: [{ title: 'Reading the case', text: EXCEPTION_WHY[kind] }],
      explanation: `${EXCEPTION_TEXT[kind]}. ${EXCEPTION_WHY[kind]}`,
      correct: EXCEPTION_TEXT[kind],
      errors,
    });
  }),
  verify(q) {
    const hit = EXCEPTION_MARKER.filter(([, m]) => m.test(q.prompt.text)).map(([k]) => k);
    return hit.length === 1 && answerText(q) === EXCEPTION_TEXT[hit[0] as Exception];
  },
};

interface Reason {
  ask: (rng: Rng) => string;
  marker: RegExp;
  correct: string;
  wrong: [string, string, string, boolean?][];
}

const GIFFEN_RIGHT = 'Its negative income effect is stronger than its substitution effect.';
const INFERIOR_ONLY = 'Its income effect is negative but weaker than its substitution effect.';
const SHOW = 'A higher price makes it a stronger mark of status for wealthy buyers.';
const SPECULATE = 'Buyers expect its price to rise further, so they buy now.';
const STANDARD = 'It has become part of the accepted standard of living, so households feel they must have it.';

const REASONS: Reason[] = [
  {
    ask: (rng) => `${person(rng)} notices that poor families buy more of a cheap staple when its price rises. Why does the demand curve of such a Giffen good slope upward?`,
    marker: /Giffen good slope upward/,
    correct: GIFFEN_RIGHT,
    wrong: [
      [INFERIOR_ONLY, 'Described an inferior good that still obeys the law.', 'When the income effect is weaker, quantity still rises as price falls; a Giffen good needs the negative income effect to win.', true],
      [SHOW, 'Mixed it up with a Veblen good.', 'A Giffen good is a cheap staple of the poor, not a status symbol.'],
      [SPECULATE, 'Mixed it up with buying ahead of a price rise.', 'A Giffen good is explained by income and substitution effects, not by expectations.'],
    ],
  },
  {
    ask: (rng) => `A jeweller in ${rng.pick(CITIES)} raises prices and sells more. Why can demand for a Veblen good rise when its price rises?`,
    marker: /Veblen good rise when its price rises/,
    correct: SHOW,
    wrong: [
      [GIFFEN_RIGHT, 'Mixed it up with a Giffen good.', 'The Giffen case is about poor buyers and a cheap inferior staple, not luxury goods.', true],
      [STANDARD, 'Mixed it up with a conspicuous necessity.', 'A conspicuous necessity is bought from habit of living standard; a Veblen good is bought to show off wealth.'],
      [SPECULATE, 'Mixed it up with buying ahead of a price rise.', 'Veblen demand comes from display, not from expectations.'],
    ],
  },
  {
    ask: (rng) => `Households in ${rng.pick(CITIES)} keep buying ${rng.pick(['refrigerators', 'smartphones', 'television sets'])} after a price rise. Why is such a conspicuous necessity still bought at the higher price?`,
    marker: /conspicuous necessity still bought/,
    correct: STANDARD,
    wrong: [
      [SHOW, 'Mixed it up with a Veblen good.', 'A conspicuous necessity is bought because everyone is expected to have it, not because a high price shows status.', true],
      [GIFFEN_RIGHT, 'Mixed it up with a Giffen good.', 'A Giffen good is a cheap inferior staple; household appliances are not.'],
      [SPECULATE, 'Mixed it up with buying ahead of a price rise.', 'The buying goes on whatever buyers expect about future prices.'],
    ],
  },
  {
    ask: (rng) => `During a shortage of ${rng.pick(['onions', 'cement', 'cooking gas cylinders', 'sugar'])}, buyers purchase more as the price rises. What explains this?`,
    marker: /During a shortage of/,
    correct: SPECULATE,
    wrong: [
      [GIFFEN_RIGHT, 'Called it a Giffen good.', 'Nothing in the case is about a cheap staple crowding out dearer foods; buyers are acting on expected prices.', true],
      [SHOW, 'Called it a Veblen good.', 'Buyers are not after status; they fear higher prices later.'],
      [STANDARD, 'Called it a conspicuous necessity.', 'The extra buying comes from the shortage and expected prices, not from living standards.'],
    ],
  },
];

const NOT_REASONS: [string, string][] = [
  ['Sellers offer more of a good at higher prices.', 'That is the law of supply, which is about sellers, not buyers.'],
  ['A high price can make a good a sign of status.', 'That explains an exception to the law (Veblen goods), not the downward slope.'],
];
const SLOPE_REASONS: [string, string][] = [
  ['Marginal utility falls as more units are consumed.', 'Diminishing marginal utility means buyers pay less for extra units: a reason for the downward slope.'],
  ['A lower price raises buyers’ real income (the income effect).', 'The income effect of a price fall lets buyers buy more: a reason for the downward slope.'],
  ['A lower price makes the good cheaper than its substitutes (the substitution effect).', 'Buyers switch towards the cheaper good: a reason for the downward slope.'],
  ['New buyers enter the market at a lower price.', 'More buyers at a lower price: a reason for the downward slope.'],
  ['A cheaper good is put to more uses.', 'Goods with several uses are used more widely when cheap: a reason for the downward slope.'],
];

export const lawReasonTemplate: Template<McqQuestion> = {
  ...mcqMeta('law-reasons', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const variant = rng.int(0, REASONS.length);
    if (variant === REASONS.length) {
      const [correct, why] = rng.pick(NOT_REASONS);
      const wrong = rng.shuffle(SLOPE_REASONS).slice(0, 3);
      return textMcq(rng, {
        prompt: rich(`${person(rng)} is revising why a demand curve normally slopes downward from left to right. Which of these is not one of the reasons?`),
        conventions: [],
        hints: ['The reasons are all about buyers responding to a lower price.'],
        working: [{ title: 'Not a reason', text: `${correct} ${why}` }],
        explanation: `${correct} ${why} The other statements each explain why more is bought at a lower price.`,
        correct,
        errors: wrong.map(([f, w], k) => err(f, 'Picked a genuine reason for the downward slope.', w, k === 0 ? true : undefined)),
      });
    }
    const r = REASONS[variant] as Reason;
    return textMcq(rng, {
      prompt: rich(r.ask(rng)),
      conventions: [],
      hints: ['Ask who the buyers are and why the price rise does not put them off.'],
      working: [{ title: 'Explanation', text: r.correct }],
      explanation: r.correct,
      correct: r.correct,
      errors: r.wrong.map(([f, m, w, key]) => err(f, m, w, key === true ? true : undefined)),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = answerText(q);
    if (/not one of the reasons/.test(t)) return NOT_REASONS.some(([f]) => f === a);
    const r = REASONS.filter((x) => x.marker.test(t));
    return r.length === 1 && r[0]?.correct === a;
  },
};

// ---------------------------------------------------------------- c3: movement along versus shift

type Outcome = 'ext' | 'con' | 'inc' | 'dec';

const OUTCOME_TEXT: Record<Outcome, string> = {
  ext: 'An extension of demand: a movement down along the same demand curve',
  con: 'A contraction of demand: a movement up along the same demand curve',
  inc: 'An increase in demand: the demand curve shifts to the right',
  dec: 'A decrease in demand: the demand curve shifts to the left',
};

interface Market {
  good: string;
  sub: string;
  comp: string;
}

const MARKETS: Market[] = [
  { good: 'tea', sub: 'coffee', comp: 'sugar' },
  { good: 'butter', sub: 'margarine', comp: 'bread' },
  { good: 'cars', sub: 'motorcycles', comp: 'petrol' },
  { good: 'fountain pens', sub: 'ball pens', comp: 'ink' },
  { good: 'printers', sub: 'photocopying services', comp: 'ink cartridges' },
  { good: 'cricket bats', sub: 'hockey sticks', comp: 'cricket balls' },
];

/** Events and what they do to the demand for the market's good, in plain words. */
function events(m: Market): [string, Outcome][] {
  return [
    [`The price of ${m.good} falls.`, 'ext'],
    [`The price of ${m.good} rises.`, 'con'],
    [`The price of ${m.sub} rises.`, 'inc'],
    [`The price of ${m.sub} falls.`, 'dec'],
    [`The price of ${m.comp} rises.`, 'dec'],
    [`The price of ${m.comp} falls.`, 'inc'],
    [`Consumers’ incomes rise (${m.good}: a normal good).`, 'inc'],
    [`Consumers’ incomes fall (${m.good}: a normal good).`, 'dec'],
    [`Buyers’ tastes turn towards ${m.good}.`, 'inc'],
    [`Buyers expect the price of ${m.good} to rise next month.`, 'inc'],
  ];
}

/** Classifies one event sentence for a market by its own rules (the verify route). */
function classify(sentence: string, m: Market): Outcome | null {
  const price = /The price of (.+) (falls|rises)\./.exec(sentence);
  if (price) {
    const [, item, way] = price;
    const up = way === 'rises';
    if (item === m.good) return up ? 'con' : 'ext';
    if (item === m.sub) return up ? 'inc' : 'dec';
    if (item === m.comp) return up ? 'dec' : 'inc';
    return null;
  }
  if (/incomes rise \(.+: a normal good\)/.test(sentence)) return 'inc';
  if (/incomes fall \(.+: a normal good\)/.test(sentence)) return 'dec';
  if (/tastes turn towards/.test(sentence)) return 'inc';
  if (/expect the price of .+ to rise/.test(sentence)) return 'inc';
  return null;
}

const marketOf = (t: string) => MARKETS.find((m) => t.includes(`demand for ${m.good}`));

const KEY_FOR: Record<Outcome, Outcome> = { ext: 'inc', con: 'dec', inc: 'ext', dec: 'con' };
const OUTCOME_WHY: Record<Outcome, string> = {
  ext: 'A fall in the good’s own price moves buyers down along the same curve.',
  con: 'A rise in the good’s own price moves buyers up along the same curve.',
  inc: 'A change in a determinant other than the good’s own price shifts the whole curve; this one raises demand at every price.',
  dec: 'A change in a determinant other than the good’s own price shifts the whole curve; this one lowers demand at every price.',
};

export const movementOrShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('movement-or-shift', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick(MARKETS);
    const [event, outcome] = rng.pick(events(m));
    const others = (Object.keys(OUTCOME_TEXT) as Outcome[]).filter((o) => o !== outcome);
    const errors = others.map((o) =>
      err(
        OUTCOME_TEXT[o],
        o === KEY_FOR[outcome]
          ? outcome === 'ext' || outcome === 'con'
            ? 'Treated a change in the good’s own price as a shift of the curve.'
            : 'Treated a change in another determinant as a movement along the curve.'
          : 'Got the direction or the type of change wrong.',
        OUTCOME_WHY[outcome],
        o === KEY_FOR[outcome] ? true : undefined,
      ),
    );
    return textMcq(rng, {
      prompt: rich(`${event} What happens to the demand for ${m.good}?`),
      conventions: [OTHERS_FIXED, `${m.sub.charAt(0).toUpperCase()}${m.sub.slice(1)} and ${m.good} are substitutes; ${m.comp} and ${m.good} are complements.`],
      hints: ['Only a change in the good’s own price moves buyers along its demand curve.', 'Any other determinant shifts the whole curve.'],
      working: [{ title: 'Own price or another determinant?', text: OUTCOME_WHY[outcome] }],
      explanation: `${OUTCOME_TEXT[outcome]}. ${OUTCOME_WHY[outcome]}`,
      correct: OUTCOME_TEXT[outcome],
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = marketOf(t);
    if (!m) return false;
    const sentence = t.split(' What happens')[0] ?? '';
    const o = classify(sentence, m);
    return o !== null && answerText(q) === OUTCOME_TEXT[o];
  },
};

type Ask = 'right' | 'left' | 'ext';

export const shiftCauseTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-change-shifts-demand', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick(MARKETS);
    const ask = rng.pick<Ask>(['right', 'left', 'ext']);
    const want: Outcome = ask === 'right' ? 'inc' : ask === 'left' ? 'dec' : 'ext';
    const keyOutcome: Outcome = KEY_FOR[want];
    const all = events(m);
    const [correct] = rng.pick(all.filter(([, o]) => o === want));
    const [keyEvent] = rng.pick(all.filter(([, o]) => o === keyOutcome));
    const rest = rng.shuffle(all.filter(([, o]) => o !== want && o !== keyOutcome)).slice(0, 2);
    const why = (o: Outcome) => OUTCOME_WHY[o].replace('this one', 'here it');
    const errors = [
      err(
        keyEvent,
        want === 'ext' ? 'Picked a shift of the curve instead of a movement along it.' : 'Picked a change in the good’s own price, which moves buyers along the curve.',
        why(keyOutcome),
        true,
      ),
      ...rest.map(([e, o]) => err(e, o === 'ext' || o === 'con' ? 'Picked a movement along the curve.' : 'Picked a shift in the other direction.', why(o))),
    ];
    const question =
      ask === 'right'
        ? `Which of these shifts the demand curve for ${m.good} to the right?`
        : ask === 'left'
          ? `Which of these shifts the demand curve for ${m.good} to the left?`
          : `Which of these causes an extension of demand for ${m.good}, a movement down along its demand curve?`;
    return textMcq(rng, {
      prompt: rich(`In ${rng.pick(CITIES)}, ${m.sub} and ${m.good} are substitutes, while ${m.comp} and ${m.good} are complements. ${question}`),
      conventions: [OTHERS_FIXED, `${m.good.charAt(0).toUpperCase()}${m.good.slice(1)}: a normal good.`],
      hints: ['A change in the good’s own price is a movement along the curve.', 'A dearer substitute or a cheaper complement raises demand at every price.'],
      working: [{ title: 'The change asked for', text: `${correct} ${OUTCOME_WHY[want]}` }],
      explanation: `${correct} ${OUTCOME_WHY[want]}`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = MARKETS.find((x) => t.includes(`curve for ${x.good}`) || t.includes(`demand for ${x.good},`));
    if (!m) return false;
    const want: Outcome = /to the right\?/.test(t) ? 'inc' : /to the left\?/.test(t) ? 'dec' : 'ext';
    return classify(answerText(q), m) === want;
  },
};

const MOVE_TEXT = { ext: 'An extension along the demand curve', con: 'A contraction along the demand curve' } as const;
const SHIFT_TEXT = { inc: 'a shift of the curve to the right', dec: 'a shift of the curve to the left' } as const;
const combo = (mv: 'ext' | 'con', sh: 'inc' | 'dec') => `${MOVE_TEXT[mv]}, together with ${SHIFT_TEXT[sh]}`;

export const movementAndShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('movement-and-shift-together', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick(MARKETS);
    const all = events(m);
    const [own, mv] = rng.pick(all.filter(([, o]) => o === 'ext' || o === 'con')) as [string, 'ext' | 'con'];
    const [other, sh] = rng.pick(all.filter(([, o]) => o === 'inc' || o === 'dec')) as [string, 'inc' | 'dec'];
    const flipM = mv === 'ext' ? 'con' : 'ext';
    const flipS = sh === 'inc' ? 'dec' : 'inc';
    return textMcq(rng, {
      prompt: rich(`In the same month, two things happen in the market for ${m.good}, where ${m.sub} and ${m.good} are substitutes and ${m.comp} and ${m.good} are complements. First: ${own} Second: ${other} How do the two changes act on the demand for ${m.good}?`),
      conventions: [`${m.good.charAt(0).toUpperCase()}${m.good.slice(1)}: a normal good.`, 'Nothing else changes.'],
      hints: ['Take the changes one at a time.', 'The good’s own price moves buyers along the curve; the other change shifts the curve.'],
      working: [
        { title: 'First change', text: `${own} ${OUTCOME_WHY[mv]}` },
        { title: 'Second change', text: `${other} ${OUTCOME_WHY[sh]}` },
      ],
      explanation: `${combo(mv, sh)}: the own-price change is a movement along the curve, and the other change shifts it.`,
      correct: combo(mv, sh),
      errors: [
        err(combo(mv, flipS), 'Got the direction of the shift wrong.', OUTCOME_WHY[sh], true),
        err(combo(flipM, sh), 'Got the direction of the movement wrong.', OUTCOME_WHY[mv]),
        err(combo(flipM, flipS), 'Got both directions wrong.', `${OUTCOME_WHY[mv]} ${OUTCOME_WHY[sh]}`),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = MARKETS.find((x) => t.includes(`market for ${x.good},`));
    const first = /First: (.+?\.) Second:/.exec(t)?.[1] ?? '';
    const second = /Second: (.+?\.) How do/.exec(t)?.[1] ?? '';
    if (!m) return false;
    const a = classify(first, m);
    const b = classify(second, m);
    if ((a !== 'ext' && a !== 'con') || (b !== 'inc' && b !== 'dec')) return false;
    return answerText(q) === combo(a, b);
  },
};

// ---------------------------------------------------------------- c4: degrees of elasticity from a description

type Degree = 'pi' | 'ri' | 'u' | 're' | 'pe';

const DEGREE_TEXT: Record<Degree, string> = {
  pi: 'Perfectly inelastic (elasticity = 0)',
  ri: 'Relatively inelastic (elasticity between 0 and 1)',
  u: 'Unitary elastic (elasticity = 1)',
  re: 'Relatively elastic (elasticity greater than 1)',
  pe: 'Perfectly elastic (elasticity infinite)',
};

const DEGREE_KEY: Record<Degree, Degree> = { pi: 'ri', ri: 're', u: 're', re: 'ri', pe: 're' };

export const degreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('degree-of-elasticity', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const degree = rng.pick<Degree>(['pi', 'ri', 'u', 're', 'pe']);
    const x = rng.pick([5, 10, 15, 20, 25]);
    let y = x;
    if (degree === 'ri') y = rng.pick([1, 2, 3, 4]) * (x / 5);
    if (degree === 're') y = rng.pick([6, 8, 10, 12]) * (x / 5);
    const scenes: Record<Degree, string[]> = {
      pi: [
        `The demand curve for ${good.name} in a market is a vertical straight line.`,
        `Whatever the price, buyers take exactly ${amountOf(good, rng.step(200, 900, 50))} a week.`,
      ],
      ri: [`A ${x}% fall in the price of ${good.name} raises the quantity demanded by ${y}%.`],
      u: [
        `A ${x}% fall in the price of ${good.name} raises the quantity demanded by exactly ${x}%.`,
        `The demand curve for ${good.name} is a rectangular hyperbola, so buyers spend the same total amount at every price.`,
      ],
      re: [`A ${x}% fall in the price of ${good.name} raises the quantity demanded by ${y}%.`],
      pe: [`The demand curve for ${good.name} from one small seller is a horizontal straight line: at any price above the market price, it sells nothing.`],
    };
    const scene = rng.pick(scenes[degree]);
    const others = (Object.keys(DEGREE_TEXT) as Degree[]).filter((d) => d !== degree);
    return textMcq(rng, {
      prompt: rich(`${scene} How would you describe the price elasticity of demand?`),
      conventions: [OTHERS_FIXED],
      hints: ['Compare the percentage change in quantity with the percentage change in price.', 'A vertical demand line means no response; a horizontal one means unlimited response.'],
      working: [{ title: 'Degree', text: DEGREE_TEXT[degree] }],
      explanation: `${DEGREE_TEXT[degree]}: ${
        degree === 'pi'
          ? 'quantity does not respond to price at all.'
          : degree === 'pe'
            ? 'the smallest price rise wipes out demand.'
            : degree === 'u'
              ? 'quantity changes in exactly the same proportion as price.'
              : degree === 're'
                ? 'quantity changes proportionately more than price.'
                : 'quantity changes proportionately less than price.'
      }`,
      correct: DEGREE_TEXT[degree],
      errors: others.map((d) =>
        err(DEGREE_TEXT[d], d === DEGREE_KEY[degree] ? 'Picked the neighbouring degree.' : `Took the demand as ${DEGREE_TEXT[d].split(' (')[0]?.toLowerCase()}.`, `${DEGREE_TEXT[degree]} fits the description given.`, d === DEGREE_KEY[degree] ? true : undefined),
      ),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    let d: Degree | null = null;
    if (/vertical straight line|Whatever the price/.test(t)) d = 'pi';
    else if (/horizontal straight line/.test(t)) d = 'pe';
    else if (/rectangular hyperbola/.test(t)) d = 'u';
    else {
      const m = /A (\d+)% fall .+ by (?:exactly )?(\d+)%/.exec(t);
      if (m) {
        const ratio = Number(m[2]) / Number(m[1]);
        d = ratio === 1 ? 'u' : ratio > 1 ? 're' : 'ri';
      }
    }
    return d !== null && answerText(q) === DEGREE_TEXT[d];
  },
};

// ---------------------------------------------------------------- c6: total outlay method

const OUTLAY_TEXT = {
  e: 'Greater than 1 (elastic)',
  i: 'Less than 1 (inelastic)',
  u: 'Equal to 1 (unitary)',
  z: 'Zero (perfectly inelastic)',
} as const;
type OutlayCase = 'e' | 'i' | 'u';

export const outlayVerdictTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-outlay-verdict', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const want = rng.pick<OutlayCase>(['e', 'i', 'u']);
    const p1 = rng.pick(good.prices);
    const fall = rng.bool();
    const p2 = p1 * (1 + ((fall ? -1 : 1) * rng.pick([10, 20, 25])) / 100);
    const q1 = rng.step(200, 5000, 50);
    let q2: number;
    if (want === 'u') q2 = (p1 * q1) / p2;
    else q2 = q1 * (1 + ((fall ? 1 : -1) * rng.int(1, 30) * 2) / 100);
    if (!isWhole(p2) || !isWhole(q2) || q2 <= 0) return null;
    const o1 = p1 * q1;
    const o2 = p2 * Math.round(q2);
    const got: OutlayCase = Math.abs(o1 - o2) < 1e-9 ? 'u' : (o2 > o1) === fall ? 'e' : 'i';
    if (got !== want || (want !== 'u' && Math.abs(o2 - o1) < 0.01 * o1)) return null;
    // The percentage method (original base) must give the same side of 1 as the outlay test.
    const pct = Math.abs(((Math.round(q2) - q1) / q1) / ((p2 - p1) / p1));
    if ((want === 'e' && pct <= 1) || (want === 'i' && pct >= 1)) return null;
    const key: OutlayCase = want === 'e' ? 'i' : 'e';
    const rest = (['e', 'i', 'u'] as OutlayCase[]).filter((c) => c !== want && c !== key);
    const ruleWhy =
      'When price falls, a rise in total outlay means elastic demand, no change means unitary, a fall means inelastic; a price rise reverses the outlay changes.';
    return textMcq(rng, {
      prompt: rich(`${seller(rng)} ${fall ? 'cuts' : 'raises'} the price of its ${good.name}, with the results below. Using the total outlay method, what is the price elasticity of demand?`, [
        table(
          ['When', `Price (per ${good.unit})`, 'Quantity demanded'],
          [
            ['Before', rupees(p1), `${count(q1)} ${good.units}`],
            ['After', rupees(p2), `${count(Math.round(q2))} ${good.units}`],
          ],
        ),
      ]),
      conventions: [OTHERS_FIXED, 'Total outlay = price × quantity demanded.'],
      hints: ['Work out total outlay before and after.', 'Compare the direction of the outlay change with the direction of the price change.'],
      working: [
        { title: 'Outlay before', text: `${rupees(p1)} × ${count(q1)} = ${rupees(o1)}` },
        { title: 'Outlay after', text: `${rupees(p2)} × ${count(Math.round(q2))} = ${rupees(o2)}` },
        { title: 'Verdict', text: `${o2 === o1 ? 'Outlay unchanged' : o2 > o1 ? 'Outlay rises' : 'Outlay falls'} as price ${fall ? 'falls' : 'rises'}: ${OUTLAY_TEXT[want]}` },
      ],
      explanation: `Total outlay ${o2 === o1 ? 'stays the same' : o2 > o1 ? 'rises' : 'falls'} when price ${fall ? 'falls' : 'rises'}, so elasticity is ${OUTLAY_TEXT[want].toLowerCase()}.`,
      correct: OUTLAY_TEXT[want],
      errors: [
        err(OUTLAY_TEXT[key], 'Read the total outlay rule the wrong way round.', ruleWhy, true),
        ...rest.map((c) => err(OUTLAY_TEXT[c], c === 'u' ? 'Took the outlay as unchanged.' : 'Misread the change in outlay.', ruleWhy)),
        err(OUTLAY_TEXT.z, 'Took demand as perfectly inelastic.', 'Quantity demanded did change, so elasticity is not zero.'),
      ],
    });
  }),
  verify(q) {
    const [p1, q1] = rowOf(q, 0).slice(1);
    const [p2, q2] = rowOf(q, 1).slice(1);
    if (p1 === undefined || q1 === undefined || p2 === undefined || q2 === undefined) return false;
    // Elasticity above 1 exactly when outlay and price move in opposite directions.
    const dOut = p2 * q2 - p1 * q1;
    const dP = p2 - p1;
    const c = dOut === 0 ? 'u' : dOut * dP < 0 ? 'e' : 'i';
    return answerText(q) === OUTLAY_TEXT[c];
  },
};

/** Price ladders whose lowest common multiple keeps every quantity whole. */
const LADDERS: { prices: number[]; lcm: number }[] = [
  { prices: [12, 10, 8, 6, 5], lcm: 120 },
  { prices: [30, 25, 20, 15, 12], lcm: 300 },
  { prices: [60, 50, 40, 30, 24], lcm: 600 },
  { prices: [24, 20, 16, 12, 10], lcm: 240 },
];

export const outlayTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-outlay-schedule', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const { prices, lcm } = rng.pick(LADDERS);
    const m = rng.pick([1, 2, 5]);
    const t0 = rng.int(6, 10);
    const t1 = t0 + rng.int(1, 3);
    const t2 = t1 + rng.int(1, 3);
    const p3 = prices[3] as number;
    const p4 = prices[4] as number;
    const t4 = rng.int(Math.floor((t2 * p4) / p3) + 1, t2 - 1);
    if (t4 >= t2 || (t4 * lcm) / p4 <= (t2 * lcm) / p3) return null;
    const outlays = [t0, t1, t2, t2, t4].map((t) => t * lcm * m);
    const qty = outlays.map((o, k) => o / (prices[k] as number));
    const ask = rng.pick(['u', 'i'] as const);
    const range = (k: number) => `From ${rupees(prices[k] as number)} to ${rupees(prices[k + 1] as number)}`;
    const answerK = ask === 'u' ? 2 : 3;
    const errors = [0, 1, 2, 3]
      .filter((k) => k !== answerK)
      .map((k) => {
        const rising = k < 2;
        const isKey = ask === 'u' ? k === 3 : k === 1;
        return err(
          range(k),
          rising ? (ask === 'i' ? 'Read rising outlay as inelastic demand.' : 'Took a range where outlay rises as unitary.') : k === 2 ? 'Took the range where outlay is unchanged as inelastic.' : 'Took the range where outlay falls as unitary.',
          rising ? 'Outlay rises there as price falls, so demand is elastic.' : k === 2 ? 'Outlay is unchanged there, so demand is unitary elastic.' : 'Outlay falls there as price falls, so demand is inelastic.',
          isKey ? true : undefined,
        );
      });
    return textMcq(rng, {
      prompt: rich(
        `The demand schedule for ${good.name} in a market is shown below. Using the total outlay method, over which fall in price is demand ${ask === 'u' ? 'unitary elastic' : 'inelastic'}?`,
        [table([`Price (per ${good.unit})`, 'Quantity demanded'], prices.map((p, k) => [rupees(p), `${count(qty[k] as number)} ${good.units}`]))],
      ),
      conventions: [OTHERS_FIXED, 'Total outlay = price × quantity demanded.'],
      hints: ['Work out the total outlay at each price.', 'As price falls: outlay rising means elastic, unchanged means unitary, falling means inelastic.'],
      working: [
        { title: 'Total outlay', text: prices.map((p, k) => `${rupees(p)}: ${rupees(outlays[k] as number)}`).join('; ') },
        { title: 'Verdict', text: `${range(answerK)}: outlay ${ask === 'u' ? 'unchanged, so unitary' : 'falls, so inelastic'}` },
      ],
      explanation: `Outlay rises as price falls from ${rupees(prices[0] as number)} to ${rupees(prices[2] as number)} (elastic), stays at ${rupees(outlays[2] as number)} from ${rupees(prices[2] as number)} to ${rupees(p3)} (unitary) and falls below ${rupees(p3)} (inelastic).`,
      correct: range(answerK),
      errors,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const p = rows.map((r) => numbersIn(r[0] ?? '')[0] ?? NaN);
    const n = rows.map((r) => numbersIn(r[1] ?? '')[0] ?? NaN);
    const wantU = /unitary elastic\?/.test(q.prompt.text);
    const hits: number[] = [];
    for (let k = 0; k + 1 < rows.length; k++) {
      const before = (p[k] as number) * (n[k] as number);
      const after = (p[k + 1] as number) * (n[k + 1] as number);
      if (wantU ? after === before : after < before) hits.push(k);
    }
    if (hits.length !== 1) return false;
    const k = hits[0] as number;
    return answerText(q) === `From ${rupees(p[k] as number)} to ${rupees(p[k + 1] as number)}`;
  },
};

// ---------------------------------------------------------------- c7: class of good from income response

const INCOME_CLASS = {
  l: 'A luxury (income elasticity above 1)',
  n: 'A necessity (income elasticity between 0 and 1)',
  i: 'An inferior good (income elasticity below 0)',
  z: 'A good with zero income elasticity',
} as const;
type IncomeKind = keyof typeof INCOME_CLASS;
const INCOME_KEY: Record<IncomeKind, IncomeKind> = { l: 'n', n: 'l', i: 'n', z: 'n' };

export const incomeClassFromResponseTemplate: Template<McqQuestion> = {
  ...mcqMeta('good-from-income-response', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<IncomeKind>(['l', 'n', 'i', 'z']);
    const y = rng.pick([10, 20, 25, 40]);
    const ratio = kind === 'l' ? rng.pick([1.2, 1.5, 2]) : kind === 'n' ? rng.pick([0.2, 0.4, 0.5, 0.75]) : kind === 'i' ? rng.pick([0.2, 0.4, 0.5]) : 0;
    const q = ratio * y;
    if (!isWhole(q)) return null;
    const what = rng.pick(['households in a town', 'families in a colony', 'workers in an industrial area', 'students in a hostel']);
    const [item, short] = rng.pick([
      ['a certain breakfast cereal', 'the cereal'],
      ['a certain brand of soap', 'the soap'],
      ['a certain snack', 'the snack'],
      ['a certain repair service', 'the service'],
      ['a certain type of footwear', 'the footwear'],
    ] as const);
    const response = kind === 'z' ? `their purchases of ${item} do not change at all` : `their purchases of ${item} ${kind === 'i' ? 'fall' : 'rise'} by ${q}%`;
    const text = `When the income of ${what} rises by ${y}%, ${response}. Prices stay the same. What kind of good is ${short} for them?`;
    const others = (Object.keys(INCOME_CLASS) as IncomeKind[]).filter((k) => k !== kind);
    const why: Record<IncomeKind, string> = {
      l: 'Purchases rise proportionately more than income, so income elasticity is above 1: a luxury.',
      n: 'Purchases rise, but proportionately less than income, so income elasticity is between 0 and 1: a necessity.',
      i: 'Purchases fall as income rises, so income elasticity is negative: an inferior good.',
      z: 'Purchases do not respond to income at all, so income elasticity is zero.',
    };
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Income elasticity = % change in quantity ÷ % change in income.', 'Above 1: luxury. 0 to 1: necessity. Below 0: inferior.'],
      working: [{ title: 'Income elasticity', text: kind === 'z' ? `0% ÷ ${y}% = 0` : `${kind === 'i' ? '−' : ''}${q}% ÷ ${y}% = ${kind === 'i' ? '−' : ''}${ratio}` }],
      explanation: why[kind],
      correct: INCOME_CLASS[kind],
      errors: others.map((k) => err(INCOME_CLASS[k], k === INCOME_KEY[kind] ? 'Compared the two changes the wrong way.' : 'Misread the response of purchases to income.', why[kind], k === INCOME_KEY[kind] ? true : undefined)),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const y = Number(/rises by (\d+)%/.exec(t)?.[1]);
    let k: IncomeKind;
    if (/do not change/.test(t)) k = 'z';
    else {
      const m = /purchases of .+? (rise|fall) by (\d+)%/.exec(t);
      if (!m) return false;
      const e = (m[1] === 'fall' ? -1 : 1) * (Number(m[2]) / y);
      k = e < 0 ? 'i' : e < 1 ? 'n' : 'l';
    }
    return answerText(q) === INCOME_CLASS[k];
  },
};

// ---------------------------------------------------------------- c2: income and substitution effects

type EffectCase = 'normal' | 'inferior' | 'giffen';

export const giffenEffectsTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-substitution-effects', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<EffectCase>(['normal', 'inferior', 'giffen']);
    const good = rng.pick(['coarse millet', 'broken rice', 'jowar', 'cheap bread', 'potatoes', 'pulses']);
    const s = rng.int(2, 9);
    const i = kind === 'inferior' ? rng.int(1, s - 1) : kind === 'giffen' ? s + rng.int(1, 5) : rng.int(1, 6);
    if (i <= 0 || i === s || (kind === 'inferior' && i >= s)) return null;
    const who = person(rng);
    const opt = (n: number, cls: string) => `Quantity ${n >= 0 ? 'rises' : 'falls'} by ${Math.abs(n)} kg: ${cls}`;
    const NORMAL = 'a normal good';
    const INFERIOR = 'an inferior good that still obeys the law of demand';
    const GIFFEN = 'a Giffen good';
    const net = kind === 'normal' ? s + i : s - i;
    const cls = kind === 'normal' ? NORMAL : kind === 'inferior' ? INFERIOR : GIFFEN;
    const errors =
      kind === 'normal'
        ? [
            err(opt(s, NORMAL), 'Left out the income effect.', 'The income effect adds to the substitution effect here.', true),
            err(opt(s - i, INFERIOR), 'Took the income effect as negative.', 'The income effect raises the quantity, which marks a normal good.'),
            err(opt(s + i, GIFFEN), 'Called a normal good a Giffen good.', 'A Giffen good buys less when its price falls; here quantity rises.'),
          ]
        : kind === 'inferior'
          ? [
              err(opt(s + i, NORMAL), 'Added the income effect as if it were positive.', 'The income effect cuts the quantity, so it is taken off the substitution effect.', true),
              err(opt(net, GIFFEN), 'Called every inferior good a Giffen good.', 'Quantity still rises when price falls, so the law holds; a Giffen good needs the income effect to win.'),
              err(opt(s, NORMAL), 'Left out the income effect.', 'The income effect of the price fall must be counted.'),
            ]
          : [
              err(opt(net, INFERIOR), 'Missed that a fall in quantity after a price fall breaks the law of demand.', 'The negative income effect outweighs the substitution effect, so the law fails: a Giffen good.', true),
              err(opt(s + i, NORMAL), 'Added the income effect as if it were positive.', 'The income effect cuts the quantity, so it is taken off.'),
              err(opt(s, NORMAL), 'Left out the income effect.', 'The income effect of the price fall must be counted.'),
            ];
    const text = `The price of ${good} falls. For ${who}’s household, the substitution effect alone would raise the quantity bought by ${s} kg a month. The income effect of the price fall ${kind === 'normal' ? 'raises' : 'lowers'} the quantity bought by ${i} kg a month. What happens to the quantity bought, and what kind of good is ${good} for this household?`;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['Price effect = substitution effect + income effect.'],
      hints: ['Add the two effects, keeping their signs.', 'An income effect that lowers quantity marks an inferior good; if it outweighs the substitution effect, the good is a Giffen good.'],
      working: [
        { title: 'Price effect', text: `+${s} ${kind === 'normal' ? '+' : '−'} ${i} = ${net >= 0 ? '+' : '−'}${Math.abs(net)} kg` },
        { title: 'Class', text: cls },
      ],
      explanation: `The two effects together ${net >= 0 ? 'raise' : 'lower'} the quantity by ${Math.abs(net)} kg, so ${good} is ${cls} for this household.`,
      correct: opt(net, cls),
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const s = Number(/alone would raise the quantity bought by (\d+) kg/.exec(t)?.[1]);
    const m = /income effect of the price fall (raises|lowers) the quantity bought by (\d+) kg/.exec(t);
    if (!m) return false;
    const inc = (m[1] === 'raises' ? 1 : -1) * Number(m[2]);
    const net = s + inc;
    const cls = inc > 0 ? 'a normal good' : net > 0 ? 'an inferior good that still obeys the law of demand' : 'a Giffen good';
    return answerText(q) === `Quantity ${net >= 0 ? 'rises' : 'falls'} by ${Math.abs(net)} kg: ${cls}`;
  },
};

// ---------------------------------------------------------------- c1: external effects on demand (tastes)

type ExternalEffect = 'bandwagon' | 'snob' | 'veblen';

const EFFECT_TEXT: Record<ExternalEffect | 'giffen', string> = {
  bandwagon: 'The bandwagon (demonstration) effect',
  snob: 'The snob effect',
  veblen: 'The Veblen effect',
  giffen: 'The Giffen paradox',
};

const EFFECT_WHY: Record<ExternalEffect | 'giffen', string> = {
  bandwagon: 'The bandwagon or demonstration effect raises a buyer’s demand because others are buying the good.',
  snob: 'The snob effect lowers a buyer’s demand because others are buying the good: it depends on what others consume.',
  veblen: 'The Veblen effect raises demand because the price is high: it depends on the price, not on what others consume.',
  giffen: 'The Giffen paradox is about poor households buying more of a cheap staple when its price rises, not about status or other buyers.',
};

/** The most likely confusion for each case. */
const EFFECT_KEY: Record<ExternalEffect, ExternalEffect> = { bandwagon: 'snob', snob: 'veblen', veblen: 'snob' };

function effectScene(rng: Rng, kind: ExternalEffect): string {
  const city = rng.pick(CITIES);
  switch (kind) {
    case 'bandwagon': {
      const item = rng.pick(['a new smartwatch', 'a popular brand of sneakers', 'a new phone model', 'a trendy jacket']);
      return `More and more young people in ${city} buy ${item} because so many of their friends and neighbours have bought one.`;
    }
    case 'snob': {
      const item = rng.pick(['a designer handbag', 'a luxury car model', 'an imported perfume', 'a limited-edition watch']);
      return `A few wealthy buyers in ${city} stop buying ${item} now that it has become common among ordinary buyers, and look for something rarer.`;
    }
    case 'veblen': {
      const item = rng.pick(['diamond jewellery', 'watches of a premium brand', 'cars of a luxury model', 'designer silk sarees']);
      return `Wealthy buyers in ${city} buy more ${item} after its price is raised, because they value it as a mark of wealth for being so costly.`;
    }
  }
}

const EFFECT_MARKER: [ExternalEffect, RegExp][] = [
  ['bandwagon', /because so many of their friends/],
  ['snob', /now that it has become common/],
  ['veblen', /after its price is raised/],
];

export const externalEffectTemplate: Template<McqQuestion> = {
  ...mcqMeta('external-effect-on-demand', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<ExternalEffect>(['bandwagon', 'snob', 'veblen']);
    const others = (['bandwagon', 'snob', 'veblen', 'giffen'] as const).filter((k) => k !== kind);
    const errors = others.map((k) =>
      err(EFFECT_TEXT[k], `Took the case as ${EFFECT_TEXT[k].charAt(0).toLowerCase()}${EFFECT_TEXT[k].slice(1)}.`, EFFECT_WHY[k], k === EFFECT_KEY[kind] ? true : undefined),
    );
    return textMcq(rng, {
      prompt: rich(`${effectScene(rng, kind)} Which effect on demand does this show?`),
      conventions: [],
      hints: ['Ask what moves the buyer: what others buy, or the price itself.', 'Does the buyer want to follow others, or to stand apart from them?'],
      working: [{ title: 'Reading the case', text: EFFECT_WHY[kind] }],
      explanation: `${EFFECT_TEXT[kind]}. ${EFFECT_WHY[kind]}`,
      correct: EFFECT_TEXT[kind],
      errors,
    });
  }),
  verify(q) {
    const hit = EFFECT_MARKER.filter(([, m]) => m.test(q.prompt.text)).map(([k]) => k);
    return hit.length === 1 && answerText(q) === EFFECT_TEXT[hit[0] as ExternalEffect];
  },
};
