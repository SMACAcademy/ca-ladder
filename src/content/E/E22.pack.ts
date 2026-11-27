/**
 * E22 International capital movements: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Conventions: the benefits and problems are those of the host
 * country unless stated; the stake that divides direct from portfolio investment comes from the facts
 * module and is printed with its date; current sectoral caps and yearly flows are left out.
 */
import { factEntry } from '../facts';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E22';
const HW = 'hw';

const FACTS_ON = '2026-10-30';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** '2019-10-17' as '17 October 2019'. */
function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const stakeEntry = factEntry('fdiListedStakeMinPct', FACTS_ON);
const LINE = stakeEntry.value;
const LINE_FROM = longDate(stakeEntry.from);

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Types of foreign capital',
    oneLiner: 'Foreign capital is any inflow from abroad: aid, borrowings, deposits from non-resident Indians, and foreign investment.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c2',
    title: 'Foreign direct investment',
    oneLiner: 'A lasting interest and a say in managing an enterprise abroad; it is made up of equity, reinvested earnings and intra-company loans.',
    links: ['c1', 'c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'Kinds of FDI',
    oneLiner: 'Horizontal repeats the home business, vertical supplements it, conglomerate is unrelated to it, and two-way runs in both directions.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c4',
    title: 'Foreign portfolio investment',
    oneLiner: 'Financial capital that seeks a return with no control: short term, easy to withdraw and largely speculative.',
    links: ['c2', 'c1'],
  },
  {
    id: 'c5',
    title: 'Why FDI happens and where it goes',
    oneLiner: 'A higher return is the chief motive; markets, resources, efficiency, policy and the climate of the host country decide the destination.',
    links: ['c2', 'c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Modes of FDI',
    oneLiner: 'Subsidiaries, equity injection, a controlling interest, mergers and acquisitions, joint ventures, greenfield and brownfield investment.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c7',
    title: 'Benefits to the host country',
    oneLiner: 'Competition, more capital, technology, jobs, exports, tax revenue and a stronger balance of payments, though none of them is automatic.',
    links: ['c5', 'c8'],
  },
  {
    id: 'c8',
    title: 'Problems and safeguards',
    oneLiner: 'Few jobs, wider gaps, crowding out, payments strain, distortion and lost sovereignty; safeguards try to improve the balance.',
    links: ['c7', 'c9'],
  },
  {
    id: 'c9',
    title: 'FDI in India and overseas investment',
    oneLiner: 'Inbound FDI is a non-debt resource that enters by the automatic or the government route; Indian firms also invest abroad.',
    links: ['c2', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E22:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `A foreign company takes ${LINE}% of the equity of a listed Indian company after a fresh issue of shares. How is this classed?` },
    conventions: [`The line of ${LINE}% applies from ${LINE_FROM}: ${LINE}% or more of the post-issue capital is direct investment, and less is portfolio investment.`],
    hints: ['Is the line reached, or is the stake below it?'],
    working: [{ title: 'Compare', text: `A stake of exactly ${LINE}% reaches the line, so it is direct investment.` }],
    explanation: `The line is ${LINE}% or more, so a stake of exactly ${LINE}% is foreign direct investment.`,
    options: [
      { id: 'a', text: 'Foreign portfolio investment' },
      { id: 'b', text: 'Foreign direct investment' },
      { id: 'c', text: 'Foreign aid' },
      { id: 'd', text: 'External commercial borrowing' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Read the line as “more than”.', why: `Portfolio investment means a stake below ${LINE}%; this stake is at the line.`, key: true },
      { value: 'c', mistake: 'Used the wrong component of foreign capital.', why: 'Aid is assistance; this is a purchase of shares.' },
      { value: 'd', mistake: 'Took equity for a loan.', why: 'Shares are ownership, not debt.' },
    ],
  },
  {
    id: 'lesson:E22:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A foreign firm opens a plant, and local workshops start supplying it with parts and hire more staff. What kind of employment gain is this?' },
    conventions: [],
    hints: ['Those workers are not on the foreign firm’s own payroll.'],
    working: [{ title: 'Follow the link', text: 'The workshops sell to the plant, so the jobs come through a backward linkage.' }],
    explanation: 'Jobs at suppliers are indirect employment, created through linkages with the foreign firm.',
    options: [
      { id: 'a', text: 'Direct employment at the foreign plant' },
      { id: 'b', text: 'Job losses caused by off-shoring' },
      { id: 'c', text: 'Unemployment caused by crowding out' },
      { id: 'd', text: 'Indirect employment through linkages' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Counted the workshops’ staff as the plant’s staff.', why: 'They work for the suppliers, not for the foreign firm.', key: true },
      { value: 'b', mistake: 'Named a problem that moves jobs abroad.', why: 'These jobs are being created in the host country.' },
      { value: 'c', mistake: 'Named a problem about domestic investment.', why: 'Nothing here shows domestic investment falling.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Three letters in Sangli**',
      'Nandini runs a listed company in Sangli that makes pumps. In one week, three letters arrive. A foreign pump maker wants a large stake and two seats on the board. A foreign fund has bought a small holding and asks only about the next dividend. And Nandini’s bank offers a loan from a lender abroad. All three are foreign money, so why would a government treat them so differently?',
      '',
      '**Foreign capital** is a wide term: it covers any inflow of capital from abroad. So a movement of capital is not always a foreign investment. The main components are:',
      '• **Foreign aid**: bilateral (grants between governments), multilateral (funds pooled by many governments through bodies such as the World Bank), tied (with strict conditions on use) or untied (with none), and foreign grants (voluntary transfers by governments, institutions or organisations).',
      '• **Borrowings**: loans between governments, loans from international institutions such as the World Bank, the IMF and the Asian Development Bank, soft loans from affiliates of the World Bank such as IDA, external commercial borrowing, and trade credit.',
      '• **Deposits from non-resident Indians**.',
      '• **Foreign investment**: portfolio investment in shares, bonds and other securities, and direct investment in industrial, commercial and similar enterprises.',
      '',
      '**Foreign direct investment (FDI)** is investment with a long-term relationship and a lasting interest in, and control of, an enterprise in another economy. The investor is resident in the home country; the enterprise is in the host country. Direct investors may be individuals, companies, groups, governments, trusts or any mix of these. Direct investment covers the first deal and all later dealings between the investor and the enterprise, and among their affiliates.',
      '',
      `International definitions mark FDI by a stake of at least ten per cent of ordinary shares or voting power. In India, under the rules in force from ${LINE_FROM}, a person resident outside India who takes ${LINE}% or more of the post-issue paid-up equity capital of a listed Indian company, on a fully diluted basis (counting the shares that all convertible instruments would add), makes FDI; a smaller stake is portfolio investment. (Foreign investment in an unlisted Indian company counts as FDI whatever its size.)`,
      '',
      'FDI has **three components**: equity capital, reinvested earnings and intra-company loans between a parent and its affiliates. It means real investment in factories, land and inventories, with foreign ownership of production.',
      '',
      '**Kinds of FDI**',
      '• **Horizontal**: the same type of business as at home, set up abroad.',
      '• **Vertical**: a different activity abroad that supplements the main business, such as buying into a supplier of parts or raw materials.',
      '• **Conglomerate**: a business unrelated to the existing one, often through a joint venture with a firm already in the industry.',
      '• **Two-way**: reciprocal investment between countries, each stronger in different industries.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'FDI and FPI side by side',
      head: ['Point', 'Foreign direct investment', 'Foreign portfolio investment'],
      rows: [
        ['What is bought', 'Real capital: plant and other physical assets', 'Financial capital: shares, bonds and other securities'],
        ['Production', 'Makes goods or provides services', 'Not concerned with making goods or providing services'],
        ['Time horizon', 'Long term', 'Generally short term'],
        ['Leaving', 'Relatively hard', 'Relatively easy'],
        ['Nature', 'Not inclined to speculate', 'Largely speculative'],
        ['Management', 'Lasting interest and real influence', 'No wish to vote, control or manage'],
        ['Technology', 'Often comes with it', 'Does not come with it'],
        ['Jobs and wages', 'Direct effect', 'No direct effect'],
        ['First felt in', 'Production and income', 'Balance of payments and exchange rate'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: which side of the line?',
    steps: [
      { title: 'The facts', md: 'A listed company has 90,00,000 equity shares. It issues 6,00,000 more, all to a foreign company that held none before.' },
      { title: 'Use the capital after the issue', md: '90,00,000 + 6,00,000 = 96,00,000 shares. The new shares are part of the total.' },
      { title: 'Find the stake', md: '6,00,000 ÷ 96,00,000 = 6.25%' },
      { title: 'Classify', md: `6.25% is below ${LINE}%, so this is foreign portfolio investment. Had 10,00,000 shares been issued instead, the stake would be 10,00,000 ÷ 1,00,00,000 = 10.00%.` },
      { title: 'Watch the base', md: 'Dividing by the 90,00,000 shares before the issue would be the usual slip: it overstates the stake.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why governments prefer one kind of foreign money**',
      'Think of two guests. One buys a house in your town, plants a garden and takes a job at the local school. The other books a room for a week and leaves the moment the weather turns. Both bring in money, but only one is really tied to the town.',
      'Direct investment is the first guest: its plant cannot be packed up overnight, and it brings jobs and know-how. Portfolio capital is the second: useful, but quick to leave. Once confidence is shaken it can rush from one country to another, at times causing a financial crisis in the host country.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Why FDI happens**',
      'Capital abroad needs a prosperous source, and an expected return higher than at home is the chief motive. A firm may hold a patent or management skills that let it outperform local firms. Other reasons include closer trade links between economies, the spread of transnational production, economies of scale, the difficulty of licensing fast-changing technology, keeping control of know-how and patents, buying a promising rival, spreading risk, nearness and a shared language, emerging markets, **getting behind the tariff wall** of a country with heavy import barriers, lower environmental standards, tax and investment incentives, secure raw materials (often a form of vertical integration), low relative wages for labour-intensive production, defensive investment, high income and growth in the host country, good amenities, and at times philanthropic aims such as reducing poverty.',
      '',
      '**What the host country offers** falls under three heads:',
      '• **Economic determinants.** *Market-seeking* FDI looks at market size, income and growth. *Resource- or asset-seeking* FDI looks at raw materials, labour, created assets such as brand names, and infrastructure. *Efficiency-seeking* FDI looks at the cost of these resources adjusted for productivity, other input costs and membership of regional groups.',
      '• **Policy framework.** Stability, rules on entry and operation, the treatment of foreign affiliates, competition policy, international agreements, privatisation, and trade and tax policy.',
      '• **Business facilitation.** Investment promotion and incentives, low “hassle costs”, social amenities and after-investment services.',
      '',
      '**What discourages FDI**: weak infrastructure, high inflation, balance of payments deficits, low skills, rigid labour markets, bureaucracy and corruption, an unfavourable tax regime and double taxation, slow legal formalities, poor contract enforcement, trouble in acquiring land, a small market, political instability, unclear property rights, a volatile exchange rate, stringent regulation, language barriers, industrial disputes, and insecurity. A low tax burden alone cannot make up for a fragile environment.',
      '',
      '**Modes of FDI**',
      '• Opening a **subsidiary or associate company** abroad.',
      '• **Equity injection** into an overseas company.',
      '• Acquiring a **controlling interest** in an existing foreign company.',
      '• **Mergers and acquisitions**.',
      '• A **joint venture** with a foreign company.',
      '• **Greenfield investment**: a new overseas affiliate that starts production from scratch.',
      '• **Brownfield investment**: using existing infrastructure by merging, acquiring or leasing, instead of building new.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Benefits to the host country**',
      'These points concern the host country, particularly developing countries.',
      '• **Competition**: local firms cut costs and raise quality, consumers get more choice at lower prices, and domestic monopolies lose power.',
      '• **Capital**: a country can invest more than its own savings allow, which raises output.',
      '• **Growth**: capital, technology, management and marketing skills arrive, and spill over to other firms.',
      '• **Reform**: governments competing for FDI improve legal systems and policies.',
      '• **Jobs**: direct jobs, indirect jobs through backward and forward linkages, ancillary units, multiplier effects and higher pay for skilled work.',
      '• **External links**: better access to foreign markets and closer bilateral relations; exports bring in scarce foreign exchange.',
      '• **Revenue**: new tax income, if effective tax measures can be applied.',
      '• **Scale**: lower consumer prices, where FDI funds large-scale production that local firms could not.',
      '• **Payments**: a favourable effect on the balance of payments, compared with external borrowing.',
      '• **Work culture**: higher productivity standards and better human resources.',
      '',
      '**Problems**',
      'These gains do not arrive in every case or in the same measure. Critics argue that:',
      '• Capital-intensive methods are **inappropriate technology** for a labour-abundant country, as they give few jobs.',
      '• Capital goes to well-endowed regions, widening **regional disparity** and income gaps.',
      '• Governments may slow their effort to raise domestic savings, and tax holidays lose them revenue.',
      '• Foreign firms borrowing locally raise interest rates, **crowding out** domestic investment, and funds may be diverted from development needs.',
      '• The balance of payments may become unstable when imported inputs and repatriated profits take foreign exchange out.',
      '• Skilled work stays at home, leaving routine jobs for the host country.',
      '• Production may be distorted towards non-essential items for the elite.',
      '• Aggressive advertising and anti-competitive practices distort markets; a strong foreign firm may drive out local firms and hold monopoly power; and wage rises without productivity gains hurt domestic firms.',
      '• **Off-shoring** moves jobs out of the home country.',
      '• Lower labour and environmental standards in host countries are kept in place; natural resources are over-used.',
      '• National security may be at stake.',
      '• **Commodity terms of trade** (export prices ÷ import prices) may worsen, if FDI goes into exports of a country that is large in that market.',
      '• A **dual economy** may arise, with a modern foreign sector beside a backward domestic one.',
      '• A large foreign sector may gain so much power that the country loses control over its own policies, which puts its **sovereignty** at risk.',
      '',
      'No general verdict is possible: each country and each investment has to be judged on its own. Countries also use **safeguards**, such as domestic content rules, local sourcing, key sectors kept for domestic firms, a minimum share of local employees, a ceiling on repatriation of profits and export requirements.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the same inflow can both help and hurt the balance of payments**',
      'When a foreign firm brings in dollars, foreign exchange flows in and the rupee gains. That is the benefit people quote. But the firm then buys parts from its usual overseas suppliers and sends profits home. Both of those flows go the other way, and they recur every year. So the question is never only how much came in: it is what goes out afterwards, and how steadily.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**FDI in India**',
      'FDI, also called inbound FDI, is a key driver of growth and a major **non-debt** financial resource for India’s development: it comes with no fixed repayments. Foreign firms are drawn by tax breaks, comparatively low salaries and the supportive policy framework, and India gains technology and jobs. Over time the government has raised sector limits, brought more activities under the automatic route and eased the conditions for foreign investment.',
      '',
      'A foreign investor enters by one of two routes:',
      '• The **automatic route**: no prior approval is needed from the Government or the Reserve Bank of India.',
      '• The **government route**: prior approval of the Government is needed, and the investor must meet its conditions.',
      '',
      'A short list of activities, such as chit funds and Nidhi companies, is closed to FDI. Sector limits and yearly inflows change often, so learn the mechanism and not the current figure.',
      '',
      '**Overseas direct investment**',
      'Indian companies also invest abroad: this is outbound FDI. India is then the home country. Controls on such investment have been relaxed step by step, and these investments have changed in size, in where they go and in the sectors they enter. The gain is mutual: Indian firms widen their reach, knowledge spillover brings new ideas home, and the host countries grow too.',
      '',
      'Nandini can now sort the letters. The pump maker’s stake and board seats are FDI, the fund’s small holding is portfolio investment, and the loan is external commercial borrowing. Only the first brings a partner who plans to stay.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E22.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Foreign capital and its components', 'Any inflow of capital from abroad: foreign aid, borrowings, deposits from non-resident Indians, and foreign investment (portfolio and direct).', 'A grant, a World Bank loan, a non-resident deposit and a new foreign factory are all foreign capital.', 'Thinking foreign capital means foreign investment only.'),
  card(2, 'c1', 'Forms of foreign aid', 'Bilateral: grants between governments. Multilateral: funds pooled by governments through international organisations. Tied: strict conditions on use. Untied: no such conditions. Foreign grants: voluntary transfers of resources.', 'A grant that must be spent on the donor’s own machinery is tied aid.', 'Treating aid as a loan to be repaid.'),
  card(3, 'c1', 'Forms of borrowing from abroad', 'Loans between governments, loans from international institutions, soft loans from affiliates of the World Bank such as IDA, external commercial borrowing, and trade credit.', 'A firm’s five-year loan from a foreign bank is external commercial borrowing.', 'Mixing up a soft loan on easy terms with external commercial borrowing on market terms.'),
  card(4, 'c2', 'Meaning of foreign direct investment', 'Investment with a long-term relationship, a lasting interest and control of an enterprise in another economy. It covers the first deal and all later dealings. Direct investors may be individuals, firms, trusts or government agencies.', 'A foreign company that owns and runs a plant in Pune has made FDI.', 'Thinking only large companies can make FDI.'),
  card(5, 'c2', 'The line between FDI and FPI', `In India, from ${LINE_FROM}: ${LINE}% or more of the post-issue paid-up equity capital of a listed Indian company, on a fully diluted basis, is FDI, and less is foreign portfolio investment. Learn the rule; the figure comes from the rules in force.`, `A stake of exactly ${LINE}% is FDI; a stake just under it is FPI.`, 'Measuring the stake on the capital before a new issue.'),
  card(6, 'c2', 'Three components of FDI', 'Equity capital, reinvested earnings and intra-company loans between parents and affiliates.', 'Profit a foreign-owned firm keeps in the business counts as FDI.', 'Counting only fresh equity.'),
  card(7, 'c3', 'Horizontal, vertical and conglomerate FDI', 'Horizontal: the same business abroad. Vertical: a different activity abroad that supplements the main business. Conglomerate: an unrelated business, often through a joint venture.', 'A tyre maker buying a rubber estate abroad is vertical.', 'Calling any investment in a new activity conglomerate, even one that feeds the main business.'),
  card(8, 'c3', 'Two-way FDI', 'Reciprocal direct investment between countries, which arises when each is more advanced in different industries.', 'One country leads in computers and the other in cars, and each invests in the other.', 'Reading it as one firm’s investment.'),
  card(9, 'c4', 'Foreign portfolio investment', 'A flow of financial capital into shares, bonds and other securities through the capital market. It seeks safety, appreciation and return, with no wish to vote, control or manage, and is not concerned with making goods or providing services.', 'A fund abroad buying 1% of a listed bank’s shares for the return.', 'Thinking that any purchase of shares by a foreigner is FDI.'),
  card(10, 'c4', 'FDI against FPI', 'FDI: physical assets, long term, hard to withdraw, not speculative, brings technology, direct effect on jobs, lasting say in management. FPI: financial assets, short term, easy to withdraw, speculative, no technology, no direct effect on jobs.', 'A loss of confidence sends portfolio money out at once, while a factory stays.', 'Swapping “easy to withdraw” and “hard to withdraw”.'),
  card(11, 'c5', 'Reasons for FDI', 'The chief motive is a higher return than at home. Others: firm-specific assets, economies of scale, control of know-how and patents, risk diversification, new markets, getting behind the tariff wall, raw materials, low relative wages, and tax incentives.', 'A motorcycle maker facing a heavy import duty builds a plant inside the country.', 'Thinking low tax alone can attract FDI to a fragile economy.'),
  card(12, 'c5', 'Host-country determinants', 'Economic: market-seeking, resource- or asset-seeking, efficiency-seeking. Policy framework: stability, entry rules, trade and tax policy. Business facilitation: promotion, incentives, low hassle costs, amenities, after-investment services.', 'Moving stitching to the country with the lowest cost per shirt after productivity is efficiency-seeking.', 'Confusing resource-seeking FDI (reaching an input) with efficiency-seeking FDI (lowering unit cost across a network).'),
  card(13, 'c5', 'What discourages FDI', 'Weak infrastructure, high inflation, payment deficits, low skills, rigid labour markets, corruption, double taxation, legal delays, poor enforcement of contracts, a small market, instability and a volatile exchange rate.', 'Courts that take years to enforce a contract keep investors away.', 'Thinking a low tax rate outweighs all of these.'),
  card(14, 'c6', 'Modes of FDI', 'Opening a subsidiary or associate, equity injection, acquiring a controlling interest, mergers and acquisitions, joint ventures, greenfield and brownfield investment.', 'Two firms owning a new business together is a joint venture.', 'Treating the modes as mutually exclusive: an acquisition is also brownfield.'),
  card(15, 'c6', 'Greenfield and brownfield investment', 'Greenfield: a new overseas affiliate starting production from scratch. Brownfield: use of existing infrastructure by merging, acquiring or leasing, in place of building new.', 'Building on empty land is greenfield; leasing and refitting an idle factory is brownfield.', 'Swapping the two names.'),
  card(16, 'c7', 'Benefits of FDI to a host country', 'More competition, capital beyond domestic savings, technology spill-overs, direct and indirect jobs, ancillary units, export access and foreign exchange, tax revenue, economies of scale, weaker monopolies, and better work culture.', 'Local workshops hiring to supply a foreign plant are indirect job gains.', 'Thinking the benefits arrive automatically and equally in every case.'),
  card(17, 'c8', 'Problems of FDI', 'Inappropriate capital-intensive technology, regional disparity, lower domestic saving effort, crowding out, balance of payments instability, routine jobs only, distorted production, anti-competitive practices, off-shoring, resource damage, a dual economy, and risks to security and sovereignty.', 'Foreign borrowing in the local market raises interest rates and pushes out local investment.', 'Forgetting that off-shoring is a harm to the home country, not the host.'),
  card(18, 'c8', 'Commodity terms of trade and FDI', 'Commodity terms of trade = export prices ÷ import prices. FDI can worsen them if it goes into exports and the country is large in that market, as more supply drives its export price down.', 'A major copper exporter expands output, and the world copper price falls.', 'Leaving out the condition that the country must be a large seller.'),
  card(19, 'c8', 'Safeguards against the costs of FDI', 'Domestic content rules, local sourcing, reserving key sectors, a minimum share of local employees, a ceiling on repatriation of profits, and requirements to export.', 'A rule that a set share of staff be local is a safeguard.', 'Taking a tax holiday for a safeguard; it is an incentive.'),
  card(20, 'c9', 'FDI in India: routes', 'Automatic route: no prior approval from the Government or the Reserve Bank of India. Government route: prior Government approval, on its conditions. A few activities, such as chit funds and Nidhi companies, are closed. FDI is a non-debt resource.', 'In an automatic-route sector, a foreign firm invests without seeking prior approval.', 'Thinking every foreign investment needs prior approval.'),
  card(21, 'c9', 'Overseas direct investment', 'Outbound FDI: Indian companies investing abroad, with India as the home country. Progressive relaxation of controls made it possible. Knowledge spillover brings ideas home, and host countries grow, so the gain is mutual.', 'An Indian drug company opening a plant in Brazil.', 'Calling it inbound FDI because an Indian firm is involved.'),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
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

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which of these is a component of foreign capital?',
    conventions: [],
    hints: ['Foreign capital is any inflow of capital from abroad.'],
    working: [['Reasoning', 'A soft loan from an affiliate of the World Bank comes from abroad, so it is foreign capital.']],
    explanation: 'Borrowings from abroad, including soft loans, are one component of foreign capital.',
    options: ['A soft loan from an affiliate of the World Bank', 'A share issue bought only by residents of India', 'A loan from an Indian bank to an Indian farmer', 'Tax paid to the state government'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took a home investment for an inflow.', why: 'Money from residents does not come from abroad.', key: true },
      c: { mistake: 'Took a domestic loan for foreign capital.', why: 'Both parties are in India, so nothing flows in.' },
      d: { mistake: 'Took a domestic payment for foreign capital.', why: 'Tax is a transfer inside the country.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c1',
    difficulty: 'medium',
    text: 'A donor government gives a country funds that may be spent only on buying the donor’s own machinery. What is this called?',
    conventions: [],
    hints: ['Look at the condition on how the money is used.'],
    working: [['Reasoning', 'The use of the money is strictly laid down, which is the mark of tied aid.']],
    explanation: 'Aid that carries strict conditions on the use of the money is tied aid.',
    options: ['Untied aid', 'Tied aid', 'Trade credit', 'Foreign portfolio investment'],
    answer: 'b',
    errors: {
      a: { mistake: 'Swapped tied and untied aid.', why: 'Untied aid carries no condition on use.', key: true },
      c: { mistake: 'Took aid for time to pay.', why: 'Trade credit is time allowed for paying for a purchase.' },
      d: { mistake: 'Took aid for an investment.', why: 'Portfolio investment buys securities for a return.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of these is not one of the components of FDI?',
    conventions: [],
    hints: ['There are three components, and all are capital of the direct investor.'],
    working: [['Reasoning', 'Equity capital, reinvested earnings and intra-company loans are the three; a deposit is a different flow.']],
    explanation: 'Deposits from non-resident Indians are foreign capital, but they are not FDI.',
    options: ['Equity capital', 'Reinvested earnings', 'Intra-company loans', 'Deposits from non-resident Indians'],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought equity is outside FDI.', why: 'Equity capital is the first component.' },
      b: { mistake: 'Left out kept profits.', why: 'Earnings kept in the business add to the investor’s stake.', key: true },
      c: { mistake: 'Treated a loan inside a group as ordinary debt.', why: 'Intra-company loans are other direct capital.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'A foreign company that held no shares buys 3,00,000 shares of a listed Indian company that has 40,00,000 equity shares in all, with no new issue. What is the stake, and how is it classed?',
    conventions: [`The line of ${LINE}% applies from ${LINE_FROM}: ${LINE}% or more of the paid-up equity capital of a listed Indian company is direct investment, and less is portfolio investment.`, 'The company has equity shares only.'],
    hints: ['Stake = shares held ÷ total shares.'],
    working: [
      ['Stake', '3,00,000 ÷ 40,00,000 = 7.50%'],
      ['Class', `7.50% is below ${LINE}%, so it is foreign portfolio investment.`],
    ],
    explanation: `The stake of 7.50% is below the ${LINE}% line, so this is foreign portfolio investment.`,
    options: ['7.50%: foreign direct investment', '7.50%: foreign portfolio investment', '13.33%: foreign direct investment', '8.11%: foreign portfolio investment'],
    answer: 'b',
    errors: {
      a: { mistake: 'Put the stake on the wrong side of the line.', why: `A stake below ${LINE}% is portfolio investment.`, key: true },
      c: { mistake: 'Divided the total shares by the shares held, and read the result as a percentage.', why: 'Divide the shares held by the total, not the total by the shares held.' },
      d: { mistake: 'Divided by the shares that the others hold.', why: 'The base is all 40,00,000 shares, including those bought.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'A hotel company investing abroad in a business of the same type as its home business is making which kind of FDI?',
    conventions: [],
    hints: ['Same business, new country.'],
    working: [['Reasoning', 'The business abroad is the same type as at home, so it is horizontal.']],
    explanation: 'Horizontal FDI repeats the home business abroad.',
    options: ['Vertical', 'Conglomerate', 'Horizontal', 'Portfolio'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took it for a supplementary activity.', why: 'Vertical FDI is a different activity that supplements the main one.', key: true },
      b: { mistake: 'Took it for an unrelated business.', why: 'The two businesses are of the same type.' },
      d: { mistake: 'Took it for a financial holding.', why: 'Running hotels is direct investment.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'A tractor maker from Punjab buys a stake in a company in Poland that makes the gearboxes its tractors use. Which kind of FDI is this?',
    conventions: [],
    hints: ['Does the business abroad feed the business at home?'],
    working: [['Reasoning', 'Gearboxes are a different activity that supplies tractor making, so the investment is vertical.']],
    explanation: 'Buying into a supplier of parts is vertical FDI.',
    options: ['Horizontal', 'Vertical', 'Conglomerate', 'Two-way'],
    answer: 'b',
    errors: {
      a: { mistake: 'Treated parts and finished tractors as one business.', why: 'The firm is not making tractors abroad; it is securing an input.', key: true },
      c: { mistake: 'Missed the link between the two businesses.', why: 'Conglomerate FDI is unrelated to the main business.' },
      d: { mistake: 'Took a one-way flow for a reciprocal one.', why: 'Two-way FDI means countries investing in each other.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'What is the sole aim of a foreign portfolio investor?',
    conventions: [],
    hints: ['Such an investor does not want to run the company.'],
    working: [['Reasoning', 'A portfolio investor wants safety, appreciation and a good return.']],
    explanation: 'A foreign portfolio investor seeks a good return on securities, with no wish to manage.',
    options: ['To take control of the company’s board', 'To build new factories', 'To transfer technology to the company', 'To earn a good return on securities'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave it the aim of a direct investor.', why: 'A portfolio investor does not seek control.', key: true },
      b: { mistake: 'Gave it real investment.', why: 'Building factories is direct investment.' },
      c: { mistake: 'Gave it a feature of FDI.', why: 'Portfolio investment brings no technology.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A firm chooses a country for its large and rapidly growing number of buyers. Which type of FDI is this?',
    conventions: [],
    hints: ['What the firm is after is customers.'],
    working: [['Reasoning', 'Market size and growth are the determinants of market-seeking FDI.']],
    explanation: 'Investment aimed at the host country’s buyers is market-seeking FDI.',
    options: ['Market-seeking', 'Resource-seeking', 'Efficiency-seeking', 'Philanthropic'],
    answer: 'a',
    errors: {
      b: { mistake: 'Thought people are the resource sought.', why: 'Here they are buyers, not an input.', key: true },
      c: { mistake: 'Took it for a search for lower unit cost.', why: 'Nothing here concerns cost.' },
      d: { mistake: 'Took it for charity.', why: 'The firm is seeking sales.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Which mode of FDI creates fresh production facilities in the host country from the start?',
    conventions: [],
    hints: ['Picture an empty green field.'],
    working: [['Reasoning', 'Greenfield investment starts production in a new affiliate.']],
    explanation: 'Greenfield investment sets up new capacity; brownfield investment uses what already exists.',
    options: ['Brownfield investment', 'Equity injection', 'Greenfield investment', 'Acquiring a controlling interest'],
    answer: 'c',
    errors: {
      a: { mistake: 'Swapped greenfield and brownfield.', why: 'Brownfield investment uses existing infrastructure.', key: true },
      b: { mistake: 'Took new capital for new capacity.', why: 'Equity injection adds shares to an existing company.' },
      d: { mistake: 'Took a takeover for new capacity.', why: 'That buys an existing company.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'How can FDI help a developing country whose savings are too low for the investment it needs?',
    conventions: [],
    hints: ['Compare the investment that domestic savings can fund with what the country needs.'],
    working: [['Reasoning', 'Foreign capital adds to domestic savings, so more can be invested and output rises.']],
    explanation: 'International capital lets a country finance more investment than domestic savings support.',
    options: ['By forcing residents to save more', 'By financing more investment than domestic savings allow', 'By replacing all domestic investment', 'By removing the need for any taxes'],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought FDI raises savings by force.', why: 'FDI adds capital from abroad; it does not change what residents save.', key: true },
      c: { mistake: 'Thought FDI replaces domestic investment.', why: 'It adds to investment; critics worry only about partial crowding out.' },
      d: { mistake: 'Named a benefit that does not exist.', why: 'FDI may add to tax revenue; it does not end taxes.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'In a year, a foreign firm brings ₹ 500 crore into a country for a new plant. In the same year, it pays ₹ 180 crore for imported inputs and repatriates ₹ 120 crore of profit. What is the net effect of these flows on the country’s foreign exchange?',
    conventions: ['Treat all three flows as foreign exchange flows of the same year; ignore all other flows.'],
    hints: ['Take both outflows from the inflow.'],
    working: [
      ['Outflows', '₹ 180 crore + ₹ 120 crore = ₹ 300 crore'],
      ['Net inflow', '₹ 500 crore − ₹ 300 crore = ₹ 200 crore'],
    ],
    explanation: 'Imported inputs and repatriated profits both take foreign exchange out, so the net inflow is ₹ 200 crore.',
    options: ['Net inflow of ₹ 500 crore', 'Net inflow of ₹ 320 crore', 'Net inflow of ₹ 380 crore', 'Net inflow of ₹ 200 crore'],
    answer: 'd',
    errors: {
      a: { mistake: 'Counted only the inflow.', why: 'This is the usual slip: both outflows must come off.', key: true },
      b: { mistake: 'Took off only the imported inputs.', why: 'Repatriated profit is also an outflow.' },
      c: { mistake: 'Took off only the repatriated profit.', why: 'Imported inputs are also an outflow.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c9',
    difficulty: 'easy',
    text: 'By which routes can a foreign direct investor enter India?',
    conventions: [],
    hints: ['One route needs prior approval, and the other does not.'],
    working: [['Reasoning', 'The automatic route needs no prior approval; the government route needs it.']],
    explanation: 'FDI enters India by the automatic route or the government route, depending on the sector.',
    options: ['Only the automatic route', 'Only the government route', 'The automatic route or the government route', 'Neither: FDI is not allowed in India'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought no sector needs approval.', why: 'Some sectors need prior Government approval.', key: true },
      b: { mistake: 'Thought every sector needs approval.', why: 'Many investments need no prior approval.' },
      d: { mistake: 'Thought FDI is barred.', why: 'FDI is a major resource for India.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: three letters in Sangli'),
  cardsLevel(T, 2, 'Cards: capital, FDI and FPI'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E22.capital-term', 'E22.fdi-kind-term', 'E22.fdi-or-fpi', 'E22.fdi-mode-term'],
    handwrittenIds: hwIds(1, 3, 5, 7),
  }),
  questionLevel(T, 4, 'practice', 'Motives, gains and costs', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(9, 12) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(2, 4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Forms of capital and of FDI', 10, 0.7, {
    templateIds: ['E22.capital-flow-scene', 'E22.stake-after-issue', 'E22.fdi-kind-scene', 'E22.fdi-mode-scene'],
    handwrittenIds: hwIds(2, 4, 6),
  }),
  questionLevel(T, 7, 'medium', 'Motives and problems', 10, 0.7, {
    templateIds: ['E22.fdi-motive-scene', 'E22.fdi-problem-scene'],
    handwrittenIds: hwIds(8, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder reasoning', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(11) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(6, 8, 11),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Foreign capital', definition: 'Any inflow of capital into a country from abroad.' },
  { term: 'Tied aid', definition: 'Aid with strict conditions on how the money is used.' },
  { term: 'Soft loan', definition: 'A loan on terms easier than the market’s.' },
  { term: 'External commercial borrowing', definition: 'A loan raised from lenders abroad on commercial terms.' },
  { term: 'Home country', definition: 'The country of the foreign investor.' },
  { term: 'Host country', definition: 'The country that receives the foreign investment.' },
  { term: 'Foreign direct investment', definition: 'Investment with a lasting interest and control of an enterprise in another economy.' },
  { term: 'Foreign portfolio investment', definition: 'Investment in foreign securities for a return, with no control over the company.' },
  { term: 'Reinvested earnings', definition: 'Profits of an enterprise that a direct investor leaves in the business.' },
  { term: 'Intra-company loan', definition: 'A loan between a parent and its affiliate.' },
  { term: 'Horizontal FDI', definition: 'The same type of business as at home, set up abroad.' },
  { term: 'Vertical FDI', definition: 'A different activity abroad that supplements the investor’s main business.' },
  { term: 'Conglomerate FDI', definition: 'A business abroad unrelated to the investor’s existing business.' },
  { term: 'Greenfield investment', definition: 'A new overseas affiliate that starts production from scratch.' },
  { term: 'Brownfield investment', definition: 'FDI that uses existing infrastructure by merging, acquiring or leasing.' },
  { term: 'Joint venture', definition: 'A business owned together by two or more firms.' },
  { term: 'Tariff wall', definition: 'High import barriers that a foreign firm can avoid by producing inside the country.' },
  { term: 'Crowding out', definition: 'A fall in domestic investment when foreign firms’ borrowing raises interest rates.' },
  { term: 'Repatriation of profits', definition: 'Sending profits made in the host country back to the home country.' },
  { term: 'Dual economy', definition: 'A developed foreign sector beside an underdeveloped domestic sector.' },
  { term: 'Off-shoring', definition: 'Shifting jobs and operations abroad for lower costs.' },
  { term: 'Commodity terms of trade', definition: 'The price of a country’s exports divided by the price of its imports.' },
  { term: 'Automatic route', definition: 'Entry for foreign investment with no prior approval needed.' },
  { term: 'Government route', definition: 'Entry for foreign investment that needs prior Government approval.' },
  { term: 'Overseas direct investment', definition: 'Direct investment abroad by Indian companies; outbound FDI.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U9',
    unitTitle: 'International Trade',
    title: 'International capital movements',
    summary:
      'The types of foreign capital, foreign direct and portfolio investment, the kinds, reasons and modes of FDI, what attracts and discourages it, its benefits and problems for the host country, the safeguards, FDI in India by the automatic and government routes, and overseas direct investment.',
    order: 22,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
