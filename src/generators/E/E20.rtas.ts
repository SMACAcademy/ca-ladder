/**
 * E20 regional trade agreements: what an RTA is and who shapes a negotiation (c1), and the depth of
 * integration from a free-trade area to an economic and monetary union (c2). A trading bloc is taught
 * and tested by statement only: its description overlaps a free-trade area's, so it is never an option
 * beside one. Every wrong option is a named confusion of one form with the next.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { categoryTemplate, fixedMcqTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { Category, FixedMcq, Statement, Term } from './E01.shared';
import { err, own } from './E20.shared';

export const UNILATERAL = 'Unilateral trade agreement';
export const BILATERAL = 'Bilateral agreement';
export const PREFERENTIAL = 'Regional preferential trade agreement';
export const FTA = 'Free-trade area';
export const CU = 'Customs union';
export const CM = 'Common market';
export const EMU = 'Economic and monetary union';

// ---------------------------------------------------------------- c1 easy: the forms by name

export const RTA_TERMS: Term[] = [
  { term: UNILATERAL, definition: 'An importing country offers trade incentives on its own, to encourage activity in an exporting country and help its economy.', confused: BILATERAL },
  { term: BILATERAL, definition: 'Rules of trade set between two parties, each a country or a bloc, perhaps only for certain goods, services or barriers.', confused: PREFERENTIAL },
  { term: PREFERENTIAL, definition: 'A group of countries cuts barriers reciprocally and preferentially, for members of the group alone, without going as far as free trade among them.', confused: FTA },
  { term: FTA, definition: 'Members remove all tariffs and quotas on trade with one another, and each keeps its own tariff on the rest of the world.', confused: CU },
  { term: CU, definition: 'Members remove tariffs on trade with one another and charge one common tariff on imports from outside.', confused: FTA },
  { term: CM, definition: 'A customs union in which labour, capital and other factors also move freely between members.', confused: CU },
  { term: EMU, definition: 'A common market whose members also share one currency, which needs close convergence of their macroeconomic policies.', confused: CM },
];

export const rtaTermTemplate = own(
  termTemplate({
    name: 'rta-form-by-name',
    conceptId: 'c1',
    difficulty: 'easy',
    terms: RTA_TERMS,
    noun: 'form of agreement',
    version: 2,
    hint: 'Ask how many parties there are, whether concessions run both ways, and what the members share: a tariff, free movement of factors or a currency.',
  }),
);

// ---------------------------------------------------------------- c1 easy: true or false

export const RTA_TF: Statement[] = [
  { text: 'Members of a regional trade agreement need not belong to one geographical region.', truth: true, reason: 'An RTA is a grouping formed to reduce trade barriers between its members, wherever they are.', mistake: 'Took “regional” to mean neighbouring countries only.', why: 'The test is the aim of lowering barriers between members, not the map.' },
  { text: 'Lobby groups and non-governmental organisations can influence a country’s stand in trade negotiations.', truth: true, reason: 'Governments are not the only stakeholders, as interest and pressure groups also press their agendas.', mistake: 'Thought only governments have a stake.', why: 'Many interest groups exert their influence on the process.' },
  { text: 'Under a unilateral trade agreement, the importing country offers incentives to the exporting country.', truth: true, reason: 'The offer comes from the importing country, as with the Generalized System of Preferences, to help the exporter’s economy.', mistake: 'Took a one-sided offer for a two-sided bargain.', why: 'Unilateral means that the concession is one-sided.' },
  { text: 'A trading bloc is a group of countries with a free trade agreement between themselves, which may apply a common external tariff to others.', truth: true, reason: 'That describes a trading bloc: free trade within, and possibly one tariff against outsiders.', mistake: 'Did not recognise the description of a trading bloc.', why: 'Free trade within is the mark of a bloc.' },
  { text: 'Every regional trade agreement must have all its members on one continent.', truth: false, reason: 'RTAs are groupings not necessarily of one geographical region.', mistake: 'Took “regional” to mean neighbouring countries only.', why: 'Countries far apart can sign one agreement.' },
  { text: 'A bilateral agreement can only be signed between two individual countries, never with a bloc.', truth: false, reason: 'A bilateral agreement may be between two countries, two blocs, or a bloc and a country.', mistake: 'Thought a bloc cannot be a party.', why: 'The two parties may be blocs.' },
  { text: 'In a trade negotiation, every party is after the same outcome.', truth: false, reason: 'Parties have competing aims: one may seek market access while another seeks protection for home industry.', mistake: 'Thought the parties’ interests coincide.', why: 'Negotiation exists because the interests differ.' },
  { text: 'An agreement that lowers barriers for its members must lower them equally for all other countries as well.', truth: false, reason: 'An RTA is preferential: it applies only to its members.', mistake: 'Applied the benefit to outsiders as well.', why: 'The preference is for members alone.' },
];

export const tfRtaTemplate: Template<TfQuestion> = own(
  tfStatementTemplate({
    name: 'tf-regional-agreements',
    conceptId: 'c1',
    difficulty: 'easy',
    leads: [() => 'Here is a statement about trade agreements.', (c) => `${c.who} writes this line in a revision note on regional trade agreements.`],
    statements: RTA_TF,
    hints: ['An RTA lowers barriers between its members, who need not be neighbours, and governments are not the only voices in the talks.'],
  }),
);

// ---------------------------------------------------------------- c2 medium: name the form from a scene

export const RTA_SCENES: Category[] = [
  {
    name: UNILATERAL,
    meaning: 'A one-sided offer of trade incentives by an importing country.',
    confused: BILATERAL,
    scenes: [
      'A rich country lets certain goods of poorer countries enter at reduced duty and asks for no concession in return.',
      'An importing country, on its own decision, removes duty on handicrafts from a low-income country to support that country’s economy.',
    ],
  },
  {
    name: BILATERAL,
    meaning: 'Rules of trade between two parties, each a country or a bloc.',
    confused: PREFERENTIAL,
    scenes: [
      'Two countries sign a pact that sets rules for their trade in pharmaceuticals and in nothing else.',
      'A bloc of countries and one outside country sign a pact covering market entry for certain services.',
    ],
  },
  {
    name: PREFERENTIAL,
    meaning: 'Reciprocal, preferential cuts in barriers among a group, for members only.',
    confused: FTA,
    scenes: [
      'Twelve developing countries each cut duties on selected goods from the others, without removing duties altogether, and outsiders get no such cut.',
      'A group of countries exchanges reciprocal tariff preferences on a list of products, and the preferences apply to the group alone.',
    ],
  },
  {
    name: FTA,
    meaning: 'No tariffs or quotas among members, each of whom keeps its own tariff against outsiders.',
    confused: CU,
    scenes: [
      'Four countries remove all tariffs and quotas on goods traded among themselves. Each still sets its own duty on imports from elsewhere.',
      'Goods move duty-free among six countries, yet on imported steel from outside one member charges a low duty and another a high one.',
    ],
  },
  {
    name: CU,
    meaning: 'No tariffs among members and one common tariff against outsiders.',
    confused: FTA,
    scenes: [
      'Five countries drop tariffs on trade among themselves and all charge the same duty on imports from outside. Workers need permits to move between them.',
      'Whichever member a shipment from outside enters, it pays the same duty, and nothing further is charged as it moves on to another member. Capital cannot move freely between the members.',
    ],
  },
  {
    name: CM,
    meaning: 'A customs union with free movement of labour and capital too.',
    confused: CU,
    scenes: [
      'Seven countries with a common external tariff also let workers and capital move freely across their borders. Each keeps its own currency.',
      'An engineer from one member can take a job in another without a permit, a firm can invest freely across members, and all charge one duty on outsiders. Their currencies remain separate.',
    ],
  },
  {
    name: EMU,
    meaning: 'A common market with a shared currency and converging macroeconomic policies.',
    confused: CM,
    scenes: [
      'Countries with free movement of goods, labour and capital replace their separate currencies with one currency.',
      'Members of a common market adopt a single currency and bring their macroeconomic policies closely into line.',
    ],
  },
];

export const rtaSceneTemplate = own(
  categoryTemplate({
    name: 'rta-form-from-scene',
    conceptId: 'c2',
    difficulty: 'medium',
    categories: RTA_SCENES,
    ask: 'Which form of trade agreement does this describe?',
    hint: 'Climb the ladder: free trade among members, then one outside tariff, then free factors, then one currency. Stop at the last step the scene shows.',
  }),
);

// ---------------------------------------------------------------- c2 complex: reasoning on integration

export const INTEGRATION_CASES: FixedMcq[] = [
  {
    prompt: 'Three countries form a free-trade area. Each charges its own duty on imports from the rest of the world. What must they do to become a customs union?',
    correct: 'Agree on one common external tariff.',
    wrong: [
      err('Adopt a single currency.', 'Jumped to the last stage of integration.', 'A shared currency belongs to an economic and monetary union, not a customs union.', true),
      err('Allow labour and capital to move freely.', 'Named the step to a common market.', 'Free movement of factors comes after the customs union stage.'),
      err('Remove tariffs on trade among themselves.', 'Named what they have already done.', 'A free-trade area has already done this.'),
    ],
    working: 'A free-trade area and a customs union both trade freely within. The common external tariff is what separates them.',
    explanation: 'The common external tariff distinguishes a customs union from a free-trade area.',
  },
  {
    prompt: 'A customs union now allows workers and investment to cross its internal borders freely and starts to harmonise its commercial laws. What has it become?',
    correct: 'A common market.',
    wrong: [
      err('A free-trade area.', 'Moved down the ladder instead of up.', 'A free-trade area has no common outside tariff and no free movement of factors.', true),
      err('An economic and monetary union.', 'Assumed a shared currency that is not there.', 'Nothing here says that the members share a currency.'),
      err('A unilateral trade agreement.', 'Named a one-sided offer.', 'These are reciprocal arrangements among members.'),
    ],
    working: 'Free flow of factors, added to a customs union, gives a common market.',
    explanation: 'A common market deepens a customs union by freeing the flow of labour and capital, with some harmonising of laws.',
  },
  {
    prompt: 'Firms inside a common market find that cross-border sales mean constant currency conversion and extra administrative cost. Which next stage of integration answers this?',
    correct: 'A monetary union, in which members share one currency.',
    wrong: [
      err('A customs union, with one outside tariff.', 'Named a stage that the common market has already passed.', 'A common market already has a common outside tariff, and this does not touch currency costs.', true),
      err('A free-trade area, in which each member sets its own outside tariff.', 'Moved down the ladder.', 'That undoes integration and leaves the currencies as they are.'),
      err('A bilateral agreement on selected goods.', 'Named a narrower agreement.', 'A pact on selected goods does nothing for currency conversion.'),
    ],
    working: 'The cost arises from having several currencies, so a shared currency removes it.',
    explanation: 'More cross-border trade means more foreign exchange dealings and cost, which leads to some form of monetary union.',
  },
  {
    prompt: 'Why does the adoption of one common currency require strong convergence of members’ macroeconomic policies?',
    correct: 'Members sharing one currency cannot each pursue widely different policies without strain on that currency.',
    wrong: [
      err('A common currency removes the need for any economic policy.', 'Thought that a shared currency ends policy.', 'Policy still matters, and it must now be aligned.', true),
      err('Convergence is needed to bring in a common external tariff.', 'Tied convergence to an earlier stage.', 'The common external tariff comes with the customs union.'),
      err('Convergence is needed so that tariffs among members can be removed.', 'Tied convergence to the first stage.', 'Members remove internal tariffs at the very start.'),
    ],
    working: 'One currency has to serve all members, so their macroeconomic conditions must move together.',
    explanation: 'A single currency makes it necessary for macroeconomic policies to converge strongly.',
  },
  {
    prompt: 'Countries on three continents sign a treaty to reduce trade barriers among themselves. A student says this cannot be a regional trade agreement. Is the student right?',
    correct: 'No: an RTA need not be limited to one geographical region.',
    wrong: [
      err('Yes: an RTA can be formed only by neighbouring countries.', 'Took “regional” to mean neighbouring.', 'Members of an RTA need not belong to one region.', true),
      err('Yes: only two countries can sign such a treaty.', 'Thought that an RTA is always bilateral.', 'An RTA may have two or more governments.'),
      err('Yes: only the WTO itself can reduce barriers among members.', 'Thought that countries cannot lower barriers among themselves.', 'Governments sign such treaties themselves.'),
    ],
    working: 'An RTA is a treaty between two or more governments setting the rules of trade for those who sign.',
    explanation: 'The defining feature is the aim of reducing barriers between members, not geography.',
  },
];

export const integrationReasoningTemplate: Template<McqQuestion> = own(
  fixedMcqTemplate({
    name: 'integration-reasoning',
    conceptId: 'c2',
    difficulty: 'complex',
    items: INTEGRATION_CASES,
    hint: 'Each stage adds one thing: free trade within, then a common outside tariff, then free factors, then a shared currency.',
  }),
);
