/**
 * E20 history and the road ahead: the GATT and why it lost relevance (c3), the Uruguay Round (c4), and
 * the Doha Round, the G20 and the concerns about the WTO (c9). The date on which the WTO began is taught
 * as a year only, and no question turns on it. Figures from monitoring reports are left out: they date
 * quickly, and the ideas behind them are what is tested.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { fixedMcqTemplate, pickTemplate, statementTemplate, tfStatementTemplate } from './E01.shared';
import type { FixedMcq, Sided, Statement } from './E01.shared';
import { err, own } from './E20.shared';

// ---------------------------------------------------------------- c3 easy: GATT or WTO

export const SIDE_GATT = 'GATT';
export const SIDE_WTO = 'WTO';

export const GATT_WTO: Sided[] = [
  { text: 'Its rules reached trade in goods, but not services or intellectual property.', side: SIDE_GATT, why: 'Services and intellectual property were outside the GATT.', mistake: 'Gave the WTO the narrow reach of the GATT.', trap: true },
  { text: 'It was not a treaty, so its terms bound a nation only so far as they did not clash with domestic rules.', side: SIDE_GATT, why: 'The GATT’s terms gave way to a nation’s domestic rules in this way.', mistake: 'Gave the WTO the weakness of the GATT.' },
  { text: 'It provided the rules for most of world trade from 1948 to 1994.', side: SIDE_GATT, why: 'That span of 47 years belongs to the GATT.', mistake: 'Took the GATT’s years for the WTO’s.' },
  { text: 'Its institutional structure and dispute settlement system were found inadequate.', side: SIDE_GATT, why: 'These weaknesses helped to end the GATT’s relevance.', mistake: 'Gave the WTO a weakness of the GATT.' },
  { text: 'It covers services and intellectual property as well as goods.', side: SIDE_WTO, why: 'The WTO’s agreements reach goods, services and intellectual property.', mistake: 'Thought the GATT reached beyond goods.', trap: true },
  { text: 'Its top decision-making body is the Ministerial Conference.', side: SIDE_WTO, why: 'The Ministerial Conference is the highest tier of the WTO.', mistake: 'Gave the GATT the structure of the WTO.' },
  { text: 'Its General Council also sits as the Dispute Settlement Body.', side: SIDE_WTO, why: 'That is part of the WTO’s three-tier structure.', mistake: 'Gave the GATT the WTO’s dispute machinery.' },
  { text: 'It is a single institutional framework that emerged from the Uruguay Round.', side: SIDE_WTO, why: 'The Uruguay Round gave birth to the WTO.', mistake: 'Took the result of the Uruguay Round for what came before it.' },
  { text: 'Its principal objective is that trade should flow smoothly, freely, fairly and predictably.', side: SIDE_WTO, why: 'That is the stated principal objective of the WTO.', mistake: 'Did not recognise the principal objective of the WTO.' },
];

export const gattOrWtoTemplate = own(
  pickTemplate({
    name: 'gatt-or-wto',
    conceptId: 'c3',
    difficulty: 'easy',
    asks: { [SIDE_GATT]: 'Which of these describes the GATT as it stood before the WTO?', [SIDE_WTO]: 'Which of these describes the WTO?' },
    leads: [(c) => `${c.who} is comparing the old trading system with the present one.`, () => 'The multilateral trading system has changed form over the years.', (c) => `A study circle in ${c.town} is revising the history of trade rules.`],
    items: GATT_WTO,
    hints: ['The GATT: goods only, not a treaty, weak institutions. The WTO: goods, services and intellectual property, with a three-tier structure.'],
  }),
);

// ---------------------------------------------------------------- c3 medium: statements on the GATT

export const GATT_STATEMENTS: Statement[] = [
  { text: 'The GATT lost relevance partly because trade in services and intellectual property rights lay outside it.', truth: true, reason: 'These growing areas were not covered, and that left the system out of date.', mistake: 'Did not see the gap in the GATT’s coverage.', why: 'Services and intellectual property were left out.' },
  { text: 'Under the GATT, efforts to liberalise trade in agriculture did not succeed.', truth: true, reason: 'The failure on agriculture is among the reasons the GATT lost relevance.', mistake: 'Thought that agriculture had been settled under the GATT.', why: 'Agriculture remained unresolved.' },
  { text: 'Ambiguities in the multilateral system under the GATT could be heavily exploited.', truth: true, reason: 'Those ambiguities are among the weaknesses that wore the GATT down.', mistake: 'Thought the GATT’s rules were watertight.', why: 'Its ambiguities left room for exploitation.' },
  { text: 'Eight multilateral rounds were held under the GATT, and together they brought substantial trade liberalisation.', truth: true, reason: 'The eighth and last of them was the Uruguay Round.', mistake: 'Did not know the record of the GATT rounds.', why: 'The rounds did liberalise trade substantially.' },
  { text: 'The working of the GATT today is the responsibility of the Council for Trade in Goods.', truth: true, reason: 'The GATT covers goods within the WTO, under the Goods Council made up of all members.', mistake: 'Thought the GATT disappeared when the WTO came.', why: 'The GATT lives on as the WTO’s agreement on goods.' },
  { text: 'The GATT was a treaty that overrode the domestic rules of every member.', truth: false, reason: 'It was not a treaty, and its terms held only so far as they did not clash with a nation’s domestic rules.', mistake: 'Took the GATT for a binding treaty.', why: 'Weak legal force was one of its failings.' },
  { text: 'The GATT lost relevance because world merchandise trade shrank through the 1980s.', truth: false, reason: 'Merchandise trade grew by leaps and bounds, beyond the GATT’s scope.', mistake: 'Reversed the trend in trade.', why: 'It was growth, not shrinkage, that outran the GATT.' },
  { text: 'The GATT was set up mainly to stop rich countries exploiting poor ones.', truth: false, reason: 'The GATT was a set of rules on trade in goods and on lowering barriers to it, not a shield of that kind.', mistake: 'Gave the GATT a purpose it did not have.', why: 'Its business was the rules of trade.' },
  { text: 'International investment shrank under the GATT, so that investment issues no longer mattered.', truth: false, reason: 'International investments expanded substantially, which is one reason the GATT fell behind.', mistake: 'Reversed the trend in investment.', why: 'Investment grew and the rules did not keep up.' },
  { text: 'The GATT’s dispute settlement system was so strong that no reform of it was sought.', truth: false, reason: 'The institutional structure and dispute settlement system were inadequate, and the Uruguay Round took them up.', mistake: 'Thought dispute settlement under the GATT worked well.', why: 'Inadequate dispute settlement was a recognised failing.' },
];

export const gattStatementTemplate = own(
  statementTemplate({
    name: 'gatt-statements',
    conceptId: 'c3',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is revising why the GATT lost relevance.`, () => 'Read these statements about the GATT.', (c) => `A study group in ${c.town} is judging these statements.`],
    statements: GATT_STATEMENTS,
    hints: ['The GATT was not a treaty, reached goods only, and fell behind as trade, investment and new issues grew.'],
    keyTexts: ['The GATT was a treaty that overrode the domestic rules of every member.', 'The GATT lost relevance because world merchandise trade shrank through the 1980s.'],
  }),
);

// ---------------------------------------------------------------- c4 medium: true or false

export const ROUND_TF: Statement[] = [
  { text: 'The Uruguay Round was the eighth round of multilateral trade negotiations.', truth: true, reason: 'It was the eighth, and the last held under the GATT.', mistake: 'Miscounted the rounds.', why: 'Doha is the ninth, and Uruguay comes just before it.' },
  { text: 'The Uruguay Round began at Punta del Este in September 1986.', truth: true, reason: 'That is where and when it was launched.', mistake: 'Did not know where the round began.', why: 'The round took its name from the host country.' },
  { text: 'The Uruguay Round took longer than was planned, largely because of controversy over agriculture.', truth: true, reason: 'It was due to finish by December 1990 but was completed only in December 1993.', mistake: 'Thought the round finished on time.', why: 'Agriculture held up consensus.' },
  { text: 'Negotiating groups in the Uruguay Round also dealt with the GATT system itself, including its dispute settlement procedures.', truth: true, reason: 'Groups covered tariffs, services and much more, and four areas dealt with the GATT itself.', mistake: 'Thought the round looked only at tariffs.', why: 'The agenda covered virtually every outstanding trade issue.' },
  { text: 'The Uruguay Round was concluded within the time first scheduled for it.', truth: false, reason: 'It was scheduled to finish by December 1990 and took until December 1993.', mistake: 'Thought the round finished on time.', why: 'Differences, above all on agriculture, delayed it.' },
  { text: 'The Uruguay Round dealt with tariffs on manufactured goods and nothing else.', truth: false, reason: 'It also took up services, intellectual property, investment, agriculture, textiles and dispute settlement.', mistake: 'Thought the agenda was narrow.', why: 'It was the most ambitious round so far.' },
  { text: 'The Uruguay Round was launched at the WTO’s Fourth Ministerial Conference.', truth: false, reason: 'That is the Doha Round; the WTO did not exist until after the Uruguay Round.', mistake: 'Mixed up the Uruguay and Doha rounds.', why: 'The WTO came out of the Uruguay Round.' },
  { text: 'The WTO replaced the GATT by discarding all of the GATT’s rules on goods.', truth: false, reason: 'The WTO took in the GATT, as modified by the Uruguay Round, within a single framework.', mistake: 'Thought the GATT’s rules were thrown away.', why: 'The GATT’s rules continue, in modified form, for goods.' },
];

export const tfRoundTemplate: Template<TfQuestion> = own(
  tfStatementTemplate({
    name: 'tf-uruguay-round',
    conceptId: 'c4',
    difficulty: 'medium',
    leads: [() => 'Here is a statement about the Uruguay Round.', (c) => `${c.who} writes this sentence in a revision note on trade rounds.`],
    statements: ROUND_TF,
    hints: ['Eighth round, from Punta del Este to the birth of the WTO, wide in its agenda and slowed by agriculture.'],
  }),
);

// ---------------------------------------------------------------- c4 complex: reasoning on the round

export const ROUND_CASES: FixedMcq[] = [
  {
    prompt: 'Why was the Uruguay Round not completed by its scheduled date?',
    correct: 'Differences among members, above all heated controversy over agriculture, blocked a consensus.',
    wrong: [
      err('The WTO had to approve each stage, and it met too seldom.', 'Put the WTO before the round that created it.', 'The WTO was born of the Uruguay Round.', true),
      err('Too few countries had joined the round to reach a decision.', 'Thought participation was the problem.', 'It was the largest round up to then, with 123 countries taking part.'),
      err('Its agenda had nothing left to settle after the first meeting.', 'Thought the agenda was thin.', 'It was the most ambitious agenda so far.'),
    ],
    working: 'The round was due by December 1990, but agriculture divided the members until December 1993.',
    explanation: 'Agriculture was the main cause of delay.',
  },
  {
    prompt: 'What made the Uruguay Round the biggest reform of the world’s trading system up to that time?',
    correct: 'Its agenda covered virtually every outstanding trade policy issue, and it led to the WTO.',
    wrong: [
      err('It removed every tariff in the world.', 'Thought the WTO system means zero tariffs.', 'Tariffs remain allowed; the round reduced and bound them.', true),
      err('It gave one country the power to set trade rules for all.', 'Thought that rules are set by a single power.', 'Rules come from negotiations among sovereign governments.'),
      err('It confined the trading system to manufactured goods.', 'Reversed the change in scope.', 'The round widened the system to services and intellectual property.'),
    ],
    working: 'New areas and a new institution came together in one package.',
    explanation: 'The breadth of the agenda and the creation of the WTO set the round apart.',
  },
  {
    prompt: 'Put these events in their correct order: (1) the agreement is signed by most countries, (2) the round is launched at Punta del Este, (3) the WTO comes into being, (4) the round is completed.',
    correct: '2, 4, 1, 3',
    wrong: [
      err('2, 1, 4, 3', 'Put the signing before the completion.', 'The negotiations were completed in December 1993, and the signing followed in April 1994.', true),
      err('3, 2, 4, 1', 'Put the WTO first.', 'The WTO came out of the round.'),
      err('2, 3, 4, 1', 'Put the WTO in the middle of the round.', 'The WTO came only after the agreement was signed.'),
    ],
    working: 'Launch in 1986, completion in 1993, signing in 1994, and the WTO in 1995.',
    explanation: 'The round was launched, completed and signed, and then the WTO came into being.',
  },
  {
    prompt: 'By the late 1980s many countries felt the need for something new in world trade. What was it?',
    correct: 'A formal international organisation, more powerful and comprehensive than the GATT.',
    wrong: [
      err('A return to bilateral deals in place of multilateral rules.', 'Moved away from the multilateral system.', 'The call was for a stronger multilateral body.', true),
      err('A rule that trade be confined to goods.', 'Reversed the demand.', 'Countries wanted a body that reached beyond goods.'),
      err('A single world currency to replace the GATT.', 'Mixed up trade rules with currency arrangements.', 'The need was for an institution for trade rules.'),
    ],
    working: 'The GATT was not a treaty, was limited to goods and was weak in its institutions.',
    explanation: 'The GATT’s failings pointed to a formal, stronger organisation, and that became the WTO.',
  },
  {
    prompt: 'A student writes that the GATT rules on goods ceased to exist when the WTO was born. What is the correct position?',
    correct: 'The WTO is a single framework that takes in the GATT as modified by the Uruguay Round.',
    wrong: [
      err('The student is right, and goods now have no multilateral rules.', 'Thought the GATT rules vanished.', 'The GATT covers goods within the WTO.', true),
      err('The WTO was later replaced by the GATT.', 'Reversed the history.', 'The GATT came first, and the WTO was built on it.'),
      err('The GATT now deals with services, and the WTO with goods alone.', 'Swapped the two scopes.', 'The GATT is about goods, and the WTO reaches all three areas.'),
    ],
    working: 'The Goods Council, for instance, oversees the GATT within the WTO.',
    explanation: 'The GATT lives on as the WTO’s agreement on trade in goods, in its modified form.',
  },
];

export const roundReasoningTemplate: Template<McqQuestion> = own(
  fixedMcqTemplate({
    name: 'uruguay-reasoning',
    conceptId: 'c4',
    difficulty: 'complex',
    items: ROUND_CASES,
    version: 2,
    hint: 'Keep the order straight: the GATT, then the Uruguay Round, then the WTO, which takes the GATT in.',
  }),
);

// ---------------------------------------------------------------- c9 easy: a concern or a strength

export const SIDE_CONCERN = 'Concern';
export const SIDE_STRENGTH = 'Strength';

export const WTO_VIEWS: Sided[] = [
  { text: 'Multilateral negotiations have moved slowly.', side: SIDE_CONCERN, why: 'Slow progress is a major concern about the WTO.', mistake: 'Took slow progress for a virtue.' },
  { text: 'The spread of regional trade agreements brings uncertainty.', side: SIDE_CONCERN, why: 'Uncertainty from RTAs is one of the listed concerns.', mistake: 'Took the spread of RTAs for a strength of the WTO.', trap: true },
  { text: 'Developed countries show little willingness to give market access.', side: SIDE_CONCERN, why: 'Developing countries complain of protectionism in rich markets.', mistake: 'Thought market access is freely given.' },
  { text: 'Tariffs rise with each stage of processing of a product.', side: SIDE_CONCERN, why: 'Tariff escalation holds developing countries back to raw materials.', mistake: 'Took tariff escalation for help to developing countries.', trap: true },
  { text: 'Preferences that developing countries enjoy lose their value.', side: SIDE_CONCERN, why: 'Erosion of preferences hurts those who depend on them.', mistake: 'Did not see the loss in erosion of preferences.' },
  { text: 'Developing countries find the existing agreements hard to implement.', side: SIDE_CONCERN, why: 'Implementation difficulty is a major concern for them.', mistake: 'Thought implementation is simple for all.' },
  { text: 'Tariff commitments are bound, which gives traders a clearer view of the future.', side: SIDE_STRENGTH, why: 'Binding adds predictability and market security.', mistake: 'Took binding for a burden.', trap: true },
  { text: 'Regular reviews of national trade policies encourage transparency.', side: SIDE_STRENGTH, why: 'The Trade Policy Review Mechanism serves this end.', mistake: 'Took surveillance for a failing.' },
  { text: 'Members have a body in which to settle trade disputes.', side: SIDE_STRENGTH, why: 'Dispute settlement is a function of the WTO.', mistake: 'Took dispute settlement for a failing.' },
  { text: 'Developing countries usually get longer to meet their obligations.', side: SIDE_STRENGTH, why: 'Flexibility in time is built into the agreements.', mistake: 'Took flexibility for a failing.' },
  { text: 'Members negotiate the rules themselves, so that the system rests on agreed rules.', side: SIDE_STRENGTH, why: 'The system is rules-based, and governments negotiated those rules.', mistake: 'Took a rules-based system for a failing.' },
];

export const concernPickTemplate = own(
  pickTemplate({
    name: 'concern-or-strength',
    conceptId: 'c9',
    difficulty: 'easy',
    asks: { [SIDE_CONCERN]: 'Which of these is a concern about the functioning of the WTO?', [SIDE_STRENGTH]: 'Which of these is a strength of the WTO system?' },
    leads: [(c) => `${c.who} is preparing a talk on how well the WTO works.`, () => 'The WTO has both admirers and critics.', (c) => `A college in ${c.town} is holding a debate on the WTO.`],
    items: WTO_VIEWS,
    hints: ['Strengths are rules, predictability, transparency, dispute settlement and flexibility. Concerns are slow talks, uncertainty and the problems of developing countries.'],
  }),
);

// ---------------------------------------------------------------- c9 medium: Doha and the G20

export const DOHA_STATEMENTS: Statement[] = [
  { text: 'The Doha Round is formally called the Doha Development Agenda.', truth: true, reason: 'That is its formal name, and the agenda includes developing countries’ concerns.', mistake: 'Did not know the formal name of the round.', why: 'The name reflects the development focus.' },
  { text: 'The Doha Round was launched at the WTO’s Fourth Ministerial Conference, in Qatar.', truth: true, reason: 'It was launched there in November 2001.', mistake: 'Did not know where the round was launched.', why: 'Ministers launched it at Doha.' },
  { text: 'Agriculture was the most controversial subject of the Doha Agenda.', truth: true, reason: 'Trade in agriculture proved the hardest subject of the agenda.', mistake: 'Named another subject as the hardest.', why: 'Agriculture divided members, as it had in the Uruguay Round.' },
  { text: 'The Doha negotiations took in market access for non-agricultural products.', truth: true, reason: 'The areas include agriculture, services, non-agricultural market access, trade facilitation and more.', mistake: 'Thought the talks were only about farming.', why: 'The agenda covered many areas.' },
  { text: 'Export restrictions can add to shortages, price swings and uncertainty.', truth: true, reason: 'That is why the WTO urged the G20 to keep markets open, especially for food and fertiliser.', mistake: 'Thought export restrictions calm world markets.', why: 'Less supply reaching world markets adds to strain.' },
  { text: 'Since 2009, the WTO Secretariat has prepared reports monitoring the trade measures of G20 economies.', truth: true, reason: 'These monitoring reports track measures that facilitate and restrict trade.', mistake: 'Did not know of the monitoring reports.', why: 'The Secretariat prepares them.' },
  { text: 'The Doha Round gave birth to the WTO.', truth: false, reason: 'The Uruguay Round did; Doha came later, under the WTO itself.', mistake: 'Mixed up the Uruguay and Doha rounds.', why: 'The WTO already existed when Doha began.' },
  { text: 'The Doha Round is the eighth round since the Second World War.', truth: false, reason: 'Doha is the ninth; the Uruguay Round was the eighth.', mistake: 'Gave Doha the number of the Uruguay Round.', why: 'Doha followed the eight rounds under the GATT.' },
  { text: 'Services and intellectual property were outside the Doha negotiations.', truth: false, reason: 'Services trade, geographical indications and certain intellectual property issues were included.', mistake: 'Thought the talks left out these areas.', why: 'The agenda ran to many areas.' },
  { text: 'The Doha Round was launched before the WTO came into being.', truth: false, reason: 'It was launched in November 2001 at a Ministerial Conference of the WTO, which already existed.', mistake: 'Put the Doha Round before the WTO.', why: 'Ministers of the WTO launched it.' },
  { text: 'Trade monitoring of G20 economies stopped once the pandemic measures began.', truth: false, reason: 'The monitoring continued, and it tracked pandemic-related measures as well.', mistake: 'Thought the monitoring had ended.', why: 'The reports went on through the pandemic.' },
];

export const dohaStatementTemplate = own(
  statementTemplate({
    name: 'doha-and-g20-statements',
    conceptId: 'c9',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is revising the Doha Round and the G20.`, () => 'Read these statements about recent trade negotiations.', (c) => `A study group in ${c.town} is judging these statements.`],
    statements: DOHA_STATEMENTS,
    version: 2,
    hints: ['Doha is the ninth round, launched by the WTO itself, broad in scope and held up most of all by agriculture.'],
    keyTexts: ['The Doha Round gave birth to the WTO.', 'The Doha Round is the eighth round since the Second World War.'],
  }),
);

// ---------------------------------------------------------------- c9 complex: reasoning on concerns

export const CONCERN_CASES: FixedMcq[] = [
  {
    prompt: 'A developing country sells to rich markets at a preferential duty. As those markets cut their ordinary tariffs for everyone, its advantage shrinks. Which concern does this show?',
    correct: 'Erosion of preferences.',
    wrong: [
      err('Tariff escalation.', 'Confused two concerns about tariffs.', 'Tariff escalation is a rise in duty with the stage of processing.', true),
      err('Slow progress of multilateral negotiations.', 'Named the opposite problem.', 'Here tariffs are in fact coming down.'),
      err('Difficulty in implementing the agreements.', 'Named a different concern.', 'The country is not failing to carry out any obligation.'),
    ],
    working: 'A preference is worth the gap between the preferential rate and the ordinary rate; as the ordinary rate falls, so does the gap.',
    explanation: 'When ordinary tariffs fall, the value of a preference erodes.',
  },
  {
    prompt: 'A rich market charges a low duty on raw cocoa and a much higher one on chocolate. Why do developing countries object?',
    correct: 'It discourages them from processing and keeps them as suppliers of raw materials.',
    wrong: [
      err('It makes raw cocoa too dear for the rich market’s consumers.', 'Looked at the wrong stage of the chain.', 'Raw cocoa carries the low duty.', true),
      err('It breaks the national treatment principle.', 'Named a rule on treatment after entry.', 'The duty is charged at the border, so national treatment is not the issue.'),
      err('It is a form of dumping by the rich market.', 'Named an unfair pricing practice.', 'Dumping is selling abroad below cost, not charging duties.'),
    ],
    working: 'Higher duties on processed goods shield processors in the rich market.',
    explanation: 'Tariff escalation holds developing countries to the low end of the value chain.',
  },
  {
    prompt: 'Why is the Doha Round formally described as a development agenda?',
    correct: 'It includes developing countries’ concerns, such as the difficulties they face in implementing the Uruguay Round agreements.',
    wrong: [
      err('It is limited to developing countries, and developed countries are left out.', 'Thought that the round had a limited membership.', 'It is a round among WTO members as a whole.', true),
      err('It replaces the WTO with a development bank.', 'Thought that the round changed the institution.', 'Doha is a round of negotiations within the WTO.'),
      err('It deals only with building roads and ports.', 'Read “development” as physical construction.', 'The agenda concerns trade barriers and trade rules.'),
    ],
    working: 'Developing countries’ problems with earlier agreements were built into the agenda.',
    explanation: 'The name reflects the place given to the concerns of developing countries.',
  },
  {
    prompt: 'Several countries limit exports of food during a crisis. Why did the WTO press G20 economies to keep such markets open?',
    correct: 'Export restrictions add to shortages, price volatility and uncertainty.',
    wrong: [
      err('Export restrictions lower world food prices too far.', 'Reversed the effect on prices.', 'Less supply on world markets tends to push prices up.', true),
      err('Export restrictions are charged as a tax on imports.', 'Took an export measure for an import tax.', 'An export restriction is imposed by the exporting country on its own sales.'),
      err('Export restrictions were abolished by the Doha Round, so none can exist.', 'Thought that such measures no longer exist.', 'Members still maintain such restrictions.'),
    ],
    working: 'Food and fertiliser must reach those who need them, and restrictions block that flow.',
    explanation: 'Open and predictable markets let food and fertiliser flow to where they are needed.',
  },
  {
    prompt: 'Which pair of complaints is typical of developing countries about the WTO system?',
    correct: 'High tariffs on their exports, and a lack of willingness among developed countries to give market access.',
    wrong: [
      err('Too much market access, and too low a tariff on their exports.', 'Reversed the complaint.', 'They complain of too little access and of high tariffs.', true),
      err('Having longer than others to meet obligations, and receiving technical help.', 'Named provisions in their favour.', 'These are forms of support, not complaints.'),
      err('Too rapid a pace of multilateral talks, and too few regional agreements.', 'Reversed two listed concerns.', 'The concerns are slow talks and uncertainty from regional agreements.'),
    ],
    working: 'The listed concerns of developing countries include protectionism in rich markets, high tariffs and tariff escalation.',
    explanation: 'Developing countries point to protection in rich markets, among other difficulties.',
  },
];

export const concernReasoningTemplate: Template<McqQuestion> = own(
  fixedMcqTemplate({
    name: 'concerns-reasoning',
    conceptId: 'c9',
    difficulty: 'complex',
    items: CONCERN_CASES,
    hint: 'Name exactly what is going wrong, and for whom, before reading the options.',
  }),
);
