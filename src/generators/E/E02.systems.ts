/**
 * E02 templates on the socialist economy (c6), the mixed economy (c7) and the merits and demerits of
 * the systems and telling them apart (c8). The key confusions are reading the presence of prices or
 * of a few private firms as proof of a market system, and taking mixed economy for a demerit-free path.
 */
import {
  categoryTemplate,
  err,
  fixedMcqTemplate,
  pickTemplate,
  statementTemplate,
  tfStatementTemplate,
  type Category,
  type FixedMcq,
  type Sided,
  type Statement,
} from './E01.shared';
import { own, stated } from './E02.shared';

// ---------------------------------------------------------------- c6 medium: statements on socialism

export const SOCIALIST_STATEMENTS: Statement[] = [
  stated('A socialist economy is also called a command economy or a centrally planned economy.', true, 'Resources are allocated by the commands of a central planning authority.', 'Did not know the other names of a socialist economy.'),
  stated('Small farms, workshops and trading firms may stay in private hands in a socialist economy.', true, 'Collective ownership has this exception for small units.', 'Thought collective ownership leaves nothing in private hands.'),
  stated('Prices exist in a socialist economy, but only in a secondary role such as disposing of accumulated stocks.', true, 'The plan, not the price, allocates resources; prices have only a minor job.', 'Thought prices cannot exist under socialism.'),
  stated('Within the range of goods the plan provides, a consumer in a socialist economy may choose freely.', true, 'Planned production limits the range, but the choice inside it remains.', 'Thought consumers have no choice at all.'),
  stated('Under socialism, production and distribution aim at the good of all the people.', true, 'Socio-economic objectives replace private profit.', 'Thought socialism aims at private profit.'),
  stated('The idea of a socialist economy was put forward by Karl Marx and Friedrich Engels.', true, 'The two of them first set out the concept of a socialist economy.', 'Did not recall who first put the idea forward.'),
  stated('Prices do not exist in a socialist economy.', false, 'Prices do exist, as administered prices, but they do not allocate resources.', 'Took a minor role for no role.'),
  stated('Under socialism, all property down to the smallest workshop must belong to the State.', false, 'Small farms, workshops and trading firms may remain private.', 'Overstated collective ownership.'),
  stated('Market forces are the main allocators of resources in a socialist economy.', false, 'The central plan allocates resources; market forces have no such role.', 'Mixed up socialism with capitalism.'),
  stated('The profit motive drives economic activity in a socialist economy.', false, 'With social ownership, neither profit nor self-interest drives activity.', 'Carried a capitalist feature over to socialism.'),
  stated('Consumers have complete freedom of choice under socialism, because freedom from hunger is guaranteed.', false, 'Freedom from hunger is guaranteed, but planned production restricts the range of choice.', 'Took security for freedom of choice.'),
  stated('Competition among State firms is the main source of efficiency under socialism.', false, 'The State is the sole entrepreneur, so competition is absent.', 'Thought State firms compete as private firms do.'),
];

export const socialistStatementTemplate = own(
  statementTemplate({
    name: 'socialist-statements',
    conceptId: 'c6',
    difficulty: 'medium',
    leads: [
      () => 'A socialist economy solves its central problems through planning.',
      (c) => `${c.who} is checking some notes on the socialist economy.`,
      (c) => `A student in ${c.town} has made some notes on command economies.`,
    ],
    statements: SOCIALIST_STATEMENTS,
    hints: ['Watch for absolute words: a plan limits private property, choice and prices, but does not wipe each of them out.'],
    keyTexts: ['Prices do not exist in a socialist economy.', 'Prices exist in a socialist economy, but only in a secondary role such as disposing of accumulated stocks.'],
  }),
);

// ---------------------------------------------------------------- c6 complex: feature at work

export const COLLECTIVE = 'Collective ownership';
export const PLANNING = 'Economic planning';
export const LIMITED_CHOICE = 'Limited consumer choice';
export const EQUAL_INCOME = 'Relatively equal income';
export const ADMINISTERED = 'Administered prices';
export const NO_COMPETITION = 'Absence of competition';

export const SOCIALIST_FEATURES: Category[] = [
  {
    name: COLLECTIVE,
    meaning: 'The means of production belong to the community through the State, apart from small private units.',
    confused: PLANNING,
    scenes: [
      'The mines, steel plants and banks of a country belong to the people as a whole, and only small farms stay private.',
      'A law transfers every large factory from its owners to the community, leaving small workshops alone.',
    ],
  },
  {
    name: PLANNING,
    meaning: 'A central authority sets the goals and takes the major decisions on what, when and how much to produce.',
    confused: COLLECTIVE,
    scenes: [
      'A central board fixes how much steel, cloth and grain each region must produce over the next five years.',
      'A national commission ranks the country’s goals and issues output targets to each ministry.',
    ],
  },
  {
    name: LIMITED_CHOICE,
    meaning: 'Buyers can pick only from the range that planned production supplies.',
    confused: ADMINISTERED,
    alsoFits: [PLANNING, NO_COMPETITION],
    scenes: [
      'A shop has only the two kinds of shoes the plan provided for, and a buyer can take one or the other.',
      'Only one model of radio is on sale in the country, since that is all the plan allowed for.',
    ],
  },
  {
    name: EQUAL_INCOME,
    meaning: 'Gaps in income and wealth are narrow, and facilities such as education are shared much alike.',
    confused: COLLECTIVE,
    scenes: [
      'The gap between the highest and the lowest pay in a country is small, and families get about the same schooling.',
      'A doctor and a factory hand in a planned economy earn much the same and have nearly the same wealth.',
    ],
  },
  {
    name: ADMINISTERED,
    meaning: 'The planners fix prices to serve social and economic goals, and those prices do not move resources.',
    confused: NO_COMPETITION,
    alsoFits: [PLANNING],
    scenes: [
      'The price of bread is set by a State board on social grounds and stays the same even when bread is short.',
      'An official list fixes the price of each fuel, whatever buyers and sellers might have agreed.',
    ],
  },
  {
    name: NO_COMPETITION,
    meaning: 'The State is the sole entrepreneur, so no firms contend with one another.',
    confused: ADMINISTERED,
    alsoFits: [COLLECTIVE, LIMITED_CHOICE],
    scenes: [
      'A single State enterprise is the only maker of televisions, so no rival exists to win over its buyers.',
      'No advertising is seen in the country, because no maker of any large product has a rival to beat.',
    ],
  },
];

export const socialistAtWorkTemplate = own(
  categoryTemplate({
    name: 'socialist-feature-at-work',
    conceptId: 'c6',
    difficulty: 'complex',
    categories: SOCIALIST_FEATURES,
    ask: 'Which feature of a socialist economy does this mainly show?',
    hint: 'Ask what the scene turns on: who owns, who sets targets, what buyers can pick, how wide the income gaps are, how prices are set, or whether rivals exist.',
  }),
);

// ---------------------------------------------------------------- c7 easy: which sector?

export const PRIVATE = 'Private';
export const PUBLIC = 'Public';
export const COMBINED = 'Combined';

export const SECTOR_ITEMS: Sided[] = [
  { text: 'A family-run textile mill managed for its owners’ profit', side: PRIVATE, why: 'It is managed by private persons on self-interest and the profit motive.', mistake: 'Did not see that private persons alone own and run this firm.' },
  { text: 'A chain of restaurants owned by its founders', side: PRIVATE, why: 'Private individuals own and control it.', mistake: 'Did not see that private persons alone own and run this firm.' },
  { text: 'A software house owned by private shareholders', side: PRIVATE, why: 'Private groups own and control it for profit.', mistake: 'Thought having shareholders takes a firm out of the private sector.', trap: true },
  { text: 'A shoe factory owned by two partners', side: PRIVATE, why: 'Private individuals own and control it.', mistake: 'Did not see that private persons alone own and run this firm.' },
  { text: 'A railway set up and run by the State for the community’s welfare', side: PUBLIC, why: 'The State set it up for welfare, not mainly for profit.', mistake: 'Did not see that the State alone owns and runs this enterprise.', trap: true },
  { text: 'A State-owned power station supplying villages at low cost', side: PUBLIC, why: 'The State set it up for welfare, not mainly for profit.', mistake: 'Did not see that the State alone owns and runs this enterprise.' },
  { text: 'A water-supply board run by the State', side: PUBLIC, why: 'It is a State body working for the community.', mistake: 'Did not see that the State alone owns and runs this enterprise.' },
  { text: 'A postal service owned and run by the government', side: PUBLIC, why: 'It is a government enterprise serving the community.', mistake: 'Did not see that the State alone owns and runs this enterprise.' },
  { text: 'A highway company in which the government and private investors have joined hands', side: COMBINED, why: 'Government and private enterprise work together in a joint sector.', mistake: 'Did not see that government and private enterprise share this undertaking.', trap: true },
  { text: 'A port owned jointly by a State corporation and a private shipping firm', side: COMBINED, why: 'Government and private enterprise work together in a joint sector.', mistake: 'Did not see that government and private enterprise share this undertaking.', trap: true },
  { text: 'A joint venture of a government company and a private steel maker', side: COMBINED, why: 'Government and private enterprise work together in a joint sector.', mistake: 'Did not see that government and private enterprise share this undertaking.' },
  { text: 'A metro line built as a joint undertaking of a State government and a private builder', side: COMBINED, why: 'Government and private enterprise work together in a joint sector.', mistake: 'Did not see that government and private enterprise share this undertaking.' },
];

export const sectorTemplate = own(
  pickTemplate({
    name: 'mixed-economy-sector',
    conceptId: 'c7',
    difficulty: 'easy',
    asks: {
      [PRIVATE]: 'Which of these belongs to the private sector?',
      [PUBLIC]: 'Which of these belongs to the public sector?',
      [COMBINED]: 'Which of these belongs to the combined sector?',
    },
    leads: [
      () => 'A mixed economy has three sectors of industry.',
      (c) => `${c.who} is sorting enterprises in a mixed economy into sectors.`,
      (c) => `A mixed economy’s planners are listing the enterprises near ${c.town}.`,
    ],
    items: SECTOR_ITEMS,
    hints: ['Ask who owns and runs it: private persons, the State, or both together.'],
  }),
);

// ---------------------------------------------------------------- c7 medium: statements on the mixed economy

export const MIXED_STATEMENTS: Statement[] = [
  stated('A mixed economy depends on both markets and governments to allocate resources.', true, 'It uses the price mechanism and central planning together.', 'Thought a mixed economy uses one allocator only.'),
  stated('All real economies make some use of both markets and governments.', true, 'That is why real economies are mixed in nature.', 'Thought pure systems are the rule in practice.'),
  stated('Private, public and combined sectors exist side by side in a mixed economy.', true, 'The co-existence of private and public enterprise is its first feature.', 'Did not know the sectors of a mixed economy.'),
  stated('In a mixed economy, the State regulates the private sector so that it serves the nation’s welfare objectives.', true, 'Private enterprise is allowed a positive role, but within such controls.', 'Thought private firms are left wholly alone.'),
  stated('Without strong government initiative, the private sector of a mixed economy may grow out of proportion.', true, 'The system would then come to resemble capitalism, with its disadvantages.', 'Thought the balance looks after itself.'),
  stated('Keeping the public and private sectors in the right proportion is hard in a mixed economy.', true, 'This difficulty is itself a demerit of the system.', 'Thought the balance is easy to keep.'),
  stated('A mixed economy is a golden path that escapes every demerit of capitalism and socialism.', false, 'It can suffer from excessive controls, inefficiency and imbalance, so the golden path is not assured.', 'Took the aim of the system for its result.'),
  stated('A mixed economy leaves every economic decision to one central body.', false, 'The State and private enterprise share the decisions.', 'Described socialism.'),
  stated('A mixed economy leaves every economic decision to private business owners.', false, 'The State and private enterprise share the decisions.', 'Described capitalism.'),
  stated('Public sector industries are set up mainly to earn the largest profit.', false, 'They are not primarily profit-oriented; the State sets them up for the welfare of the community.', 'Carried the profit motive into the public sector.'),
  stated('Private property is not allowed in a mixed economy.', false, 'A mixed economy values private enterprise and private property.', 'Took a mixed economy for a socialist one.'),
  stated('The price mechanism has no role in a mixed economy.', false, 'Prices and competition still guide the private sector.', 'Took a mixed economy for a fully planned one.'),
];

export const mixedStatementTemplate = own(
  statementTemplate({
    name: 'mixed-statements',
    conceptId: 'c7',
    difficulty: 'medium',
    leads: [
      () => 'A mixed economy tries to keep the good features of two systems.',
      (c) => `${c.who} is revising the mixed economy.`,
      (c) => `A debate in ${c.town} is about the mixed economy.`,
    ],
    statements: MIXED_STATEMENTS,
    hints: ['A mixed economy shares decisions between the State and private enterprise, and it has demerits of its own.'],
    keyTexts: ['A mixed economy is a golden path that escapes every demerit of capitalism and socialism.'],
  }),
);

// ---------------------------------------------------------------- c7 complex: true or false

export const MIXED_TF: Statement[] = [
  stated('In a mixed economy, the central problems are solved partly by the price mechanism and partly by planning.', true, 'It uses both tools, unlike the other two systems, which each rely on one.', 'Did not see that a mixed economy uses both tools.'),
  stated('Laws on labour and the environment in a mixed economy aim to avert the harm of cut-throat competition.', true, 'Such legislation keeps the benefits of competition while limiting its harm.', 'Took regulation as pointless in a mixed economy.'),
  stated('Excessive State control in a mixed economy can reduce incentives and hold back the private sector.', true, 'Heavy controls, high taxes and delays are recognised demerits of the system.', 'Thought more control is always better.'),
  stated('In the combined sector of a mixed economy, government and private enterprise join hands to produce.', true, 'Both have equal access, and they form joint undertakings.', 'Did not know what the combined sector is.'),
  stated('A mixed economy cannot suffer from corruption or poor performance of public enterprises.', false, 'Corruption, waste and poor public-sector performance are recognised demerits of the system.', 'Took a mixed economy to be free of demerits.'),
  stated('The combined sector is another name for the private sector.', false, 'It is the sector in which government and private enterprise work jointly.', 'Mixed up the sectors.'),
  stated('A mixed economy gives up consumer sovereignty and freedom of choice altogether.', false, 'It keeps these benefits, along with the benefits of planning.', 'Took a mixed economy for a command economy.'),
  stated('A mixed economy rejects economic planning altogether.', false, 'It uses planning, with development guided by plan priorities.', 'Took a mixed economy for a free market economy.'),
];

export const tfMixedTemplate = own(
  tfStatementTemplate({
    name: 'tf-mixed-economy',
    conceptId: 'c7',
    difficulty: 'complex',
    leads: [() => 'Consider this statement on the mixed economy.', (c) => `${c.who} included this sentence in an essay.`],
    statements: MIXED_TF,
    hints: ['A mixed economy has both tools, three sectors and demerits of its own.'],
  }),
);

// ---------------------------------------------------------------- c8 medium: merit or demerit, of which system?

export const CAP_MERIT = 'capitalism-merit';
export const CAP_DEMERIT = 'capitalism-demerit';
export const SOC_MERIT = 'socialism-merit';
export const SOC_DEMERIT = 'socialism-demerit';

const capMeritSlip = 'Did not see this as a merit of capitalism.';
const capDemeritSlip = 'Did not see this as a demerit of capitalism.';
const socMeritSlip = 'Did not see this as a merit of socialism.';
const socDemeritSlip = 'Did not see this as a demerit of socialism.';

export const MERIT_ITEMS: Sided[] = [
  { text: 'Investors put money only into projects that look economically feasible, so growth tends to be faster.', side: CAP_MERIT, why: 'This is a merit of capitalism.', mistake: capMeritSlip },
  { text: 'The system regulates itself, with no cost of drawing up and monitoring plans.', side: CAP_MERIT, why: 'This is a merit of capitalism, since prices work automatically.', mistake: capMeritSlip },
  { text: 'Competition brings buyers a large variety of good products at reasonable prices.', side: CAP_MERIT, why: 'This is a merit of capitalism.', mistake: capMeritSlip },
  { text: 'Rewards for innovation encourage risk-taking and new technology.', side: CAP_MERIT, why: 'This is a merit of capitalism.', mistake: capMeritSlip },
  { text: 'Income gaps split society into the haves and the have-nots.', side: CAP_DEMERIT, why: 'This is a demerit of capitalism.', mistake: capDemeritSlip },
  { text: 'Resources flow to luxury goods, while too few wage goods are made.', side: CAP_DEMERIT, why: 'This is a demerit of capitalism, because luxuries earn more profit.', mistake: capDemeritSlip },
  { text: 'Workers have no security of employment and may be exploited.', side: CAP_DEMERIT, why: 'This is a demerit of capitalism.', mistake: capDemeritSlip },
  { text: 'Large firms drive out small ones, and monopolies form.', side: CAP_DEMERIT, why: 'This is a demerit of capitalism.', mistake: capDemeritSlip },
  { text: 'Huge sums go on advertisement and sales promotion.', side: CAP_DEMERIT, why: 'This is a demerit of capitalism, a waste of productive resources.', mistake: capDemeritSlip },
  { text: 'Wealth and income are shared out more equitably.', side: SOC_MERIT, why: 'This is a merit of socialism.', mistake: socMeritSlip },
  { text: 'Everyone has a right to work and a minimum standard of living.', side: SOC_MERIT, why: 'This is a merit of socialism.', mistake: socMeritSlip },
  { text: 'Planning minimises unemployment and removes business fluctuations.', side: SOC_MERIT, why: 'This is a merit of socialism.', mistake: socMeritSlip },
  { text: 'Citizens feel secure under comprehensive social security.', side: SOC_MERIT, why: 'This is a merit of socialism.', mistake: socMeritSlip },
  { text: 'Bureaucracy brings inefficiency, delays and red tape.', side: SOC_DEMERIT, why: 'This is a demerit of socialism.', mistake: socDemeritSlip },
  { text: 'Administered prices leave no proper basis for calculating costs.', side: SOC_DEMERIT, why: 'This is a demerit of socialism.', mistake: socDemeritSlip },
  { text: 'Workers’ pay does not depend on how efficient they are.', side: SOC_DEMERIT, why: 'This is a demerit of socialism.', mistake: socDemeritSlip },
  { text: 'State monopolies can become harder to control than private ones.', side: SOC_DEMERIT, why: 'This is a demerit of socialism.', mistake: socDemeritSlip },
];

export const meritTemplate = own(
  pickTemplate({
    name: 'merit-or-demerit',
    conceptId: 'c8',
    difficulty: 'medium',
    asks: {
      [CAP_MERIT]: 'Which of these is a merit of capitalism?',
      [CAP_DEMERIT]: 'Which of these is a demerit of capitalism?',
      [SOC_MERIT]: 'Which of these is a merit of socialism?',
      [SOC_DEMERIT]: 'Which of these is a demerit of socialism?',
    },
    leads: [
      () => 'Each economic system has its strengths and weaknesses.',
      (c) => `${c.who} is weighing up two economic systems.`,
      (c) => `A college in ${c.town} is debating two economic systems.`,
    ],
    items: MERIT_ITEMS,
    hints: ['Tie each point to its source: prices, profit and rivalry under capitalism; the State and the plan under socialism. Then ask whether the effect is good or bad.'],
  }),
);

// ---------------------------------------------------------------- c8 complex: telling the systems apart

export const SYSTEM_CASES: FixedMcq[] = [
  {
    prompt: 'In Country P, private firms make most goods, but the State runs the railways and the power stations, and it regulates private firms in the public interest. What kind of economy is this?',
    correct: 'Mixed, because private and State enterprise work side by side.',
    wrong: [
      err('Capitalist, because private firms make most of the goods.', 'Ignored the State’s enterprises and controls.', 'State-run industries and regulation for welfare go well beyond the limited role of government in a capitalist economy.', true),
      err('Socialist, because the State runs the railways and power stations.', 'Ignored the private firms.', 'Under socialism the State owns nearly all the means of production.'),
      err('Command, because the government regulates private firms.', 'Took regulation for central command.', 'Regulating private firms is not allocating all resources by a plan.'),
    ],
    working: 'Both private and public enterprise exist, and the State regulates the private part: that is the mark of a mixed economy.',
    explanation: 'The co-existence of private and public enterprise, with regulation, makes this a mixed economy.',
  },
  {
    prompt: 'In Country Q, a central board decides how many tractors and how much cloth to make, sets all important prices and runs the large factories. A few small private workshops remain. What kind of economy is this?',
    correct: 'Socialist, because a central plan allocates resources.',
    wrong: [
      err('Mixed, because some private workshops remain.', 'Thought any private unit makes an economy mixed.', 'A socialist economy also allows small private workshops; the plan still allocates resources.', true),
      err('Capitalist, because goods still carry prices.', 'Took the presence of prices for the price mechanism.', 'These prices are set by the board and do not allocate resources.'),
      err('Capitalist, because the factories are large.', 'Linked capitalism with size.', 'What matters is who owns and who decides, not the size of the factory.'),
    ],
    working: 'A central authority decides output and prices, and runs the main means of production: that is a socialist economy.',
    explanation: 'Small private units are allowed under socialism, so the planned allocation decides the answer.',
  },
  {
    prompt: 'In Country R, land and factories are privately owned, firms make whatever earns a profit, and wages and prices are set in markets. The government keeps out of economic decisions. What kind of economy is this?',
    correct: 'Capitalist, because private owners and the market decide.',
    wrong: [
      err('Mixed, because a government exists in the country.', 'Thought having a government makes an economy mixed.', 'What counts is the government’s role in allocation, and here it takes no part.', true),
      err('Socialist, because the workers there earn wages.', 'Thought wages are a mark of socialism.', 'Wages set in markets are part of the price mechanism.'),
      err('Command, because firms obey the signals of the market.', 'Took market signals for orders.', 'A command economy runs on an authority’s orders, not on market signals.'),
    ],
    working: 'Private property, the profit motive, market prices and no government direction are the marks of a capitalist economy.',
    explanation: 'Each feature in the description belongs to a capitalist, or free market, economy.',
  },
  {
    prompt: 'Which tool does each system mainly use to solve its central problems?',
    correct: 'Capitalist: the price mechanism. Socialist: central planning. Mixed: both.',
    wrong: [
      err('Capitalist: central planning. Socialist: the price mechanism. Mixed: both.', 'Swapped capitalism and socialism.', 'A capitalist economy has no central planner, and a socialist economy allocates by plan.', true),
      err('Capitalist: the price mechanism. Socialist: central planning. Mixed: neither.', 'Thought a mixed economy has a third tool of its own.', 'A mixed economy combines the two tools.'),
      err('All three: the price mechanism alone.', 'Thought prices do all the allocating everywhere.', 'Prices have only a secondary role under socialism.'),
    ],
    working: 'Capitalism uses prices, socialism uses the plan and a mixed economy combines the two.',
    explanation: 'The systems differ in the tool they use, not in the problems they face.',
  },
  {
    prompt: 'A visitor sees price tags in every shop of a socialist country. Does this show that the price mechanism allocates resources there?',
    correct: 'No: those are administered prices, and the plan allocates resources.',
    wrong: [
      err('Yes: wherever goods have prices, the price mechanism is at work.', 'Took the presence of prices for the price mechanism.', 'A price set by an authority does not allocate resources; it only carries out the plan.', true),
      err('Yes: price tags show that the economy has become capitalist.', 'Thought prices belong to capitalism alone.', 'Prices exist under socialism too, in a secondary role.'),
      err('Yes: consumers’ demand decides the plan’s output through those prices.', 'Carried consumer sovereignty over to socialism.', 'The planning authority, not consumers’ demand, sets output.'),
    ],
    working: 'Prices exist under socialism but are set by the authority. Resources move by the plan.',
    explanation: 'Administered prices have a secondary role; the central plan allocates resources.',
  },
  {
    prompt: 'A critic of capitalism says that consumer sovereignty is a myth. Which point best supports the critic?',
    correct: 'Unequal incomes mean that spending does not reflect society’s real needs, and buyers can be exploited.',
    wrong: [
      err('A central authority fixes what consumers may buy.', 'Described socialism.', 'There is no such authority under capitalism.', true),
      err('Firms in a market economy have no interest in what sells.', 'Ignored the profit motive.', 'Firms chase profit, so they care very much about what sells.'),
      err('Prices do not exist in a market economy.', 'Reversed the role of prices.', 'A market economy runs on prices.'),
    ],
    working: 'The demand that firms follow is backed by income, so the rich count for more, and competition and profit can work against buyers.',
    explanation: 'Income inequality and the exploitation of buyers weaken the claim that consumers rule.',
  },
];

export const systemCaseTemplate = own(
  fixedMcqTemplate({
    name: 'tell-the-systems-apart',
    conceptId: 'c8',
    difficulty: 'complex',
    items: SYSTEM_CASES,
    hint: 'Ask who owns the main resources and what allocates them: the market, a plan, or both.',
  }),
);
