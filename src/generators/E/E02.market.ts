/**
 * E02 templates on the capitalist economy and the price mechanism: its features (c4) and how prices
 * answer the four basic problems (c5). The technique question is the one figure question of these
 * concepts: the wrong options are the exact results of named slips in costing the two techniques.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { categoryTemplate, pickTemplate, termTemplate, tfStatementTemplate, type Category, type Sided, type Statement, type Term } from './E01.shared';
import { FOR_WHOM, GROWTH, HOW, WHAT } from './E02.problem';
import { count, err, mcqMeta, numericMcq, own, readNumber, RUPEES, rupeesIn, SAME_JOB, shows, stated, withRetries, type McqBody } from './E02.shared';

// ---------------------------------------------------------------- c4 easy: capitalist or socialist feature

export const CAPITALIST = 'Capitalist';
export const SOCIALIST = 'Socialist';

export const SYSTEM_FEATURES: Sided[] = [
  { text: 'Factories, land and mines may be privately owned and left to heirs.', side: CAPITALIST, why: 'Private ownership is the base of capitalism.', mistake: 'Took private ownership for a socialist feature.' },
  { text: 'The desire for profit drives economic activity.', side: CAPITALIST, why: 'Profit motive is the driving force of a free enterprise economy.', mistake: 'Took the profit motive for a socialist feature.' },
  { text: 'Buyers’ spending decides which goods get made.', side: CAPITALIST, why: 'This is consumer sovereignty, a feature of capitalism.', mistake: 'Thought buyers rule under central planning.', trap: true },
  { text: 'Firms contend with one another for customers.', side: CAPITALIST, why: 'Rivalry among firms is a central feature of capitalism.', mistake: 'Took rivalry among firms for a socialist feature.' },
  { text: 'Market demand and supply set prices without official direction.', side: CAPITALIST, why: 'The price mechanism works by itself under capitalism.', mistake: 'Took market prices for a socialist feature.' },
  { text: 'Anyone may set up a firm of any type and make goods of any kind.', side: CAPITALIST, why: 'This is freedom of enterprise, a feature of capitalism.', mistake: 'Thought a plan leaves people free to set up any firm.' },
  { text: 'The community, through the State, owns the main means of production.', side: SOCIALIST, why: 'Collective ownership is the basis of socialism.', mistake: 'Took collective ownership for a capitalist feature.' },
  { text: 'A central planning authority decides what and how much to produce.', side: SOCIALIST, why: 'Economic planning replaces the market under socialism.', mistake: 'Took central planning for a capitalist feature.', trap: true },
  { text: 'An authority sets prices to meet social and economic objectives.', side: SOCIALIST, why: 'Administered prices are a feature of socialism.', mistake: 'Took administered prices for market prices.', trap: true },
  { text: 'The State is the sole entrepreneur, so firms have no rivals.', side: SOCIALIST, why: 'Competition is absent under socialism.', mistake: 'Took the absence of competition for a capitalist feature.' },
  { text: 'A job is assured to everyone, but the plan limits which occupation a person may take.', side: SOCIALIST, why: 'Occupations follow the plan’s goals under socialism.', mistake: 'Thought a capitalist economy assigns occupations.' },
  { text: 'Differences in income are narrowed by limiting private accumulation of capital.', side: SOCIALIST, why: 'Relatively equal income is a feature of socialism.', mistake: 'Took narrow income gaps for a capitalist feature.' },
];

export const systemFeatureTemplate = own(
  pickTemplate({
    name: 'capitalist-or-socialist',
    conceptId: 'c4',
    difficulty: 'easy',
    asks: { [CAPITALIST]: 'Which of these is a feature of a capitalist economy?', [SOCIALIST]: 'Which of these is a feature of a socialist economy?' },
    leads: [
      () => 'Economic systems differ in who owns resources and who decides.',
      (c) => `${c.who} is listing the features of two economic systems.`,
      (c) => `A class in ${c.town} is comparing two economic systems.`,
    ],
    items: SYSTEM_FEATURES,
    hints: ['Ask who owns and who decides. Private owners and the market point to capitalism; the State and a plan point to socialism.'],
  }),
);

// ---------------------------------------------------------------- c4 complex: feature at work

export const PROPERTY = 'Right to private property';
export const ENTERPRISE = 'Freedom of enterprise';
export const CHOICE = 'Freedom of economic choice';
export const PROFIT = 'Profit motive';
export const SOVEREIGNTY = 'Consumer sovereignty';
export const COMPETITION = 'Competition';
export const NO_INTERFERENCE = 'Absence of government interference';

export const CAPITALIST_FEATURES: Category[] = [
  {
    name: PROPERTY,
    meaning: 'Land, factories and other productive factors can be privately owned, used as the owner likes and passed on.',
    confused: ENTERPRISE,
    alsoFits: [CHOICE],
    scenes: [
      'A trader owns two warehouses and leaves them to the next generation in a will.',
      'A family owns a mine outright and keeps the title to it through three generations.',
      'A retired miller holds the deed to a factory, and the law protects that ownership against anyone else’s claim.',
    ],
  },
  {
    name: ENTERPRISE,
    meaning: 'Each person is free to take up any type of economic activity, such as setting up any type of firm.',
    confused: PROPERTY,
    alsoFits: [CHOICE, NO_INTERFERENCE],
    scenes: [
      'A school teacher in Rewa leaves teaching and opens a food-delivery firm.',
      'Three friends may start a bus company, a bakery or a software house, whichever line of business they prefer.',
      'A weaver decides to set up a dye works as well, moving into a second trade.',
    ],
  },
  {
    name: CHOICE,
    meaning: 'All individuals are free to decide for themselves about consumption, work, production and exchange.',
    confused: SOVEREIGNTY,
    alsoFits: [ENTERPRISE],
    scenes: [
      'A household decides for itself how to divide its income among food, travel and saving.',
      'A graduate turns down a bank job and accepts a lower-paid one in a theatre, purely by personal preference.',
      'A farmer, by personal preference, sells the crop at the town market and not to a trader at the farm gate.',
    ],
  },
  {
    name: PROFIT,
    meaning: 'The desire for profit drives entrepreneurs to organise production so as to earn as much as possible.',
    confused: SOVEREIGNTY,
    scenes: [
      'A farmer moves from maize to tomatoes only because tomatoes should earn more after costs.',
      'An owner shuts a line that barely covers its costs and puts the money into one with a far higher return.',
      'An entrepreneur reorganises a plant with one aim: to widen the gap between revenue and cost.',
    ],
  },
  {
    name: SOVEREIGNTY,
    meaning: 'Buyers ultimately decide, through what they purchase, which goods are made and in what quantities.',
    confused: COMPETITION,
    alsoFits: [CHOICE, PROFIT],
    scenes: [
      'Buyers turn from petrol scooters to electric ones, and factories change what they make to follow them.',
      'Shoppers stop buying a brand of soap, so its maker stops making it and makes what they do buy.',
      'Young buyers want small cars rather than big ones, and within a few years the car makers’ output has changed to match.',
    ],
  },
  {
    name: COMPETITION,
    meaning: 'Many buyers and sellers contend in the market, which brings out the best in them and leads to efficient use of resources.',
    confused: SOVEREIGNTY,
    alsoFits: [PROFIT],
    scenes: [
      'Two mobile networks in a town keep cutting tariffs and improving service to win each other’s customers.',
      'Five bakeries on one street try to outdo one another on price and quality.',
      'A taxi company adds cleaner cars because a rival company in the same city has just done so.',
    ],
  },
  {
    name: NO_INTERFERENCE,
    meaning: 'No central body plans, controls or regulates the economy; self-interest and the price mechanism guide decisions.',
    confused: COMPETITION,
    alsoFits: [ENTERPRISE, CHOICE],
    scenes: [
      'No government office tells any firm what to make; output, wages and prices are left entirely to the market.',
      'The State sets no production targets and no prices, and leaves buyers and sellers to settle both.',
      'A country has no planning body and no price controls, and its rulers keep out of economic decisions altogether.',
    ],
  },
];

export const featureAtWorkTemplate = own(
  categoryTemplate({
    name: 'capitalist-feature-at-work',
    conceptId: 'c4',
    difficulty: 'complex',
    categories: CAPITALIST_FEATURES,
    ask: 'Which feature of a capitalist economy does this mainly show?',
    hint: 'Ask what the scene turns on: ownership, the freedom to start something, a personal choice, profit, buyers steering output, rivalry, or the State staying out.',
  }),
);

// ---------------------------------------------------------------- c5 easy: terms

export const PRICE_TERMS: Term[] = [
  { term: 'Price mechanism', definition: 'The working of market demand and supply, through which prices guide what is produced, how and for whom.', confused: 'Administered prices' },
  { term: 'Administered prices', definition: 'Prices set by a central authority to meet social and economic objectives, not by market forces.', confused: 'Price mechanism' },
  { term: 'Consumer sovereignty', definition: 'Buyers, through their purchases, ultimately decide which goods are made and in what quantities.', confused: 'Profit motive' },
  { term: 'Profit motive', definition: 'The desire for gain that leads entrepreneurs to organise production.', confused: 'Consumer sovereignty' },
  { term: 'Laissez-faire economy', definition: 'An economy in which decisions are left to individuals and markets, with the government keeping out.', confused: 'Command economy' },
  { term: 'Command economy', definition: 'An economy whose resources are allocated by the orders of a central planning authority.', confused: 'Laissez-faire economy' },
];

export const priceTermTemplate = own(
  termTemplate({
    name: 'price-term',
    conceptId: 'c5',
    difficulty: 'easy',
    terms: PRICE_TERMS,
    noun: 'term',
    hint: 'Ask who decides in each case: the market, a central authority, the buyer or the entrepreneur.',
  }),
);

// ---------------------------------------------------------------- c5 medium: which problem do prices settle?

export const MARKET_ANSWERS: Category[] = [
  {
    name: WHAT,
    meaning: 'Buyers’ spending moves prices and profits, and these tell firms which goods to make and how many.',
    confused: HOW,
    scenes: [
      'Buyers want more air coolers and fewer room heaters. Cooler prices and profits rise, heater prices and profits fall, and firms make more coolers and fewer heaters.',
      'Millet becomes popular, its price rises with costs unchanged, and farmers plant more of it.',
      'Fewer people buy printed road maps, their price and profit fall, and printers make fewer of them.',
    ],
  },
  {
    name: HOW,
    meaning: 'Entrepreneurs pick the least-cost technique, so the relative prices of factors decide the method used.',
    confused: WHAT,
    scenes: [
      'Wages rise compared with the cost of machines, and a factory replaces some workers with machines to keep its cost as low as possible.',
      'Where labour is relatively cheap, a shoe maker uses hand assembly because that gives the lowest cost.',
      'Machines become much cheaper relative to labour, and printers change the way they bind books to keep costs down.',
    ],
  },
  {
    name: FOR_WHOM,
    meaning: 'Goods go to those with buying capacity, which depends on income from work, factors and property.',
    confused: WHAT,
    scenes: [
      'A new phone goes to the buyers able to pay its price, and those with lower incomes go without it.',
      'Families with high incomes buy the sea-facing flats, while others cannot afford them.',
      'A landowner with a large rent income buys far more goods than a worker on a low wage.',
    ],
  },
  {
    name: GROWTH,
    meaning: 'Saving responds to income and interest rates, and investment responds to the expected return on capital.',
    confused: WHAT,
    scenes: [
      'Interest rates on deposits rise, so households put more of their income aside.',
      'The expected return on capital rises, so entrepreneurs put more money into new plants.',
      'Incomes and deposit rates are both higher this year, and saving rises to fund more new plants.',
    ],
  },
];

export const marketAnswerTemplate = own(
  categoryTemplate({
    name: 'market-answers',
    conceptId: 'c5',
    difficulty: 'medium',
    categories: MARKET_ANSWERS,
    ask: 'Which basic problem is the price mechanism settling here?',
    hint: 'Goods and their prices settle what; factor prices settle how; incomes settle for whom; interest and the return on capital settle saving and investment.',
  }),
);

// ---------------------------------------------------------------- c5 medium: true or false

export const PRICE_TF: Statement[] = [
  stated('In a market economy, a rise in a good’s price with costs unchanged raises profits and draws more production.', true, 'Higher profit gives producers the incentive to make more of the good.', 'Did not see the signal that a price gives to producers.'),
  stated('If labour is relatively cheap, a cost-minimising firm tends to use a labour-intensive method.', true, 'Firms pick the technique with the lowest cost, so they use more of the relatively cheap factor.', 'Did not link the technique to relative factor prices.'),
  stated('In a capitalist economy, goods are produced for those who have buying capacity.', true, 'Output follows demand backed by income, whatever the buyer’s need.', 'Thought the market sends goods by need.'),
  stated('Interest earned on savings and the return earned on capital are both prices of capital.', true, 'Both are what is paid or earned for the use of capital, and they guide saving and investment.', 'Did not see these as prices.'),
  stated('A capitalist economy needs a central authority to decide what to produce.', false, 'It has no central planning authority; market demand and supply settle the question.', 'Thought an economy cannot run without a planner.'),
  stated('In a market economy, goods go first to those who need them most.', false, 'They go to those with the ability to pay, which is why income inequality matters so much.', 'Took need for buying capacity.'),
  stated('A rise in wages relative to machine costs pushes firms towards more labour-intensive methods.', false, 'Dearer labour pushes firms away from labour, towards capital-intensive methods.', 'Reversed the effect of a factor price.'),
  stated('In a capitalist economy, saving is done by entrepreneurs and investment by consumers.', false, 'It is the other way round: consumers save and entrepreneurs invest.', 'Swapped saving and investment.'),
];

export const tfPriceTemplate = own(
  tfStatementTemplate({
    name: 'tf-price-mechanism',
    conceptId: 'c5',
    difficulty: 'medium',
    leads: [() => 'Consider this statement on the price mechanism.', (c) => `${c.who} made this claim in a discussion in ${c.town}.`],
    statements: PRICE_TF,
    hints: ['Trace the signal: which price changes, whose profit or cost changes, and what that person then does.'],
  }),
);

// ---------------------------------------------------------------- c5 complex: the least-cost technique

export const JOBS = ['a kilometre of village road', 'a batch of 10,000 bricks', 'a lot of 5,000 shirts', 'a tonne of packed tea', 'a run of 8,000 cartons'] as const;

export const techniqueTemplate: Template<McqQuestion> = {
  ...mcqMeta('least-cost-technique', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const job = rng.pick(JOBS);
    const wage = rng.pick([400, 500, 600, 700, 800, 900]);
    const rate = rng.pick([600, 800, 1000, 1200, 1500]);
    const labourA = 10 * rng.int(8, 15);
    const machineA = rng.int(2, 6);
    const labourB = 10 * rng.int(3, 5);
    const machineB = machineA + 5 * rng.int(3, 6);
    const costA = labourA * wage + machineA * rate;
    const costB = labourB * wage + machineB * rate;
    if (costA === costB) return null;
    const aWins = costA < costB;
    const chosen = aWins ? 'labour-intensive' : 'capital-intensive';
    const labour = aWins ? labourA : labourB;
    const machine = aWins ? machineA : machineB;
    const low = Math.min(costA, costB);
    const high = Math.max(costA, costB);
    return numericMcq(rng, {
      prompt: rich(`Two techniques can produce ${job} in a market economy. Labour costs ₹ ${count(wage)} a labour-day and machine time costs ₹ ${count(rate)} a machine-hour. An entrepreneur picks the technique with the lowest cost. What will the job cost?`, [
        table(['Technique', 'Labour-days', 'Machine-hours'], [['Labour-intensive', count(labourA), count(machineA)], ['Capital-intensive', count(labourB), count(machineB)]]),
      ]),
      conventions: [SAME_JOB],
      hints: ['Cost each technique in full: labour-days × the daily wage + machine-hours × the hourly rate. Then take the lower.'],
      working: [
        { title: 'Labour-intensive', text: `${count(labourA)} × ₹ ${count(wage)} + ${count(machineA)} × ₹ ${count(rate)} = ₹ ${count(costA)}.` },
        { title: 'Capital-intensive', text: `${count(labourB)} × ₹ ${count(wage)} + ${count(machineB)} × ₹ ${count(rate)} = ₹ ${count(costB)}.` },
        { title: 'Choice', text: `The ${chosen} technique costs less, so it is the one chosen.` },
      ],
      explanation: `Relative factor prices decide how to produce: at these prices the ${chosen} technique is the cheaper, at ₹ ${count(low)}.`,
      answer: low,
      errors: [
        err(high, 'Gave the cost of the dearer technique.', `An entrepreneur seeking the lowest cost rejects the technique costing ₹ ${count(high)}.`, true),
        err(labour * wage, 'Costed only the labour of the chosen technique.', 'Machine time is a cost too, so it must be added.'),
        err(machine * rate, 'Costed only the machine time of the chosen technique.', 'Labour is a cost too, so it must be added.'),
        err(labour * rate + machine * wage, 'Applied the wage to machine-hours and the machine rate to labour-days.', 'Each input is priced at its own rate.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const prices = rupeesIn(q.prompt.text);
    const wage = prices[0] ?? NaN;
    const rate = prices[1] ?? NaN;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (rows.length !== 2 || prices.length !== 2) return false;
    const [a, b] = rows.map((r) => [readNumber(r[1]), readNumber(r[2])]) as [[number, number], [number, number]];
    // A second route: the labour saved by the capital-intensive technique against the extra machine bill.
    const saving = (a[0] - b[0]) * wage - (b[1] - a[1]) * rate;
    const cheapest = saving > 0 ? b : a;
    return saving !== 0 && shows(q, cheapest[0] * wage + cheapest[1] * rate);
  },
};
