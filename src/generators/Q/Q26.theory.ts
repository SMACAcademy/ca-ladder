/**
 * Q26 word-option templates: true statements about index numbers and their problems (c8), share
 * market index facts (c8), naming a method from its formula (c3), naming a test from its statement
 * (c5) and which weighted index has which property (c5). Each verify classifies the answer from
 * its own fact table rather than trusting the generator's choice.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { answerText, err, mcqMeta, person, textMcq, withRetries, type McqBody } from './Q26.shared';

const WHERE = ['a revision sheet', 'a newspaper article', 'a class test', 'a quiz at a commerce club', 'a practice sheet', 'a mock paper'] as const;

// ---------------------------------------------------------------- c8: which statement is correct

interface Pair {
  truth: string;
  myth: string;
  mistake: string;
  why: string;
}

const PAIRS: Pair[] = [
  {
    truth: 'An index number measures the relative change in a variable, or a group of variables, against a base period.',
    myth: 'An index number measures the absolute change, in rupees, in a group of prices.',
    mistake: 'Took an index number to measure absolute change.',
    why: 'An index number is a relative measure: a percentage of the base-period level, free of units.',
  },
  {
    truth: 'The index number of the base period is always 100.',
    myth: 'The index number of the base period is always 0, because nothing has changed yet.',
    mistake: 'Confused the base-period index with the change since the base.',
    why: 'The base period is the 100 against which every other period is compared; no change means 100, not 0.',
  },
  {
    truth: 'The base period should be a normal period, free of unusual events such as droughts, wars or booms.',
    myth: 'The base period should be the year with the highest prices, so that later indices stay below 100.',
    mistake: 'Thought an unusual year makes a good base.',
    why: 'An abnormal base distorts every comparison made against it; the base should be a normal period.',
  },
  {
    truth: 'Weights are used so that the more important items count for more in the index.',
    myth: 'Weights are never needed, because every item in a household budget is equally important.',
    mistake: 'Thought weights are unnecessary.',
    why: 'Items differ in importance: a rise in the price of rice matters more to a household than a rise in the price of salt.',
  },
  {
    truth: 'Index numbers can measure changes in prices, in quantities and in values.',
    myth: 'An index number can measure changes only in prices, never in quantities.',
    mistake: 'Thought index numbers measure only prices.',
    why: 'There are price, quantity and value index numbers.',
  },
  {
    truth: 'No single index number serves every purpose; the items, weights and base must suit the question asked.',
    myth: 'One all-purpose index measures the change in the cost of living of every group of people equally well.',
    mistake: 'Thought one index suits every purpose.',
    why: 'Different groups buy different baskets, so an index built for one group can mislead about another.',
  },
  {
    truth: 'An index number is a specialised average: it sums up the changes in many items in a single figure.',
    myth: 'An index number gives the exact change in the price of every item in the group.',
    mistake: 'Thought an index shows each item’s own change.',
    why: 'An index averages the changes; single items may move more, less or the other way.',
  },
  {
    truth: 'Index numbers are called economic barometers, because they show the trend of economic activity.',
    myth: 'Index numbers are of no use for comparing prices between two places, only between two years.',
    mistake: 'Thought index numbers compare only across time.',
    why: 'An index can compare a place, a group or a period against a base, not only one year against another.',
  },
];

export const trueStatementTemplate: Template<McqQuestion> = {
  ...mcqMeta('true-statement', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [target, ...rest] = rng.shuffle(PAIRS) as [Pair, ...Pair[]];
    const others = rest.slice(0, 2);
    const errors: CommonError<string>[] = [
      err(target.myth, target.mistake, target.why, true),
      ...others.map((p) => err(p.myth, p.mistake, p.why)),
    ];
    const text = rng.pick([
      `${person(rng)} finds four statements about index numbers in ${rng.pick(WHERE)}. Which one is correct?`,
      `Which of these statements about index numbers is correct?`,
      `In ${rng.pick(WHERE)}, ${person(rng)} must pick the one correct statement about index numbers. Which is it?`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Remember what the base period reads and what an index measures.', 'Three of the statements contain a common misunderstanding.'],
      working: [{ title: 'Correct statement', text: target.truth }],
      explanation: target.truth,
      correct: target.truth,
      errors,
    });
  }),
  verify(q) {
    const truths = new Set(PAIRS.map((p) => p.truth));
    const myths = new Set(PAIRS.map((p) => p.myth));
    return truths.has(answerText(q)) && q.options.filter((o) => o.id !== q.answer).every((o) => myths.has(o.text));
  },
};

// ---------------------------------------------------------------- c8: share-market index facts

interface Fact {
  ask: string;
  correct: string;
  key: [string, string, string];
  others: [string, string, string][];
}

const FACTS: Fact[] = [
  {
    ask: 'How many companies make up the BSE SENSEX?',
    correct: '30',
    key: ['50', 'Gave the number in the NIFTY 50.', 'The NIFTY 50 of the National Stock Exchange has 50 companies; the SENSEX has 30.'],
    others: [
      ['100', 'Gave the base value of the SENSEX.', 'The SENSEX started at 100; that is its base value, not its number of companies.'],
      ['1000', 'Gave the base value of the NIFTY 50.', 'The NIFTY 50 started at 1000; that is a base value, not a count.'],
    ],
  },
  {
    ask: 'How many companies make up the NIFTY 50?',
    correct: '50',
    key: ['30', 'Gave the number in the BSE SENSEX.', 'The SENSEX has 30 companies; the NIFTY 50 has 50, as its name says.'],
    others: [
      ['1000', 'Gave the base value of the NIFTY 50.', 'The NIFTY 50 started at 1000; that is its base value, not its number of companies.'],
      ['100', 'Gave the base value of the SENSEX.', 'The SENSEX started at 100; that is a base value, not a count.'],
    ],
  },
  {
    ask: 'Which stock exchange compiles the SENSEX?',
    correct: 'BSE (formerly the Bombay Stock Exchange)',
    key: ['National Stock Exchange of India', 'Mixed up the SENSEX with the NIFTY 50.', 'The National Stock Exchange compiles the NIFTY 50; the SENSEX belongs to BSE.'],
    others: [
      ['Securities and Exchange Board of India', 'Named the market regulator.', 'SEBI regulates the stock exchanges; it does not compile their indices.'],
      ['Reserve Bank of India', 'Named the central bank.', 'The Reserve Bank of India runs monetary policy; it does not compile share indices.'],
    ],
  },
  {
    ask: 'Which stock exchange compiles the NIFTY 50?',
    correct: 'National Stock Exchange of India',
    key: ['BSE (formerly the Bombay Stock Exchange)', 'Mixed up the NIFTY 50 with the SENSEX.', 'BSE compiles the SENSEX; the NIFTY 50 belongs to the National Stock Exchange.'],
    others: [
      ['Securities and Exchange Board of India', 'Named the market regulator.', 'SEBI regulates the stock exchanges; it does not compile their indices.'],
      ['Reserve Bank of India', 'Named the central bank.', 'The Reserve Bank of India runs monetary policy; it does not compile share indices.'],
    ],
  },
  {
    ask: 'What was the base value of the SENSEX in its base year, 1978-79?',
    correct: '100',
    key: ['1000', 'Gave the base value of the NIFTY 50.', 'The NIFTY 50 started at 1000; the SENSEX started at 100.'],
    others: [
      ['30', 'Gave the number of companies in the SENSEX.', 'The SENSEX has 30 companies; its base value is 100.'],
      ['50', 'Gave the number of companies in the NIFTY 50.', 'That is a count of companies in another index, not a base value.'],
    ],
  },
  {
    ask: 'What was the base value of the NIFTY 50 on its base date in November 1995?',
    correct: '1000',
    key: ['100', 'Gave the base value of the SENSEX.', 'The SENSEX started at 100; the NIFTY 50 started at 1000.'],
    others: [
      ['50', 'Gave the number of companies in the NIFTY 50.', 'The NIFTY 50 has 50 companies; its base value is 1000.'],
      ['30', 'Gave the number of companies in the SENSEX.', 'That is a count of companies in another index, not a base value.'],
    ],
  },
  {
    ask: 'On what basis are the companies in the SENSEX and the NIFTY 50 weighted?',
    correct: 'Free-float market capitalisation',
    key: ['Full market capitalisation of all shares issued', 'Counted every share issued, including those held by promoters.', 'Both indices count only the free float: shares readily available for trading.'],
    others: [
      ['The simple average of the share prices', 'Treated the index as an unweighted average of prices.', 'A large company moves these indices more than a small one; the weights are free-float values.'],
      ['The number of shares traded in a day', 'Confused trading volume with weight.', 'Daily trading volume does not set a company’s weight in the index.'],
    ],
  },
];

export const marketIndexFactsTemplate: Template<McqQuestion> = {
  ...mcqMeta('share-index-facts', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const f = rng.pick(FACTS);
    const text = rng.pick([`${person(rng)} is reading about share indices. ${f.ask}`, f.ask, `A question in ${rng.pick(WHERE)} asks: ${f.ask}`]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['Answer for the indices as they are compiled today.'],
      hints: ['The SENSEX is BSE’s index of 30 companies; the NIFTY 50 is the National Stock Exchange’s index of 50.'],
      working: [{ title: 'Fact', text: `${f.ask} ${f.correct}.` }],
      explanation: `${f.correct}. ${f.key[2]}`,
      correct: f.correct,
      errors: [err(f.key[0], f.key[1], f.key[2], true), ...f.others.map(([v, m, w]) => err(v, m, w))],
    });
  }),
  verify(q) {
    const f = FACTS.find((x) => q.prompt.text.endsWith(x.ask));
    return f !== undefined && answerText(q) === f.correct;
  },
};

// ---------------------------------------------------------------- c3: name the method from its formula

interface Method {
  name: string;
  formula: string;
  /** The method most often mistaken for this one. */
  confused: string;
}

const METHODS: Method[] = [
  { name: 'Laspeyres’ price index', formula: 'Σp₁q₀ ÷ Σp₀q₀ × 100', confused: 'Paasche’s price index' },
  { name: 'Paasche’s price index', formula: 'Σp₁q₁ ÷ Σp₀q₁ × 100', confused: 'Laspeyres’ price index' },
  { name: 'Marshall-Edgeworth’s price index', formula: 'Σp₁(q₀ + q₁) ÷ Σp₀(q₀ + q₁) × 100', confused: 'Fisher’s ideal price index' },
  { name: 'Fisher’s ideal price index', formula: '√(Σp₁q₀ ÷ Σp₀q₀ × Σp₁q₁ ÷ Σp₀q₁) × 100', confused: 'Marshall-Edgeworth’s price index' },
  { name: 'Simple aggregative price index', formula: 'Σp₁ ÷ Σp₀ × 100', confused: 'Laspeyres’ price index' },
  { name: 'Value index', formula: 'Σp₁q₁ ÷ Σp₀q₀ × 100', confused: 'Paasche’s price index' },
  { name: 'Laspeyres’ quantity index', formula: 'Σq₁p₀ ÷ Σq₀p₀ × 100', confused: 'Laspeyres’ price index' },
];

const methodByName = (n: string) => METHODS.find((m) => m.name === n);
/** A method's name as it reads inside a sentence: 'the value index', 'Laspeyres’ price index'. */
const inSentence = (n: string) => (/^(Simple|Value)/.test(n) ? `the ${n.charAt(0).toLowerCase()}${n.slice(1)}` : n);

export const methodFromFormulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('method-from-formula', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const target = rng.pick(METHODS);
    const askName = rng.bool();
    const keyMethod = methodByName(target.confused);
    if (!keyMethod) return null;
    const others = rng.shuffle(METHODS.filter((m) => m !== target && m !== keyMethod)).slice(0, 2);
    const describe = (m: Method) => `${m.name} is ${m.formula}.`;
    const errors: CommonError<string>[] = [
      err(askName ? keyMethod.name : keyMethod.formula, `Mixed up ${inSentence(target.name)} with ${inSentence(keyMethod.name)}.`, describe(keyMethod), true),
      ...others.map((m) => err(askName ? m.name : m.formula, `Picked ${inSentence(m.name)}.`, describe(m))),
    ];
    const text = askName
      ? rng.pick([
          `${person(rng)} sees the formula ${target.formula} in ${rng.pick(WHERE)}. Which index does it give?`,
          `Which index number is given by ${target.formula}?`,
          `In ${rng.pick(WHERE)}, an index is worked out as ${target.formula}. Name the index.`,
        ])
      : rng.pick([
          `Which formula gives ${inSentence(target.name)}?`,
          `${person(rng)} needs ${inSentence(target.name)} for ${rng.pick(WHERE)}. Which formula should be used?`,
          `Pick the formula for ${inSentence(target.name)}.`,
        ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['p₀, q₀ are base-year prices and quantities; p₁, q₁ are current-year prices and quantities.'],
      hints: ['Look at which quantities are used as weights: q₀, q₁, both, or none.', 'A square root over a product marks a geometric mean.'],
      working: [{ title: 'Formula', text: describe(target) }],
      explanation: describe(target),
      correct: askName ? target.name : target.formula,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const byName = METHODS.find((m) => m.name === answer);
    if (byName) return q.prompt.text.includes(byName.formula);
    const byFormula = METHODS.find((m) => m.formula === answer);
    return byFormula !== undefined && q.prompt.text.includes(inSentence(byFormula.name));
  },
};

// ---------------------------------------------------------------- c5: name the test from its statement

interface Test {
  name: string;
  statement: string;
  confused: string;
}

const TESTS: Test[] = [
  {
    name: 'Time reversal test',
    statement: 'P₀₁ × P₁₀ = 1, with both indices written as ratios: working the index backwards gives the reciprocal of working it forwards.',
    confused: 'Circular test',
  },
  {
    name: 'Factor reversal test',
    statement: 'P₀₁ × Q₀₁ = Σp₁q₁ ÷ Σp₀q₀: the price index times the quantity index, by the same formula, equals the value ratio.',
    confused: 'Time reversal test',
  },
  {
    name: 'Circular test',
    statement: 'P₀₁ × P₁₂ × P₂₀ = 1: going from year 0 to year 1, on to year 2 and back to year 0 brings the index back to where it started.',
    confused: 'Time reversal test',
  },
  {
    name: 'Unit test',
    statement: 'The index does not change when the prices of the items are quoted in different units, such as per kg instead of per quintal.',
    confused: 'Factor reversal test',
  },
];

export const testFromStatementTemplate: Template<McqQuestion> = {
  ...mcqMeta('test-from-statement', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const target = rng.pick(TESTS);
    const askName = rng.bool();
    const describe = (t: Test) => `${t.name}: ${t.statement}`;
    const errors: CommonError<string>[] = TESTS.filter((t) => t !== target).map((t) =>
      t.name === target.confused
        ? err(askName ? t.name : t.statement, `Mixed up the ${target.name.toLowerCase()} with the ${t.name.toLowerCase()}.`, describe(t), true)
        : err(askName ? t.name : t.statement, `Picked the ${t.name.toLowerCase()}.`, describe(t)),
    );
    const text = askName
      ? rng.pick([
          `Which test of an index number says: “${target.statement}”`,
          `${person(rng)} reads this in ${rng.pick(WHERE)}: “${target.statement}” Which test is it?`,
        ])
      : rng.pick([`What does the ${target.name.toLowerCase()} require of an index number?`, `${person(rng)} is asked to state the ${target.name.toLowerCase()}. Which statement is it?`]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['P₀₁ is the price index for year 1 on base year 0, Q₀₁ the quantity index; indices are written as ratios in the tests.'],
      hints: ['Time reversal swaps the two years; factor reversal swaps prices and quantities.'],
      working: [{ title: 'Test', text: describe(target) }],
      explanation: describe(target),
      correct: askName ? target.name : target.statement,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const byName = TESTS.find((t) => t.name === answer);
    if (byName) return q.prompt.text.includes(byName.statement);
    const byStatement = TESTS.find((t) => t.statement === answer);
    return byStatement !== undefined && q.prompt.text.includes(byStatement.name.toLowerCase());
  },
};

// ---------------------------------------------------------------- c5: which index has the property

const FISHER = 'Fisher’s ideal index';
const MARSHALL = 'Marshall-Edgeworth’s index';
const LASPEYRES = 'Laspeyres’ index';
const PAASCHE = 'Paasche’s index';

const PROFILE: Record<string, string> = {
  [FISHER]: 'Fisher’s ideal index satisfies both the time reversal and the factor reversal tests.',
  [MARSHALL]: 'Marshall-Edgeworth’s index satisfies the time reversal test but not the factor reversal test; it weights by q₀ + q₁.',
  [LASPEYRES]: 'Laspeyres’ index weights by base-year quantities and satisfies neither reversal test.',
  [PAASCHE]: 'Paasche’s index weights by current-year quantities and satisfies neither reversal test.',
};

const PROPERTIES: { property: string; answer: string; key: string; mistake: string }[] = [
  { property: 'satisfies both the time reversal test and the factor reversal test', answer: FISHER, key: MARSHALL, mistake: 'Thought Marshall-Edgeworth’s index also meets the factor reversal test.' },
  { property: 'satisfies the time reversal test but not the factor reversal test', answer: MARSHALL, key: FISHER, mistake: 'Forgot that Fisher’s index meets the factor reversal test as well.' },
  { property: 'uses base-year quantities as weights and satisfies neither reversal test', answer: LASPEYRES, key: PAASCHE, mistake: 'Mixed up base-year and current-year weights.' },
  { property: 'uses current-year quantities as weights and satisfies neither reversal test', answer: PAASCHE, key: LASPEYRES, mistake: 'Mixed up current-year and base-year weights.' },
  { property: 'is the geometric mean of Laspeyres’ and Paasche’s indices', answer: FISHER, key: MARSHALL, mistake: 'Mixed up the geometric mean of the two indices with weighting by q₀ + q₁.' },
  { property: 'weights each price by the sum of the base-year and current-year quantities', answer: MARSHALL, key: FISHER, mistake: 'Mixed up Marshall-Edgeworth’s weights with Fisher’s geometric mean.' },
];

export const whichIndexTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-index-property', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.pick(PROPERTIES);
    const wrong = [FISHER, MARSHALL, LASPEYRES, PAASCHE].filter((n) => n !== p.answer);
    const errors: CommonError<string>[] = wrong.map((n) =>
      n === p.key ? err(n, p.mistake, PROFILE[n] as string, true) : err(n, `Picked ${n}.`, PROFILE[n] as string),
    );
    const text = rng.pick([
      `Which of these index numbers ${p.property}?`,
      `${person(rng)} needs an index that ${p.property}. Which one is it?`,
      `A question in ${rng.pick(WHERE)} asks for the index that ${p.property}. Which is it?`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['All four are weighted aggregative price indices.'],
      hints: ['Only one of the four meets both reversal tests.', 'Marshall-Edgeworth’s index meets the time reversal test because swapping the years swaps its numerator and denominator.'],
      working: [{ title: 'Property', text: PROFILE[p.answer] as string }],
      explanation: PROFILE[p.answer] as string,
      correct: p.answer,
      errors,
    });
  }),
  verify(q) {
    // Classify from the property words alone.
    const t = q.prompt.text;
    const expected = /both the time reversal test and the factor reversal|geometric mean/.test(t)
      ? FISHER
      : /time reversal test but not|sum of the base-year and current-year/.test(t)
        ? MARSHALL
        : /base-year quantities as weights/.test(t)
          ? LASPEYRES
          : /current-year quantities as weights/.test(t)
            ? PAASCHE
            : '';
    return answerText(q) === expected;
  },
};
