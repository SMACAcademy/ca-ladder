/**
 * E22 forms of foreign capital: its components (c1), what makes an investment direct (c2), the kinds
 * of FDI (c3), FDI against portfolio investment (c4) and the modes of FDI (c6). Modes overlap (an
 * acquisition is also brownfield), so a scene never offers a mode that also fits it.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { categoryTemplate, fixedMcqTemplate, pickTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { Category, FixedMcq, Sided, Statement, Term } from './E01.shared';
import { answerText, count, err, FDI, FPI, LINE_RULE, mcqMeta, numericMcq, own, PERCENT, readNumber, shows, STAKE_LINE, textMcq, withRetries, type McqBody, type OptionFormat } from './E22.shared';

// ---------------------------------------------------------------- c1 easy: terms

export const CAPITAL_TERMS: Term[] = [
  { term: 'Bilateral aid', definition: 'A grant passed directly from one government to another.', confused: 'Multilateral aid' },
  { term: 'Multilateral aid', definition: 'Funds pooled by many governments and channelled through an international organisation.', confused: 'Bilateral aid' },
  { term: 'Tied aid', definition: 'Assistance that comes with strict conditions on how the money is to be used.', confused: 'Untied aid' },
  { term: 'Untied aid', definition: 'Assistance that carries no conditions on how the money is to be used.', confused: 'Tied aid' },
  { term: 'Soft loan', definition: 'A loan on terms easier than the market offers, such as one from an affiliate of the World Bank.', confused: 'External commercial borrowing' },
  { term: 'External commercial borrowing', definition: 'Money a firm in the country raises as a loan from lenders abroad on commercial terms.', confused: 'Soft loan' },
  { term: 'Trade credit', definition: 'Time to pay that is allowed by the foreign party to a purchase of goods from abroad.', confused: 'External commercial borrowing' },
];

export const capitalTermTemplate = own(
  termTemplate({
    name: 'capital-term',
    conceptId: 'c1',
    difficulty: 'easy',
    terms: CAPITAL_TERMS,
    noun: 'form of foreign capital',
    hint: 'Ask who provides the money, on what terms, and whether it has to be repaid.',
  }),
);

// ---------------------------------------------------------------- c1 medium: which component

export const CAPITAL_FLOWS: Category[] = [
  {
    name: 'Foreign aid',
    meaning: 'Assistance from other governments or through international organisations, given as grants or on stated conditions.',
    confused: 'Borrowing',
    scenes: [
      'A group of donor countries pool money through an international organisation, which passes it to a poor country as a grant for rural clinics.',
      'A rich country’s government gives a neighbouring government a grant to rebuild schools after a flood, with nothing to repay.',
      'A foreign charitable agency makes a voluntary transfer of funds to a developing country for clean water, and nothing has to be repaid.',
    ],
  },
  {
    name: 'Borrowing',
    meaning: 'Loans that must be repaid, from governments, international institutions, commercial lenders or suppliers.',
    confused: 'Foreign aid',
    scenes: [
      'An Indian power company takes a five-year loan from a bank in Singapore, at a commercial rate of interest.',
      'A developing country’s government takes a loan from the Asian Development Bank to build a highway, and repays it over twenty years.',
      'An Indian importer of machinery is allowed 180 days by the foreign seller to pay for it.',
    ],
  },
  {
    name: 'Deposit from a non-resident Indian',
    meaning: 'Savings placed in Indian banks by Indians living abroad.',
    confused: 'Foreign portfolio investment',
    scenes: [
      'A nurse from Kerala who works in Dubai keeps savings in a non-resident account with a bank in Kochi.',
      'An Indian engineer settled in Canada puts money into a fixed deposit with a bank in Pune, as a non-resident customer.',
    ],
  },
  {
    name: 'Foreign portfolio investment',
    meaning: 'Purchases of financial assets through the capital market, with no control over the firm.',
    confused: 'Foreign direct investment',
    scenes: [
      'A pension fund in Norway buys 1% of the shares of a listed Indian bank through the stock exchange, purely for the expected return.',
      'A mutual fund in Japan spreads its money over small holdings in thirty listed Indian companies and has no say in running any of them.',
    ],
  },
  {
    name: 'Foreign direct investment',
    meaning: 'Investment that brings a lasting interest and a say in managing an enterprise in another country.',
    confused: 'Foreign portfolio investment',
    scenes: [
      'A Korean carmaker builds and runs its own assembly plant near Chennai.',
      'A Swedish furniture company sets up a wholly owned company in Hyderabad and runs its stores there for the long term.',
    ],
  },
];

export const capitalFlowTemplate = own(
  categoryTemplate({
    name: 'capital-flow-scene',
    conceptId: 'c1',
    difficulty: 'medium',
    categories: CAPITAL_FLOWS,
    ask: 'Which component of foreign capital is this?',
    hint: 'Is it a gift, a debt, a deposit, a financial holding, or a stake in running a business?',
  }),
);

// ---------------------------------------------------------------- c2 easy: true or false

export const FDI_BASICS_TF: Statement[] = [
  { text: 'FDI reflects a lasting interest of an investor in an enterprise in another economy.', truth: true, reason: 'FDI rests on a long-term relationship and a significant influence over the enterprise’s management.', mistake: 'Thought FDI is a passing purchase of shares.', why: 'The lasting interest is what sets direct investment apart.' },
  { text: 'FDI includes earnings that a foreign-owned firm keeps and reinvests.', truth: true, reason: 'FDI has three components: equity capital, reinvested earnings and intra-company loans.', mistake: 'Counted only fresh equity as FDI.', why: 'Profit left in the affiliate adds to the direct investor’s stake.' },
  { text: 'A foreign direct investor may be an individual, a company, a trust or a government agency.', truth: true, reason: 'Direct investors can be of many kinds, including individuals, firms, trusts and government bodies, or any mix of these.', mistake: 'Thought only large companies make FDI.', why: 'What counts is the lasting interest, not who the investor is.' },
  { text: 'Dealings between the direct investor and the enterprise after the first investment also count as direct investment.', truth: true, reason: 'Direct investment covers the first transaction and all later ones between them and among affiliated enterprises.', mistake: 'Counted only the first transaction.', why: 'The relationship goes on after the first deal.' },
  { text: 'Loans between a foreign parent and its affiliate lie outside FDI.', truth: false, reason: 'Intra-company loans are one of the three components of FDI, with equity capital and reinvested earnings.', mistake: 'Treated an intra-company loan as ordinary borrowing.', why: 'Loans inside the group are other direct capital.' },
  { text: 'FDI gives the investor no say in managing the enterprise.', truth: false, reason: 'The direct investor seeks control over decisions to the extent of its equity participation.', mistake: 'Gave FDI the feature of portfolio investment.', why: 'Having no say is the mark of portfolio investment.' },
  { text: 'FDI means buying a foreign government’s bonds for the interest they pay.', truth: false, reason: 'Buying bonds for a return is portfolio investment; FDI is a stake in an enterprise with a lasting interest.', mistake: 'Took a financial purchase for direct investment.', why: 'A bond gives no share in running an enterprise.' },
  { text: 'Only a company can make FDI, never an individual.', truth: false, reason: 'Individuals, groups, trusts and government agencies can all be direct investors.', mistake: 'Narrowed the meaning of direct investor.', why: 'An individual can also hold a controlling stake abroad.' },
];

export const tfFdiBasicsTemplate: Template<TfQuestion> = own(
  tfStatementTemplate({
    name: 'tf-fdi-basics',
    conceptId: 'c2',
    difficulty: 'easy',
    leads: [() => 'Here is a statement about foreign direct investment.', (c) => `${c.who} writes this sentence in a revision note on capital movements.`],
    statements: FDI_BASICS_TF,
    hints: ['FDI is a lasting stake with a say in management, made up of equity, reinvested earnings and intra-company loans.'],
  }),
);

// ---------------------------------------------------------------- c2 medium: the stake after an issue

const LISTED_FIRMS = ['Nilgiri Textiles Ltd.', 'Sahyadri Cables Ltd.', 'Narmada Polymers Ltd.', 'Konark Pumps Ltd.', 'Vindhya Tiles Ltd.', 'Godavari Foods Ltd.'] as const;
const INVESTOR_HOMES = ['Germany', 'Japan', 'Singapore', 'the Netherlands', 'France'] as const;

const classOf = (stake: number) => (stake >= STAKE_LINE ? FDI : FPI);
const otherClass = (c: string) => (c === FDI ? FPI : FDI);
const stakeOption = (stake: number, c: string) => `${PERCENT.text(stake)} of the equity: ${c}`;

/** New shares that put the stake exactly on the line, just under it, or clearly on either side. */
function issueFor(rng: Rng): { before: number; issued: number } | null {
  const shape = rng.pick(['on-the-line', 'between-the-bases', 'clearly-below', 'clearly-above'] as const);
  if (shape === 'on-the-line') {
    const issued = rng.int(2, 8) * 100000;
    return { before: (issued * (100 - STAKE_LINE)) / STAKE_LINE, issued };
  }
  const before = rng.int(8, 40) * 500000;
  if (shape === 'between-the-bases') {
    // Below the line on the shares after the issue, at or above it on the shares before.
    const low = Math.ceil((before * STAKE_LINE) / 100 / 10000);
    const high = Math.floor((before * STAKE_LINE) / (100 - STAKE_LINE) / 10000 - 0.001);
    if (high < low) return null;
    return { before, issued: rng.int(low, high) * 10000 };
  }
  const pct = shape === 'clearly-below' ? rng.int(3, 8) : rng.int(12, 25);
  return { before, issued: Math.round((before * pct) / 100 / 10000) * 10000 };
}

export const stakeLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('stake-after-issue', 'c2', 'medium'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const issue = issueFor(rng);
    if (issue === null) return null;
    const { before, issued } = issue;
    const after = before + issued;
    const stake = (issued * 100) / after;
    const onPreBase = (issued * 100) / before;
    const rest = 100 - stake;
    // A stake that only rounds to the line would read as being on it.
    if (stake !== STAKE_LINE && Math.abs(stake - STAKE_LINE) < 0.1) return null;
    const firm = rng.pick(LISTED_FIRMS);
    const home = rng.pick(INVESTOR_HOMES);
    const right = classOf(stake);
    return textMcq(rng, {
      prompt: { text: `${firm}, a listed Indian company, has ${count(before)} equity shares in issue. It issues a further ${count(issued)} equity shares, all of them to a company based in ${home} that held none before. What stake has the foreign company taken, and how is it classed?` },
      conventions: [LINE_RULE, 'The company has equity shares only, with no convertible instruments.', 'Give the percentage correct to two decimal places.'],
      hints: ['The new shares are part of the total after the issue, so add them before you divide.', `Then compare the stake with the ${STAKE_LINE}% line.`],
      working: [
        { title: 'Shares after the issue', text: `${count(before)} + ${count(issued)} = ${count(after)}` },
        { title: 'Stake', text: `${count(issued)} ÷ ${count(after)} = ${PERCENT.text(stake)}` },
        { title: 'Class', text: `${PERCENT.text(stake)} is ${stake >= STAKE_LINE ? 'at or above' : 'below'} the ${STAKE_LINE}% line, so it is ${right}.` },
      ],
      explanation: `The stake is measured on the capital after the issue: ${PERCENT.text(stake)}, which makes it ${right}.`,
      correct: stakeOption(stake, right),
      errors: [
        err(stakeOption(stake, otherClass(right)), 'Put the stake on the wrong side of the line.', `A stake of ${STAKE_LINE}% or more is ${FDI}; a stake below it is ${FPI}.`, true),
        err(stakeOption(onPreBase, classOf(onPreBase)), 'Divided by the shares before the issue.', 'The stake is measured on the capital after the issue, which includes the new shares.'),
        err(stakeOption(rest, classOf(rest)), 'Gave the share left with the old shareholders.', 'That is what the earlier shareholders keep, not what the foreign company has taken.'),
      ],
    });
  }),
  verify(q) {
    const before = readNumber(/has ([\d,]+) equity shares/.exec(q.prompt.text)?.[1]);
    const issued = readNumber(/further ([\d,]+) equity shares/.exec(q.prompt.text)?.[1]);
    const stake = 100 / (1 + before / issued);
    const c = stake >= STAKE_LINE ? FDI : FPI;
    return shows(q, stake) && answerText(q).endsWith(`: ${c}`);
  },
};

// ---------------------------------------------------------------- c2 complex: adding up FDI

const CRORE: OptionFormat = {
  dp: 0,
  text: (n) => `₹ ${count(n)} crore`,
  roundingNote: 'Figures in the options are rounded to the nearest crore.',
};

export const ROW_EQUITY = 'Equity capital brought in by foreign parent companies';
export const ROW_REINVESTED = 'Profits of foreign-owned firms kept in the business';
export const ROW_LOANS = 'Loans from foreign parent companies to their Indian affiliates';
export const ROW_PORTFOLIO = 'Listed shares bought by foreign funds, each stake below the direct-investment line';
export const ROW_DEPOSITS = 'Deposits from non-resident Indians';

export const fdiTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('fdi-from-components', 'c2', 'complex'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const equity = rng.int(30, 90) * 10;
    const reinvested = rng.int(8, 30) * 10;
    const loans = rng.int(4, 18) * 10;
    const portfolio = rng.int(10, 40) * 10;
    const deposits = rng.int(6, 25) * 10;
    const answer = equity + reinvested + loans;
    const rows: [string, number][] = [
      [ROW_EQUITY, equity],
      [ROW_REINVESTED, reinvested],
      [ROW_LOANS, loans],
      [ROW_PORTFOLIO, portfolio],
      [ROW_DEPOSITS, deposits],
    ];
    return numericMcq(rng, {
      prompt: {
        text: 'The foreign capital flows of an economy for a year are shown below. How much of this counts as foreign direct investment?',
        tables: [{ head: ['Flow', 'Amount'], rows: rng.shuffle(rows).map(([label, n]) => [label, CRORE.text(n)]) }],
      },
      conventions: ['All the flows shown are inflows for the same year.'],
      hints: ['FDI has three components. Find them among the five rows.', 'Profit kept in the business and loans inside a group are both direct capital.'],
      working: [
        { title: 'The three components', text: 'Equity capital, reinvested earnings and intra-company loans.' },
        { title: 'Add them', text: `${CRORE.text(equity)} + ${CRORE.text(reinvested)} + ${CRORE.text(loans)} = ${CRORE.text(answer)}` },
        { title: 'Leave out', text: 'Portfolio purchases and non-resident deposits are foreign capital, but not direct investment.' },
      ],
      explanation: `FDI is equity capital plus reinvested earnings plus intra-company loans: ${CRORE.text(answer)}.`,
      answer,
      format: CRORE,
      errors: [
        err(equity, 'Counted only fresh equity.', 'Reinvested earnings and intra-company loans are also components of FDI.', true),
        err(equity + reinvested, 'Left out the intra-company loans.', 'Loans between a foreign parent and its affiliate are other direct capital, so they count.'),
        err(equity + loans, 'Left out the reinvested earnings.', 'Profit kept in the business adds to the direct investor’s stake, so it counts.'),
        err(answer + portfolio, 'Added the portfolio purchases.', 'Stakes below the line are portfolio investment, not direct investment.'),
        err(answer + portfolio + deposits, 'Added every row.', 'All five rows are foreign capital, but only three are direct investment.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const amount = (label: string) => readNumber(rows.find((r) => r[0] === label)?.[1]);
    return rows.length === 5 && shows(q, amount(ROW_EQUITY) + amount(ROW_REINVESTED) + amount(ROW_LOANS));
  },
};

// ---------------------------------------------------------------- c3 easy: kinds by name

export const KIND_TERMS: Term[] = [
  { term: 'Horizontal FDI', definition: 'The investor sets up abroad the same type of business that it runs at home.', confused: 'Vertical FDI' },
  { term: 'Vertical FDI', definition: 'The investor takes up an activity abroad that differs from its main business but supplements it.', confused: 'Horizontal FDI' },
  { term: 'Conglomerate FDI', definition: 'The investor goes into a business abroad that has no link with its existing business.', confused: 'Vertical FDI' },
  { term: 'Two-way FDI', definition: 'Countries invest in each other, each in the industries where it is the more advanced.', confused: 'Horizontal FDI' },
];

export const kindTermTemplate = own(
  termTemplate({
    name: 'fdi-kind-term',
    conceptId: 'c3',
    difficulty: 'easy',
    terms: KIND_TERMS,
    noun: 'kind of FDI',
    hint: 'Compare the business abroad with the business at home: the same, linked, or unrelated?',
  }),
);

// ---------------------------------------------------------------- c3 medium: kinds in a scene

export const KIND_SCENES: Category[] = [
  {
    name: 'Horizontal FDI',
    meaning: 'The same type of business as at home, set up in a foreign country.',
    confused: 'Vertical FDI',
    scenes: [
      'An Indian maker of two-wheelers, which makes only two-wheelers, sets up a plant in Vietnam to make two-wheelers for buyers there.',
      'A hotel chain in Jaipur opens hotels of the same style in Malaysia.',
      'A mobile phone service provider from Sweden starts offering the same mobile service in India.',
    ],
  },
  {
    name: 'Vertical FDI',
    meaning: 'A different activity abroad that supplements the investor’s main business.',
    confused: 'Horizontal FDI',
    scenes: [
      'An Indian tyre maker buys a share of a rubber plantation in Indonesia to secure its raw material.',
      'A carmaker from Japan buys into a company in Thailand that makes the seat frames its cars use.',
      'A steel company from Jamshedpur acquires an interest in an iron ore mine in Australia that will feed its furnaces.',
    ],
  },
  {
    name: 'Conglomerate FDI',
    meaning: 'A business abroad that is unrelated to the investor’s existing business, often through a joint venture.',
    confused: 'Vertical FDI',
    scenes: [
      'An Indian biscuit maker, with no experience of energy, joins a Spanish firm to run a wind farm in Spain.',
      'A cement company from Rajasthan invests in a hospital chain in Kenya, in a joint venture with a local operator.',
      'A Korean shipbuilder puts money into a fashion label in Italy, a field it has never worked in.',
    ],
  },
  {
    name: 'Two-way FDI',
    meaning: 'Reciprocal investment between countries, each in the industries where it is stronger.',
    confused: 'Horizontal FDI',
    scenes: [
      'Country A leads in computers and Country B leads in cars. The two countries build up reciprocal investments: A in the computer industry of B, and B in the car industry of A.',
      'Country P is ahead in medicines and Country Q in machine tools, and the two countries are investing in each other’s economies in these fields.',
    ],
  },
];

export const kindSceneTemplate = own(
  categoryTemplate({
    name: 'fdi-kind-scene',
    conceptId: 'c3',
    difficulty: 'medium',
    categories: KIND_SCENES,
    ask: 'Which kind of FDI does this show?',
    hint: 'Set the business abroad beside the investor’s business at home, and see whether the flow runs one way or both.',
  }),
);

// ---------------------------------------------------------------- c4 easy: FDI or FPI

export const FDI_SIDE = 'FDI';
export const FPI_SIDE = 'FPI';

export const FDI_FPI_ITEMS: Sided[] = [
  { text: 'It creates factories, plant and other physical assets.', side: FDI_SIDE, why: 'Direct investment goes into real assets used for production.', mistake: 'Gave real assets to portfolio investment.' },
  { text: 'The investor stays for the long term.', side: FDI_SIDE, why: 'A direct investor has a lasting interest in the enterprise.', mistake: 'Thought portfolio money stays for long.', trap: true },
  { text: 'It is hard to pull out at short notice.', side: FDI_SIDE, why: 'Plant and machinery cannot be sold off in a day.', mistake: 'Thought portfolio money is hard to withdraw.' },
  { text: 'It often brings technology along with the money.', side: FDI_SIDE, why: 'A direct investor runs the business, so its know-how comes with it.', mistake: 'Thought technology moves with share purchases.' },
  { text: 'It directly affects jobs and wages in the host country.', side: FDI_SIDE, why: 'Running a production unit means hiring workers.', mistake: 'Thought buying securities creates jobs directly.' },
  { text: 'The investor has a significant influence on management.', side: FDI_SIDE, why: 'Control over decisions is part of direct investment.', mistake: 'Gave influence over management to portfolio investors.', trap: true },
  { text: 'It is only a holding of financial assets.', side: FPI_SIDE, why: 'Portfolio investment buys shares, bonds and similar securities.', mistake: 'Thought direct investment is only a financial holding.', trap: true },
  { text: 'It is generally held for short periods.', side: FPI_SIDE, why: 'Portfolio investors shift their money as prospects change.', mistake: 'Thought direct investment is short term.' },
  { text: 'It can be withdrawn easily.', side: FPI_SIDE, why: 'Securities can be sold quickly in the capital market.', mistake: 'Thought direct investment is easy to withdraw.' },
  { text: 'It is largely speculative.', side: FPI_SIDE, why: 'Portfolio money chases returns and moves when confidence changes.', mistake: 'Called direct investment speculative.' },
  { text: 'The sole aim is a good return on securities.', side: FPI_SIDE, why: 'Such an investor wants safety, appreciation and return, not control.', mistake: 'Thought direct investors seek nothing but a return on securities.' },
  { text: 'It is not concerned with making goods or providing services.', side: FPI_SIDE, why: 'Portfolio investment only holds securities; it does not itself produce anything.', mistake: 'Thought direct investment stays out of production.', trap: true },
  { text: 'The investor has no wish to vote or to manage the company.', side: FPI_SIDE, why: 'A portfolio investor does not seek to control the company.', mistake: 'Thought a direct investor stays out of management.', trap: true },
];

export const fdiOrFpiTemplate = own(
  pickTemplate({
    name: 'fdi-or-fpi',
    conceptId: 'c4',
    difficulty: 'easy',
    asks: { [FDI_SIDE]: 'Which of these is a feature of foreign direct investment?', [FPI_SIDE]: 'Which of these is a feature of foreign portfolio investment?' },
    leads: [(c) => `${c.who} is comparing the two main forms of foreign investment.`, () => 'Foreign investment may be direct or portfolio.', (c) => `A class in ${c.town} is sorting the features of foreign investment.`],
    items: FDI_FPI_ITEMS,
    hints: ['FDI builds and runs a business for the long term. FPI holds securities and can leave quickly.'],
  }),
);

// ---------------------------------------------------------------- c4 complex: reasoning

export const FDI_FPI_CASES: FixedMcq[] = [
  {
    prompt: 'Investors in a developing country suddenly lose confidence. Which foreign capital is most likely to leave quickly, and why?',
    correct: 'Portfolio capital, because securities can be sold fast and the money moved abroad.',
    wrong: [
      err('Direct investment, because factories can be sold in a day.', 'Reversed the two forms.', 'Plant and machinery are hard to sell quickly, so direct investment is slow to leave.', true),
      err('Neither, because foreign capital cannot leave a country.', 'Thought capital is locked in.', 'Portfolio capital has a tendency to shift quickly from one country to another.'),
      err('Direct investment, because it is speculative.', 'Called direct investment speculative.', 'Portfolio investment is the speculative form.'),
    ],
    working: 'Portfolio holdings are liquid and depend on confidence, so they can move out quickly and may even cause a crisis in the host country.',
    explanation: 'Portfolio capital is short term and speculative, so a loss of confidence can send it out of a country quickly.',
  },
  {
    prompt: 'Why does a large inflow of portfolio capital show up first in the balance of payments and the exchange rate, and not in output?',
    correct: 'It is financial capital: it buys securities and does not itself build productive capacity.',
    wrong: [
      err('It goes directly into new factories, which take years to build.', 'Treated it as real capital.', 'Building factories is direct investment; portfolio capital buys financial assets.', true),
      err('It is a grant, so it adds nothing to output.', 'Took it for foreign aid.', 'Portfolio capital is an investment made for a return, not a grant.'),
      err('It can only come from foreign governments.', 'Took it for an inter-government flow.', 'It comes largely from individuals and institutions through the capital market.'),
    ],
    working: 'Money crossing the border affects foreign exchange at once, but buying securities adds no plant and no jobs of itself.',
    explanation: 'Portfolio flows are financial capital, so their immediate effects are on the balance of payments or the exchange rate, not on production.',
  },
  {
    prompt: 'A portfolio investor weighs each company separately and moves money when a company’s prospects change. Why does this make portfolio investment speculative?',
    correct: 'The holding depends on changing prospects, not on a lasting link with the company.',
    wrong: [
      err('The investor is bound to hold the shares for a fixed long term.', 'Gave portfolio investment a long-term commitment.', 'It is held only while prospects look good, which is what makes it speculative.', true),
      err('The investor controls the company’s management.', 'Gave it the control of direct investment.', 'A portfolio investor has no intention of managing the company.'),
      err('The investor must buy physical assets.', 'Gave it the assets of direct investment.', 'A portfolio investor buys financial assets.'),
    ],
    working: 'Each holding is judged on its own, and the money moves as soon as the prospects do.',
    explanation: 'A portfolio investor has no lasting interest in the company, so holdings shift with prospects.',
  },
  {
    prompt: 'A foreign company buys shares in a listed Indian firm, appoints directors and helps shape its strategy for years. A foreign fund buys a much smaller holding in the same firm, for the dividend. What separates the two investments?',
    correct: 'The first shows a lasting interest and influence on management; the second is purely a financial investment.',
    wrong: [
      err('Both are direct investment, because both are in shares.', 'Classed the investment by the instrument.', 'Shares can be either; what matters is the lasting interest, the influence and the size of the stake.', true),
      err('Both are portfolio investment, because both are in shares.', 'Classed the investment by the instrument.', 'A stake that shapes strategy for years shows a lasting interest.'),
      err('The first is foreign aid and the second is borrowing.', 'Used the wrong components of foreign capital.', 'Neither is a grant or a loan; both are investments.'),
    ],
    working: 'Control and a long-term relationship mark direct investment. A small holding for a return marks portfolio investment.',
    explanation: 'The same instrument, a share, can be direct or portfolio. The intention, influence and stake decide which.',
  },
];

export const fdiFpiReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'fdi-fpi-reasoning',
    conceptId: 'c4',
    difficulty: 'complex',
    items: FDI_FPI_CASES,
    hint: 'Ask whether the money built something and has a say in running it, or simply holds a security.',
  }),
);

// ---------------------------------------------------------------- c6 easy: modes by name

export const MODE_TERMS: Term[] = [
  { term: 'Greenfield investment', definition: 'A parent company builds fresh production capacity abroad from the ground up.', confused: 'Brownfield investment' },
  { term: 'Brownfield investment', definition: 'FDI that puts existing infrastructure to use instead of building new.', confused: 'Greenfield investment' },
  { term: 'Joint venture', definition: 'A foreign investor and another firm share the ownership of a business.', confused: 'Equity injection' },
  { term: 'Equity injection', definition: 'New share capital is put into a company that already exists abroad.', confused: 'Joint venture' },
  { term: 'Opening a subsidiary', definition: 'A parent sets up a separate company abroad that it controls.', confused: 'Joint venture' },
];

export const modeTermTemplate = own(
  termTemplate({
    name: 'fdi-mode-term',
    conceptId: 'c6',
    difficulty: 'easy',
    terms: MODE_TERMS,
    noun: 'mode of FDI',
    hint: 'Ask whether the investor builds new, uses what exists, shares ownership or adds capital.',
  }),
);

// ---------------------------------------------------------------- c6 medium: modes in a scene

const GREEN = 'Greenfield investment';
const BROWN = 'Brownfield investment';
const JV = 'Joint venture with a foreign company';
const INJECTION = 'Equity injection';
const CONTROL = 'Acquiring a controlling interest';
const MERGER = 'Merger';

export const MODE_SCENES: Category[] = [
  {
    name: GREEN,
    meaning: 'New capacity built from the ground up by the parent.',
    confused: BROWN,
    scenes: [
      'A Japanese carmaker buys empty farmland in Gujarat and builds a new plant on it to start production for the first time.',
      'An Indian drug company clears a vacant plot in Brazil and builds its own new factory there.',
    ],
  },
  {
    name: BROWN,
    meaning: 'Existing infrastructure put to use, by merging, acquiring or leasing, in place of building new.',
    confused: GREEN,
    scenes: [
      'A German engineering firm takes a long lease on an idle factory in Pune and refits it for its own products.',
      'A foreign airport operator leases an existing Indian airport and upgrades its terminal, with no new airport built.',
    ],
  },
  {
    name: JV,
    meaning: 'A business owned together with another firm.',
    confused: INJECTION,
    scenes: [
      'A French food company and an Indian dairy cooperative agree to own and run a new cheese business together, each holding half.',
      'A Korean battery maker and an Indian scooter maker form a jointly owned company, sharing its profits and its risks.',
    ],
    alsoFits: [GREEN, BROWN],
  },
  {
    name: INJECTION,
    meaning: 'New share capital put into a company that already exists.',
    confused: CONTROL,
    scenes: [
      'A Dutch parent subscribes to more shares of the Indian company it already runs, to strengthen that company’s capital.',
      'A Singapore parent puts fresh share capital into its existing overseas affiliate in Chennai, with no change in who controls it.',
    ],
  },
  {
    name: CONTROL,
    meaning: 'Enough shares of an existing company bought to direct it.',
    confused: INJECTION,
    scenes: [
      'An American retailer buys 60% of the shares of an Indian supermarket chain from its promoters and takes charge of the board.',
      'An Indian steel company buys 51% of a Thai steel company from its owners, which remains a separate company.',
    ],
    alsoFits: [BROWN, MERGER],
  },
  {
    name: MERGER,
    meaning: 'Two companies combined into one.',
    confused: JV,
    scenes: [
      'A British bank and an Indian bank combine their businesses into one company, and the two old names disappear.',
      'A Swiss cement group and an Indian cement company are combined into a single company by a scheme approved by their shareholders.',
    ],
    alsoFits: [BROWN, CONTROL],
  },
];

export const modeSceneTemplate = own(
  categoryTemplate({
    name: 'fdi-mode-scene',
    conceptId: 'c6',
    difficulty: 'medium',
    categories: MODE_SCENES,
    ask: 'Which mode of FDI best describes this?',
    hint: 'What happens to existing assets and companies: nothing built on, used as they are, shared, topped up, taken over or combined?',
  }),
);
