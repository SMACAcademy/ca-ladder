/**
 * E06 theory banks on production and its factors: the meaning of production (c1), land and labour
 * and the rewards of factors (c2), capital and capital formation (c3), and the entrepreneur and the
 * enterprise (c4). Each scene or statement fits exactly one category.
 */
import {
  categoryTemplate,
  fixedMcqTemplate,
  pickTemplate,
  statementTemplate,
  termTemplate,
  err,
  type Category,
  type FixedMcq,
  type Sided,
  type Statement,
  type Term,
} from './E01.shared';
import { own } from './E06.shared';

// ---------------------------------------------------------------- c1: utilities

export const UTILITIES: Category[] = [
  {
    name: 'Form utility',
    meaning: 'Value is added by changing the shape or nature of a resource.',
    confused: 'Place utility',
    scenes: [
      'A potter in Khurja shapes clay into glazed cups.',
      'A mill in Coimbatore spins raw cotton into yarn.',
      'A smith in Moradabad beats brass sheets into water pots.',
      'A dairy in Anand turns fresh milk into cheese.',
    ],
  },
  {
    name: 'Place utility',
    meaning: 'Value is added by moving a resource to where it is of greater use.',
    confused: 'Form utility',
    scenes: [
      'A trucking firm carries oranges from Nagpur to the wholesale market in Delhi.',
      'Coal dug out of a mine in Jharia is sent to a power station that needs it.',
      'A boat brings the morning fish catch from Malpe to buyers in the city.',
      'A tanker takes drinking water from a reservoir to a dry village.',
    ],
  },
  {
    name: 'Time utility',
    meaning: 'Value is added by keeping a good until the time it is wanted.',
    confused: 'Place utility',
    scenes: [
      'A cold store keeps potatoes after the harvest and releases them months later.',
      'A cannery packs seasonal mangoes so that they can be eaten all year.',
      'A trader stores wool blankets from spring until the winter demand arrives.',
      'A warehouse holds wheat from one harvest until shortly before the next.',
    ],
  },
  {
    name: 'Personal utility',
    meaning: 'Value is added by a person’s skill given as a service.',
    confused: 'Form utility',
    scenes: [
      'A doctor in Pune examines a patient for a fee.',
      'A tutor in Kota coaches a student for a monthly payment.',
      'A singer performs at a paid concert in Chennai.',
      'A lawyer in Lucknow advises a client for a fee.',
    ],
  },
];

export const utilityKindTemplate = own(
  categoryTemplate({
    name: 'utility-kind',
    version: 2,
    conceptId: 'c1',
    difficulty: 'easy',
    categories: UTILITIES,
    ask: 'What kind of utility does this activity mainly create?',
    hint: 'Ask what changes: the good’s form, its place, the time it is available, or a person’s skill given as a service.',
  }),
);

export const PRODUCTION = 'Production';
export const NOT_PRODUCTION = 'Not production';

export const PRODUCTION_ITEMS: Sided[] = [
  { text: 'A teacher takes classes at a private school for a salary.', side: PRODUCTION, why: 'A service sold for pay satisfies a want and is meant for exchange, so it is production.', mistake: 'Thought only material goods count as production.', trap: true },
  { text: 'A retailer delivers cloth from a mill to customers’ homes for a margin.', side: PRODUCTION, why: 'Moving goods to buyers adds utility and is done for the market.', mistake: 'Thought selling and delivery add nothing to production.' },
  { text: 'A farmer grows wheat to sell at the local mandi.', side: PRODUCTION, why: 'The crop is grown for sale in the market.', mistake: 'Took a crop for sale as if it were kept for the farm family.' },
  { text: 'A dancer performs on stage for a ticket-paying audience.', side: PRODUCTION, why: 'A paid performance is a service exchanged in the market.', mistake: 'Thought entertainment cannot be production.' },
  { text: 'A clerk in a bank handles customers’ deposits for a salary.', side: PRODUCTION, why: 'The paid service satisfies wants and is exchanged.', mistake: 'Thought an office service produces nothing.' },
  { text: 'A person cooks dinner at home for the family out of affection.', side: NOT_PRODUCTION, why: 'Work done within a household out of love and affection is outside production.', mistake: 'Thought any useful work is production.', trap: true },
  { text: 'A student volunteers without pay to clean a public park.', side: NOT_PRODUCTION, why: 'Voluntary service is not meant for exchange.', mistake: 'Thought unpaid service is production because it helps people.' },
  { text: 'A family grows vegetables in its backyard only for its own meals.', side: NOT_PRODUCTION, why: 'Goods produced for self-consumption are not meant for exchange.', mistake: 'Thought growing anything is production, whoever it is for.' },
  { text: 'A retired engineer sings at home purely for pleasure.', side: NOT_PRODUCTION, why: 'An activity done for its own pleasure is not meant for exchange.', mistake: 'Took singing for pleasure for a paid performance.' },
  { text: 'A neighbour helps to carry an old person’s shopping, with no payment.', side: NOT_PRODUCTION, why: 'A kindness with no intention to exchange is not production.', mistake: 'Thought helping someone is always production.' },
];

export const isItProductionTemplate = own(
  pickTemplate({
    name: 'is-it-production',
    conceptId: 'c1',
    difficulty: 'medium',
    asks: {
      [PRODUCTION]: 'Which of these is production in the economic sense?',
      [NOT_PRODUCTION]: 'Which of these is not production in the economic sense?',
    },
    leads: [
      () => 'Economics uses the word production in a wide sense.',
      (c) => `${c.who} lists four activities seen in ${c.town} one morning.`,
      (c) => `A class in ${c.town} is sorting activities.`,
    ],
    items: PRODUCTION_ITEMS,
    hints: ['Production creates utility and is meant for exchange in the market. Goods or services need not be material.'],
  }),
);

// ---------------------------------------------------------------- c2: rewards of factors

export const REWARDS: Term[] = [
  { term: 'Rent', definition: 'The payment for the use of land or a building.', confused: 'Interest' },
  { term: 'Wages', definition: 'The contracted payment for human effort, of body or of mind.', confused: 'Profit' },
  { term: 'Interest', definition: 'The payment at a fixed rate for the use of capital.', confused: 'Rent' },
  { term: 'Profit', definition: 'The uncertain surplus left to the entrepreneur after all hired factors are paid.', confused: 'Wages' },
];

export const factorRewardTemplate = own(
  termTemplate({
    name: 'factor-reward',
    conceptId: 'c2',
    difficulty: 'easy',
    terms: REWARDS,
    noun: 'reward of a factor',
    hint: 'Land earns rent, labour earns wages, capital earns interest and the entrepreneur earns profit.',
  }),
);

export const LAND = 'land';
export const LABOUR = 'labour';

export const LAND_LABOUR_ITEMS: Sided[] = [
  { text: 'Its total supply to the economy is perfectly inelastic, though one firm can get more of it.', side: LAND, why: 'No change in demand alters the amount that exists, though a single firm can buy or rent more.', mistake: 'Took a fixed total supply for a feature of human effort.', trap: true },
  { text: 'It is a free gift of nature with no supply price to the economy.', side: LAND, why: 'No human effort is needed to make it available.', mistake: 'Thought a free gift of nature describes human effort.' },
  { text: 'It is passive: it yields nothing unless human effort is applied to it.', side: LAND, why: 'This factor does not produce on its own.', mistake: 'Mixed up the passive factor with the active one.' },
  { text: 'It cannot be moved from one place to another.', side: LAND, why: 'Geographical immobility marks this factor.', mistake: 'Took physical immobility for a feature of workers.' },
  { text: 'A day’s supply that is not used is lost for ever, as it cannot be stored.', side: LABOUR, why: 'This factor is perishable: a day lost is not recovered by extra work later.', mistake: 'Took perishability for a feature of the natural factor.', trap: true },
  { text: 'It is inseparable from the person who supplies it.', side: LABOUR, why: 'The seller of the service must be present where it is delivered.', mistake: 'Thought the factor can be supplied apart from the person.' },
  { text: 'At high wages its supply can fall as people choose more leisure, giving a backward-bending supply curve.', side: LABOUR, why: 'The choice between hours of work and hours of leisure causes the backward bend.', mistake: 'Thought supply always rises with the reward.' },
  { text: 'Its sellers have weak bargaining power because they have no reserve price.', side: LABOUR, why: 'Since it cannot be stored, sellers are compelled to accept what is offered.', mistake: 'Took weak bargaining for a feature of the natural factor.' },
];

export const landOrLabourTemplate = own(
  pickTemplate({
    name: 'land-or-labour',
    conceptId: 'c2',
    difficulty: 'medium',
    asks: { [LAND]: 'Which of these is a feature of land as a factor of production?', [LABOUR]: 'Which of these is a feature of labour as a factor of production?' },
    leads: [
      () => 'Each factor of production has its own features.',
      (c) => `${c.who} is comparing the factors of production for a test in ${c.town}.`,
    ],
    items: LAND_LABOUR_ITEMS,
    hints: ['Land is nature’s gift: fixed, passive, immobile. Labour is human effort: perishable, active and tied to the person.'],
  }),
);

// ---------------------------------------------------------------- c3: capital

export const CAPITAL_KINDS: Term[] = [
  { term: 'Fixed capital', definition: 'Durable capital that gives a series of services over time, such as tools and machines.', confused: 'Circulating capital' },
  { term: 'Circulating capital', definition: 'Capital used up in a single use, such as seeds, fuel and raw materials.', confused: 'Fixed capital' },
  { term: 'Human capital', definition: 'Skills and abilities of people, built up by investment in them.', confused: 'Real capital' },
  { term: 'Real capital', definition: 'Physical goods such as buildings, plant and machines used in production.', confused: 'Human capital' },
  { term: 'Intangible capital', definition: 'Rights and benefits that cannot be perceived by the senses, such as patents and goodwill.', confused: 'Real capital' },
  { term: 'Social capital', definition: 'Capital that belongs to society as a whole, such as roads and bridges.', confused: 'Individual capital' },
  { term: 'Individual capital', definition: 'Personal property of a person or a group of persons used for income.', confused: 'Social capital' },
];

export const capitalKindTemplate = own(
  termTemplate({
    name: 'capital-kind',
    conceptId: 'c3',
    difficulty: 'easy',
    terms: CAPITAL_KINDS,
    noun: 'kind of capital',
    hint: 'Ask how long it lasts in use, whether it can be seen, and who owns it.',
  }),
);

export const FORMATION_STAGES: Category[] = [
  {
    name: 'Savings',
    meaning: 'Income is held back from present consumption, which depends on the ability and the willingness to save.',
    confused: 'Mobilisation of savings',
    scenes: [
      'A household in Nashik spends less than it earns and sets the rest aside each month.',
      'A rise in incomes leaves families in Mysuru with more left over after consumption.',
      'A farmer in Rajkot cuts back on spending this year so as to have more for the future.',
    ],
  },
  {
    name: 'Mobilisation of savings',
    meaning: 'Financial institutions and products collect saved money and bring it to those who will invest.',
    confused: 'Savings',
    scenes: [
      'New bank branches in Assam gather deposits from villages and lend them on to firms.',
      'A mutual fund pools small amounts from thousands of people for lending to companies.',
      'A post office scheme draws idle household money into the financial system.',
    ],
  },
  {
    name: 'Investment',
    meaning: 'Savings are turned into real capital assets by those willing to bear the risk.',
    confused: 'Mobilisation of savings',
    scenes: [
      'An entrepreneur in Surat uses a bank loan to install new looms.',
      'A company in Hosur builds a new assembly plant with money it has borrowed.',
      'A cooperative in Kolhapur puts its funds into a new sugar crushing unit.',
    ],
  },
  {
    name: 'No capital formation',
    meaning: 'The spending adds nothing to the stock of real capital.',
    confused: 'Investment',
    scenes: [
      'A family in Agra spends all of its income on food and a holiday.',
      'A household in Bhopal spends the whole of a bonus on a wedding feast.',
      'A country uses all of its output for consumer goods and lets worn-out machines go unreplaced.',
    ],
  },
];

export const formationStageTemplate = own(
  categoryTemplate({
    name: 'capital-formation-stage',
    version: 2,
    conceptId: 'c3',
    difficulty: 'medium',
    categories: FORMATION_STAGES,
    ask: 'Which stage of capital formation, if any, does this show?',
    hint: 'First money is saved, then it is gathered by institutions, then it is turned into real assets.',
  }),
);

export const CAPITAL_STATEMENTS: Statement[] = [
  { text: 'Capital is a stock, and the income it yields period by period is a flow.', truth: true, reason: 'Capital is an amount at a point of time; its yield is measured per period.', mistake: 'Thought capital is itself a flow.', why: 'A stock is measured at a moment, a flow over time.' },
  { text: 'Capital is a produced means of production, unlike land and labour, which are primary factors.', truth: true, reason: 'Machines, dams and tools are man-made and are used to produce further goods.', mistake: 'Thought capital is an original factor.', why: 'Capital is itself produced with land and labour.' },
  { text: 'All capital is wealth, but wealth lying idle is not capital.', truth: true, reason: 'Only the part of wealth used for further production is capital.', mistake: 'Treated wealth and capital as the same thing.', why: 'Capital is the part of wealth used for producing more.' },
  { text: 'Capital formation requires some present consumption to be given up.', truth: true, reason: 'Resources used to make capital goods cannot at the same time make consumer goods.', mistake: 'Thought capital formation costs nothing today.', why: 'Saving comes from consuming less than is earned.' },
  { text: 'A sustained increase in a country’s stock of real capital is called capital formation, and it is also known as investment.', truth: true, reason: 'Capital formation means more machines, tools, factories and transport equipment.', mistake: 'Thought capital formation is only about money balances.', why: 'It concerns real capital.' },
  { text: 'Capital formation is complete once people have saved money in a bank.', truth: false, reason: 'It is complete only when real savings are turned into real capital assets.', mistake: 'Stopped at the savings or mobilisation stage.', why: 'Saved money must become real assets.' },
  { text: 'Capital is an original factor of production, given free by nature.', truth: false, reason: 'Capital is produced by human effort working with nature; land is the free gift.', mistake: 'Mixed up capital with land.', why: 'Capital is man-made.' },
  { text: 'Goodwill and patents cannot be capital, because they cannot be seen or touched.', truth: false, reason: 'They are intangible capital: rights and benefits that are not perceived by the senses.', mistake: 'Thought capital must be physical.', why: 'Capital may be intangible.' },
  { text: 'Seeds and fuel are fixed capital, because a firm needs them all the time.', truth: false, reason: 'They do their work in a single use, so they are circulating capital.', mistake: 'Took regular need for durability.', why: 'Fixed capital gives a series of services over time.' },
  { text: 'If a society consumes all it produces, its future productive capacity rises.', truth: false, reason: 'With no saving, worn-out equipment is not replaced, so future capacity falls.', mistake: 'Ignored the wearing out of existing capital.', why: 'Capacity is kept up by saving and investment.' },
];

export const capitalWealthTemplate = own(
  statementTemplate({
    name: 'capital-ideas',
    conceptId: 'c3',
    difficulty: 'complex',
    leads: [() => 'Think about capital and capital formation.', (c) => `${c.who} has written four sentences about capital.`],
    statements: CAPITAL_STATEMENTS,
    hints: ['Capital is produced, is a stock, and is the part of wealth used for further production.'],
  }),
);

// ---------------------------------------------------------------- c4: the enterprise

export const OBJECTIVES: Category[] = [
  {
    name: 'Organic objective',
    meaning: 'The enterprise aims to survive and then to grow.',
    confused: 'Economic objective',
    scenes: [
      'After two poor years, a Ludhiana hosiery firm’s only aim is to recover its costs and stay in business.',
      'Now that a Vapi chemical firm is sure of surviving, its managers set a steady rate of expansion as their goal.',
      'A new airline in Kochi sets itself the first target of simply staying alive for three years.',
    ],
  },
  {
    name: 'Economic objective',
    meaning: 'The enterprise aims to earn profits for its owners.',
    confused: 'Organic objective',
    scenes: [
      'A Bengaluru software firm chooses the price and output that give the largest profit.',
      'A company in Mumbai sets its plans so as to pay fair dividends to its shareholders.',
      'The owners of a Jaipur jewellery chain judge each store by the profit it makes.',
    ],
  },
  {
    name: 'Social objective',
    meaning: 'The enterprise aims to meet the needs of the society it lives in.',
    confused: 'National objective',
    scenes: [
      'A dye works in Tiruppur installs a plant so that its waste does not pollute the river.',
      'A flour mill in Indore refuses to adulterate its product even when supplies are short.',
      'A medical store in Patna refuses to profiteer during an epidemic.',
    ],
  },
  {
    name: 'Human objective',
    meaning: 'The enterprise aims to develop and deal fairly with its employees.',
    confused: 'Social objective',
    scenes: [
      'A Nagpur logistics firm trains its staff in new skills and makes their jobs more interesting.',
      'A hospital in Vellore lets its nurses take part in decisions that affect their work.',
      'An engineering firm in Pune sets up a fair process for promoting people at every level.',
    ],
  },
  {
    name: 'National objective',
    meaning: 'The enterprise aims to serve national needs and plans.',
    confused: 'Social objective',
    scenes: [
      'A defence supplier in Hyderabad builds parts at home so that the country need not depend on imports.',
      'A steel company shapes its output to fit the priorities of the country’s plans.',
      'A shipyard takes in young apprentices to add to the country’s skilled workforce for growth.',
    ],
  },
];

export const enterpriseObjectiveTemplate = own(
  categoryTemplate({
    name: 'enterprise-objective',
    version: 2,
    conceptId: 'c4',
    difficulty: 'medium',
    categories: OBJECTIVES,
    ask: 'Which objective of an enterprise does this show?',
    hint: 'Ask who the aim is for: the firm’s own life, its owners, society, its employees or the nation.',
  }),
);

export const PROBLEMS: Category[] = [
  {
    name: 'Objectives',
    meaning: 'Choosing among many aims that conflict, and striking a balance among them.',
    confused: 'Marketing',
    scenes: [
      'A retail chain must weigh its profit margin against the price cuts needed to win market share.',
      'A paper mill must balance its profit target against what it owes to the community around it.',
    ],
  },
  {
    name: 'Legal formalities',
    meaning: 'Meeting the rules on taxes, records, returns, licences and the like, from launch to closure.',
    confused: 'Finance',
    scenes: [
      'A new company must register for taxes, keep the required records and file returns with the authorities.',
      'A chemical unit must get a pollution licence and comply with the laws on wages and bonus.',
    ],
  },
  {
    name: 'Location and size',
    meaning: 'Where to put the plant and on what scale to run it.',
    confused: 'Physical facilities',
    scenes: [
      'A cement firm must choose between a site near the limestone and a site near its customers.',
      'A new dairy must decide whether to start as a small unit or a large one.',
    ],
  },
  {
    name: 'Physical facilities',
    meaning: 'Which process and equipment to use and how to lay them out.',
    confused: 'Location and size',
    scenes: [
      'A garment firm must choose between two kinds of cutting machine and plan the shop-floor layout.',
      'A bottling firm must decide which production process suits its planned volume.',
    ],
  },
  {
    name: 'Finance',
    meaning: 'How much money is needed, and in what capital structure it should be raised.',
    confused: 'Organisation structure',
    scenes: [
      'A start-up works out how much money the project needs and how much should be debt.',
      'A firm estimates the return on a proposed investment and picks the time to raise funds.',
    ],
  },
  {
    name: 'Organisation structure',
    meaning: 'How to divide work into departments and define roles and authority.',
    confused: 'Finance',
    scenes: [
      'A growing firm splits its work into departments and sets out who reports to whom.',
      'A company defines the span of control and authority of each position.',
    ],
  },
  {
    name: 'Marketing',
    meaning: 'Identifying buyers and deciding on product, price, place and promotion.',
    confused: 'Organisation structure',
    scenes: [
      'A snack maker identifies its target buyers and fixes the packaging, price and shops it will use.',
      'A soap firm decides on its brand name, its discounts and how it will advertise.',
    ],
  },
  {
    name: 'Industrial relations',
    meaning: 'Winning workers’ cooperation, discipline, and dealing with organised labour.',
    confused: 'Organisation structure',
    scenes: [
      'A mill’s management must deal with its workers’ union after a dispute over discipline.',
      'A factory is trying to win its workers’ cooperation and involve them in management.',
    ],
  },
];

export const enterpriseProblemTemplate = own(
  categoryTemplate({
    name: 'enterprise-problem',
    version: 2,
    conceptId: 'c4',
    difficulty: 'medium',
    categories: PROBLEMS,
    ask: 'Which kind of problem of an enterprise is this?',
    hint: 'Ask what is being decided: which aims come first, where and how big, with what equipment, with what money, by whom, for which buyers, under which rules, or with what relations with workers.',
  }),
);

const RISK_RIGHT = 'Bearing uncertainty, since it cannot be insured against or delegated';
const ROUTINE = 'Routine supervision of the daily work';
const INSURED = 'Bearing foreseeable risks such as fire and theft';
const PAID = 'Receiving a fixed, agreed payment for the work done';

export const ENTREPRENEUR_ITEMS: FixedMcq[] = [
  {
    prompt: 'A trader insures a warehouse against fire and theft, hires a manager for daily work, and still faces the chance that buyers’ tastes will change. Which function stays with the entrepreneur and earns profit?',
    correct: RISK_RIGHT,
    wrong: [
      err(INSURED, 'Thought insurable risks earn profit.', 'Risks such as fire and theft can be insured against, so they are not what earns profit.', true),
      err(ROUTINE, 'Thought routine management is the entrepreneur’s special function.', 'Routine work can be handed to a paid manager.'),
      err(PAID, 'Took the entrepreneur’s reward for a contracted payment.', 'Hired factors get agreed payments; the entrepreneur gets an uncertain surplus.'),
    ],
    working: 'Fire and theft are insurable and daily work can be delegated, so the uninsurable change in tastes stays with the entrepreneur.',
    explanation: 'Profit is the reward for bearing uncertainty that cannot be insured against, such as a change in tastes.',
  },
  {
    prompt: 'A snack maker has the first new flavour in its market and earns high profits, until rivals copy it two years later and the profits disappear. Which function of the entrepreneur does this show?',
    correct: 'Innovation: its gains last only until others imitate it',
    wrong: [
      err('Organising routine production: its gains last for ever', 'Took innovation for routine organising.', 'The new product, not routine work, earned the profit, and the gain faded when copied.', true),
      err('Bearing insurable risk: profits vanish when insurance is bought', 'Linked the profit to insurance.', 'Nothing here turns on insurance; imitation removed the profit.'),
      err('Earning a fixed reward: rivals cannot affect it', 'Took profit for a contractual payment.', 'Profit is not fixed, and rivals can remove it.'),
    ],
    working: 'A commercially applied new idea gives a profit that lasts until it is widely adopted.',
    explanation: 'The commercial use of a new idea is innovation; its profit lasts until others imitate it.',
  },
  {
    prompt: 'A business in Salem pays agreed wages, rent and interest. In a bad year sales fall short and nothing is left after these payments. Who bears the shortfall?',
    correct: 'The entrepreneur, whose reward is the uncertain surplus',
    wrong: [
      err('The workers, whose wages fall with the shortfall', 'Thought wages move with the firm’s result.', 'Hired factors get the agreed payment whether the firm gains or loses.', true),
      err('The landlord, whose rent falls with the shortfall', 'Thought rent moves with the firm’s result.', 'Rent is a fixed contractual payment.'),
      err('The lender, whose interest falls with the shortfall', 'Thought interest moves with the firm’s result.', 'Interest is paid at a fixed rate.'),
    ],
    working: 'Wages, rent and interest are fixed by contract; only the surplus, positive or negative, belongs to the entrepreneur.',
    explanation: 'Hired factors are paid regardless, so the loss falls on the entrepreneur.',
  },
  {
    prompt: 'The head of a company asks which of the entrepreneur’s tasks cannot be passed to a paid manager. What is the answer?',
    correct: 'Bearing the risk and uncertainty of the business',
    wrong: [
      err('Hiring and supervising workers', 'Thought hiring cannot be delegated.', 'Paid managers commonly hire and supervise.', true),
      err('Keeping the books and accounts', 'Thought record keeping needs the entrepreneur.', 'Accountants are hired for this.'),
      err('Dealing with suppliers day to day', 'Thought daily buying needs the entrepreneur.', 'A purchase manager can do this.'),
    ],
    working: 'Nearly every function can be delegated; the ultimate risk of the business cannot.',
    explanation: 'Risk bearing is the entrepreneur’s most important function because it cannot be delegated.',
  },
  {
    prompt: 'A firm cannot find the true prices of inputs or know all available technologies. Frequent power cuts also stop its machines. What do these two facts show about profit maximisation?',
    correct: 'They are constraints that make it hard to reach maximum profit',
    wrong: [
      err('They show that a firm has no objective at all', 'Took constraints for the absence of an objective.', 'The objective stands; these only limit how far it can be reached.', true),
      err('They guarantee higher profit in the long run', 'Thought limits raise profit.', 'Lack of information and infrastructure gaps limit profit.'),
      err('They are organic objectives of the firm', 'Mixed up a constraint with an objective.', 'An objective is what is aimed at; these get in its way.'),
    ],
    working: 'Lack of knowledge and infrastructure gaps are both named limits on what a firm can do.',
    explanation: 'Lack of information and infrastructure shortages are constraints on a firm’s pursuit of profit.',
  },
];

export const entrepreneurTemplate = own(
  fixedMcqTemplate({
    name: 'entrepreneur-function',
    version: 2,
    conceptId: 'c4',
    difficulty: 'complex',
    items: ENTREPRENEUR_ITEMS,
    hint: 'Sort each task or fact: can it be delegated, insured or fixed by contract, does it stay with the entrepreneur, or does it only limit the firm?',
  }),
);

export const ECONOMISTS: Term[] = [
  { term: 'Schumpeter', definition: 'Held that the true function of an entrepreneur is to introduce innovations.', confused: 'Frank Knight' },
  { term: 'Frank Knight', definition: 'Held that profit is the reward for bearing uncertainty that cannot be insured against.', confused: 'Schumpeter' },
  { term: 'Baumol', definition: 'Held that firms aim at maximising sales revenue rather than profit.', confused: 'Marris' },
  { term: 'Marris', definition: 'Held that managers aim at the highest balanced rate of growth of the firm.', confused: 'Baumol' },
  { term: 'H. A. Simon', definition: 'Held that firms are content with satisfactory profits rather than the highest profits.', confused: 'Williamson' },
  { term: 'Williamson', definition: 'Held that managers maximise their own utility, subject to a minimum profit.', confused: 'H. A. Simon' },
];

export const economistsTemplate = own(
  termTemplate({
    name: 'economists-on-the-firm',
    conceptId: 'c4',
    difficulty: 'medium',
    terms: ECONOMISTS,
    noun: 'economist',
    hint: 'Innovation and uncertainty are views of the entrepreneur; sales, growth, satisfactory profit and managers’ utility are views of the firm’s goal.',
  }),
);

export const PROFIT_STATEMENTS: Statement[] = [
  { text: 'Accounting profit is total revenue less explicit costs only.', truth: true, reason: 'It leaves out the implicit cost of the owner’s own factors.', mistake: 'Thought accounting profit charges every cost.', why: 'Implicit costs are not charged in it.' },
  { text: 'Economic profit is total revenue less both explicit and implicit costs.', truth: true, reason: 'It also charges the cost of self-owned factors.', mistake: 'Left implicit costs out of economic profit.', why: 'Economic profit charges them.' },
  { text: 'Economic profit is generally lower than accounting profit.', truth: true, reason: 'It takes off the implicit costs as well.', mistake: 'Thought the two are ranked the other way.', why: 'More costs are charged against economic profit.' },
  { text: 'Normal profit is a part of costs: the least an owner needs to stay in the business.', truth: true, reason: 'It covers a normal return on the owner’s capital, pay for the owner’s labour and the reward for bearing risk.', mistake: 'Thought normal profit is a surplus above costs.', why: 'It is counted within total costs.' },
  { text: 'Supernormal profit is earned when total revenue exceeds total costs that include normal profit.', truth: true, reason: 'It is the amount over and above normal profit.', mistake: 'Thought any accounting profit is supernormal.', why: 'Normal profit must be covered first.' },
  { text: 'Accounting profit is lower than economic profit, because it charges implicit costs.', truth: false, reason: 'Economic profit is the one that charges implicit costs, so it is generally the lower.', mistake: 'Swapped accounting and economic profit.', why: 'Only economic profit charges implicit costs.' },
  { text: 'Normal profit is the surplus left over and above all costs.', truth: false, reason: 'Normal profit is a part of costs; the surplus above it is supernormal profit.', mistake: 'Mixed up normal and supernormal profit.', why: 'Normal profit is within costs.' },
  { text: 'Implicit costs are money payments made to outside suppliers.', truth: false, reason: 'Payments to outsiders are explicit costs; implicit costs are those of self-owned factors.', mistake: 'Swapped explicit and implicit costs.', why: 'Implicit costs involve no outside payment.' },
  { text: 'A firm with zero economic profit gives its owner no reward at all.', truth: false, reason: 'Zero economic profit means normal profit is earned, and that rewards the owner’s capital, labour and risk.', mistake: 'Took zero economic profit to mean nothing is earned.', why: 'Normal profit is already within costs.' },
];

export const profitIdeasTemplate = own(
  statementTemplate({
    name: 'profit-ideas',
    conceptId: 'c4',
    difficulty: 'complex',
    leads: [() => 'Think about the meaning of profit in economics.', (c) => `${c.who} has written four sentences about profit.`],
    statements: PROFIT_STATEMENTS,
    hints: ['Explicit costs are paid to outsiders; implicit costs are those of self-owned factors. Normal profit is counted within costs.'],
  }),
);
