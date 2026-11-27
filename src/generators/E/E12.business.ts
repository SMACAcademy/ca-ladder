/**
 * E12 templates on three well-known episodes (c8) and on what the cycle means for business decisions
 * (c9). The years of the episodes are history, not recall: no answer depends on a date.
 */
import { err, fixedMcqTemplate, pickTemplate, tfStatementTemplate, type FixedMcq, type Sided, type Statement } from './E12.shared';

// ---------------------------------------------------------------- c8 complex: the episodes

export const HISTORY_CASES: FixedMcq[] = [
  {
    prompt: 'Two economists discuss the Great Depression of the 1930s. The first blames too little aggregate expenditure. The second blames a banking crisis and too little money. Which description is correct?',
    correct: 'The first view is that of Keynes; the second is the monetarist view.',
    wrong: [
      err('The first view is the monetarist view; the second is that of Keynes.', 'Swapped the two explanations.', 'Keynes stressed low aggregate expenditure; the monetarists stressed the banking crisis and low money supply.', true),
      err('Both views are that of Schumpeter, who explained cycles by innovations.', 'Tied the episode to innovations.', 'Neither view mentions innovation.'),
      err('Both views are that of Pigou, who explained cycles by moods.', 'Tied the episode to moods.', 'Neither view rests on optimism or pessimism.'),
    ],
    working: 'Low aggregate expenditure is a demand explanation; a banking crisis with low money supply is a monetary one.',
    explanation: 'Economists differ on the Great Depression: Keynes pointed to lower aggregate expenditure, and monetarists to the banking crisis and low money supply.',
  },
  {
    prompt: 'Which set of factors helped the world’s economies climb out of the Great Depression?',
    correct: 'A larger money supply, a big international inflow of gold and higher government spending',
    wrong: [
      err('Cuts in government spending and a smaller money supply', 'Reversed the measures that helped.', 'Recovery came with more money and more government spending, not less.', true),
      err('A fall in world trade and the closing of banks', 'Listed features of the slump as its cure.', 'These made the depression worse.'),
      err('Higher interest rates and lower gold inflows', 'Picked measures that tighten credit.', 'Tighter conditions would have held back recovery.'),
    ],
    working: 'Recovery needs spending. More money, gold inflows and government spending all raised it.',
    explanation: 'From 1933, more money, gold inflows and increased government spending helped economies move towards expansion.',
  },
  {
    prompt: 'In the IT bubble of the late 1990s, many new internet companies drew large funds and saw their share prices soar, with a ‘growth over profits’ outlook. What best describes how the episode ended?',
    correct: 'The companies could not last: many ran out of capital and were closed or taken over, and stock markets fell.',
    wrong: [
      err('The companies became highly profitable, and stock markets kept on rising.', 'Thought the bubble ended well.', 'Many ran out of capital, and share prices crashed.', true),
      err('Governments bought all the companies, so no investor lost money.', 'Invented a rescue.', 'Nearly half of them were shut down or taken over by other companies, and markets crashed.'),
      err('Nothing happened to the wider economy, because internet companies were outside it.', 'Treated the bubble as separate from the economy.', 'The fall in stock markets was followed by a downturn in activity.'),
    ],
    working: 'Over-optimism lifted prices well above what the companies could earn. When the funds ran out, the bubble burst.',
    explanation: 'The bubble burst when the firms ran short of capital; stock markets crashed and economies began to feel the downturn.',
  },
  {
    prompt: 'Before the global crisis of 2008-09, loans in the USA were given even to borrowers with poor credit, and too many houses were built. What set off the crisis itself?',
    correct: 'House prices began to fall, sub-prime borrowers defaulted on a large scale, and banks made heavy losses.',
    wrong: [
      err('House prices kept rising, so borrowers made large profits, and banks collapsed from having too much cash.', 'Got the direction of house prices wrong.', 'Oversupply pushed house prices down, and that caused the defaults.', true),
      err('The US central bank raised rates so much that nobody could borrow from the start.', 'Reversed the low-rate setting of the boom.', 'The boom in housing was built on low interest rates and easy credit.'),
      err('A worldwide failure of crops cut incomes in the USA.', 'Blamed a natural factor.', 'The crisis arose in US financial markets, not in agriculture.'),
    ],
    working: 'Easy credit, then a housing boom, then oversupply, then falling prices, then defaults, then bank losses, which then spread through the economy.',
    explanation: 'The crisis began in US financial markets: defaults on sub-prime loans caused bank losses that spread to the US and world economies.',
  },
  {
    prompt: 'After the IT bubble burst, US interest rates were cut to end the recession. The cheap credit then fed a housing boom. What does this link between the two episodes show?',
    correct: 'A measure that ends one downturn can help to build the excesses behind the next one.',
    wrong: [
      err('Lower interest rates have no effect on spending.', 'Thought interest rates do not matter.', 'Cheaper credit is what drew households into buying houses.', true),
      err('The two episodes had nothing in common.', 'Saw no link between the episodes.', 'The rate cut that followed the first episode set the stage for the second.'),
      err('Business cycles can be ended for ever by one cut in interest rates.', 'Thought a rate cut abolishes cycles.', 'The cut ended one recession, and a much larger crisis followed.'),
    ],
    working: 'The low rates meant large liquidity with banks, cheaper credit and a surge in house buying, and the excess that followed led to the crisis.',
    explanation: 'Here one cycle grew out of another: the policy response to one slump helped to create the boom before the next.',
  },
];

export const historyCaseTemplate = fixedMcqTemplate({
  name: 'history-reasoning',
  conceptId: 'c8',
  difficulty: 'complex',
  items: HISTORY_CASES,
  hint: 'Each episode has the same shape: a cause, a boom or a shock, a fall in spending, and a spread to the rest of the economy.',
});

export const HISTORY_TF: Statement[] = [
  {
    text: 'The Great Depression started in the USA and became worldwide.',
    truth: true,
    reason: 'It was the longest, deepest and most widespread depression of the twentieth century, and it spread from the USA to the world.',
    mistake: 'Did not know that the depression spread worldwide.',
    why: 'It began in the USA but production, employment and income fell across the world.',
  },
  {
    text: 'Economists do not agree on what caused the Great Depression.',
    truth: true,
    reason: 'Explanations include low aggregate expenditure, the banking crisis and low money supply, and deflation, over-indebtedness, lower profits and pessimism.',
    mistake: 'Thought there is a single agreed cause.',
    why: 'Several explanations remain in use.',
  },
  {
    text: 'The global economic crisis of 2008-09 had its origin in US financial markets.',
    truth: true,
    reason: 'Sub-prime lending and a housing bubble in the USA led to bank losses that spread to the world.',
    mistake: 'Did not know where the crisis began.',
    why: 'The crisis arose in US housing finance.',
  },
  {
    text: 'During the IT bubble, investors were over-optimistic and less cautious than usual.',
    truth: true,
    reason: 'Over-optimism pushed the share prices of internet companies up sharply, with little regard for their profits.',
    mistake: 'Thought investors were careful in the bubble.',
    why: 'Over-optimism is what formed the bubble.',
  },
  {
    text: 'The Great Depression was confined to the USA.',
    truth: false,
    reason: 'It began in the USA but became worldwide, and global output fell heavily.',
    mistake: 'Thought the depression stayed in one country.',
    why: 'It was the most widespread depression of the twentieth century.',
  },
  {
    text: 'The crisis of 2008-09 began with a shortage of houses in the USA.',
    truth: false,
    reason: 'Houses were built in excess during the boom, and their oversupply brought prices down.',
    mistake: 'Reversed oversupply and shortage.',
    why: 'Too many houses, not too few, led to falling prices and defaults.',
  },
  {
    text: 'High interest rates in the late 1990s encouraged the start-up internet companies to borrow.',
    truth: false,
    reason: 'It was low interest rates that encouraged start-up internet companies to borrow from the markets.',
    mistake: 'Got the interest rate setting wrong.',
    why: 'High rates would discourage borrowing.',
  },
  {
    text: 'Keynes held that the Great Depression was caused by a burst of innovation.',
    truth: false,
    reason: 'Keynes regarded lower aggregate expenditure as the cause of the massive fall in income and employment.',
    mistake: 'Gave Keynes the explanation linked with Schumpeter.',
    why: 'Keynes’s explanation rests on aggregate expenditure, not on innovation.',
  },
];

export const tfHistoryTemplate = tfStatementTemplate({
  name: 'tf-history',
  conceptId: 'c8',
  difficulty: 'medium',
  leads: [(c) => `${c.who} is reading about past cycles.`, () => 'Consider this statement about a well-known episode.'],
  statements: HISTORY_TF,
  hints: ['Recall where each episode began and what drove it: a fall in spending, over-optimism in internet shares, or easy housing credit.'],
});

// ---------------------------------------------------------------- c9 medium: cyclical businesses

export const CYCLICAL = 'cyclical';
export const STEADIER = 'steadier';

const cyclicalWhy = 'Its sales depend closely on how fast the economy is growing, so demand is strong in a boom and drops sharply in a slump.';
const cyclicalSlip = 'Did not see how closely this business depends on the growth of the economy.';
const steadyWhy = 'Buyers keep coming in a downturn, because the product is a necessity or a cheaper choice.';
const steadySlip = 'Thought every business depends equally on the growth of the economy.';

export const BUSINESSES: Sided[] = [
  { text: 'A fashion retailer in a large shopping mall', side: CYCLICAL, why: cyclicalWhy, mistake: cyclicalSlip },
  { text: 'A maker of electrical goods for the home', side: CYCLICAL, why: cyclicalWhy, mistake: cyclicalSlip },
  { text: 'A house-builder', side: CYCLICAL, why: cyclicalWhy, mistake: cyclicalSlip },
  { text: 'A fine-dining restaurant', side: CYCLICAL, why: cyclicalWhy, mistake: cyclicalSlip },
  { text: 'An advertising agency', side: CYCLICAL, why: cyclicalWhy, mistake: cyclicalSlip },
  { text: 'An overseas tour operator', side: CYCLICAL, why: cyclicalWhy, mistake: cyclicalSlip },
  { text: 'A shop selling rice, salt and other staples', side: STEADIER, why: steadyWhy, mistake: steadySlip },
  { text: 'A pharmacy selling everyday medicines', side: STEADIER, why: steadyWhy, mistake: steadySlip },
  { text: 'A low-priced store that offers cheaper alternatives to costly brands', side: STEADIER, why: steadyWhy, mistake: 'Did not see that buyers can move to cheaper choices in a slump.' },
  { text: 'A budget eatery that gives good value for money', side: STEADIER, why: steadyWhy, mistake: 'Did not see that buyers can move to cheaper choices in a slump.' },
];

export const businessPickTemplate = pickTemplate({
  name: 'cyclical-business',
  conceptId: 'c9',
  difficulty: 'medium',
  asks: {
    [CYCLICAL]: 'Which of these is most likely to be a cyclical business?',
    [STEADIER]: 'Which of these is likely to hold up best, or even gain, in an economic slump?',
  },
  leads: [(c) => `${c.who}, an investor in ${c.town}, is comparing four businesses.`, () => 'Business cycles do not affect all firms uniformly.'],
  items: BUSINESSES,
  hints: ['A cyclical business sells what people buy more of when incomes are growing, and can put off when they are not.'],
});

// ---------------------------------------------------------------- c9 complex: decisions over the cycle

export const DECISION_CASES: FixedMcq[] = [
  {
    prompt: 'A kitchen-appliance company in Sangli plans to launch a costly new oven. Its indicators suggest that the economy is entering a recession. What should it weigh first?',
    correct: 'The stage of the cycle, since it is an important determinant of a new product’s success, and it may call for a change in timing, price or promotion.',
    wrong: [
      err('Nothing about the economy, because a good product sells equally well in every phase.', 'Thought the cycle does not matter to a launch.', 'Demand for a costly durable falls heavily in a recession.', true),
      err('Only last year’s profit, because the past decides the launch.', 'Looked back instead of ahead.', 'A launch is a forward-looking decision that depends on the coming economic conditions.'),
      err('Only the cost of the factory building, because demand does not change in a recession.', 'Thought demand holds up in a recession.', 'Lower income and confidence reduce demand, so the launch must allow for them.'),
    ],
    working: 'Durables are hit hard in a downturn, so the phase of the cycle bears directly on whether to launch now and at what price.',
    explanation: 'The phase of the cycle affects market entry and the success of a launch, so firms plan product, price and promotion around it.',
  },
  {
    prompt: 'A garment exporter expects orders to fall sharply over the next year as a downturn sets in. Which response shows sound use of knowledge of the cycle?',
    correct: 'Adjust production and labour use to the expected demand, and hold back forward plans for expansion.',
    wrong: [
      err('Double its capacity now, because recessions do not last.', 'Planned for a boom during a downturn.', 'Heavy investment just as demand falls leads to excess capacity.', true),
      err('Keep production exactly unchanged, whatever the demand may be.', 'Ignored the need to fit output to demand.', 'Producers who keep output unchanged as demand falls are left with unsold stock.'),
      err('Ignore the forecast, because no forecast is ever of any use.', 'Thought imperfect forecasts are useless.', 'Forecasts are not perfectly reliable, but used carefully they help a firm to prepare.'),
    ],
    working: 'Different phases call for different levels of input use, especially labour, so a firm expands or rationalises to suit the stage of the cycle.',
    explanation: 'Firms should fit production and input use to the phase of the cycle and plan forward with that in mind.',
  },
  {
    prompt: 'Why should a firm use economic forecasts, given that they are not perfectly reliable?',
    correct: 'Because, applied carefully and taken together, they help a firm to prepare for changes in the direction of the economy.',
    wrong: [
      err('Because they give the exact date of every turning point.', 'Thought forecasts are exact.', 'Forecasts are not perfectly reliable, and turning points are very hard to predict.', true),
      err('Because forecasts make a firm’s own judgement unnecessary.', 'Thought forecasts replace judgement.', 'Forecasts support a manager’s judgement; they do not take its place.'),
      err('Because the entrepreneur’s hunches are always correct and forecasts confirm them.', 'Took hunches for certainties.', 'Hunches are not perfectly reliable either.'),
    ],
    working: 'Neither forecasts nor hunches are perfect, yet knowing the phase of the cycle helps a firm to anticipate the market and respond with alertness.',
    explanation: 'Careful use of forecasts helps firms prepare for changes in the economy, before or soon after they happen.',
  },
  {
    prompt: 'During a slump, a chain of low-priced hotels in Karimnagar finds that its rooms are fuller than before. What best explains this?',
    correct: 'Some businesses gain in a downturn, because customers see their products as good value or as a cheaper alternative.',
    wrong: [
      err('It shows that a slump raises everyone’s income.', 'Thought a slump raises incomes.', 'Incomes fall in a slump, which is why buyers move to cheaper choices.', true),
      err('It must be a data error, since every business loses in a slump.', 'Thought that all firms must lose in a slump.', 'Cycles do not affect all sectors uniformly, and some firms benefit.'),
      err('It shows that the economy has reached a peak.', 'Read one firm’s gain as a peak.', 'One firm’s sales do not show the phase of the whole economy.'),
    ],
    working: 'Buyers cut down from costly to cheaper choices, so a low-priced firm can gain as the costly ones lose.',
    explanation: 'Cycles affect firms unevenly: some actually benefit in a downturn because they offer value for money.',
  },
  {
    prompt: 'Which statement best sums up why the business cycle matters to a profit-maximising firm?',
    correct: 'It affects the demand for the firm’s products and so its profits, and so decisions on expansion, downsizing and forward planning depend on it.',
    wrong: [
      err('It matters only to the government, because firms cannot be affected by it.', 'Thought the cycle concerns only the government.', 'Firms are directly affected through demand and profits.', true),
      err('It matters only in a depression, and a firm can ignore it at other times.', 'Thought the cycle matters only at the bottom.', 'Firms must respond across the whole cycle: boom, downturn, recession and recovery.'),
      err('It matters only to firms that export.', 'Thought only exporters are affected.', 'Business cycles affect all aspects of an economy, and all kinds of firms.'),
    ],
    working: 'Prosperity opens up opportunities, and recession reduces them. A firm that knows the phase can plan accordingly.',
    explanation: 'Knowledge of the cycle helps a firm to frame policy, because the phase shapes demand, opportunities and profits.',
  },
];

export const decisionCaseTemplate = fixedMcqTemplate({
  name: 'decision-reasoning',
  conceptId: 'c9',
  difficulty: 'complex',
  items: DECISION_CASES,
  hint: 'Ask how the phase of the cycle affects the demand for this firm’s product, and what the firm can do about it in time.',
});
