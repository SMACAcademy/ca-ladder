/**
 * E23 banks on the reform years: the early liberalisation of the 1980s (c5), the crisis of 1991 and
 * the aims of the reforms (c6), and the reform measures by area (c7). All dates and figures here are
 * historic. Present-day limits on foreign investment are left out: they change by notification.
 */
import { err } from '../shared/objective';
import { categoryTemplate, fixedMcqTemplate, pickTemplate, termTemplate } from './E01.shared';
import type { Category, FixedMcq, Sided, Term } from './E01.shared';
import { own } from './E23.shared';

// ---------------------------------------------------------------- c5 easy: terms

export const BROAD_BANDING = 'Broad-banding';
export const DELICENSING = 'Delicensing';

export const EARLY_REFORM_TERMS: Term[] = [
  { term: BROAD_BANDING, definition: 'Letting a firm change its product mix within existing capacity without a fresh licence.', confused: DELICENSING },
  { term: DELICENSING, definition: 'Removing the need for an industrial licence, as was done for 25 broad categories of industry in 1985.', confused: BROAD_BANDING },
  { term: 'MODVAT', definition: 'Replacing multipoint excise duties by a modified value-added tax, which cut the tax on inputs.', confused: 'Raising the MRTP limit' },
  { term: 'Open General Licence list', definition: 'A list of items that could be imported without a specific licence.', confused: DELICENSING },
  { term: 'Reforms by stealth', definition: 'A name for the ad hoc, little-publicised liberalisation of the 1980s.', confused: 'Open General Licence list' },
  { term: 'Raising the MRTP limit', definition: 'Lifting the asset limit for regulation of large firms from ₹ 20 crore to ₹ 100 crore.', confused: 'MODVAT' },
  { term: 'SEBI of 1988', definition: 'A capital market body set up by a government resolution, without statutory backing at first.', confused: 'Reforms by stealth' },
];

export const earlyReformTermTemplate = own(
  termTemplate({
    name: 'early-reform-terms',
    conceptId: 'c5',
    difficulty: 'easy',
    terms: EARLY_REFORM_TERMS,
    noun: 'measure of the 1980s',
    hint: 'The early reforms touched industry, trade and taxation, one small step at a time.',
  }),
);

// ---------------------------------------------------------------- c5 complex: reasoning

export const EARLY_REFORM_CASES: FixedMcq[] = [
  {
    prompt: 'In the late 1980s, an engineering firm wants to turn part of its line from scooters to motorcycles, using its existing capacity and without applying for a new licence. Which measure allows this?',
    correct: BROAD_BANDING,
    wrong: [
      err(DELICENSING, 'Confused the two licensing reforms.', 'Delicensing takes an industry out of licensing; this firm stays licensed and changes its product mix.', true),
      err('MODVAT', 'Picked a tax measure.', 'MODVAT dealt with excise duties on inputs, not with what a firm may produce.'),
      err('The Open General Licence list', 'Picked an import measure.', 'That list covered imports, not a firm’s product mix.'),
    ],
    working: 'A change of product mix within existing capacity, with no fresh licence, is what broad-banding allowed.',
    explanation: 'Broad-banding gave firms flexibility to respond to demand without going through licensing again.',
  },
  {
    prompt: 'Measured by its real effective exchange rate, the rupee depreciated by about 30 per cent from 1985-86 to 1989-90. What was the likely effect on trade?',
    correct: 'Exports became more competitive, which eased the pressure on foreign exchange.',
    wrong: [
      err('Imports became cheaper, which raised the demand for foreign exchange.', 'Reversed the effect of depreciation on imports.', 'A weaker rupee makes imports dearer in rupees.', true),
      err('Exports became dearer abroad, which cut foreign earnings.', 'Reversed the effect of depreciation on exports.', 'A weaker rupee makes Indian goods cheaper for foreign buyers.'),
      err('Trade did not change, because the exchange rate has no effect on trade.', 'Ignored the link between the rate and trade.', 'A realistic exchange rate helped exports to expand.'),
    ],
    working: 'A weaker rupee means more rupees for each dollar earned, so exporters can sell at lower foreign prices.',
    explanation: 'A realistic exchange rate helped exports and reduced the strain on foreign exchange needed for imports.',
  },
  {
    prompt: 'The reforms of the 1980s lifted growth, yet private investment stayed held back. Why?',
    correct: 'They were piecemeal, and tangled licensing, public sector reservation and heavy controls remained.',
    wrong: [
      err('They had already removed every control, so nothing was left to reform.', 'Took the early steps for the full package of 1991.', 'Most controls stayed in place until the 1990s.', true),
      err('Private firms had no wish to invest at any time.', 'Blamed firms for what the rules prevented.', 'The rules and reservations inhibited investment.'),
      err('Foreign firms had taken over all the industries open to private firms.', 'Assumed foreign competition was allowed.', 'Foreign investment and competition were still kept out.'),
    ],
    working: 'A limited change at the edge leaves the core of the controls untouched.',
    explanation: 'The structural distortions stayed, so the early reforms could not release private investment in full.',
  },
  {
    prompt: 'Average GDP growth was about 3.5 per cent from 1950 to 1980, and 5.7 and 5.8 per cent in the sixth and seventh plans. What is the fairest reading?',
    correct: 'Even limited reforms went with growth above the earlier trend.',
    wrong: [
      err('The reforms of 1991 had already produced the higher growth of those plans.', 'Dated the higher growth to the wrong reforms.', 'The sixth and seventh plans ran from 1980 to 1990, before the reforms of 1991.', true),
      err('Growth in the two plans was lower than in the earlier decades.', 'Misread the figures.', 'Both 5.7 and 5.8 are above 3.5.'),
      err('Growth could not rise until foreign investment was fully open.', 'Ignored the figures given.', 'Growth rose in the 1980s while foreign investment was still restricted.'),
    ],
    working: 'Compare 5.7 and 5.8 with 3.5, and note that those plans ended in 1990.',
    explanation: 'The early reforms bore fruit in the form of higher growth in the 1980s than in the three decades before.',
  },
  {
    prompt: 'What was the most lasting contribution of the reforms of the 1980s?',
    correct: 'They gave policy makers confidence in markets and laid the foundation for the reforms of the 1990s.',
    wrong: [
      err('They formed a comprehensive package that ended licensing for good.', 'Took the early steps for the package of 1991.', 'They were limited and had no clear road map.', true),
      err('They restored the planned, closed economy of the 1950s.', 'Reversed the direction of the reforms.', 'They were aimed at changing the inward-oriented approach.'),
      err('They ended the need for any government regulation.', 'Overstated the reforms.', 'The belief that grew was in well-regulated competitive markets.'),
    ],
    working: 'Limited success persuaded those in charge that markets could be trusted with more.',
    explanation: 'The liberalisation of the 1980s was the necessary foundation for the wider and more organised reforms that followed.',
  },
];

export const earlyReformCaseTemplate = own(
  fixedMcqTemplate({
    name: 'early-reform-reasoning',
    conceptId: 'c5',
    difficulty: 'complex',
    items: EARLY_REFORM_CASES,
    hint: 'The reforms of the 1980s were real but limited; do not give them what belongs to 1991.',
  }),
);

// ---------------------------------------------------------------- c6 medium: stabilisation or structure

export const STABILISATION = 'stabilisation';
export const STRUCTURAL = 'structural';

const STAB_SLIP = 'Took a short-term correction for a long-term change in the structure of the economy.';
const STRUCT_SLIP = 'Took a long-term change in structure for a short-term correction.';

export const REFORM_KINDS: Sided[] = [
  { text: 'Cutting the fiscal deficit', side: STABILISATION, why: 'It deals at once with the excess demand behind the crisis.', mistake: STAB_SLIP, trap: true },
  { text: 'Bringing inflation down', side: STABILISATION, why: 'It is one of the two short-term problems the measures addressed.', mistake: STAB_SLIP },
  { text: 'Correcting the adverse balance of payments', side: STABILISATION, why: 'It is one of the two short-term problems the measures addressed.', mistake: STAB_SLIP },
  { text: 'Reducing excess domestic demand', side: STABILISATION, why: 'Excess demand caused the surge in imports, so it had to be reduced quickly.', mistake: STAB_SLIP },
  { text: 'Ending industrial licensing', side: STRUCTURAL, why: 'It removes a lasting rigidity and raises competition over the long run.', mistake: STRUCT_SLIP, trap: true },
  { text: 'Allowing new private banks', side: STRUCTURAL, why: 'It changes the structure of banking, and the gains build up over time.', mistake: STRUCT_SLIP },
  { text: 'Reducing and simplifying tariffs in phases', side: STRUCTURAL, why: 'It makes the economy more competitive and continues over many years.', mistake: STRUCT_SLIP },
  { text: 'Deregulating interest rates', side: STRUCTURAL, why: 'It changes how the financial system works, for the long term.', mistake: STRUCT_SLIP },
];

export const reformKindTemplate = own(
  pickTemplate({
    name: 'stabilise-or-structure',
    conceptId: 'c6',
    difficulty: 'medium',
    asks: {
      [STABILISATION]: 'Which of these is a stabilisation measure?',
      [STRUCTURAL]: 'Which of these is a structural reform?',
    },
    leads: [(c) => `${c.who} is sorting the reforms of 1991 into two groups.`, (c) => `A commerce class in ${c.town} is studying the reform package.`],
    items: REFORM_KINDS,
    hints: ['Stabilisation is short term and deals with inflation and the balance of payments; structural reform is long term and continuing, and removes rigidities.'],
  }),
);

// ---------------------------------------------------------------- c6 complex: reasoning

export const CRISIS_CASES: FixedMcq[] = [
  {
    prompt: 'In 1991, India’s foreign exchange reserves fell to about $1.2 billion, barely enough for two weeks of imports. How is this best described?',
    correct: 'A balance of payments crisis, which was the main trigger for the reforms.',
    wrong: [
      err('A sign of strength, because low reserves mean that foreign exchange is being used well.', 'Read a low reserve as a strength.', 'Two weeks of import cover left the country close to being unable to pay.', true),
      err('A crisis in farming caused by the failure of the monsoon.', 'Named the crisis of the 1960s.', 'The trouble in 1991 was on the fiscal and external side.'),
      err('A bank run caused by the opening of private banks.', 'Placed a reform before the crisis.', 'New private banks came after the reforms began.'),
    ],
    working: 'Reserves are what a country uses to pay for imports. Two weeks’ cover means an external payments crisis.',
    explanation: 'The fall in reserves was the major context that set off the reforms.',
  },
  {
    prompt: 'In the 1980s, government revenue expenditure kept running above revenue receipts, and the gap was filled by borrowing at home and abroad. What followed?',
    correct: 'Public debt swelled, and a large part of revenue had to go to interest payments.',
    wrong: [
      err('Debt fell, because borrowing brought money into the treasury.', 'Forgot that borrowing has to be repaid.', 'A loan adds to debt even as it brings in cash.', true),
      err('Interest payments disappeared, because the loans were spent at once.', 'Ignored the cost of debt.', 'Interest is due for as long as the debt stands.'),
      err('Revenue receipts rose above expenditure, which ended the deficit.', 'Reversed the position stated.', 'Persistent deficits were the very problem.'),
    ],
    working: 'Deficit, then debt, then interest, then less revenue left for anything else.',
    explanation: 'Persistent large deficits made the fiscal position unsustainable and fed the crisis of 1991.',
  },
  {
    prompt: 'India turned to the International Monetary Fund in the crisis. What came with its support?',
    correct: 'Stringent conditions: corrective policy measures before further drawings could be made.',
    wrong: [
      err('Unconditional grants that never had to be repaid.', 'Took the borrowing for a gift.', 'It was external borrowing, and it came with conditions.', true),
      err('Control of Indian banks by the Fund.', 'Overstated the conditions.', 'The conditions concerned policy measures, not ownership of banks.'),
      err('A ban on all further imports into India.', 'Reversed the aim.', 'Opening up was the direction of the reforms.'),
    ],
    working: 'The Fund lends on terms: it asks for corrective policy before it releases more money.',
    explanation: 'The Fund’s conditions were among the reasons for the drastic reforms.',
  },
  {
    prompt: 'Which pair gives the two main objectives of the reforms of 1991?',
    correct: 'Moving to a market-oriented economy, and stabilising the economy by cutting the fiscal deficit.',
    wrong: [
      err('Widening the public sector, and tightening import licensing.', 'Gave the policies of the planning era.', 'The reforms moved away from central direction and control.', true),
      err('Moving to a market-oriented economy, and raising the fiscal deficit to lift demand.', 'Got the fiscal aim backwards.', 'Excess demand was part of the crisis, so the deficit had to come down.'),
      err('Stabilising the economy, and bringing all banks under the state.', 'Added a measure of the 1960s.', 'The reforms brought in private banks and more competition.'),
    ],
    working: 'One aim changes the system for the long term, and the other fixes the immediate imbalance.',
    explanation: 'The aims were a market-friendly economy and macroeconomic stabilisation by a substantial cut in the fiscal deficit.',
  },
  {
    prompt: 'Which events abroad taught Indian policy makers a lesson around 1991?',
    correct: 'The collapse of the Soviet Union and the success of China’s outward-oriented policies.',
    wrong: [
      err('The success of the Soviet Union and the failure of China’s outward-oriented policies.', 'Reversed both events.', 'The Soviet Union collapsed, and China’s outward policies succeeded.', true),
      err('The success of closed economies across Asia.', 'Reversed the lesson.', 'The lesson favoured outward orientation.'),
      err('The fall in world oil prices during the Gulf war.', 'Reversed the oil shock.', 'Oil prices rose with the Gulf war, which added to the strain.'),
    ],
    working: 'One model failed and the other succeeded by opening up, which pointed away from central control.',
    explanation: 'These events strengthened the case for market orientation and external openness.',
  },
];

export const crisisCaseTemplate = own(
  fixedMcqTemplate({
    name: 'crisis-reasoning',
    conceptId: 'c6',
    difficulty: 'complex',
    items: CRISIS_CASES,
    hint: 'Trace it: deficits, then debt and interest, then the oil shock, then reserves running out and conditions from the lender.',
  }),
);

// ---------------------------------------------------------------- c7 easy: terms

export const REFORM_TERMS: Term[] = [
  { term: 'Disinvestment', definition: 'Sale of part of the government’s shareholding in public sector enterprises.', confused: 'Devaluation' },
  { term: 'Negative list', definition: 'An import approach in which everything is free except the items named.', confused: 'Positive list' },
  { term: 'Positive list', definition: 'An import approach in which only the items named are free of licensing.', confused: 'Negative list' },
  { term: 'Current account convertibility', definition: 'Freedom to exchange rupees at the market rate for trade, travel, education and the like.', confused: 'Managed float' },
  { term: 'Managed float', definition: 'An exchange rate set in the market, with official action when needed.', confused: 'Devaluation' },
  { term: 'Devaluation', definition: 'An official cut in the value of a currency under a fixed exchange rate.', confused: 'Managed float' },
  { term: 'Prudential norms', definition: 'Rules on classifying assets, disclosing income and providing for bad debts, so that bank accounts show a true picture.', confused: 'Disinvestment' },
];

export const reformTermTemplate = own(
  termTemplate({
    name: 'reform-terms',
    conceptId: 'c7',
    difficulty: 'easy',
    terms: REFORM_TERMS,
    noun: 'term of the 1991 reforms',
    hint: 'Ask whether the term is about shares, imports, the exchange rate or bank accounts.',
  }),
);

// ---------------------------------------------------------------- c7 medium: which area of reform?

export const FISCAL = 'Fiscal reform';
export const MONETARY = 'Monetary and banking reform';
export const CAPITAL_MARKET = 'Capital market reform';
export const INDUSTRIAL = 'New Industrial Policy';
export const TRADE = 'Trade policy reform';

export const REFORM_AREAS: Category[] = [
  {
    name: FISCAL,
    meaning: 'Measures that raise revenue and curb spending, so as to bring down the deficit.',
    confused: MONETARY,
    scenes: [
      'The government builds a stable tax structure and presses for better compliance.',
      'The government removes subsidies it no longer considers necessary, to bring the deficit down.',
      'For the sake of fiscal discipline, the government and the Reserve Bank agree in 1994 to phase out the easy route of financing the deficit by creating money.',
    ],
  },
  {
    name: MONETARY,
    meaning: 'Measures that make banks more efficient and competitive, such as freer interest rates and lower reserve requirements.',
    confused: FISCAL,
    scenes: [
      'Banks get more freedom to set the rates on their loans and deposits.',
      'The CRR and the SLR are brought down, as a committee on banking had recommended.',
      'Banks may open, move or close branches with much less official permission.',
    ],
  },
  {
    name: CAPITAL_MARKET,
    meaning: 'Measures that give the market for shares and securities an independent regulator.',
    confused: TRADE,
    scenes: [
      'In 1992, the regulator of securities gets statutory recognition.',
      'An independent regulator is charged with making the market for shares transparent, so that funds flow to their best uses.',
    ],
  },
  {
    name: INDUSTRIAL,
    meaning: 'Measures that deregulate industry, such as ending licensing and narrowing the areas reserved for the public sector.',
    confused: CAPITAL_MARKET,
    scenes: [
      'Licensing is dropped for all industries except 18.',
      'The areas reserved for the public sector are cut to eight.',
      'The provisions of the MRTP Act on mergers and takeovers are repealed, so large firms no longer need prior approval to expand.',
    ],
  },
  {
    name: TRADE,
    meaning: 'Measures that open foreign trade, such as dismantling quantitative limits and reducing tariffs.',
    confused: INDUSTRIAL,
    scenes: [
      'Quantitative limits on imports and exports are dismantled.',
      'The peak rate of customs duty is cut in stages over the following years.',
      'Export duties are removed so that Indian goods can compete better abroad.',
    ],
  },
];

export const reformAreaTemplate = own(
  categoryTemplate({
    name: 'reform-area',
    conceptId: 'c7',
    difficulty: 'medium',
    categories: REFORM_AREAS,
    ask: 'Which area of the 1991 reforms does this belong to?',
    hint: 'Ask who is affected: the budget, the banks, the securities market, the factory or the border.',
  }),
);
