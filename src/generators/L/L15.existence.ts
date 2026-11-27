/**
 * L15 templates on whether a partnership exists (c4: Section 6 with its Explanations, read with
 * Section 4): the real relation between the parties, the share of profits that does not of itself
 * make a partner, and the case set and case answer of the topic.
 */
import type { Template } from '../api';
import { bankLongCase, bankMcq, bankSet, bankTf, err, ONLY_FACTS, type LongCase, type McqScenario, type SetCase, type TfEntry } from './L15.shared';

// ---------------------------------------------------------------- mcq: a share of profits (c4)

const NO_LENDER = 'No: a lender who receives a share of the profits does not become a partner for that reason alone.';
const NO_STAFF = 'No: an employee paid partly out of the profits does not become a partner for that reason alone.';
const NO_CHILD = 'No: an annuity out of the profits paid to the child of a deceased partner does not of itself make the child a partner.';
const NO_SELLER = 'No: a previous owner paid out of the profits for goodwill does not become a partner for that reason alone.';
const YES_REAL = 'Yes: a share of the profits together with each acting for the others shows a real partnership.';

const yesShare = 'Yes: anyone who receives a share of the profits is a partner.';
const yesRisk = 'Yes: a payment that depends on profits puts the receiver at risk like a partner.';

const profitScenarios: McqScenario[] = [
  {
    id: 'lender',
    text: '{x} lends {amt} to {firm} and is to receive {pct}% of its yearly profits in place of interest. {x} takes no part in the business and cannot act for it.',
    answer: NO_LENDER,
    wrong: [
      err(yesShare, 'Treated a share of profits as conclusive.', 'Section 6, Explanation 2 says it does not of itself make the receiver a partner.', true),
      err(yesRisk, 'Took the risk of a poor year as a partner’s risk.', 'A lender paid out of profits is named in Explanation 2.'),
      err('Yes: a loan to a firm makes the lender a member of it.', 'Thought lending money creates membership.', 'A loan creates a debt, not a partnership.'),
    ],
    rule: 'Section 6, Explanation 2(a): a share of the profits received by a lender does not of itself make the lender a partner, and {x} does not act for the firm.',
  },
  {
    id: 'staff',
    text: '{x}, the manager of {firm}, receives a salary of {small} a month and {pct}% of the yearly profits as a bonus. {x} works under the directions of the partners.',
    answer: NO_STAFF,
    wrong: [
      err(yesShare, 'Treated a share of profits as conclusive.', 'Section 6, Explanation 2 says it does not of itself make the receiver a partner.', true),
      err(yesRisk, 'Took a bonus linked to profit as a partner’s risk.', 'A servant or agent paid in this way is named in Explanation 2.'),
      err('Yes: a person who manages a business for a firm must be a partner.', 'Equated management with partnership.', '{x} manages as an employee under directions.'),
    ],
    rule: 'Section 6, Explanation 2(b): a share of the profits received by a servant or agent as remuneration does not of itself make that person a partner.',
  },
  {
    id: 'child',
    text: '{x} is the child of a deceased partner of {firm}, and under the deed receives {pct}% of the yearly profits as an annuity. {x} has no part in the business.',
    answer: NO_CHILD,
    wrong: [
      err('Yes: a partner’s position passes to the child on death.', 'Thought a partnership is inherited.', 'Partnership arises from contract, not from status.', true),
      err(yesShare, 'Treated a share of profits as conclusive.', 'Section 6, Explanation 2 says it does not of itself make the receiver a partner.'),
      err(yesRisk, 'Took the annuity as a partner’s risk.', 'The annuity of a child or widow of a deceased partner is named in Explanation 2.'),
    ],
    rule: 'Section 6, Explanation 2(c): a share of the profits received as an annuity by the widow or child of a deceased partner does not of itself make the receiver a partner.',
  },
  {
    id: 'seller',
    text: '{x} sells a business in {goods}, with its goodwill, to {firm}. The price for the goodwill is {pct}% of the profits for the next five years. {x} has no part in running the business.',
    answer: NO_SELLER,
    wrong: [
      err(yesShare, 'Treated a share of profits as conclusive.', 'Section 6, Explanation 2 says it does not of itself make the receiver a partner.', true),
      err(yesRisk, 'Took the price as a partner’s risk.', 'A previous owner paid for goodwill is named in Explanation 2.'),
      err('Yes: the old owner stays a partner until the goodwill is fully paid for.', 'Thought an unpaid seller keeps a place in the business.', 'The seller is owed a price, nothing more.'),
    ],
    rule: 'Section 6, Explanation 2(d): a share of the profits received by a previous owner as consideration for the goodwill does not of itself make that person a partner.',
  },
  {
    id: 'real',
    text: '{x} brings {amt} into the business of {firm} under an agreement to receive {pct}% of its profits. The agreement lets {x} and each existing partner buy and sell for all of them.',
    answer: YES_REAL,
    wrong: [
      err('No: a person who brings in money is only a lender.', 'Took the money as a loan without looking at the rest.', 'The agreement gives {x} the power to act for all, which a lender does not have.', true),
      err('No: a share of the profits never makes anyone a partner.', 'Read Explanation 2 as an absolute bar.', 'The share does not of itself make a partner, but with mutual agency it does.'),
      err('No: there can be no new partner without a written deed.', 'Thought writing is needed.', 'Section 4 does not require writing.'),
    ],
    rule: 'Section 6 looks at the real relation shown by all the facts. A share of the profits with each acting for all meets Section 4.',
  },
];

const mcqProfitReceiptTemplate = bankMcq({
  id: 'L15.mcq-share-of-profits',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: 'Is this person a partner in the firm?',
  scenarios: profitScenarios,
  key: { lender: NO_LENDER, staff: NO_STAFF, child: NO_CHILD, seller: NO_SELLER, real: YES_REAL },
  hints: ['A share of profits is not enough by itself. Who receives it, and in what capacity?', 'Can the person act for the others, and can they act for the person?'],
  conventions: [ONLY_FACTS],
});

// ---------------------------------------------------------------- tf: the tests (c4)

const testEntries: TfEntry[] = [
  { id: 'real', text: 'Whether {a} is a partner in {firm} depends on the real relation between the parties, shown by all relevant facts taken together.', answer: true, reason: 'That is the rule in Section 6.', mistake: 'Thought one fact decides the question.', why: 'Section 6 looks at all relevant facts together.' },
  { id: 'evidence', text: 'A share of the profits of a business is evidence of partnership, but it is not conclusive.', answer: true, reason: 'Section 6, Explanation 2 says that receiving such a share does not of itself make the receiver a partner.', mistake: 'Treated a share of profits as conclusive.', why: 'The real relation must be looked at.' },
  { id: 'agency', text: 'The true test of partnership is mutual agency, the business being carried on by all or any of the persons acting for all, rather than the sharing of profits.', answer: true, reason: 'Mutual agency, drawn from the last words of Section 4, separates a partner from a person who only receives a share of the profits.', mistake: 'Took the share of profits as the deciding test.', why: 'Lenders and employees may share profits without any agency.' },
  { id: 'ratio', text: 'Unless they have agreed otherwise, partners bear losses in the ratio in which they share profits.', answer: true, reason: 'An agreement to share losses is not an element of partnership, but in the event of losses, unless agreed otherwise, they are borne in the profit-sharing ratio.', mistake: 'Thought losses need an agreement of their own.', why: 'The profit-sharing ratio applies by default.' },
  { id: 'records', text: 'The fact that {a} and {b} kept no record of their terms, no accounts of their own and no bank account may lead a court to find that they are not partners.', answer: true, reason: 'Section 6 takes all relevant facts together, so conduct of this kind can show that no partnership exists.', mistake: 'Thought only the words of the agreement count.', why: 'The conduct of the parties is a relevant fact.' },
  { id: 'conclusive', text: '{x} receives a share of the profits of {firm}, so {x} must be a partner.', answer: false, reason: 'Section 6, Explanation 2 says that a share of profits does not of itself make the receiver a partner.', mistake: 'Treated a share of profits as conclusive.', why: 'Lenders and employees may share profits too.' },
  { id: 'label', text: 'A document that calls {a} and {b} "partners" settles the question, whatever their real relation.', answer: false, reason: 'Section 6 looks at the real relation between the parties, not the label they used.', mistake: 'Went by the label.', why: 'Substance decides, not the name used.' },
  { id: 'losses', text: 'Persons cannot be partners unless they have expressly agreed to share the losses as well as the profits.', answer: false, reason: 'Section 4 speaks of an agreement to share profits; it does not require an express agreement to share losses.', mistake: 'Added an element that Section 4 does not state.', why: 'The definition mentions profits only.' },
];

const tfTestsTemplate = bankTf({
  id: 'L15.tf-tests-of-partnership',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: testEntries,
  key: { real: true, evidence: true, agency: true, ratio: true, records: true, conclusive: false, label: false, losses: false },
  hints: ['Section 6 looks at the real relation, not at one fact or one label.'],
  version: 2,
});

// ---------------------------------------------------------------- mcq: is there a partnership (c4)

const NO_LABEL = 'No: despite the label, the real relation is that of employer and employee.';
const YES_LABEL = 'Yes: despite the label, the real relation is one of partnership.';
const YES_VENTURE = 'Yes: a partnership may be formed for one particular undertaking.';
const NO_USE = 'No: they share a cost, but there is no business and no profit to share.';
const NO_AUTHOR = 'No: there is a share of the profits, but no mutual agency between them.';
const YES_LOSS = 'Yes: they share the profits and each acts for all; an agreement to share losses is not essential.';

const caseScenarios: McqScenario[] = [
  {
    id: 'label-employee',
    text: 'A paper signed by {a} and {b} is headed "Partnership Agreement". {a} owns the shop selling {goods}. {b} receives {small} a month and {pct}% of the profits, must obey {a}’s instructions, and may not buy or sell without {a}’s approval.',
    answer: NO_LABEL,
    wrong: [
      err('Yes: the paper is headed "Partnership Agreement", and that settles it.', 'Went by the label.', 'Section 6 looks at the real relation.', true),
      err('Yes: {b} receives a share of the profits.', 'Treated a share of profits as conclusive.', 'Explanation 2 covers a servant paid in this way.'),
      err('Yes: a signed paper is a contract, and every such contract is a partnership.', 'Equated any contract with partnership.', 'The contract here is one of employment.'),
    ],
    rule: 'Section 6: the real relation decides. {b} works under {a}’s orders and cannot act for {a} as a principal, so the agency that marks a partnership is absent.',
  },
  {
    id: 'label-loan',
    text: 'A paper signed by {x} and {a} is headed "Loan Agreement". {x} provides {amt} for the shop selling {goods} that {a} runs, takes {pct}% of its profits, chooses its stock, and signs purchase orders for it, as {a} also does.',
    answer: YES_LABEL,
    wrong: [
      err('No: the paper is headed "Loan Agreement", and that settles it.', 'Went by the label.', 'Section 6 looks at the real relation.', true),
      err('No: a lender who receives a share of the profits can never be a partner.', 'Read Explanation 2 as an absolute bar.', 'The share does not of itself make a partner, but the rest of the facts may.'),
      err('No: {x} cannot be a partner because {x} did not sign as one.', 'Went by the capacity written on the paper.', 'The conduct of the parties shows the real relation.'),
    ],
    rule: 'Section 6: the real relation decides. {x} shares the profits and acts for the business alongside {a}, so Section 4 is met, whatever the paper is called.',
  },
  {
    id: 'venture',
    text: '{a} and {b} each run a separate business. They agree to buy one lot of {goods} together for {amt}, resell it, and divide the profit equally, each free to deal with buyers for both.',
    answer: YES_VENTURE,
    wrong: [
      err('No: a single deal is not a business, so there can be no partnership.', 'Thought a business must be continuing.', 'Section 8 allows a partnership in particular adventures or undertakings.', true),
      err('No: each already runs a separate business.', 'Thought a person can have only one business.', 'A person may be a partner in one venture and trade alone otherwise.'),
      err('No: a partnership must last for some fixed period.', 'Thought a fixed period is needed.', 'Neither Section 4 nor Section 8 requires one.'),
    ],
    rule: 'Section 8: a person may become a partner with another in particular adventures or undertakings. The agreement meets Section 4 for this venture.',
  },
  {
    id: 'bulk',
    text: '{a} and {b}, neighbours, buy {goods} together in bulk for {small} to get a lower price. Each keeps a part for personal use and pays half of the cost. Nothing is to be resold.',
    answer: NO_USE,
    wrong: [
      err('Yes: a joint purchase by agreement is a partnership.', 'Treated any joint act as partnership.', 'Section 4 needs a business and a sharing of its profits.', true),
      err('Yes: each acted for the other in the purchase.', 'Stopped at the agency.', 'Acting for each other is not enough without a business and profit.'),
      err('Yes: the lower price is a profit that they share.', 'Took a saving for a profit.', 'A saving on goods for personal use is not the profit of a business.'),
    ],
    rule: 'Section 4 needs a business and an agreement to share its profits. Buying for personal use is neither.',
  },
  {
    id: 'author',
    text: '{a}, a printer, agrees to print and sell at {a}’s own cost a cookery guide written by {b}, and to pay {b} half of the net profit. {b} has no say in the printing or the selling and cannot act for {a}.',
    answer: NO_AUTHOR,
    wrong: [
      err('Yes: {b} receives half of the net profit.', 'Treated a share of profits as conclusive.', 'A share of profits is only evidence; the true test is mutual agency.', true),
      err('Yes: {a} sells the guide on behalf of {b}.', 'Assumed an agency the facts do not give.', 'The business of printing and selling is {a}’s own.'),
      err('Yes: the guide belongs to both of them.', 'Assumed a joint business from joint interest in one work.', 'The facts give no business carried on for both.'),
    ],
    rule: 'Section 6: the real relation decides. {b} shares the profit, but neither acts for the other, so the mutual agency that Section 4 needs is absent.',
  },
  {
    id: 'one-bears-loss',
    text: '{a}, {b} and {x} agree to run {firm}, dividing the profits equally, each free to buy and sell for all. Any loss is to be borne by {a} alone.',
    answer: YES_LOSS,
    wrong: [
      err('No: there can be no partnership unless all of them share the losses.', 'Added an element that Section 4 does not state.', 'It is open to one or more partners to agree to bear all the losses.', true),
      err('No: {a} alone bears the risk, so {a} alone owns the business.', 'Took the bearing of loss for ownership.', 'All three agreed to share the profits of a business carried on for all.'),
      err('No: {b} and {x} are only lenders.', 'Assumed a loan the facts do not state.', 'No loan is in the facts, and each may act for all.'),
    ],
    rule: 'Section 4 needs a sharing of profits and each acting for all. An agreement to share losses is not an element, and one partner may agree to bear them all.',
  },
];

const mcqIsPartnershipTemplate = bankMcq({
  id: 'L15.mcq-is-it-a-partnership',
  conceptId: 'c4',
  difficulty: 'complex',
  ask: 'Is there a partnership on these facts?',
  scenarios: caseScenarios,
  key: { 'label-employee': NO_LABEL, 'label-loan': YES_LABEL, venture: YES_VENTURE, bulk: NO_USE, author: NO_AUTHOR, 'one-bears-loss': YES_LOSS },
  hints: ['Ignore the label. Look for an agreement, a business, a sharing of its profits and each acting for all.'],
  conventions: [ONLY_FACTS],
  version: 2,
});

// ---------------------------------------------------------------- set: the case (c4)

const P_S6E2 = 'Section 6, Explanation 2: a share of profits does not of itself make a partner, and a lender is named in it.';
const P_S6E1 = 'Section 6, Explanation 1: sharing returns from jointly held property does not of itself make partners.';
const P_S5 = 'Section 5: partnership arises from contract and not from status.';
const P_S8 = 'Section 8: a person may be a partner in particular adventures or undertakings.';
const P_S7 = 'Section 7: a partnership with no term and no agreed way of ending it is at will.';

const A_LENDER = 'No: {x} is a lender with a share of the profits, not a partner.';
const A_CO = 'No: {a} and {b} are co-owners sharing rent, not partners.';
const A_HUF = 'No: {b} is a member of the family, and the relation arises from status.';

const setCases: SetCase[] = [
  {
    id: 'lender',
    text: '{x} lends {amt} to {firm}, a firm of {a} and {b}, for five years, and is to receive {pct}% of the yearly profits in place of interest. {x} has no say in the business and cannot act for it. {firm} does not pay {y}, a supplier, and {y} claims against {x} as a partner.',
    parts: [
      {
        ask: 'Is {x} a partner in {firm}?',
        answer: A_LENDER,
        wrong: [
          err('Yes: {x} receives a share of the profits.', 'Treated a share of profits as conclusive.', 'Explanation 2 says this does not of itself make a partner.', true),
          err('Yes: {x} bears the risk of a poor year.', 'Took the risk of a low return as a partner’s risk.', 'A lender paid out of profits is named in Explanation 2.'),
          err('Yes: {x}’s money is in the business for five years.', 'Took a long loan as capital.', 'A term of years does not change a loan.'),
        ],
        explain: '{x} only lent money and cannot act for the firm, so there is no partnership with {x}.',
      },
      {
        ask: 'Which provision decides the point?',
        answer: P_S6E2,
        wrong: [
          err(P_S6E1, 'Picked the Explanation on jointly held property.', 'No property is held jointly with {x}.', true),
          err(P_S5, 'Picked the rule on status.', 'No family relation is in the facts.'),
          err(P_S7, 'Picked the rule on duration.', 'The question is whether {x} is a partner at all.'),
        ],
        explain: 'Section 6, Explanation 2 covers a lender who receives a share of the profits.',
      },
    ],
    variation: [
      { id: 'lender-t', text: 'If the agreement had also let {x} buy and sell for the firm, and let {a} and {b} act for {x}, {x} could be held a partner.', answer: true, reason: 'Section 6 looks at the real relation; a share of the profits with each acting for all meets Section 4.', mistake: 'Stopped at the word loan.', why: 'Mutual agency changes the real relation.' },
      { id: 'lender-f', text: 'Even if the agreement had also let {x} buy and sell for the firm, and let {a} and {b} act for {x}, {x} could not be held a partner, because the money was called a loan.', answer: false, reason: 'Section 6 looks at the real relation, not the label; a share of the profits with each acting for all meets Section 4.', mistake: 'Stopped at the word loan.', why: 'Mutual agency changes the real relation.' },
    ],
  },
  {
    id: 'co-owners',
    text: '{a} and {b} inherit a godown jointly and let it to {x}, dividing the rent equally. They have made no agreement to run any business. {a} orders repairs from {y}, a contractor, for {small}, and {y} claims the amount from {b} as a partner of {a}.',
    parts: [
      {
        ask: 'Are {a} and {b} partners?',
        answer: A_CO,
        wrong: [
          err('Yes: they divide the rent equally, so they share profits.', 'Took shared rent as shared business profit.', 'Explanation 1 says this does not of itself make partners.', true),
          err('Yes: joint owners are always partners.', 'Equated co-ownership with partnership.', 'Co-ownership needs no business and no agreement.'),
          err('Yes: {a} ordered the repairs for both.', 'Inferred agency from one act.', 'A co-owner is not an agent of the other co-owners.'),
        ],
        explain: 'There is no agreement to run a business; {a} and {b} only hold property jointly.',
      },
      {
        ask: 'Which provision decides the point?',
        answer: P_S6E1,
        wrong: [
          err(P_S6E2, 'Picked the Explanation on a share of business profits.', 'The sum shared is rent from jointly held property.', true),
          err(P_S5, 'Picked the rule on status.', 'Inheritance gives them the property; no family business is in the facts.'),
          err(P_S8, 'Picked the rule on particular adventures.', 'No adventure or undertaking is in the facts.'),
        ],
        explain: 'Section 6, Explanation 1 covers sharing the returns of jointly held property.',
      },
    ],
    variation: [
      { id: 'co-t', text: 'If {a} and {b} had agreed to run a warehousing business in the godown, sharing its profits, each acting for both, they would be partners.', answer: true, reason: 'Co-owners become partners once there is an agreement that meets Section 4.', mistake: 'Thought co-ownership rules out partnership.', why: 'Co-owners may become partners by agreement.' },
      { id: 'co-f', text: 'Even if {a} and {b} had agreed to run a warehousing business in the godown, sharing its profits, each acting for both, they would remain only co-owners.', answer: false, reason: 'Co-owners become partners once there is an agreement that meets Section 4.', mistake: 'Thought co-ownership rules out partnership.', why: 'Co-owners may become partners by agreement.' },
    ],
  },
  {
    id: 'family',
    text: '{a} is the karta of a Hindu undivided family that carries on the family’s business in {goods} as such. {b}, an adult coparcener, claims to be a partner in it and to have a partner’s authority to bind the business to a contract for {small} with {y}.',
    parts: [
      {
        ask: 'Is {b} a partner in the family business?',
        answer: A_HUF,
        wrong: [
          err('Yes: {b} is an adult and shares in what the business earns.', 'Applied Section 4 without Section 5.', 'Members carrying on the family business as such are not partners in it.', true),
          err('Yes: every coparcener is a partner of the karta.', 'Took coparcenary for partnership.', 'Coparcenary comes from birth.'),
          err('Yes: {b} worked in the business and helped run it.', 'Inferred a contract from work.', 'No contract between the members is in the facts.'),
        ],
        explain: 'The members of the family carry on the business by status, not by a contract.',
      },
      {
        ask: 'Which provision decides the point?',
        answer: P_S5,
        wrong: [
          err(P_S6E2, 'Picked the Explanation on a share of business profits.', 'The question is the source of the relation, not a share of profits.', true),
          err(P_S6E1, 'Picked the Explanation on jointly held property.', 'A business is carried on here, by family members as such.'),
          err(P_S7, 'Picked the rule on duration.', 'The question is whether there is a partnership at all.'),
        ],
        explain: 'Section 5 excludes the family business carried on as such.',
      },
    ],
    variation: [
      { id: 'family-t', text: 'If {a} had agreed with {x}, an outsider, to run a separate shop, sharing its profits, each acting for both, {a} and {x} would be partners.', answer: true, reason: 'Section 5 excludes only the family business as such; an agreement with an outsider that meets Section 4 creates a partnership.', mistake: 'Read Section 5 too widely.', why: 'A karta may contract with an outsider.' },
      { id: 'family-f', text: 'Even if {a} had agreed with {x}, an outsider, to run a separate shop, sharing its profits, each acting for both, {a} and {x} could not be partners, because {a} is a karta.', answer: false, reason: 'Section 5 excludes only the family business as such; an agreement with an outsider that meets Section 4 creates a partnership.', mistake: 'Read Section 5 too widely.', why: 'A karta may contract with an outsider.' },
    ],
  },
];

const setCaseTemplate = bankSet({
  id: 'L15.set-case-is-it-a-partnership',
  conceptId: 'c4',
  difficulty: 'complex',
  cases: setCases,
  key: { lender: [A_LENDER, P_S6E2], 'co-owners': [A_CO, P_S6E1], family: [A_HUF, P_S5] },
  variationKey: { 'lender-t': true, 'lender-f': false, 'co-t': true, 'co-f': false, 'family-t': true, 'family-f': false },
  hints: ['Ask first what the real relation between the persons is.', 'Then name the section or Explanation that fits that relation.'],
  conventions: [ONLY_FACTS],
});

// ---------------------------------------------------------------- long: the case with a variation limb (c4)

const longCases: LongCase[] = [
  {
    id: 'manager',
    text: '{x} manages a shop selling {goods} for {firm}, a firm of {a} and {b}, at a salary of {small} a month plus {pct}% of the yearly profits, working under the partners’ directions. {firm} owes {y}, a supplier, and {y} claims that {x} is a partner and must pay.\n\nIs {x} a partner? What would be your answer if {x} had also brought in capital and agreed with {a} and {b} that each of the three could buy and sell for all?',
    provision: 'Under Section 4, partnership is the relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all. Under Section 6, the real relation between the parties, shown by all relevant facts together, decides; and by Explanation 2(b), a share of the profits received by a servant or agent as remuneration does not of itself make that person a partner.',
    facts: '{x} is paid partly out of the profits, but as remuneration, and works under directions without any power to act as a principal for the partners.',
    conclusion: '{x} is not a partner, so the claim of {y} against {x} as a partner fails.',
    variation: 'With capital brought in, a share of the profits, and each of the three able to act for all, the real relation would meet Section 4.',
    variationConclusion: '{x} would then be a partner.',
  },
  {
    id: 'property',
    text: '{a} and {b} inherit a building jointly and divide the rent from its tenants equally. They have made no agreement to carry on any business. {a} orders repainting from {y} for {small}, and {y} claims the amount from {b} on the footing that the two are partners.\n\nAre {a} and {b} partners? What would be your answer if they had agreed to run a guest house in the building, sharing its profits, each acting for both?',
    provision: 'Under Section 4, partnership is the relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all. Under Section 6, the real relation decides; and by Explanation 1, sharing profits or gross returns from property held jointly does not of itself make persons partners.',
    facts: '{a} and {b} became joint owners by inheritance, made no agreement to carry on a business, and only share rent; a co-owner is not an agent of the other.',
    conclusion: '{a} and {b} are co-owners and not partners, so {b} is not liable to {y} as a partner.',
    variation: 'An agreement to run a guest house, sharing its profits, each acting for both, would have all the elements of Section 4, and co-owners may become partners by agreement.',
    variationConclusion: '{a} and {b} would then be partners.',
  },
  {
    id: 'venture',
    text: '{a} and {b} each run a separate business. They agree to buy one lot of {goods} together, resell it and divide the profit equally, each free to deal for both. {a} buys the lot from {y} for {amt} on credit. {b} says that one deal cannot be a partnership.\n\nIs {b} right? What would be your answer if {a} had bought the lot alone for {a}’s own business and had merely resold a part of it to {b} at cost?',
    provision: 'Under Section 4, partnership is the relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all. Under Section 8, a person may become a partner with another person in particular adventures or undertakings.',
    facts: 'The two agreed to carry out one venture for profit, to divide that profit, and that each would act for both; the single venture is enough under Section 8.',
    conclusion: '{b} is wrong: {a} and {b} are partners in this venture, so the purchase from {y} is made for both of them.',
    variation: 'A resale at cost is a sale between two traders, with no agreement to share profits and neither acting for the other, so Section 4 would not be met.',
    variationConclusion: '{b} would then be right that there is no partnership, for a different reason: there is no agreement to share profits.',
  },
];

const longCaseTemplate = bankLongCase({
  version: 2,
  id: 'L15.long-case-is-it-a-partnership',
  conceptId: 'c4',
  difficulty: 'complex',
  cases: longCases,
  key: {
    manager: [/Explanation 2\(b\)/, /is not a partner/, /would then be a partner/],
    property: [/Explanation 1/, /are co-owners and not partners/, /would then be partners/],
    venture: [/Section 8/, /is wrong: .* are partners in this venture/, /would then be right that there is no partnership/],
  },
  hints: ['State Section 4 and the section or Explanation the facts raise.', 'Apply it, conclude, then do the same for the changed facts.'],
  conventions: [ONLY_FACTS],
});

export const existenceTemplates: Template[] = [
  mcqProfitReceiptTemplate,
  tfTestsTemplate,
  mcqIsPartnershipTemplate,
  setCaseTemplate,
  longCaseTemplate,
] as Template[];
