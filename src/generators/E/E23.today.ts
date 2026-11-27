/**
 * E23 banks on the record since 1991 and NITI Aayog (c8) and the three sectors with their schemes (c9).
 * Current shares and ranks come only from `FIGURES`, read through `fact()` and printed with the date
 * of the source. Figures of past years are given as history, with the year.
 */
import { formatRupees } from '@/engine/math/money';
import { err } from '../shared/objective';
import { fixedMcqTemplate, statementTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { FixedMcq, Statement, Term } from './E01.shared';
import { FIGURES, own } from './E23.shared';

// ---------------------------------------------------------------- c8 medium: NITI Aayog

export const NITI_STATEMENTS: Statement[] = [
  {
    text: 'NITI Aayog replaced the Planning Commission on 1 January 2015.',
    truth: true,
    reason: 'The market-oriented thinking of the period called for a new kind of institution.',
    mistake: 'Did not know when the change was made.',
    why: 'The Planning Commission had existed for nearly 64 years until then.',
  },
  {
    text: 'NITI Aayog is meant to work as a think tank of the government.',
    truth: true,
    reason: 'Its work is ideas, advice and partnership.',
    mistake: 'Did not know the role of the body.',
    why: 'It advises; it is a policy think tank.',
  },
  {
    text: 'One aim of NITI Aayog is cooperative federalism, working with the states on a continuing basis.',
    truth: true,
    reason: 'It seeks to raise the voice of the states, on the view that strong states make a strong nation.',
    mistake: 'Left the states out of its work.',
    why: 'The states are central to its aims.',
  },
  {
    text: 'NITI Aayog seeks to develop credible plans at the village level and combine them at higher levels of government.',
    truth: true,
    reason: 'This bottom-up way of planning is one of its stated objectives.',
    mistake: 'Thought all planning is top-down.',
    why: 'It starts from the village level.',
  },
  {
    text: 'Critics point out that NITI Aayog is left out of the budget process.',
    truth: true,
    reason: 'This exclusion is seen as its main shortcoming, along with limited autonomy.',
    mistake: 'Did not know the main criticism.',
    why: 'It has no budgetary role.',
  },
  {
    text: 'The National Data and Analytics Platform of NITI Aayog improves access to government data.',
    truth: true,
    reason: 'It is one of the key initiatives of the body.',
    mistake: 'Did not know the initiative.',
    why: 'It is a data access platform.',
  },
  {
    text: 'NITI Aayog’s Shoonya campaign promotes electric vehicles for cleaner air.',
    truth: true,
    reason: 'It aims to improve air quality by speeding up the use of electric vehicles.',
    mistake: 'Did not know the campaign.',
    why: 'Its concern is air quality.',
  },
  {
    text: 'NITI Aayog controls central expenditure and reviews the plans of the states.',
    truth: false,
    reason: 'It does neither, which is why critics say that its role is limited.',
    mistake: 'Gave NITI Aayog powers it does not have.',
    why: 'It has no control over expenditure.',
  },
  {
    text: 'NITI Aayog produces national five-year plans as the Planning Commission did.',
    truth: false,
    reason: 'It does not produce national plans; it is an advisory think tank.',
    mistake: 'Treated NITI Aayog as the Planning Commission under a new name.',
    why: 'Producing national plans is not its role.',
  },
  {
    text: 'The Planning Commission replaced NITI Aayog in 2015.',
    truth: false,
    reason: 'It was the other way round: NITI Aayog replaced the Planning Commission.',
    mistake: 'Reversed the two bodies.',
    why: 'The Planning Commission is the older body.',
  },
  {
    text: 'NITI Aayog leaves the states out of national policy.',
    truth: false,
    reason: 'Sharing a vision with the active involvement of the states is its first objective.',
    mistake: 'Ignored cooperative federalism.',
    why: 'It is designed to raise the voice of the states.',
  },
];

export const nitiStatementTemplate = own(
  statementTemplate({
    name: 'niti-statements',
    conceptId: 'c8',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is comparing NITI Aayog with the body it replaced.`, (c) => `A civics group in ${c.town} is discussing NITI Aayog.`, () => 'Read these statements about NITI Aayog.'],
    statements: NITI_STATEMENTS,
    hints: ['Think tank, cooperative federalism and bottom-up plans; no budget and no power over spending.'],
    keyTexts: ['NITI Aayog produces national five-year plans as the Planning Commission did.'],
  }),
);

// ---------------------------------------------------------------- c8 complex: the record since 1991

export const RECORD_CASES: FixedMcq[] = [
  {
    prompt: 'On one published series, India’s GDP grew by about 1.1 per cent in 1991, by more than 8 per cent in 2006 and 2016, fell by about 6.6 per cent in 2020, and grew by about 8.7 per cent in 2021. Which reading is fair?',
    correct: 'Growth after reform was commendable on the whole, and the one fall came in the pandemic year.',
    wrong: [
      err('Growth has been negative in most years since the reforms.', 'Generalised from the one bad year.', 'Only the pandemic year in the list is negative.', true),
      err('Growth stayed at the same rate in every year after the reforms.', 'Ignored the swings in the figures.', 'The rates given vary widely.'),
      err('The reforms lowered growth below the 3.5 per cent of the earlier decades in nearly all years.', 'Misread the figures.', 'Rates such as 8 per cent are far above 3.5 per cent.'),
    ],
    working: 'Three of the figures are strong, 1991 is the year of the crisis, and 2020 is the pandemic year.',
    explanation: 'GDP growth is the usual yardstick, and the post-reform average has been high in spite of the fall in 2020.',
  },
  {
    prompt: 'Which remains a constraint on the Indian economy in spite of the success of the reforms?',
    correct: 'High levels of fiscal deficit and of public debt relative to GDP',
    wrong: [
      err('Reserves as low as two weeks of imports, as in 1991', 'Applied the crisis of 1991 to the years since.', 'A solid cushion of reserves is one of the results of the reforms.', true),
      err('Licensing for nearly every industry', 'Forgot the end of the licence raj.', 'Licensing was removed for all but a few industries.'),
      err('A fixed exchange rate with no market role', 'Forgot the move to a managed float.', 'India has followed a managed float since 1993.'),
    ],
    working: 'Reserves, licensing and the exchange rate were all reformed. Fiscal deficit and debt are still concerns, along with inflation.',
    explanation: 'Fiscal deficit, debt and inflation are the constraints that remain.',
  },
  {
    prompt: 'A customer today can choose among public, private and foreign banks and several private insurers. Which result of the reforms does this illustrate?',
    correct: 'More competition, which brought greater customer choice and efficiency.',
    wrong: [
      err('A return to state monopoly in financial services.', 'Reversed the direction of the reforms.', 'The scene shows many private firms, not a single state seller.', true),
      err('The removal of all regulation from finance.', 'Took competition for the absence of rules.', 'Regulators remain in place while firms compete.'),
      err('A fall in the depth of the financial sector.', 'Reversed the result.', 'The financial sector has deepened after liberalisation.'),
    ],
    working: 'Many sellers in the same market is what increased competition looks like.',
    explanation: 'Reform brought more players into banking, insurance and other financial services.',
  },
  {
    prompt: 'Over four decades, the share of agriculture in value added has steadily fallen, yet farm output has gone on rising. What explains this?',
    correct: 'The other sectors have grown faster than agriculture.',
    wrong: [
      err('Farm output has really been falling year after year.', 'Took a falling share for falling output.', 'A share can fall while the amount rises, if the rest grows faster.', true),
      err('Farm value added is no longer counted in the national accounts.', 'Invented a change in measurement.', 'Agriculture is still counted, and its share is simply smaller.'),
      err('Agriculture has grown faster than every other sector.', 'Reversed the arithmetic of shares.', 'If agriculture grew fastest, its share would rise.'),
    ],
    working: 'Share = farm value added ÷ total value added. If the total grows faster, the share falls.',
    explanation: 'A declining share goes with growth in absolute terms because services and industry have expanded faster.',
  },
  {
    prompt: 'What changed in the balance of power within the central government when the Planning Commission was ended, according to critics of NITI Aayog?',
    correct: 'The Ministry of Finance became stronger, and NITI Aayog lacks the power to act as a counterweight.',
    wrong: [
      err('NITI Aayog took over the budget from the Ministry of Finance.', 'Gave NITI Aayog a budget role.', 'NITI Aayog is left out of the budget process.', true),
      err('The Ministry of Finance was abolished along with the Planning Commission.', 'Invented a change.', 'The ministry remained and gained in influence.'),
      err('The states took over central budgeting.', 'Overstated cooperative federalism.', 'NITI Aayog raises the voice of the states; it gives them no such power.'),
    ],
    working: 'With no strong planning voice, a body concerned with near-term stability faces less challenge.',
    explanation: 'Critics argue that NITI Aayog lacks the independence and power to speak as a voice of development.',
  },
];

export const recordCaseTemplate = own(
  fixedMcqTemplate({
    name: 'record-reasoning',
    conceptId: 'c8',
    difficulty: 'complex',
    items: RECORD_CASES,
    hint: 'Separate what the reforms achieved from what still holds the economy back.',
  }),
);

// ---------------------------------------------------------------- c9 easy: schemes

export const SCHEME_TERMS: Term[] = [
  { term: 'PM-KISAN', definition: 'Income support paid to farmers.', confused: 'Pradhan Mantri Fasal Bima Yojana' },
  { term: 'Pradhan Mantri Fasal Bima Yojana', definition: 'Insurance that supports farmers who suffer crop loss or damage.', confused: 'PM-KISAN' },
  { term: 'e-NAM', definition: 'An electronic trading portal that links existing APMC mandis into a national market for farm goods.', confused: 'Kisan Rail' },
  { term: 'Kisan Rail', definition: 'Rail transport to improve the logistics of farm produce.', confused: 'e-NAM' },
  { term: 'Paramparagat Krishi Vikas Yojana', definition: 'Support for organic farming and better soil health.', confused: 'Pradhan Mantri Fasal Bima Yojana' },
  { term: 'Production Linked Incentive Scheme', definition: 'Incentives tied to output, begun in 2020 to raise manufacturing capability and exports in key sectors.', confused: 'Make in India' },
  { term: 'Make in India', definition: 'An initiative launched in 2014 to make India a hub of manufacturing, design and innovation.', confused: 'Production Linked Incentive Scheme' },
  { term: 'FAME-India', definition: 'A scheme to promote the manufacture of electric and hybrid vehicle technology; PM E-DRIVE followed it in 2024.', confused: 'Production Linked Incentive Scheme' },
  { term: 'PM Gati Shakti', definition: 'A national master plan for data-based, integrated planning of multimodal infrastructure.', confused: 'RoDTEP' },
  { term: 'RoDTEP', definition: 'A rebate of hidden central, state and local duties on exported goods, which replaced MEIS.', confused: 'PM Gati Shakti' },
];

export const schemeTermTemplate = own(
  termTemplate({
    name: 'scheme-aims',
    conceptId: 'c9',
    difficulty: 'easy',
    terms: SCHEME_TERMS,
    noun: 'scheme',
    hint: 'Ask what the scheme gives: income, insurance, a market, transport, an incentive or a rebate.',
  }),
);

// ---------------------------------------------------------------- c9 medium: true or false

export const SECTOR_TF: Statement[] = [
  {
    text: 'India’s growth moved from agriculture to services without first going through a long stage led by industry.',
    truth: true,
    reason: 'Unlike the usual path of development, India largely bypassed the secondary sector.',
    mistake: 'Assumed India followed the usual path of development.',
    why: 'Services rose ahead of industry.',
  },
  {
    text: 'Knowledge-based services such as professional and technical services have driven the growth of the tertiary sector.',
    truth: true,
    reason: 'Their rapid expansion, helped by information technology, is behind the faster growth of services.',
    mistake: 'Did not know what drove services.',
    why: 'Information-intensive services expanded the most.',
  },
  {
    text: 'GST came into force on 1 July 2017, in place of many indirect taxes.',
    truth: true,
    reason: 'It is a single domestic indirect tax law for the whole country.',
    mistake: 'Did not know the date or role of GST.',
    why: 'It replaced many central and state indirect taxes.',
  },
  {
    text: 'The Foreign Investment Promotion Board was abolished in 2017.',
    truth: true,
    reason: 'A new regime, the Foreign Investment Facilitation Portal, took its place and made approvals simpler.',
    mistake: 'Thought the old board still exists.',
    why: 'It was replaced in May 2017.',
  },
  {
    text: 'India followed the usual path of agriculture, then industry, then services.',
    truth: false,
    reason: 'India’s sequence was agriculture, then services, then industry.',
    mistake: 'Assumed the usual sequence.',
    why: 'Services took the lead ahead of industry.',
  },
  {
    text: 'Small and fragmented holdings give Indian farmers a large marketable surplus.',
    truth: false,
    reason: 'They lead to subsistence farming, little marketable surplus and low incomes.',
    mistake: 'Reversed the effect of small holdings.',
    why: 'Small plots leave little to sell.',
  },
  {
    text: 'APEDA fixes the Minimum Support Price of crops.',
    truth: false,
    reason: 'APEDA is responsible for promoting exports of agricultural and processed food products.',
    mistake: 'Confused export promotion with price support.',
    why: 'APEDA is an export promotion body.',
  },
  {
    text: 'RoDTEP was introduced to tax exports more heavily.',
    truth: false,
    reason: 'It rebates hidden duties and taxes on exported goods so as to boost exports.',
    mistake: 'Took a rebate for a tax.',
    why: 'Its purpose is to remove taxes from exports.',
  },
];

export const tfSectorTemplate = own(
  tfStatementTemplate({
    name: 'tf-sectors',
    conceptId: 'c9',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is checking a statement on the structure of the economy.`, () => 'Consider this statement.'],
    statements: SECTOR_TF,
    hints: ['Remember India’s unusual sequence of sectors, and what each body or scheme is actually for.'],
  }),
);

// ---------------------------------------------------------------- c9 complex: reasoning with dated figures

const f = FIGURES;
const COST = 2400;
const rupees = (n: number) => formatRupees(n);

export const MSP_RIGHT = rupees(COST * f.mspMultiple);
export const RANK_GAIN = f.doingBusinessRankBefore - f.doingBusinessRank;

export const SECTOR_CASES: FixedMcq[] = [
  {
    prompt: `Services made up ${f.servicesShare}% of gross value added in ${f.servicesBasis} (published ${f.servicesAsOf}). Agriculture employed ${f.farmWorkers}% of workers in 2025 (published ${f.farmWorkersAsOf}). What do the two figures together show?`,
    correct: 'Output has moved to services much faster than workers have moved off the land.',
    wrong: [
      err('Agriculture is the largest source of output as well as of jobs.', 'Took the share of workers for the share of output.', 'The figure for agriculture is a share of workers; services hold the larger part of output.', true),
      err('Services employ most of the workers because they produce most of the output.', 'Took the share of output for the share of workers.', 'The share of output says nothing directly about the share of jobs.'),
      err('The two figures must be wrong, because a sector’s share of jobs always equals its share of output.', 'Thought the two shares must match.', 'Sectors differ widely in output per worker.'),
    ],
    working: 'One figure is a share of output, and the other is a share of workers. Compare them only for what they measure.',
    explanation: 'Services are the largest sector by output, while agriculture remains the largest source of livelihood.',
  },
  {
    prompt: `India ranked ${f.innovationRankFirst} in the Global Innovation Index of 2015 and ${f.innovationRank} in the index of ${f.innovationYear} (published ${f.innovationAsOf}). How should this be read?`,
    correct: 'India’s position improved, since a smaller rank number is a better rank.',
    wrong: [
      err('India’s position worsened, since the number has fallen.', 'Read a rank like a score.', 'In a ranking, a lower number means a higher place.', true),
      err('India is now in the top ten of the index.', 'Overstated the improvement.', `A rank of ${f.innovationRank} is well outside the top ten.`),
      err('Nothing can be said, because ranks cannot be compared over time.', 'Thought the two ranks tell nothing.', 'The two ranks show a clear rise in India’s relative position.'),
    ],
    working: `Rank ${f.innovationRankFirst} to rank ${f.innovationRank} is a move up the table.`,
    explanation: 'Fostering innovation through incubation, funding and stronger intellectual property rights is part of industrial policy, and the rise in rank is a sign of progress.',
  },
  {
    prompt: `India ranked ${f.doingBusinessRankBefore} in the Doing Business report of 2019 and ${f.doingBusinessRank} in the report of 2020 (published ${f.doingBusinessAsOf}), which was the last in the series. What was the change?`,
    correct: `A rise of ${RANK_GAIN} places`,
    wrong: [
      err(`A fall of ${RANK_GAIN} places`, 'Read the lower rank number as a fall.', 'In a ranking, a lower number is a higher place.', true),
      err(`A rise of ${f.doingBusinessRankBefore + f.doingBusinessRank} places`, 'Added the two ranks.', 'The change is the difference between the two ranks.'),
      err(`A rise of ${f.doingBusinessRank} places`, 'Took the new rank for the size of the change.', `The rank of ${f.doingBusinessRank} is a position; the change is ${f.doingBusinessRankBefore} less ${f.doingBusinessRank}.`),
    ],
    working: `${f.doingBusinessRankBefore} − ${f.doingBusinessRank} = ${RANK_GAIN} places up the table.`,
    explanation: 'Simpler procedures, digital government processes and fewer penalties for minor defaults were the focus of the Ease of Doing Business effort.',
  },
  {
    prompt: `Since the decision of ${f.mspAsOf}, the Minimum Support Price of a mandated crop is set at no less than ${f.mspMultiple} times the all-India weighted average cost of production. If that cost for a crop is ${rupees(COST)} a quintal, what is the Minimum Support Price at exactly that multiple?`,
    correct: MSP_RIGHT,
    wrong: [
      err(rupees(COST), 'Stopped at the cost and did not apply the multiple.', `The price is ${f.mspMultiple} times the cost, not the cost itself.`, true),
      err(rupees(COST * (1 + f.mspMultiple)), 'Added the multiple to the cost as a further amount.', `${f.mspMultiple} times the cost is the whole price; nothing is added on top.`),
      err(rupees(COST / f.mspMultiple), 'Divided by the multiple.', 'The price is above the cost, so the multiple is applied by multiplying.'),
    ],
    working: `${rupees(COST)} × ${f.mspMultiple} = ${MSP_RIGHT}.`,
    explanation: 'Price support is meant to give farmers certainty of returns above the cost of production.',
  },
  {
    prompt: 'A family in a village farms a very small plot and eats most of what it grows. Which difficulty of Indian agriculture does this show, and what follows?',
    correct: 'Subsistence farming on small holdings, which leaves little marketable surplus and little income.',
    wrong: [
      err('Excess marketable surplus, which pulls down the prices the family gets.', 'Reversed the position of a small holding.', 'A family that eats most of its crop has little to sell.', true),
      err('Too much farm machinery, which raises costs for the family.', 'Blamed mechanisation.', 'A very small plot is far from over-mechanised.'),
      err('Export competition, which has closed the family’s foreign market.', 'Gave a problem the family does not have.', 'With so little to sell, the family is not in the export market.'),
    ],
    working: 'Small plot, then subsistence, then little to sell, then low income.',
    explanation: 'Small and fragmented holdings limit the ability of farmers to take part in the market.',
  },
  {
    prompt: 'A small auto parts unit finds bank credit hard to get, imports costly inputs at a volatile exchange rate, and faces rising fuel prices. What do these have in common?',
    correct: 'They are all challenges faced by the industrial sector.',
    wrong: [
      err('They are all effects of the licence raj, which is still in force for such units.', 'Thought licensing still applies widely.', 'Licensing ended for nearly all industries after 1991.', true),
      err('They are all problems of the primary sector.', 'Placed a manufacturer in the wrong sector.', 'An auto parts unit belongs to the secondary sector.'),
      err('They are all gains from global integration.', 'Took costs for gains.', 'Each of the three raises costs or limits the unit.'),
    ],
    working: 'Credit for small units, reliance on imports with exchange rate swings, and high fuel prices are listed industrial challenges.',
    explanation: 'These are some of the constraints on Indian industry, along with weak infrastructure and strained labour relations.',
  },
];

export const sectorCaseTemplate = own(
  fixedMcqTemplate({
    name: 'sector-reasoning',
    conceptId: 'c9',
    difficulty: 'complex',
    items: SECTOR_CASES,
    hint: 'Read exactly what each figure measures, and place each firm or farmer in the right sector.',
  }),
);
