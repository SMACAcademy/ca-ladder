/**
 * L02 templates on agreement and contract (c1), the essentials of a valid contract (c2) and the types
 * of contract (c3). Each multiple-choice case is re-classified by `verify` from marker phrases in the
 * printed scenario; each true/false statement by its own rule; each long answer by step patterns.
 */
import type { Template } from '../api';
import {
  CONCLUSION,
  PROVISION,
  byRules,
  caseMcqTemplate,
  err,
  longTemplate,
  rupees,
  tf,
  tfTemplate,
  type Cast,
  type McqCase,
} from './L02.shared';

// ---------------------------------------------------------------- mcq: agreement or contract (c1)

const CONTRACT = 'A contract: an agreement enforceable by law';
const SOCIAL = 'An agreement, but not a contract: there is no intention to create legal relations';
const INVITATION = 'No agreement yet: there is only an invitation to make offers';
const OPEN_OFFER = 'No agreement yet: there is an offer that has not been accepted';
const ASK_POSITION = 'Which statement describes the position in law?';

const contractCase = (text: string): McqCase => ({
  text: `${text} ${ASK_POSITION}`,
  correct: CONTRACT,
  errors: [
    err(SOCIAL, 'Treated a business deal as a social arrangement.', 'In commercial dealings the parties are presumed to intend legal consequences.', true),
    err(INVITATION, 'Read a definite offer as an invitation.', 'The offer named the goods and the price and was accepted; it was not a mere invitation.'),
    err(OPEN_OFFER, 'Overlooked the acceptance.', 'The offer was accepted, so an agreement was formed, and the law will enforce it.'),
  ],
  working: 'There is an offer, its acceptance and a business purpose, so the agreement is enforceable by law: a contract under Section 2(h).',
  explanation: 'An offer accepted in a business setting gives an agreement that the law enforces, so it is a contract.',
});

const socialCase = (text: string): McqCase => ({
  text: `${text} ${ASK_POSITION}`,
  correct: SOCIAL,
  errors: [
    err(CONTRACT, 'Treated every agreement as a contract.', 'An agreement is a contract only if it is enforceable by law; a social promise is made without any intention to create legal relations.', true),
    err(INVITATION, 'Called a promise an invitation.', 'There was a proposal and an acceptance, so an agreement exists; it simply has no legal force.'),
    err(OPEN_OFFER, 'Thought nothing was accepted.', 'The other person agreed, so the proposal was accepted.'),
  ],
  working: 'There is a proposal and an acceptance, so there is an agreement, but in a social or domestic setting the parties do not intend legal relations.',
  explanation: 'A social or domestic promise is an agreement but not a contract, because the parties do not intend it to be enforced by law.',
});

const invitationCase = (text: string, why: string): McqCase => ({
  text: `${text} ${ASK_POSITION}`,
  correct: INVITATION,
  errors: [
    err(OPEN_OFFER, 'Took an invitation for an offer.', why, true),
    err(CONTRACT, 'Thought seeing a price creates a contract.', 'No one has offered or accepted anything yet.'),
    err(SOCIAL, 'Called a business dealing a social arrangement.', 'The point is not intention: no offer has been made at all.'),
  ],
  working: why,
  explanation: `No agreement exists yet. ${why}`,
});

const openOfferCase = (text: string): McqCase => ({
  text: `${text} ${ASK_POSITION}`,
  correct: OPEN_OFFER,
  errors: [
    err(CONTRACT, 'Thought an offer binds once it is received.', 'A proposal becomes a promise only when it is accepted (Section 2(b)).', true),
    err(INVITATION, 'Read a definite offer as an invitation.', 'The letter names the goods and the price and seeks assent: it is a proposal.'),
    err(SOCIAL, 'Called a business offer a social arrangement.', 'The offer is commercial; the point is that it has not been accepted.'),
  ],
  working: 'There is a proposal under Section 2(a), but no acceptance, so there is no promise and no agreement yet.',
  explanation: 'An offer that has not been accepted is not yet an agreement, so there is nothing to enforce.',
});

const agreementCases = [
  (c: Cast) => contractCase(`${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}, payable on delivery next week. ${c.a} accepts the offer in writing the same day.`),
  (c: Cast) => contractCase(`${c.firm} orders ${c.goods.a} from ${c.p} for ${rupees(c.price)}, and ${c.p} confirms the order in writing.`),
  (c: Cast) => socialCase(`${c.p} invites ${c.a}, a college friend, to dinner at home on Saturday, and ${c.a} promises to come. ${c.a} does not turn up.`),
  (c: Cast) => socialCase(`${c.p} promises a cousin, ${c.a}, to travel together to a family wedding in Jaipur, and ${c.a} agrees. ${c.p} later cancels the trip.`),
  (c: Cast) => socialCase(`${c.p} and ${c.a}, neighbours, agree as a friendly arrangement to water each other’s garden plants during the holidays.`),
  (c: Cast) =>
    invitationCase(
      `${c.firm} displays ${c.goods.a} in its shop window with a price tag of ${rupees(c.price)}. ${c.a} walks past and sees it.`,
      'Goods displayed with a price invite customers to make offers; the shop may still accept or refuse.',
    ),
  (c: Cast) =>
    invitationCase(
      `${c.firm} sends its new catalogue, listing its goods and their prices, to ${c.a}.`,
      'A catalogue with prices invites customers to place orders; each order is an offer that the seller may accept or refuse.',
    ),
  (c: Cast) => openOfferCase(`${c.p} writes to ${c.a} offering to sell ${c.goods.a} for ${rupees(c.price)}. ${c.a} has read the letter but has not replied.`),
];

const judgeAgreement = byRules<RegExp>([
  [/accepts the offer in writing|confirms the order in writing/, /^A contract:/],
  [/dinner at home|family wedding|friendly arrangement/, /^An agreement, but not a contract/],
  [/price tag|catalogue/, /only an invitation/],
  [/has not replied/, /offer that has not been accepted/],
]);

export const mcqAgreementOrContractTemplate = caseMcqTemplate({
  id: 'L02.mcq-agreement-or-contract',
  conceptId: 'c1',
  difficulty: 'easy',
  cases: agreementCases,
  hints: ['Ask first whether there is an offer and an acceptance.', 'Then ask whether the parties meant the law to enforce it.'],
  judge: judgeAgreement,
});

// ---------------------------------------------------------------- tf: agreement and contract (c1)

const agreementItems = [
  () =>
    tf(
      'All contracts are agreements, but not all agreements are contracts: an agreement becomes a contract only when it is enforceable by law.',
      true,
      'Section 2(h) defines a contract as an agreement enforceable by law, so every contract is an agreement, but an agreement the law will not enforce stays a mere agreement.',
      'Treated agreements and contracts as the same thing.',
      'A contract is a particular kind of agreement: one that the law will enforce.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} and ${c.a}, two friends, agree to meet for a film on Sunday. Since there is an agreement, ${c.a} can sue ${c.p} if ${c.p} does not come.`,
      false,
      'A social engagement is made without any intention to create legal relations, so it is an agreement but not a contract, and it cannot be enforced.',
      'Treated every agreement as a contract.',
      'Only an agreement enforceable by law is a contract; social plans are not meant to be enforced.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}, and ${c.a} accepts. The proposal, once accepted, has become a promise.`,
      true,
      'Under Section 2(b) a proposal, when accepted, becomes a promise.',
      'Thought a promise arises only when the price is paid.',
      'Acceptance turns the proposal into a promise; payment is performance, which comes later.',
    ),
  () =>
    tf(
      'Agreements between members of a family are always contracts, because family members are expected to keep their word.',
      false,
      'In domestic arrangements the law presumes that the parties do not intend to create legal relations, unless the facts show that they did.',
      'Thought trust between relatives makes an agreement enforceable.',
      'Domestic agreements are presumed not to be meant for the courts.',
    ),
  (c: Cast) =>
    tf(
      `When ${c.firm} agrees to supply ${c.goods.a} to ${c.a} for ${rupees(c.price)}, the law presumes that the parties intend to create legal relations.`,
      true,
      'In business and commercial agreements the parties are presumed to intend legal consequences.',
      'Thought intention to create legal relations must always be proved by writing.',
      'In commercial dealings the intention is presumed; it need not be written down.',
    ),
  () =>
    tf(
      'Under Section 2(e), a promise or a set of promises forming the consideration for each other is an agreement only when it is put in writing.',
      false,
      'Section 2(e) defines an agreement as every promise and every set of promises forming the consideration for each other; writing is not part of the definition.',
      'Added a writing requirement to the definition of an agreement.',
      'Oral promises can form an agreement; writing is needed only where a particular law demands it.',
    ),
];

const judgeAgreementTf = byRules<boolean>([
  [/All contracts are agreements, but not all agreements are contracts/, true],
  [/agree to meet for a film/, false],
  [/has become a promise/, true],
  [/members of a family are always contracts/, false],
  [/the law presumes that the parties intend to create legal relations/, true],
  [/only when it is put in writing/, false],
]);

export const tfAgreementContractTemplate = tfTemplate({
  id: 'L02.tf-agreement-contract',
  conceptId: 'c1',
  difficulty: 'easy',
  items: agreementItems,
  hints: ['An agreement is a promise or set of promises; a contract is an agreement enforceable by law.', 'Social and domestic promises are presumed not to be meant for the courts.'],
  judge: judgeAgreementTf,
});

// ---------------------------------------------------------------- mcq: which essential is missing (c2)

const CONSENT = 'Free consent of the parties';
const COMPETENT = 'Parties competent to contract';
const OBJECT = 'Lawful object';
const INTENTION = 'Intention to create legal relations';
const CERTAIN = 'Certainty of meaning';
const POSSIBLE = 'Possibility of performance';
const ASK_MISSING = 'Which essential of a valid contract is missing?';
const PRESENT = 'Picked an essential that the facts satisfy.';

const essentialCases = [
  (c: Cast): McqCase => ({
    text: `${c.p}, aged 16, signs an agreement to buy ${c.goods.a} from ${c.firm} for ${rupees(c.price)} on credit. ${ASK_MISSING}`,
    correct: COMPETENT,
    errors: [
      err(CONSENT, 'Thought a young person cannot consent at all.', `${c.p} agreed freely; the defect is that a person below the age of majority is not competent to contract.`, true),
      err(OBJECT, PRESENT, 'Buying goods is a lawful object.'),
      err(CERTAIN, PRESENT, 'The goods and the price are stated clearly.'),
      err(INTENTION, PRESENT, 'A credit purchase from a firm is a business dealing, meant to have legal effect.'),
    ],
    working: `Section 10 requires parties competent to contract. ${c.p} is 16, below the age of majority, so ${c.p} is not competent.`,
    explanation: `${c.p} is a minor and so is not competent to contract; the other essentials are present.`,
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} agrees to pay ${c.a} ${rupees(c.price)} to bring a consignment of watches into the country without paying customs duty. ${ASK_MISSING}`,
    correct: OBJECT,
    errors: [
      err(INTENTION, 'Thought an unlawful deal lacks intention.', 'Both parties mean the deal seriously; the problem is that its purpose is forbidden by law.', true),
      err(CONSENT, PRESENT, 'Nothing suggests that either party was forced or misled.'),
      err(CERTAIN, PRESENT, 'What is to be done and the payment are both clear.'),
    ],
    working: 'Section 10 requires a lawful object. Evading customs duty is forbidden by law, so the object is unlawful.',
    explanation: 'The purpose of the agreement is to evade customs duty, which the law forbids, so the object is unlawful.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} and ${c.a}, old friends, agree over tea to share the cost of fuel on a weekend trip to the hills. ${c.a} later drops out of the trip. ${ASK_MISSING}`,
    correct: INTENTION,
    errors: [
      err(CERTAIN, 'Thought a friendly plan is too vague to be a contract.', 'The plan is clear enough; what is missing is any intention that the law should enforce it.', true),
      err(COMPETENT, PRESENT, 'Nothing suggests that either friend is a minor or of unsound mind.'),
      err(OBJECT, PRESENT, 'Sharing the cost of a trip is perfectly lawful.'),
    ],
    working: 'A social arrangement between friends is presumed to be made without any intention to create legal relations.',
    explanation: 'Friends sharing the cost of a trip do not intend legal consequences, so the agreement is not a contract.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} agrees to sell ${c.a} "some quantity" of cardamom at "a fair price", without saying how much or how the price is to be fixed. ${ASK_MISSING}`,
    correct: CERTAIN,
    errors: [
      err(POSSIBLE, 'Thought a vague deal is impossible to perform.', 'Selling cardamom is possible; the problem is that no one can tell what was agreed (Section 29).', true),
      err(CONSENT, PRESENT, 'Both parties agreed freely.'),
      err(OBJECT, PRESENT, 'Selling cardamom is lawful.'),
    ],
    working: 'Section 29: an agreement whose meaning is not certain, or capable of being made certain, is void. Neither the quantity nor the price can be found.',
    explanation: 'Neither the quantity nor the price can be worked out, so the agreement is void for uncertainty.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} agrees to pay ${c.a} ${rupees(c.lower)} if ${c.a} makes a mango tree bear ripe fruit overnight by reciting a spell. ${ASK_MISSING}`,
    correct: POSSIBLE,
    errors: [
      err(OBJECT, 'Thought an impossible act is an unlawful one.', 'Nothing here is forbidden by law; the act simply cannot be done (Section 56).', true),
      err(CERTAIN, PRESENT, 'What is to be done and the payment are both clear.'),
      err(COMPETENT, PRESENT, 'Nothing suggests that either party lacks capacity.'),
    ],
    working: 'Section 56: an agreement to do an act impossible in itself is void.',
    explanation: 'No spell can ripen fruit overnight, so the agreement is to do an impossible act and is void.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.a} signs an agreement to sell ${c.goods.a} to ${c.p} for ${rupees(c.price)} only after ${c.p} threatens to damage ${c.a}’s shop if ${c.a} refuses. ${ASK_MISSING}`,
    correct: CONSENT,
    errors: [
      err(OBJECT, 'Thought the threat made the object unlawful.', 'The object, a sale of goods, is lawful; the threat affects the consent.', true),
      err(COMPETENT, PRESENT, 'Both parties are capable of contracting.'),
      err(CERTAIN, PRESENT, 'The goods and the price are clear.'),
    ],
    working: `Section 10 requires free consent. ${c.a} agreed only because of the threat, so the consent was not free.`,
    explanation: `${c.a}’s consent was obtained by a threat, so it was not free consent.`,
  }),
];

const judgeEssential = byRules<RegExp>([
  [/aged 1[0-7]\b/, /^Parties competent/],
  [/without paying customs duty/, /^Lawful object/],
  [/agree over tea/, /^Intention to create/],
  [/"some quantity"/, /^Certainty/],
  [/reciting a spell/, /^Possibility/],
  [/threatens to damage/, /^Free consent/],
]);

export const mcqEssentialMissingTemplate = caseMcqTemplate({
  id: 'L02.mcq-essential-missing',
  conceptId: 'c2',
  difficulty: 'medium',
  cases: essentialCases,
  hints: ['Run through the essentials of Section 10 and ask which one the facts fail.', 'Remember the essentials outside Section 10 too: intention, certainty and possibility.'],
  judge: judgeEssential,
});

// ---------------------------------------------------------------- tf: essentials (c2)

const essentialItems = [
  (c: Cast) =>
    tf(
      `${c.p} agrees by word of mouth to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. The agreement can be a valid contract even though nothing is written down, since no law requires this sale to be in writing.`,
      true,
      'The Act does not require contracts in general to be in writing; writing is needed only where a particular law prescribes it.',
      'Thought every contract must be in writing.',
      'An oral agreement with all the essentials is a valid contract unless some law demands writing.',
    ),
  () =>
    tf(
      'Every contract must be in writing and signed by both parties, or it is void.',
      false,
      'A contract may be oral, written or inferred from conduct; writing is needed only where a particular law prescribes it.',
      'Accepted that writing is always required.',
      'Most everyday contracts are made by word of mouth or by conduct, and they are valid.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} agrees to sell ${c.a} "some cardamom" without fixing the quantity, the price or any way of fixing them. The agreement is void for uncertainty.`,
      true,
      'Under Section 29 an agreement whose meaning is not certain, or capable of being made certain, is void.',
      'Thought a court would fill in the missing terms.',
      'Where there is no way of making the terms certain, there is nothing to enforce.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} agrees to pay ${c.a} ${rupees(c.lower)} if ${c.a} makes a mango tree bear ripe fruit overnight by reciting a spell. Because both agreed freely, this is a valid contract.`,
      false,
      'Under Section 56 an agreement to do an act impossible in itself is void, however freely the parties agreed.',
      'Thought free consent alone makes a valid contract.',
      'Free consent is only one essential; an agreement to do the impossible is void.',
    ),
  () =>
    tf(
      'Under Section 10, an agreement is a contract if it is made by the free consent of parties competent to contract, for a lawful consideration and with a lawful object, and is not expressly declared void.',
      true,
      'This is the content of Section 10, which lists the conditions that turn an agreement into a contract.',
      'Missed one of the Section 10 conditions.',
      'Section 10 names consent, capacity, lawful consideration and object, and not being expressly declared void.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} and ${c.a} have made an agreement that has every other essential of a contract, but neither of them ever meant it to have legal consequences. It is still a contract.`,
      false,
      'Without an intention to create legal relations there is no contract, even if the other essentials are present.',
      'Ignored intention to create legal relations.',
      'The law enforces only the agreements the parties meant to be legally binding.',
    ),
];

const judgeEssentialTf = byRules<boolean>([
  [/agrees by word of mouth/, true],
  [/Every contract must be in writing/, false],
  [/void for uncertainty/, true],
  [/reciting a spell/, false],
  [/Under Section 10, an agreement is a contract if/, true],
  [/neither of them ever meant it to have legal consequences/, false],
]);

export const tfEssentialsTemplate = tfTemplate({
  id: 'L02.tf-essentials',
  conceptId: 'c2',
  difficulty: 'easy',
  items: essentialItems,
  hints: ['Recall the conditions in Section 10.', 'Certainty (Section 29), possibility (Section 56) and intention are needed as well.'],
  judge: judgeEssentialTf,
});

// ---------------------------------------------------------------- mcq: type of contract by validity (c3)

const VALID = 'Valid contract';
const VOID_AGREEMENT = 'Void agreement';
const VOIDABLE = 'Voidable contract';
const ILLEGAL = 'Illegal agreement';
const BECOMES_VOID = 'Contract that becomes void';
const UNENFORCEABLE = 'Unenforceable contract';
const ASK_VALIDITY = 'Classify it on the basis of validity.';

const validityCases = [
  (c: Cast): McqCase => ({
    text: `${c.p} agrees to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. Both are adults of sound mind, both agree freely, and nothing in the deal is forbidden by law. ${ASK_VALIDITY}`,
    correct: VALID,
    errors: [
      err(VOIDABLE, 'Saw a defect of consent that the facts do not show.', 'A contract is voidable only when one party’s consent was not free; here both agreed freely.', true),
      err(VOID_AGREEMENT, 'Saw a defect the facts do not show.', 'Every essential is present, so the agreement is enforceable.'),
      err(UNENFORCEABLE, 'Assumed a technical defect.', 'Nothing in the facts shows a missing stamp, writing or other formality.'),
    ],
    working: 'All the essentials are present, so the agreement is a valid contract, enforceable by both parties.',
    explanation: 'Every essential of Section 10 is present, so this is a valid contract.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} agrees to pay ${c.a} ${rupees(c.lower)} if ${c.a} makes a mango tree bear ripe fruit overnight by reciting a spell. ${ASK_VALIDITY}`,
    correct: VOID_AGREEMENT,
    errors: [
      err(BECOMES_VOID, 'Thought the agreement was valid at first.', 'The act was impossible from the start, so the agreement was void from the beginning (Section 56).', true),
      err(VOIDABLE, 'Thought one party could choose to enforce it.', 'A voidable contract can be enforced by the aggrieved party; an impossible act cannot be enforced by anyone.'),
      err(ILLEGAL, 'Thought every void agreement is illegal.', 'Nothing here is forbidden by law; the act is simply impossible.'),
    ],
    working: 'Section 2(g): an agreement not enforceable by law is void. Under Section 56 an agreement to do an impossible act is void from the start.',
    explanation: 'An agreement to do an act impossible in itself is void from the beginning.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.a} agreed to sell ${c.goods.a} to ${c.p} for ${rupees(c.price)} only because ${c.p} threatened to harm ${c.a}’s family. ${ASK_VALIDITY}`,
    correct: VOIDABLE,
    errors: [
      err(VOID_AGREEMENT, 'Thought a lack of free consent makes the agreement void.', `Consent caused by a threat makes the contract voidable at the option of the party whose consent was so caused, here ${c.a}.`, true),
      err(ILLEGAL, 'Thought the threat makes the agreement illegal.', 'The object, a sale, is lawful; the threat only affects the consent.'),
      err(VALID, 'Ignored the threat.', 'Consent obtained by a threat is not free consent.'),
    ],
    working: `Section 2(i): a voidable contract is enforceable at the option of one party but not the other. ${c.a} may affirm it or set it aside.`,
    explanation: `${c.a}’s consent was not free, so the contract is voidable at ${c.a}’s option.`,
  }),
  (c: Cast): McqCase => ({
    text: `${c.firm} contracts to export ${c.goods.a} to ${c.a}, a buyer abroad, next month for ${rupees(c.price)}. After the contract is made, the government bans the export of such goods. ${ASK_VALIDITY}`,
    correct: BECOMES_VOID,
    errors: [
      err(VOID_AGREEMENT, 'Treated the contract as void from the start.', 'It was valid when made; it became void when performance became unlawful (Sections 2(j) and 56).', true),
      err(ILLEGAL, 'Thought the parties made an illegal agreement.', 'The export was lawful when they agreed; only the later ban changed that.'),
      err(VOIDABLE, 'Thought one party could choose to enforce it.', 'Once performance is unlawful, neither party can enforce it.'),
    ],
    working: 'Section 2(j): a contract which ceases to be enforceable by law becomes void when it ceases to be enforceable. The ban made performance unlawful after the contract was made.',
    explanation: 'The contract was valid when made and became void when the export ban made performance unlawful.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} agrees to pay ${c.a} ${rupees(c.lower)} to beat up a business rival. ${ASK_VALIDITY}`,
    correct: ILLEGAL,
    errors: [
      err(VOIDABLE, 'Thought one party could choose to enforce it.', 'An agreement to commit a crime is forbidden by law; neither party can enforce it.', true),
      err(VALID, 'Thought any agreed payment makes a contract.', 'The object of the agreement is a crime, so it is unlawful.'),
      err(BECOMES_VOID, 'Thought it was valid when made.', 'It was unlawful from the very beginning.'),
    ],
    working: 'The object is a criminal act, forbidden by law, so the agreement is illegal (and, being illegal, also void).',
    explanation: 'An agreement whose object is a crime is an illegal agreement.',
  }),
];

const judgeValidity = byRules<RegExp>([
  [/Both are adults of sound mind/, /^Valid contract$/],
  [/reciting a spell/, /^Void agreement$/],
  [/threatened to harm/, /^Voidable contract$/],
  [/bans the export/, /^Contract that becomes void$/],
  [/beat up/, /^Illegal agreement$/],
]);

export const mcqValidityTypeTemplate = caseMcqTemplate({
  id: 'L02.mcq-validity-type',
  conceptId: 'c3',
  difficulty: 'medium',
  cases: validityCases,
  hints: ['Ask whether the defect existed from the start or arose later.', 'Ask whether one party can choose to enforce it, or nobody can.'],
  judge: judgeValidity,
  version: 2,
});

// ---------------------------------------------------------------- mcq: type of contract by formation or performance (c3)

const EXPRESS = 'Express contract';
const IMPLIED = 'Implied contract';
const QUASI = 'Quasi-contract';
const EXECUTED = 'Executed contract';
const EXECUTORY = 'Executory contract';
const ASK_FORMED = 'Classify it on the basis of how it was formed.';
const ASK_PERFORMED = 'Classify it on the basis of performance.';
const WRONG_BASIS_P = 'Classified by formation instead of performance.';
const WRONG_BASIS_P_WHY = 'The question asks whether the promises have been carried out, not how the contract was made.';
const WRONG_BASIS_F = 'Classified by performance instead of formation.';
const WRONG_BASIS_F_WHY = 'The question asks how the contract came into being, not whether it has been carried out.';

const typeCases = [
  (c: Cast): McqCase => ({
    text: `${c.p} writes to ${c.a} offering to service the air conditioners in ${c.a}’s office for ${rupees(c.lower)}, and ${c.a} replies in writing accepting. ${ASK_FORMED}`,
    correct: EXPRESS,
    errors: [
      err(IMPLIED, 'Mixed up express and implied contracts.', 'The offer and the acceptance were both put in words, so the contract is express.', true),
      err(QUASI, 'Thought the law imposed this obligation.', 'The parties agreed in writing; a quasi-contract has no agreement at all.'),
      err(EXECUTED, WRONG_BASIS_F, WRONG_BASIS_F_WHY),
    ],
    working: 'The terms were stated in words (here in writing), so the contract is express.',
    explanation: 'Offer and acceptance were made in words, so this is an express contract.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.a} boards a ferry run by ${c.firm}, which carries passengers across the river for a fixed fare shown at the jetty. Nothing is said by either side. ${ASK_FORMED}`,
    correct: IMPLIED,
    errors: [
      err(EXPRESS, 'Looked for words where conduct did the work.', 'No words of offer or acceptance were used; the contract is inferred from conduct.', true),
      err(QUASI, 'Thought a contract from conduct is imposed by law.', 'Both sides intend a deal here; a quasi-contract arises without any agreement.'),
      err(EXECUTORY, WRONG_BASIS_F, WRONG_BASIS_F_WHY),
    ],
    working: 'Section 9: a promise made otherwise than in words is implied. Running the ferry and boarding it show the offer and the acceptance.',
    explanation: 'The contract is inferred from the conduct of both sides, so it is an implied contract.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.firm} delivers ${c.goods.a} to ${c.a} by mistake. ${c.a}, knowing the goods were not ordered and not sent as a gift, uses them in ${c.a}’s own business. ${ASK_FORMED}`,
    correct: QUASI,
    errors: [
      err(IMPLIED, 'Read an obligation imposed by law as an agreement from conduct.', 'There was no agreement at all; the law imposes the duty to pay for a benefit that was not meant as a gift.', true),
      err(EXPRESS, 'Saw words of agreement that were never used.', 'No offer or acceptance was made by anyone.'),
      err(EXECUTED, WRONG_BASIS_F, WRONG_BASIS_F_WHY),
    ],
    working: 'There is no offer or acceptance, but the law makes the person who enjoys the benefit pay for it: a quasi-contract.',
    explanation: 'The obligation arises by law, without any agreement, so this is a quasi-contract.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} sold ${c.goods.a} to ${c.a} for ${rupees(c.price)}. The goods have been delivered and the price has been fully paid. ${ASK_PERFORMED}`,
    correct: EXECUTED,
    errors: [
      err(EXECUTORY, 'Mixed up executed and executory contracts.', 'Both sides have fully performed, so nothing remains to be done.', true),
      err(IMPLIED, WRONG_BASIS_P, WRONG_BASIS_P_WHY),
      err(QUASI, WRONG_BASIS_P, WRONG_BASIS_P_WHY),
    ],
    working: 'Both parties have done everything they promised, so the contract is executed.',
    explanation: 'Delivery and payment are both complete, so the contract is executed.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} agrees today to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}; delivery and payment are both fixed for next month. ${ASK_PERFORMED}`,
    correct: EXECUTORY,
    errors: [
      err(EXECUTED, 'Mixed up executed and executory contracts.', 'Neither side has performed yet, so the contract is still to be carried out.', true),
      err(EXPRESS, WRONG_BASIS_P, WRONG_BASIS_P_WHY),
      err(IMPLIED, WRONG_BASIS_P, WRONG_BASIS_P_WHY),
    ],
    working: 'Both parties have yet to perform, so the contract is executory.',
    explanation: 'Delivery and payment both lie in the future, so the contract is executory.',
  }),
];

const judgeType = byRules<RegExp>([
  [/replies in writing accepting/, /^Express contract$/],
  [/boards a ferry/, /^Implied contract$/],
  [/by mistake/, /^Quasi-contract$/],
  [/fully paid/, /^Executed contract$/],
  [/both fixed for next month/, /^Executory contract$/],
]);

export const mcqContractTypeTemplate = caseMcqTemplate({
  id: 'L02.mcq-contract-type',
  conceptId: 'c3',
  difficulty: 'easy',
  cases: typeCases,
  hints: ['Read which basis the question asks for: formation or performance.', 'Words make an express contract, conduct an implied one; a quasi-contract has no agreement at all.'],
  judge: judgeType,
});

// ---------------------------------------------------------------- tf: types of contract (c3)

const typeItems = [
  (c: Cast) =>
    tf(
      `${c.a} agreed to sell ${c.goods.a} to ${c.p} only because ${c.p} threatened ${c.a}. The contract can be enforced or set aside at ${c.a}’s option, but not at ${c.p}’s.`,
      true,
      `Under Section 2(i) a voidable contract is enforceable at the option of one party but not the other; here the option belongs to ${c.a}, whose consent was not free.`,
      'Thought both parties may set aside a voidable contract.',
      'Only the party whose consent was not free has the choice.',
    ),
  () =>
    tf(
      'Every void agreement is also an illegal agreement.',
      false,
      'Every illegal agreement is void, but a void agreement need not be illegal: an agreement to do an impossible act is void without being forbidden by law.',
      'Reversed the relationship between void and illegal agreements.',
      'Illegal agreements are a narrower group inside void agreements.',
    ),
  () =>
    tf(
      'Every illegal agreement is void.',
      true,
      'An agreement forbidden by law is not enforceable by law, so it is void; but not every void agreement is illegal.',
      'Thought an illegal agreement could still be enforced by one side.',
      'The law will not help either party to an agreement it forbids.',
    ),
  (c: Cast) =>
    tf(
      `${c.firm} contracted to export ${c.goods.a}; after the contract was made, the government banned such exports. The contract was valid when made and has now become void.`,
      true,
      'Under Section 2(j) a contract that ceases to be enforceable by law becomes void at that time; the later ban made performance unlawful.',
      'Thought the contract was void from the beginning.',
      'Everything was lawful when the contract was made; it became void only when the ban came.',
    ),
  () =>
    tf(
      'A quasi-contract arises when the parties agree on its terms by their conduct.',
      false,
      'A quasi-contract is not an agreement at all: the law imposes the obligation. A contract inferred from conduct is an implied contract.',
      'Mixed up a quasi-contract with an implied contract.',
      'An implied contract has an agreement shown by conduct; a quasi-contract has no agreement.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} agrees to sell ${c.goods.a} to ${c.a}, with delivery and payment both fixed for next month. Until then the contract is an executed contract.`,
      false,
      'A contract in which both parties have yet to perform is executory; it becomes executed only when both have performed.',
      'Mixed up executed and executory contracts.',
      'Executed means fully performed; executory means still to be performed.',
    ),
];

const judgeTypeTf = byRules<boolean>([
  [/at .+’s option, but not at/, true],
  [/Every void agreement is also an illegal agreement/, false],
  [/^(?:[\s\S]*\n)?Every illegal agreement is void\.$/, true],
  [/valid when made and has now become void/, true],
  [/A quasi-contract arises when the parties agree/, false],
  [/Until then the contract is an executed contract/, false],
]);

export const tfContractTypesTemplate = tfTemplate({
  id: 'L02.tf-contract-types',
  conceptId: 'c3',
  difficulty: 'medium',
  items: typeItems,
  hints: ['Void means not enforceable by anyone; voidable means enforceable at one party’s option.', 'Executed means performed; executory means still to be performed.'],
  judge: judgeTypeTf,
});

// ---------------------------------------------------------------- long: all contracts are agreements (c1)

export const longAgreementVsContractTemplate = longTemplate({
  id: 'L02.long-agreement-vs-contract',
  conceptId: 'c1',
  difficulty: 'medium',
  marks: 4,
  build: (c, rng) => {
    const ask = rng.pick([
      `"All contracts are agreements, but all agreements are not contracts." Explain the statement, using a dealing between ${c.p} and ${c.a} as an example.`,
      `${c.a} says that because ${c.p} agreed to something, ${c.p} must be bound by a contract. Explain why all contracts are agreements but all agreements are not contracts.`,
      `Distinguish between an agreement and a contract, and explain why every agreement is not a contract. Illustrate with ${c.p} and ${c.a}.`,
    ]);
    return {
      prompt: ask,
      hints: ['Start from the definitions in Section 2(e) and Section 2(h).', 'Contrast a business sale with a social promise.'],
      working: 'Two definitions, the conditions in Section 10 with intention, one example of each kind, and the conclusion.',
      explanation: 'An agreement becomes a contract only when it is enforceable by law, so every contract is an agreement but an agreement without the essentials, such as a social promise, is not a contract.',
      steps: [
        {
          text: `${PROVISION} Section 2(e) defines an agreement as every promise and every set of promises forming the consideration for each other; Section 2(h) defines a contract as an agreement enforceable by law.`,
          marks: 1,
        },
        {
          text: `${PROVISION} under Section 10 an agreement is a contract when it is made by the free consent of parties competent to contract, for a lawful consideration and with a lawful object, and is not expressly declared void; the parties must also intend legal relations.`,
          marks: 1,
        },
        {
          text: `Application: if ${c.p} agrees to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)} and ${c.a} accepts, all the essentials are present and the agreement is a contract; if ${c.p} invites ${c.a} to dinner and ${c.a} agrees, there is an agreement but no intention to create legal relations, so it is not a contract.`,
          marks: 1,
        },
        {
          text: `${CONCLUSION} every contract is an agreement, but only an agreement that the law will enforce is a contract; so all contracts are agreements, but all agreements are not contracts.`,
          marks: 1,
        },
      ],
    };
  },
  check: (prompt) => {
    const names = /between (\S+) and (\S+) as an example|(\S+) says that because (\S+) agreed|Illustrate with (\S+) and (\S+)\./.exec(prompt);
    if (!names) return undefined;
    return [
      /^Provision: Section 2\(e\) defines an agreement .*Section 2\(h\) defines a contract as an agreement enforceable by law\.$/,
      /^Provision: under Section 10 .*free consent.*competent.*lawful consideration.*lawful object.*intend legal relations\.$/,
      /^Application: .* all the essentials are present and the agreement is a contract; .* invites .* to dinner .* not a contract\.$/,
      /^Conclusion: every contract is an agreement, but only an agreement that the law will enforce is a contract/,
    ];
  },
});

// ---------------------------------------------------------------- long: essentials of a valid contract (c2)

export const longEssentialsTemplate = longTemplate({
  id: 'L02.long-essentials',
  conceptId: 'c2',
  difficulty: 'medium',
  marks: 6,
  build: (c, rng) => {
    const ask = rng.pick([
      `${c.p} wants to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. Explain the essentials that their agreement must satisfy to be a valid contract.`,
      `Explain the essential elements of a valid contract, with reference to an agreement under which ${c.firm} supplies ${c.goods.a} to ${c.a}.`,
    ]);
    const deal = ask.includes(c.firm) ? `${c.firm} and ${c.a}` : `${c.p} and ${c.a}`;
    return {
      prompt: ask,
      hints: ['Start with offer, acceptance and intention.', 'Then the conditions in Section 10, and the rules on certainty and possibility.'],
      working: 'Six points: agreement, intention, capacity and consent, consideration and object, not void (certain and possible), formalities and conclusion.',
      explanation: 'A valid contract needs an agreement made with intention to create legal relations, by competent parties with free consent, for lawful consideration and object, not void, certain and possible, and in any form the law requires.',
      steps: [
        { text: 'Offer and acceptance: there must be a lawful offer by one party and its lawful acceptance by the other, giving an agreement (Sections 2(a), 2(b) and 2(e)).', marks: 1 },
        { text: 'Intention to create legal relations: the parties must mean the agreement to have legal consequences; social and domestic arrangements usually lack this.', marks: 1 },
        { text: 'Capacity and free consent: the parties must be competent to contract, and their consent must not be caused by coercion, undue influence, fraud, misrepresentation or mistake (Section 10).', marks: 1 },
        { text: 'Lawful consideration and lawful object: each side must give something the law recognises, and the purpose of the agreement must not be forbidden by law (Section 10).', marks: 1 },
        { text: 'Not void, certain and possible: the agreement must not be one the Act expressly declares void, its meaning must be certain (Section 29), and the act must be possible to perform (Section 56).', marks: 1 },
        { text: `Formalities and conclusion: where a law requires writing, registration or stamping, it must be complied with; if the agreement between ${deal} meets all these essentials, it is a valid contract.`, marks: 1 },
      ],
    };
  },
  check: () => [
    /^Offer and acceptance: .*Sections 2\(a\), 2\(b\) and 2\(e\)/,
    /^Intention to create legal relations: /,
    /^Capacity and free consent: .*Section 10/,
    /^Lawful consideration and lawful object: /,
    /^Not void, certain and possible: .*Section 29.*Section 56/,
    /^Formalities and conclusion: .* it is a valid contract\.$/,
  ],
});

export const basicsTemplates: Template[] = [
  mcqAgreementOrContractTemplate,
  tfAgreementContractTemplate,
  mcqEssentialMissingTemplate,
  tfEssentialsTemplate,
  mcqValidityTypeTemplate,
  mcqContractTypeTemplate,
  tfContractTypesTemplate,
  longAgreementVsContractTemplate,
  longEssentialsTemplate,
] as Template[];
