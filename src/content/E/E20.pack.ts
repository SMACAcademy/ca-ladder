/**
 * E20 Trade negotiations: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Historic dates of the rounds are fixed and stay literal. Figures that change, such as the
 * number of WTO members, its share of world trade or counts of agreements in force, are left out; the
 * bound and applied rates used here are invented for the examples. The WTO's start is given as a year.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E20';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Trade negotiations and forms of agreement',
    oneLiner: 'Countries with competing aims bargain over trade; an RTA lowers barriers between members, who need not be neighbours.',
    links: ['c2', 'c9'],
  },
  {
    id: 'c2',
    title: 'Depth of integration',
    oneLiner: 'Free-trade area, customs union, common market, economic and monetary union: each stage adds one thing to the last.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c3',
    title: 'The GATT and its limits',
    oneLiner: 'The GATT gave the rules for most world trade from 1948 to 1994, but it covered goods only and was not a treaty.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'The Uruguay Round',
    oneLiner: 'The eighth and most ambitious round, slowed by agriculture, gave birth to the WTO.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'The WTO: aims and structure',
    oneLiner: 'The WTO helps trade flow smoothly, freely, fairly and predictably through a three-tier structure.',
    links: ['c4', 'c6', 'c8'],
  },
  {
    id: 'c6',
    title: 'Non-discrimination',
    oneLiner: 'Most-favoured-nation treatment compares foreign with foreign; national treatment compares foreign with local after entry.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Predictability, fairness and development',
    oneLiner: 'Bindings set ceilings, transparency makes rules public, rules aim at fair competition, and poorer members get flexibility.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'The WTO agreements',
    oneLiner: 'Agreements cover goods, services and intellectual property, and they keep legitimate rules from becoming hidden barriers.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c9',
    title: 'Doha, the G20 and concerns',
    oneLiner: 'The ninth round has been held up above all by agriculture, and developing countries raise concerns about the system.',
    links: ['c4', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E20:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Countries P, Q and R trade with one another free of duty, and all three charge the same duty on goods from outside. Workers cannot move freely between them. Which form of agreement is this?' },
    conventions: [],
    hints: ['Is there one outside tariff? Do factors move freely?'],
    working: [{ title: 'Climb the ladder', text: 'Free trade within, and one outside tariff, but no free movement of factors: that stops at a customs union.' }],
    explanation: 'A common external tariff marks a customs union, and without free movement of factors it is not yet a common market.',
    options: [
      { id: 'a', text: 'Free-trade area' },
      { id: 'b', text: 'Common market' },
      { id: 'c', text: 'Customs union' },
      { id: 'd', text: 'Economic and monetary union' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Missed the common external tariff.', why: 'In a free-trade area, each member keeps its own tariff against outsiders.', key: true },
      { value: 'b', mistake: 'Assumed free movement of factors.', why: 'A common market needs labour and capital to move freely.' },
      { value: 'd', mistake: 'Assumed a shared currency.', why: 'Nothing here says that the members share a currency.' },
    ],
  },
  {
    id: 'lesson:E20:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Inside a WTO member’s market, imported pumps must pay a higher sales tax than local pumps. Which principle does this go against?' },
    conventions: [],
    hints: ['Is the comparison between two foreign suppliers, or between foreign and local?'],
    working: [{ title: 'Who is compared', text: 'Imported goods are being compared with local goods after entry, so national treatment applies.' }],
    explanation: 'Once goods have entered the market, imported and local goods should be treated equally.',
    options: [
      { id: 'a', text: 'National treatment' },
      { id: 'b', text: 'Most-favoured-nation treatment' },
      { id: 'c', text: 'Progressive liberalisation' },
      { id: 'd', text: 'Encouraging development' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Compared foreign with foreign.', why: 'Most-favoured-nation treatment concerns one trading partner against another.', key: true },
      { value: 'c', mistake: 'Named the principle of gradual change.', why: 'Progressive liberalisation is about the pace of opening up.' },
      { value: 'd', mistake: 'Named the principle on developing countries.', why: 'This case is about foreign and local goods, not about any country’s stage of development.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A pump maker in Coimbatore**',
      'Nandini runs a firm in Coimbatore that exports water pumps. Three things land on the desk in one week. A rival in a neighbouring country pays no duty in a market where Nandini’s pumps pay some. A buyer in another country worries that its government will raise the duty. And a third buyer says that imported pumps there pay a higher sales tax than local ones. Are these just bad luck, or are there rules behind them?',
      '',
      'Rules of trade come from **negotiation**. Governments are not the only stakeholders: interest groups, lobbies, pressure groups and non-governmental organisations also press their cases. The parties have competing aims. One may bargain for market access through lower tariffs, while another presses for protection of home industry.',
      '',
      '**Regional trade agreements (RTAs)**',
      'An **RTA** is a treaty between two or more governments that sets rules of trade for those who sign it. It is a grouping formed to reduce barriers between members, and despite the name its members need not be from one geographical region.',
      '',
      '• **Unilateral trade agreement**: an importing country offers incentives on its own, to help an exporting country’s economy. Example: the Generalized System of Preferences.',
      '• **Bilateral agreement**: rules of trade between two countries, two blocs, or a bloc and a country, sometimes only for certain goods, services or barriers. Examples: the EU-South Africa Free Trade Agreement and the ASEAN-India Free Trade Area.',
      '• **Regional preferential trade agreement**: a group of countries cuts barriers reciprocally and preferentially, for members only, without going as far as free trade. Example: the Global System of Trade Preferences among Developing Countries.',
      '• **Trading bloc**: a group with a free trade agreement between themselves, which may apply a common external tariff to others. Examples: the European Free Trade Association and the Arab League.',
      '• **Free-trade area**: members remove all tariffs and quotas among themselves, and each keeps its own tariff against the rest of the world. Example: the ASEAN-India Free Trade Area.',
      '• **Customs union**: members remove tariffs among themselves and keep a **common external tariff**, so the same duty is generally charged wherever a good enters. Outsiders are treated worse than members, so strictly a customs union departs from most-favoured-nation treatment, which comes later in this lesson. Examples: the EU, the Gulf Cooperation Council and MERCOSUR.',
      '• **Common market**: a customs union plus free flow of labour, capital and other factors, with some harmonising of institutions and of commercial and financial laws. Example: the EU.',
      '• **Economic and monetary union**: a common market whose members share one currency, which calls for strong convergence of macroeconomic policies. Example: the EU countries that use the euro.',
      '',
      'One grouping can appear under more than one heading, as the EU does, because each heading names a depth of integration.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Each stage of integration adds one thing to the last',
      head: ['Stage', 'Free trade among members', 'Common outside tariff', 'Free movement of factors', 'Shared currency'],
      rows: [
        ['Free-trade area', 'Yes', 'No', 'No', 'No'],
        ['Customs union', 'Yes', 'Yes', 'No', 'No'],
        ['Common market', 'Yes', 'Yes', 'Yes', 'No'],
        ['Economic and monetary union', 'Yes', 'Yes', 'Yes', 'Yes'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**The GATT**',
      'World trade grew strongly after the Second World War, mostly because of a multilateral trading system. That system is a political process, in which sovereign governments negotiate rules, and a set of institutions. The first was the **General Agreement on Tariffs and Trade (GATT)**, which gave the rules for most world trade for 47 years, from 1948 to 1994. Eight rounds of negotiations held under it brought substantial liberalisation. The GATT still exists as the WTO’s agreement on goods, under the Council for Trade in Goods, with committees on subjects such as agriculture, market access, subsidies and anti-dumping measures.',
      '',
      'By the 1980s the GATT had lost relevance, for these reasons:',
      '• It was out of date for a fast-changing, globalising world.',
      '• International investment had expanded substantially.',
      '• Services and intellectual property rights were not covered.',
      '• World merchandise trade had grown beyond its scope.',
      '• Ambiguities in the system could be heavily exploited.',
      '• Efforts to liberalise agricultural trade had not succeeded.',
      '• Its institutional structure and dispute settlement system were inadequate.',
      '• It was not a treaty, so its terms bound a nation only so far as they did not clash with domestic rules.',
      '',
      '**The Uruguay Round and the birth of the WTO**',
      'The **Uruguay Round**, the eighth round, began at Punta del Este in September 1986. It was the most ambitious round so far, with 123 countries taking part, and its 15 negotiating groups took up virtually every outstanding issue: tariffs, non-tariff barriers, textiles, agriculture, safeguards, subsidies, intellectual property, investment, services, and the GATT system itself, including dispute settlement. It was due to finish by December 1990, but heated controversy over agriculture delayed it until December 1993. Most countries signed the agreement on 15 April 1994, and the **World Trade Organization** came into being in 1995. The WTO is a single framework that takes in the GATT as modified by the round.',
      '',
      '**The WTO**',
      'The WTO is the only global organisation dealing with the rules of trade between nations. Its principal objective is that trade should flow **smoothly, freely, fairly and predictably**. Its six key objectives are to set and enforce rules, to provide a forum for negotiating and monitoring further liberalisation, to resolve disputes, to increase transparency in decision-making, to cooperate with other major international economic institutions, and to help developing countries benefit fully. The agreements’ preamble speaks of raising living standards, full employment, growing real income and effective demand, and expanding production of and trade in goods and services. It does its work by acting as a forum for negotiations among member governments, administering trade agreements, reviewing national trade policies, assisting developing countries through technical assistance and training, and cooperating with other international organisations.',
      '',
      'A **Secretariat** in Geneva, headed by a **Director General**, supports its work. Decisions are taken at three levels:',
      '• **Ministerial Conference**: the top body, which meets at least once every two years and can decide all matters under any multilateral agreement.',
      '• **General Council**: meets several times a year in Geneva. It also meets as the **Trade Policy Review Body** and the **Dispute Settlement Body**.',
      '• **Goods Council, Services Council and TRIPS Council**: report to the General Council and oversee the agreements in their areas.',
      '',
      'Specialised committees, working groups and working parties handle individual agreements and other areas, such as the environment, development, membership applications and RTAs.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The guiding principles**',
      '**Trade without discrimination** has two parts.',
      '• **Most-favoured-nation (MFN) treatment**: a favour to one member, such as a lower duty, must be given to all members. It is the first article of the GATT, and it also appears in the GATS and the TRIPS agreement. Exceptions exist under strict conditions: free trade agreements, special access for developing countries, barriers against goods traded unfairly from specific countries, and limited cases in services.',
      '• **National treatment**: imported and local goods should be treated equally once the foreign goods have entered the market. The same goes for services, trademarks, copyrights and patents. So a customs duty on an import does not violate national treatment, even if local goods pay nothing like it.',
      '',
      '**Freer trade, gradually**: barriers come down through negotiation and **progressive liberalisation**, and developing countries are usually given longer.',
      '',
      '**Predictability, through binding and transparency**: a promise not to raise a barrier can matter as much as lowering one. When countries open their markets they **bind** their commitments, and for goods a binding is a **ceiling** on the customs tariff. A country may charge less than its bound rate, as developing countries often do, while in developed countries the two rates tend to be the same. A binding can be changed only after negotiating with partners, which may mean compensating them. The Uruguay Round raised the share of trade under binding commitments, and all agricultural products now have bound tariffs. Quotas are discouraged, and rules must be clear and public. The **Trade Policy Review Mechanism** adds regular surveillance.',
      '',
      '**Fair competition**: the WTO is not simply a free-trade body, since it allows tariffs and, in limited cases, other protection. It is better described as a system of rules for open, fair and undistorted competition, including rules on dumping (exporting at below cost to gain market share) and subsidies.',
      '',
      '**Encouraging development**: developing countries get flexibility, transition periods and special concessions, above all the least-developed countries, and better-off countries have started to allow duty-free and quota-free imports of almost all products from the least-developed.',
      '',
      'The summary list of principles also includes a general prohibition of quantitative restrictions, tariffs as the legitimate means of protection, market access, and a transparent, effective and verifiable dispute settlement mechanism.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: [
      '**Why a bound rate above the applied rate still helps a trader**',
      'Suppose a country binds a duty at 30% and charges 20%. It may go up to 30% tomorrow, so the binding does not freeze the rate. But it does take away the worst fear: a sudden jump to 80%. An exporter who is planning a factory can work with a known ceiling. That is why the WTO treats a promise not to raise a barrier as being nearly as valuable as a cut: what businesses need most is a clear view of the future.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The WTO agreements**',
      'The agreements cover goods, services, intellectual property and the permitted exceptions, which is why the WTO is called **rules-based**. Governments negotiated those rules themselves.',
      '',
      '• **Agriculture**: binding commitments on market access, domestic support and export subsidies.',
      '• **Sanitary and phytosanitary (SPS) measures**: health rules must not be arbitrary discrimination or a disguised restraint on trade.',
      '• **Textiles and Clothing (ATC)**: replaced the Multi-Fibre Arrangement, in place since 1974, and brought the sector under GATT disciplines over ten years, a process completed in 2005.',
      '• **Technical barriers to trade (TBT)**: standards and conformity tests must not become needless barriers.',
      '• **Trade-related investment measures (TRIMs)**: no conditions on foreign investors that are inconsistent with national treatment or the elimination of quantitative restrictions, such as local content or trade balancing rules.',
      '• **Anti-dumping**: disciplines on working out dumping margins and on investigations, so that the measures are not misused to protect home industry.',
      '• **Customs valuation**: consistent rules for customs value, with no arbitrary systems.',
      '• **Pre-shipment inspection (PSI)**: transparency when a firm appointed by the importing country checks goods in the exporting country, with a way to settle disputes.',
      '• **Rules of origin**: harmonised rules for non-preferential trade policy, with a committee and dispute procedures.',
      '• **Import licensing procedures**: simple, fair procedures that do not become barriers.',
      '• **Subsidies and countervailing measures**: clearer definitions and stricter disciplines on subsidies, and clearer procedures for countervailing tariffs.',
      '• **Safeguards**: requirements for emergency restrictions during a sudden surge of imports.',
      '• **General Agreement on Trade in Services (GATS)**: general obligations such as MFN and transparency, and sector commitments that a member cannot go back on with harsher limits.',
      '• **Trade-related aspects of intellectual property rights (TRIPS)**: MFN and national treatment for intellectual property, high levels of protection, enforcement and dispute procedures.',
      '• **Settlement of disputes**: the procedures for resolving disputes between members.',
      '• **Trade Policy Review Mechanism (TPRM)**: periodic reviews by the Trade Policy Review Body.',
      '• **Plurilateral agreements**: negotiated among several countries with a common interest, and not all members. Examples are those on civil aircraft and government procurement. Multilateral negotiations, by contrast, involve all the parties.',
      '',
      '**The Doha Round**',
      'The agreements are renegotiated from time to time. The **Doha Round**, formally the **Doha Development Agenda**, is the ninth round since the Second World War. It was launched at the WTO’s **Fourth Ministerial Conference** in Doha, Qatar, in November 2001, to make major changes through lower barriers and revised rules. Its many areas include agriculture, services, non-agricultural market access (NAMA), trade facilitation, the environment, geographical indications and certain intellectual property issues. **Agriculture** was its most controversial subject, and the round has not been concluded.',
      '',
      '**The G20 and trade**',
      'Since 2009 the WTO Secretariat has prepared reports that monitor trade measures taken by the G20 economies. They track measures that facilitate trade and measures that restrict it. The new export restrictions brought in during the pandemic and the food crisis drew concern, because such restrictions add to shortages, price volatility and uncertainty, and the WTO has pressed the G20 to keep markets open and predictable so that food and fertiliser reach those who need them. In the report for the period to October 2022, anti-dumping measures were the most frequent trade remedy action.',
      '',
      '**Concerns about the WTO**',
      'General concerns are the slow progress of multilateral negotiations, the uncertainty that comes from regional trade agreements, and inadequate or negligible liberalisation. Developing countries add protectionism and a lack of willingness among developed countries to give market access, difficulties in implementing the agreements, the north-south divide, exceptionally high tariffs, tariff escalation (a tariff that rises with the stage of processing), erosion of preferences (a preferential rate losing its value as ordinary tariffs fall), and difficulties of adjustment.',
      '',
      'Nandini’s week now has a pattern. The rival’s duty-free entry comes from a trade agreement, an allowed exception to MFN. The buyer’s fear is limited by that country’s bound rate. And the higher sales tax on imported pumps goes against national treatment, which is something India can raise at the WTO.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E20.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Trade negotiations', 'Complex bargaining between countries with competing aims. Governments are not the only stakeholders: lobbies, pressure groups and non-governmental organisations also exert influence.', 'One side seeks market access through lower tariffs, and the other seeks protection for its home industry.', 'Thinking that only governments shape a country’s stand.'),
  card(2, 'c1', 'Regional trade agreement (RTA)', 'A treaty between two or more governments that sets rules of trade for those who sign. It is a grouping formed to reduce barriers between members, who need not be from one geographical region.', 'Countries on different continents can form one RTA.', 'Taking “regional” to mean neighbouring countries only.'),
  card(3, 'c1', 'Unilateral, bilateral and regional preferential agreements', 'Unilateral: an importing country offers incentives on its own. Bilateral: rules between two countries, two blocs, or a bloc and a country. Regional preferential: reciprocal, preferential cuts among a group, for members only.', 'The Generalized System of Preferences is unilateral: the importing country gives and asks for nothing in return.', 'Thinking that a bilateral agreement cannot involve a bloc.'),
  card(4, 'c1', 'Trading bloc', 'A group of countries with a free trade agreement between themselves, which may apply a common external tariff to other countries.', 'Members trade freely among themselves while outsiders face a tariff.', 'Thinking that a trading bloc must have a common currency.'),
  card(5, 'c2', 'Free-trade area and customs union', 'Free-trade area: no tariffs or quotas among members, and each keeps its own tariff against outsiders. Customs union: the same, but with a common external tariff.', 'If one member charges 5% and another 15% on outside steel, it is not a customs union.', 'Forgetting that the common external tariff is the dividing line.'),
  card(6, 'c2', 'Common market and economic and monetary union', 'Common market: a customs union with free flow of labour and capital and some harmonising of laws. Economic and monetary union: a common market with one shared currency and strong convergence of macroeconomic policies.', 'Frequent currency conversion within a common market is a reason to move to a shared currency.', 'Thinking that a common market already has a common currency.'),
  card(7, 'c3', 'The GATT', 'The General Agreement on Tariffs and Trade covers trade in goods. It gave the rules for most world trade from 1948 to 1994, and eight rounds were held under it. Within the WTO it is the responsibility of the Goods Council.', 'A rule on tariffs on steel falls under the GATT; a rule on banking does not.', 'Thinking that the GATT came after the WTO.'),
  card(8, 'c3', 'Why the GATT lost relevance', 'Out of date for a globalising world; investment had grown; services and intellectual property were not covered; merchandise trade outgrew it; ambiguities were exploited; agriculture was not liberalised; weak institutions and dispute settlement; not a treaty.', 'Domestic rules could prevail over the GATT’s terms, because it was not a treaty.', 'Saying that it failed because trade shrank; trade grew.'),
  card(9, 'c4', 'The Uruguay Round', 'The eighth round, begun at Punta del Este in September 1986. Due by December 1990, it ended in December 1993 because of controversy over agriculture. It was signed by most countries on 15 April 1994, and it gave birth to the WTO.', 'Its 15 negotiating groups covered services, intellectual property and the GATT system itself as well as tariffs.', 'Mixing it up with Doha, the ninth round.'),
  card(10, 'c5', 'Objectives of the WTO', 'Principal objective: trade flowing smoothly, freely, fairly and predictably. Key objectives: set and enforce rules, provide a forum for negotiation, resolve disputes, increase transparency, cooperate with other institutions, help developing countries benefit.', 'Two members in a quarrel over a duty can take it to the WTO.', 'Thinking that the WTO only sets tariffs.'),
  card(11, 'c5', 'Structure of the WTO', 'Secretariat in Geneva, under a Director General. Top tier: Ministerial Conference, at least once every two years. Next: General Council, which also meets as the Trade Policy Review Body and the Dispute Settlement Body. Then the Goods, Services and TRIPS Councils.', 'A complaint against a member’s import rule goes to the Dispute Settlement Body.', 'Putting the General Council above the Ministerial Conference.'),
  card(12, 'c6', 'Most-favoured-nation treatment', 'A favour to one WTO member must go to all. It is the first article of the GATT and also appears in the GATS and TRIPS. Exceptions, under strict conditions: free trade agreements, special access for developing countries, action against unfair trade, limited cases in services.', 'A lower duty for one member must go to every other member, unless an exception applies.', 'Thinking that it means special treatment for one favoured partner.'),
  card(13, 'c6', 'National treatment', 'Imported and local goods, services and intellectual property are to be treated equally once the foreign item has entered the market. A customs duty at the border is not a violation.', 'A higher sales tax on imported soap than on local soap breaks national treatment; a customs duty does not.', 'Applying it at the border.'),
  card(14, 'c7', 'Binding', 'A commitment that, for goods, sets a ceiling on the customs tariff. A country may charge less, and it may change the binding only after negotiating with partners, which may mean compensating them.', 'Bound at 30% and charging 20%, a country may go to 25% without negotiating, but not to 35%.', 'Reading the bound rate as a floor, or as the rate that must be charged.'),
  card(15, 'c7', 'Transparency, progressive liberalisation and fair competition', 'Transparency: rules clear and public, with notification to the WTO and regular reviews. Progressive liberalisation: gradual change through negotiation. Fair competition: open, fair and undistorted trade, with rules on dumping and subsidies.', 'A member’s trade policy is reviewed at regular intervals, even without a complaint.', 'Calling the WTO a pure free-trade body; it allows tariffs and some protection.'),
  card(16, 'c7', 'Encouraging development', 'Developing countries get flexibility in time, transition periods and special concessions. Better-off countries have started to allow duty-free and quota-free imports of almost all products from the least-developed.', 'A poorer member gets longer than others to carry out an agreement.', 'Thinking that developing countries take on no obligations at all.'),
  card(17, 'c8', 'Agreements on farm goods, textiles and health', 'Agriculture: market access, domestic support, export subsidies. SPS: health rules must not be disguised restraints. Textiles and Clothing: replaced the Multi-Fibre Arrangement and brought the sector under GATT disciplines over ten years.', 'A limit on a toxin in imported groundnuts falls under SPS.', 'Writing import subsidies in place of domestic support.'),
  card(18, 'c8', 'Standards, investment and customs procedures', 'TBT: standards and tests must not be needless barriers. TRIMs: no local content or trade balancing rules on investors. Customs valuation, pre-shipment inspection, rules of origin and import licensing: fair, consistent and transparent procedures.', 'A rule that a foreign car maker buy a set share of its parts locally falls under TRIMs.', 'Mixing up TRIMs (investment) with TRIPS (intellectual property).'),
  card(19, 'c8', 'Anti-dumping, subsidies and safeguards', 'Anti-dumping: disciplines on measures against below-cost exports. Subsidies and countervailing measures: disciplines on subsidies and offsetting duties. Safeguards: emergency restrictions during a sudden surge of imports.', 'A surge of fairly priced imports calls for a safeguard, not an anti-dumping duty.', 'Treating every surge of imports as dumping.'),
  card(20, 'c8', 'GATS, TRIPS, TPRM and plurilateral agreements', 'GATS: obligations and sector commitments on services. TRIPS: protection and enforcement of intellectual property. TPRM: periodic reviews of trade policies. Plurilateral agreements: among several members and not all, such as those on civil aircraft and government procurement.', 'A country that promised market access to foreign insurers cannot impose harsher limits than it committed to.', 'Confusing plurilateral (several) with multilateral (all).'),
  card(21, 'c9', 'The Doha Round', 'Formally the Doha Development Agenda, the ninth round since the Second World War, launched at the WTO’s Fourth Ministerial Conference in Qatar in November 2001. It covers many areas, including NAMA and services. Agriculture was its most controversial subject.', 'Developing countries’ difficulties with the Uruguay Round agreements are on its agenda.', 'Thinking that Doha created the WTO.'),
  card(22, 'c9', 'The G20 and trade monitoring', 'Since 2009 the WTO Secretariat has prepared reports monitoring trade-facilitating and trade-restricting measures of G20 economies. Export restrictions add to shortages, price volatility and uncertainty.', 'A ban on food exports during a crisis worsens shortages elsewhere.', 'Thinking that export restrictions calm world prices.'),
  card(23, 'c9', 'Concerns about the WTO', 'General: slow negotiations, uncertainty from RTAs, inadequate liberalisation. For developing countries: protectionism and little market access, difficulty in implementing agreements, north-south divide, high tariffs, tariff escalation, erosion of preferences, adjustment difficulties.', 'A low duty on raw cocoa and a high one on chocolate is tariff escalation.', 'Mixing up erosion of preferences with tariff escalation.'),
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
    text: 'Who exerts influence on trade negotiations?',
    hints: ['Governments sit at the table, but are they alone in shaping the talks?'],
    working: [['Reasoning', 'Interest groups, lobbies, pressure groups and non-governmental organisations also take part in shaping positions.']],
    explanation: 'National governments are not the sole stakeholders in a trade negotiation.',
    options: ['National governments alone', 'The WTO’s Director General alone', 'Governments, along with interest groups and non-governmental organisations', 'Exporters of the largest country alone'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought that only governments have a stake.', why: 'Other groups also press their cases.', key: true },
      b: { mistake: 'Gave the head of the Secretariat the deciding role.', why: 'Rules are negotiated among member governments.' },
      d: { mistake: 'Named one group in one country.', why: 'Many interests in many countries are at work.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'What did the GATT cover?',
    hints: ['Recall the reasons it lost relevance.'],
    working: [['Reasoning', 'Services and intellectual property were outside it, and these came in with the WTO.']],
    explanation: 'The GATT covers international trade in goods.',
    options: ['Trade in goods', 'Trade in services alone', 'Intellectual property alone', 'Goods, services and intellectual property'],
    answer: 'a',
    errors: {
      b: { mistake: 'Named an area that was left out of it.', why: 'Services came in with the GATS.' },
      c: { mistake: 'Named an area that was left out of it.', why: 'Intellectual property came in with TRIPS.' },
      d: { mistake: 'Gave the GATT the coverage of the WTO.', why: 'That wider coverage belongs to the WTO.', key: true },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Which round of negotiations led to the creation of the WTO?',
    hints: ['It was the eighth round, the last under the GATT.'],
    working: [['Reasoning', 'The Uruguay Round ended in the agreement that created the WTO.']],
    explanation: 'The Uruguay Round marked the birth of the WTO.',
    options: ['The Doha Round', 'The Tokyo Round', 'The Kennedy Round', 'The Uruguay Round'],
    answer: 'd',
    errors: {
      a: { mistake: 'Mixed up the eighth and ninth rounds.', why: 'Doha was launched by the WTO itself.', key: true },
      b: { mistake: 'Named an earlier GATT round.', why: 'The WTO came from the last GATT round, and the Tokyo Round came before it.' },
      c: { mistake: 'Named an earlier GATT round.', why: 'The WTO came from the last GATT round, and the Kennedy Round came well before it.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'How often must the WTO’s Ministerial Conference meet at the least?',
    hints: ['The General Council meets more often than this.'],
    working: [['Reasoning', 'The Ministerial Conference meets at least once every two years.']],
    explanation: 'The top body meets at least once every two years; the General Council meets several times a year.',
    options: ['Several times a year', 'Once every two years', 'Once every ten years', 'Only when a new round begins'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the frequency of the General Council.', why: 'That is how often the General Council meets.', key: true },
      c: { mistake: 'Thought the conference is rare.', why: 'It meets far more often than that.' },
      d: { mistake: 'Tied the meetings to rounds.', why: 'The meetings are regular.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Which of these is not a function of the WTO?',
    hints: ['The WTO deals with the rules of trade. Does it also run a country’s budget?'],
    working: [['Reasoning', 'It is a forum for negotiation, it administers agreements, reviews trade policies, assists developing countries and cooperates with other organisations.']],
    explanation: 'Setting a member’s domestic budget has nothing to do with the WTO.',
    options: ['Administering trade agreements', 'Reviewing national trade policies', 'Assisting developing countries on trade policy', 'Fixing the national budgets of members'],
    answer: 'd',
    errors: {
      a: { mistake: 'Did not recognise a function.', why: 'Administering trade agreements is a core function.', key: true },
      b: { mistake: 'Did not recognise a function.', why: 'Reviews are carried out through the Trade Policy Review Mechanism.' },
      c: { mistake: 'Did not recognise a function.', why: 'Technical assistance and training are provided.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Country M, a WTO member, gives Country N, also a member, a lower duty on rice. No trade agreement or special scheme applies. What must Country M do?',
    hints: ['A favour to one member...'],
    working: [['Reasoning', 'Under most-favoured-nation treatment, the same lower duty must go to all other members.']],
    explanation: 'Grant a favour to one member, and it must be given to all.',
    options: ['Nothing further: the favour is its own business', 'Give the same lower duty to all WTO members', 'Remove all its duties on rice', 'Raise the sales tax on local rice'],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought that a favour stays between two members.', why: 'Without an exception, it must be extended to all.', key: true },
      c: { mistake: 'Thought that all duties must go.', why: 'Only the same treatment is needed, not a zero duty.' },
      d: { mistake: 'Mixed in national treatment.', why: 'The issue is between foreign suppliers, not foreign and local.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'What is a bound tariff?',
    hints: ['A binding is a promise about the future.'],
    working: [['Reasoning', 'A bound rate is the upper limit on the tariff that a country has committed to.']],
    explanation: 'A bound tariff is a ceiling, set by a country’s WTO commitments.',
    options: ['The lowest rate that a country may charge', 'The ceiling on the tariff, under a country’s commitments', 'A tariff on exported goods', 'A single tariff for all goods'],
    answer: 'b',
    errors: {
      a: { mistake: 'Read the bound rate as a floor.', why: 'It is an upper limit, not a lower one.', key: true },
      c: { mistake: 'Took it for an export duty.', why: 'A binding is a limit on customs tariffs on imports.' },
      d: { mistake: 'Took it for one rate on all goods.', why: 'Bindings are set product by product.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Which agreement replaced the Multi-Fibre Arrangement?',
    hints: ['Fibres become cloth.'],
    working: [['Reasoning', 'The Agreement on Textiles and Clothing replaced it, bringing the sector under GATT disciplines.']],
    explanation: 'The Agreement on Textiles and Clothing replaced the Multi-Fibre Arrangement, in place since 1974.',
    options: ['The Agreement on Agriculture', 'The General Agreement on Trade in Services', 'The Agreement on Textiles and Clothing', 'The Agreement on Safeguards'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought of fibre as a farm crop.', why: 'That agreement is on market access, domestic support and export subsidies.', key: true },
      b: { mistake: 'Named the agreement on services.', why: 'Textiles are goods.' },
      d: { mistake: 'Named the agreement on import surges.', why: 'It deals with emergency measures.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c9',
    difficulty: 'easy',
    text: 'What was the most controversial subject on the Doha Agenda?',
    hints: ['The same subject delayed the Uruguay Round.'],
    working: [['Reasoning', 'Agriculture divided members in both rounds.']],
    explanation: 'Agriculture trade was the most controversial subject on the Doha Agenda.',
    options: ['Agriculture trade', 'Civil aircraft', 'Pre-shipment inspection', 'The location of the Secretariat'],
    answer: 'a',
    errors: {
      b: { mistake: 'Named a plurilateral subject.', why: 'Civil aircraft was not the sticking point.', key: true },
      c: { mistake: 'Named a procedural agreement.', why: 'This was not the sticking point.' },
      d: { mistake: 'Named an administrative matter.', why: 'This was not on the agenda.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'Group X has no tariffs among members and a common external tariff. Group Y has the same, plus free movement of labour and capital. Group Z has all of that, plus one currency. Which is the correct labelling?',
    hints: ['Each group adds one thing to the last.'],
    working: [['Reasoning', 'Common external tariff: customs union. Add free factors: common market. Add one currency: economic and monetary union.']],
    explanation: 'X is a customs union, Y a common market and Z an economic and monetary union.',
    options: ['X free-trade area; Y customs union; Z common market', 'X customs union; Y economic and monetary union; Z common market', 'X common market; Y customs union; Z economic and monetary union', 'X customs union; Y common market; Z economic and monetary union'],
    answer: 'd',
    errors: {
      a: { mistake: 'Started one stage too low.', why: 'A common external tariff rules out a free-trade area.', key: true },
      b: { mistake: 'Swapped the last two stages.', why: 'The shared currency marks the monetary union.' },
      c: { mistake: 'Swapped the first two stages.', why: 'Free movement of factors marks the common market.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a pump maker in Coimbatore'),
  cardsLevel(T, 2, 'Cards: agreements, the WTO and its rules'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E20.rta-form-by-name', 'E20.gatt-or-wto', 'E20.wto-body-by-name', 'E20.wto-principle-by-name', 'E20.wto-agreement-by-name'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(4, 7, 9) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5, 6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Agreements and history', 10, 0.7, {
    templateIds: ['E20.rta-form-from-scene', 'E20.gatt-statements', 'E20.doha-and-g20-statements'],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'The WTO at work', 10, 0.7, {
    templateIds: ['E20.wto-body-from-scene', 'E20.mfn-or-national-treatment', 'E20.wto-agreement-from-scene'],
    handwrittenIds: hwIds(6, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(6, 8, 10),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Regional trade agreement', definition: 'A treaty between two or more governments, formed to reduce trade barriers between members and setting the rules of trade for those who sign.' },
  { term: 'Unilateral trade agreement', definition: 'An offer of trade incentives by an importing country, made on its own to help an exporting country’s economy.' },
  { term: 'Bilateral agreement', definition: 'Rules of trade between two countries, two blocs, or a bloc and a country.' },
  { term: 'Regional preferential trade agreement', definition: 'Reciprocal, preferential cuts in barriers among a group, for members only.' },
  { term: 'Trading bloc', definition: 'A group of countries with a free trade agreement between themselves, which may apply a common external tariff to others.' },
  { term: 'Free-trade area', definition: 'A group that removes tariffs and quotas among members, each of whom keeps its own tariff against outsiders.' },
  { term: 'Customs union', definition: 'A group that removes tariffs among members and keeps a common external tariff.' },
  { term: 'Common market', definition: 'A customs union with free flow of labour, capital and other factors.' },
  { term: 'Economic and monetary union', definition: 'A common market whose members share one currency.' },
  { term: 'GATT', definition: 'The General Agreement on Tariffs and Trade, which covers international trade in goods.' },
  { term: 'Uruguay Round', definition: 'The eighth round of multilateral negotiations, which gave birth to the WTO.' },
  { term: 'WTO', definition: 'The World Trade Organization, the only global organisation dealing with the rules of trade between nations.' },
  { term: 'Ministerial Conference', definition: 'The WTO’s top decision-making body, which meets at least once every two years.' },
  { term: 'General Council', definition: 'The WTO body that meets several times a year in Geneva, and also as the Trade Policy Review Body and the Dispute Settlement Body.' },
  { term: 'Most-favoured-nation treatment', definition: 'The principle that a favour given to one WTO member must be given to all.' },
  { term: 'National treatment', definition: 'The principle that imported and local items are to be treated equally once the foreign item has entered the market.' },
  { term: 'Bound tariff', definition: 'The ceiling on a tariff under a country’s commitments, changed only after negotiating with partners.' },
  { term: 'Progressive liberalisation', definition: 'Lowering trade barriers gradually, through negotiation.' },
  { term: 'Plurilateral agreement', definition: 'An agreement among several countries with a common interest, which does not involve all WTO members.' },
  { term: 'Doha Development Agenda', definition: 'The formal name of the Doha Round, the ninth round since the Second World War.' },
  { term: 'Tariff escalation', definition: 'The rise in a tariff with the stage of processing of a product.' },
  { term: 'Erosion of preferences', definition: 'The loss in value of a preferential rate as ordinary tariffs fall.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U9',
    unitTitle: 'International Trade',
    title: 'Trade negotiations',
    summary:
      'Trade negotiations and the forms of regional trade agreement, the GATT and why it lost relevance, the Uruguay Round, the WTO’s objectives, structure, guiding principles and agreements, the Doha Round, the G20 and the concerns about the WTO.',
    order: 20,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
