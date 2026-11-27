/**
 * E19 Trade theories and trade policy instruments: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Conventions: costs are labour hours for 1 unit unless
 * a table says otherwise; opportunity cost is the other good given up for 1 unit; a mixed tariff
 * charges one basis, a compound tariff adds both; tariff here means import duty unless stated.
 */
import { formatRupees } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E19';
const HW = 'hw';
const rs = formatRupees;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Why nations trade, and the case against',
    oneLiner: 'Trade across borders is wider and more complex than trade at home; its gains are large but not always equal.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Mercantilism and absolute advantage',
    oneLiner: 'Mercantilists wanted exports up and imports down; Adam Smith based trade on a lower absolute cost.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Comparative advantage',
    oneLiner: 'Even a country better at everything gains by exporting what it does relatively best: opportunity cost decides.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Heckscher-Ohlin and the modern theory',
    oneLiner: 'Countries export goods that use their relatively abundant factor intensively; endowments explain comparative costs.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'New trade theory',
    oneLiner: 'Economies of scale, network effects and imperfect competition explain trade between similar countries in similar goods.',
    links: ['c4', 'c1'],
  },
  {
    id: 'c6',
    title: 'Forms of tariff and the duty they collect',
    oneLiner: 'Specific is per unit, ad valorem is a percentage, mixed is one or the other, compound is both; duties also answer unfair trade.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Effects of a tariff',
    oneLiner: 'The home price rises; producers and the government gain; consumers and foreign exporters lose; imports fall.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Non-tariff measures',
    oneLiner: 'Rules other than ordinary tariffs that change traded quantities or prices: technical, such as SPS and TBT, and non-technical, such as quotas.',
    links: ['c6', 'c7', 'c9'],
  },
  {
    id: 'c9',
    title: 'Export-related measures',
    oneLiner: 'Exporting countries may ban, tax or subsidise exports, or limit them voluntarily to avoid retaliation.',
    links: ['c8', 'c6'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E19:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'In Country M, 1 unit of jute takes 4 hours and 1 unit of tea takes 8 hours. What is the opportunity cost of 1 unit of jute in Country M?' },
    conventions: ['The opportunity cost of 1 unit of a good is the amount of the other good given up to make it. Labour is the only cost.'],
    hints: ['The hours used for 1 unit of jute could have gone to tea instead.'],
    working: [{ title: 'Opportunity cost', text: '4 ÷ 8 = 0.50 units of tea' }],
    explanation: 'Four hours would make half a unit of tea, so each unit of jute gives up 0.50 units of tea.',
    options: [
      { id: 'a', text: '2.00 units of tea' },
      { id: 'b', text: '4.00 units of tea' },
      { id: 'c', text: '0.50 units of tea' },
      { id: 'd', text: '12.00 units of tea' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Turned the ratio upside down.', why: 'That is the cost of 1 unit of tea, measured in jute.', key: true },
      { value: 'b', mistake: 'Gave the difference between the hours.', why: 'Opportunity cost is a ratio, and it is measured in the other good.' },
      { value: 'd', mistake: 'Added the hours.', why: 'Hours are not units of tea; divide the hours for jute by the hours for tea.' },
    ],
  },
  {
    id: 'lesson:E19:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A country puts a tariff on imported sewing machines. Who gains from it in that country?' },
    conventions: ['The world price of sewing machines does not change.'],
    hints: ['Ask who receives something more because of the higher home price.'],
    working: [{ title: 'Follow the price', text: 'The home price rises: home makers sell more at a better price, and the government collects the duty.' }],
    explanation: 'Home producers and the government gain; home consumers lose, because they pay more and buy less.',
    options: [
      { id: 'a', text: 'Consumers of sewing machines' },
      { id: 'b', text: 'Home producers of sewing machines and the government' },
      { id: 'c', text: 'Foreign makers of sewing machines' },
      { id: 'd', text: 'Nobody, as a tariff only moves money around' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought protection helps those who buy the good.', why: 'Consumers pay a higher price and buy a smaller quantity.', key: true },
      { value: 'c', mistake: 'Thought foreign makers gain from the higher price.', why: 'The duty goes to the government, and their market access worsens.' },
      { value: 'd', mistake: 'Did not follow the higher price to those who gain.', why: 'Producer surplus and government revenue both rise.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A garment workshop in Tiruppur**',
      'Kavya runs a workshop in Tiruppur that sells shirts to buyers abroad and buys fine zips from abroad, although India makes zips too. One morning Kavya’s supplier writes that the duty on zips has gone up, and a buyer in another country adds a new rule on labels. Why does a country buy what it can make? And why do governments interfere with this trade?',
      '',
      '**International trade** is the exchange of goods, services and resources between countries. It is more complex than internal trade: it involves several currencies, different legal systems and varied customers.',
      '',
      'Its **benefits** are many. It stimulates efficiency and growth, since a wider market allows more division of labour; resources go to their best use; domestic monopolies are less likely; inputs can be sourced at competitive prices; foreign exchange is earned; automation, innovation and research are encouraged; banking, insurance and logistics grow; emerging economies can move up the value chain; exports are diversified; and bonds between nations grow stronger.',
      '',
      'The **arguments against** are real too. Gains may be unequal, poorer countries can be exploited by stronger global firms, the environment and natural resources can suffer, trade cycles spread quickly, dependence on others can weaken economic autonomy, too much export orientation can distort investment, and partners’ policies can change without warning.',
      '',
      '**How thinking on trade developed**',
      '**Mercantilism** was the policy trend in Europe from the 16th to the 18th centuries. The state controlled industry and trade, on the belief that national power comes from a lasting excess of exports over imports. Exports brought in precious metals, and high tariffs kept imports down.',
      '',
      '**Adam Smith** answered with **absolute advantage**: a country should specialise in the good it can make with fewer resources than the other country. The theory assumes two countries, two goods, no transport cost, cost measured by labour, and labour that moves within a country but not between countries. If a country has no absolute advantage in anything, this theory says no trade will occur.',
      '',
      '**David Ricardo** went further with **comparative advantage**: what matters is relative cost. A country better at everything should still export what it does relatively best, and import the goods in which its lead is smaller. Its weaker partner exports the good in which its disadvantage is smaller. Ricardo’s theory rests on the labour theory of value. **Haberler** later removed that dependence on labour by restating the idea through **opportunity cost**: the cost of a good is what is given up to make it.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Labour hours for 1 unit: Country P is better at both goods',
      head: ['Country', 'Cloth', 'Wheat', 'Opportunity cost of 1 unit of cloth'],
      rows: [
        ['Country P', '3 hours', '6 hours', '3 ÷ 6 = 0.50 units of wheat'],
        ['Country Q', '12 hours', '8 hours', '12 ÷ 8 = 1.50 units of wheat'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: who exports what, and who gains',
    steps: [
      { title: 'Absolute advantage', md: 'Country P needs fewer hours for both goods, so it has an absolute advantage in both. Absolute advantage alone would say that no trade takes place.' },
      { title: 'Comparative advantage', md: 'P’s lead is 12 ÷ 3 = 4 times in cloth and 8 ÷ 6 = 1.33 times in wheat, so cloth is its comparative advantage. Q’s disadvantage is smaller in wheat, so wheat is Q’s comparative advantage.' },
      { title: 'Check by opportunity cost', md: 'Cloth costs 0.50 units of wheat in P and 1.50 units in Q. The lower opportunity cost marks the exporter: P exports cloth and Q exports wheat.' },
      { title: 'A rate that suits both', md: 'Both gain if 1 unit of cloth fetches more than 0.50 and less than 1.50 units of wheat. At exactly 0.50, P gains nothing; at exactly 1.50, Q gains nothing.' },
      { title: 'The gain in hours', md: 'Say 1 unit of cloth exchanges for 1 unit of wheat. P spends 3 hours on the cloth and gets wheat that would cost 6 hours at home, a gain of 3 hours. Q spends 8 hours on the wheat and gets cloth that would cost 12 hours, a gain of 4 hours. Both sides gain, so trade is not a zero-sum game.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a country better at everything still trades**',
      'A surgeon may be the fastest typist in the hospital, yet the surgeon does not type the reports. Every hour typing is an hour not spent operating, and that is what really costs the hospital. Countries are the same. Country P could grow its own wheat, but each unit of wheat would cost it 2 units of cloth that it could have made instead. Buying wheat from Q is cheaper in the only way that matters: what is given up.',
      'So a country can lack an absolute advantage in everything, but it cannot lack a comparative advantage in everything. This is why a poor country can trade profitably with a rich one.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Why comparative costs differ: Heckscher-Ohlin**',
      'Ricardo did not say why comparative costs differ. Eli Heckscher and Bertil Ohlin did. Their **factor-endowment theory**, also called the **modern theory of trade**, says that a country tends to export goods that use its relatively abundant factor intensively, and to import goods that use its scarce factor intensively. A capital-rich country exports capital-intensive goods, and a labour-rich country exports labour-intensive goods. Abundance is relative: it is capital per unit of labour that counts, not the size of the stock. The **factor-price equalisation theorem** adds that free trade tends to bring wages and returns on capital closer together across countries.',
      '',
      'The two theories differ in several ways:',
      '• The comparative cost theory rests on the labour theory of value and has one factor. The modern theory rests on money cost and has two factors, extendable to more.',
      '• The comparative cost theory treats international trade as quite distinct from domestic trade. The modern theory treats it as a special case of inter-regional trade.',
      '• The comparative cost theory puts differences down to the productive efficiency of workers and does not give their cause. The modern theory puts them down to factor endowments, and sees factor price differences as the main cause of commodity price differences.',
      '• The comparative cost theory is normative: it tries to show the gains from trade. The modern theory is positive: it concentrates on the basis of trade.',
      '',
      '**New trade theory**',
      'Factor endowments cannot explain everything. Paul Krugman noticed that most trade takes place between countries with similar ratios of capital to labour, and much of it is **intra-industry trade**: the same kind of good moves both ways, as when a country both exports and imports machine tools. **New trade theory** explains this with imperfect competition and increasing returns. It keeps the idea that trade is a positive-sum game, and adds gains over and above comparative advantage, because wider markets increase competition and allow greater economies of scale. In this picture, markets normally lead to results short of the best.',
      '',
      'Two ideas matter. **Economies of scale**: a firm serving foreign as well as home buyers makes more, and its cost per unit falls. **Network effects**: a product’s value to one user rises with the number of users, as with a messaging app. This is also called the bandwagon effect.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Trade policy: tariffs**',
      'Under free trade, prices are set by market forces with the least state interference. **Protectionism** shields domestic producers through tariffs, quotas and other instruments, and **trade liberalisation** brings barriers down. **Trade policy** covers all the instruments a government uses to promote or restrict imports and exports, and its approach to trade negotiations. The instruments are price-related measures, such as tariffs, and non-price measures, called non-tariff measures. Countries also shape their trade policy through trade agreements: India, for example, has a comprehensive economic partnership agreement with the UAE and an economic cooperation and trade agreement with Australia.',
      '',
      'A **tariff**, or customs duty, is a tax charged at the border. Here it means an import duty. It raises revenue and, more importantly, protects home industries that compete with imports. It raises the home price and leaves the world price unaffected.',
      '',
      '• **Specific**: a fixed sum per unit. No customs valuation is needed, but its protective value falls as the import price rises.',
      '• **Ad valorem**: a percentage of value. It keeps its protective value, but it rewards understating the value on invoices.',
      '• **Mixed**: stated both ways, with one charged, usually whichever gives more and at times whichever gives less. **Compound**: both charged and added together.',
      '• **Technical**: based on the specific contents of the goods, or their components.',
      '• **Tariff rate quota**: a low rate up to a set quantity, and a much higher rate above it.',
      '• **Most-favoured-nation (MFN)**: the rate promised to other WTO members, unless a preferential agreement applies; in practice the highest rate that members charge each other, though some countries charge non-members more. **Preferential**: a lower rate for agreement partners or under schemes such as the Generalized System of Preferences.',
      '• **Bound**: a legal ceiling that a member can raise only by negotiating and compensating partners. **Applied**: the rate actually charged, which cannot exceed the bound rate.',
      '• **Escalated**: rates that rise along the value chain, which keeps developing countries as suppliers of raw materials.',
      '• **Variable**: fixed to bring the import price up to the domestic support price. **Prohibitive**: so high that no imports enter. An **import subsidy** is a negative tariff.',
      '',
      '**Responses to unfair trade** are called **trigger-price mechanisms**: tariffs brought in quickly once a distortion is confirmed. **Dumping** is selling abroad below the home price or below full average cost. It may be persistent, seasonal, cyclical or predatory, and it calls for an **anti-dumping duty** when the home industry is seriously injured and protection is in the national interest. A **countervailing duty** offsets the low prices made possible by export subsidies and tax concessions in the exporter’s home country. Both are tariffs in form, so a countervailing duty is not counted as a non-tariff barrier.',
      '',
      '**What a tariff does**',
      `Suppose table fans cost ${rs(1000)} on the world market. At that price, home buyers want 8,000 and home firms make 2,000, so 6,000 are imported. A tariff of ${rs(200)} takes the home price to ${rs(1200)}. Buyers now want 7,000, and home firms make 3,000, so imports fall to 4,000. The government collects ${rs(200)} × 4,000 = ${rs(800000)}.`,
      '',
      'So consumers lose consumer surplus, home producers gain producer surplus, output and jobs in the protected industry rise, and the government gains revenue. Foreign exporters lose market access. And because a tariff disregards comparative advantage, it discourages efficient production abroad and encourages inefficient production at home.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a tariff and a quota are not the same**',
      'Suppose a quota cuts fan imports to 4,000 as well. The home price again rises, consumers again lose and producers again gain. But the quota collects no duty. Whoever holds a licence buys at the world price, sells at the home price, and keeps the gap as a **quota rent**. The same rise in price sends money to the government under a tariff, and to licence holders under a quota.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Non-tariff measures**',
      'As tariffs have come down, **non-tariff measures** (NTMs) have grown: policy measures, other than ordinary customs tariffs, that can change the quantities traded, or prices, or both. They are less visible than tariffs. **Non-tariff barriers** (NTBs) are the subset of NTMs with a protectionist or discriminatory intent. WTO agreements allow NTMs in certain circumstances, but it can be hard to tell a fair measure from a protectionist one.',
      '',
      '**Technical measures** concern the product itself. **Sanitary and phytosanitary (SPS)** measures protect human, animal or plant life from pests, toxins and disease. **Technical barriers to trade (TBT)** are mandatory standards on size, shape, design, labelling, performance and production method, with the tests that check them. Both have sound purposes, and both can raise exporters’ costs and work as obstacles.',
      '',
      '**Non-technical measures** concern the conditions of trade. They are grouped as **hard** measures (price and quantity controls), **threat** measures (such as anti-dumping and safeguards) and **other** measures (such as trade-related finance and investment rules). Measures are also sorted by who imposes them: import-related measures by the importing country, export-related measures by the exporting country. Procedural obstacles, such as delays in testing or certification, can also make a rule hard to follow.',
      '',
      '• **Import quota**: a physical limit for a period, usually enforced by licences. A **binding** quota is below the free-trade level of imports; a **non-binding** one is at or above it. A quota may be absolute, or allocated by country, seasonal or temporary. The government receives no revenue, and licence holders earn a **quota rent**.',
      '• **Price control** (para-tariff) measures, such as a minimum import price. **Non-automatic licensing** and prohibitions limit quantity.',
      '• **Financial measures** raise import costs through foreign exchange rules or advance payment. **Measures affecting competition** give exclusive rights, as to a canalising agency.',
      '• **Government procurement** policies favour home firms. **Trade-related investment measures** include local content rules.',
      '• **Distribution restrictions** and **restrictions on post-sales services** limit how goods are sold and serviced. **Administrative procedures** add cost and delay. **Rules of origin** settle the national source of a product.',
      '• **Safeguard measures** temporarily restrict imports when a surge injures, or threatens serious injury to, a home industry; they must be limited in time and non-discriminatory. An **embargo** is a total ban on trade with a country or region, the most extreme barrier.',
      '',
      '**Export-related measures**',
      'The exporting country has its own instruments. An **export ban** keeps goods at home in a shortage, and by cutting world supply it tends to raise world prices. An **export tax** reduces exports, adds to home supply, lowers the home price and raises home consumption. **Export subsidies and incentives**, such as grants, loans and duty-free imported inputs, encourage selling abroad; a **duty drawback** returns the duties paid on what goes into exported goods. A **voluntary export restraint** (VER) is an informal quota run by the exporting country after negotiation, usually to appease the importer and avoid retaliation; like tariffs and quotas, it raises home prices in the importing country and costs its consumers surplus.',
      '',
      'Kavya’s two letters now make sense: the duty on zips is a tariff, which protects the home zip makers at a cost to users like the workshop, and the label rule is a technical barrier to trade, which the workshop must meet to keep its buyer.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E19.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'International trade and internal trade', 'International trade is the exchange of goods, services and resources between countries. It is more complex than internal trade, because it involves several currencies, different legal systems and varied customers.', 'A Surat trader selling within Gujarat deals in rupees under one law; selling to Dubai brings in another currency and another legal system.', 'Thinking international trade covers only goods, or only goods a country cannot make.'),
  card(2, 'c1', 'Gains from trade and the case against', 'For: wider markets, efficient use of resources, fewer monopolies, cheaper inputs, innovation, export diversification, closer ties. Against: unequal gains, exploitation, damage to resources, rapid spread of trade cycles, risky dependence, distorted investment, policy risk.', 'Cheaper imported components are a gain; a crisis abroad quickly hurting home exporters is a cost.', 'Taking the spread of trade cycles for a benefit of integration.'),
  card(3, 'c2', 'Mercantilism', 'The European policy of the 16th to 18th centuries in which the state controlled trade and industry. National power was thought to come from a lasting excess of exports over imports, which brought in precious metals; high tariffs held imports down.', 'A ruler who pays bounties on exports and taxes foreign cloth heavily is acting on mercantilist ideas.', 'Thinking mercantilists wanted free trade.'),
  card(4, 'c2', 'Theory of absolute advantage (Adam Smith)', 'A country should specialise in the good it makes with fewer resources than the other country. Assumes two countries, two goods, no transport cost, labour as the measure of cost, and labour mobile within but not between countries. With no absolute advantage in anything, no trade occurs.', 'If tea takes 4 hours in A and 7 in B, and rice 9 in A and 5 in B, A exports tea and B exports rice.', 'Reading more hours as an advantage.'),
  card(5, 'c3', 'Theory of comparative advantage (Ricardo)', 'A country exports the good in which its advantage is greatest, or its disadvantage smallest, and imports the other. Even a country better at everything gains. It rests on the labour theory of value.', 'A country three times as good at footwear and five times as good at turbines exports turbines and imports footwear.', 'Thinking a country better at both goods has no reason to trade.'),
  card(6, 'c3', 'Opportunity cost in trade (Haberler)', 'The opportunity cost of a good is the amount of the other good given up to make it: hours for this good ÷ hours for the other good. Haberler used it to free comparative advantage from dependence on labour. The country with the lower opportunity cost exports the good.', 'If cloth takes 3 hours and wheat 6 hours, 1 unit of cloth costs 0.50 units of wheat.', 'Turning the ratio upside down, or mixing the two countries’ rows.'),
  card(7, 'c3', 'Rate of exchange and gain in hours', 'Both countries gain only if the rate lies strictly between their two opportunity costs. A country’s gain in hours is the home cost of what it imports less the hours spent on the export paid for it.', 'If 1 unit of cloth costs 3 hours and buys 1 unit of wheat worth 6 hours at home, the gain is 3 hours.', 'Giving only the home cost of the import, and forgetting the hours spent on the export.'),
  card(8, 'c4', 'Heckscher-Ohlin theory', 'Also the factor-endowment theory or modern theory of trade. A country exports goods that use its relatively abundant factor intensively, and imports goods that use its scarce factor intensively. Abundance is relative to the other factor.', 'A country with 900 units of capital and 3,000 of labour is labour-abundant compared with one with 500 and 800, though its capital stock is larger.', 'Taking a large stock of capital to mean capital abundance.'),
  card(9, 'c4', 'Comparative cost theory and modern theory compared', 'Comparative costs: labour theory of value, one factor, trade distinct from domestic trade, normative. Modern: money cost, two or more factors, trade a special case of inter-regional trade, factor endowments explain the differences, positive.', 'Asking why a country has a comparative advantage in carpets leads to its plentiful skilled labour, which is the question the modern theory answers.', 'Swapping the labels normative and positive.'),
  card(10, 'c4', 'Factor-price equalisation theorem', 'International trade tends to equalise factor prices between trading nations, so that with free trade wages and returns on capital converge across countries.', 'As a labour-rich country exports more labour-intensive goods, demand for its labour rises and wages move closer to those abroad.', 'Thinking the theorem says that the prices of goods, rather than of factors, are what it equalises.'),
  card(11, 'c5', 'New trade theory', 'Many traded goods come from oligopolistic industries with economies of scale, so markets normally fall short of the best result. It keeps the gains of traditional theory and adds gains from scale and competition. Krugman showed that most trade is between countries with similar capital-labour ratios.', 'Germany and Japan each export cameras to the other, though both are rich in capital.', 'Thinking new trade theory rejects the gains from trade.'),
  card(12, 'c5', 'Intra-industry trade, economies of scale and network effects', 'Intra-industry trade is two-way trade in similar goods. Economies of scale lower unit cost as a firm serves more buyers. Network effects raise a product’s value to one user as more people use it; this is the bandwagon effect.', 'A country exports window air conditioners and imports large central chillers.', 'Mixing up economies of scale (lower cost) with network effects (higher value to users).'),
  card(13, 'c6', 'Specific and ad valorem tariffs', 'Specific: a fixed sum per unit; no valuation needed; protective value falls as prices rise. Ad valorem: a percentage of value; protective value holds; it invites undervaluation on invoices.', `${rs(100)} per unit on a ${rs(500)} good is 20% of its price, but only 10% once the price is ${rs(1000)}.`, 'Saying a specific tariff keeps pace with inflation.'),
  card(14, 'c6', 'Mixed and compound tariffs', 'Mixed: stated on value and on quantity, and only one is charged, usually whichever gives more and at times whichever gives less. Compound: both are charged and added: duty = specific rate × quantity + ad valorem rate × value.', `On 100 units worth ${rs(2000)} each, 10% or ${rs(150)} per unit whichever is higher gives ${rs(20000)}; 10% plus ${rs(150)} per unit gives ${rs(35000)}.`, 'Adding the two parts of a mixed tariff.'),
  card(15, 'c6', 'Bound, applied, MFN and preferential tariffs', 'Bound: a legal ceiling, raised only by negotiating and compensating partners. Applied: the rate actually charged, at or below the bound rate. MFN: the rate promised to WTO members unless a preferential agreement applies. Preferential: a lower rate for partners.', 'Bound at 30%, a country may charge 22% and later 28% without negotiation, but not 35%.', 'Thinking the MFN rate is the lowest rate; in practice it is the highest that members charge each other.'),
  card(16, 'c6', 'Tariff rate quota, escalated, variable and prohibitive tariffs', 'Tariff rate quota: a low rate up to a quantity, a much higher rate above it. Escalated: rates rise along the value chain. Variable: brings the import price up to the support price. Prohibitive: so high that no imports enter.', 'A rate of 3% on raw hides and 25% on leather bags is escalated.', 'Charging the higher rate of a tariff rate quota on all the imports.'),
  card(17, 'c6', 'Anti-dumping and countervailing duties', 'Both are trigger-price responses to confirmed distortions. An anti-dumping duty offsets selling abroad below the home price or below full average cost. A countervailing duty offsets low prices due to export subsidies and tax concessions at home.', 'A firm’s underpricing draws an anti-dumping duty; a foreign government’s grant to its exporters draws a countervailing duty.', 'Swapping the two: dumping is the firm’s act, and a subsidy is the government’s.'),
  card(18, 'c7', 'Effects of an import tariff', 'The home price rises and the world price does not change. Consumers lose surplus and buy less. Home producers gain surplus, make more and hire more. The government gains revenue. Imports and foreign market access fall. Comparative advantage is disregarded.', `With a tariff of ${rs(50)} and imports of 3,000 units after the tariff, revenue is ${rs(150000)}.`, 'Charging the tariff on the imports of free trade, or on all consumption.'),
  card(19, 'c8', 'NTMs, NTBs, SPS and TBT', 'NTMs are policy measures other than ordinary tariffs that can change traded quantities or prices. NTBs are the subset with a protectionist intent. SPS measures protect life and health from pests, toxins and disease. TBT measures are mandatory product standards and their tests.', 'A limit on a toxin in peanuts is SPS; a compulsory label on a fan’s power use is TBT.', 'Treating NTMs and NTBs as the same thing.'),
  card(20, 'c8', 'Import quotas and quota rent', 'A quota is a physical limit on imports for a period, enforced by licences. Binding: below the free-trade level. Non-binding: at or above it. It raises the home price, as a tariff does, but the government receives no revenue; licence holders earn a quota rent.', `With a world price of ${rs(100)}, a home price of ${rs(130)} and a quota of 1,000 units, the rent is ${rs(30000)}.`, 'Saying a quota brings revenue to the government.'),
  card(21, 'c8', 'Other non-technical measures', 'Price control (para-tariff), non-automatic licensing, financial measures, measures affecting competition, government procurement, local content rules, distribution and post-sales restrictions, administrative procedures, rules of origin, safeguards and embargoes.', 'A rule that a state hospital buys only from local makers is a government procurement policy.', 'Mixing up a safeguard, which answers a surge of imports, with an anti-dumping duty, which answers unfair pricing.'),
  card(22, 'c9', 'Export-related measures', 'Ban: keeps goods at home and tends to raise world prices. Tax: cuts exports, raises home supply, lowers the home price. Subsidy: encourages exports. Duty drawback: returns duties paid on what goes into exported goods. Voluntary export restraint: an informal quota run by the exporter to avoid retaliation; it raises prices in the importing country.', 'A country limits its car shipments to a large buyer to avoid a threatened restriction: that is a VER.', 'Thinking a VER is imposed by the importing country.'),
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
    text: 'Which of these sets international trade apart from internal trade?',
    conventions: [],
    hints: ['Think of what changes when goods cross a border.'],
    working: [['Reasoning', 'A border brings in another currency, another legal system and different customers.']],
    explanation: 'International trade deals with several currencies and legal systems, which makes it more complex than internal trade.',
    options: ['Buyers and sellers agree a price', 'Goods are carried from seller to buyer', 'Transactions involve more than one currency and legal system', 'Sellers earn a profit'],
    answer: 'c',
    errors: {
      a: { mistake: 'Named something true of all trade.', why: 'Agreeing a price happens within a country too.', key: true },
      b: { mistake: 'Named something true of all trade.', why: 'Goods are carried in internal trade as well.' },
      d: { mistake: 'Named something true of all trade.', why: 'Profit is sought in internal trade as well.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'What did mercantilists hold about a nation’s imports and exports?',
    conventions: [],
    hints: ['Mercantilists saw national power in a lasting excess of one over the other.'],
    working: [['Reasoning', 'Exports brought in precious metals, so they wanted more exports and fewer imports.']],
    explanation: 'Mercantilism aimed at large exports and small imports, with the state controlling trade.',
    options: ['Exports should exceed imports by as much as possible', 'Imports should be free of all duty', 'Imports and exports should always balance', 'The state should keep out of trade'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the view of free traders.', why: 'Mercantilists favoured high tariffs on foreign goods.' },
      c: { mistake: 'Thought balance was the goal.', why: 'The aim was an excess of exports, not a balance.' },
      d: { mistake: 'Gave the opposite of mercantilism.', why: 'Mercantilism used the power of the state to control industry and trade.', key: true },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'In Country P, 1 unit of tea takes 5 hours and 1 unit of rice takes 8 hours. In Country Q, 1 unit of tea takes 9 hours and 1 unit of rice takes 6 hours. Which statement is correct?',
    conventions: ['Labour is the only cost.'],
    hints: ['Compare the two countries on each good.'],
    working: [
      ['Tea', 'P needs 5 hours and Q needs 9, so P has the absolute advantage.'],
      ['Rice', 'Q needs 6 hours and P needs 8, so Q has the absolute advantage.'],
    ],
    explanation: 'Each country has an absolute advantage in one good: P in tea and Q in rice.',
    options: ['P has an absolute advantage in both goods', 'P in rice and Q in tea', 'Neither has an absolute advantage in anything', 'P in tea and Q in rice'],
    answer: 'd',
    errors: {
      a: { mistake: 'Added the hours and let the lower total decide.', why: 'Absolute advantage is judged good by good.' },
      b: { mistake: 'Read more hours as an advantage.', why: 'Fewer hours for the same good mark the advantage.', key: true },
      c: { mistake: 'Compared hours within one country only.', why: 'Absolute advantage compares the two countries on the same good.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'In Country R, 1 unit of cotton takes 6 hours and 1 unit of soap takes 4 hours. What is the opportunity cost of 1 unit of cotton in Country R?',
    conventions: ['The opportunity cost of 1 unit of a good is the amount of the other good given up to make it. Labour is the only cost.', 'Give the answer correct to two decimal places.'],
    hints: ['Divide the hours for cotton by the hours for soap.'],
    working: [['Opportunity cost', '6 ÷ 4 = 1.50 units of soap']],
    explanation: 'The 6 hours spent on cotton could have made 1.50 units of soap.',
    options: ['0.67 units of soap', '1.50 units of soap', '2.00 units of soap', '10.00 units of soap'],
    answer: 'b',
    errors: {
      a: { mistake: 'Turned the ratio upside down.', why: 'That is the cost of 1 unit of soap, in cotton.', key: true },
      c: { mistake: 'Gave the difference between the hours.', why: 'Opportunity cost is a ratio of the hours.' },
      d: { mistake: 'Added the hours.', why: 'The hours are divided, not added.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'In Country A, 1 pen takes 8 hours and 1 bottle of ink takes 12 hours. In Country B, 1 pen takes 15 hours and 1 bottle of ink takes 6 hours. A exports pens to B at 1 pen for 1 bottle of ink. How many hours does A gain on each pen exported?',
    conventions: ['Labour is the only cost.', 'The gain is the hours the import would take at home less the hours spent on the export paid for it.'],
    hints: ['What would the ink cost A at home? What does A spend instead?'],
    working: [
      ['Cost at home', '1 bottle of ink would take 12 hours in A.'],
      ['Gain', '12 − 8 = 4 hours'],
    ],
    explanation: 'A spends 8 hours on a pen and gets ink that would take 12 hours at home, so it gains 4 hours.',
    options: ['12 hours', '20 hours', '4 hours', '9 hours'],
    answer: 'c',
    errors: {
      a: { mistake: 'Left out the hours spent on the export.', why: 'The pen has to be made, so its 8 hours are taken off.', key: true },
      b: { mistake: 'Added the two figures.', why: 'The hours spent on the export reduce the gain.' },
      d: { mistake: 'Worked out the gain of Country B.', why: 'The gain of B is 15 − 6 = 9 hours; the question asks about A.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'According to the Heckscher-Ohlin theory, what explains differences in comparative advantage?',
    conventions: [],
    hints: ['The theory’s other name gives the answer.'],
    working: [['Reasoning', 'It is also called the factor-endowment theory.']],
    explanation: 'The theory explains comparative advantage by differences in factor endowments.',
    options: ['Stocks of precious metals', 'Differences in factor endowments', 'The efficiency of labour alone', 'Size of the government'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the concern of mercantilism.', why: 'Precious metals were the mercantilists’ measure of wealth.' },
      c: { mistake: 'Gave the explanation of the comparative cost theory.', why: 'The modern theory looks to labour and capital, and to their relative abundance.', key: true },
      d: { mistake: 'Named something the theory does not consider.', why: 'The theory is about factors of production.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Two rich countries with similar stocks of capital each sell cameras to the other. Which idea explains this best?',
    conventions: [],
    hints: ['Similar endowments cannot be the reason here.'],
    working: [['Reasoning', 'Two-way trade in one product between similar countries is explained by scale and variety.']],
    explanation: 'New trade theory explains intra-industry trade between similar countries through economies of scale and product variety.',
    options: ['Mercantilism', 'Absolute advantage', 'Heckscher-Ohlin theory', 'New trade theory'],
    answer: 'd',
    errors: {
      a: { mistake: 'Named a theory about the balance of exports and imports.', why: 'Mercantilism does not explain two-way trade in one product.' },
      b: { mistake: 'Named a theory about lower absolute cost.', why: 'A lower cost would send a good one way only.' },
      c: { mistake: 'Used differences in endowments.', why: 'These countries have similar endowments, so that theory predicts little trade between them.', key: true },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'easy',
    text: `A trader imports 300 clocks, valued at ${rs(500)} each. The specific tariff is ${rs(40)} per clock. How much duty is payable?`,
    conventions: ['A specific tariff is charged per unit; no other charge applies.'],
    hints: ['A specific tariff ignores the value of the goods.'],
    working: [['Duty', `300 × ${rs(40)} = ${rs(12000)}`]],
    explanation: `The duty is ${rs(40)} on each of 300 clocks, which is ${rs(12000)}.`,
    options: [rs(12000), rs(150000), rs(162000), rs(60000)],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the value of the clocks.', why: 'That is the value of the goods, not the duty on them.' },
      c: { mistake: 'Added the duty to the value.', why: 'The question asks for the duty alone.', key: true },
      d: { mistake: 'Read the specific tariff as 40% of the value.', why: `The tariff is ${rs(40)} on each clock, not a percentage of the value.` },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: `A trader imports 200 bags of coffee, valued at ${rs(2000)} a bag. The compound tariff is 10% ad valorem plus ${rs(50)} per bag. How much duty is payable?`,
    conventions: ['Ad valorem duty is charged on the stated value of the goods; no other charge applies.'],
    hints: ['Work out both parts and add them.'],
    working: [
      ['Ad valorem part', `10% of ${rs(400000)} = ${rs(40000)}`],
      ['Specific part', `200 × ${rs(50)} = ${rs(10000)}`],
      ['Total', rs(50000)],
    ],
    explanation: `A compound tariff adds both parts: ${rs(40000)} + ${rs(10000)} = ${rs(50000)}.`,
    options: [rs(40000), rs(10000), rs(50000), rs(10200)],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the higher part, as in a mixed tariff.', why: 'A compound tariff charges both parts.', key: true },
      b: { mistake: 'Took only the specific part.', why: 'The ad valorem part is also charged.' },
      d: { mistake: 'Charged the percentage on one bag only.', why: 'The percentage applies to the value of all 200 bags.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'medium',
    text: `The world price of a lamp is ${rs(300)}. At ${rs(300)}, home buyers want 5,000 lamps and home firms make 1,000. A tariff of ${rs(60)} is imposed. At ${rs(360)}, home buyers want 4,400 lamps and home firms make 1,600. How much tariff revenue is collected?`,
    conventions: ['The world price does not change. Imports = quantity demanded − quantity supplied at home.'],
    hints: ['Find the imports after the tariff, then multiply by the tariff.'],
    working: [
      ['Imports after the tariff', '4,400 − 1,600 = 2,800 lamps'],
      ['Revenue', `2,800 × ${rs(60)} = ${rs(168000)}`],
    ],
    explanation: `The duty falls only on the 2,800 lamps still imported, which gives ${rs(168000)}.`,
    options: [rs(240000), rs(264000), rs(1008000), rs(168000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Charged the tariff on the imports of free trade.', why: 'Imports fall to 2,800 once the tariff is imposed.', key: true },
      b: { mistake: 'Charged the tariff on all consumption.', why: 'Lamps made at home pay no import duty.' },
      c: { mistake: 'Multiplied imports by the home price.', why: 'The government collects only the tariff.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'A country stops imports of cattle feed from a region hit by an animal disease. What kind of measure is this?',
    conventions: [],
    hints: ['What is the rule protecting?'],
    working: [['Reasoning', 'It protects animal life from a disease, so it is a sanitary and phytosanitary measure.']],
    explanation: 'SPS measures protect human, animal or plant life from pests, toxins and disease.',
    options: ['An export subsidy', 'A specific tariff', 'A sanitary and phytosanitary measure', 'A countervailing duty'],
    answer: 'c',
    errors: {
      a: { mistake: 'Named a measure of the exporting country.', why: 'Here the importing country is acting, and no payment is made.' },
      b: { mistake: 'Took a health rule for a duty.', why: 'No duty is charged; the imports are stopped.' },
      d: { mistake: 'Took a health rule for a response to a subsidy.', why: 'A countervailing duty offsets export subsidies; here the concern is disease.', key: true },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'Who administers a voluntary export restraint?',
    conventions: [],
    hints: ['The name says whose exports are restrained.'],
    working: [['Reasoning', 'The exporting country limits the quantity it sends out, after negotiating with the importer.']],
    explanation: 'A VER is an informal quota administered by the exporting country.',
    options: ['The exporting country', 'The importing country’s customs office', 'The World Trade Organization', 'Home consumers in the importing country'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took a VER for an import quota.', why: 'An import quota is run by the importing country; a VER is run by the exporter.', key: true },
      c: { mistake: 'Thought the WTO runs it.', why: 'A VER comes from negotiation between the two countries.' },
      d: { mistake: 'Thought consumers run it.', why: 'Consumers bear the cost; they do not run the measure.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a workshop in Tiruppur'),
  cardsLevel(T, 2, 'Cards: theories, tariffs and measures'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E19.for-or-against-open-trade', 'E19.theory-by-name', 'E19.tariff-form', 'E19.technical-or-non-technical', 'E19.export-measure'],
    handwrittenIds: hwIds(1, 2, 6, 11),
  }),
  questionLevel(T, 4, 'practice', 'First tables and duties', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(8) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(3, 4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Trade theories', 10, 0.7, {
    templateIds: ['E19.trade-statements', 'E19.comparative-from-table', 'E19.gain-in-hours', 'E19.factor-endowment-prediction', 'E19.comparative-costs-or-modern', 'E19.new-trade-statements'],
    handwrittenIds: hwIds(3, 4, 7),
  }),
  questionLevel(T, 7, 'medium', 'Tariffs and other measures', 10, 0.7, {
    templateIds: ['E19.mixed-duty', 'E19.compound-duty', 'E19.specific-duty-as-share', 'E19.response-to-distortion', 'E19.name-the-measure', 'E19.export-measure-scene'],
    handwrittenIds: hwIds(10, 12),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 7, 10),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'International trade', definition: 'The exchange of goods, services and resources between countries.' },
  { term: 'Mercantilism', definition: 'The policy of building national power through a lasting excess of exports over imports, under state control of trade.' },
  { term: 'Absolute advantage', definition: 'The ability to produce a good with fewer resources than another country.' },
  { term: 'Comparative advantage', definition: 'The ability to produce a good at a lower opportunity cost than another country.' },
  { term: 'Opportunity cost', definition: 'The amount of another good given up to make one unit of a good.' },
  { term: 'Heckscher-Ohlin theory', definition: 'The theory that a country exports goods that use its relatively abundant factor intensively.' },
  { term: 'Factor-price equalisation', definition: 'The tendency of free trade to bring wages and returns on capital closer together across countries.' },
  { term: 'New trade theory', definition: 'The theory that economies of scale, network effects and imperfect competition explain much trade between similar countries.' },
  { term: 'Intra-industry trade', definition: 'Two-way trade in goods of the same industry.' },
  { term: 'Network effect', definition: 'The rise in a product’s value to one user as more people use it; also called the bandwagon effect.' },
  { term: 'Trade policy', definition: 'All the instruments a government uses to promote or restrict imports and exports, and its approach to trade negotiations.' },
  { term: 'Tariff', definition: 'A tax charged at the border on goods going from one customs territory to another; also called a customs duty.' },
  { term: 'Tariff rate quota', definition: 'A lower duty on imports up to a set quantity and a much higher duty above it.' },
  { term: 'Dumping', definition: 'Selling goods abroad below the home price or below full average cost.' },
  { term: 'Countervailing duty', definition: 'An import duty that offsets the low prices made possible by export subsidies or tax concessions.' },
  { term: 'Non-tariff measure', definition: 'A policy measure, other than an ordinary customs tariff, that can change the quantities traded or prices.' },
  { term: 'Non-tariff barrier', definition: 'A non-tariff measure with a protectionist or discriminatory intent.' },
  { term: 'Import quota', definition: 'A direct limit on the physical amount of a good that may enter in a given period.' },
  { term: 'Quota rent', definition: 'The profit earned by holders of import licences, who buy at the world price and sell at the higher home price.' },
  { term: 'Safeguard measure', definition: 'A temporary, non-discriminatory restriction on imports when a surge injures or threatens a home industry.' },
  { term: 'Embargo', definition: 'A total ban by a government on trade in some or all goods with a particular country or region.' },
  { term: 'Voluntary export restraint', definition: 'An informal quota under which the exporting country limits its own exports.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U9',
    unitTitle: 'International Trade',
    title: 'Trade theories and trade policy instruments',
    summary:
      'Why nations trade and the case against open trade, mercantilism, absolute and comparative advantage, the Heckscher-Ohlin theory, new trade theory and intra-industry trade, the forms and effects of tariffs, anti-dumping and countervailing duties, non-tariff measures and export-related measures.',
    order: 19,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
