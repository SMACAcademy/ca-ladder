/**
 * E13 National income accounting: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Paper 4 conventions: net indirect taxes = indirect taxes − subsidies; net
 * factor income from abroad = received − paid; national income = NNP at factor cost; the GDP
 * deflator is 100 in the base year. Measurement in India is taught as a mechanism; no official
 * figure (base year, growth rate) is printed.
 */
import { formatRupees } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E13';
const HW = 'hw';

/** '₹ 1,20,000 crore' */
const cr = (n: number) => `${formatRupees(n)} crore`;
/** '₹ 350' */
const r = (n: number) => formatRupees(n);

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'GDP, GNP, NDP and NNP at each price basis',
    oneLiner: 'Add net factor income from abroad for national, subtract depreciation for net, subtract net indirect taxes for factor cost.',
    links: ['c2', 'c5', 'c8'],
  },
  {
    id: 'c2',
    title: 'Personal and disposable income',
    oneLiner: 'Personal income = national income − income earned but not received + transfers; disposable income = personal income − personal direct taxes.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c3',
    title: 'Value-added (product) method',
    oneLiner: 'Value added = value of output − intermediate consumption; adding value added, not sales, avoids double counting.',
    links: ['c4', 'c5', 'c6'],
  },
  {
    id: 'c4',
    title: 'Income method',
    oneLiner: 'Compensation of employees + operating surplus (rent, interest, profit) + mixed income = NDP at factor cost.',
    links: ['c1', 'c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Expenditure method',
    oneLiner: 'Private and government final consumption + gross domestic capital formation + exports − imports = GDP at market prices.',
    links: ['c1', 'c3', 'c4'],
  },
  {
    id: 'c6',
    title: 'What national income counts',
    oneLiner: 'Only goods and services produced in the year: no transfers, second-hand goods or financial assets; imputed rent and own-use output are in.',
    links: ['c3', 'c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Real and nominal GDP, the deflator',
    oneLiner: 'Real GDP = nominal GDP ÷ deflator × 100; the deflator = nominal ÷ real × 100 and is 100 in the base year.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c8',
    title: 'Measuring national income in India',
    oneLiner: 'The National Statistical Office estimates value added by industry at basic prices for each financial year, at current and base-year prices.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c9',
    title: 'GDP, welfare and the limits of measurement',
    oneLiner: 'GDP ignores distribution, unpaid work, leisure and harm such as pollution, and is hard to measure where records and markets are missing.',
    links: ['c6', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: one shirt passing through four producers. */
const STORY = [
  { who: 'Cotton farmer', sells: 'raw cotton to a spinner', price: 200, bought: 0 },
  { who: 'Spinner', sells: 'yarn to a weaver', price: 350, bought: 200 },
  { who: 'Weaver', sells: 'cloth to a tailor', price: 600, bought: 350 },
  { who: 'Tailor', sells: 'the shirt to Rekha', price: 900, bought: 600 },
];
const storySales = STORY.reduce((s, x) => s + x.price, 0);
const storyAdded = STORY.reduce((s, x) => s + x.price - x.bought, 0);

/** A ladder from GDP at market prices down to national income, with the step at each rung. */
function ladderDiagram(): string {
  const rungs = ['GDP at market prices', 'GNP at market prices', 'NNP at market prices', 'NNP at factor cost = national income'];
  const steps = ['+ net factor income from abroad', '− depreciation', '− net indirect taxes'];
  const parts: string[] = [];
  rungs.forEach((label, i) => {
    const y = 14 + i * 64;
    parts.push(`<rect x="20" y="${y}" width="300" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/>`);
    parts.push(`<text x="170" y="${y + 20}" text-anchor="middle">${label}</text>`);
    const step = steps[i];
    if (step !== undefined) {
      parts.push(`<line x1="40" y1="${y + 30}" x2="40" y2="${y + 62}" stroke="currentColor" stroke-width="1.5"/>`);
      parts.push(`<path d="M35 ${y + 56} L40 ${y + 63} L45 ${y + 56}" fill="none" stroke="currentColor" stroke-width="1.5"/>`);
      parts.push(`<text x="54" y="${y + 51}">${step}</text>`);
    }
  });
  return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 250">', '<g fill="currentColor" font-size="13">', ...parts, '</g>', '</svg>'].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E13:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `An economy’s GDP at market prices is ${cr(50000)}. Depreciation is ${cr(4000)}, indirect taxes are ${cr(6000)} and subsidies are ${cr(1000)}. What is the net domestic product at factor cost?`,
    },
    conventions: ['All figures are for one year.', 'Net indirect taxes = indirect taxes − subsidies.'],
    hints: ['Subtract depreciation for net, and net indirect taxes for factor cost.'],
    working: [
      { title: 'Net indirect taxes', text: `${cr(6000)} − ${cr(1000)} = ${cr(5000)}` },
      { title: 'NDP at factor cost', text: `${cr(50000)} − ${cr(4000)} − ${cr(5000)} = ${cr(41000)}` },
    ],
    explanation: `Taking depreciation and net indirect taxes out of GDP at market prices leaves ${cr(41000)}.`,
    options: [
      { id: 'a', text: cr(51000) },
      { id: 'b', text: cr(45000) },
      { id: 'c', text: cr(41000) },
      { id: 'd', text: cr(39000) },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Added net indirect taxes instead of subtracting them.', why: 'Factor cost is what producers receive: market price less indirect taxes plus subsidies.', key: true },
      { value: 'b', mistake: 'Left depreciation in.', why: 'That is GDP at factor cost; net product needs depreciation deducted.' },
      { value: 'd', mistake: 'Subtracted the subsidies as well as the indirect taxes.', why: 'Subsidies are added back on the way to factor cost.' },
    ],
  },
  {
    id: 'lesson:E13:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `An economy’s nominal GDP is ${cr(132000)} and its GDP deflator is 120. What is its real GDP?` },
    conventions: ['The GDP deflator is 100 in the base year.'],
    hints: ['Real GDP = nominal GDP ÷ deflator × 100.'],
    working: [{ title: 'Real GDP', text: `${cr(132000)} ÷ 120 × 100 = ${cr(110000)}` }],
    explanation: `Prices are 20% above the base year, so output at base-year prices is ${cr(110000)}.`,
    options: [
      { id: 'a', text: cr(110000) },
      { id: 'b', text: cr(158400) },
      { id: 'c', text: cr(105600) },
      { id: 'd', text: cr(132000) },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Multiplied by the deflator instead of dividing.', why: 'Deflating removes the price rise, so nominal GDP is divided by the deflator ÷ 100.', key: true },
      { value: 'c', mistake: 'Took 20% off nominal GDP.', why: 'The 20% rise is measured on base-year prices, so nominal GDP is divided by 1.2, not reduced by 20%.' },
      { value: 'd', mistake: 'Took nominal GDP as real GDP.', why: 'Nominal GDP includes the rise in prices since the base year.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One shirt, four producers**',
      `Rekha buys a shirt for ${r(900)}. Behind it, a cotton farmer sold raw cotton to a spinner for ${r(200)}, the spinner sold yarn to a weaver for ${r(350)}, and the weaver sold cloth to a tailor for ${r(600)}.`,
      '',
      `If a statistician added up every sale, the total would be ${r(storySales)}. But the cotton has been counted four times: once on its own, and again inside the yarn, the cloth and the shirt.`,
      '',
      `Counting only what each producer adds to the goods it buys gives ${r(storyAdded)}, the price of the shirt. That is the shirt’s true contribution to the country’s output, and it is how national income is built up.`,
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Value added along the shirt’s journey',
      head: ['Producer', 'Sells', 'Bought from others', 'Value added'],
      rows: [
        ...STORY.map((s) => [`${s.who}: ${s.sells}`, r(s.price), s.bought === 0 ? '—' : r(s.bought), r(s.price - s.bought)]),
        ['Total', r(storySales), '—', r(storyAdded)],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why three methods give one answer**',
      'Every rupee of value added is paid out to someone as wages, rent, interest, profit or mixed income, and every final good is bought by someone: a household, the government, a firm adding to its capital, or a buyer abroad.',
      'So adding up value added (the product method), the factor incomes it pays (the income method) and the final spending on it (the expenditure method) measure the same flow from three sides: the production, distribution and disposition phases of the circular flow of income. In practice each checks the others, and India mixes them: farm output by the product method, small-scale industry by the income method, construction by the expenditure method.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **GDP at market prices**: the market value of all final goods and services produced within the domestic territory in a year.',
      '• **Domestic to national**: add net factor income from abroad (NFIA = received from abroad − paid to abroad). GNP = GDP + NFIA.',
      '• **Gross to net**: subtract depreciation (consumption of fixed capital). NDP = GDP − depreciation.',
      '• **Market prices to factor cost**: subtract net indirect taxes (indirect taxes − subsidies). **Basic prices** sit between: factor cost + production taxes − production subsidies; adding product taxes and taking out product subsidies then gives market prices.',
      '• **National income** = NNP at factor cost = GDP at market prices + NFIA − depreciation − net indirect taxes.',
      '• **Personal income** = national income − corporation tax − undistributed profits − social security contributions + transfer payments (where net interest paid by households to firms and government is given, it is deducted too). **Personal disposable income** = personal income − personal direct taxes and other compulsory payments to government.',
      '• **Product method**: value added = value of output (sales + change in stock) − intermediate consumption. **Income method**: compensation of employees + rent + interest + profit + mixed income = NDP at factor cost. **Expenditure method**: private and government final consumption + gross domestic capital formation + exports − imports = GDP at market prices.',
      '• **Left out**: transfer payments, second-hand goods (only the dealer’s commission counts), shares and bonds, unpaid household work, capital gains. **Counted**: imputed rent of owner-occupied houses, goods produced for own use, pay in kind.',
      '• **Real GDP** = nominal GDP ÷ GDP deflator × 100, with the deflator at 100 in the base year. **Per capita income** = GDP (or national income) ÷ population.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: ladderDiagram(),
    alt: 'A ladder of four boxes from top to bottom: GDP at market prices; plus net factor income from abroad gives GNP at market prices; minus depreciation gives NNP at market prices; minus net indirect taxes gives NNP at factor cost, which is national income.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: three methods, one economy',
    steps: [
      {
        title: 'The facts',
        md: `An economy’s private final consumption is ${cr(6000)}, government final consumption ${cr(1500)}, gross domestic capital formation ${cr(2200)}, exports ${cr(900)} and imports ${cr(1100)}. Depreciation is ${cr(700)}, indirect taxes ${cr(1000)}, subsidies ${cr(200)}. Compensation of employees is ${cr(4200)}, rent ${cr(600)}, interest ${cr(700)}, profit ${cr(1300)} and mixed income ${cr(1200)}. Net factor income from abroad is −${cr(150)}.`,
      },
      { title: 'Expenditure method', md: `GDP at market prices = ${cr(6000)} + ${cr(1500)} + ${cr(2200)} + ${cr(900)} − ${cr(1100)} = ${cr(9500)}.` },
      { title: 'To NDP at factor cost', md: `${cr(9500)} − ${cr(700)} − (${cr(1000)} − ${cr(200)}) = ${cr(8000)}.` },
      { title: 'Income method agrees', md: `${cr(4200)} + ${cr(600)} + ${cr(700)} + ${cr(1300)} + ${cr(1200)} = ${cr(8000)}, the same NDP at factor cost.` },
      { title: 'National income', md: `${cr(8000)} − ${cr(150)} = ${cr(7850)}: residents earn less abroad than non-residents earn here.` },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why GDP is not a measure of welfare**',
      'GDP adds up the market value of output. It does not ask who gets the income, whether the output is schools or weapons, how much leisure was given up, or what harm, such as pollution, came with it. Unpaid work at home, which adds a great deal to welfare, is left out altogether.',
      'GDP per head allows for population, but even it says nothing about how income is shared.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E13.card-${String(n).padStart(2, '0')}`,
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
    'GDP or GNP?',
    'GDP counts production within the domestic territory, whoever produces it. GNP counts production by the normal residents, wherever they are: GNP = GDP + net factor income from abroad.',
    `GDP of ${cr(200000)}, factor income received from abroad ${cr(3000)}, paid to abroad ${cr(5000)}: GNP = ${cr(200000)} − ${cr(2000)} = ${cr(198000)}.`,
    'Adding factor income paid to abroad instead of subtracting it.',
  ),
  card(
    2,
    'c1',
    'Gross or net?',
    'Net = gross − depreciation (consumption of fixed capital): the part of output used up replacing worn-out machines and buildings.',
    `GDP of ${cr(200000)} with depreciation of ${cr(18000)} gives NDP of ${cr(182000)}.`,
    'Leaving depreciation in a figure that is meant to be net.',
  ),
  card(
    3,
    'c1',
    'Market prices or factor cost?',
    'Factor cost = market prices − net indirect taxes, where net indirect taxes = indirect taxes − subsidies. Market prices include taxes paid by buyers; factor cost is what producers receive.',
    `NDP at market prices ${cr(182000)}, indirect taxes ${cr(22000)}, subsidies ${cr(4000)}: NDP at factor cost = ${cr(164000)}.`,
    'Adding net indirect taxes, or subtracting subsidies along with taxes.',
  ),
  card(
    4,
    'c1',
    'Basic prices',
    'GVA at basic prices = GVA at factor cost + production taxes − production subsidies. GDP at market prices = GVA at basic prices + product taxes − product subsidies.',
    `GVA at factor cost ${cr(150000)}, production taxes ${cr(3000)}, production subsidies ${cr(1000)}: GVA at basic prices = ${cr(152000)}.`,
    'Putting product taxes such as GST into basic prices.',
  ),
  card(
    5,
    'c1',
    'National income in one line',
    'National income = NNP at factor cost = GDP at market prices + net factor income from abroad − depreciation − net indirect taxes.',
    `GDP ${cr(100000)}, NFIA −${cr(800)}, depreciation ${cr(9000)}, net indirect taxes ${cr(7500)}: national income = ${cr(82700)}.`,
    'Mixing up the sign of one of the three adjustments.',
  ),
  card(
    6,
    'c2',
    'Personal income',
    'Personal income = national income − corporation tax − undistributed profits − social security contributions + transfer payments received by households. Where net interest paid by households to firms and government is given, it is deducted as well: income earned but not received comes out, income received but not earned goes in.',
    `National income ${cr(80000)}, corporation tax ${cr(4000)}, undistributed profits ${cr(3000)}, social security contributions ${cr(2000)}, transfers ${cr(5000)}: personal income = ${cr(76000)}.`,
    'Subtracting transfer payments, or leaving profits kept by companies in.',
  ),
  card(
    7,
    'c2',
    'Personal disposable income',
    'Personal disposable income = personal income − personal direct taxes. Households divide it between consumption and saving.',
    `Personal income ${cr(76000)} and personal income tax ${cr(6000)} give disposable income of ${cr(70000)}.`,
    'Deducting corporation tax again, or deducting indirect taxes.',
  ),
  card(
    8,
    'c3',
    'Value added and double counting',
    'Value added = value of output − intermediate consumption, with value of output = sales + change in stock. Adding up sales counts each input again at every stage.',
    `A mill sells yarn for ${r(350)} made from cotton bought for ${r(200)}: its value added is ${r(150)}, not ${r(350)}.`,
    'Taking the value of output, or total sales, as value added.',
  ),
  card(
    9,
    'c4',
    'Income method',
    'NDP at factor cost = compensation of employees + operating surplus (rent + interest + profit) + mixed income of the self-employed. Profit = dividends + corporation tax + undistributed profits.',
    `Compensation ${cr(4200)}, rent ${cr(600)}, interest ${cr(700)}, profit ${cr(1300)}, mixed income ${cr(1200)}: NDP at factor cost = ${cr(8000)}.`,
    'Adding transfer payments such as pensions or scholarships.',
  ),
  card(
    10,
    'c5',
    'Expenditure method',
    'GDP at market prices = private final consumption + government final consumption + gross domestic capital formation (fixed capital + change in stocks) + exports − imports.',
    `${cr(6000)} + ${cr(1500)} + ${cr(2200)} + ${cr(900)} − ${cr(1100)} = ${cr(9500)}.`,
    'Adding imports, or counting government transfer payments as government consumption.',
  ),
  card(
    11,
    'c6',
    'Left out of national income',
    'Transfer payments, purchases of second-hand goods, purchases of shares and bonds, capital gains, windfalls and unpaid household work produce nothing in the year, so they are left out.',
    `An old-age pension of ${r(3000)} a month and the ${r(400000)} paid for a second-hand car are both left out.`,
    'Counting a pension or a resale because money changed hands.',
  ),
  card(
    12,
    'c6',
    'Counted although nothing is sold',
    'Imputed rent of owner-occupied houses, goods produced for own use (such as a farmer’s grain kept at home) and pay in kind are counted at their estimated value.',
    `A family living in its own house that would rent for ${r(15000)} a month adds ${r(180000)} a year of housing service.`,
    'Leaving out imputed rent because no rent is paid.',
  ),
  card(
    13,
    'c7',
    'Real GDP and the deflator',
    'Real GDP = nominal GDP ÷ deflator × 100; deflator = nominal GDP ÷ real GDP × 100. The deflator is 100 in the base year; 125 means prices are 25% above the base year.',
    `Nominal GDP ${cr(132000)} with a deflator of 120 gives real GDP of ${cr(110000)}.`,
    'Multiplying by the deflator, or reading 125 as a 125% rise.',
  ),
  card(
    14,
    'c8',
    'Measuring national income in India',
    'The National Statistical Office (formerly the Central Statistical Organisation) of the Ministry of Statistics and Programme Implementation estimates value added by industry at basic prices for each financial year (April to March), at current prices and at the constant prices of a base year that is revised from time to time. No single method covers every sector: farm output is measured by the product method, small-scale industry by the income method and construction by the expenditure method.',
    `If industry GVA at basic prices totals ${cr(250000)} and product taxes less product subsidies are ${cr(25000)}, GDP at market prices is ${cr(275000)}.`,
    'Thinking the Reserve Bank compiles the accounts, or that they follow the calendar year.',
  ),
  card(
    15,
    'c9',
    'GDP and welfare',
    'A rise in GDP need not raise welfare: GDP ignores how income is shared, the kind of output, unpaid and volunteer work, leisure, quality improvements, hidden output, harm such as pollution and crime, and spending that only stops things getting worse (more police after a rise in crime). GDP per head allows for population only.',
    `GDP rising from ${cr(100000)} to ${cr(103000)} while the population grows 4% means income per head falls.`,
    'Treating any rise in GDP as a rise in the standard of living.',
  ),
  card(
    16,
    'c9',
    'Why national income is hard to measure',
    'Conceptual problems (no agreed definition, telling final from intermediate goods, transfer payments, services of durable goods, valuing new goods and government services) and practical ones (poor data, non-monetised output, production for own use, unrecorded incomes, weak occupational classification, estimating depreciation) all make the estimates uncertain.',
    `A farmer who eats grain worth ${r(20000)} instead of selling it leaves no market record, so its value has to be imputed.`,
    'Assuming the published figure is an exact count.',
  ),
  card(
    17,
    'c2',
    'Per capita income and the disposable aggregates',
    'Per capita income = GDP (or national income) ÷ population, a rough guide to living standards. Net national disposable income = net national income + other net current transfers from the rest of the world; gross national disposable income adds back consumption of fixed capital. Private income = factor income from NDP accruing to the private sector + NFIA + interest on national debt + current transfers from government + other net transfers from abroad.',
    `National income ${cr(220000)} and a population of 20 crore give per capita income of ${r(11000)}.`,
    'Treating per capita income as a measure of how income is shared.',
  ),
  card(
    18,
    'c8',
    'State income and regional accounts',
    'State income, or net state domestic product (NSDP), is the value of goods and services produced in a state in a year, without duplication; per capita state income = NSDP ÷ mid-year population. State Directorates of Economics and Statistics prepare the estimates with advice from the centre. Railways, communications, banking and insurance and central administration are supra-regional: estimated for the country and allocated to the states.',
    `A state with NSDP of ${cr(600000)} and a mid-year population of 4 crore has per capita income of ${r(150000)}.`,
    'Letting every state count a national railway’s output in full.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  conventions: string[];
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

const YEAR = 'All figures are for one year.';
const NIT = 'Net indirect taxes = indirect taxes − subsidies.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which of these links gross national product to gross domestic product correctly?',
    conventions: [],
    hints: ['National figures add what residents earn abroad and take out what non-residents earn here.'],
    working: [['Link', 'GNP = GDP + (factor income received from abroad − factor income paid to abroad).']],
    explanation: 'GNP adds net factor income from abroad to GDP.',
    options: ['GNP = GDP − net factor income from abroad', 'GNP = GDP − depreciation', 'GNP = GDP + net factor income from abroad', 'GNP = GDP − net indirect taxes'],
    answer: 'c',
    errors: {
      a: { mistake: 'Applied net factor income from abroad with the wrong sign.', why: 'Income residents earn abroad raises national product above domestic product.', key: true },
      b: { mistake: 'Gave the link to net domestic product.', why: 'Depreciation separates gross from net, not domestic from national.' },
      d: { mistake: 'Gave the link to GDP at factor cost.', why: 'Net indirect taxes separate market prices from factor cost.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c1',
    difficulty: 'easy',
    text: `An economy’s GNP at market prices is ${cr(80000)}. Depreciation is ${cr(6000)}, indirect taxes ${cr(9000)} and subsidies ${cr(2000)}. What is its national income?`,
    conventions: [YEAR, NIT, 'National income means net national product at factor cost.'],
    hints: ['Subtract depreciation, then net indirect taxes.'],
    working: [
      ['Net indirect taxes', `${cr(9000)} − ${cr(2000)} = ${cr(7000)}`],
      ['National income', `${cr(80000)} − ${cr(6000)} − ${cr(7000)} = ${cr(67000)}`],
    ],
    explanation: `National income is GNP at market prices less depreciation and net indirect taxes: ${cr(67000)}.`,
    options: [cr(81000), cr(67000), cr(73000), cr(63000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Added net indirect taxes instead of subtracting them.', why: 'National income is at factor cost, so net indirect taxes are removed.', key: true },
      c: { mistake: 'Left depreciation in.', why: 'That is GNP at factor cost; national income is net.' },
      d: { mistake: 'Subtracted the subsidies as well as the indirect taxes.', why: 'Subsidies are added back on the way to factor cost.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'easy',
    text: `National income is ${cr(60000)}. Corporation tax is ${cr(3000)}, undistributed profits ${cr(2500)}, social security contributions ${cr(1500)} and transfer payments received by households ${cr(4000)}. What is personal income?`,
    conventions: [YEAR, 'Personal income = national income − corporation tax − undistributed profits − social security contributions + transfer payments received by households.'],
    hints: ['Take out income earned but not received; add income received but not earned.'],
    working: [['Personal income', `${cr(60000)} − ${cr(3000)} − ${cr(2500)} − ${cr(1500)} + ${cr(4000)} = ${cr(57000)}`]],
    explanation: `Households receive ${cr(57000)}: national income less what stays with companies or goes to social security, plus transfers.`,
    options: [cr(53000), cr(60000), cr(49000), cr(57000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Left out the transfer payments.', why: 'Transfers are received by households, so they are part of personal income.' },
      b: { mistake: 'Did not deduct corporation tax.', why: 'Corporation tax is earned within profits but paid to the government.' },
      c: { mistake: 'Subtracted the transfer payments instead of adding them.', why: 'Transfers are not part of national income but households do receive them.', key: true },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'easy',
    text: `Narmada Steel Rolling’s sales for the year are ${r(500)} lakh and its stock rose by ${r(40)} lakh. It bought raw materials for ${r(220)} lakh and power and fuel for ${r(30)} lakh, all used up in the year. What is its gross value added at market prices?`,
    conventions: ['All figures are in ₹ lakh.', 'Value of output = sales + change in stock; gross value added = value of output − intermediate consumption.'],
    hints: ['Find the value of output first.', 'Deduct the inputs bought from other firms.'],
    working: [
      ['Value of output', `${r(500)} + ${r(40)} = ${r(540)} lakh`],
      ['Gross value added', `${r(540)} − ${r(220)} − ${r(30)} = ${r(290)} lakh`],
    ],
    explanation: `The firm adds ${r(290)} lakh to the inputs it buys.`,
    options: [`${r(290)} lakh`, `${r(540)} lakh`, `${r(250)} lakh`, `${r(320)} lakh`],
    answer: 'a',
    errors: {
      b: { mistake: 'Took the value of output as value added.', why: 'Raw materials and power were produced by other firms; counting them again is double counting.', key: true },
      c: { mistake: 'Ignored the rise in stock.', why: 'Goods produced but not yet sold are part of this year’s output.' },
      d: { mistake: 'Did not deduct power and fuel.', why: 'Power and fuel are intermediate inputs just like raw materials.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `An economy’s private final consumption is ${cr(70000)}, government final consumption ${cr(15000)}, gross fixed capital formation ${cr(25000)}, change in stocks ${cr(2000)}, exports ${cr(12000)} and imports ${cr(14000)}. Depreciation is ${cr(9000)} and net indirect taxes are ${cr(8000)}. What is the net domestic product at factor cost?`,
    conventions: [YEAR],
    hints: ['Add final spending to get GDP at market prices.', 'Then subtract depreciation and net indirect taxes.'],
    working: [
      ['GDP at market prices', `${cr(70000)} + ${cr(15000)} + ${cr(25000)} + ${cr(2000)} + ${cr(12000)} − ${cr(14000)} = ${cr(110000)}`],
      ['NDP at factor cost', `${cr(110000)} − ${cr(9000)} − ${cr(8000)} = ${cr(93000)}`],
    ],
    explanation: `Final spending is ${cr(110000)}; without depreciation and net indirect taxes, NDP at factor cost is ${cr(93000)}.`,
    options: [cr(121000), cr(102000), cr(109000), cr(93000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Added imports instead of subtracting them.', why: 'Spending on imports buys output produced abroad.' },
      b: { mistake: 'Left depreciation in.', why: 'Net product needs depreciation deducted.' },
      c: { mistake: 'Added net indirect taxes instead of subtracting them.', why: 'Spending is at market prices; factor cost removes net indirect taxes.', key: true },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'medium',
    text: `Compensation of employees is ${cr(40000)}, rent ${cr(5000)}, interest ${cr(6000)}, profit ${cr(14000)} and mixed income of the self-employed ${cr(20000)}. Old-age pensions paid by the government are ${cr(3000)}, and net factor income from abroad is −${cr(1000)}. What is the national income?`,
    conventions: [YEAR, 'National income means net national product at factor cost.'],
    hints: ['Add the factor incomes only.', 'Then add net factor income from abroad, minding its sign.'],
    working: [
      ['NDP at factor cost', `${cr(40000)} + ${cr(5000)} + ${cr(6000)} + ${cr(14000)} + ${cr(20000)} = ${cr(85000)}`],
      ['National income', `${cr(85000)} − ${cr(1000)} = ${cr(84000)}`],
    ],
    explanation: `Factor incomes give ${cr(85000)}; less ${cr(1000)} net paid abroad, national income is ${cr(84000)}. Pensions are transfers.`,
    options: [cr(87000), cr(84000), cr(86000), cr(64000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Counted the old-age pensions as income.', why: 'Pensions are transfer payments, not payment for any productive service.', key: true },
      c: { mistake: 'Applied net factor income from abroad with the wrong sign.', why: 'A negative net factor income reduces national income below domestic product.' },
      d: { mistake: 'Left out mixed income of the self-employed.', why: 'The self-employed earn factor income too.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Which of these is included in national income?',
    conventions: [],
    hints: ['Ask whether something was produced in the year.'],
    working: [['Test', 'Living in one’s own house is a housing service produced in the year, valued at the rent it would fetch.']],
    explanation: 'Imputed rent of owner-occupied houses is counted; the others produce nothing new in the year.',
    options: [
      'The price paid for a second-hand scooter',
      'The rent that owner-occupiers would pay for the houses they live in',
      'An old-age pension paid by the government',
      'Money spent by a household on buying shares',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Counted the resale of an old good.', why: 'The scooter was counted in the year it was made.', key: true },
      c: { mistake: 'Counted a transfer payment.', why: 'Nothing is produced in return for a pension.' },
      d: { mistake: 'Counted a financial transaction.', why: 'Buying shares transfers a claim and produces nothing.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: `Nominal GDP was ${cr(240000)} in 2024-25 with a GDP deflator of 120, and ${cr(275000)} in 2025-26 with a deflator of 125. By what percentage did real GDP grow in 2025-26?`,
    conventions: ['The GDP deflator is 100 in the base year.', 'Round the answer to two decimal places.'],
    hints: ['Deflate each year first.', 'Growth is measured against the earlier year.'],
    working: [
      ['Real GDP', `2024-25: ${cr(240000)} ÷ 120 × 100 = ${cr(200000)}; 2025-26: ${cr(275000)} ÷ 125 × 100 = ${cr(220000)}`],
      ['Growth', `(${cr(220000)} − ${cr(200000)}) ÷ ${cr(200000)} × 100 = 10.00%`],
    ],
    explanation: 'Output at base-year prices rose by 10.00%, though nominal GDP rose by 14.58%.',
    options: ['14.58%', '10.00%', '4.17%', '9.09%'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the growth of nominal GDP.', why: 'Nominal growth includes the rise in prices.', key: true },
      c: { mistake: 'Gave the rise in the deflator.', why: 'That is inflation, not growth of output.' },
      d: { mistake: 'Measured the change against the later year.', why: 'Growth is measured against the earlier year.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'In India’s national accounts, total gross value added at basic prices plus product taxes less product subsidies gives which aggregate?',
    conventions: [],
    hints: ['Product taxes and subsidies separate basic prices from market prices.'],
    working: [['Link', 'GDP at market prices = GVA at basic prices + product taxes − product subsidies.']],
    explanation: 'Adding product taxes and taking out product subsidies moves value added from basic prices to market prices, giving GDP at market prices.',
    options: ['GDP at factor cost', 'GNP at market prices', 'NDP at market prices', 'GDP at market prices'],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought adding product taxes leads to factor cost.', why: 'Factor cost is below basic prices; adding taxes moves towards market prices.', key: true },
      b: { mistake: 'Added a national adjustment that was not made.', why: 'No factor income from abroad was added, so the figure is still domestic.' },
      c: { mistake: 'Treated the figure as net.', why: 'No depreciation was deducted, so the figure is still gross.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'A country’s GDP rises by 5% in a year while its population rises by 6%. What happens to GDP per head?',
    conventions: ['Round the percentage to two decimal places.'],
    hints: ['GDP per head = GDP ÷ population.'],
    working: [['GDP per head', '1.05 ÷ 1.06 = 0.9906, a fall of 0.94%']],
    explanation: 'Output grew more slowly than the population, so each person’s share fell by 0.94%: a rise in GDP does not always mean people are better off.',
    options: ['It rises by 5.00%', 'It is unchanged', 'It falls by 0.94%', 'It rises by 11.00%'],
    answer: 'c',
    errors: {
      a: { mistake: 'Ignored the growth in population.', why: 'A figure per head divides GDP by the population.', key: true },
      b: { mistake: 'Thought the two changes cancel out.', why: 'Population grew faster than GDP, so the share per head fell.' },
      d: { mistake: 'Added the population growth.', why: 'More people share the same output, so population growth lowers income per head.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one shirt, four producers'),
  cardsLevel(T, 2, 'Cards: aggregates and methods'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E13.term-definition', 'E13.counted-in-national-income', 'E13.measurement-in-india', 'E13.tf-counted', 'E13.tf-welfare'],
    handwrittenIds: hwIds(1, 7, 9),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Aggregates and the three methods', 10, 0.7, {
    templateIds: [
      'E13.basic-prices',
      'E13.national-income-from-gdp',
      'E13.disposable-income-from-ni',
      'E13.income-method-ndp-fc',
      'E13.value-added-chain',
      'E13.expenditure-ndp-fc',
      'E13.tf-aggregates',
    ],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Prices, India and welfare', 10, 0.7, {
    templateIds: [
      'E13.gdp-deflator',
      'E13.real-growth-rate',
      'E13.gdp-from-industry-gva',
      'E13.gdp-and-welfare',
      'E13.measurement-difficulty',
      'E13.tf-real-nominal',
    ],
    handwrittenIds: hwIds(8, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['complex'],
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 8),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Gross domestic product (GDP)', definition: 'The market value of all final goods and services produced within the domestic territory of a country during a year.' },
  { term: 'Gross national product (GNP)', definition: 'GDP plus net factor income from abroad: the output of the country’s normal residents, at home or abroad.' },
  { term: 'Net factor income from abroad', definition: 'Factor income received by residents from abroad less factor income paid to non-residents.' },
  { term: 'Depreciation', definition: 'Consumption of fixed capital: the fall in the value of fixed assets through wear and tear and expected obsolescence in the year.' },
  { term: 'Net indirect taxes', definition: 'Indirect taxes less subsidies; the gap between market prices and factor cost.' },
  { term: 'Basic prices', definition: 'Factor cost plus production taxes less production subsidies; market prices add product taxes and take out product subsidies.' },
  { term: 'National income', definition: 'Net national product at factor cost.' },
  { term: 'Personal income', definition: 'Income actually received by households, transfers included, before personal direct taxes.' },
  { term: 'Personal disposable income', definition: 'Personal income less personal direct taxes; what households can spend or save.' },
  { term: 'Value added', definition: 'Value of output less intermediate consumption.' },
  { term: 'Intermediate consumption', definition: 'Goods and services used up as inputs in producing other goods and services in the year.' },
  { term: 'Mixed income', definition: 'Income of the self-employed, in which the returns to labour, land and capital cannot be separated.' },
  { term: 'Transfer payment', definition: 'A payment received without any good or service given in return, such as a pension or scholarship.' },
  { term: 'GDP deflator', definition: 'Nominal GDP ÷ real GDP × 100; a price index with the base year at 100.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U6',
    unitTitle: 'Determination of National Income',
    title: 'National income accounting',
    summary:
      'The national accounts aggregates (GDP, GNP, NDP and NNP at market prices, factor cost and basic prices), national, personal and disposable income, the product, income and expenditure methods, real and nominal GDP and the deflator, how India measures its national income, and what GDP does not tell us about welfare.',
    order: 13,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
