/**
 * E22 why capital moves and what it does: reasons and host-country determinants (c5), benefits to the
 * host country (c7), problems and safeguards (c8), and FDI in India with overseas direct investment
 * (c9). Routes are taught as mechanisms; no cap or yearly flow is asked.
 */
import type { TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { categoryTemplate, fixedMcqTemplate, pickTemplate, statementTemplate, tfStatementTemplate } from './E01.shared';
import type { Category, FixedMcq, Sided, Statement } from './E01.shared';
import { err, own } from './E22.shared';

// ---------------------------------------------------------------- c5 easy: attracts or discourages

export const ATTRACTS = 'Attracts';
export const DISCOURAGES = 'Discourages';

export const HOST_FACTORS: Sided[] = [
  { text: 'A large market with fast-rising incomes', side: ATTRACTS, why: 'Investors go where buyers are many and spending is growing.', mistake: 'Did not see a growing market as a pull.' },
  { text: 'Political stability and a favourable investment climate', side: ATTRACTS, why: 'A long-term investor wants the rules to stay settled.', mistake: 'Thought politics does not matter to an investor.' },
  { text: 'Special economic zones and an openness to foreign capital', side: ATTRACTS, why: 'Preferential systems make entry and operation easier.', mistake: 'Took openness for a burden.' },
  { text: 'Secure access to minerals and other raw materials', side: ATTRACTS, why: 'Firms invest abroad to reach resources and earn from processing them.', mistake: 'Did not see resources as a motive.' },
  { text: 'Good social amenities and a high quality of life', side: ATTRACTS, why: 'Managers and their families prefer a place with good amenities.', mistake: 'Thought only costs matter.' },
  { text: 'Skilled workers and sound physical infrastructure', side: ATTRACTS, why: 'Production abroad needs both to run efficiently.', mistake: 'Did not count these as assets of the host country.' },
  { text: 'High inflation and a volatile exchange rate', side: DISCOURAGES, why: 'Both make the return on an investment uncertain.', mistake: 'Thought rising prices attract investors.', trap: true },
  { text: 'Poor infrastructure and low labour skills', side: DISCOURAGES, why: 'Both raise the cost of running a business.', mistake: 'Thought a lack of facilities invites investors.' },
  { text: 'Bureaucracy, corruption and slow legal formalities', side: DISCOURAGES, why: 'These add “hassle costs” to every step of a project.', mistake: 'Took red tape for a safeguard that helps investors.', trap: true },
  { text: 'Weak property rights and difficulty in enforcing contracts', side: DISCOURAGES, why: 'An investor needs to be sure its assets and agreements are safe.', mistake: 'Did not see legal risk as a deterrent.' },
  { text: 'A small market with little potential for growth', side: DISCOURAGES, why: 'There are few buyers now and few to come.', mistake: 'Thought any market attracts investors.' },
  { text: 'Double taxation and frequent industrial disputes', side: DISCOURAGES, why: 'Both cut into the return on the investment.', mistake: 'Did not count these as costs to the investor.' },
];

export const hostFactorTemplate = own(
  pickTemplate({
    name: 'attracts-or-discourages',
    conceptId: 'c5',
    difficulty: 'easy',
    asks: { [ATTRACTS]: 'Which of these tends to attract foreign direct investment?', [DISCOURAGES]: 'Which of these tends to discourage foreign direct investment?' },
    leads: [(c) => `${c.who} is listing what foreign investors look at in a host country.`, () => 'A foreign firm is comparing countries for a new unit.', (c) => `A seminar in ${c.town} is discussing how a country can win foreign investment.`],
    items: HOST_FACTORS,
    hints: ['Would this make the return on a long-term project larger and safer, or smaller and less certain?'],
  }),
);

// ---------------------------------------------------------------- c5 medium: what the firm is after

const MARKET = 'Market-seeking FDI';
const RESOURCE = 'Resource- or asset-seeking FDI';
const EFFICIENCY = 'Efficiency-seeking FDI';
const TARIFF_WALL = 'Getting behind the tariff wall';
const RISK = 'Risk diversification';

export const MOTIVES: Category[] = [
  {
    name: MARKET,
    meaning: 'Investing to reach the buyers of the host country: its size, income and growth.',
    confused: EFFICIENCY,
    scenes: [
      'A Japanese maker of air conditioners opens a plant in India because Indian incomes are rising and tens of millions of homes will soon want its product.',
      'An American food chain enters Indonesia after studying the country’s large young population and how its tastes are changing.',
    ],
  },
  {
    name: RESOURCE,
    meaning: 'Investing to reach raw materials, skilled people or created assets such as brand names.',
    confused: MARKET,
    scenes: [
      'An Indian refiner buys a share in an oil field in Africa to be sure of its crude supply.',
      'An Indian tea company buys a well-known British tea brand to own the name.',
      'A software group from Germany opens a unit in Bengaluru to reach the city’s skilled engineers.',
    ],
  },
  {
    name: EFFICIENCY,
    meaning: 'Investing to lower the cost of production, after allowing for productivity, across a regional or global network.',
    confused: RESOURCE,
    scenes: [
      'A garment group compares several countries on labour cost adjusted for productivity, power and transport, and moves its stitching to the one with the lowest cost per shirt.',
      'A car parts maker places one plant in each member of a regional trade group, so that each plant makes one part for the whole network at the lowest cost.',
    ],
  },
  {
    name: TARIFF_WALL,
    meaning: 'Producing inside a country to escape its high import duties.',
    confused: EFFICIENCY,
    scenes: [
      'A foreign motorcycle maker finds that a heavy import duty keeps its machines out of a country, so it builds a plant inside that country.',
      'A country bans imports of a certain medicine, so a foreign maker sets up production within that country to go on selling there.',
    ],
    alsoFits: [MARKET],
  },
  {
    name: RISK,
    meaning: 'Spreading operations across countries so that a slump in one hurts less.',
    confused: MARKET,
    scenes: [
      'A firm with all its plants in one country opens units in two other regions, so that a recession at home will hit it less hard.',
      'After a bad slump at home, a company spreads its production across three continents to soften the next downturn.',
    ],
  },
];

export const motiveTemplate = own(
  categoryTemplate({
    name: 'fdi-motive-scene',
    conceptId: 'c5',
    difficulty: 'medium',
    categories: MOTIVES,
    ask: 'What is the main motive for this investment?',
    hint: 'Is the firm after customers, inputs, lower unit cost, a way round import barriers, or safety?',
  }),
);

// ---------------------------------------------------------------- c5 complex: reasoning

export const MOTIVE_CASES: FixedMcq[] = [
  {
    prompt: 'A country offers foreign firms a very low rate of tax, but its power supply fails daily, its courts take years and its government changes often. What is the likely result?',
    correct: 'Little FDI comes, because low tax cannot make up for a fragile environment.',
    wrong: [
      err('Heavy FDI comes, because tax alone decides where firms invest.', 'Treated tax as the only factor.', 'Tax is one determinant among many, and it cannot make up for a generally unattractive environment.', true),
      err('Heavy FDI comes, because poor infrastructure lowers costs.', 'Read a weakness as a saving.', 'Infrastructure lags raise costs and discourage investment.'),
      err('Only portfolio investors are barred by law from entering.', 'Brought in a rule that the case does not state.', 'Nothing here bars anyone; the problem is the environment.'),
    ],
    working: 'Low tax is a pull, but weak infrastructure, slow courts and political instability are strong pushes the other way.',
    explanation: 'Tax differentials can support FDI, but a low tax burden cannot compensate for a fragile environment.',
  },
  {
    prompt: 'A firm owns a valuable patent. It could license a foreign producer to use it, but it opens its own unit abroad instead. What reason best explains this?',
    correct: 'It wants to keep direct control of its know-how and protect the quality of its product.',
    wrong: [
      err('It wants to give its patent away to the host country.', 'Reversed the motive.', 'Direct control keeps the patent in the firm’s own hands.', true),
      err('A foreign unit needs no capital.', 'Thought direct investment is free.', 'Opening a unit abroad needs far more capital than licensing does.'),
      err('Patents have no value once they cross a border.', 'Thought the asset is worthless abroad.', 'The firm invests because its firm-specific asset lets it outperform local firms.'),
    ],
    working: 'A licence hands the knowledge to another producer. A subsidiary keeps it in the firm.',
    explanation: 'Firms invest directly to retain control over patents and skills and to keep quality and service consistent.',
  },
  {
    prompt: 'A steel group buys iron ore mines abroad so that its ore keeps arriving at the lowest possible price. How is this best described?',
    correct: 'Control of a strategic raw material, usually a form of vertical integration',
    wrong: [
      err('Horizontal investment, because the group makes steel at home', 'Looked only at the group’s main business.', 'Mining is a different activity that supplies steelmaking, so it is vertical.', true),
      err('Portfolio investment, because ore is a commodity', 'Took a real asset for a financial one.', 'Owning and running mines is direct investment.'),
      err('Conglomerate investment, because mining is unrelated to steel', 'Missed the link between the two.', 'Ore is an input of steel, so the two activities are related.'),
    ],
    working: 'Ore feeds the furnaces, so the mines supplement the main business.',
    explanation: 'Securing a strategic input is usually a form of vertical integration.',
  },
  {
    prompt: 'A firm sees a promising foreign rival growing in its main export market and buys it. What is this best called?',
    correct: 'A defensive investment, to head off future competition and the loss of export markets',
    wrong: [
      err('A philanthropic investment, to help the rival’s workers', 'Took a competitive move for charity.', 'The aim here is to protect the firm’s own position.', true),
      err('A portfolio investment, to earn a dividend', 'Took a takeover for a financial holding.', 'Buying the rival outright brings control, which is direct investment.'),
      err('Foreign aid, because it brings capital to the rival’s country', 'Used the wrong component of foreign capital.', 'Aid is assistance; this is an investment made for the firm’s own gain.'),
    ],
    working: 'The purchase removes a future rival and protects the firm’s export sales.',
    explanation: 'Firms may acquire a promising foreign firm, or invest defensively, to preserve their competitive position.',
  },
];

export const motiveReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'fdi-motive-reasoning',
    conceptId: 'c5',
    difficulty: 'complex',
    items: MOTIVE_CASES,
    hint: 'Look for the investor’s real aim, then weigh every pull against every push.',
  }),
);

// ---------------------------------------------------------------- c7 easy: benefit or problem

export const BENEFIT = 'Benefit';
export const PROBLEM = 'Problem';

export const FDI_EFFECTS: Sided[] = [
  { text: 'Domestic firms are pushed to cut costs and improve quality.', side: BENEFIT, why: 'Competition from foreign firms rewards innovation and efficiency.', mistake: 'Saw competition only as a harm.' },
  { text: 'New technology spreads beyond the foreign firm itself.', side: BENEFIT, why: 'Spill-over effects raise the host country’s production possibilities.', mistake: 'Thought technology stays locked inside the foreign firm.' },
  { text: 'Backward and forward linkages create indirect jobs.', side: BENEFIT, why: 'Suppliers and services around a foreign unit also take on workers.', mistake: 'Counted only the jobs at the unit itself.' },
  { text: 'Foreign firms use their global networks to promote the host’s exports.', side: BENEFIT, why: 'Marketing strength abroad helps the country earn foreign exchange.', mistake: 'Did not see the export gain.' },
  { text: 'Ancillary units come up around the foreign firm.', side: BENEFIT, why: 'They bring new jobs and new skills for workers.', mistake: 'Thought foreign firms buy nothing locally.' },
  { text: 'The market power of domestic monopolies is weakened.', side: BENEFIT, why: 'New competition can raise output and bring prices down.', mistake: 'Took the fall of a monopoly for a loss.', trap: true },
  { text: 'Capital-intensive methods employ few workers in a labour-abundant country.', side: PROBLEM, why: 'Such technology does little for poverty and unemployment.', mistake: 'Took capital-intensive methods for a benefit in every country.', trap: true },
  { text: 'Investment crowds into states that are already well endowed.', side: PROBLEM, why: 'That can widen regional disparity.', mistake: 'Thought foreign capital always spreads evenly.' },
  { text: 'Large repatriation of profits strains the balance of payments.', side: PROBLEM, why: 'Foreign exchange flows out and the home currency weakens.', mistake: 'Saw only the inflow and not the later outflow.', trap: true },
  { text: 'Production shifts towards non-essential items for the elite.', side: PROBLEM, why: 'High profit orientation can distort the pattern of production.', mistake: 'Thought profit always serves the country’s needs.' },
  { text: 'Natural resources are over-exploited and the environment suffers.', side: PROBLEM, why: 'Critics hold foreign firms responsible for such damage.', mistake: 'Took faster use of resources for efficiency.' },
  { text: 'A foreign sector grows that is far ahead of the rest of the economy.', side: PROBLEM, why: 'This can lead to a dual economy.', mistake: 'Did not see the split between the two sectors.' },
];

export const effectPickTemplate = own(
  pickTemplate({
    name: 'benefit-or-problem',
    conceptId: 'c7',
    difficulty: 'easy',
    asks: { [BENEFIT]: 'Which of these is a benefit of FDI to the host country?', [PROBLEM]: 'Which of these is a potential problem of FDI for the host country?' },
    leads: [(c) => `${c.who} is preparing for a debate on foreign investment.`, () => 'FDI has its supporters and its critics.', (c) => `A college in ${c.town} is discussing foreign capital.`],
    items: FDI_EFFECTS,
    hints: ['Ask whether the point raises efficiency, jobs or exports, or whether it weakens jobs, balance or independence in the host country.'],
  }),
);

// ---------------------------------------------------------------- c7 complex: statements on the benefits

export const BENEFIT_STATEMENTS: Statement[] = [
  { text: 'International capital lets a country invest more than its own savings could support.', truth: true, reason: 'More capital to work with labour and other resources can raise output and GDP.', mistake: 'Thought investment is limited to domestic savings.', why: 'Foreign capital adds to what domestic savings can fund.' },
  { text: 'FDI may have an advantage over external borrowing for the balance of payments.', truth: true, reason: 'It brings in foreign exchange and is taken to be more favourable to the balance of payments than borrowing.', mistake: 'Treated FDI as just another debt.', why: 'FDI is not a loan with fixed repayments.' },
  { text: 'New tax revenue from foreign projects depends on the host country’s being able to apply effective tax measures.', truth: true, reason: 'Foreign projects become a source of revenue for development only if the taxes can be collected.', mistake: 'Thought the revenue comes on its own.', why: 'Tax holidays or weak collection can remove this gain.' },
  { text: 'Competition among governments for FDI has helped to promote reforms.', truth: true, reason: 'To attract investors, governments improve legal systems and macroeconomic policies.', mistake: 'Did not connect the search for FDI with reform.', why: 'Countries compete for FDI by improving their institutions.' },
  { text: 'FDI can lower consumer prices where it brings the economies of scale that domestic firms could not finance.', truth: true, reason: 'Large-scale production needs capital that domestic firms may lack, and its lower costs can reach consumers.', mistake: 'Thought foreign capital can only raise prices.', why: 'Scale lowers cost per unit.' },
  { text: 'Every inflow of FDI brings all the benefits, and in the same measure.', truth: false, reason: 'The gains do not occur in all cases, nor in the same magnitude.', mistake: 'Thought the benefits are automatic.', why: 'Results differ with the country and the investment.' },
  { text: 'FDI creates only the jobs inside the foreign firm’s own factory.', truth: false, reason: 'Backward and forward linkages also create indirect jobs, and the multiplier spreads income further.', mistake: 'Counted only direct employment.', why: 'Suppliers and services take on workers too.' },
  { text: 'Foreign competition always strengthens domestic monopolies.', truth: false, reason: 'More competition weakens the market power of domestic monopolies.', mistake: 'Reversed the effect of competition.', why: 'New rivals reduce a monopolist’s power.' },
  { text: 'It has been settled that the benefits of FDI always outweigh its costs.', truth: false, reason: 'No general verdict is possible; each country and each investment has to be judged on its own.', mistake: 'Gave a general verdict.', why: 'The balance depends on the case.' },
  { text: 'The new technology of FDI raises output only inside the foreign firm.', truth: false, reason: 'Spill-over effects usually spread beyond the foreign firm to the host country’s other firms.', mistake: 'Ignored the spill-over.', why: 'Workers and suppliers carry the know-how outwards.' },
];

export const benefitStatementTemplate = own(
  statementTemplate({
    name: 'benefit-statements',
    conceptId: 'c7',
    difficulty: 'complex',
    leads: [(c) => `${c.who} is judging claims about what FDI does for a host country.`, () => 'Read these statements about the gains from FDI.', (c) => `A policy group in ${c.town} is reviewing these statements.`],
    statements: BENEFIT_STATEMENTS,
    hints: ['Benefits are real but not automatic, and they spread beyond the foreign firm itself.'],
    keyTexts: ['Every inflow of FDI brings all the benefits, and in the same measure.', 'It has been settled that the benefits of FDI always outweigh its costs.'],
  }),
);

// ---------------------------------------------------------------- c8 medium: name the problem

export const PROBLEMS: Category[] = [
  {
    name: 'Crowding out',
    meaning: 'Foreign firms’ borrowing in the host country raises interest rates, and domestic investment falls.',
    confused: 'Instability in the balance of payments',
    scenes: [
      'Foreign firms borrow heavily from banks in the host country. Interest rates rise, and small local firms drop their expansion plans.',
      'Lenders in a developing country prefer foreign firms as safer borrowers, so local manufacturers find loans dearer and invest less.',
    ],
  },
  {
    name: 'Instability in the balance of payments',
    meaning: 'Foreign exchange comes in at first, and later flows out as imported inputs and repatriated profits.',
    confused: 'Crowding out',
    scenes: [
      'A foreign car plant first brought in dollars. Now it imports most of its parts and sends large profits home, and the rupee is under pressure.',
      'A wave of foreign firms keep buying from their usual overseas suppliers and remitting profits, so the host country’s currency weakens.',
    ],
  },
  {
    name: 'Dual economy',
    meaning: 'A developed foreign sector sits beside an underdeveloped domestic sector.',
    confused: 'Regional disparity',
    scenes: [
      'A poor country has modern foreign-owned export units with high pay, and beside them a domestic sector that stays backward and is untouched by them.',
    ],
  },
  {
    name: 'Regional disparity',
    meaning: 'Foreign capital goes to the regions already rich in resources and infrastructure, and the gaps widen.',
    confused: 'Dual economy',
    scenes: [
      'Nearly all foreign investment in a country goes to two coastal states with good ports and power, while its inland states fall further behind.',
    ],
  },
  {
    name: 'Inappropriate technology',
    meaning: 'Capital-intensive methods in a labour-abundant country create few jobs.',
    confused: 'Dual economy',
    scenes: [
      'In a country with many unemployed people, a foreign firm opens a highly automated factory that needs only a few dozen workers.',
    ],
  },
  {
    name: 'Worsening commodity terms of trade',
    meaning: 'Export prices fall relative to import prices when a large exporter sells much more.',
    confused: 'Instability in the balance of payments',
    scenes: [
      'Foreign firms expand copper exports from a country that is a major world seller. The world price of copper falls, while the prices of its imports stay the same.',
    ],
  },
  {
    name: 'Off-shoring',
    meaning: 'Firms shift jobs and operations abroad for lower costs, and employment suffers at home.',
    confused: 'Inappropriate technology',
    scenes: [
      'A company in a rich country closes its call centre at home and moves the work to a cheaper country, and its home staff lose their jobs.',
    ],
  },
  {
    name: 'Loss of sovereignty',
    meaning: 'A large foreign sector gains so much power that the host country loses control over domestic policies.',
    confused: 'Regional disparity',
    scenes: [
      'A few giant foreign firms have grown so strong in a small poor country that they can shape its laws and its government’s decisions.',
    ],
  },
];

export const problemSceneTemplate = own(
  categoryTemplate({
    name: 'fdi-problem-scene',
    conceptId: 'c8',
    difficulty: 'medium',
    categories: PROBLEMS,
    ask: 'Which problem linked with FDI does this show?',
    hint: 'Trace the chain in the scene: what happened first, and who ended up worse off?',
  }),
);

// ---------------------------------------------------------------- c8 complex: reasoning

export const PROBLEM_CASES: FixedMcq[] = [
  {
    prompt: 'FDI into a country first makes its currency stronger, and years later the currency is under pressure from the same investors. Why?',
    correct: 'Foreign exchange comes in with the investment, and later goes out as imported inputs and repatriated profits.',
    wrong: [
      err('FDI always strengthens a currency, so the pressure must have another cause.', 'Saw only the inflow.', 'Imported inputs and repatriated profits put a strain on the balance of payments.', true),
      err('FDI is a debt, so it must be repaid in full on a fixed date.', 'Took FDI for borrowing.', 'FDI has no fixed repayment; the strain comes from imports and repatriation.'),
      err('Foreign investors are paid out of the host country’s tax revenue.', 'Named a payment that does not arise.', 'Profits come from the firm’s own business.'),
    ],
    working: 'First an inflow raises the currency. Later outflows for inputs and profits weaken it.',
    explanation: 'The balance of payments gain may be narrowed by these later outflows, and the instability can upset long-term planning.',
  },
  {
    prompt: 'When can FDI in an export industry worsen a host country’s commodity terms of trade?',
    correct: 'When the country is a large seller of that export, so extra exports push its price down relative to import prices.',
    wrong: [
      err('Whenever FDI raises exports, whatever the country’s share of the world market.', 'Left out the condition.', 'A small seller cannot move the world price; the country must be large in that export.', true),
      err('When export prices rise faster than import prices.', 'Reversed the terms of trade.', 'That would be an improvement, as the terms of trade are export prices divided by import prices.'),
      err('Only when FDI goes into industries producing for the home market.', 'Named the wrong kind of investment.', 'The effect comes from investment in export-oriented goods.'),
    ],
    working: 'Commodity terms of trade = export prices ÷ import prices. More exports by a large seller lower the numerator.',
    explanation: 'The harm needs both conditions: export-oriented investment, and a country large in the sale of that export.',
  },
  {
    prompt: 'Wages in foreign firms rise quickly, and local firms raise theirs to keep their staff. Their productivity does not rise. What is the likely effect on the local firms?',
    correct: 'They become less competitive, which can hurt the country’s industrial development.',
    wrong: [
      err('They become more competitive, because higher pay always raises output.', 'Assumed productivity rises with pay.', 'The case says productivity does not rise, so unit costs go up.', true),
      err('Nothing changes, because wages do not affect costs.', 'Left wages out of costs.', 'Wages are a cost, and they rise here without more output.'),
      err('They gain monopoly power over the foreign firms.', 'Reversed who holds the advantage.', 'It is the foreign firms that hold the advantage here.'),
    ],
    working: 'Higher wages with no rise in productivity mean higher cost per unit.',
    explanation: 'Wage escalation without productivity growth cuts domestic firms’ competitiveness.',
  },
  {
    prompt: 'A country wants the gains from FDI but fears its costs. Which of these is a safeguard that governments use?',
    correct: 'Requiring a minimum share of local employees and of local inputs',
    wrong: [
      err('Offering a full tax holiday with no conditions', 'Took an incentive for a safeguard.', 'A tax holiday costs the host country revenue; it does not limit the costs of FDI.', true),
      err('Allowing unlimited repatriation of profits at once', 'Reversed the safeguard.', 'Governments may instead put a ceiling on repatriation.'),
      err('Opening every key sector to foreign firms', 'Reversed the safeguard.', 'Certain key sectors may instead be reserved for domestic firms.'),
    ],
    working: 'Performance requirements aim to improve the ratio of benefits to costs.',
    explanation: 'Safeguards include local content and local employment rules, reserved sectors, ceilings on repatriation and export requirements.',
  },
  {
    prompt: 'Critics complain that high-paying creative work stays at the parent company’s head office. Which claimed benefit of FDI does this question?',
    correct: 'Human resource development in the host country',
    wrong: [
      err('Foreign exchange earned through exports', 'Linked the complaint to foreign exchange.', 'The complaint is about skills and jobs, not exports.', true),
      err('Tax revenue from foreign projects', 'Linked the complaint to tax.', 'Nothing in the complaint concerns taxes.'),
      err('Lower prices through economies of scale', 'Linked the complaint to prices.', 'Nothing in the complaint concerns prices.'),
    ],
    working: 'If the host country gets only routine management jobs, the new skills that were promised may not arrive.',
    explanation: 'Work needing expertise tends to stay at home, so the promised development of skills may not come about.',
  },
];

export const problemReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'fdi-problem-reasoning',
    conceptId: 'c8',
    difficulty: 'complex',
    items: PROBLEM_CASES,
    hint: 'Follow the mechanism step by step, and check each condition the claim depends on.',
  }),
);

// ---------------------------------------------------------------- c9 medium: true or false on India

export const INDIA_TF: Statement[] = [
  { text: 'Under the automatic route, a foreign investor needs no prior approval from the Government or the Reserve Bank of India.', truth: true, reason: 'The automatic route is the entry route on which investment goes ahead without prior approval.', mistake: 'Thought every foreign investment needs prior approval.', why: 'Prior approval is the mark of the government route.' },
  { text: 'Under the government route, a foreign investor needs prior approval from the Government.', truth: true, reason: 'The government route is the entry route on which investment needs prior approval, and the investment must meet the conditions of that approval.', mistake: 'Swapped the two routes.', why: 'The name of the route says whose approval is needed.' },
  { text: 'FDI is a non-debt source of finance for India’s development.', truth: true, reason: 'FDI is an investment, not a loan, so it has no fixed schedule of repayment.', mistake: 'Took FDI for borrowing.', why: 'A debt is repaid on set terms; an equity stake is not.' },
  { text: 'Overseas direct investment means Indian companies investing in enterprises abroad.', truth: true, reason: 'It is outbound FDI: capital goes from India to a host country abroad.', mistake: 'Took outbound investment for inbound.', why: 'Overseas means that India is the home country here.' },
  { text: 'Every FDI into India must first be approved by the Government.', truth: false, reason: 'Under the automatic route, investment goes ahead without prior approval.', mistake: 'Applied the government route to all FDI.', why: 'Prior approval is needed only on the government route.' },
  { text: 'India has shut the automatic route, so FDI can come only by the government route.', truth: false, reason: 'A foreign investor may enter by either route, depending on the sector.', mistake: 'Thought there is only one route.', why: 'Both routes are in use.' },
  { text: 'FDI is allowed in every sector of the Indian economy.', truth: false, reason: 'Some activities, such as chit funds and Nidhi companies, are closed to foreign investment.', mistake: 'Thought no sector is closed.', why: 'A short list of sectors is prohibited.' },
  { text: 'Overseas direct investment means foreign companies investing in India.', truth: false, reason: 'Foreign companies investing in India is inbound FDI; overseas direct investment is Indian companies investing abroad.', mistake: 'Swapped inbound and outbound.', why: 'The direction of the flow decides.' },
];

export const tfIndiaTemplate: Template<TfQuestion> = own(
  tfStatementTemplate({
    name: 'tf-india-routes',
    conceptId: 'c9',
    difficulty: 'medium',
    leads: [() => 'Here is a statement about foreign investment and India.', (c) => `${c.who} writes this sentence in a note on FDI in India.`],
    statements: INDIA_TF,
    hints: ['There are two entry routes, a few closed sectors, and two directions of flow: inbound and outbound.'],
  }),
);

// ---------------------------------------------------------------- c9 complex: reasoning

export const INDIA_CASES: FixedMcq[] = [
  {
    prompt: 'A foreign company wants to invest in an Indian sector that is open under the automatic route. What must it do about approval before it invests?',
    correct: 'It needs no prior approval from the Government or the Reserve Bank of India.',
    wrong: [
      err('It must get prior approval from the Government.', 'Applied the government route.', 'Prior approval is the mark of the government route, not of the automatic route.', true),
      err('It must get a special Act passed by Parliament.', 'Thought each investment needs a law.', 'Entry routes are set out in the rules; no Act is needed for each investment.'),
      err('It cannot invest at all.', 'Treated the sector as prohibited.', 'The sector is open; the question says so.'),
    ],
    working: 'The automatic route is the entry route without prior approval.',
    explanation: 'On the automatic route, the investment goes ahead without prior approval.',
  },
  {
    prompt: 'Which of these activities is closed to foreign direct investment in India?',
    correct: 'Chit funds and Nidhi companies',
    wrong: [
      err('Manufacture of motor cars', 'Thought a major industry is closed.', 'Car manufacture has received large foreign investment in India.', true),
      err('Information technology services', 'Thought a major industry is closed.', 'Information technology is one of the main receivers of FDI in India.'),
      err('Telecommunication services', 'Thought a major industry is closed.', 'Telecommunication has received large foreign investment in India.'),
    ],
    working: 'Chit funds and Nidhi companies are savings and lending arrangements among their own members, and both are on the short list of prohibited activities.',
    explanation: 'A short list of activities, including chit funds and Nidhi companies, is closed to FDI.',
  },
  {
    prompt: 'Why do policy-makers value FDI above external commercial borrowing as a source of finance?',
    correct: 'FDI is a non-debt resource, with no fixed schedule of repayment.',
    wrong: [
      err('FDI never leads to any outflow of foreign exchange.', 'Ignored repatriation.', 'Profits can be repatriated, and that is an outflow.', true),
      err('FDI carries a lower fixed rate of interest.', 'Treated FDI as a loan.', 'FDI pays no fixed interest; the investor shares in the profit.'),
      err('FDI is a grant from foreign governments.', 'Took FDI for aid.', 'FDI is made by investors for a return.'),
    ],
    working: 'A borrower owes fixed repayments. A foreign owner shares the fortunes of the business.',
    explanation: 'FDI does not add to the country’s debt, which is why it is called a non-debt financial resource.',
  },
  {
    prompt: 'An Indian drug company opens a plant in Brazil. Which description is correct?',
    correct: 'It is overseas direct investment from India: India is the home country and Brazil the host country.',
    wrong: [
      err('It is inbound FDI for India: India is the host country.', 'Reversed the direction of the flow.', 'The capital leaves India, so for India this is outbound.', true),
      err('It is portfolio investment, as the plant is in another country.', 'Classed it by location.', 'Owning and running a plant is direct investment, wherever it is.'),
      err('It is foreign aid to Brazil.', 'Took it for aid.', 'The company invests for a return; it is not giving assistance.'),
    ],
    working: 'The investor’s country is the home country, and the country receiving the plant is the host.',
    explanation: 'When an Indian company invests in an enterprise abroad, it is outbound FDI, or overseas direct investment.',
  },
  {
    prompt: 'How can overseas direct investment by Indian companies help both India and the host countries?',
    correct: 'Indian firms widen their reach, new ideas flow back through knowledge spillover, and the host countries grow as well.',
    wrong: [
      err('India gains only by the loss of the host countries.', 'Treated investment as a zero-sum game.', 'The gain is mutual, as each side benefits.', true),
      err('Only the host countries gain, as India loses all its capital for nothing.', 'Saw only the outflow.', 'Indian firms gain markets and knowledge from the investment.'),
      err('Neither gains, because capital cannot cross borders.', 'Denied the flow itself.', 'Indian firms do invest abroad.'),
    ],
    working: 'A company abroad learns new methods and brings them home, and it adds to growth where it operates.',
    explanation: 'Knowledge spillover brings innovations to India, and India contributes to the growth of other nations.',
  },
];

export const indiaReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'india-fdi-reasoning',
    conceptId: 'c9',
    difficulty: 'complex',
    items: INDIA_CASES,
    hint: 'Settle the direction of the flow and the route first.',
  }),
);
