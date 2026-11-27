/**
 * E12 templates on the causes of business cycles: internal causes and the economists tied to them
 * (c6), and external causes (c7). Effective demand is not a choice in the scene classifier, because
 * every cause works through demand and it would fit each scene.
 */
import { categoryTemplate, err, fixedMcqTemplate, pickTemplate, termTemplate, type Category, type FixedMcq, type Sided, type Term } from './E12.shared';

// ---------------------------------------------------------------- c6 easy: the economists

export const KEYNES = 'Keynes';
export const HAWTREY = 'Hawtrey';
export const PIGOU = 'Pigou';
export const SCHUMPETER = 'Schumpeter';
export const KALDOR = 'Nicholas Kaldor';

export const ECONOMISTS: Term[] = [
  { term: KEYNES, definition: 'Swings in economic activity come from swings in aggregate effective demand.', confused: HAWTREY },
  { term: HAWTREY, definition: 'The trade cycle is a purely monetary phenomenon, set off by unplanned changes in the supply of money.', confused: KEYNES },
  { term: PIGOU, definition: 'Business rests on anticipations, so cycles are the outcome of waves of optimism and pessimism among business people.', confused: SCHUMPETER },
  { term: SCHUMPETER, definition: 'Trade cycles arise from innovations that enter the system from time to time.', confused: PIGOU },
  { term: KALDOR, definition: 'The cobweb theory: present prices strongly influence production at a later date, so today’s price swings become later swings in output and employment.', confused: SCHUMPETER },
];

export const economistTemplate = termTemplate({
  name: 'economist-theory',
  conceptId: 'c6',
  difficulty: 'easy',
  terms: ECONOMISTS,
  askTerm: 'Whose explanation of business cycles is this?',
  askMeaning: (t) => `Which of these is the explanation of business cycles linked with ${t}?`,
  hint: 'Tie each name to one word: demand, money, mood, innovation, cobweb.',
});

// ---------------------------------------------------------------- c6 medium: which cause is at work?

export const INVESTMENT = 'Fluctuations in investment';
export const POLICY = 'Macroeconomic policies';
export const MONEY = 'Changes in the supply of money';
export const MOOD = 'Waves of optimism and pessimism';
export const WAR = 'War';
export const REBUILDING = 'Post-war reconstruction';
export const TECHNOLOGY = 'Technology shock';
export const NATURAL = 'Natural factors';
export const POPULATION = 'Population growth';

export const CAUSES: Category[] = [
  {
    name: INVESTMENT,
    meaning: 'Spending on plant and machinery is the most volatile part of aggregate demand, and its swings move the whole economy.',
    confused: MONEY,
    alsoFits: [MOOD],
    scenes: [
      'Companies across the country sharply cut their spending on new plant and machinery. The fall spreads to output and employment everywhere.',
      'Spending on new factories and machines, which swings more than any other part of total demand, jumps after a long lull, and output and jobs follow.',
    ],
  },
  {
    name: POLICY,
    meaning: 'Monetary and fiscal measures raise or lower aggregate demand and can set off a boom or a slowdown.',
    confused: INVESTMENT,
    alsoFits: [MONEY],
    scenes: [
      'To bring inflation down, the government raises income tax and the central bank raises interest rates. Demand cools and the economy slows sharply.',
      'The government cuts taxes and the central bank eases interest rates ahead of an election, and a boom follows.',
    ],
  },
  {
    name: MONEY,
    meaning: 'An unplanned rise in money and credit lifts demand, and an unplanned fall can start a recession.',
    confused: POLICY,
    scenes: [
      'Without any plan, the quantity of money and bank credit grows fast. Loans become cheap, firms and households borrow and spend more, and activity booms.',
      'Without any plan, the quantity of money in circulation shrinks. Credit becomes hard to obtain, spending falls and a recession begins.',
    ],
  },
  {
    name: MOOD,
    meaning: 'Business decisions rest on expectations, so a change of mood among business people can start a rise or a fall.',
    confused: MONEY,
    alsoFits: [INVESTMENT],
    scenes: [
      'Nothing has changed in costs, policy or technology, yet business owners have turned gloomy about future markets. They hold back, and income and spending turn down.',
      'Nothing has changed in costs, policy or technology, yet a wave of confidence about the years ahead sweeps through the business community, and an upswing starts.',
    ],
  },
  {
    name: WAR,
    meaning: 'Resources shift to war goods, the output of other goods falls, and incomes, profits and employment fall with it.',
    confused: REBUILDING,
    scenes: ['Steel, fuel and workers are moved to making arms during a long conflict. Output of machinery and consumer goods drops, and profits and jobs in those industries fall.'],
  },
  {
    name: REBUILDING,
    meaning: 'After a war, the rebuilding of houses, roads and bridges pushes up effective demand, output, income and employment.',
    confused: WAR,
    alsoFits: [INVESTMENT],
    scenes: ['The fighting has ended, and the country sets about putting up houses, roads and bridges again. Effective demand climbs, and output, jobs and income rise.'],
  },
  {
    name: TECHNOLOGY,
    meaning: 'New technology brings new products and calls for heavy investment, which expands employment, income and profits.',
    confused: MOOD,
    alsoFits: [INVESTMENT],
    scenes: ['A new kind of battery makes electric scooters practical. Companies invest heavily to adopt it, and an entire industry expands, with more jobs, income and profits.'],
  },
  {
    name: NATURAL,
    meaning: 'Weather swings change farm output, and that shakes farm incomes and the demand for industrial goods.',
    confused: POPULATION,
    scenes: ['A failed monsoon cuts crops in a mainly farming economy. Farm incomes drop, food grows dearer, and the demand for industrial goods falls.'],
  },
  {
    name: POPULATION,
    meaning: 'If population grows faster than the economy, saving and investment fall, and so do employment, income and effective demand.',
    confused: NATURAL,
    alsoFits: [INVESTMENT],
    scenes: ['The number of people grows faster than the economy does. Saving shrinks, less is invested, and jobs, income and effective demand all weaken.'],
  },
];

export const causeSceneTemplate = categoryTemplate({
  name: 'cause-scene',
  conceptId: 'c6',
  difficulty: 'medium',
  categories: CAUSES,
  ask: 'Which cause of business cycles does this describe?',
  hint: 'Look for what started the change, not for the later fall or rise in output and jobs.',
});

// ---------------------------------------------------------------- c7 easy: internal or external?

export const INTERNAL = 'internal';
export const EXTERNAL = 'external';

const insideWhy = 'It arises within the working of the economy, so it is an internal (endogenous) cause.';
const outsideWhy = 'It comes from outside the working of the economy, so it is an external (exogenous) cause.';
const insideSlip = 'Thought this cause comes from outside the economy.';
const outsideSlip = 'Thought this cause arises within the working of the economy.';

export const CAUSE_SIDES: Sided[] = [
  { text: 'Fluctuations in aggregate effective demand', side: INTERNAL, why: insideWhy, mistake: insideSlip },
  { text: 'Fluctuations in investment', side: INTERNAL, why: insideWhy, mistake: insideSlip },
  { text: 'Variations in government spending', side: INTERNAL, why: insideWhy, mistake: 'Thought government spending is outside the economy because the government is not a firm.', trap: true },
  { text: 'Monetary and fiscal policy', side: INTERNAL, why: insideWhy, mistake: 'Thought policy is outside the economy because the government sets it.' },
  { text: 'Changes in the supply of money', side: INTERNAL, why: insideWhy, mistake: insideSlip },
  { text: 'Optimism and pessimism among business people', side: INTERNAL, why: insideWhy, mistake: insideSlip },
  { text: 'War', side: EXTERNAL, why: outsideWhy, mistake: outsideSlip },
  { text: 'Post-war reconstruction', side: EXTERNAL, why: outsideWhy, mistake: 'Thought rebuilding is internal because it raises demand within the economy.', trap: true },
  { text: 'Technology shocks', side: EXTERNAL, why: outsideWhy, mistake: outsideSlip },
  { text: 'Natural factors such as weather cycles', side: EXTERNAL, why: outsideWhy, mistake: outsideSlip },
  { text: 'Population growth', side: EXTERNAL, why: outsideWhy, mistake: outsideSlip },
];

export const causeSideTemplate = pickTemplate({
  name: 'internal-or-external',
  conceptId: 'c7',
  difficulty: 'easy',
  asks: {
    [INTERNAL]: 'Which of these is an internal (endogenous) cause of business cycles?',
    [EXTERNAL]: 'Which of these is an external (exogenous) cause of business cycles?',
  },
  leads: [(c) => `${c.who} is sorting the causes of business cycles.`, (c) => `A student in ${c.town} is revising the causes of business cycles.`, () => 'Business cycles have many possible causes.'],
  items: CAUSE_SIDES,
  hints: ['Internal causes are demand, investment, government spending, policy, money and mood. External causes are war, rebuilding, technology, nature and population.'],
});

// ---------------------------------------------------------------- c6 complex: how internal causes work

export const INTERNAL_CASES: FixedMcq[] = [
  {
    prompt: 'The supply of money in an economy expands. Which sequence is the most likely result?',
    correct: 'Borrowing becomes cheaper, investment increases, and aggregate demand rises.',
    wrong: [
      err('Borrowing becomes dearer, investment increases, and aggregate demand rises.', 'Got the effect of more money on interest rates the wrong way round.', 'More money makes loans cheaper, not dearer.', true),
      err('Borrowing becomes dearer, investment decreases, and aggregate demand falls.', 'Treated more money as tight money.', 'A rise in the money supply lowers interest rates and raises demand; a fall does the opposite.'),
      err('Borrowing becomes cheaper, investment decreases, and aggregate demand falls.', 'Thought cheaper loans discourage investment.', 'Cheaper loans encourage firms to invest more.'),
    ],
    working: 'More money means lower interest rates, so more investment and a higher aggregate demand.',
    explanation: 'An increase in the supply of money expands aggregate demand and economic activity; a decrease reverses the process.',
  },
  {
    prompt: 'To curb inflation, the government of a country reduces its spending and raises taxes. What is the likely effect on aggregate demand?',
    correct: 'Aggregate demand shifts to the left, and the economy slows down.',
    wrong: [
      err('Aggregate demand shifts to the right, and the economy speeds up.', 'Took a contractionary policy for an expansionary one.', 'Less government spending and higher taxes reduce total spending.', true),
      err('Aggregate demand stays where it is, because only private spending counts in it.', 'Left government spending out of aggregate demand.', 'Government spending is part of aggregate demand, and taxes affect private spending.'),
      err('Aggregate demand rises at first and goes on rising, because prices fall.', 'Thought lower inflation itself raises demand for ever.', 'Anti-inflation measures put downward pressure on aggregate demand.'),
    ],
    working: 'Lower government spending and higher taxes cut total spending at each price level, so aggregate demand moves to the left.',
    explanation: 'Anti-inflation measures press down on aggregate demand; if they are drastic, they can end in a recession.',
  },
  {
    prompt: 'Why do some economists regard fluctuations in investment as the prime cause of business cycles?',
    correct: 'Investment is the most volatile part of aggregate demand, because it moves with changes in expected profit.',
    wrong: [
      err('Investment is the only part of aggregate demand.', 'Thought aggregate demand has no other parts.', 'Aggregate demand also includes consumption, government spending and net exports.', true),
      err('Investment never changes, so it steadies the economy.', 'Thought investment is stable.', 'Investment fluctuates quite often, which is the very reason for the view.'),
      err('Investment depends only on the size of the population.', 'Tied investment to population alone.', 'Investment changes with expected profit, new inventions and the rate of interest.'),
    ],
    working: 'Expected profit changes with inventions, interest rates and business outlook, so investment swings, and it shifts aggregate demand with it.',
    explanation: 'A rise in investment shifts aggregate demand to the right and leads to expansion; a fall has the opposite effect.',
  },
  {
    prompt: 'A country’s exports fall sharply while its imports stay unchanged. Why can this start a downturn at home?',
    correct: 'Net foreign demand is a part of aggregate demand, so aggregate demand falls.',
    wrong: [
      err('Exports are not part of aggregate demand, so the downturn must have some other source.', 'Left net exports out of aggregate demand.', 'The difference between exports and imports is a component of aggregate demand.', true),
      err('Lower exports leave more goods at home, which always raises output.', 'Thought unsold exports raise output.', 'Goods that cannot be sold give firms a reason to produce less.'),
      err('Lower exports raise net foreign demand, and that causes inflation.', 'Got the sign of net exports wrong.', 'Lower exports with unchanged imports reduce net foreign demand.'),
    ],
    working: 'Net foreign demand equals exports minus imports. With imports unchanged, lower exports reduce it, and aggregate demand falls with it.',
    explanation: 'Variations in exports and imports can cause business fluctuations, because net foreign demand is part of aggregate demand.',
  },
  {
    prompt: 'Onion prices are very high this season, so farmers around Jalna plant far more for next season. Next season’s glut then pushes prices down, and planting is cut. Which explanation does this pattern fit?',
    correct: 'The cobweb theory: present prices influence production at a later date.',
    wrong: [
      err('Pigou’s view: waves of optimism and pessimism alone drive the cycle.', 'Took a response to a price for a change of mood.', 'The farmers are reacting to the current price, and that is the mechanism of the cobweb theory.', true),
      err('Hawtrey’s view: the cycle is purely monetary.', 'Thought the swing comes from the supply of money.', 'No change in money appears in the story.'),
      err('Schumpeter’s view: innovations start the cycle.', 'Looked for an innovation.', 'No new product or method appears in the story.'),
    ],
    working: 'Today’s price decides how much is grown for later sale, so a swing in price now becomes a swing in output and employment later.',
    explanation: 'The cobweb theory says that present prices influence future production, so today’s price swings cause later fluctuations.',
  },
  {
    prompt: 'What happens when aggregate demand outstrips aggregate supply in an economy?',
    correct: 'Inflation follows, because too much spending chases what can be produced.',
    wrong: [
      err('A recession follows, because demand is too high.', 'Linked excess demand with recession.', 'A recession comes with demand that is too low, not too high.', true),
      err('Prices fall, because firms have more buyers than before.', 'Reversed the effect of excess demand on prices.', 'More buyers than goods push prices up.'),
      err('Nothing happens, because supply and demand are unrelated at the level of the economy.', 'Thought the totals have no effect.', 'The balance of aggregate demand and supply drives output and prices.'),
    ],
    working: 'A higher level of demand first raises output, income and jobs. Beyond what supply can meet, it raises prices instead.',
    explanation: 'Aggregate demand beyond aggregate supply causes inflation; low aggregate demand means lower output, income and employment.',
  },
];

export const internalCaseTemplate = fixedMcqTemplate({
  name: 'internal-cause-reasoning',
  conceptId: 'c6',
  difficulty: 'complex',
  items: INTERNAL_CASES,
  hint: 'Follow the change through to aggregate demand: does total spending go up or down?',
});

// ---------------------------------------------------------------- c7 complex: how external causes work

export const EXTERNAL_CASES: FixedMcq[] = [
  {
    prompt: 'A severe drought hits a mainly agrarian economy. How can this end up hurting its factories?',
    correct: 'Farm incomes fall and dearer food leaves less to spend, so the demand for industrial goods falls.',
    wrong: [
      err('Farmers earn more from higher food prices and buy more industrial goods.', 'Looked at higher food prices and forgot the fall in crops.', 'Reduced output cuts farmers’ incomes, and they reduce their demand for industrial goods.', true),
      err('It cannot hurt them, because factories do not depend on agriculture.', 'Thought farm and factory are unconnected.', 'Farm households are buyers of industrial goods, so the link is direct.'),
      err('Cheaper food leaves everyone with more to spend on factory goods.', 'Thought a poor crop makes food cheaper.', 'Reduced production of food pushes its price up, not down.'),
    ],
    working: 'Less crop means lower farm income and dearer food. Both reduce spending on industrial goods, and that can cause an industrial recession.',
    explanation: 'Weather cycles matter most in agrarian economies: reduced farm output can spread into an industrial recession.',
  },
  {
    prompt: 'In wartime, the arms factories of a country are working flat out. Why can a war still trigger a downturn?',
    correct: 'Because resources are diverted to war goods, and the output of other capital and consumer goods falls, along with income, profits and employment.',
    wrong: [
      err('Because war goods are not produced by anyone in the country.', 'Forgot that war goods are produced at home.', 'Production of weapons rises during a war; the damage comes from what is given up.', true),
      err('Because resources are left idle throughout a war.', 'Thought resources go unused in wartime.', 'Resources are not idle; they are moved to war production.'),
      err('Because a war raises the production of consumer goods too much.', 'Thought consumer goods rise in wartime.', 'Consumer goods fall as resources go to arms.'),
    ],
    working: 'The diversion of resources to arms lowers the production of capital and consumer goods. That reduces income, profits and jobs.',
    explanation: 'War shifts resources away from ordinary production, which can bring a contraction in economic activity.',
  },
  {
    prompt: 'After a long war, a country begins rebuilding its towns. What does this do to economic activity?',
    correct: 'Effective demand rises, and output, employment and income go up.',
    wrong: [
      err('Activity falls, because money spent on rebuilding is lost to the economy.', 'Treated rebuilding as a loss rather than as spending.', 'The spending becomes someone’s income and pushes up effective demand.', true),
      err('Nothing changes, because war and its aftermath do not affect the business cycle.', 'Left war and rebuilding out of the causes.', 'Both are listed among the external causes of business cycles.'),
      err('Output rises but employment falls, because buildings put up after a war need no workers.', 'Thought construction uses no labour.', 'Construction work employs many people.'),
    ],
    working: 'New houses, roads and bridges mean new orders, jobs and incomes, and so a higher effective demand.',
    explanation: 'Post-war reconstruction lifts economic activity because it pushes up effective demand.',
  },
  {
    prompt: 'In a country, population grows faster than the rate of economic growth. What is the likely chain of effects?',
    correct: 'Saving falls, investment falls, income and employment are lower, and effective demand weakens.',
    wrong: [
      err('Saving rises, investment rises, and the economy speeds up.', 'Thought more people always means more saving.', 'When population outpaces economic growth, there is less saving, not more.', true),
      err('Saving stays the same, because population has no effect on it.', 'Saw no link between population and saving.', 'More people to support out of a slower-growing income leaves less to save.'),
      err('Saving falls, but investment and income rise.', 'Stopped the chain after saving.', 'Lower saving reduces investment, and that lowers income and employment.'),
    ],
    working: 'Less saving means less investment, then less income and employment, then less effective demand and a slowdown.',
    explanation: 'Population growing faster than the economy means less saving and investment, and a slowdown in economic activity.',
  },
  {
    prompt: 'A new technology calls for large investments, and an entire industry grows up around it. What effect does this technology shock have?',
    correct: 'It gives the economy a boost through higher employment, income and profits.',
    wrong: [
      err('It starts a contraction, because new technology always reduces total spending.', 'Thought new technology must reduce spending.', 'Adopting the technology needs heavy investment, which raises spending.', true),
      err('It has no effect, because technology is not a cause of cycles.', 'Left technology out of the causes.', 'Technology shocks are listed among the external causes.'),
      err('It reduces investment, because the old machines still work.', 'Ignored the investment that the new technology needs.', 'New products generally need huge investment.'),
    ],
    working: 'Investment in the new products expands employment, income and profits across the industry.',
    explanation: 'Growing technology leads to new products and heavy investment, which lift the economy.',
  },
  {
    prompt: 'A serious recession begins in a country that is a large buyer of Indian textiles. Why might firms in Tiruppur feel it too?',
    correct: 'Economies are linked through trade, so fluctuations in one part of the world pass to its trading partners.',
    wrong: [
      err('They would not feel it, because a recession stays in the country where it starts.', 'Thought a recession stays at home.', 'Business fluctuations pass from country to country, depending on the amount of trade between them.', true),
      err('Their orders would rise, because a recession raises a country’s imports.', 'Thought a recession raises imports.', 'A country in recession buys less, including from abroad.'),
      err('Because every country’s central bank must change its rates at the same time.', 'Invented a rule linking central banks.', 'The link described here runs through trade.'),
    ],
    working: 'Less income in the buying country means fewer orders for its suppliers abroad.',
    explanation: 'The amount of trade between countries decides how far a fluctuation in one is transmitted to another.',
  },
];

export const externalCaseTemplate = fixedMcqTemplate({
  name: 'external-cause-reasoning',
  conceptId: 'c7',
  difficulty: 'complex',
  items: EXTERNAL_CASES,
  hint: 'An outside event matters because of what it does to production, income and demand. Follow that chain.',
});
