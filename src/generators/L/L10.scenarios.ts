/**
 * L10 multiple choice over scenario banks. Each wrong option reaches a different conclusion from the
 * right one and is a named slip. The `*_KEY` tables give the conclusion that opens the right option.
 */
import type { Template } from '../api';
import { bankMcq, err, type McqScenario } from './L10.shared';

// ---------------------------------------------------------------- c1: capacity and scope of authority

export const CAPACITY_BANK: McqScenario[] = [
  {
    id: 'minor-principal',
    text: '{p}, aged 16, appointed {a}, an adult, to sell a motorcycle that {p} owned. {a} agreed to sell it to {t}.',
    answer: 'Not bound: a minor cannot employ an agent',
    wrong: [
      err('Bound: the agent is an adult', 'Tested the capacity of the agent instead of the principal.', 'Section 183 asks whether the person who employs the agent is of full age and sound mind.', true),
      err('Bound: an agency needs no consideration, so capacity does not matter', 'Confused Section 185 with Section 183.', 'Consideration and capacity are separate requirements.'),
      err('Bound: the agent’s signature makes the contract valid for everyone', 'Thought the agent’s act stands apart from the principal’s capacity.', 'The agent’s act counts as the principal’s, and this principal has no capacity to appoint.'),
    ],
    rule: 'Section 183 allows only a person of the age of majority and of sound mind to employ an agent, so {p} is not bound by the sale.',
  },
  {
    id: 'minor-agent',
    text: '{p}, an adult, appointed {a}, aged 17, to sell {p}’s car at a stated price. {a} agreed to sell it to {t} at that price.',
    answer: 'Bound: any person may be an agent as between the principal and third persons',
    wrong: [
      err('Not bound: a minor cannot act as an agent', 'Read Section 184 as barring a minor from being an agent at all.', 'Section 184 bars only the minor’s responsibility to the principal.', true),
      err('Not bound: a contract signed by a minor is void', 'Applied the rule on a minor’s own contracts to a contract made for an adult.', 'The contract is the principal’s, and the principal is an adult.'),
      err('Not bound: a minor agent does not answer to the principal', 'Took the agent’s position towards the principal as the third person’s position.', 'That limit protects the minor; it does not free the principal from the third person.'),
    ],
    rule: 'Under Section 184 any person may become an agent as between the principal and third persons, so the sale made by {a} binds {p}.',
  },
  {
    id: 'unpaid-agent',
    text: '{a} agreed, as a favour and without any fee, to buy a plot of land for {p}, and made the contract with {t} on behalf of {p} within the limits {p} had set.',
    answer: 'Bound: no consideration is necessary to create an agency',
    wrong: [
      err('Not bound: an agreement without consideration is void', 'Applied the general rule on consideration.', 'Section 185 is a special rule for agency.', true),
      err('Not bound: an unpaid helper is not an agent', 'Thought payment is what makes a person an agent.', 'Section 182 looks at acting for another, not at payment.'),
      err('Not bound: a person acting as a favour can only give advice', 'Treated goodwill as ruling out authority.', 'The authority came from {p} whatever the motive of {a}.'),
    ],
    rule: 'Section 185 says no consideration is necessary to create an agency, so {a} is an agent and {p} is bound by the contract.',
  },
  {
    id: 'business-agent',
    text: '{p} appointed {a} as manager of a provision store. Nothing was said about buying stock. {a} bought the usual monthly stock from {t} on the usual credit, for the store.',
    answer: 'Bound: an agent carrying on a business may do what is usually done in it',
    wrong: [
      err('Not bound: every purchase needs an express authority', 'Ignored the authority implied in carrying on a business.', 'Section 188 covers what is necessary or usually done in the business.', true),
      err('Not bound: a manager may only sell, never buy', 'Read the manager’s role too narrowly.', 'Buying stock is a usual part of running a store.'),
      err('Not bound: the contract is with the manager alone', 'Thought the person who places an order is the contracting party.', 'Section 226 treats the contract as the principal’s.'),
    ],
    rule: 'Under Section 188 an agent authorised to carry on a business may do every lawful thing necessary for it, or usually done in conducting it, so the purchase binds {p}.',
  },
];

export const CAPACITY_KEY: Record<string, string> = {
  'minor-principal': 'Not bound',
  'minor-agent': 'Bound',
  'unpaid-agent': 'Bound',
  'business-agent': 'Bound',
};

export const mcqCapacityTemplate = bankMcq({
  id: 'L10.mcq-capacity',
  conceptId: 'c1',
  difficulty: 'medium',
  ask: 'Is the principal bound by the contract made by the agent?',
  scenarios: CAPACITY_BANK,
  key: CAPACITY_KEY,
  hints: ['Look first at who appointed whom, and at that person’s capacity.', 'Sections 183 to 185 and Section 188 decide these facts.'],
});

// ---------------------------------------------------------------- c2: agency type

export const EXPRESS = 'Express agency';
export const IMPLIED = 'Implied agency';
export const ESTOPPEL = 'Agency by estoppel';
export const NECESSITY = 'Agency by necessity';
export const OPERATION = 'Agency by operation of law';
export const RATIFICATION = 'Agency by ratification';

const notExpress = err(EXPRESS, 'Looked for an appointment that the facts do not show.', 'No words of appointment were spoken or written for this act.');
const notImplied = err(IMPLIED, 'Inferred an authority the principal had never given.', 'Implied authority comes from the real relationship of the parties, which does not cover this act.');
const notEstoppel = err(ESTOPPEL, 'Thought a third person’s belief is the point here.', 'Estoppel needs the principal’s words or conduct to induce a third person’s belief.');
const notNecessity = err(NECESSITY, 'Saw an emergency where there is none.', 'Section 189 needs an emergency and a need to protect from loss.');
const notRatification = err(RATIFICATION, 'Looked for an adoption after the event.', 'Nothing was done without authority and adopted later.');

export const TYPE_BANK: McqScenario[] = [
  {
    id: 'written',
    text: '{p} signed a letter appointing {a} to sell {p}’s flat in Nashik and to sign the sale papers. {a} then sold the flat to {t}.',
    answer: EXPRESS,
    wrong: [{ ...notImplied, why: 'The authority here is stated in words, so nothing need be inferred.' }, { ...notRatification, key: true }, notNecessity],
    rule: 'Section 187: an authority given by words spoken or written is express, and {p} appointed {a} by a signed letter.',
  },
  {
    id: 'spoken',
    text: 'At a family meal {p} told {a}, “Please buy me twenty sacks of wheat from {t} tomorrow.” {a} did so the next day, and nothing was put in writing.',
    answer: EXPRESS,
    wrong: [{ ...notImplied, key: true, mistake: 'Thought an authority not in writing must be implied.', why: 'Section 187 treats spoken words as express.' }, notEstoppel, notRatification],
    rule: 'Section 187: spoken words are enough for an express authority, so the agency of {a} is express though nothing was written.',
  },
  {
    id: 'shop',
    text: '{p} left {a} in charge of {p}’s shop for a year while away in Dubai. Nothing was said or written about what {a} might do. {a} sold stock to {t} and other customers in the ordinary way.',
    answer: IMPLIED,
    wrong: [{ ...notExpress, key: true }, notEstoppel, notRatification],
    rule: 'Section 187: an authority inferred from the circumstances is implied, and putting {a} in charge of the shop carries the ordinary business of selling.',
  },
  {
    id: 'held-out',
    text: 'In the presence of {a}, {p} told {t}, “All my purchases go through {a}.” In fact {a} had no such authority. Relying on this, {t} sold goods on credit to {a} for {p}.',
    answer: ESTOPPEL,
    wrong: [{ ...notExpress, mistake: 'Took a statement to the third person as an appointment of the agent.', why: 'The statement gave {a} no authority; it only created a belief in {t}.' }, notNecessity, { ...notRatification, key: true }],
    rule: 'Section 237: {p} by words induced {t} to believe the purchase was within the authority of {a}, so {p} cannot deny the agency.',
  },
  {
    id: 'landslide',
    text: '{a}, the agent of {p}, was taking a truckload of mangoes to market when a landslide closed the road for a week. The fruit was ripening fast and {p} could not be reached. {a} sold it to {t} at the best price available nearby, though {p} had given no authority to sell there.',
    answer: NECESSITY,
    wrong: [notExpress, { ...notEstoppel, key: true, mistake: 'Treated the buyer’s belief as the source of the agency.', why: 'Nothing {p} said or did led {t} to any belief; the emergency is what gave the authority.' }, notRatification],
    rule: 'Section 189: in an emergency an agent may do what a person of ordinary prudence would do to protect the principal from loss, and {a} sold to save the fruit.',
  },
  {
    id: 'partner',
    text: '{a} and {s} are partners in a firm. In the ordinary course of the firm’s business, {a} bought stock from {t} for the firm. No one had separately appointed {a} to act for the firm.',
    answer: OPERATION,
    wrong: [err(IMPLIED, 'Looked for the authority in the circumstances of the case.', 'The law itself makes a partner the firm’s agent, whatever the parties said or did.', true), notExpress, notRatification],
    rule: 'Where the law itself treats one person as the agent of another, the agency arises by operation of law, and a partner is the agent of the firm for the purposes of its business.',
  },
  {
    id: 'adopted',
    text: 'With no authority, {a} agreed in the name of {p} to buy a generator from {t}. When {p} heard of it, {p} wrote to {t} adopting the purchase, knowing all the facts.',
    answer: RATIFICATION,
    wrong: [{ ...notExpress, key: true, mistake: 'Took the later letter as an appointment made in advance.', why: 'The letter came after the act and adopted it.' }, notEstoppel, notNecessity],
    rule: 'Sections 196 and 197: {p} elected to adopt an act done on {p}’s behalf without authority, with the same effects as if it had been authorised.',
  },
];

export const TYPE_KEY: Record<string, string> = {
  written: 'Express agency',
  spoken: 'Express agency',
  shop: 'Implied agency',
  'held-out': 'Agency by estoppel',
  landslide: 'Agency by necessity',
  partner: 'Agency by operation of law',
  adopted: 'Agency by ratification',
};

export const mcqAgencyTypeTemplate = bankMcq({
  id: 'L10.mcq-agency-type',
  conceptId: 'c2',
  difficulty: 'easy',
  ask: 'How did the agency arise?',
  scenarios: TYPE_BANK,
  key: TYPE_KEY,
  hints: ['Were words of appointment used, or must the authority be inferred?', 'Was the authority given before the act, supplied by an emergency, a false impression or later approval, or given by the law itself?'],
  version: 2,
});

// ---------------------------------------------------------------- c2: emergency and estoppel

export const EMERGENCY_BANK: McqScenario[] = [
  {
    id: 'flood',
    text: '{p} sent bags of sugar to {a} to hold for sale at a fixed price. A flood reached the godown and {p}’s telephone lines were down for days. {a} sold the bags to {t} below the fixed price, as a person of ordinary prudence would have done with goods of that person’s own.',
    answer: 'Bound: an agent may act in an emergency to protect the principal from loss',
    wrong: [
      err('Not bound: the agent went below the fixed price', 'Applied the ordinary limit of authority in an emergency.', 'Section 189 widens the authority in an emergency.', true),
      err('Not bound: an agent can never act without instructions', 'Overlooked agency by necessity.', 'Section 189 exists for exactly this case.'),
      err('Not bound: only the owner may sell goods', 'Forgot that the sale was made as agent.', 'An agent’s sale within authority counts as the principal’s.'),
    ],
    rule: 'Section 189: there was a real emergency, {p} could not be reached, and {a} acted as a prudent person would to protect {p} from loss.',
  },
  {
    id: 'no-emergency',
    text: '{p} sent bags of sugar to {a} to hold for sale at a fixed price. {t}, who knew of the fixed price, offered a little less for a quick sale. There was no danger to the sugar, and {a} could have telephoned {p} but did not. {a} sold to {t} at the lower price.',
    answer: 'Not bound: there was no emergency, so the sale is beyond authority',
    wrong: [
      err('Bound: an agent may always act for what seems best', 'Treated convenience as an emergency.', 'Section 189 needs an emergency and a danger of loss.', true),
      err('Bound: the third person dealt in good faith', 'Thought the buyer’s good faith creates authority.', '{t} knew of the fixed price, so nothing {p} said or did led {t} to believe the lower price was authorised.'),
      err('Bound: any fall in price is an emergency', 'Stretched the idea of emergency.', 'A wish for a quick sale is not a danger to the goods.'),
    ],
    rule: 'Section 189 applies only in an emergency, and here the goods were safe and {p} could be reached, so the sale below the fixed price lacks authority.',
  },
  {
    id: 'private-floor',
    text: '{p} sent rolls of silk to {a} to sell, with a private instruction not to go below a set price. {t}, who knew nothing of the instruction, agreed a lower price with {a}.',
    answer: 'Bound: the third person knew nothing of the private limit',
    wrong: [
      err('Not bound: the agent went below the set price', 'Forgot that the third person did not know of the limit.', 'Section 237 looks at what {t} was led to believe, and {t} knew of no limit.', true),
      err('Not bound: there was no emergency', 'Looked only at Section 189.', 'The question is what {t} was led to believe, not whether there was an emergency.'),
      err('Not bound: every sale needs the principal’s approval', 'Added a requirement.', 'A sale by an agent needs no separate approval.'),
    ],
    rule: 'Section 237: a limit kept private does not bind a third person who knows nothing of it, so {p} is bound by the sale to {t} and may look to {a} for the loss.',
  },
  {
    id: 'estoppel-bound',
    text: '{p} had let {a} sign orders with {t} as if {a} were {p}’s buying agent, and had paid the bills without comment. In fact {a} had been told privately not to place orders. {a} placed one more order with {t}, who knew nothing of the private instruction.',
    answer: 'Bound: the principal’s conduct led the third person to believe in the authority',
    wrong: [
      err('Not bound: the private instruction took the authority away', 'Forgot that the third person did not know of it.', 'Section 237 looks at what {p} led {t} to believe.', true),
      err('Not bound: an agent’s authority must be in writing', 'Assumed writing is needed.', 'Section 187 needs no writing, and Section 237 needs only words or conduct.'),
      err('Not bound: the bills were paid only by mistake', 'Added a fact that is not there.', 'The bills were paid without comment.'),
    ],
    rule: 'Section 237: by paying earlier bills {p} induced {t} to believe the orders were within the authority of {a}, so {p} is bound.',
  },
  {
    id: 'estoppel-knew',
    text: '{a} told {t} that {a} could buy for {p}. {t} had been told by {p} the week before that {a} had no authority at all. {t} still sold goods on credit to {a} in the name of {p}.',
    answer: 'Not bound: the third person knew there was no authority',
    wrong: [
      err('Bound: the agent claimed to have authority', 'Thought the agent’s own claim binds the principal.', 'Section 237 needs the principal’s words or conduct to induce the belief.', true),
      err('Bound: a seller may rely on anything an agent says', 'Ignored what {t} had been told.', 'A person who knows there is no authority cannot rely on it.'),
      err('Bound: the goods were sold in the name of {p}', 'Treated using a name as giving authority.', 'Using a name gives no authority by itself.'),
    ],
    rule: 'Section 237 needs a belief induced by the principal, and {p} had told {t} the opposite, so {p} is not bound.',
  },
];

export const EMERGENCY_KEY: Record<string, string> = {
  flood: 'Bound',
  'no-emergency': 'Not bound',
  'private-floor': 'Bound',
  'estoppel-bound': 'Bound',
  'estoppel-knew': 'Not bound',
};

export const mcqEmergencyTemplate = bankMcq({
  id: 'L10.mcq-emergency-estoppel',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Is the principal bound by what the agent did?',
  scenarios: EMERGENCY_BANK,
  key: EMERGENCY_KEY,
  hints: ['Was there a real emergency that threatened loss?', 'Did the principal’s own words or conduct create the third person’s belief?'],
  version: 2,
});

// ---------------------------------------------------------------- c3: ratification

export const RATIFY_BANK: McqScenario[] = [
  {
    id: 'conduct',
    text: 'Without authority, {a} bought a lathe from {t} in the name of {p}. {p} learned all the facts, installed the lathe and paid {t} the first instalment of the price.',
    answer: 'Valid: ratification may be implied in conduct',
    wrong: [
      err('Not valid: ratification must be expressed in words', 'Forgot implied ratification.', 'Section 197 allows ratification in conduct.', true),
      err('Not valid: an act done without authority can never be adopted', 'Ignored Section 196.', 'Section 196 gives the choice to ratify or disown.'),
      err('Not valid: no letter of approval was sent to the seller', 'Thought ratification needs a separate letter.', 'Paying {t} knowingly showed the adoption to {t} by conduct.'),
    ],
    rule: 'Section 197: {p}, knowing the facts, took the benefit of the purchase and paid {t}, which is ratification by conduct, made known to {t}.',
  },
  {
    id: 'defective',
    text: 'Without authority, {a} agreed in the name of {p} to sell {p}’s land to {t}. {a} told {p} the price would be paid in cash at once, hiding that it was payable over ten years. Believing this, {p} approved the sale in writing.',
    answer: 'Not valid: the principal’s knowledge of the facts was materially defective',
    wrong: [
      err('Valid: the approval was in writing', 'Looked at the form of the ratification, not the knowledge behind it.', 'Section 198 turns on knowledge of the facts.', true),
      err('Valid: ratification cures every defect in the sale', 'Thought ratification needs no knowledge.', 'A ratification made on materially defective knowledge is not valid.'),
      err('Valid: the buyer did nothing wrong', 'Looked only at the buyer’s conduct.', 'What matters is what {p} knew when approving.'),
    ],
    rule: 'Section 198: no valid ratification can be made by a person whose knowledge of the facts is materially defective, and the terms of payment were material.',
  },
  {
    id: 'part',
    text: 'Without authority, {a} bought a machine and its spare parts from {t} for {p} in one transaction. {p}, knowing all the facts, kept the machine and told {t} that the spare parts were refused.',
    answer: 'Whole transaction ratified: ratifying part ratifies the whole',
    wrong: [
      err('Machine only ratified: a principal may adopt what is useful', 'Thought a transaction can be ratified in part.', 'Section 199 extends ratification to the whole transaction.', true),
      err('Nothing ratified: a refusal of any part cancels everything', 'Reversed the rule in Section 199.', 'Keeping the machine knowingly is a ratification, and it carries the rest.'),
      err('Spare parts only ratified: they were refused too late', 'Confused the two parts of the deal.', '{p} kept the machine; the refusal concerned the parts.'),
    ],
    rule: 'Section 199: a person ratifying an unauthorised act ratifies the whole of the transaction of which it formed a part, so {p} cannot refuse the spare parts.',
  },
  {
    id: 'third-right',
    text: '{t} held a dealership from {p} that either side could end on sixty days’ notice. With no authority, {a} sent {t} a notice ending it. After the sixty days, {p} claimed to adopt the notice so that the dealership had ended on the sixtieth day, and {t} objected.',
    answer: 'Not valid against the third person: ratification cannot end a right of that person',
    wrong: [
      err('Valid: ratification works as if the notice had been authorised', 'Applied Section 196 without its limit.', 'Section 200 limits the effect of ratification.', true),
      err('Valid: a principal may always end a dealership', 'Thought the power to end the dealership cures the defective notice.', '{p} could give a fresh notice, but cannot backdate one.'),
      err('Valid: the sixty days had passed by the time of ratification', 'Treated the passing of time as helping the principal.', 'The passing of time is what makes the later ratification hurt {t}.'),
    ],
    rule: 'Section 200: an unauthorised act which, if authorised, would end a right or interest of a third person cannot be given that effect by ratification.',
  },
  {
    id: 'forged',
    text: '{a} forged the signature of {p} on a promissory note in favour of {t}. When {t} asked for payment, {p}, knowing all the facts and wishing to save {a} from prosecution, told {t} that the signature would be accepted.',
    answer: 'Not valid: an illegal act cannot be ratified',
    wrong: [
      err('Valid: ratification may be expressed in words', 'Looked only at the form of the ratification.', 'The act itself must be valid, and a forgery is a criminal offence.', true),
      err('Valid: the principal knew all the facts', 'Stopped at Section 198.', 'Knowledge is only one of the essentials; the act must also be valid.'),
      err('Valid: the third person relied on the statement', 'Looked at the third person’s position.', 'Reliance does not make a forgery good.'),
    ],
    rule: 'The act to be ratified must be valid; an act that is void or illegal, such as a forgery, cannot be ratified.',
  },
  {
    id: 'own-account',
    text: '{a} bought a van from {t} for {a}’s own use, in {a}’s own name, and said nothing about anyone else. Finding it too small, {a} asked {p} to take it over, and {p} told {t} that {p} ratified the purchase.',
    answer: 'Not valid as a ratification: the act was not done on behalf of the principal',
    wrong: [
      err('Valid: any person may adopt any contract', 'Ignored the words “on behalf of another”.', 'Section 196 covers acts done on behalf of the person ratifying.', true),
      err('Valid: the seller did not object', 'Thought the seller’s silence supplies the authority.', 'The defect lies in how {a} acted, not in the seller’s view.'),
      err('Valid: the van was of use to the principal', 'Looked at the benefit and not at the capacity in which {a} acted.', 'Benefit does not turn a purchase for oneself into one for another.'),
    ],
    rule: 'Section 196 lets a person ratify acts done on that person’s behalf, and {a} bought on {a}’s own account, so there is nothing for {p} to ratify; a new contract would be needed.',
  },
];

export const RATIFY_KEY: Record<string, string> = {
  conduct: 'Valid',
  defective: 'Not valid',
  part: 'Whole transaction ratified',
  'third-right': 'Not valid against the third person',
  'own-account': 'Not valid as a ratification',
  forged: 'Not valid: an illegal act',
};

export const mcqRatificationTemplate = bankMcq({
  id: 'L10.mcq-ratification',
  conceptId: 'c3',
  difficulty: 'medium',
  ask: 'What is the position on ratification?',
  scenarios: RATIFY_BANK,
  key: RATIFY_KEY,
  hints: ['Was the act done on behalf of this person, did this person know the material facts, and is the act itself valid?', 'Does the ratification reach the whole deal, and would it hurt a third person?'],
  version: 2,
});

// ---------------------------------------------------------------- c4: status of the person brought in

export const SUB_PROPER = 'A sub-agent properly appointed';
export const SUB_IMPROPER = 'A sub-agent appointed without authority';
export const SUBSTITUTED = 'A substituted agent';
export const CO_AGENT = 'A co-agent appointed by the principal';

const asCoAgent = err(CO_AGENT, 'Thought anyone helping in the agency is appointed by the principal.', 'The principal took no part in appointing this person.');

export const STATUS_BANK: McqScenario[] = [
  {
    id: 'port',
    text: '{p} engaged {a} to clear a consignment through a distant port. By the custom of the trade a clearing agent uses a local firm at such a port, so {a} engaged {s}, who took instructions from {a} and was paid by {a}.',
    answer: SUB_PROPER,
    wrong: [err(SUBSTITUTED, 'Took the person brought in as the principal’s own agent.', '{s} is under the control of {a}, which marks a sub-agent.', true), err(SUB_IMPROPER, 'Overlooked the custom of the trade.', 'Section 190 allows a sub-agent where the custom of the trade allows it.'), asCoAgent],
    rule: 'Sections 190 and 191: {s} is employed by and under the control of {a}, and the custom of the trade allows the appointment.',
  },
  {
    id: 'named-broker',
    text: '{p} told {a} to name a local property broker to sell {p}’s warehouse. {a} named {s}, who then dealt directly with {p} and took instructions from {p}.',
    answer: SUBSTITUTED,
    wrong: [err(SUB_PROPER, 'Called everyone an agent brings in a sub-agent.', '{a} named {s} under authority from {p}, and {s} is not under the control of {a}.', true), err(SUB_IMPROPER, 'Missed the authority to name a broker.', '{p} told {a} to name one.'), asCoAgent],
    rule: 'Section 194: a person named under the principal’s authority to act for the principal is an agent of the principal, not a sub-agent.',
  },
  {
    id: 'personal-skill',
    text: '{p} chose {a}, a well-known art dealer, to value a collection, and {a} promised to do the work personally. Without telling {p}, {a} passed the work to {s}. There is no trade custom allowing this and the work did not call for anyone else.',
    answer: SUB_IMPROPER,
    wrong: [err(SUB_PROPER, 'Ignored the promise to do the work personally.', 'Section 190 bars delegation here: no custom allows it and the work does not need it.', true), err(SUBSTITUTED, 'Treated the handover as a substitution.', '{p} gave no authority to name anyone.'), asCoAgent],
    rule: 'Sections 190 and 193: {a} undertook personal performance and neither exception applies, so {s} is employed without authority.',
  },
  {
    id: 'branch',
    text: '{p} appointed {a} to collect debts in many towns, knowing that {a} could not visit each one. In one distant town {a} engaged {s} to collect on the instructions of {a}, and paid {s} out of {a}’s own commission.',
    answer: SUB_PROPER,
    wrong: [err(SUB_IMPROPER, 'Overlooked what the nature of the agency needs.', 'Section 190 allows a sub-agent where the nature of the agency requires one.', true), err(SUBSTITUTED, 'Treated help on the ground as a substitution.', '{s} works under the control of {a}.'), asCoAgent],
    rule: 'Sections 190 and 191: the nature of the agency requires help, and {s} acts under the control of {a}.',
  },
];

export const STATUS_KEY: Record<string, string> = {
  port: 'A sub-agent properly appointed',
  'named-broker': 'A substituted agent',
  'personal-skill': 'A sub-agent appointed without authority',
  branch: 'A sub-agent properly appointed',
};

export const mcqStatusTemplate = bankMcq({
  id: 'L10.mcq-sub-or-substituted',
  conceptId: 'c4',
  difficulty: 'easy',
  ask: 'What is the status of the person the agent brought in?',
  scenarios: STATUS_BANK,
  key: STATUS_KEY,
  hints: ['Whose control is that person under?', 'Did the principal, the custom of the trade or the nature of the agency allow the step?'],
});

// ---------------------------------------------------------------- c4: who answers to the principal

const AGENT_ONLY = 'Only from {a}';
const HELPER_ONLY = 'Only from {s}';
const EITHER = 'From either {a} or {s}';
const NEITHER = 'From neither of them';

export const LIABILITY_BANK: McqScenario[] = [
  {
    id: 'proper-negligent',
    text: 'With the authority of {p}, {a} appointed {s} as a sub-agent to sell goods of {p}. {s} negligently sold on credit to a buyer who could not pay, and {p} lost money.',
    answer: AGENT_ONLY,
    wrong: [
      err(HELPER_ONLY, 'Sent the principal after the person at fault.', 'A properly appointed sub-agent does not answer to the principal for negligence.', true),
      err(EITHER, 'Thought the fraud rule covers negligence.', 'Section 192 makes the sub-agent answer to the principal only for fraud or wilful wrong.'),
      err(NEITHER, 'Thought a proper appointment frees the agent.', 'Section 192 keeps the agent responsible for the sub-agent’s acts.'),
    ],
    rule: 'Section 192: the agent is responsible to the principal for the sub-agent’s acts; the sub-agent answers to the principal only in cases of fraud or wilful wrong.',
  },
  {
    id: 'proper-fraud',
    text: 'With the authority of {p}, {a} appointed {s} as a sub-agent to collect rent for {p}. {s} collected the rent, forged a receipt and kept the money.',
    answer: EITHER,
    wrong: [
      err(AGENT_ONLY, 'Applied the negligence rule to a fraud.', 'Section 192 makes the sub-agent answer to the principal for fraud or wilful wrong.', true),
      err(HELPER_ONLY, 'Thought the sub-agent’s fraud frees the agent.', 'The agent remains responsible to the principal for the sub-agent’s acts.'),
      err(NEITHER, 'Thought a fraud falls outside the agency altogether.', 'Both are answerable under Section 192.'),
    ],
    rule: 'Section 192: the agent is responsible to the principal for the sub-agent’s acts, and the sub-agent also answers to the principal in cases of fraud or wilful wrong.',
  },
  {
    id: 'improper',
    text: 'Although {a} had promised to do the work personally, {a} handed it to {s} without any authority from {p}, and no trade custom allowed this. {s} carelessly lost goods of {p}.',
    answer: AGENT_ONLY,
    wrong: [
      err(EITHER, 'Thought the person at fault must also answer to the principal.', 'Section 193 says that person is not responsible to the principal.', true),
      err(HELPER_ONLY, 'Treated {s} as the principal’s agent.', '{p} never appointed {s} or authorised anyone to do so.'),
      err(NEITHER, 'Thought an unauthorised handover leaves no one answerable.', 'Section 193 makes the agent responsible to the principal.'),
    ],
    rule: 'Section 193: the agent stands as principal towards a person employed without authority and is responsible to the principal; that person is not responsible to the principal.',
  },
  {
    id: 'substituted-careful',
    text: '{p} authorised {a} to name a valuer to act for {p}. After careful enquiry {a} named {s}, who had a good name in the trade. {s} later valued the property carelessly, and {p} lost money.',
    answer: HELPER_ONLY,
    wrong: [
      err(AGENT_ONLY, 'Applied the sub-agent rule to a substituted agent.', 'Section 195 relieves an agent who chose with ordinary prudence.', true),
      err(EITHER, 'Thought the agent always answers for the person named.', 'The agent’s duty is care in choosing, and {a} took that care.'),
      err(NEITHER, 'Thought no one answers once the agent is relieved.', '{s} is the principal’s own agent and answers for negligence.'),
    ],
    rule: 'Sections 194 and 195: {s} is an agent of {p}, and {a}, having used ordinary prudence in choosing, is not responsible for the negligence of {s}.',
  },
  {
    id: 'substituted-careless',
    text: '{p} authorised {a} to name a valuer to act for {p}. Without any enquiry {a} named {s}, whose poor record any prudent person would have found. {s} valued the property carelessly, and {p} lost money.',
    answer: EITHER,
    wrong: [
      err(HELPER_ONLY, 'Forgot the agent’s duty of care in choosing.', 'Section 195 relieves the agent only if ordinary prudence was used.', true),
      err(AGENT_ONLY, 'Thought a substituted agent does not answer to the principal.', '{s} is the principal’s own agent under Section 194.'),
      err(NEITHER, 'Thought the authority to name someone ends all liability.', 'The authority did not excuse a careless choice or careless work.'),
    ],
    rule: 'Section 194 makes {s} the agent of {p}, answerable for negligence; Section 195 relieves {a} only if ordinary prudence was used in choosing, which it was not.',
  },
];

export const LIABILITY_KEY: Record<string, string> = {
  'proper-negligent': 'Only from {a}',
  'proper-fraud': 'From either {a} or {s}',
  improper: 'Only from {a}',
  'substituted-careful': 'Only from {s}',
  'substituted-careless': 'From either {a} or {s}',
};

export const mcqLiabilityTemplate = bankMcq({
  id: 'L10.mcq-delegate-liability',
  conceptId: 'c4',
  difficulty: 'complex',
  ask: 'From whom can the principal recover the loss?',
  scenarios: LIABILITY_BANK,
  key: LIABILITY_KEY,
  hints: ['First decide: proper sub-agent, sub-agent without authority, or substituted agent.', 'Then ask whether the wrong was negligence or fraud, and how carefully the person was chosen.'],
});

// ---------------------------------------------------------------- c5: which duty

export const D_DIRECTIONS = 'To follow the principal’s directions (Section 211)';
export const D_SKILL = 'To use skill and diligence (Section 212)';
export const D_ACCOUNTS = 'To render proper accounts (Section 213)';
export const D_COMMUNICATE = 'To communicate in a difficulty (Section 214)';
export const D_OWN = 'Not to deal on the agent’s own account without consent (Section 215)';
export const D_PAY = 'To pay over sums received (Section 218)';

const off = (value: string, mistake: string, why: string, key?: true) => err(value, mistake, why, key);

export const DUTY_BANK: McqScenario[] = [
  {
    id: 'credit',
    text: '{p} told {a} in clear words to sell only for cash. {a} sold the goods to {t} on three months’ credit, and {t} never paid.',
    answer: D_DIRECTIONS,
    wrong: [off(D_SKILL, 'Treated plain disobedience as a lack of skill.', 'The fault is going against a clear direction.', true), off(D_ACCOUNTS, 'Looked at the unpaid money rather than the instruction.', 'No accounts were asked for or refused.'), off(D_PAY, 'Looked for money the agent kept.', '{a} received nothing to pay over.')],
    rule: 'Section 211: an agent must follow the principal’s directions and must make good any loss caused by departing from them.',
  },
  {
    id: 'storage',
    text: '{a}, a grain agent, stored rice for {p} in a shed with a leaking roof, without making the checks every grain agent makes. The rice was spoiled.',
    answer: D_SKILL,
    wrong: [off(D_DIRECTIONS, 'Looked for a direction that was not given.', '{p} gave no direction about storage.', true), off(D_COMMUNICATE, 'Thought the agent should have asked first.', 'There was no difficulty; the checks were routine.'), off(D_OWN, 'Saw a private dealing that is not there.', '{a} made no deal on {a}’s own account.')],
    rule: 'Section 212: an agent must use the skill generally possessed by persons in similar business, and reasonable diligence.',
  },
  {
    id: 'statement',
    text: '{p} asked {a} several times for a statement of the sales made during the year. {a} kept putting {p} off and gave nothing.',
    answer: D_ACCOUNTS,
    wrong: [off(D_PAY, 'Thought the request was for money.', '{p} asked for a statement, not for payment.', true), off(D_COMMUNICATE, 'Took it as a failure to keep in touch in a difficulty.', 'Section 214 is about seeking instructions in a difficulty.'), off(D_SKILL, 'Treated the refusal as a lack of skill.', 'The fault is refusing a demand for accounts.')],
    rule: 'Section 213: an agent must render proper accounts to the principal on demand.',
  },
  {
    id: 'market-fall',
    text: 'Prices in the market collapsed while {a} was selling for {p}. {p} was easy to reach by telephone, but {a} made no attempt to call and carried on as if nothing had changed.',
    answer: D_COMMUNICATE,
    wrong: [off(D_DIRECTIONS, 'Looked for a direction that was broken.', 'The fault is not asking for instructions in a difficulty.', true), off(D_ACCOUNTS, 'Thought the principal needed a statement.', 'Nobody asked for accounts.'), off(D_OWN, 'Saw a private dealing that is not there.', '{a} was selling for {p}, not on {a}’s own account.')],
    rule: 'Section 214: in cases of difficulty an agent must use all reasonable diligence in communicating with the principal and seeking instructions.',
  },
  {
    id: 'own-plot',
    text: '{p} asked {a} to find a plot for {p} to buy. Without telling {p}, {a} sold {p} a plot that {a} personally owned, through a friend, at a price {p} would not have paid had the facts been known.',
    answer: D_OWN,
    wrong: [off(D_DIRECTIONS, 'Stopped at the instruction to find a plot.', 'The real fault is the secret dealing on the agent’s own account.', true), off(D_SKILL, 'Treated it as a poor bargain.', 'The agent knew exactly what was being done.'), off(D_ACCOUNTS, 'Looked for a demand for accounts.', 'None was made.')],
    rule: 'Section 215: an agent may not deal on the agent’s own account in the business of the agency without first obtaining consent after disclosing all material circumstances.',
  },
  {
    id: 'rent',
    text: '{a} collected a year’s rent for {p} from {t}. {a} is owed nothing by {p}, but has not handed over any of the money, though the accounts are complete and agreed.',
    answer: D_PAY,
    wrong: [off(D_ACCOUNTS, 'Thought the problem is with the accounts.', 'The accounts are complete and agreed.', true), off(D_OWN, 'Called keeping the money a dealing on the agent’s own account.', 'No transaction was made on the agent’s own account in the business.'), off(D_SKILL, 'Treated it as a lack of skill.', 'The fault is not paying over.')],
    rule: 'Section 218: subject to the deductions in Section 217, an agent must pay the principal all sums received on the principal’s account; {a} has nothing to deduct.',
  },
];

export const DUTY_KEY: Record<string, string> = {
  credit: 'To follow the principal’s directions',
  storage: 'To use skill and diligence',
  statement: 'To render proper accounts',
  'market-fall': 'To communicate in a difficulty',
  'own-plot': 'Not to deal on the agent’s own account',
  rent: 'To pay over sums received',
};

export const mcqDutyTemplate = bankMcq({
  id: 'L10.mcq-agent-duty',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'Which duty of the agent is mainly in issue?',
  scenarios: DUTY_BANK,
  key: DUTY_KEY,
  hints: ['Name exactly what the agent did or failed to do.', 'Sections 211 to 218 each cover one duty.'],
});

// ---------------------------------------------------------------- c6: which right

export const R_RETAINER = 'Right of retainer (Section 217)';
export const R_LIEN = 'Lien on the principal’s property (Section 221)';
export const R_INDEMNITY = 'Indemnity for lawful acts (Section 222)';
export const R_GOOD_FAITH = 'Indemnity for acts done in good faith (Section 223)';
export const R_INJURY = 'Compensation for injury from the principal’s neglect (Section 225)';

export const RIGHT_BANK: McqScenario[] = [
  {
    id: 'deduct',
    text: '{a} collected sale proceeds for {p} from {t}. Before sending the money on, {a} took out the agreed commission and the freight {a} had properly paid.',
    answer: R_RETAINER,
    wrong: [off(R_LIEN, 'Confused keeping money received with holding property.', 'A deduction from sums received is a retainer.', true), off(R_INDEMNITY, 'Looked for a claim against the principal.', '{a} simply deducted the sums.'), off(R_INJURY, 'Saw an injury that is not there.', 'No one was hurt.')],
    rule: 'Section 217: an agent may retain out of sums received in the business of the agency the advances, expenses properly incurred and remuneration due.',
  },
  {
    id: 'hold',
    text: '{p} has not paid {a} the commission due for selling a consignment. The unsold part of the goods and the shipping papers are still with {a}, who refuses to give them up until paid.',
    answer: R_LIEN,
    wrong: [off(R_RETAINER, 'Confused holding goods with deducting from money.', 'Retainer concerns sums received; here the agent holds goods and papers.', true), off(R_INDEMNITY, 'Thought it is a claim for loss.', '{a} is holding property for commission due.'), off(R_GOOD_FAITH, 'Looked for an injury to a third person.', 'No third person is involved.')],
    rule: 'Section 221: unless the contract says otherwise, an agent may retain the principal’s goods, papers and other property received, until the commission, disbursements and services due in respect of them are paid or accounted for.',
  },
  {
    id: 'market-charge',
    text: 'On {p}’s instructions {a} bought goods on a commodity market, and {p} then refused to take them. Under the lawful rules of that market {a} had to pay {t} the difference. {a} claims the sum from {p}.',
    answer: R_INDEMNITY,
    wrong: [off(R_GOOD_FAITH, 'Picked the section for an injury to a third person’s rights.', 'The act was lawful and injured nobody’s rights.', true), off(R_LIEN, 'Looked for property in the agent’s hands.', '{a} is claiming a sum paid.'), off(R_RETAINER, 'Looked for sums received.', '{a} received nothing from which to deduct.')],
    rule: 'Section 222: the employer of an agent must indemnify the agent against the consequences of all lawful acts done in exercise of the authority conferred.',
  },
  {
    id: 'wrong-owner',
    text: '{p} told {a} to sell a tractor, saying it was {p}’s own. In good faith {a} sold it. It really belonged to {t}, who obtained damages from {a}. {a} claims them from {p}.',
    answer: R_GOOD_FAITH,
    wrong: [off(R_INDEMNITY, 'Picked the section for lawful acts.', 'Selling another’s tractor injured the rights of {t}; Section 223 covers an act done in good faith.', true), off(R_INJURY, 'Took the money claim as a personal injury.', 'Section 225 is about injury caused by neglect or want of skill.'), off(R_LIEN, 'Looked for property in the agent’s hands.', 'The tractor has gone.')],
    rule: 'Section 223: where a person employs an agent to do an act and the agent does it in good faith, the employer must indemnify the agent, though the act injures the rights of third persons.',
  },
  {
    id: 'scaffold',
    text: '{p} sent {a} to inspect a warehouse and supplied a ladder that {p} knew to be broken, without any warning. The ladder gave way and {a} was badly hurt.',
    answer: R_INJURY,
    wrong: [off(R_INDEMNITY, 'Treated the injury as a consequence of a lawful act.', 'Section 225 speaks directly to injury from the principal’s neglect.', true), off(R_GOOD_FAITH, 'Looked for an injury to a third person’s rights.', 'The injury is to the agent.'), off(R_RETAINER, 'Looked for sums received.', 'There are none.')],
    rule: 'Section 225: the principal must compensate the agent for injury caused to the agent by the principal’s neglect or want of skill.',
  },
];

export const RIGHT_KEY: Record<string, string> = {
  deduct: 'Right of retainer',
  hold: 'Lien on the principal’s property',
  'market-charge': 'Indemnity for lawful acts',
  'wrong-owner': 'Indemnity for acts done in good faith',
  scaffold: 'Compensation for injury',
};

export const mcqRightTemplate = bankMcq({
  id: 'L10.mcq-agent-right',
  conceptId: 'c6',
  difficulty: 'easy',
  ask: 'Which right is the agent relying on?',
  scenarios: RIGHT_BANK,
  key: RIGHT_KEY,
  hints: ['Is the agent deducting money, holding property or claiming a sum?', 'If it is a claim, was the act lawful, or done in good faith, or was the agent hurt?'],
});

// ---------------------------------------------------------------- c7: how far the principal is bound

const WHOLLY = 'Wholly bound';
const IN_PART = 'Bound only for the part within authority';
const NOT_AT_ALL = 'Not bound at all';
const IF_UNPAID = 'Bound only if the agent cannot pay';

export const BOUND_BANK: McqScenario[] = [
  {
    id: 'within',
    text: '{p} authorised {a} to buy up to 500 bags of cement. {a} bought 400 bags from {t} in the name of {p}.',
    answer: WHOLLY,
    wrong: [
      err(IF_UNPAID, 'Thought the agent is liable first.', 'Under Section 226 the contract is the principal’s own.', true),
      err(IN_PART, 'Saw an excess that is not there.', '400 bags is within the limit.'),
      err(NOT_AT_ALL, 'Thought the principal must sign personally.', 'A contract through an agent binds as if the principal made it.'),
    ],
    rule: 'Section 226: a contract made through an agent within authority has the same legal consequences as if the principal had made it in person.',
  },
  {
    id: 'separable',
    text: '{p} authorised {a} to buy 200 chairs. From {t}, {a} bought the 200 chairs and also 50 tables, each at its own stated price.',
    answer: IN_PART,
    wrong: [
      err(WHOLLY, 'Thought an agent’s whole deal binds the principal.', 'Section 227 cuts off the separable excess.', true),
      err(NOT_AT_ALL, 'Applied the rule for an inseparable excess.', 'The chairs and tables are priced apart and can be separated.'),
      err(IF_UNPAID, 'Made the principal’s liability depend on the agent.', 'The Act has no such condition.'),
    ],
    rule: 'Section 227: when the part within authority can be separated from the part beyond it, only the part within authority binds, as between agent and principal.',
  },
  {
    id: 'inseparable',
    text: '{p} authorised {a} to buy 200 chairs. From {t}, {a} bought 200 chairs and 50 tables together for one lump sum, with no separate prices.',
    answer: NOT_AT_ALL,
    wrong: [
      err(IN_PART, 'Applied the separable rule.', 'With one lump sum the excess cannot be separated.', true),
      err(WHOLLY, 'Thought an agent’s whole deal binds the principal.', 'Section 228 lets the principal refuse an inseparable excess.'),
      err(IF_UNPAID, 'Made the principal’s liability depend on the agent.', 'The Act has no such condition.'),
    ],
    rule: 'Section 228: where what is beyond the authority cannot be separated from what is within it, the principal is not bound to recognise the transaction.',
  },
  {
    id: 'pretender',
    text: '{a} told {t} that {a} was the agent of {p}, which was untrue. {p} had never met {a} and had said and done nothing about it. {a} bought goods from {t} in the name of {p}, and {p} refuses to ratify.',
    answer: NOT_AT_ALL,
    wrong: [
      err(WHOLLY, 'Thought a claim of agency is enough.', 'Authority comes from the principal, not from the agent’s claim.', true),
      err(IN_PART, 'Tried to split a deal with no authority at all.', 'No part of it was within any authority.'),
      err(IF_UNPAID, 'Made the principal stand behind the pretender.', 'Section 235 makes the pretender liable to the third person.'),
    ],
    rule: 'No authority, no conduct by {p} and no ratification mean {p} is not bound; Section 235 makes {a} liable to compensate {t}.',
  },
];

export const BOUND_KEY: Record<string, string> = {
  within: 'Wholly bound',
  separable: 'Bound only for the part within authority',
  inseparable: 'Not bound at all',
  pretender: 'Not bound at all',
};

export const mcqBoundTemplate = bankMcq({
  id: 'L10.mcq-principal-bound',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'How far is the principal bound?',
  scenarios: BOUND_BANK,
  key: BOUND_KEY,
  hints: ['Compare what was done with what was authorised.', 'If there is an excess, can it be separated?'],
});

// ---------------------------------------------------------------- c8: undisclosed principal and agent's personal liability

const ONLY_PRINCIPAL = 'Only {p}';
const ONLY_AGENT = 'Only {a}';
const EITHER_OR_BOTH = 'Either {a} or {p}, or both';
const NEITHER_LIABLE = 'Neither of them';

export const UNNAMED_BANK: McqScenario[] = [
  {
    id: 'named',
    text: '{a} told {t}, “I am buying this timber as agent for {p}”, and bought on credit within authority. Nothing in the contract makes {a} personally liable. The price is unpaid.',
    answer: ONLY_PRINCIPAL,
    wrong: [
      err(EITHER_OR_BOTH, 'Applied Section 233 where the agent is not personally liable.', 'The agent named the principal and no exception in Section 230 applies.', true),
      err(ONLY_AGENT, 'Thought the person who signs must pay.', 'Section 230 says an agent is not personally bound by default.'),
      err(NEITHER_LIABLE, 'Thought the use of an agent leaves no one bound.', 'The contract is the principal’s under Section 226.'),
    ],
    rule: 'Section 230: in the absence of a contract to that effect, an agent is not personally bound by contracts made for the principal, and Section 226 binds {p}.',
  },
  {
    id: 'unnamed',
    text: '{a} told {t}, “I am buying for a client whose name I cannot give”, and bought timber on credit within authority from {p}. {t} later learned that {p} was the client. The price is unpaid.',
    answer: EITHER_OR_BOTH,
    wrong: [
      err(ONLY_PRINCIPAL, 'Applied the default rule to an exception.', 'Withholding the name makes {a} personally liable under Section 230.', true),
      err(ONLY_AGENT, 'Thought the principal escapes by staying unnamed.', 'Section 233 keeps the principal liable.'),
      err(NEITHER_LIABLE, 'Thought secrecy spoils the contract.', 'The contract stands.'),
    ],
    rule: 'Section 230 presumes personal liability where the agent does not disclose the name of the principal, and Section 233 lets {t} hold either of them, or both, liable.',
  },
  {
    id: 'abroad',
    text: '{a}, acting within authority, bought spices on credit from {t} in India for {p}, a merchant resident in Dubai, and named {p} to {t}. Nothing was said about personal liability. The price is unpaid.',
    answer: EITHER_OR_BOTH,
    wrong: [
      err(ONLY_PRINCIPAL, 'Thought naming the principal always frees the agent.', 'Section 230 presumes personal liability for goods bought for a merchant resident abroad.', true),
      err(ONLY_AGENT, 'Thought a principal abroad cannot be liable.', 'Section 233 allows {t} to hold the principal too.'),
      err(NEITHER_LIABLE, 'Thought a foreign element defeats the contract.', 'The contract stands.'),
    ],
    rule: 'Section 230 presumes personal liability where an agent buys goods for a merchant resident abroad, and Section 233 lets {t} hold either of them, or both, liable.',
  },
  {
    id: 'cannot-sue',
    text: '{a} bought furniture on credit from {t} for {p}, and named {p} to {t}. By law {p} cannot be sued in any court in India. Nothing was said about personal liability. The price is unpaid.',
    answer: ONLY_AGENT,
    wrong: [
      err(ONLY_PRINCIPAL, 'Thought disclosure always frees the agent.', 'A disclosed principal who cannot be sued is a listed exception in Section 230.', true),
      err(EITHER_OR_BOTH, 'Overlooked that {p} cannot be sued.', 'Section 233 gives a choice, but a principal who cannot be sued is no real choice.'),
      err(NEITHER_LIABLE, 'Thought {t} is left without a remedy.', 'Section 230 gives {t} the agent.'),
    ],
    rule: 'Section 230 presumes personal liability where the principal, though disclosed, cannot be sued, so the only person {t} can sue is {a}.',
  },
  {
    id: 'looked-to-agent',
    text: '{a} bought cloth on credit from {t} without naming {p}. Later {t}, knowing the truth, told {p}, “I will look only to {a} for the price.” Relying on this, {p} paid {a} in full and {a} kept the money.',
    answer: ONLY_AGENT,
    wrong: [
      err(EITHER_OR_BOTH, 'Applied Section 233 and ignored the inducement.', 'Section 234 stops {t} holding {p} liable after inducing that belief.', true),
      err(ONLY_PRINCIPAL, 'Thought payment to the agent changes who owes the seller.', '{a} is personally liable and {t} chose to look to {a}.'),
      err(NEITHER_LIABLE, 'Thought payment by {p} ended the debt.', 'The money never reached {t}.'),
    ],
    rule: 'Section 234: a person who induces the principal to act on the belief that the agent only will be held liable cannot afterwards hold the principal liable.',
  },
];

export const UNNAMED_KEY: Record<string, string> = {
  named: 'Only {p}',
  unnamed: 'Either {a} or {p}, or both',
  abroad: 'Either {a} or {p}, or both',
  'cannot-sue': 'Only {a}',
  'looked-to-agent': 'Only {a}',
};

export const mcqUnnamedTemplate = bankMcq({
  id: 'L10.mcq-who-pays-seller',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: 'Whom can the seller sue for the price?',
  scenarios: UNNAMED_BANK,
  key: UNNAMED_KEY,
  hints: ['Start with the default rule in Section 230, then test the three exceptions.', 'If the agent is personally liable, go to Sections 233 and 234.'],
  version: 2,
});

// ---------------------------------------------------------------- c9: effect of ending the agency

export const ENDING_BANK: McqScenario[] = [
  {
    id: 'interest',
    text: '{a} lent {p} money. To secure repayment {p} gave {a} authority to sell {p}’s rice mill and repay the loan from the price. Before the sale, with the loan unpaid, {p} wrote to {a} revoking the authority. There is no express term about revocation.',
    answer: 'Not effective: the agent has an interest in the subject-matter',
    wrong: [
      err('Effective: a principal may revoke at any time before the authority is used', 'Applied Section 203 without its exception.', 'Section 203 is subject to Section 202.', true),
      err('Effective, but the principal must give reasonable notice', 'Went straight to Section 206.', 'Notice matters only where revocation is allowed.'),
      err('Effective, but the principal must pay compensation', 'Went straight to Section 205.', 'There is no fixed period here, and revocation is not allowed at all.'),
    ],
    rule: 'Section 202: where the agent has an interest in the property that forms the subject-matter of the agency, the agency cannot, without an express contract, be ended to the prejudice of that interest.',
  },
  {
    id: 'before-exercise',
    text: '{p} authorised {a} to buy a used car. The agency had no fixed period and no interest of {a} was involved. Before {a} had contacted any seller, {p} told {a} that the purchase was off.',
    answer: 'Effective: the authority had not yet been exercised',
    wrong: [
      err('Not effective: an agency once made cannot be revoked', 'Forgot the power to revoke.', 'Section 203 allows it before the authority is exercised so as to bind the principal.', true),
      err('Not effective: only a court can end an agency', 'Added a requirement.', 'Section 201 lets the principal revoke.'),
      err('Not effective: revocation must be in writing', 'Added a requirement.', 'Section 207 allows revocation to be expressed or implied.'),
    ],
    rule: 'Section 203: the principal may revoke at any time before the authority has been exercised so as to bind the principal.',
  },
  {
    id: 'implied',
    text: '{p} authorised {a} to sell {p}’s tractor. Before {a} had found a buyer, {p} personally sold the tractor to {t} and told {a} of the sale. {p} never said in words that the agency was over.',
    answer: 'Effective: the conduct of the principal impliedly revoked the authority',
    wrong: [
      err('Not effective: revocation must be expressed in words', 'Forgot implied revocation.', 'Section 207 allows revocation to be implied in conduct.', true),
      err('Not effective: the agency continues until reasonable notice is given', 'Thought lack of notice keeps the agency alive.', 'Section 206 deals with damage; it does not keep the agency alive.'),
      err('Not effective: only a court can end an agency', 'Added a requirement.', 'Section 201 lets the principal revoke.'),
    ],
    rule: 'Section 207: revocation may be implied in the conduct of the principal, and {p} personally did what {a} had been authorised to do.',
  },
  {
    id: 'partly',
    text: '{p} authorised {a} to buy 1,000 bags of wheat. {a} contracted with {t} for 400 bags in the name of {p}. {p} then revoked the authority.',
    answer: 'Effective only for the rest: the 400 bags still bind the principal',
    wrong: [
      err('Effective for all: the principal need not take the 400 bags', 'Treated revocation as working backwards.', 'Section 204 keeps the obligations from acts already done.', true),
      err('Not effective for any: the authority was used, so all 1,000 bags must be bought', 'Read Section 204 too widely.', 'Section 204 protects only acts already done.'),
      err('Effective for all: the third person has no claim once the agency ends', 'Thought revocation ends the contract with the third person.', 'That contract is the principal’s under Section 226.'),
    ],
    rule: 'Section 204: the principal cannot revoke after the authority has been partly exercised, so far as regards acts and obligations arising from acts already done; the remaining 600 bags are not to be bought.',
  },
  {
    id: 'fixed-term',
    text: '{p} appointed {a} as sole selling agent for three years. After one year, with {a} not at fault, {p} ended the agency on reasonable notice.',
    answer: 'Effective, but the principal must compensate the agent',
    wrong: [
      err('Effective, and the principal owes nothing', 'Forgot the fixed period.', 'Section 205 requires compensation for a revocation without sufficient cause.', true),
      err('Not effective: an agency for a fixed period cannot be ended early', 'Confused the power to end with the right to end.', 'The agency ends; the remedy is compensation.'),
      err('Effective, and the agent must compensate the principal', 'Reversed the parties.', 'It was {p} who ended the agency without cause.'),
    ],
    rule: 'Section 205: where an agency is to continue for a period of time, the principal must compensate the agent for a previous revocation without sufficient cause.',
  },
  {
    id: 'no-notice',
    text: '{a} had been the agent of {p} in a town for several years, with no fixed period. One morning, without warning, {p} ended the agency. {a} had just spent money getting ready for the next season’s orders.',
    answer: 'Effective, but the principal must make good the damage from the lack of notice',
    wrong: [
      err('Effective, and the principal owes nothing', 'Forgot the need for notice.', 'Section 206 requires reasonable notice.', true),
      err('Not effective: the agency continues until reasonable notice is given', 'Thought lack of notice keeps the agency alive.', 'Section 206 gives damages.'),
      err('Effective, but the principal must pay compensation for the unexpired period', 'Applied Section 205 with no fixed period.', 'There is no fixed period here.'),
    ],
    rule: 'Section 206: reasonable notice must be given of a revocation or renunciation, otherwise the resulting damage must be made good.',
  },
];

export const ENDING_KEY: Record<string, string> = {
  interest: 'Not effective',
  'before-exercise': 'Effective:',
  implied: 'Effective:',
  partly: 'Effective only for the rest',
  'fixed-term': 'Effective, but the principal must compensate',
  'no-notice': 'Effective, but the principal must make good',
};

export const mcqEndingTemplate = bankMcq({
  id: 'L10.mcq-termination-effect',
  conceptId: 'c9',
  difficulty: 'medium',
  ask: 'What is the effect of the step taken by the principal?',
  scenarios: ENDING_BANK,
  key: ENDING_KEY,
  hints: ['Does the agent have an interest in the subject-matter, and has the authority been used?', 'Was there a fixed period, and was notice given?'],
  version: 2,
});

export const scenarioTemplates: Template[] = [
  mcqCapacityTemplate,
  mcqAgencyTypeTemplate,
  mcqEmergencyTemplate,
  mcqRatificationTemplate,
  mcqStatusTemplate,
  mcqLiabilityTemplate,
  mcqDutyTemplate,
  mcqRightTemplate,
  mcqBoundTemplate,
  mcqUnnamedTemplate,
  mcqEndingTemplate,
];
