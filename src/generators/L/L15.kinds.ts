/**
 * L15 templates on the types of partnership by duration (c5: Sections 7 and 8) and the types of
 * partner (c6).
 */
import type { Template } from '../api';
import { bankMcq, bankTf, err, ONLY_FACTS, type McqScenario, type TfEntry } from './L15.shared';

// ---------------------------------------------------------------- mcq: type of partnership (c5)

const AT_WILL = 'A partnership at will';
const PARTICULAR = 'A particular partnership';
const FIXED = 'A partnership for a fixed period';
const AGREED_END = 'A partnership with an agreed way of ending it, which is not at will';
const GENERAL = 'A general partnership';
const LLP = 'A limited liability partnership';

const typeScenarios: McqScenario[] = [
  {
    id: 'silent',
    text: '{a} and {b} start a business in {goods} as {firm}. Their agreement says how profits are to be shared, but nothing about how long the partnership will last or how it may be ended.',
    answer: AT_WILL,
    wrong: [
      err(PARTICULAR, 'Took a named line of trade for a particular venture.', 'A continuing business in a line of goods is not one adventure or undertaking.', true),
      err(FIXED, 'Assumed a term that the agreement does not state.', 'The agreement states no term.'),
      err(AGREED_END, 'Assumed a way of ending that the agreement does not state.', 'The agreement says nothing on how it may be ended.'),
    ],
    rule: 'Section 7: where the contract makes no provision for the duration of the partnership or for its determination, it is a partnership at will.',
  },
  {
    id: 'term',
    text: '{a} and {b} agree to carry on a business in {goods} as {firm} for five years from 1 April 2026.',
    answer: FIXED,
    wrong: [
      err(AT_WILL, 'Called any business of partners a partnership at will.', 'Section 7 applies only where the duration is not provided for.', true),
      err(PARTICULAR, 'Took a period of time for an undertaking.', 'The agreement fixes a period, not one adventure or undertaking.'),
      err(AGREED_END, 'Took the term for a separate way of ending it.', 'The agreement simply fixes a period.'),
    ],
    rule: 'The contract fixes the duration, so Section 7 does not apply: this is a partnership for a fixed period.',
  },
  {
    id: 'project',
    text: '{a} and {b} agree to act as partners only to complete one contract for repainting a school, for {amt}, and to divide the profit when it is done.',
    answer: PARTICULAR,
    wrong: [
      err(AT_WILL, 'Missed that the agreement ties the partnership to one undertaking.', 'The partnership is for one undertaking, so Section 8 is the fit.', true),
      err(FIXED, 'Took the length of the work for a stated period.', 'No period is stated; the undertaking sets the limit.'),
      err(AGREED_END, 'Took the completion of the work for a term about notice.', 'The partnership is formed for one undertaking.'),
    ],
    rule: 'Section 8: a person may become a partner with another person in particular adventures or undertakings.',
  },
  {
    id: 'season',
    text: '{a} and {b} agree to buy one lot of {goods} together for a single trade fair, sell it there, and divide the profit.',
    answer: PARTICULAR,
    wrong: [
      err(AT_WILL, 'Missed that the agreement ties the partnership to one adventure.', 'The partnership is for one adventure, so Section 8 is the fit.', true),
      err(FIXED, 'Took the dates of the fair for a stated term.', 'No term is stated; the adventure sets the limit.'),
      err(AGREED_END, 'Took the end of the fair for an agreed way of ending the partnership.', 'The partnership is formed for one adventure.'),
    ],
    rule: 'Section 8: a person may become a partner with another person in particular adventures or undertakings.',
  },
  {
    id: 'notice',
    text: '{a} and {b} carry on a business in {goods} as {firm}. Their agreement states no period, but says the partnership shall end only if a partner gives the others six months’ written notice.',
    answer: AGREED_END,
    wrong: [
      err(AT_WILL, 'Looked only at the missing term.', 'Section 7 applies only where the contract provides for neither the duration nor the determination, and here it provides for the determination.', true),
      err(FIXED, 'Took the notice period for a fixed term.', 'Six months is the length of the notice, not of the partnership.'),
      err(PARTICULAR, 'Took a named line of trade for a particular venture.', 'A continuing business is not one adventure or undertaking.'),
    ],
    rule: 'Section 7 needs no provision for duration and none for determination. Here the contract provides for determination, so the partnership is not at will.',
  },
];

const mcqTypeTemplate = bankMcq({
  id: 'L15.mcq-type-of-partnership',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'What type of partnership is this?',
  scenarios: typeScenarios,
  key: { silent: AT_WILL, term: FIXED, project: PARTICULAR, season: PARTICULAR, notice: AGREED_END },
  hints: ['Does the contract fix a period, name one undertaking, or provide a way of ending the partnership?', 'If it does none of these, Section 7 applies.'],
  conventions: [ONLY_FACTS],
  version: 2,
});

// ---------------------------------------------------------------- mcq: extent, expiry and completion (c5)

const WHEN_DONE = 'It is dissolved by the completion of the undertaking.';

const extentScenarios: McqScenario[] = [
  {
    id: 'general',
    text: 'Judged by the extent of the business: {a} and {b} become partners in {firm} to carry on its whole trade in {goods}, and not any one adventure or undertaking.',
    answer: GENERAL,
    wrong: [
      err(PARTICULAR, 'Took a named line of trade for a particular venture.', 'A partnership in the business in general is not one adventure or undertaking.', true),
      err(LLP, 'Mixed up two similar names.', 'A general partnership is different from a limited liability partnership.'),
      err('Co-ownership of a business', 'Took partners for co-owners.', 'They agreed to carry on the business as partners.'),
    ],
    rule: 'By the extent of the business, a partnership constituted with respect to the business in general is a general partnership.',
  },
  {
    id: 'expired',
    text: '{a} and {b} formed {firm} for a fixed period of five years. The period ended last month, and they carry on the business as before, with no new agreement.',
    answer: AT_WILL,
    wrong: [
      err(FIXED, 'Thought the old period runs on.', 'The fixed period has ended, and no new one has been agreed.', true),
      err(PARTICULAR, 'Took a period for an undertaking.', 'The firm was formed for a period, not for one adventure or undertaking.'),
      err(AGREED_END, 'Assumed a way of ending that the facts do not state.', 'No such provision is in the facts.'),
    ],
    rule: 'A partnership entered into for a fixed term and continued after its expiry is treated as having become a partnership at will.',
  },
  {
    id: 'completed',
    text: '{a} and {b} formed a particular partnership to complete one order for {goods}, with no further agreement. The order has now been completed.',
    answer: WHEN_DONE,
    wrong: [
      err('It goes on until a partner gives written notice.', 'Applied the rule for a partnership at will.', 'Subject to agreement, the completion itself ends a particular partnership.', true),
      err('It goes on until all the partners agree to end it.', 'Thought consent is always needed.', 'Subject to agreement, the completion itself ends it.'),
      err('It becomes a general partnership.', 'Thought a venture grows into a general business.', 'Nothing in the facts continues the business.'),
    ],
    rule: 'A partnership constituted for a single adventure or undertaking is, subject to any agreement, dissolved by the completion of that adventure or undertaking.',
  },
];

const mcqExtentTemplate = bankMcq({
  id: 'L15.mcq-extent-and-expiry',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'Which of these states the position of this partnership?',
  scenarios: extentScenarios,
  key: { general: GENERAL, expired: AT_WILL, completed: WHEN_DONE },
  hints: ['Duration and extent are two separate questions: for how long, and for how much of the business?'],
  conventions: [ONLY_FACTS],
});

// ---------------------------------------------------------------- tf: duration (c5)

const durationEntries: TfEntry[] = [
  { id: 'silent', text: 'A partnership whose contract is silent on both its duration and its determination is a partnership at will.', answer: true, reason: 'That is the rule in Section 7.', mistake: 'Thought a partnership must have a term.', why: 'Section 7 deals with the case where none is stated.' },
  { id: 'adventure', text: '{a} may become a partner with {b} for one particular adventure, and carry on a separate business alongside it.', answer: true, reason: 'Section 8 lets a person become a partner with another in particular adventures or undertakings.', mistake: 'Thought a partnership must cover all of a person’s business.', why: 'Section 8 allows a partnership limited to one venture.' },
  { id: 'notice', text: 'A partner in a partnership at will may end it by giving written notice to all the other partners.', answer: true, reason: 'Under Section 43, any partner may dissolve a partnership at will by notice in writing to all the other partners.', mistake: 'Thought all the partners must agree to end it.', why: 'The words "at will" mean that one partner’s will is enough.' },
  { id: 'continued', text: 'A partnership for a fixed period that the partners continue after the period ends is treated as a partnership at will.', answer: true, reason: 'A partnership entered into for a fixed term and continued after its expiry is treated as having become a partnership at will.', mistake: 'Thought the old period runs on.', why: 'No period now applies to the continued firm.' },
  { id: 'general', text: 'A partnership constituted with respect to the business in general, and not for one adventure, is a general partnership.', answer: true, reason: 'By the extent of the business, a partnership is either particular, for one adventure or undertaking, or general.', mistake: 'Thought every partnership is a particular one.', why: 'A general partnership covers the business in general.' },
  { id: 'term', text: '{a} and {b} agree to run {firm} for five years, so theirs is a partnership at will.', answer: false, reason: 'Section 7 applies only where the contract makes no provision for duration or determination, and here it fixes the duration.', mistake: 'Called any partnership a partnership at will.', why: 'A stated term takes it out of Section 7.' },
  { id: 'consent', text: 'A partnership at will can be ended only with the consent of all the partners.', answer: false, reason: 'Under Section 43, a partnership at will may be ended by any partner by notice in writing to all the others.', mistake: 'Thought all the partners must agree to end it.', why: 'The words "at will" mean that one partner’s will is enough.' },
  { id: 'one-deal', text: 'A partnership cannot be formed for a single undertaking.', answer: false, reason: 'Section 8 allows a partnership in particular adventures or undertakings.', mistake: 'Thought a business must be continuing.', why: 'One venture carried on for gain is enough.' },
  { id: 'particular-liability', text: 'The liability of a partner in a particular partnership extends to everything the other partner does in a separate business.', answer: false, reason: 'In a particular partnership, the liability of the partners extends only to that particular adventure or undertaking.', mistake: 'Treated a particular partnership like a general one.', why: 'The partnership reaches only the one venture.' },
  { id: 'llp', text: 'A general partnership is the same thing as a limited liability partnership.', answer: false, reason: 'A general partnership is the kind constituted for the business in general under this Act, and it is different from a limited liability partnership.', mistake: 'Mixed up two similar names.', why: 'A general partner’s liability is unlimited.' },
];

const tfDurationTemplate = bankTf({
  id: 'L15.tf-duration',
  conceptId: 'c5',
  difficulty: 'easy',
  entries: durationEntries,
  key: { silent: true, adventure: true, notice: true, continued: true, general: true, term: false, consent: false, 'one-deal': false, 'particular-liability': false, llp: false },
  hints: ['Sections 7 and 8 turn on what the contract says about duration and about the venture.'],
  version: 2,
});

// ---------------------------------------------------------------- mcq: type of partner (c6)

const ACTIVE = 'An active partner';
const SLEEPING = 'A sleeping partner';
const NOMINAL = 'A nominal partner';
const PROFITS_ONLY = 'A partner in profits only';
const SUB = 'A sub-partner';
const ESTOPPEL = 'A partner by estoppel or holding out';
const INCOMING = 'An incoming partner';
const OUTGOING = 'An outgoing or retiring partner';

const partnerScenarios: McqScenario[] = [
  {
    id: 'active',
    text: '{x} is a partner in {firm}, brought in capital of {amt}, and runs the business every day, dealing with its customers and suppliers.',
    answer: ACTIVE,
    wrong: [
      err(SLEEPING, 'Mixed up the two partners who bring in capital.', 'A sleeping partner takes no part in the business.', true),
      err(NOMINAL, 'Took a real partner for one who only lends a name.', '{x} brought in capital and works in the business.'),
      err(SUB, 'Took a partner of the firm for a partner of a partner.', '{x} is a partner in the firm itself.'),
    ],
    rule: 'An active partner shares in the business and takes part in running it.',
  },
  {
    id: 'sleeping',
    text: '{x} has invested {amt} in {firm} and shares its profits and losses as a partner under the agreement, but takes no part in its business and is not known to its customers.',
    answer: SLEEPING,
    wrong: [
      err(NOMINAL, 'Mixed up the partner who adds money with the one who adds a name.', 'A nominal partner brings no capital and is known to outsiders; {x} is the reverse.', true),
      err(ACTIVE, 'Thought every partner with capital is active.', '{x} takes no part in the business.'),
      err(PROFITS_ONLY, 'Missed the sharing of losses.', '{x} shares losses as well as profits.'),
    ],
    rule: 'A sleeping or dormant partner brings in capital and shares in the results but takes no part in the business.',
  },
  {
    id: 'nominal',
    text: '{x}, a well-known trader, lets {firm} print {x}’s name on its letterhead as a partner. {x} brings in no capital, takes no share of the profits and has no part in the business.',
    answer: NOMINAL,
    wrong: [
      err(SLEEPING, 'Took a person who only lends a name for an investor.', 'A sleeping partner brings in capital and shares in the results.', true),
      err(SUB, 'Took a name on a letterhead for a private arrangement.', 'A sub-partner shares a partner’s profit privately.'),
      err(PROFITS_ONLY, 'Overlooked that {x} takes no profit.', '{x} takes no share of the profits.'),
    ],
    rule: 'A nominal partner lends a name to the firm, with no real interest in it.',
  },
  {
    id: 'profits',
    text: '{x} is admitted to {firm} as a partner under an agreement that {x} will share its profits but will bear no share of any loss.',
    answer: PROFITS_ONLY,
    wrong: [
      err(SLEEPING, 'Thought a partner with limited exposure is a sleeping partner.', 'The agreement turns on the sharing of losses, not on who runs the business.', true),
      err(NOMINAL, 'Overlooked that {x} takes a share of the profits.', 'A nominal partner takes no share.'),
      err(ACTIVE, 'Assumed an active role that the facts do not state.', 'The facts turn on the sharing of profits and losses.'),
    ],
    rule: 'A partner in profits only shares the profits, and the agreement among the partners relieves that partner of losses.',
  },
  {
    id: 'sub',
    text: '{a}, a partner in {firm}, privately agrees to pay {x} {pct}% of whatever {a} receives as a share of profits from the firm. The firm is not a party to this arrangement.',
    answer: SUB,
    wrong: [
      err(PROFITS_ONLY, 'Took a share of one partner’s profit as a share of the firm’s.', '{x} deals only with {a}, and is not a partner in the firm.', true),
      err(SLEEPING, 'Took {x} for a hidden partner of the firm.', '{x} has no agreement with the firm.'),
      err(NOMINAL, 'Picked a type with no share in the money.', 'A nominal partner lends a name; {x} shares money with {a}.'),
    ],
    rule: 'A sub-partner shares a partner’s share of the profits under a private arrangement with that partner, and is not a partner in the firm.',
  },
  {
    id: 'estoppel',
    text: '{x} is not a partner in {firm}, but tells {y}, a supplier, in person, "I am a partner there." {y} gives the firm credit in reliance on this.',
    answer: ESTOPPEL,
    wrong: [
      err(NOMINAL, 'Took a person’s own false statement for a name lent to the firm by agreement.', 'A nominal partner lends a name by arrangement with the firm; {x} merely claims to be one.', true),
      err(SLEEPING, 'Took {x} for a partner with capital in the firm.', '{x} has no stake in the firm.'),
      err(SUB, 'Picked a type that shares a partner’s profit.', '{x} shares no profit with anyone.'),
    ],
    rule: 'A person who represents to another that the person is a partner, and is relied on, is a partner by estoppel or holding out, and is liable as a partner to the one who relied.',
  },
  {
    id: 'incoming',
    text: '{x} is admitted into {firm}, a firm already in existence, as a partner, with the consent of all the existing partners.',
    answer: INCOMING,
    wrong: [
      err(SUB, 'Took a partner of the firm for a partner of a partner.', '{x} comes into the firm itself, with the consent of all.', true),
      err(OUTGOING, 'Reversed the direction of the move.', '{x} is joining the firm, not leaving it.'),
      err(NOMINAL, 'Assumed that a new partner only lends a name.', 'The facts say nothing of a name being lent.'),
    ],
    rule: 'A person admitted as a partner into an existing firm with the consent of all the existing partners is an incoming partner.',
  },
  {
    id: 'outgoing',
    text: '{x} leaves {firm}, and the rest of the partners continue to carry on its business.',
    answer: OUTGOING,
    wrong: [
      err(SLEEPING, 'Took a partner who leaves for one who merely stays out of the business.', 'A sleeping partner remains a partner.', true),
      err(INCOMING, 'Reversed the direction of the move.', '{x} is leaving the firm, not joining it.'),
      err(SUB, 'Picked a type that shares a partner’s profit.', 'The facts say nothing of a share of profits.'),
    ],
    rule: 'A partner who leaves a firm in which the rest of the partners continue to carry on business is a retiring or outgoing partner.',
  },
];

const mcqPartnerTypeTemplate = bankMcq({
  id: 'L15.mcq-partner-type',
  conceptId: 'c6',
  difficulty: 'easy',
  ask: 'Which term best describes this person?',
  scenarios: partnerScenarios,
  key: { active: ACTIVE, sleeping: SLEEPING, nominal: NOMINAL, profits: PROFITS_ONLY, sub: SUB, estoppel: ESTOPPEL, incoming: INCOMING, outgoing: OUTGOING },
  hints: ['Ask whether the person is joining or leaving, brings in capital, takes part in running the business, and shares profits with the firm.'],
  version: 2,
});

// ---------------------------------------------------------------- mcq: who answers to a creditor (c6)

const liabilityScenarios: McqScenario[] = [
  {
    id: 'sleeping',
    text: '{x} is a sleeping partner in {firm}, unknown to its customers. {y}, a supplier, who has never heard of {x}, remains unpaid for {small} of {goods} supplied to the firm.',
    answer: 'Yes: a sleeping partner is a partner, and answers to outsiders for the firm’s debts like any other.',
    wrong: [
      err('No: a partner who takes no part in the business owes nothing to outsiders.', 'Thought taking no part removes liability.', 'A sleeping partner’s position among the partners does not limit liability to outsiders.', true),
      err('No: {y} never knew of {x}, so {y} cannot look to {x}.', 'Thought the creditor must have known of the partner.', 'A real partner is liable whether or not the creditor knew.'),
      err('No: only the capital {x} put in can be reached.', 'Gave a partner the limit of a shareholder.', 'A partner’s liability is unlimited.'),
    ],
    rule: 'A sleeping partner takes no part in the business, but is a real partner and is liable to third parties like the others.',
  },
  {
    id: 'nominal',
    text: '{x} has lent a name to {firm} as a nominal partner, and {y}, a supplier, gave the firm credit of {small} after seeing that name on its letterhead.',
    answer: 'Yes: a nominal partner is liable to outsiders, though {x} has no real interest in the firm.',
    wrong: [
      err('No: {x} brought in no capital and took no profit.', 'Looked only at the position among the partners.', 'A person who lends a name to a firm answers to those who deal with it.', true),
      err('No: a name on a letterhead has no legal effect.', 'Thought lending a name is harmless.', 'The name gives outsiders reason to give credit.'),
      err('No: only an active partner answers to creditors.', 'Thought liability follows work.', 'Every kind of partner answers to outsiders.'),
    ],
    rule: 'A nominal partner has no real interest in the firm, but is liable to outsiders like a real partner.',
  },
  {
    id: 'profits',
    text: '{x} is a partner in {firm} in profits only: the agreement among the partners says {x} bears no loss. {y}, a supplier, is unpaid for {small} of {goods} supplied to the firm.',
    answer: 'Yes: the agreement on losses binds only the partners, so {x} answers to {y}.',
    wrong: [
      err('No: the agreement says {x} bears no loss, and that binds {y}.', 'Thought an agreement among the partners binds outsiders.', '{y} is no party to the agreement among the partners.', true),
      err('No: a partner in profits only is not really a partner.', 'Took the type for a kind of lender.', 'Such a person has been admitted as a partner.'),
      err('No: {y} must first sue the firm’s other partners.', 'Invented an order among the partners.', 'The agreement on losses gives no such order against outsiders.'),
    ],
    rule: 'A partner in profits only is relieved of losses among the partners, but is liable to third parties, and under Section 25 every partner is liable for all acts of the firm.',
  },
  {
    id: 'sub',
    text: '{x} has a private arrangement to receive {pct}% of what {a}, a partner in {firm}, gets as a share of profits. {y}, a supplier, is unpaid for {small} of {goods} supplied to the firm.',
    answer: 'No: a sub-partner is not a partner in the firm, and does not answer for its debts.',
    wrong: [
      err('Yes: anyone who receives money from a firm’s profits answers for its debts.', 'Treated a share of profit as creating liability.', 'The share is {a}’s, and the arrangement is with {a} alone.', true),
      err('Yes: {x} is a partner in profits only.', 'Took a sub-partner for a partner in the firm.', '{x} has no agreement with the firm.'),
      err('Yes: a sub-partner is treated as a sleeping partner.', 'Took a sub-partner for a hidden partner.', '{x} has no agreement with the firm.'),
    ],
    rule: 'A sub-partner shares a partner’s profit under a private arrangement, and has no rights against the firm and no liability for its debts.',
  },
  {
    id: 'stranger',
    text: '{y}, a supplier, has given {firm} credit of {small} after {x}, who is not a partner, told {y} in person, "I am a partner there."',
    answer: 'Yes: {x} represented being a partner and {y} relied on it, so {x} is liable to {y} as a partner.',
    wrong: [
      err('No: {x} is not a partner, so {x} cannot be liable for the firm’s debts.', 'Stopped at the real position.', 'A person who holds out as a partner cannot deny it to one who relied on it.', true),
      err('No: a spoken statement has no legal effect.', 'Thought only writing counts.', 'The representation may be spoken.'),
      err('No: only {firm} can be liable for its own credit.', 'Forgot that a firm is not a separate legal person.', 'A person who holds out answers to the one who relied.'),
    ],
    rule: 'Section 28: a person who represents to another that the person is a partner is liable as a partner to anyone who gives credit to the firm on the faith of it.',
  },
  {
    id: 'silent',
    text: '{a}, a partner in {firm}, introduces {x}, its manager, to {y} as a partner. {x} stays silent, and {y} supplies {small} of {goods} to the firm on credit, believing what was said.',
    answer: 'Yes: {x} knowingly let the statement stand and {y} gave credit on the faith of it, so {x} is liable to {y} as a partner.',
    wrong: [
      err('No: {x} said nothing, so {x} made no representation.', 'Required the person’s own words.', 'Section 28 also covers knowingly permitting oneself to be represented as a partner.', true),
      err('No: {y} must show that {x} meant to deceive.', 'Thought fraud must be shown.', 'A fraudulent intention need not be shown.'),
      err('No: {x} is only an employee of the firm.', 'Stopped at the real position.', 'The liability comes from the representation.'),
    ],
    rule: 'Section 28: one who knowingly permits being represented as a partner is liable as a partner to anyone who has given credit to the firm on the faith of it.',
  },
  {
    id: 'retired',
    text: '{x} retired from {firm} without public notice, and {x}’s name is still on its letterhead. {y}, believing {x} to be a partner, then supplies {small} of {goods} to the firm on credit.',
    answer: 'Yes: without public notice of the retirement, {x} remains liable to {y}, who gave credit believing {x} to be a partner.',
    wrong: [
      err('No: {x} had already retired when the credit was given.', 'Thought retirement alone ends liability to outsiders.', 'An outgoing partner remains liable until public notice is given.', true),
      err('No: {x}’s old partners alone answer for what they do later.', 'Thought the continuing partners stand alone.', 'The rule on holding out also reaches a former partner.'),
      err('No: a name on a letterhead has no legal effect.', 'Thought lending a name is harmless.', 'The name gave {y} reason to give credit.'),
    ],
    rule: 'An outgoing partner remains liable to third parties until public notice of the retirement is given, and Section 28 also reaches a former partner who retires without such notice.',
  },
  {
    id: 'incoming',
    text: '{x} joined {firm} as a partner in June. {y}, a supplier, is unpaid for {small} of {goods} supplied to the firm in the preceding March.',
    answer: 'No: an incoming partner is not liable for any act of the firm done before joining it.',
    wrong: [
      err('Yes: a new partner takes on all the old debts of the firm.', 'Thought joining brings past debts with it.', 'Liability is for acts done while the person is a partner.', true),
      err('Yes: every partner answers for every debt of the firm, whenever it arose.', 'Forgot the date of joining.', 'Section 31(2) protects a new partner from earlier acts.'),
      err('Yes: {y} may choose any person now in the firm.', 'Treated the present partners as the only ones who count.', 'The debt arose before {x} became a partner.'),
    ],
    rule: 'Section 31(2): a person introduced as a partner into a firm does not thereby become liable for any act of the firm done before becoming a partner.',
  },
];

const liabilityKey: Record<string, string> = {
  sleeping: 'Yes: a sleeping partner is a partner, and answers to outsiders for the firm’s debts like any other.',
  nominal: 'Yes: a nominal partner is liable to outsiders, though {x} has no real interest in the firm.',
  profits: 'Yes: the agreement on losses binds only the partners, so {x} answers to {y}.',
  sub: 'No: a sub-partner is not a partner in the firm, and does not answer for its debts.',
  stranger: 'Yes: {x} represented being a partner and {y} relied on it, so {x} is liable to {y} as a partner.',
  silent: 'Yes: {x} knowingly let the statement stand and {y} gave credit on the faith of it, so {x} is liable to {y} as a partner.',
  retired: 'Yes: without public notice of the retirement, {x} remains liable to {y}, who gave credit believing {x} to be a partner.',
  incoming: 'No: an incoming partner is not liable for any act of the firm done before joining it.',
};

const mcqPartnerLiabilityTemplate = bankMcq({
  id: 'L15.mcq-partner-liability',
  conceptId: 'c6',
  difficulty: 'complex',
  ask: 'Can this creditor look to the person whose position is described?',
  scenarios: liabilityScenarios,
  key: liabilityKey,
  hints: ['Is the person a partner in the firm, or has the person acted as one towards this creditor?', 'An arrangement among the partners does not bind an outsider.'],
  conventions: [ONLY_FACTS],
  version: 2,
});

// ---------------------------------------------------------------- tf: types of partner (c6)

const partnerEntries: TfEntry[] = [
  { id: 'sleeping', text: '{x}, a sleeping partner in {firm}, is liable to third parties for the firm’s debts, though taking no part in the business.', answer: true, reason: 'A sleeping partner is a real partner, and taking no part in the business does not limit liability to outsiders.', mistake: 'Thought taking no part removes liability.', why: 'Liability comes from being a partner.' },
  { id: 'sub', text: '{x}, a sub-partner of {a}, has no rights against {firm}, the firm in which {a} is a partner.', answer: true, reason: 'A sub-partner’s arrangement is with one partner alone, and the firm is not a party to it.', mistake: 'Took a sub-partner for a partner in the firm.', why: 'The arrangement is private.' },
  { id: 'nominal', text: '{x}, a nominal partner in {firm}, takes no share of the profits but is liable to outsiders.', answer: true, reason: 'A nominal partner only lends a name to the firm, but answers to outsiders as a partner does.', mistake: 'Thought liability follows a share of the profits.', why: 'Lending a name leads outsiders to treat the person as a partner.' },
  { id: 'sleeping-notice', text: '{x}, a sleeping partner in {firm}, is not required to give public notice on retiring from the firm.', answer: true, reason: 'A sleeping partner is not known to outsiders as a partner, so no public notice of retirement is required.', mistake: 'Applied the rule for an active partner.', why: 'Public notice is for a partner known to outsiders.' },
  { id: 'estoppel-who', text: 'Liability for holding out can be enforced only by a person who acted on the representation by giving credit to the firm.', answer: true, reason: 'Section 28 makes the person liable to anyone who has on the faith of the representation given credit to the firm.', mistake: 'Thought every creditor can rely on it.', why: 'The liability is owed to those who acted on the representation.' },
  { id: 'sleeping-free', text: '{x}, a sleeping partner in {firm}, being unknown to outsiders, cannot be made liable for the firm’s debts.', answer: false, reason: 'A sleeping partner is a real partner, and is liable to third parties like any other partner.', mistake: 'Thought taking no part removes liability.', why: 'Liability comes from being a partner.' },
  { id: 'estoppel', text: '{x}, a partner in {firm} by estoppel only, gets the same right to a share of the profits as a real partner.', answer: false, reason: 'Such a person is liable to the one who relied on the representation, but gains no rights as a partner in the firm.', mistake: 'Treated liability as giving rights.', why: 'Estoppel stops a denial; it does not create a contract.' },
  { id: 'profits', text: '{y}, a creditor of {firm}, cannot proceed against {x}, a partner in profits only.', answer: false, reason: 'The agreement relieving that partner of losses binds only the partners, so the partner remains liable to third parties.', mistake: 'Thought an agreement among the partners binds outsiders.', why: 'A creditor is no party to that agreement.' },
  { id: 'active-notice', text: '{x}, an active partner in {firm}, is free of liability for the firm’s later acts from the day of retirement, though no public notice is given.', answer: false, reason: 'An outgoing partner remains liable to third parties for acts of the firm until public notice of the retirement is given.', mistake: 'Thought retirement alone ends liability.', why: 'Outsiders are entitled to treat the partner as still in the firm until notice.' },
  { id: 'incoming-past', text: '{x}, on joining {firm} as a partner, becomes liable for the acts of the firm done before joining.', answer: false, reason: 'An incoming partner is not liable for any act of the firm done before admission.', mistake: 'Thought joining brings past debts with it.', why: 'Liability is for acts done while the person is a partner.' },
  { id: 'fraud', text: '{x} can be made liable for holding out only if {x} meant to deceive the person who gave credit.', answer: false, reason: 'To fix liability under Section 28, a fraudulent intention need not be shown.', mistake: 'Thought fraud must be shown.', why: 'The reliance matters, not the motive.' },
];

const tfPartnerTemplate = bankTf({
  id: 'L15.tf-types-of-partner',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: partnerEntries,
  key: { sleeping: true, sub: true, nominal: true, 'sleeping-notice': true, 'estoppel-who': true, 'sleeping-free': false, estoppel: false, profits: false, 'active-notice': false, 'incoming-past': false, fraud: false },
  hints: ['Ask whether the statement concerns rights among the partners or liability to outsiders.'],
  version: 2,
});

export const kindsTemplates: Template[] = [
  mcqTypeTemplate,
  mcqExtentTemplate,
  tfDurationTemplate,
  mcqPartnerTypeTemplate,
  mcqPartnerLiabilityTemplate,
  tfPartnerTemplate,
] as Template[];
