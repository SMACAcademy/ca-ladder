/**
 * E23 Indian economy: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). The lesson walks through the eras in order, then the three sectors. Historic dates and
 * figures are literal. Current shares and ranks come only from `FIGURES`, read through `fact()` and
 * printed with their dates; other present-day figures are left out because they would go stale.
 */
import { FIGURES as F } from '@/generators/E/E23.shared';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E23';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Early economy and ancient thought',
    oneLiner: 'A prosperous early economy of villages, cities and skilled crafts, and the Arthashastra of Kautilya on statecraft and material well-being.',
    links: ['c2'],
  },
  {
    id: 'c2',
    title: 'The colonial impact',
    oneLiner: 'Discriminatory tariffs and machine-made imports ruined crafts, people crowded on to the land, and modern industry stayed narrow.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Planning after independence',
    oneLiner: 'A mixed economy under state direction: the Planning Commission, the Industrial Policy Resolutions of 1948 and 1956, heavy industry and modest growth.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Green revolution and the control era',
    oneLiner: 'Technology transformed farming after the droughts of the 1960s, while licensing, nationalisation and the MRTP Act tightened control and growth slumped.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Early liberalisation of the 1980s',
    oneLiner: 'Piecemeal reforms in industry, trade and taxation lifted growth and built confidence in markets, though the main controls remained.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'The crisis of 1991 and its aims',
    oneLiner: 'Deficits, debt, an oil shock and vanishing reserves forced reform, with two aims: a market-oriented economy and macroeconomic stabilisation.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'The reform measures',
    oneLiner: 'Fiscal, monetary and banking, capital market, industrial and trade reforms: liberalisation, privatisation and globalisation in practice.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'The record and NITI Aayog',
    oneLiner: 'Strong growth and integration with the world, continuing fiscal limits, and a think tank in place of the Planning Commission from 2015.',
    links: ['c7', 'c9'],
  },
  {
    id: 'c9',
    title: 'The three sectors today',
    oneLiner: 'Agriculture remains the largest livelihood, industry is pushed by many schemes, and services lead output after bypassing the usual industrial stage.',
    links: ['c8'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E23:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Under British rule, what happened to the nature of India’s foreign trade?' },
    conventions: [],
    hints: ['Think of what Britain’s new factories needed.'],
    working: [{ title: 'Reason', text: 'British mills wanted raw materials and buyers, so India came to send out raw materials and take in finished goods.' }],
    explanation: 'India’s trade was virtually reversed: from an exporter of manufactures to an exporter of raw materials.',
    options: [
      { id: 'a', text: 'India went from exporting raw materials to exporting manufactures.' },
      { id: 'b', text: 'India went from exporting manufactures to exporting raw materials.' },
      { id: 'c', text: 'India stopped all foreign trade.' },
      { id: 'd', text: 'India’s pattern of trade stayed as it was.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Reversed the direction of the change.', why: 'India was known for its manufactures before British rule, and it lost that place.', key: true },
      { value: 'c', mistake: 'Thought trade ended.', why: 'Trade went on, in a pattern that served Britain.' },
      { value: 'd', mistake: 'Missed the reversal.', why: 'The change in the pattern of trade is the central fact of the period.' },
    ],
  },
  {
    id: 'lesson:E23:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'A policy maker in 1991 asks what must be done first, this year, to stop the reserves from running out. Which step fits?' },
    conventions: [],
    hints: ['This year means a short-term measure.'],
    working: [{ title: 'Sort it', text: 'Cutting the deficit and excess demand acts quickly. The other three take years to bear fruit.' }],
    explanation: 'Stabilisation comes first: reducing the fiscal deficit eases excess demand and the pressure on the balance of payments.',
    options: [
      { id: 'a', text: 'Open new private banks' },
      { id: 'b', text: 'Reduce tariffs in phases over many years' },
      { id: 'c', text: 'Sell part of the state’s shares over the next decade' },
      { id: 'd', text: 'Cut the fiscal deficit' },
    ],
    answer: 'd',
    errors: [
      { value: 'b', mistake: 'Picked a long-term structural reform.', why: 'Phased tariff cuts continue for years and do not stop a crisis this year.', key: true },
      { value: 'a', mistake: 'Picked a long-term structural reform.', why: 'New banks raise competition over time.' },
      { value: 'c', mistake: 'Picked a slow step.', why: 'The step is spread over a decade, so it does not meet the need of this year.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Why start with the past?**',
      'Every feature of India’s economy today has a history. Crowded farms go back to the colonial period, a large public sector to the 1950s, and the rise of services to the reforms of 1991.',
      '',
      'For much of the period from the first to the seventeenth century AD, India is believed to have had the largest economy in the world, with perhaps a quarter to a third of its wealth. Self-sufficient villages stood alongside cities of trade, pilgrimage and administration. Most people farmed, but skilled artisans sold fine textiles and handicrafts across the world.',
      '',
      'The earliest known Indian work on economic thought is the **Arthashastra**, attributed to Kautilya (Chanakya). It is a broad guide to statecraft, believed to have been a handbook for King Chandragupta Maurya. **Artha** means material well-being, not wealth alone. Kautilya wanted good harvests to fill the treasury, taxes that were fair, equal for private and state concerns, and easily understood, and a ruler who put the people’s good first. The state rested on seven elements: king, ministers, farmland, forts, treasury, army and allies.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Colonial rule: from policy to poverty (East India Company 1757 to 1858; British government 1858 to 1947)',
      head: ['Step', 'What happened'],
      rows: [
        ['Britain’s need', 'The Industrial Revolution created a need for raw materials and for markets, so India moved from exporting manufactures to exporting raw materials.'],
        ['Discriminatory tariffs', 'Heavy duties on Indian finished goods and light duties on imports took away the competitive edge of Indian goods.'],
        ['Fall of crafts', 'Machine-made imports and a shift of tastes to foreign goods destroyed handicrafts and the balance of the village economy.'],
        ['Crowding on the land', 'Displaced artisans turned to farming, so holdings were subdivided, farming became subsistence, and productivity fell.'],
        ['Land system', 'Zamindars extracted high rents, absentee landlords neglected the land, and moneylenders drove farmers into debt.'],
        ['Narrow industry', 'Modern factories began only after about 1850. Cotton and jute did well, and iron began with British capital, but producer goods lagged. Large-scale manufacturing was only about 7% of net domestic product in 1946.'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'From independence to 1980',
      head: ['Period or step', 'Key points'],
      rows: [
        ['At independence', 'Rural, poor and unequal, with literacy just above 18% and life expectancy about 32 years in 1951.'],
        ['The model', 'A mixed economy under the Nehruvian model: the Planning Commission and five-year plans, rapid growth with equity, and stress on heavy industry. The Gandhian stress on cottage industry and villages also shaped policy.'],
        ['Industrial Policy Resolution, 1948', 'Expanded role for the public sector and licensing for the private sector; state monopoly in strategic areas such as atomic energy, arms and railways.'],
        ['Industrial Policy Resolution, 1956', 'Greatly widened the public sector, which dampened private initiative.'],
        ['Trade', 'Fairly open until the balance of payments crisis of 1958, then controls until 1966.'],
        ['Hindu growth rate', 'Average growth of about 3.5% a year from 1950 to 1980.'],
        ['Green revolution', 'Droughts in 1966 and 1967 and reliance on PL 480 food aid turned policy from land reform and cooperatives to high-yielding seeds, water, fertiliser and pesticides.'],
        ['Control era', 'Tighter licensing, 14 banks nationalised in 1969 and 6 more in 1980, the MRTP Act of 1969, and reservation for small units from 1967. The years 1965 to 1981 were the worst in independent India’s record, because of falling productivity, wars in 1962, 1965 and 1971, droughts, and the oil shocks of 1973 and 1979.'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why good intentions slowed growth**',
      'Each control had a fair aim: to prevent monopoly, spread income or protect home industry. Together they took away the reward for efficiency and expansion. A firm that could not grow, could not import and faced no competition had little reason to improve. Equity-driven policies were largely anti-growth, and a nearly closed India missed a fast-growing world economy.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: from stealth to crisis to reform',
    steps: [
      { title: 'Reforms by stealth, 1981 to 1989', md: 'Delicensing of 25 broad categories of industry in 1985, broad-banding, a higher MRTP asset limit (₹ 20 crore to ₹ 100 crore), MODVAT, SEBI set up in 1988 as a non-statutory body, a longer Open General Licence list, export incentives, and a rupee that depreciated by about 30% in real effective terms from 1985-86 to 1989-90. Growth reached 5.7% and 5.8% a year in the sixth and seventh plans.' },
      { title: 'What stayed wrong', md: 'Licensing, public sector reservation and controls still held private investment back, and public enterprises gave poor returns. Yet the decade built confidence that well-regulated markets could work.' },
      { title: 'The crisis of 1991', md: 'Revenue expenditure ran above revenue receipts, deficits swelled public debt, and interest took much of the revenue. The Gulf war of 1990 raised oil prices. Reserves fell to about $1.2 billion, barely two weeks of imports. The IMF set stringent conditions. The collapse of the Soviet Union and the success of China’s outward-oriented policies pointed the way.' },
      { title: 'Two aims, two kinds of measure', md: 'The aims were a market-oriented economy and macroeconomic stabilisation by a substantial cut in the fiscal deficit. **Stabilisation** measures are short term and deal with inflation and the balance of payments. **Structural** reforms are long term and continuing, and they remove rigidities so as to raise productivity and competitiveness.' },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'table',
    table: {
      caption: 'The reforms of 1991 by area',
      head: ['Area', 'Main measures'],
      rows: [
        ['Fiscal', 'A stable and transparent tax structure, better compliance, less spending, fewer subsidies, disinvestment, and an agreement with the Reserve Bank in September 1994 to phase out, by 1997-98, the easy financing of the deficit by creating money.'],
        ['Monetary and banking', 'Freer interest rates, new private banks, lower CRR and SLR after the Narasimham Committee of 1991, freer branch licensing, and prudential norms.'],
        ['Capital market', 'SEBI given statutory recognition in 1992 as the independent regulator.'],
        ['New Industrial Policy, 24 July 1991', 'Licensing ended for all but 18 industries, later fewer. Public sector areas cut to eight, later fewer. MRTP merger and takeover provisions repealed, small-scale reservation reduced, automatic approval for foreign investment up to 51% at the start (widened many times since), and disinvestment begun.'],
        ['Trade and exchange rate', 'Quantitative limits dismantled, the negative list replacing the positive list, and tariffs cut from a peak of 355% in 1990-91 to 85% in 1993-94 and 50% in 1995-96. The rupee was devalued by 18 to 19% in July 1991, a dual rate came in March 1992, the rupee floated from March 1993, and it became convertible on the current account in 1994.'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**What the reforms changed, and what they did not**',
      'India joined the world economy, private investment surged, and sectors such as software, pharmaceuticals and auto components became competitive abroad. Poverty fell, reserves became a solid cushion, and finance deepened. On one published series, GDP growth was about 1.1% in 1991, above 8% in 2006 and 2016, and fell by about 6.6% in the pandemic year of 2020 before recovering by about 8.7% in 2021; later revisions show a smaller fall and a stronger recovery. Fiscal deficit, debt and inflation remain constraints.',
      '**NITI Aayog** replaced the Planning Commission on 1 January 2015. It is a think tank that promotes cooperative federalism, plans from the village upward and works with experts. Its objectives also include a shared national vision with the states, care for those at risk of being left behind, security in economic strategy, and monitoring of programmes. Its initiatives include LiFE (a lifestyle for the environment), the National Data and Analytics Platform, the Shoonya campaign for electric vehicles and cleaner air, E-Amrit, India Policy Insights, the Methanol Economy programme and work on the gold market. Critics note that it has no part in budgets, does not produce national plans or control spending, and lacks the power to balance the Ministry of Finance.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The three sectors at a glance',
      head: ['Sector', 'Where it stands', 'Support', 'Challenges'],
      rows: [
        ['Primary', `The largest livelihood: ${F.farmWorkers}% of workers in 2025 (published ${F.farmWorkersAsOf}). A world leader in milk, pulses, jute and spices, and a food exporter. APEDA promotes farm exports. Its share of value added falls while output rises.`, `PM-KISAN, Pradhan Mantri Fasal Bima Yojana, Minimum Support Price at no less than ${F.mspMultiple} times cost (since ${F.mspAsOf}), e-NAM, Soil Health Cards, Paramparagat Krishi Vikas Yojana, Farmer Producer Organisations, Per Drop More Crop, Micro Irrigation Fund, Mission for Integrated Development of Horticulture, National Mission for Edible Oils, Agri Infrastructure Fund, Kisan Rail.`, 'Small holdings, little marketable surplus, stress on water and soil, dependence on the monsoon, weak storage and marketing, volatile food prices.'],
        ['Secondary', `Manufacturing is the main part. DPIIT shapes industrial policy. India ranked ${F.innovationRank} in the Global Innovation Index (published ${F.innovationAsOf}), up from ${F.innovationRankFirst} in 2015. The World Bank’s Doing Business report, which ended in 2021, last ranked India ${F.doingBusinessRank} (published ${F.doingBusinessAsOf}).`, 'GST from 1 July 2017, Make in India, Ease of Doing Business, National Single Window System, PM Gati Shakti, National Logistics Policy, Production Linked Incentive Scheme, PM MITRA for textiles, Udyami Bharat for small firms, Industrial Corridors, FAME-India for electric and hybrid vehicles (PM E-DRIVE followed it in 2024), RoDTEP in place of MEIS, Start-up India, preference for local goods in public procurement, the Emergency Credit Line Guarantee Scheme, the National Manufacturing Policy to raise the share of manufacturing in GDP, and the Foreign Investment Facilitation Portal in place of the FIPB.', 'Weak infrastructure, reliance on imports, costly credit for small firms, loss-making public enterprises, strained labour relations, global slowdowns, and a large informal sector.'],
        ['Tertiary', `The largest sector: ${F.servicesShare}% of gross value added in ${F.servicesBasis} (published ${F.servicesAsOf}). It is the fastest growing, has the highest labour productivity, and is the largest recipient of foreign direct investment.`, 'Knowledge-based services and information technology, start-ups, and liberalised foreign investment.', 'Growth has not been matched by jobs for those leaving farms, and exports depend on world demand.'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why India’s path is unusual**',
      'Nations usually move from agriculture to industry and then to services. India moved from agriculture to services, largely bypassing the secondary stage. So output is led by services while the largest number of workers remain on farms. That is why a low share of agriculture in value added and a high share in jobs are both true at once.',
      'Figures like these change every year, and new data can restate old ones. Learn the direction and the reason. When you see a share or a rank, read what it measures and the date it belongs to.',
      'An exam paper or printed notes may rest on earlier figures, limits or lists than the ones here. If a question gives a figure, take it as given for its year. If it asks about a rule, go by the date the question states.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E23.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'The early Indian economy', 'Between the first and seventeenth centuries AD, India is believed to have had the largest economy in the world. Self-sufficient villages and trading cities stood together, farming dominated, and artisans sold fine goods worldwide.', 'Fine Indian cloth was bought in distant markets long before British rule.', 'Thinking early India was purely agricultural.'),
  card(2, 'c1', 'Arthashastra and artha', 'The Arthashastra, attributed to Kautilya, is a broad work on statecraft and economic policy. Artha means material well-being, not wealth alone. Taxes should be fair, equal for private and state concerns, and easily understood.', 'Good harvests fill the treasury, which supports the good of the people.', 'Translating artha as money alone.'),
  card(3, 'c2', 'Discriminatory tariffs', 'Under British rule, Indian finished goods leaving the country faced heavy duties, and goods entering the country faced light ones. Indian goods became dearer abroad and imports cheaper at home.', 'Indian cloth lost buyers in foreign markets and in its own towns.', 'Reversing which duty was heavy and which was light.'),
  card(4, 'c2', 'Colonial effects on farming', 'Ruined artisans crowded on to the land. Holdings were subdivided, farming became subsistence, zamindars took high rents, absentee landlords neglected the land, and moneylenders drove farmers into debt.', 'A family of former weavers rents a tiny plot at a high rent and borrows to survive.', 'Thinking displaced artisans moved into factories.'),
  card(5, 'c2', 'Modern industry under colonial rule', 'Factories began after about 1850. Cotton and jute mills did well and some reached global standards, but producer goods lagged, partly through pressure from English producers. Large-scale manufacturing was only about 7% of net domestic product in 1946.', 'Jute mills around Calcutta served the world, while heavy industry stayed small.', 'Taking a few strong mills for a general transformation.'),
  card(6, 'c3', 'The planning model after independence', 'A mixed economy in which the state led: the Planning Commission ran five-year plans for rapid growth with equity, under a Nehruvian stress on heavy industry and a Gandhian stress on cottage industry.', 'The early plans put dams, power and steel ahead of consumer goods.', 'Thinking the economy was fully state-owned, or left to the market.'),
  card(7, 'c3', 'Industrial Policy Resolutions of 1948 and 1956', 'The 1948 Resolution expanded the public sector, licensed the private sector and kept strategic areas for the state. The 1956 Resolution widened the public sector much further and dampened private initiative.', 'After 1956, new private investment in many basic industries was discouraged.', 'Mixing up the two, or thinking 1956 freed private firms.'),
  card(8, 'c3', 'Hindu growth rate', 'A name for India’s modest average growth of about 3.5% a year from 1950 to 1980.', 'Three decades at about 3.5% is the record the later reforms were measured against.', 'Using the term for colonial or post-reform growth.'),
  card(9, 'c4', 'Green revolution', 'After the droughts of 1966 and 1967 and the need for PL 480 food aid, farm policy moved from institutional change to technology: high-yielding seeds with intensive water, fertiliser and pesticides. Food output rose sharply.', 'New wheat varieties with irrigation lifted yields, ending the food crisis.', 'Taking it for land reform or for green manure.'),
  card(10, 'c4', 'The control era', 'Tighter licensing, 14 banks nationalised in 1969 and 6 in 1980, the MRTP Act of 1969 against large firms, and small-scale reservation from 1967. Growth in 1965 to 1981 was the worst in independent India.', 'A large firm could not add capacity without clearing many limits.', 'Thinking the change in farm policy brought wider freedom for industry.'),
  card(11, 'c5', 'Reforms by stealth', 'The ad hoc, little-publicised liberalisation of 1981 to 1989: delicensing, broad-banding, a higher MRTP limit, MODVAT, SEBI in 1988, a longer Open General Licence list, export incentives and a realistic exchange rate.', 'A firm could switch product lines without a new licence under broad-banding.', 'Crediting the 1980s with the full package of 1991.'),
  card(12, 'c5', 'Result of the 1980s reforms', 'Growth rose to 5.7% and 5.8% a year in the sixth and seventh plans, but structural distortions remained. The decade built confidence in markets and laid the foundation for 1991.', 'Politicians saw that lighter controls could go with faster growth.', 'Thinking the reforms of 1991 came from nowhere.'),
  card(13, 'c6', 'Causes of the 1991 crisis', 'Large fiscal deficits, swelling debt and interest, the oil price rise of the Gulf war, reserves of only about $1.2 billion or two weeks of imports, stringent IMF conditions, and a crisis of confidence.', 'A government forced to curb imports saw industrial output fall.', 'Naming a single cause; the crisis came from several together.'),
  card(14, 'c6', 'Stabilisation and structural reform', 'The two aims of 1991 were a market-oriented economy and macroeconomic stabilisation. Stabilisation measures are short term and address inflation and the balance of payments. Structural reforms are long term and remove rigidities.', 'Cutting the deficit stabilises; ending licensing is structural.', 'Calling every reform of 1991 a stabilisation measure.'),
  card(15, 'c7', 'Liberalisation, privatisation and globalisation', 'Liberalisation removes controls, privatisation enlarges the role of private enterprise including through disinvestment, and globalisation opens the economy to world trade and investment.', 'Ending licensing, selling state shares and cutting tariffs are the three in practice.', 'Using disinvestment and devaluation as if they were the same.'),
  card(16, 'c7', 'New Industrial Policy, 24 July 1991', 'It ended the licence raj for all but 18 industries, cut public sector areas to eight, restructured the MRTP Act, reduced small-scale reservation, introduced automatic approval for foreign investment up to 51% and began disinvestment.', 'About 80% of industry left the licensing framework at once.', 'Remembering the later, smaller lists as those of 1991.'),
  card(17, 'c7', 'Exchange rate and trade steps after 1991', 'Devaluation by 18 to 19% in July 1991, a dual rate in March 1992, a float from March 1993, current account convertibility in 1994, the negative list, and tariffs cut from a peak of 355%.', 'A traveller can buy foreign exchange at the market rate.', 'Thinking the rupee has been fully fixed since 1993; it is a managed float.'),
  card(18, 'c8', 'NITI Aayog', 'National Institution for Transforming India, which replaced the Planning Commission on 1 January 2015. It is a think tank for cooperative federalism. It does not make national plans, control expenditure or take part in the budget.', 'Its National Data and Analytics Platform improves access to government data.', 'Treating it as the Planning Commission under a new name.'),
  card(19, 'c8', 'The record after 1991', 'Greater integration with the world, a larger private sector, competitive export sectors, solid reserves, less poverty and deeper finance. Growth was strong apart from the pandemic year of 2020. Fiscal deficit, debt and inflation remain constraints.', 'A customer can now choose among many private banks and insurers.', 'Thinking the reforms solved every problem.'),
  card(20, 'c9', 'Primary sector', `Agriculture and allied activities are the largest livelihood: ${F.farmWorkers}% of workers in 2025 (published ${F.farmWorkersAsOf}). Their share of value added falls while output rises. Small holdings, monsoon dependence and weak marketing are the main problems.`, 'e-NAM links mandis, so a farmer can reach buyers beyond the local market.', 'Taking a falling share for falling output.'),
  card(21, 'c9', 'Secondary sector', `Manufacturing leads industry, and DPIIT shapes policy. Schemes include Make in India, the Production Linked Incentive Scheme, PM Gati Shakti and the National Logistics Policy. Global Innovation Index rank: ${F.innovationRank} (published ${F.innovationAsOf}).`, 'An incentive tied to extra output encourages a firm to build a larger plant in India.', 'Reading a lower rank number as a worse place.'),
  card(22, 'c9', 'Tertiary sector and India’s path', `Services are the largest sector, at ${F.servicesShare}% of gross value added in ${F.servicesBasis} (published ${F.servicesAsOf}), and the fastest growing. India went from agriculture to services, largely bypassing the usual stage led by industry.`, 'Software and professional services grew before manufacturing took a similar share.', 'Assuming the sequence was agriculture, industry, services.'),
];

// ---------------------------------------------------------------- hand-written questions

const IDS: readonly OptionId[] = ['a', 'b', 'c', 'd'];

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: [string, string, string, string];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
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
    text: 'To whom is the Arthashastra attributed?',
    hints: ['This thinker is also known as Chanakya.'],
    working: [['Recall', 'The work is attributed to Kautilya, also known as Chanakya.']],
    explanation: 'Kautilya (Chanakya) is credited with the Arthashastra, a work on statecraft and economic policy.',
    options: ['Dadabhai Naoroji', 'Kautilya', 'Mahatma Gandhi', 'Jawaharlal Nehru'],
    answer: 'b',
    errors: {
      c: { mistake: 'Linked the work with Gandhian economic thought.', why: 'Gandhi’s thought belongs to the modern period; the Arthashastra is ancient.', key: true },
      a: { mistake: 'Picked a modern economic thinker.', why: 'The Arthashastra is an ancient work.' },
      d: { mistake: 'Picked a modern leader.', why: 'Nehru shaped planning after independence, not ancient thought.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'What does the term ‘Hindu growth rate’ refer to?',
    hints: ['It is a name for the early decades after independence.'],
    working: [['Recall', 'It refers to average growth of about 3.5% a year from 1950 to 1980.']],
    explanation: 'The term describes the modest growth of the first three decades after independence.',
    options: ['Growth in the British period', 'High growth after 1991', 'Modest growth of about 3.5% a year from 1950 to 1980', 'The growth of farm output alone'],
    answer: 'c',
    errors: {
      a: { mistake: 'Placed the term in the colonial period.', why: 'The term refers to the years after independence.', key: true },
      b: { mistake: 'Took it for a high rate.', why: 'It describes modest growth, before the reforms.' },
      d: { mistake: 'Limited it to farming.', why: 'It refers to GDP as a whole.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Which of these was central to the green revolution?',
    hints: ['Think of what changed on the farm itself.'],
    working: [['Recall', 'High-yielding seeds with intensive inputs are the core of it.']],
    explanation: 'The green revolution used high-yielding seed varieties and intensive use of water, fertiliser and pesticides.',
    options: ['High-yielding seeds with intensive inputs', 'Redistribution of land to the landless', 'Use of green manure alone', 'A shift to horticulture'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took land reform for the green revolution.', why: 'Land reform was the earlier, institutional strategy.', key: true },
      c: { mistake: 'Read ‘green’ too literally.', why: 'The name refers to the jump in crop output.' },
      d: { mistake: 'Picked a different kind of diversification.', why: 'The focus was on food grains, wheat above all.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'In the reforms of 1991, what does disinvestment mean?',
    hints: ['It concerns the shares of public sector enterprises.'],
    working: [['Meaning', 'The government sells part of its shareholding in a public sector enterprise.']],
    explanation: 'Disinvestment is the sale of part of the government’s shareholding in public sector enterprises.',
    options: ['Stopping all new government spending', 'Selling part of the government’s shares in a public sector enterprise', 'The government buying shares in private firms', 'Closing all public sector enterprises'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took disinvestment to mean a spending freeze.', why: 'It is about selling shares that the state holds.', key: true },
      c: { mistake: 'Reversed the direction of the sale.', why: 'The government sells; it does not buy.' },
      d: { mistake: 'Took a partial sale for closure.', why: 'The enterprise goes on running after the sale.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Which step belongs to the 1980s, not to the reforms of 1991?',
    hints: ['Three of these came after the crisis of 1991.'],
    working: [['Sort them', 'SEBI began in 1988 without statutory backing. The other three are measures of 1991 or later.']],
    explanation: 'SEBI was set up as a non-statutory body in 1988, and it became statutory in 1992.',
    options: ['Ending licensing for all but 18 industries', 'Moving to a floating rupee', 'Setting up SEBI as a non-statutory body', 'Replacing the positive list with the negative list'],
    answer: 'c',
    errors: {
      a: { mistake: 'Dated the end of the licence raj too early.', why: 'That was the New Industrial Policy of 1991.', key: true },
      b: { mistake: 'Dated the float too early.', why: 'The rupee was allowed to float in March 1993.' },
      d: { mistake: 'Dated the negative list too early.', why: 'That was part of the trade reforms after 1991.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Why was cutting the fiscal deficit vital in 1991?',
    hints: ['Trace the deficit to imports and reserves.'],
    working: [['Chain', 'A large deficit fed excess demand, imports surged, the current account deficit widened, and reserves were drawn down.']],
    explanation: 'The crisis came from excess domestic demand, a surge in imports and a widening current account deficit, so the deficit had to fall.',
    options: ['It would have raised the repo rate automatically.', 'It would have closed the economy to imports.', 'It would have ended all taxes.', 'Excess demand was driving imports up and draining reserves.'],
    answer: 'd',
    errors: {
      b: { mistake: 'Took stabilisation for closing the economy.', why: 'The reforms moved towards greater openness.', key: true },
      a: { mistake: 'Linked the deficit to a policy rate by rule.', why: 'No such automatic link exists.' },
      c: { mistake: 'Reversed the fiscal aim.', why: 'The aim was more revenue and less spending.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Which is an objective of NITI Aayog?',
    hints: ['Think of its relationship with the states.'],
    working: [['Recall', 'It fosters cooperative federalism through continuing work with the states.']],
    explanation: 'Cooperative federalism is one of its central objectives.',
    options: ['Fostering cooperative federalism with the states', 'Setting the budget of each ministry', 'Fixing the exchange rate', 'Running the public sector enterprises'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave NITI Aayog a budget role.', why: 'It is excluded from the budget process.', key: true },
      c: { mistake: 'Confused it with a monetary authority.', why: 'The exchange rate is not its concern.' },
      d: { mistake: 'Gave it an operational role.', why: 'It is a think tank, not a manager of enterprises.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'What is the sequence of India’s structural change?',
    hints: ['India’s path differs from the usual one.'],
    working: [['Recall', 'Services rose after agriculture, ahead of industry.']],
    explanation: 'India’s experience is unusual: the shift went from agriculture to services, largely bypassing the stage led by industry.',
    options: ['Industry, services, agriculture', 'Services, agriculture, industry', 'Agriculture, industry, services', 'Agriculture, services, industry'],
    answer: 'd',
    errors: {
      c: { mistake: 'Gave the usual historical sequence.', why: 'India did not follow the usual sequence.', key: true },
      a: { mistake: 'Began with industry.', why: 'India began as an agricultural economy.' },
      b: { mistake: 'Began with services.', why: 'Agriculture came first.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'Which change in British India best explains the link between the fall of crafts and the decline of agriculture?',
    hints: ['Where did the craftsmen go?'],
    working: [['Chain', 'With no other jobs, artisans moved to the land, and that crowding caused subdivision and low productivity.']],
    explanation: 'The loss of crafts pushed people on to the land, so the fall of crafts became a farm problem.',
    options: ['Factories took all the land.', 'Displaced artisans turned to farming, which overcrowded the land.', 'The zamindari system was abolished.', 'Export duties on grain were removed.'],
    answer: 'b',
    errors: {
      c: { mistake: 'Dated the end of zamindari to British rule.', why: 'The system remained, and it was part of the problem.', key: true },
      a: { mistake: 'Blamed factories for a land shortage.', why: 'Factories were few.' },
      d: { mistake: 'Picked an unrelated trade step.', why: 'This does not connect crafts with farming.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'A trader once needed a licence for most imports. After reform, the rule is that anything may be imported unless it is named on a short list. What has changed?',
    hints: ['Is the list of what is free, or of what is not?'],
    working: [['Reason', 'A list of what is restricted, with all else free, is a negative list.']],
    explanation: 'The reforms replaced the positive list approach of the OGL with a negative list.',
    options: ['A move from a negative list to a positive list', 'A move to a higher tariff', 'A move from a positive list to a negative list', 'A move to a fixed exchange rate'],
    answer: 'c',
    errors: {
      a: { mistake: 'Reversed the two lists.', why: 'After reform, only the restricted items are named.', key: true },
      b: { mistake: 'Confused licensing with tariffs.', why: 'Tariffs were reduced, and this scene concerns licensing.' },
      d: { mistake: 'Confused trade with the exchange rate.', why: 'The scene is about what may be imported.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: from Kautilya to today'),
  cardsLevel(T, 2, 'Cards: eras, reforms and sectors'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E23.ancient-terms', 'E23.colonial-effects', 'E23.planning-terms', 'E23.early-reform-terms', 'E23.reform-terms', 'E23.scheme-aims', 'E23.tf-early-economy'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'From colony to controls', 10, 0.7, {
    templateIds: ['E23.colonial-statements', 'E23.planning-statements', 'E23.green-control-statements'],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Reform and today', 10, 0.7, {
    templateIds: ['E23.stabilise-or-structure', 'E23.reform-area', 'E23.niti-statements', 'E23.tf-sectors'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder questions', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Arthashastra', definition: 'The ancient Indian work on statecraft and economic policy attributed to Kautilya.' },
  { term: 'Discriminatory tariffs', definition: 'Heavy duties on Indian finished goods and light duties on imports under British rule.' },
  { term: 'Zamindari system', definition: 'A land tenure system in which zamindars collected rents from cultivators, often excessive ones.' },
  { term: 'Mixed economy', definition: 'An economy in which private firms carry on while the state plans, licenses and runs key industries.' },
  { term: 'Hindu growth rate', definition: 'India’s modest average growth of about 3.5% a year from 1950 to 1980.' },
  { term: 'Green revolution', definition: 'The rise in farm output through high-yielding seeds with intensive water, fertiliser and pesticides.' },
  { term: 'MRTP Act', definition: 'The Monopolies and Restrictive Trade Practices Act, 1969, which restricted large firms.' },
  { term: 'Licence raj', definition: 'The system of detailed licences and controls over industry before 1991.' },
  { term: 'Broad-banding', definition: 'Letting a firm change its product mix within existing capacity without a fresh licence.' },
  { term: 'Stabilisation measures', definition: 'Short-term measures that deal with inflation and the balance of payments.' },
  { term: 'Structural reforms', definition: 'Long-term, continuing reforms that remove rigidities and raise productivity and competitiveness.' },
  { term: 'Disinvestment', definition: 'Sale of part of the government’s shareholding in public sector enterprises.' },
  { term: 'Negative list', definition: 'An import approach in which everything is free except the items named.' },
  { term: 'Managed float', definition: 'An exchange rate set in the market, with official action when needed.' },
  { term: 'NITI Aayog', definition: 'The National Institution for Transforming India, the think tank that replaced the Planning Commission in 2015.' },
  { term: 'Gross value added', definition: 'The value of output less the value of inputs used up, by sector.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U10',
    unitTitle: 'Indian Economy',
    title: 'Indian economy',
    summary:
      'The early Indian economy and the Arthashastra, the colonial impact, planning and the mixed economy after independence, the green revolution and the control era, early liberalisation in the 1980s, the crisis and reforms of 1991, the growth record, NITI Aayog, and the three sectors today.',
    order: 23,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
