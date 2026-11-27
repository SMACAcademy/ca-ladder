/**
 * E17 Demand for money: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 4 conventions: Fisher MV = PT and MV + M′V′ = PT; Cambridge Md = kPY; Keynes's three
 * motives; the square root rule C = √(2bY ÷ r); Friedman's wealth as permanent income ÷ the discount
 * rate. Nothing here depends on a dated figure, so the topic reads nothing from the facts module.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E17';
const HW = 'hw';

/** ₹ with Indian grouping. */
function rs(n: number): string {
  const digits = String(Math.round(n));
  const head = digits.length > 3 ? `${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : '';
  return `₹ ${head}${digits.slice(-3)}`;
}
const cr = (n: number) => `${rs(n)} crore`;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Money and its functions',
    oneLiner: 'Money is a medium of exchange, unit of account, store of value and standard of deferred payment; fiat money has value because people agree it does.',
    links: ['c2'],
  },
  {
    id: 'c2',
    title: 'The demand for money',
    oneLiner: 'A derived demand for real balances: it rises with income and prices, and falls with the interest given up and with easier payment methods.',
    links: ['c1', 'c3', 'c5'],
  },
  {
    id: 'c3',
    title: 'Fisher’s equation of exchange',
    oneLiner: 'MV = PT, expanded to MV + M′V′ = PT: the money flow pays for the value of transactions, and PT is the demand for money.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'The Cambridge cash balance approach',
    oneLiner: 'Md = kPY: people hold a share k of nominal income as cash, for transactions and as a hedge against uncertainty.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Keynes’s three motives',
    oneLiner: 'Transactions and precautionary balances depend on income; speculative balances depend on the rate of interest.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c6',
    title: 'Speculative demand and the liquidity trap',
    oneLiner: 'Cash below the critical rate, bonds above it; in a liquidity trap people hold any money supplied, so monetary policy is powerless.',
    links: ['c5', 'c9'],
  },
  {
    id: 'c7',
    title: 'The inventory approach',
    oneLiner: 'Baumol and Tobin treat cash as an inventory: C = √(2bY ÷ r), so transactions demand depends on the rate of interest.',
    links: ['c5', 'c8'],
  },
  {
    id: 'c8',
    title: 'Friedman’s restatement',
    oneLiner: 'Money is one asset among others: its demand depends on permanent income, the price level, relative returns and inflation.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c9',
    title: 'Tobin’s portfolio approach',
    oneLiner: 'Risk-averse people hold a mix of safe money and risky bonds, and hold less money when the return on bonds rises.',
    links: ['c6', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E17:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `In an imaginary economy, M is ${cr(3000)} and V is 4. There are 600 crore transactions in the year. What is the average price level?` },
    conventions: ['Equation of exchange: MV = PT.'],
    hints: ['P = MV ÷ T.'],
    working: [{ title: 'Price level', text: `${cr(3000)} × 4 ÷ 600 crore = ₹ 20` }],
    explanation: `A money flow of ${cr(12000)} pays for 600 crore transactions, so the average price is ₹ 20.`,
    options: [
      { id: 'a', text: '₹ 5' },
      { id: 'b', text: '₹ 20' },
      { id: 'c', text: '₹ 1.25' },
      { id: 'd', text: '₹ 80' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Left velocity out and worked M ÷ T.', why: 'Each rupee is spent V times, so the money flow is MV.', key: true },
      { value: 'c', mistake: 'Divided by V instead of multiplying.', why: 'V multiplies the money stock: P = MV ÷ T.' },
      { value: 'd', mistake: 'Applied the velocity twice.', why: 'V enters once.' },
    ],
  },
  {
    id: 'lesson:E17:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A wealth-holder expects interest rates to rise soon. What should this person hold now, on Keynes’s reasoning, and why?' },
    conventions: [],
    hints: ['A rise in rates does what to bond prices?'],
    working: [{ title: 'Reasoning', text: 'Rates up → bond prices down → a capital loss on bonds, so cash is the better asset.' }],
    explanation: 'An expected rise in rates means an expected fall in bond prices, so cash avoids the loss and can buy bonds cheaper later.',
    options: [
      { id: 'a', text: 'Bonds, because bond prices will rise' },
      { id: 'b', text: 'Bonds, because they pay more interest than cash' },
      { id: 'c', text: 'Goods, because rates do not affect the choice of assets' },
      { id: 'd', text: 'Cash, because bond prices are expected to fall' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Moved bond prices the same way as rates.', why: 'Bond prices and interest rates move in opposite directions.', key: true },
      { value: 'b', mistake: 'Looked only at the interest payment.', why: 'The expected capital loss can outweigh the small interest given up.' },
      { value: 'c', mistake: 'Stepped outside the choice of cash and bonds.', why: 'The choice is between cash and bonds, and rates decide it.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Why would anyone hold money at all?**',
      'A weaver in Salem wants rice. Without money, the weaver must find a rice farmer who needs cloth, right now, in the amount on offer. With money, the weaver sells cloth to anyone and buys rice from anyone. Money settles deals (medium of exchange), prices everything in one unit (unit of account), carries buying power forward (store of value) and fixes future payments (standard of deferred payment).',
      '',
      'Yet a rupee in a wallet earns nothing, while the same rupee in a bond or deposit earns interest. So the real question is: **how much of your wealth will you keep as money?** People want money for what it buys, so this is a derived demand for real balances, and every theory below is one answer to that question.',
      '',
      'Statistics count money in two sizes. Narrow money is currency and transferable deposits. Broad money adds other deposits and securities other than shares.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The theories at a glance',
      head: ['Theory', 'Main idea', 'Key relation'],
      rows: [
        ['Fisher (transactions)', 'Money flow pays for the value of transactions', 'MV + M′V′ = PT'],
        ['Cambridge (cash balance)', 'People hold a share of nominal income as cash', 'Md = kPY'],
        ['Keynes (liquidity preference)', 'Three motives: transactions, precautionary, speculative', 'Transactions: kY; speculative demand falls as interest rises'],
        ['Baumol and Tobin (inventory)', 'Cash is an inventory kept for payments', 'C = √(2bY ÷ r)'],
        ['Friedman (restatement)', 'Money is an asset like any other', 'Permanent income, price level, relative returns, inflation'],
        ['Tobin (portfolio)', 'Risk-averse people diversify', 'Money demand falls as the bond rate rises'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why does speculative demand fall as the rate of interest rises?**',
      'Keynes’s wealth-holder has a “normal” or critical rate in mind. A current rate above it is expected to fall, and a fall in rates lifts bond prices, so bonds offer both high interest and a capital gain: hold bonds. A current rate below it is expected to rise, and a rise pulls bond prices down: hold cash.',
      'One person jumps from all bonds to all cash at one rate. But critical rates differ from person to person, so as the rate falls, more and more people switch to cash. Added up, the jumps become a continuous downward curve.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: the same economy through two equations',
    steps: [
      { title: 'The facts', md: `In an imaginary economy, real income Y is ${cr(40000)}, the price level P is 1.50 and people hold k = 0.20 of nominal income as money.` },
      { title: 'Nominal income', md: `PY = 1.50 × ${cr(40000)} = ${cr(60000)}.` },
      { title: 'Cambridge', md: `Md = kPY = 0.20 × ${cr(60000)} = ${cr(12000)}.` },
      { title: 'The slips', md: `Taking k of real income gives ${cr(8000)}; stopping at nominal income gives ${cr(60000)}; taking the part not held as money gives ${cr(48000)}.` },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'The square root rule in one case',
    md: `Rekha’s income for the period is ${rs(225000)}, the broker’s fee is ${rs(25)} for each transfer and the interest rate for the period is 5%. C = √(2 × 25 × 2,25,000 ÷ 0.05) = √22,50,00,000 = ${rs(15000)}. Large withdrawals lose interest; small ones pile up fees. The rule finds the amount that minimises the two together, and it shows that even transactions balances respond to the rate of interest.`,
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'text',
    md: [
      '**Where the theories end up**',
      'Later writers moved from cash for payments to money as an asset. Friedman treats money like any other asset, driven by permanent income and relative returns. Tobin shows why people hold a mix: money is safe but earns nothing, bonds earn but carry risk.',
      '',
      'The trap to remember: when rates are near zero and people fear a capital loss on bonds, they hold whatever money is supplied. Extra money then just sits idle, and monetary policy cannot move the rate of interest or income.',
      '',
      'Whatever the route, the theories agree: money demand rises with real income and falls with the rate of interest.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

function card(n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card {
  return { id: `${T}.card.${String(n).padStart(2, '0')}`, conceptId, front, back, example, usualMistake };
}

const cards: Card[] = [
  card(
    1,
    'c1',
    'The functions of money',
    'Medium of exchange (settles deals), unit of account (common measure of prices), store of value (carries buying power forward) and standard of deferred payment (fixes future payments).',
    `A price tag of ${rs(250)} uses money as a unit of account; paying the ${rs(250)} uses it as a medium of exchange.`,
    'Calling every use of money a medium of exchange.',
  ),
  card(
    2,
    'c1',
    'Qualities of good money',
    'Generally acceptable, durable, easily recognised, difficult to counterfeit, relatively scarce yet elastic in supply, portable, uniform and divisible without loss of value.',
    `Notes of ${rs(10)} and ${rs(500)} let large and small sums both be paid exactly, which is divisibility.`,
    'Listing high material worth as a quality of money; fiat money has none.',
  ),
  card(
    3,
    'c1',
    'Fiat money',
    'Money with no material worth of its own and no link to a metal. Its value rests only on a whole country accepting it.',
    `The paper of a ${rs(500)} note is worth almost nothing, yet the note buys ${rs(500)} of goods.`,
    'Thinking a note can be exchanged for gold at a bank.',
  ),
  card(
    4,
    'c2',
    'Nature of the demand for money',
    'A derived demand for real balances: people want money for its purchasing power. It is a decision on how much of a given stock of wealth to hold as money rather than as other assets such as bonds.',
    `With ${rs(100000)} of wealth, choosing ${rs(20000)} in cash and the rest in bonds is a decision on money demand.`,
    'Mixing up the demand for money with the wish for more income.',
  ),
  card(
    5,
    'c2',
    'What moves the demand for money',
    'Up with income and the price level. Down with the rate of interest, which is the opportunity cost of holding money, and with innovations such as internet banking, payment apps and ATMs.',
    `At 8% interest, holding ${rs(10000)} in cash for a year gives up ${rs(800)}.`,
    'Thinking a higher interest rate makes people hold more cash.',
  ),
  card(
    6,
    'c3',
    'Fisher’s equation of exchange',
    'MV = PT. M is money in circulation, V its transactions velocity, P the average price level and T the number of transactions. PT is the demand for money and MV its supply. Later writers put real output Y for T.',
    `M of ${cr(5000)} with V = 4 gives a money flow of ${cr(20000)}, which at T = 1,000 crore means P = ₹ 20.`,
    'Leaving V out and dividing M by T.',
  ),
  card(
    7,
    'c3',
    'The expanded equation of exchange',
    'MV + M′V′ = PT, where M′ is credit money (bank deposits) and V′ its velocity. V and V′ are taken as constant, and T is fixed in the short run because full employment is assumed.',
    `${cr(5000)} × 4 + ${cr(3000)} × 2 = ${cr(26000)} of money flow.`,
    'Adding M and M′ first and then using one velocity for both.',
  ),
  card(
    8,
    'c4',
    'The Cambridge equation',
    'Md = kPY. Y is real national income, P the price level, PY nominal income and k the share of nominal income held as money. k reflects the economy’s structure and monetary habits.',
    `k = 0.25 and PY = ${cr(80000)} give Md = ${cr(20000)}.`,
    'Taking k of real income Y and forgetting P.',
  ),
  card(
    9,
    'c4',
    'Fisher and Cambridge compared',
    'Both are models of transactions demand and tie money to the price level. Fisher looks at the money flow in a period; the Cambridge cash balance approach looks at the share of income people choose to hold, adding a hedge against uncertainty.',
    `${rs(30000)} of a ${rs(120000)} income held on average is k = 0.25, a choice by the holder.`,
    'Thinking the Cambridge approach brings in the rate of interest formally; Keynes did that.',
  ),
  card(
    10,
    'c5',
    'Keynes’s transactions motive',
    'Cash for current personal and business dealings, because receipts and payments are not synchronised. It has an income side and a business side. It is directly proportional to income and not affected by interest: L = kY.',
    `With k = 0.30, income of ${rs(100000)} calls for transactions balances of ${rs(30000)}.`,
    'Saying Keynes made transactions balances depend on interest.',
  ),
  card(
    11,
    'c5',
    'Keynes’s precautionary motive',
    'Cash for unforeseen needs. It depends on income, on economic and political conditions, and on personal traits such as optimism. It is income elastic and not very sensitive to the rate of interest.',
    `A family keeps ${rs(25000)} aside for a sudden medical bill.`,
    'Mixing up precautionary balances, kept for the unforeseen, with speculative balances, kept for profit.',
  ),
  card(
    12,
    'c6',
    'Speculative demand and the critical rate',
    'Above the critical rate, a wealth-holder expects rates to fall and bond prices to rise, and holds only bonds. Below it, the holder expects the opposite and holds only cash. At the critical rate, the holder is indifferent. Speculative demand and the rate of interest are inversely related.',
    `Critical rate 7%, current rate 9%: a holder of ${rs(500000)} keeps it all in bonds.`,
    'Forgetting that bond prices move opposite to interest rates.',
  ),
  card(
    13,
    'c6',
    'The liquidity trap',
    'At a rate near zero, people prefer money to bonds and hold any amount supplied. Speculative demand is perfectly elastic and the curve runs parallel to the X axis. Monetary policy cannot change the rate of interest or income.',
    `A central bank adds ${cr(10000)} of money, and the public simply holds it.`,
    'Thinking a bigger dose of money will work in a trap.',
  ),
  card(
    14,
    'c7',
    'The Baumol and Tobin inventory approach',
    'Cash is an inventory held for transactions. There are two stores of value, money and an interest-bearing asset, with a fixed cost of moving between them. C = √(2bY ÷ r), where C is the amount of each withdrawal, which is also the average withdrawal as all are equal. The holding rises with income, the price level and transfer cost, and falls with the rate of interest.',
    `b = ₹ 20, Y = ${rs(250000)}, r = 0.10: C = √10,00,00,000 = ${rs(10000)}.`,
    'Forgetting the 2 or the square root; or saying a higher fee lowers cash held.',
  ),
  card(
    15,
    'c8',
    'Friedman’s restatement',
    'Demand for money follows the theory of demand for capital assets. It depends on total wealth (permanent income ÷ the discount rate), the price level, the returns on bonds and stocks, and inflation. The five asset classes are money, bonds, equity, physical capital and human capital.',
    `Permanent income of ${rs(600000)} at a discount rate of 8% gives wealth of ${rs(7500000)}.`,
    'Using current income, which is the Keynesian measure.',
  ),
  card(
    16,
    'c9',
    'Tobin’s portfolio approach',
    'People prefer more wealth to less and less risk to more at a given return. So they hold a mix of safe money, which earns nothing, and risky bonds or shares. A higher return on bonds moves wealth out of money, so the liquidity preference curve slopes downward.',
    `Of ${rs(200000)}, a risk averter might hold ${rs(60000)} in money and the rest in bonds.`,
    'Applying Keynes’s all-or-nothing choice to Tobin’s investor.',
  ),
  card(
    17,
    'c9',
    'What the theories share',
    'All of them relate the demand for money positively to real income and inversely to the rate of interest. Real income, interest rates and inflation expectations are the main predictors. Countries differ, so no uniform pattern is expected.',
    `A 5% rise in real income and a rise in interest from 6% to 8% pull money demand in opposite ways.`,
    'Thinking the theories disagree on the direction of these links.',
  ),
  card(
    18,
    'c2',
    'How money is measured',
    'Narrow money is currency and transferable deposits. Broad money adds other deposits, such as savings and term deposits, and securities other than shares, such as commercial paper. It covers what gives a store of value and liquidity.',
    `${rs(10000)} of notes and ${rs(30000)} in a current account are narrow money; a ${rs(50000)} term deposit counts only in broad money.`,
    'Counting shares of stock as broad money.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: string[];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: boolean }>>;
}

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: { text: s.text },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const CAMBRIDGE = 'Cambridge cash balance equation: Md = kPY.';
const FISHER = 'Equation of exchange: MV = PT.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which of these is not one of the functions of money?',
    conventions: [],
    hints: ['Money is a tool for exchange and measure, not a policy.'],
    working: [['Functions', 'Medium of exchange, unit of account, store of value, standard of deferred payment.']],
    explanation: 'Money does not by itself fix prices; it only provides the unit in which they are stated.',
    options: ['Medium of exchange', 'Unit of account', 'Control of prices', 'Store of value'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took medium of exchange to describe what money is, not what it does.', why: 'Settling deals is the basic function of money.', key: true },
      b: { mistake: 'Took unit of account for a bookkeeping term.', why: 'Stating all prices in one unit is a function of money.' },
      d: { mistake: 'Thought cash cannot store value because it earns no interest.', why: 'Money carries purchasing power forward even though it earns little.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c3',
    difficulty: 'easy',
    text: `In an imaginary economy, P is ₹ 25 and T is 400 crore transactions. V is 5. What money stock does the equation of exchange require?`,
    conventions: [FISHER],
    hints: ['M = PT ÷ V.'],
    working: [['Money stock', `₹ 25 × 400 crore ÷ 5 = ${cr(2000)}`]],
    explanation: `The value of transactions is ${cr(10000)}, and with V = 5 a stock of ${cr(2000)} carries it.`,
    options: [cr(10000), cr(2000), cr(50000), cr(80)],
    answer: 'b',
    errors: {
      a: { mistake: 'Stopped at PT and did not divide by V.', why: 'Each rupee is spent V times, so less money than PT is needed.', key: true },
      c: { mistake: 'Multiplied by V instead of dividing.', why: 'M = PT ÷ V.' },
      d: { mistake: 'Left P out and worked T ÷ V.', why: 'The value of transactions is P times T.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'The equation Md = kPY belongs to which approach, named after what people are said to keep?',
    conventions: [],
    hints: ['Think of what people are said to hold.'],
    working: [['Name', 'It looks at the balances of cash people hold.']],
    explanation: 'The Cambridge version is the cash balance approach, set out as Md = kPY.',
    options: ['Transactions approach', 'Liquidity preference theory', 'Inventory approach', 'Cash balance approach'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave Fisher’s approach.', why: 'The transactions approach is the name for MV = PT.', key: true },
      b: { mistake: 'Gave Keynes’s theory.', why: 'Liquidity preference belongs to Keynes.' },
      c: { mistake: 'Gave the Baumol and Tobin approach.', why: 'The inventory approach came later, from Baumol and Tobin.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'On Keynes’s view, the transactions demand for money depends mainly on which of these?',
    conventions: [],
    hints: ['Think of why people need cash between paydays.'],
    working: [['Relation', 'Transactions demand = kY, a direct proportion to income.']],
    explanation: 'Keynes makes transactions demand a positive function of income and does not treat it as affected by interest.',
    options: ['The level of income', 'The rate of interest', 'The critical rate', 'The price of bonds'],
    answer: 'a',
    errors: {
      b: { mistake: 'Used the factor that drives speculative balances.', why: 'Keynes did not take transaction balances as affected by interest.', key: true },
      c: { mistake: 'Applied the critical rate to everyday cash.', why: 'The critical rate belongs to the speculative motive.' },
      d: { mistake: 'Looked at bond prices, as a speculator would.', why: 'Bond prices matter for the speculative motive.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: `In an imaginary economy, the price level is 1.20 and real income is ${cr(50000)}. Money balances demanded are ${cr(18000)}. What is the Cambridge k?`,
    conventions: [CAMBRIDGE, 'Give k correct to two decimal places.'],
    hints: ['k = Md ÷ PY.'],
    working: [
      ['Nominal income', `1.20 × ${cr(50000)} = ${cr(60000)}`],
      ['k', `${cr(18000)} ÷ ${cr(60000)} = 0.30`],
    ],
    explanation: `Balances of ${cr(18000)} are 0.30 of nominal income of ${cr(60000)}.`,
    options: ['0.36', '0.30', '0.70', '0.25'],
    answer: 'b',
    errors: {
      a: { mistake: 'Divided by real income.', why: 'k is a share of nominal income, PY.', key: true },
      c: { mistake: 'Gave the share not held as money.', why: 'That is 1 − k.' },
      d: { mistake: 'Divided by P once more after finding k.', why: 'P is used only to reach nominal income.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Government bonds yield 11%, while most wealth-holders regard 7% as the normal rate. On Keynes’s reasoning, what do they expect next?',
    conventions: [],
    hints: ['Compare the current rate with a normal rate.'],
    working: [['Reasoning', 'A rate above normal is expected to fall, and a fall in rates lifts bond prices.']],
    explanation: 'A high current rate is expected to fall, which means bond prices are expected to rise, so people prefer bonds.',
    options: ['Yields will climb further and bond prices will slip', 'Yields will hold at 11% and bond prices will not move', 'Yields will come down and bond prices will go up', 'Yields will come down and bond prices will go down too'],
    answer: 'c',
    errors: {
      a: { mistake: 'Expected a high rate to go higher.', why: 'People compare with a normal rate and expect a return towards it.', key: true },
      b: { mistake: 'Assumed no change is expected.', why: 'The theory rests on expected change.' },
      d: { mistake: 'Moved bond prices the same way as rates.', why: 'Bond prices move against interest rates.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: `Sunita’s income for the period is ${rs(360000)}, the broker’s fee is ${rs(20)} for each transfer and the interest rate for the period is 10%. What is the cost-minimising amount of each cash withdrawal?`,
    conventions: ['Square root rule: C = √(2bY ÷ r), where C is the amount of each withdrawal (the withdrawals being equal, this is also the average withdrawal) and r is a decimal.', 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['Work inside the root first.'],
    working: [
      ['Inside the root', '2 × 20 × 3,60,000 ÷ 0.10 = 14,40,00,000'],
      ['Square root', `√14,40,00,000 = ${rs(12000)}`],
    ],
    explanation: `The withdrawal that minimises fees and interest lost together is ${rs(12000)}.`,
    options: [rs(8485), rs(12000), rs(37947), rs(1200)],
    answer: 'b',
    errors: {
      a: { mistake: 'Left out the 2 under the root.', why: 'The rule is the square root of 2bY ÷ r.', key: true },
      c: { mistake: 'Took the square root before dividing by r.', why: 'r sits inside the root with the rest.' },
      d: { mistake: 'Used r = 10 instead of 0.10.', why: 'r goes in as a decimal, so 10% is 0.10.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Friedman holds that the demand for money is determined by which income?',
    conventions: [],
    hints: ['The measure looks beyond this year.'],
    working: [['Measure', 'Permanent income is the present expected value of all future income.']],
    explanation: 'Friedman uses permanent income, the measure of wealth in this theory, in place of the Keynesian current income.',
    options: ['Current income', 'Disposable income', 'Permanent income', 'Nominal income of the last year'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the Keynesian measure.', why: 'Friedman replaces current income with permanent income.', key: true },
      b: { mistake: 'Gave a term from national income.', why: 'Disposable income is not the measure used.' },
      d: { mistake: 'Looked backward at one year.', why: 'The measure looks forward over all future income.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'An economy is in a liquidity trap and the central bank buys government securities in the open market. Which outcome is expected?',
    conventions: [],
    hints: ['Think of what people do with the added cash.'],
    working: [['Reasoning', 'People hold whatever money is supplied at the given rate, so the added cash stays idle.']],
    explanation: 'In a liquidity trap an open market purchase changes neither the rate of interest nor income: the money is simply held.',
    options: ['The rate of interest falls and income rises', 'Income rises through a fall in bond demand', 'The rate of interest rises sharply', 'The rate of interest and income stay about where they were'],
    answer: 'd',
    errors: {
      a: { mistake: 'Applied the normal effect of easier money.', why: 'In a trap the extra money is hoarded, not lent or invested.', key: true },
      b: { mistake: 'Found a route to higher income that does not exist here.', why: 'Income does not respond in the trap.' },
      c: { mistake: 'Moved the rate the wrong way.', why: 'A purchase of securities does not push the rate up.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'How does Tobin’s investor differ from Keynes’s typical wealth-holder in the speculative theory?',
    conventions: [],
    hints: ['Compare what each actually holds.'],
    working: [['Compare', 'Keynes: all cash or all bonds. Tobin: a diversified mix, because of risk aversion.']],
    explanation: 'Keynes’s individual holds all of one asset, while Tobin explains why a person holds both money and bonds at once.',
    options: ['Tobin’s investor holds a mix of assets; Keynes’s holds all cash or all bonds', 'Tobin’s investor holds all cash or all bonds; Keynes’s holds a mix', 'Tobin’s investor ignores the return on bonds', 'Tobin’s investor holds no money at all'],
    answer: 'a',
    errors: {
      b: { mistake: 'Swapped the two theories.', why: 'The all-or-nothing choice is Keynes’s.', key: true },
      c: { mistake: 'Dropped the return from Tobin’s analysis.', why: 'The return on bonds is half of the trade-off.' },
      d: { mistake: 'Took money out of the portfolio.', why: 'Money is the safe part of the portfolio.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c3',
    difficulty: 'complex',
    text: `In an imaginary economy, M is ${cr(4000)}, V is 5, M′ is ${cr(3200)} and V′ is 4. There are 1,600 crore transactions. By how much does the average price level exceed what it would be with no credit money?`,
    conventions: ['Equation of exchange with bank deposits: MV + M′V′ = PT.', 'Other figures stay as stated when credit money is left out.'],
    hints: ['The gap is what credit money adds: M′V′ ÷ T.'],
    working: [
      ['With credit money', `(${cr(20000)} + ${cr(12800)}) ÷ 1,600 crore = ₹ 20.50`],
      ['Without it', `${cr(20000)} ÷ 1,600 crore = ₹ 12.50`],
      ['Difference', '₹ 20.50 − ₹ 12.50 = ₹ 8.00'],
    ],
    explanation: 'Credit money adds ₹ 8.00 to the price level: its flow of ₹ 12,800 crore spread over 1,600 crore transactions.',
    options: ['₹ 8.00', '₹ 12.50', '₹ 20.50', '₹ 2.00'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the price level with no credit money.', why: 'The question asks for the gap between the two levels.', key: true },
      c: { mistake: 'Gave the price level with credit money.', why: 'The question asks for the gap, not the level.' },
      d: { mistake: 'Left V′ out and worked M′ ÷ T.', why: 'Credit money turns over V′ times.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'Which change would lower the quantity of money people want to hold?',
    conventions: [],
    hints: ['Look for the change that raises the cost of holding money or the ease of doing without it.'],
    working: [['Reasoning', 'A higher interest rate raises the opportunity cost of holding cash.']],
    explanation: 'Only the rise in interest lowers money demand; higher income and prices raise it.',
    options: ['A rise in incomes', 'A rise in the price level', 'A fall in the rate of interest', 'A rise in the rate of interest'],
    answer: 'd',
    errors: {
      a: { mistake: 'Reversed the income effect.', why: 'More income means more spending and more money demanded.', key: true },
      b: { mistake: 'Reversed the price effect.', why: 'Higher prices need more nominal money.' },
      c: { mistake: 'Reversed the interest effect.', why: 'A lower rate makes cash cheaper to hold.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: why anyone holds money'),
  cardsLevel(T, 2, 'Cards: functions, motives and theories'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 8, 0.8, {
    templateIds: ['E17.money-function', 'E17.money-quality', 'E17.demand-factor', 'E17.keynes-motive'],
    handwrittenIds: hwIds(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations and motives', 8, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(12) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The equations at work', 8, 0.7, {
    templateIds: ['E17.fisher-expanded', 'E17.cambridge-k', 'E17.keynes-total', 'E17.square-root-rule'],
    handwrittenIds: hwIds(5, 7),
  }),
  questionLevel(T, 7, 'medium', 'Motives and later theories', 10, 0.7, {
    templateIds: ['E17.demand-nature', 'E17.fisher-ideas', 'E17.cambridge-ideas', 'E17.speculative-logic', 'E17.inventory-idea', 'E17.friedman-determinants', 'E17.tobin-portfolio'],
    handwrittenIds: hwIds(6, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10, 11) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 15, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Barter', definition: 'Direct exchange of goods for goods, with no money.' },
  { term: 'Fiat money', definition: 'Money with no material worth of its own, valued because a nation agrees to it.' },
  { term: 'Liquidity', definition: 'How quickly an asset can become cash at about its full worth.' },
  { term: 'Real balances', definition: 'Nominal money adjusted for the price level, showing its command over goods and services.' },
  { term: 'Velocity of circulation', definition: 'The average number of times a unit of money is spent in a period.' },
  { term: 'Cambridge k', definition: 'The share of nominal income that people hold as cash balances.' },
  { term: 'Liquidity preference', definition: 'The wish to keep wealth as money and not in bonds or other investments that pay interest.' },
  { term: 'Critical rate of interest', definition: 'The normal rate a wealth-holder has in mind; above it bonds are held, below it cash.' },
  { term: 'Liquidity trap', definition: 'A state in which the public holds any money supplied at a given rate, so monetary policy cannot change the rate of interest or income.' },
  { term: 'Square root rule', definition: 'C = √(2bY ÷ r): the cost-minimising amount of each cash withdrawal.' },
  { term: 'Permanent income', definition: 'What all expected future income is worth today; Friedman’s measure of wealth.' },
  { term: 'Risk aversion', definition: 'Preferring less risk to more at a given rate of return.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U8',
    unitTitle: 'Money Market',
    title: 'Demand for money',
    summary:
      'Why people hold money and how much: the functions of money, what moves the demand for it, the Fisher and Cambridge equations, Keynes’s three motives and the liquidity trap, and the later theories of Baumol, Tobin and Friedman.',
    order: 17,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
