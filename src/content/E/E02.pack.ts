/**
 * E02 Basic problems and price mechanism: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). The lesson opens with one valley that must answer four questions,
 * draws the limit of what it can make as a production possibility curve, and then shows the three
 * ways economies answer those questions. No dated figure is taught; every question is a one-mark MCQ.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E02';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Scarcity and choice',
    oneLiner: 'Resources are limited relative to wants and have alternative uses, so every society must choose.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'The four basic problems',
    oneLiner: 'What to produce, how to produce, for whom to produce, and what provision to make for economic growth.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c3',
    title: 'Production possibility curve',
    oneLiner: 'The limit of what two goods an economy can make; moving along it shows opportunity cost, and growth shifts it out.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Capitalist economy',
    oneLiner: 'Private owners produce for profit, buyers and rivals steer them, and the government stays out as far as possible.',
    links: ['c5', 'c8'],
  },
  {
    id: 'c5',
    title: 'Price mechanism at work',
    oneLiner: 'Market demand and supply, through prices of goods and factors, answer the four basic problems with no central authority.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c6',
    title: 'Socialist economy',
    oneLiner: 'The community owns the means of production, and a central plan allocates resources; prices are administered.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Mixed economy',
    oneLiner: 'Markets and government work together, through private, public and combined sectors.',
    links: ['c4', 'c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Comparing the systems',
    oneLiner: 'Each system has merits and demerits; ask who owns the resources and what allocates them.',
    links: ['c4', 'c6', 'c7'],
  },
];

// ---------------------------------------------------------------- the curve diagram

/** A bowed curve with a point on it, inside it and outside it, and the curve after growth (dashed). */
function curveDiagram(): string {
  const dot = (x: number, y: number, label: string) => `<circle cx="${x}" cy="${y}" r="4"/><text x="${x + 8}" y="${y - 6}">${label}</text>`;
  const parts = [
    '<line x1="50" y1="15" x2="50" y2="205" stroke="currentColor" stroke-width="1.5"/>',
    '<line x1="50" y1="205" x2="325" y2="205" stroke="currentColor" stroke-width="1.5"/>',
    '<path d="M50 55 Q220 65 250 205" fill="none" stroke="currentColor" stroke-width="2"/>',
    '<path d="M50 20 Q260 30 300 205" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>',
    dot(185, 96, 'On'),
    dot(115, 150, 'Inside'),
    dot(245, 62, 'Outside'),
    '<text x="185" y="228" text-anchor="middle">Consumer goods</text>',
    '<text x="20" y="110" text-anchor="middle" transform="rotate(-90 20 110)">Capital goods</text>',
  ];
  return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 240">', '<g fill="currentColor" font-size="13">', ...parts, '</g>', '</svg>'].join('');
}

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E02:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'The valley’s elders ask whether the new canal should be dug by hundreds of workers with spades or by a few workers with excavators. Which basic problem is this?' },
    conventions: [],
    hints: ['The canal is already decided. What is left to settle?'],
    working: [{ title: 'What is being settled', text: 'The output is fixed, and the choice is between a labour-intensive and a capital-intensive method.' }],
    explanation: 'Choosing the technique is the problem of how to produce.',
    options: [
      { id: 'a', text: 'What to produce?' },
      { id: 'b', text: 'How to produce?' },
      { id: 'c', text: 'For whom to produce?' },
      { id: 'd', text: 'What provision for economic growth?' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the method for the product.', why: 'The canal has been chosen; only the method is open.', key: true },
      { value: 'c', mistake: 'Took the method for the sharing of output.', why: 'Nothing here says who gets the benefit of the canal.' },
      { value: 'd', mistake: 'Thought any large project must be about growth.', why: 'The choice between spades and excavators is a choice of technique.' },
    ],
  },
  {
    id: 'lesson:E02:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'A country has shops with price tags, but a central board fixes those prices and also sets how much each factory must make. Small private workshops remain. Which tool mainly allocates its resources?' },
    conventions: [],
    hints: ['Ask what really moves resources: the price tag or the board.'],
    working: [{ title: 'Reasoning', text: 'The board sets the output and the prices, so the plan allocates resources; the prices are administered prices, and small private units are allowed under socialism.' }],
    explanation: 'Central planning allocates the resources; the presence of prices and of small workshops does not change that.',
    options: [
      { id: 'a', text: 'The price mechanism, because goods carry prices' },
      { id: 'b', text: 'Consumer sovereignty, because shops sell to consumers' },
      { id: 'c', text: 'Central planning, because the board sets output and prices' },
      { id: 'd', text: 'Competition, because private workshops remain' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Took the presence of prices for the price mechanism.', why: 'These prices are set by the board, so they do not allocate resources.', key: true },
      { value: 'b', mistake: 'Thought buyers decide output under a plan.', why: 'The board, not the buyer, sets what each factory makes.' },
      { value: 'd', mistake: 'Gave a few small units too much weight.', why: 'Small private units are allowed under socialism and do not steer the economy.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One valley, four questions**',
      'A valley has good land, a river, some workers and a few machines. Its people want more food, more clothes, better roads, clinics and schools. The land can grow rice or cotton, and the river can water fields or turn a mill, but neither can do everything at once.',
      '',
      'This is scarcity: resources are limited compared with the wants for them, and they have alternative uses. If resources were unlimited, or a resource had only one use, there would be no such problem. Scarcity is relative, so a rich country faces it as surely as a poor one, and every economic system must deal with it. That is the central economic problem.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The four basic problems',
      head: ['Problem', 'What is decided', 'In the valley'],
      rows: [
        ['What to produce?', 'Which goods, and how many of each', 'More rice or more cotton'],
        ['How to produce?', 'Labour-intensive or capital-intensive technique', 'Hand-weeding or a machine'],
        ['For whom to produce?', 'Who gets how much of the output', 'How the harvest is shared'],
        ['What provision for economic growth?', 'How much consumption to give up for saving and investment', 'Eat all the grain, or keep seed for next year'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why provision for growth is a separate problem**',
      'The valley could eat every grain this year. Then it would have no seed, no new canal and no new tools, so its capacity to produce would stand still and its living standards would stagnate or even fall.',
      'Saving and investment are a sacrifice of consumption today for greater output tomorrow. How much to sacrifice has to be decided, like the other three problems.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**The limit of what can be made**',
      'A **production possibility curve** shows the largest combinations of two goods an economy can make when all its resources are fully used and technology is given.',
      '• **On the curve**: resources are fully used, so more of one good means less of the other. What is given up is the **opportunity cost**. It usually rises as we move along the curve, because resources suit some goods better than others, which is why the curve bows outward.',
      '• **Inside the curve**: some resources are idle or badly used, so more of both goods is possible.',
      '• **Outside the curve**: out of reach with the present resources and technology.',
      '• **A shift**: more resources or better technology move the curve out; lost resources move it in. An economy that makes more capital goods today can expect its curve to move further out tomorrow.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: curveDiagram(),
    alt: 'A graph with consumer goods along the bottom and capital goods up the side. A solid curve bows outward from the top of the side axis to the bottom axis. One point lies on the curve, one inside it and one outside it. A dashed curve further out shows the curve after growth.',
  },
  {
    type: 'text',
    md: [
      '**Three ways of answering the questions**',
      'An economic system is the sum of the arrangements through which a society produces and distributes goods and services. Economies are classed by their mode of production, exchange and distribution and by the role of their governments.',
      '• **Capitalist** (free market, laissez-faire): right to private property, freedom of enterprise, freedom of economic choice, profit motive, consumer sovereignty, competition and an absence of government interference. Merits: it regulates itself and gives efficiency, incentives, variety, innovation and freedom. Demerits: inequality, profit before welfare, luxuries over wage goods, insecure jobs, instability, advertising waste and monopolies.',
      '• **Socialist** (command, centrally planned; an idea put forward by Karl Marx and Friedrich Engels): collective ownership except for small units, economic planning, restricted consumer choice, relatively equal incomes, a minimum role for prices, and no competition. Merits: equitable distribution, planned development, the right to work and social security. Demerits: bureaucracy, less freedom, weak incentives, no proper basis for costing, and State monopolies.',
      '• **Mixed**: private, public and combined sectors side by side, with the State regulating the private sector for the sake of welfare. Every real economy is mixed in some degree. Merits: private incentive and competition along with planning and greater equality. Demerits: excessive controls, poor public-sector performance, delays, and the difficulty of balancing the sectors.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: how prices answer the valley’s four questions',
    steps: [
      { title: 'What to produce', md: 'Buyers want more cotton shirts. The price of cotton rises, costs stay the same, profit grows, and farmers plant more cotton. Buyers show their wishes by spending.' },
      { title: 'How to produce', md: 'Each grower picks the technique with the lowest cost. Where labour is relatively cheap the labour-intensive method wins; where labour is relatively dear the capital-intensive one does.' },
      { title: 'For whom to produce', md: 'Goods go to those who can pay. Buying capacity depends on income, which depends on work, factor prices and the property a person owns.' },
      { title: 'Provision for growth', md: 'Consumers save and entrepreneurs invest. Higher incomes and interest rates raise saving, and a higher expected return on capital raises investment. Interest and the return on capital are the prices of capital.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why prices under socialism do not make it a market economy**',
      'A shop in a planned economy still has price tags. But an authority sets those prices to meet social goals, and resources move because the plan says so, not because the price moved. These are administered prices.',
      'So ask what allocates the resources, not whether prices exist. The same test shows why a mixed economy is no sure golden path: it uses both tools, and it can suffer from too much control or from an imbalance between the sectors.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E02.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'Scarcity',
    'Resources are limited relative to the wants for them, and they have alternative uses. Scarcity is relative, so it faces rich and poor countries, and households, firms and governments alike. With unlimited resources, or a resource with only one use, no economic problem would arise.',
    'A district with a large reservoir still has to choose between irrigation, drinking water and power, because the wants for the water exceed it.',
    'Thinking scarcity means a very small quantity, or that it applies only to poor countries.',
  ),
  card(
    2,
    'c1',
    'Central economic problem and economic system',
    'The central economic problem is the scarcity of resources relative to wants, which every society must deal with. An economic system is the sum of the arrangements through which a society produces and distributes goods and services and gives effect to its choices.',
    'Capitalist, socialist and mixed economies all face the same problem and differ in the arrangements they use to answer it.',
    'Thinking a particular system removes scarcity.',
  ),
  card(
    3,
    'c2',
    'What to produce?',
    'Society must decide which goods and services to make and how many units of each, since it cannot make everything it wants.',
    'A state deciding how much of its land goes to sugarcane and how much to pulses is answering what to produce.',
    'Forgetting that the question covers quantities as well as the kinds of goods.',
  ),
  card(
    4,
    'c2',
    'How to produce?',
    'Society must decide on the technique: labour-intensive or capital-intensive. The choice depends on the availability of factors and their relative prices, and aims at the best use of resources.',
    'A country with plentiful cheap labour tends to lay roads with many workers; a country with cheap capital tends to use machines.',
    'Thinking the most modern machine is always the best technique.',
  ),
  card(
    5,
    'c2',
    'For whom to produce?',
    'Society must decide who gets how much of the total output, that is, how goods and services are distributed among its members.',
    'Settling how a limited number of new flats is shared among poorer and better-off families is a for-whom question.',
    'Mixing this up with what to produce: this question is about shares of the output.',
  ),
  card(
    6,
    'c2',
    'Provision for economic growth',
    'Society must decide how much saving and investment to make, that is, how much current consumption to give up for future progress. With no provision, capacity does not rise, and living standards stagnate and may fall.',
    'A village that keeps back part of its grain as seed gives up some food now for a larger crop next year.',
    'Leaving it out of the list of basic problems; there are four.',
  ),
  card(
    7,
    'c3',
    'Production possibility curve',
    'A curve showing the largest combinations of two goods an economy can make with all its resources fully used and its technology given. Points on it use all resources, points inside it leave some idle or badly used, and points outside it cannot yet be reached.',
    'If an economy can make 100 tractors and no rice, or no tractors and 800 tonnes of rice, the combinations between these form its curve.',
    'Thinking a point inside the curve is out of reach; it is the point outside that cannot be reached.',
  ),
  card(
    8,
    'c3',
    'Opportunity cost on the curve',
    'The next best alternative given up. Between two goods, it is the amount of one given up to make one more unit of the other: amount given up ÷ extra units gained. It usually rises along the curve, because resources suit some goods better than others, which makes the curve bow outward.',
    'Giving up 60 tonnes of rice for 3 more tractors costs 60 ÷ 3 = 20 tonnes of rice per tractor.',
    'Stopping at the total given up without dividing by the extra units.',
  ),
  card(
    9,
    'c3',
    'Movements and shifts of the curve',
    'With resources and technology unchanged, an economy moves along the curve. More resources or better technology shift the curve out; lost resources shift it in. Unemployment or idle plant is a point inside the curve, not a shift.',
    'A slump that idles factories moves the economy inside its curve; an earthquake that destroys them moves the curve in.',
    'Reading a slump as an inward shift when no resource has been lost.',
  ),
  card(
    10,
    'c4',
    'Features of a capitalist economy',
    'Also called a free market or laissez-faire economy. Its features are the right to private property, freedom of enterprise, freedom of economic choice, the profit motive, consumer sovereignty, competition and the absence of government interference. The United States, the United Kingdom, Hong Kong and South Korea are common examples, though none is a pure case.',
    'A family owns a mill, chooses what to make, seeks profit, competes with rivals, and takes no orders from any planner.',
    'Thinking real capitalist countries have no government role at all; few are pure examples.',
  ),
  card(
    11,
    'c4',
    'Consumer sovereignty',
    'Buyers ultimately decide, through what they purchase, which goods are made and in what quantities. Producers must supply what consumers prefer, so spending allocates the economy’s limited resources.',
    'When buyers turn to electric scooters, factories change over from petrol scooters to follow them.',
    'Mixing it up with the profit motive: the first is who steers output, the second is why firms follow.',
  ),
  card(
    12,
    'c5',
    'Price mechanism',
    'The impersonal working of market demand and supply, through which prices guide resources with no central authority. It is the main tool of a capitalist economy, and it runs automatically.',
    'A rise in the demand for coolers raises their price and profit, and firms make more of them with nobody ordering it.',
    'Thinking an economy without a planner must fall into chaos.',
  ),
  card(
    13,
    'c5',
    'How the market answers the four problems',
    'What: consumers’ spending, through prices and profits. How: the least-cost technique at the relative prices of factors. For whom: those with buying capacity, which depends on income. Growth: saving responds to income and interest, and investment to the return on capital.',
    'When wages rise relative to machine costs, a factory changes to a more capital-intensive method to keep its cost lowest.',
    'Thinking the market sends goods to those who need them most; it sends them to those who can pay.',
  ),
  card(
    14,
    'c8',
    'Merits of capitalism',
    'It regulates itself, gives efficiency and incentives to work, tends to faster growth, uses resources where they are most productive, gives buyers variety and quality, rewards innovation and enterprise, and preserves economic freedom.',
    'Two rival phone makers keep improving their models and lowering prices to win buyers.',
    'Listing equality of income as a merit of capitalism.',
  ),
  card(
    15,
    'c8',
    'Demerits of capitalism',
    'Wide inequality, property rights put before human rights, profit put before welfare, demand that does not show real needs, exploitation and insecure jobs, resources drawn to luxuries and away from wage and merit goods, instability, advertising waste, monopolies and environmental harm.',
    'Costly flats are built while too few low-cost homes are, because the costly ones earn more profit.',
    'Thinking consumer sovereignty always holds; critics call it a myth.',
  ),
  card(
    16,
    'c6',
    'Features of a socialist economy',
    'Also called a command or centrally planned economy, an idea put forward by Karl Marx and Friedrich Engels. Its features are collective ownership (except small units), economic planning, restricted consumer choice, relatively equal incomes, a minimum role for prices, and no competition. The former USSR was a leading example; China, Vietnam, Cuba and North Korea are cited today, but no country is purely socialist.',
    'A central board owns the large factories, sets their output and lets small workshops stay private.',
    'Thinking all property, even a small workshop, must belong to the State.',
  ),
  card(
    17,
    'c6',
    'Administered prices',
    'Prices fixed by the planners to serve social and economic goals, not by market forces. Prices exist under socialism but have only a secondary role, such as disposing of accumulated stocks; the plan allocates resources.',
    'A State board fixes the price of bread on social grounds and keeps it there even during a shortage.',
    'Thinking there are no prices at all under socialism.',
  ),
  card(
    18,
    'c8',
    'Merits of socialism',
    'Equitable distribution, rapid and balanced development by plan, no waste on advertising, minimal unemployment and no business fluctuations, the right to work, a minimum standard of living, comprehensive social security, and protection from exploitation.',
    'The plan guarantees a job and basic social security to every citizen.',
    'Listing variety of goods or consumer choice as a merit of socialism.',
  ),
  card(
    19,
    'c8',
    'Demerits of socialism',
    'Bureaucracy, delays and corruption, limited individual freedom and choice, loss of the right to private property, weak incentives, no proper basis for costing under administered prices, and State monopolies that are hard to control.',
    'A worker who produces twice as much as a colleague is paid the same, so the extra effort goes unrewarded.',
    'Thinking full equality makes socialism free of inefficiency.',
  ),
  card(
    20,
    'c7',
    'Mixed economy and its three sectors',
    'A system that depends on both markets and government. The private sector works for profit under regulation; the public sector is set up by the State for welfare, not mainly for profit; in the combined sector, government and private enterprise join hands. Every real economy is mixed in some degree.',
    'A family-run mill, a State railway and a port owned jointly by a State corporation and a private firm are one of each.',
    'Taking the combined sector for the private sector.',
  ),
  card(
    21,
    'c7',
    'Merits and demerits of a mixed economy',
    'Merits: private incentive, competition and choice along with planning, greater equality, and laws against cut-throat competition. Demerits: excessive controls, higher taxes, inefficiency, corruption, delays, poor public-sector performance and the difficulty of balancing the sectors. Without strong government initiative it can drift towards capitalism.',
    'Too many licences slow down private firms, while State firms make losses; both are demerits of a mixed economy.',
    'Calling a mixed economy a sure golden path, free of demerits.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  hints: string[];
  working: [string, string][];
  explanation: string;
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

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
    conventions: [],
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

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'A resource is scarce, in the sense used in economics, when',
    hints: ['Compare it with something.'],
    working: [['Meaning', 'Scarcity compares what is available with what is wanted.']],
    explanation: 'Scarcity is relative: a resource is scarce when the wants for it exceed what is available.',
    options: [
      'it is found only in poor countries',
      'its stock is fixed for all time',
      'the wants for it exceed the amount available',
      'its total amount is very small',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Took scarcity for poverty.', why: 'Rich countries also face scarcity.' },
      b: { mistake: 'Thought a scarce resource is fixed for all time.', why: 'A scarce resource can grow and still fall short of wants.' },
      d: { mistake: 'Took scarcity for a small quantity.', why: 'A large stock can be scarce if the wants for it are larger still.', key: true },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of these is not one of the four basic problems of an economy?',
    hints: ['The four cover goods, technique, sharing and the future.'],
    working: [['List', 'What to produce, how to produce, for whom to produce, and what provision to make for economic growth.']],
    explanation: 'The name given to a product has nothing to do with allocating scarce resources; the other three are basic problems.',
    options: [
      'How to produce?',
      'What provision is to be made for economic growth?',
      'For whom to produce?',
      'What name should be given to the goods produced?',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Did not count the choice of technique as a basic problem.', why: 'How to produce is one of the four.', key: true },
      b: { mistake: 'Thought only three basic problems exist.', why: 'Provision for growth is the fourth.' },
      c: { mistake: 'Did not count the sharing of output as a basic problem.', why: 'For whom to produce is one of the four.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Which of these is another name for a capitalist economy?',
    hints: ['The other name refers to the role of the market.'],
    working: [['Meaning', 'A capitalist economy is also called a free market or laissez-faire economy.']],
    explanation: 'Free market economy is another name for a capitalist economy.',
    options: ['Free market economy', 'Command economy', 'Centrally planned economy', 'Combined sector'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave a name of the socialist economy.', why: 'A command economy runs on a planner’s orders.', key: true },
      c: { mistake: 'Gave a name of the socialist economy.', why: 'A centrally planned economy is the socialist form.' },
      d: { mistake: 'Gave a part of a mixed economy.', why: 'The combined sector is one of the three sectors of a mixed economy.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'An economy produces at a point inside its production possibility curve. What does this show?',
    hints: ['Inside means less than the limit.'],
    working: [['Reasoning', 'On the curve resources are fully used. Inside it, some are idle or badly used.']],
    explanation: 'A point inside the curve shows that some resources are idle or badly used, so more of both goods could be made.',
    options: [
      'All resources are fully used',
      'Some resources are idle or badly used',
      'The combination cannot be reached',
      'Technology has improved',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Took a point inside the curve for a point on it.', why: 'Full use of resources puts the economy on the curve.' },
      c: { mistake: 'Took a point inside the curve for a point outside it.', why: 'It is the point outside the curve that cannot be reached.', key: true },
      d: { mistake: 'Took a point inside the curve for a shift.', why: 'Better technology shifts the curve out.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'In a capitalist economy, what decides how much of the output a household can get?',
    hints: ['Think of what lets a household buy.'],
    working: [['Reasoning', 'Goods go to those with buying capacity, and that depends on income.']],
    explanation: 'For whom to produce is settled by buying capacity, which depends on the household’s income from work and property.',
    options: [
      'A central authority’s list of needs',
      'The number of people in the household',
      'The prices of goods alone, which are the same for every household',
      'Its buying capacity, which depends on its income',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Brought in a planner.', why: 'A capitalist economy has no central authority.', key: true },
      b: { mistake: 'Took need for buying capacity.', why: 'A large household with a low income can buy little.' },
      c: { mistake: 'Left out income.', why: 'Prices are the same for all, yet households buy different amounts because their incomes differ.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Which of these is correct about a consumer in a socialist economy?',
    hints: ['Think of the range of goods first, and of the choice within it next.'],
    working: [['Reasoning', 'Planned production limits the range of goods, but within that range the consumer can choose.']],
    explanation: 'Consumer choice is restricted by the plan, not removed: a consumer may choose freely within the planned range.',
    options: [
      'The consumer may choose freely within the range the plan provides.',
      'The consumer decides what the factories make.',
      'The consumer has no choice of any kind.',
      'The consumer can buy any good from any private firm.',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Carried consumer sovereignty over to socialism.', why: 'The planning authority decides what is made.' },
      c: { mistake: 'Took restricted choice for no choice.', why: 'Within the planned range the consumer is free to choose.', key: true },
      d: { mistake: 'Thought private firms supply most goods.', why: 'Only small units stay private.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'In a mixed economy, why does the government itself run some important industries?',
    hints: ['Think of what private profit may leave out.'],
    working: [['Reasoning', 'Private property and profit do not always serve the community, so the State runs selected industries and regulates the rest.']],
    explanation: 'The State steps in because private self-interest may leave the wider community’s interests unserved.',
    options: [
      'To end private property in the economy',
      'Because private profit may not serve the interests of the whole community',
      'To earn the largest possible profit',
      'Because markets have no role in such an economy',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Took a mixed economy for a socialist one.', why: 'A mixed economy keeps private property.' },
      c: { mistake: 'Gave the public sector a private aim.', why: 'The public sector is not primarily profit-oriented.', key: true },
      d: { mistake: 'Forgot the market half of a mixed economy.', why: 'A mixed economy depends on both markets and government.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Waste on advertisement and sales promotion is a criticism of which system?',
    hints: ['Which system has rival sellers?'],
    working: [['Reasoning', 'Advertising comes from rivalry among sellers, which is absent under socialism.']],
    explanation: 'Heavy spending on advertisement is a demerit of capitalism; socialism avoids it because competition is absent.',
    options: ['Capitalism', 'Socialism', 'Only a command economy', 'None of the systems, since advertising costs nothing'],
    answer: 'a',
    errors: {
      b: { mistake: 'Reversed the two systems.', why: 'With no competition, a socialist economy has no such waste.', key: true },
      c: { mistake: 'Took a command economy for a separate case.', why: 'A command economy is the socialist one, and it has no rival sellers.' },
      d: { mistake: 'Thought advertising uses no resources.', why: 'It uses productive resources that could be used elsewhere.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'A country doubles its output of machines and cuts its output of consumer goods for some years. Which basic problems is this choice answering?',
    hints: ['Two questions: which goods, and what about the future?'],
    working: [['Reasoning', 'Choosing between machines and consumer goods settles what to produce. Giving up consumption for capital goods is also a provision for growth.']],
    explanation: 'The choice settles what to produce, and by giving up current consumption it makes provision for growth.',
    options: [
      'How to produce, because machines are being used',
      'For whom to produce, because consumers get less',
      'What to produce, and the provision for economic growth',
      'None, because the output of machines is not a basic problem',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Took making machines for using machines.', why: 'How to produce concerns the technique for a given good, not which goods are made.', key: true },
      b: { mistake: 'Took a lower total of consumer goods for a change in shares.', why: 'Nothing here says how the output is shared among people.' },
      d: { mistake: 'Thought capital goods lie outside the basic problems.', why: 'They are among the goods society must decide to make.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'Country X gives up more consumer goods now to make more capital goods. Country Y does the opposite. Both start on the same curve. What should happen to their curves over time?',
    hints: ['Capital goods add to the country’s resources.'],
    working: [['Reasoning', 'More capital goods add more to productive capacity, so X’s curve moves out further than Y’s.']],
    explanation: 'A larger output of capital goods raises future capacity, so X’s curve shifts out further.',
    options: [
      'X’s curve should shift out further than Y’s.',
      'Y’s curve should shift out further than X’s.',
      'Both curves should stay where they are, because resources are fully used.',
      'X’s curve should shift inward, because consumption has fallen.',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Thought consumption today raises capacity.', why: 'Consumer goods are used up; capital goods add to capacity.', key: true },
      c: { mistake: 'Thought a fully used economy cannot grow.', why: 'Investment adds to resources, so the curve can move out.' },
      d: { mistake: 'Took lower consumption for a loss of resources.', why: 'No resource is lost; resources have moved to capital goods.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one valley, four questions'),
  cardsLevel(T, 2, 'Cards: problems and systems'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E02.scarcity-term', 'E02.basic-problem', 'E02.ppc-term', 'E02.capitalist-or-socialist', 'E02.price-term', 'E02.mixed-economy-sector', 'E02.tf-scarcity'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Scarcity, the curve and prices', 10, 0.7, {
    templateIds: ['E02.scarcity-statements', 'E02.opportunity-cost', 'E02.market-answers', 'E02.tf-price-mechanism'],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'The three systems', 10, 0.7, {
    templateIds: ['E02.socialist-statements', 'E02.mixed-statements', 'E02.merit-or-demerit'],
    handwrittenIds: hwIds(6, 7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder questions', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Scarcity', definition: 'Resources being limited relative to the wants for them.' },
  { term: 'Central economic problem', definition: 'The scarcity of resources relative to wants, which every society must deal with.' },
  { term: 'Economic system', definition: 'The sum of the arrangements through which a society produces and distributes goods and services.' },
  { term: 'Labour-intensive technique', definition: 'A method of production that uses relatively more labour.' },
  { term: 'Capital-intensive technique', definition: 'A method of production that uses relatively more machines and capital.' },
  { term: 'Production possibility curve', definition: 'The largest combinations of two goods an economy can make with all its resources fully used and its technology given.' },
  { term: 'Opportunity cost', definition: 'The next best alternative given up; between two goods, the amount of one given up to make one more unit of the other.' },
  { term: 'Price mechanism', definition: 'The working of market demand and supply, through which prices guide resources with no central authority.' },
  { term: 'Consumer sovereignty', definition: 'Buyers ultimately deciding, through their purchases, which goods are made and in what quantities.' },
  { term: 'Laissez-faire', definition: 'Leaving economic decisions to individuals and markets, with the government keeping out.' },
  { term: 'Command economy', definition: 'Another name for a socialist or centrally planned economy.' },
  { term: 'Administered prices', definition: 'Prices set by a central authority on socio-economic grounds, not by market forces.' },
  { term: 'Combined sector', definition: 'The sector of a mixed economy in which government and private enterprise join hands.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U1',
    unitTitle: 'Nature and Scope of Business Economics',
    title: 'Basic problems and price mechanism',
    summary:
      'Scarcity and choice, the four basic problems of an economy, the production possibility curve and opportunity cost, the capitalist, socialist and mixed economies with their merits and demerits, and how the price mechanism answers the basic problems.',
    order: 2,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
