/**
 * E15 templates on the fiscal functions of government (c1) and centre and state finance (c2). Every
 * verify finds the printed situation or statements in its own pool and checks the answer against
 * the pool's label or verdict, without the generator's choices.
 */
import { classifyTemplate, statementTemplate, type Situation, type Statement } from './E15.shared';

// ---------------------------------------------------------------- c1: which function a measure serves

const ALLOCATION = 'Allocation function';
const REDISTRIBUTION = 'Redistribution function';
const STABILISATION = 'Stabilisation function';
const MONETARY = 'Not fiscal: a monetary policy measure';

const FUNCTION_MEANINGS: Record<string, string> = {
  [ALLOCATION]: 'Deciding how resources are divided between private and public goods, and correcting what the market supplies too much or too little of.',
  [REDISTRIBUTION]: 'Changing the distribution of income and wealth towards what society considers fair, through taxes and transfers.',
  [STABILISATION]: 'Using the budget to keep employment high and prices stable as the economy swings between boom and slump.',
  [MONETARY]: 'A measure of the central bank acting on money and credit, not on the government’s own taxes and spending.',
};

const FUNCTION_SITUATIONS: Situation[] = [
  {
    marker: 'street lights and storm-water drains',
    text: (c) => `The municipal budget of ${c.town} sets aside money to build street lights and storm-water drains, which no private firm would supply because no one can be charged for them.`,
    answer: ALLOCATION,
    key: REDISTRIBUTION,
    keyWhy: 'Every resident gains from the lights and drains, rich or poor; the point is to supply goods the market would not, which is allocation.',
    because: 'The government is providing public goods that the market fails to supply, so it is deciding how resources are allocated.',
  },
  {
    marker: 'subsidy on every dose of a vaccine',
    text: (c) => `The government of ${c.state} pays a subsidy on every dose of a vaccine, because people left to themselves buy fewer doses than society needs.`,
    answer: ALLOCATION,
    key: STABILISATION,
    keyWhy: 'The subsidy is not meant to lift total demand in a slump; it shifts resources towards a good the market under-supplies.',
    because: 'The subsidy corrects an output the market gets wrong, moving resources towards vaccination: that is allocation.',
  },
  {
    marker: 'monthly pension to elderly people',
    text: (c) => `${c.state} pays a monthly pension to elderly people with no income, financed by higher rates of tax on large incomes.`,
    answer: REDISTRIBUTION,
    key: ALLOCATION,
    keyWhy: 'No good is being provided in place of the market; income is being moved from the better-off to the poor.',
    because: 'Money is taxed from high incomes and paid as transfers to the poor, which changes the distribution of income.',
  },
  {
    marker: 'higher rate of tax on luxury cars',
    text: () => 'The government levies a higher rate of tax on luxury cars and uses the money to sell food grains cheaply to poor households.',
    answer: REDISTRIBUTION,
    key: STABILISATION,
    keyWhy: 'The measure is not aimed at total demand, employment or the price level; it moves purchasing power from the rich to the poor.',
    because: 'Taxing goods bought by the rich to cheapen essentials for the poor changes the distribution of real income.',
  },
  {
    marker: 'demand falls sharply and unemployment rises',
    text: () => 'When demand falls sharply and unemployment rises, the government cuts income tax rates and spends more on roads and housing to revive spending.',
    answer: STABILISATION,
    key: MONETARY,
    keyWhy: 'Tax cuts and public spending are the government’s own budget tools, so the measure is fiscal; monetary policy is the central bank’s control of money and credit.',
    because: 'Lower taxes and more public spending raise total demand in a slump, aiming at higher employment: that is stabilisation.',
  },
  {
    marker: 'prices are rising fast because total demand',
    text: () => 'When prices are rising fast because total demand runs ahead of output, the government cuts its own spending and raises taxes.',
    answer: STABILISATION,
    key: REDISTRIBUTION,
    keyWhy: 'Higher taxes here are meant to reduce total demand and calm prices, not to move income from one group to another.',
    because: 'Cutting spending and raising taxes reduces total demand and checks inflation: that is stabilisation.',
  },
];

export const fiscalFunctionTemplate = classifyTemplate({
  name: 'fiscal-function-identify',
  conceptId: 'c1',
  difficulty: 'easy',
  situations: FUNCTION_SITUATIONS,
  meanings: FUNCTION_MEANINGS,
  ask: ['Which function of government does this measure mainly serve?', 'Which fiscal function is this mainly an example of?'],
  hints: ['Ask what the measure is for: supplying goods the market gets wrong, sharing income more fairly, or steadying the whole economy.'],
  mistake: (label) => (label === MONETARY ? 'Took a budget measure for monetary policy.' : `Chose the ${label.toLowerCase()}.`),
});

// ---------------------------------------------------------------- c1: statements about the three functions

const FUNCTION_STATEMENTS: Statement[] = [
  {
    text: 'The allocation function concerns how resources are divided between private goods and public goods, and which public goods are provided.',
    truth: true,
    reason: 'Allocation is about what the economy produces: the government supplies public goods and corrects outputs the market gets wrong.',
    mistake: 'Thought allocation is about sharing income.',
    why: 'Sharing income fairly is the redistribution function; allocation is about which goods are produced.',
  },
  {
    text: 'Progressive income taxes combined with transfer payments to poorer households serve the redistribution function.',
    truth: true,
    reason: 'Taxing higher incomes at higher rates and paying transfers to the poor narrows the gap between incomes.',
    mistake: 'Did not see that progressive taxes and transfers move income between groups.',
    why: 'Taking more from high incomes and giving to low incomes is exactly what redistribution means.',
  },
  {
    text: 'Raising government spending and cutting taxes during a recession is a use of the stabilisation function.',
    truth: true,
    reason: 'More spending and lower taxes raise total demand when it is too low, supporting output and employment.',
    mistake: 'Did not link a recession budget to stabilisation.',
    why: 'Stabilisation uses the budget to lift demand in a slump and restrain it in a boom.',
  },
  {
    text: 'The stabilisation function aims at high employment, a stable price level and steady growth.',
    truth: true,
    reason: 'Stabilisation steers total demand so that the economy avoids both deep slumps and runaway inflation.',
    mistake: 'Gave the aims of stabilisation to another function.',
    why: 'Employment, stable prices and steady growth are the targets of stabilisation.',
  },
  {
    text: 'The need for the allocation function arises because markets fail to supply some goods and supply too much or too little of others.',
    truth: true,
    reason: 'Public goods, externalities and merit goods are cases where the market’s allocation is not efficient, so the government steps in.',
    mistake: 'Thought the market always allocates resources efficiently.',
    why: 'Market failure is the reason the government takes on the allocation function.',
  },
  {
    text: 'The redistribution function is about keeping the general price level stable.',
    truth: false,
    reason: 'A stable price level is an aim of the stabilisation function; redistribution is about a fairer spread of income and wealth.',
    mistake: 'Mixed up redistribution with stabilisation.',
    why: 'Price stability belongs to stabilisation; redistribution changes who gets what.',
  },
  {
    text: 'The stabilisation function calls for a budget surplus during a deep recession.',
    truth: false,
    reason: 'In a recession stabilisation calls for more spending or lower taxes, which moves the budget towards a deficit; a surplus is used to cool a boom.',
    mistake: 'Reversed the stabilisation response.',
    why: 'A surplus takes demand out of the economy, which deepens a recession.',
  },
  {
    text: 'Cutting government spending and raising taxes is the stabilisation response to a recession.',
    truth: false,
    reason: 'Cutting spending and raising taxes reduces total demand, which is the response to inflation, not to a recession.',
    mistake: 'Gave the anti-inflation response for a recession.',
    why: 'A recession needs demand raised, by more spending or lower taxes.',
  },
  {
    text: 'Under the allocation function the government fixes the price of every good in the economy.',
    truth: false,
    reason: 'Allocation means supplying public goods and correcting market failures; most goods are still priced and allocated by the market.',
    mistake: 'Took allocation to mean central price fixing.',
    why: 'In a mixed economy the government corrects the market’s allocation; it does not replace the market.',
  },
  {
    text: 'A market economy left to itself always produces a distribution of income that society considers fair, so no redistribution is needed.',
    truth: false,
    reason: 'Market incomes depend on the skills and wealth people start with, so the result can be very unequal; that is why the redistribution function exists.',
    mistake: 'Thought the market’s distribution of income is fair by nature.',
    why: 'Efficiency does not guarantee fairness; the market rewards what people own and sell, however unequal.',
  },
];

export const fiscalStatementTemplate = statementTemplate({
  name: 'fiscal-function-statement',
  conceptId: 'c1',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is revising the three fiscal functions of government: allocation, redistribution and stabilisation.`,
    (c) => `A class in ${c.town} is discussing what the government’s budget is for.`,
    () => 'Read these statements about the functions of government in a mixed economy.',
  ],
  statements: FUNCTION_STATEMENTS,
  hints: ['Allocation: which goods are produced. Redistribution: who gets the income. Stabilisation: employment and prices in the whole economy.'],
  keyTexts: ['The redistribution function is about keeping the general price level stable.', 'The stabilisation function calls for a budget surplus during a deep recession.'],
});

// ---------------------------------------------------------------- c2: which level of government levies a tax

const CENTRE = 'The central government';
const STATES = 'The state governments';
const BOTH = 'Both, as central GST and state GST';
const LOCAL = 'Local bodies such as municipalities';

const TIER_MEANINGS: Record<string, string> = {
  [CENTRE]: 'The Union levies taxes such as tax on non-agricultural income, corporation tax and customs duty.',
  [STATES]: 'The states levy taxes such as land revenue, tax on agricultural income, excise on alcoholic liquor and tax on motor vehicles.',
  [BOTH]: 'A supply of goods or services made within one state bears central GST and state GST together.',
  [LOCAL]: 'Municipalities and panchayats collect local taxes such as property tax under powers given by state law.',
};

const TIER_SITUATIONS: Situation[] = [
  {
    marker: 'tax on its profits as a company',
    text: (c) => `A textile company in ${c.town} pays tax on its profits as a company.`,
    answer: CENTRE,
    key: STATES,
    keyWhy: 'Corporation tax is a tax on non-agricultural income, which the Constitution gives to the Union.',
    because: 'Corporation tax is a central tax on company income.',
  },
  {
    marker: 'income tax on a salary',
    text: (c) => `${c.who}, an engineer in ${c.state}, pays income tax on a salary.`,
    answer: CENTRE,
    key: STATES,
    keyWhy: 'Tax on income other than agricultural income is levied by the Union, wherever the earner lives.',
    because: 'Income tax on non-agricultural income is levied by the central government.',
  },
  {
    marker: 'customs duty on a machine imported',
    text: (c) => `A factory in ${c.state} pays customs duty on a machine imported from abroad.`,
    answer: CENTRE,
    key: STATES,
    keyWhy: 'Duties on imports and exports are Union taxes, because foreign trade is a Union subject.',
    because: 'Customs duty on imports is levied by the central government.',
  },
  {
    marker: 'tax on income from growing paddy',
    text: (c) => `A farmer in ${c.state} is asked to pay tax on income from growing paddy.`,
    answer: STATES,
    key: CENTRE,
    keyWhy: 'Income tax is mostly central, but tax on agricultural income is kept for the states.',
    because: 'Tax on agricultural income can be levied only by a state.',
  },
  {
    marker: 'land revenue on farmland',
    text: (c) => `${c.who} pays land revenue on farmland near ${c.town}.`,
    answer: STATES,
    key: CENTRE,
    keyWhy: 'Land and land revenue are state subjects, so the Union does not levy it.',
    because: 'Land revenue is a state tax.',
  },
  {
    marker: 'excise duty on liquor made for drinking',
    text: (c) => `A distillery in ${c.state} pays excise duty on liquor made for drinking.`,
    answer: STATES,
    key: CENTRE,
    keyWhy: 'Most excise duties are central, but excise on alcoholic liquor for human consumption is left to the states and kept out of GST.',
    because: 'Excise on alcoholic liquor for human consumption is a state tax.',
  },
  {
    marker: 'road tax on a new car',
    text: (c) => `${c.who} pays road tax on a new car registered in ${c.state}.`,
    answer: STATES,
    key: CENTRE,
    keyWhy: 'Taxes on vehicles used on roads are listed for the states.',
    because: 'Tax on motor vehicles is a state tax.',
  },
  {
    marker: 'refrigerator to a buyer in the same town',
    text: (c) => `A shop in ${c.town} sells a refrigerator to a buyer in the same town, and tax is charged on the bill.`,
    answer: BOTH,
    key: CENTRE,
    keyWhy: 'A supply within one state bears GST in two parts: central GST goes to the centre and state GST to the state.',
    because: 'A sale within one state bears central GST and state GST together.',
  },
];

export const whichTierTemplate = classifyTemplate({
  name: 'which-tier-levies',
  conceptId: 'c2',
  difficulty: 'easy',
  situations: TIER_SITUATIONS,
  meanings: TIER_MEANINGS,
  ask: ['Which level of government levies this tax?', 'Who levies the tax described?'],
  hints: ['Taxes on non-agricultural income and on foreign trade are central; land, agriculture, liquor and vehicles are state matters.'],
  mistake: (label) => `Chose ${label.charAt(0).toLowerCase()}${label.slice(1)}.`,
});

// ---------------------------------------------------------------- c2: statements about centre and state finance

const FEDERAL_STATEMENTS: Statement[] = [
  {
    text: 'In a federal system both the central government and the state governments have their own powers to tax and to spend.',
    truth: true,
    reason: 'The Constitution divides taxing powers and spending duties between the two levels, so each has its own budget.',
    mistake: 'Thought only the centre can tax.',
    why: 'States levy their own taxes, such as land revenue and tax on motor vehicles.',
  },
  {
    text: 'The centre holds the more productive and buoyant taxes, while the states carry large spending duties, so the states depend on transfers from the centre.',
    truth: true,
    reason: 'Taxes such as income tax and corporation tax grow fast and sit with the centre, while health, police and agriculture spending sit mostly with the states.',
    mistake: 'Did not see the mismatch between the states’ revenue and their spending.',
    why: 'This mismatch is why taxes are shared and grants are paid from the centre to the states.',
  },
  {
    text: 'Vertical fiscal imbalance is the gap between the revenue powers and the spending duties of the centre and of the states taken as a level.',
    truth: true,
    reason: 'Vertical imbalance compares the two levels of government: the states’ own revenue falls short of their spending duties.',
    mistake: 'Mixed up vertical and horizontal imbalance.',
    why: 'Vertical means between levels of government; horizontal means among states.',
  },
  {
    text: 'Horizontal fiscal imbalance refers to differences among states in their ability to raise revenue and provide services.',
    truth: true,
    reason: 'Richer states can raise more revenue than poorer states, so transfers are also needed among states.',
    mistake: 'Mixed up horizontal and vertical imbalance.',
    why: 'Horizontal imbalance is across states at the same level of government.',
  },
  {
    text: 'The Finance Commission recommends how the net proceeds of shareable central taxes are divided between the centre and the states, and among the states.',
    truth: true,
    reason: 'The Finance Commission, appointed by the President, recommends the states’ share of central taxes and its division among them, and principles for grants.',
    mistake: 'Did not know the role of the Finance Commission.',
    why: 'Sharing central taxes between and among the states is the Finance Commission’s main task.',
  },
  {
    text: 'A sale of goods within one state bears both central GST and state GST.',
    truth: true,
    reason: 'On an intra-state supply GST is levied in two parts, one for the centre and one for the state.',
    mistake: 'Thought GST goes wholly to one level of government.',
    why: 'GST on a supply within a state is split into central GST and state GST.',
  },
  {
    text: 'Horizontal fiscal imbalance is the gap between the centre’s own revenue and its own spending.',
    truth: false,
    reason: 'Horizontal imbalance is about differences among the states; a gap between the two levels of government is vertical imbalance.',
    mistake: 'Mixed up horizontal and vertical imbalance.',
    why: 'Horizontal imbalance compares states with one another.',
  },
  {
    text: 'Each state sets up its own Finance Commission to fix the rates of central taxes.',
    truth: false,
    reason: 'The Finance Commission is appointed by the President and recommends how central taxes are shared; it does not fix tax rates.',
    mistake: 'Misread the role of the Finance Commission.',
    why: 'Its task is sharing tax proceeds and recommending grants, not setting rates.',
  },
  {
    text: 'Tax on agricultural income is levied by the central government.',
    truth: false,
    reason: 'Tax on agricultural income is a state tax; the centre taxes only non-agricultural income.',
    mistake: 'Took every income tax to be central.',
    why: 'Agricultural income is kept outside the Union’s income tax.',
  },
  {
    text: 'Customs duty on imports is a source of revenue of the state governments.',
    truth: false,
    reason: 'Customs duty is a Union tax, because foreign trade is a Union subject.',
    mistake: 'Gave a central tax to the states.',
    why: 'Duties on imports and exports are levied by the centre.',
  },
  {
    text: 'In India grants flow from the states to the centre to pay for defence.',
    truth: false,
    reason: 'Transfers flow from the centre to the states, through shares in central taxes and grants; defence is paid for out of the centre’s own revenue.',
    mistake: 'Reversed the direction of transfers.',
    why: 'The states’ spending duties exceed their own revenue, so the centre transfers money to them.',
  },
];

export const federalStatementTemplate = statementTemplate({
  name: 'centre-state-statement',
  conceptId: 'c2',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is reading about how the centre and the states share taxes and spending.`,
    (c) => `A newspaper in ${c.state} carries an explainer on centre and state finances.`,
    () => 'Read these statements about fiscal federalism in India.',
  ],
  statements: FEDERAL_STATEMENTS,
  hints: ['Vertical: between the centre and the states. Horizontal: among the states.', 'Ask which level of government each tax belongs to.'],
  keyTexts: ['Horizontal fiscal imbalance is the gap between the centre’s own revenue and its own spending.', 'Tax on agricultural income is levied by the central government.'],
});
