/**
 * L17 consequences of dissolution (c6, Sections 45 to 47, 50 to 55) and settlement of accounts (c7,
 * Sections 48 and 49). The two amount templates print whole figures; their `verify` reads the figures
 * back from the prompt and works the other partner's receipt, so it takes a different route.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { ACT, ROMAN, bankMcq, bankTf, err, longTemplate, mcqBody, mcqOk, meta, neighbourSwaps, pickVars, readLabelled, rupees, sequenceText, type Body, type McqScenario, type TfEntry } from './L17.shared';

// ---------------------------------------------------------------- mcq: after dissolution (c6)

const AFTER_CASES: McqScenario[] = [
  {
    id: 'finish',
    text: '{firm} is dissolved on 31 March with a sale to {t} half complete. In April {p} delivers the rest of the goods and collects the price for the firm.',
    answer: 'Valid: a partner’s authority continues so far as needed to finish transactions begun before dissolution',
    wrong: [
      err('Invalid: all authority of a partner ends on dissolution', 'Thought authority ends at once.', 'Section 47 continues it so far as necessary to wind up the firm.', true),
      err('Invalid unless all the partners sign each delivery note', 'Added a condition the Act does not have.', 'Section 47 has no such condition.'),
      err('Valid: a partner may carry on the business as usual after dissolution', 'Read the authority too widely.', 'Authority lasts only for winding up and unfinished transactions.'),
    ],
    rule: 'Section 47: after dissolution, the authority of each partner to bind the firm continues so far as may be necessary to wind up its affairs and to complete transactions begun but unfinished at the time of dissolution.',
  },
  {
    id: 'name',
    text: '{firm} has been dissolved, but its affairs are not yet wound up and its goodwill has not been sold. {q} starts a similar business under the name of the firm, and {p} objects.',
    answer: '{p} can restrain {q} until the firm’s affairs are completely wound up',
    wrong: [
      err('{p} cannot object, because the firm no longer exists', 'Thought the firm’s name is free after dissolution.', 'Section 53 protects the firm’s name and property until winding up is complete.', true),
      err('{p} can only claim damages after the winding up', 'Thought money is the only remedy.', 'Section 53 allows {p} to restrain {q}.'),
      err('{q} may use the name by giving public notice', 'Invented a way round the rule.', 'Public notice has nothing to do with this right.'),
    ],
    rule: 'Section 53: after dissolution, subject to contract, any partner may restrain any other from carrying on a similar business in the firm name, or from using the firm’s property for private advantage, until the affairs of the firm are completely wound up.',
  },
  {
    id: 'bought',
    text: 'On the dissolution of {firm}, {q} buys the goodwill of the firm from the partners and then carries on a similar business under the name of the firm. {p} objects.',
    answer: '{p} cannot restrain {q}, because a partner who bought the goodwill may use the firm name',
    wrong: [
      err('{p} can restrain {q} until the firm’s affairs are wound up', 'Missed the proviso to Section 53.', 'The proviso protects a partner who has bought the goodwill.', true),
      err('{p} can restrain {q} for ever, because a firm’s name dies with it', 'Thought a firm’s name can never be used again.', 'Goodwill can be sold with the name.'),
      err('{q} needs the consent of the Registrar', 'Added a step the Act does not have.', 'The Act needs no such consent.'),
    ],
    rule: 'Proviso to Section 53: a partner who has bought the goodwill of the firm may use the firm name.',
  },
  {
    id: 'restraint',
    text: 'While dissolving {firm}, its partners agree that none of them will carry on a similar business in the same city for two years.',
    answer: 'The agreement is valid if the restrictions are reasonable',
    wrong: [
      err('The agreement is void as a restraint of trade', 'Forgot the exception to the rule on restraint of trade.', 'Section 54 makes it valid, despite Section 27 of the Indian Contract Act, 1872, if the restrictions are reasonable.', true),
      err('The agreement is always valid, however wide', 'Dropped the test of reasonableness.', 'The restrictions must be reasonable.'),
      err('The agreement needs the approval of the court', 'Added a step the Act does not have.', 'The Act asks only that the restrictions be reasonable.'),
    ],
    rule: 'Section 54: partners may, upon or in anticipation of dissolution, agree not to carry on a similar business within a specified period or local limits, and the agreement is valid if the restrictions are reasonable.',
  },
  {
    id: 'seller',
    text: 'The goodwill of {firm} has been sold to {x} on dissolution, with no special agreement. {p}, a former partner, opens a competing shop, advertises it, and writes to the firm’s old customers asking for their custom.',
    answer: 'The shop and the advertising are allowed, but {p} may not solicit the firm’s old customers',
    wrong: [
      err('Everything {p} did is allowed, because the firm has ended', 'Overlooked the limit on soliciting.', 'Section 55(2) bars soliciting the firm’s old customers, unless the buyer agrees otherwise.', true),
      err('Nothing {p} did is allowed, because the goodwill was sold', 'Thought the sale of goodwill bars all competition.', 'Section 55(2) lets a partner compete and advertise.'),
      err('{p} may solicit customers, but may not advertise', 'Reversed the rule.', 'Advertising is allowed; soliciting is not.'),
    ],
    rule: 'Section 55(2): after the sale of goodwill a partner may carry on a competing business and advertise it, but, subject to agreement with the buyer, may not use the firm name, represent that the partner is carrying on the firm’s business, or solicit its old customers.',
  },
  {
    id: 'premium',
    text: '{x} paid a premium of {amt2} to join {firm} for a fixed term of five years. After one year the court dissolves the firm for the misconduct of {p}. {x} is not at fault, and the deed has nothing on premium.',
    answer: '{x} is entitled to the return of a reasonable part of the premium',
    wrong: [
      err('{x} is entitled to nothing, because a premium is never returned', 'Forgot Section 51.', 'Section 51 allows a return on premature dissolution of a fixed-term firm.', true),
      err('{x} is entitled to the whole premium in every case', 'Ignored the words "such part thereof as may be reasonable".', 'The amount depends on the terms of joining and the time served.'),
      err('{x} is entitled to it only if the firm made a profit', 'Added a condition the Act does not have.', 'Section 51 has no such condition.'),
    ],
    rule: 'Section 51: where a partner has paid a premium for a fixed term and the firm is dissolved before the term ends, otherwise than by death, the partner may get back a reasonable part of it, unless the dissolution is mainly due to that partner’s own misconduct or follows an agreement with no provision for return.',
  },
];

const AFTER_KEY: Record<string, string> = {
  finish: 'Valid: a partner’s authority continues so far as needed to finish transactions begun before dissolution',
  name: '{p} can restrain {q} until the firm’s affairs are completely wound up',
  bought: '{p} cannot restrain {q}, because a partner who bought the goodwill may use the firm name',
  restraint: 'The agreement is valid if the restrictions are reasonable',
  seller: 'The shop and the advertising are allowed, but {p} may not solicit the firm’s old customers',
  premium: '{x} is entitled to the return of a reasonable part of the premium',
};

export const mcqAfterDissolutionTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-after-dissolution',
  conceptId: 'c6',
  difficulty: 'medium',
  ask: 'What is the legal position?',
  scenarios: AFTER_CASES,
  key: AFTER_KEY,
  version: 2,
  hints: ['After dissolution the partners only wind up; new rights turn on the firm’s name, goodwill and premium.'],
});

// ---------------------------------------------------------------- tf: consequences (c6)

const AFTER_STATEMENTS: TfEntry[] = [
  { id: 'wind-up', text: 'On the dissolution of {firm}, every partner may insist that the firm’s property be used to pay its debts, and that any surplus be shared among the partners.', answer: true, reason: 'Section 46 gives every partner, or the partner’s representative, this right against all the others.', mistake: 'Thought only a court can order this.', why: 'The right belongs to each partner.' },
  { id: 'notice-any', text: 'Any partner of a dissolved firm may give public notice of the dissolution.', answer: true, reason: 'Section 45(2): notices may be given by any partner.', mistake: 'Thought all the partners must join in.', why: 'One partner can protect all by giving the notice.' },
  { id: 'unfinished', text: 'After dissolution, {p} can still bind the firm to complete a contract that was unfinished at dissolution.', answer: true, reason: 'Section 47 continues a partner’s authority so far as needed to wind up and to complete transactions begun but unfinished.', mistake: 'Thought all authority ends at once.', why: 'Winding up needs some authority to last.' },
  { id: 'goodwill', text: 'Goodwill is included in the assets of a dissolved firm, unless the partners have contracted otherwise.', answer: true, reason: 'Section 55(1): in settling the accounts of a firm after dissolution, the goodwill is included in the assets, and may be sold separately or with other property of the firm.', mistake: 'Thought goodwill dies with the firm.', why: 'Goodwill has a value that can be sold.' },
  { id: 'personal-profit', text: 'After {firm} is dissolved by the death of {r}, and before its affairs are wound up, {p} makes a private profit from a transaction in the firm’s name. Unless the partners have contracted otherwise, {p} must account for that profit.', answer: true, reason: 'Section 50 applies Section 16(a) to transactions by a surviving partner after a firm is dissolved by death and before its affairs are completely wound up.', mistake: 'Thought the duty to account ends with dissolution.', why: 'Section 50 keeps the duty alive during the winding up.' },
  { id: 'ends-all', text: 'All liability of the partners to third parties ends on the very day the firm is dissolved.', answer: false, reason: 'Section 45: partners stay liable for acts of any of them that would have been acts of the firm, until public notice of the dissolution is given.', mistake: 'Thought dissolution alone protects the partners.', why: 'Without public notice, third parties may still hold them liable.' },
  { id: 'new-business', text: 'After dissolution, {p} can bind the firm in a new line of business, because a partner’s authority continues.', answer: false, reason: 'Section 47 continues authority only so far as needed to wind up and to complete unfinished transactions.', mistake: 'Read the authority too widely.', why: 'New business is not winding up.' },
  { id: 'restraint-void', text: 'An agreement by partners, on dissolution, not to carry on a similar business within a stated area for a stated period is always void.', answer: false, reason: 'Section 54 makes such an agreement valid if the restrictions are reasonable, despite Section 27 of the Indian Contract Act, 1872.', mistake: 'Forgot the exception to the rule on restraint of trade.', why: 'Reasonable restraints on dissolution are allowed.' },
  { id: 'insolvent-binds', text: 'After dissolution, a firm is bound by the acts of a partner who has been adjudicated insolvent, in the same way as those of any other partner.', answer: false, reason: 'Proviso to Section 47: the firm is in no case bound by the acts of a partner who has been adjudicated insolvent.', mistake: 'Overlooked the proviso to Section 47.', why: 'An insolvent partner’s authority does not continue.' },
];

const AFTER_VERDICTS: Record<string, boolean> = { 'personal-profit': true, 'wind-up': true, 'notice-any': true, unfinished: true, goodwill: true, 'ends-all': false, 'new-business': false, 'restraint-void': false, 'insolvent-binds': false };

export const tfConsequencesTemplate = bankTf({
  id: 'L17.tf-consequences',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: AFTER_STATEMENTS,
  key: AFTER_VERDICTS,
  version: 2,
  hints: ['Dissolution starts the winding up; it does not end liability at once.'],
});

// ---------------------------------------------------------------- mcq: liability after dissolution (c6)

const LIABILITY_CASES: McqScenario[] = [
  {
    id: 'no-notice',
    text: '{firm} was dissolved on 1 April, but no public notice was given. On 20 April {p} buys goods worth {amt} from {t} in the firm’s name. {t} knows nothing of the dissolution. {q} is a former partner.',
    answer: '{q} is liable to {t}: partners stay liable until public notice is given',
    wrong: [
      err('{q} is not liable: the firm ended on 1 April', 'Thought dissolution alone ends liability.', 'Section 45 keeps partners liable until public notice.', true),
      err('Only {p} is liable, as the buyer in person', 'Overlooked liability for the act of another partner.', 'The partners are liable for acts that would have been acts of the firm.'),
      err('No one is liable, as the firm has no authority left', 'Thought the contract fails.', 'Section 45 protects third parties until public notice.'),
    ],
    rule: 'Section 45(1): despite dissolution, the partners continue to be liable to third parties for any act done by any of them that would have been an act of the firm if done before dissolution, until public notice of the dissolution is given.',
  },
  {
    id: 'notice',
    text: '{firm}, a registered firm, was dissolved on 1 April, and public notice was properly given on 5 April. On 20 April {p} buys goods worth {amt} from {t} in the firm’s name, as a new purchase. {q} is a former partner.',
    answer: '{q} is not liable: public notice ended the liability for later acts',
    wrong: [
      err('{q} is liable: a former partner is liable for every act of the others', 'Forgot the effect of public notice.', 'Section 45 keeps liability going only until public notice.', true),
      err('{q} is liable because {t} did not read the notice', 'Thought the third party must actually see the notice.', 'Public notice given in the manner of the Act is enough.'),
      err('{q} is liable for half of the price', 'Invented a share of liability.', 'After public notice {q} has no liability for a new act.'),
    ],
    rule: 'Section 45(1): liability for later acts lasts only until public notice of the dissolution is given, and a new purchase is not a step in winding up.',
  },
  {
    id: 'dead',
    text: '{firm} was dissolved by the death of {r} on 1 April, and no public notice was given. On 20 April {p} buys goods worth {amt} from {t} in the firm’s name.',
    answer: 'The estate of {r} is not liable for the purchase, though no public notice was given',
    wrong: [
      err('The estate of {r} is liable until public notice is given', 'Applied the main rule and missed the proviso.', 'The proviso to Section 45 protects the estate of a partner who dies.', true),
      err('The estate of {r} is liable, but only for half of the price', 'Invented a share of liability.', 'The estate has no liability for this later act.'),
      err('The estate of {r} is liable if {t} has dealt with the firm before', 'Added a condition the Act does not have.', 'The proviso has no such condition.'),
    ],
    rule: 'Proviso to Section 45(1): the estate of a partner who dies is not liable for acts done after the date on which the partner ceased to be a partner.',
  },
  {
    id: 'insolvent',
    text: '{firm} was dissolved when {r} was adjudicated insolvent on 1 April, and no public notice was given. On 20 April {p} buys goods worth {amt} from {t} in the firm’s name.',
    answer: 'The estate of {r} is not liable for the purchase, though no public notice was given',
    wrong: [
      err('The estate of {r} is liable until public notice is given', 'Applied the main rule and missed the proviso.', 'The proviso to Section 45 protects the estate of a partner adjudicated insolvent.', true),
      err('The estate of {r} is liable, but only for half of the price', 'Invented a share of liability.', 'The estate has no liability for this later act.'),
      err('The estate of {r} is liable if {t} has dealt with the firm before', 'Added a condition the Act does not have.', 'The proviso has no such condition.'),
    ],
    rule: 'Proviso to Section 45(1): the estate of a partner who is adjudicated insolvent is not liable for acts done after the date on which the partner ceased to be a partner.',
  },
  {
    id: 'how',
    text: '{firm}, a registered firm with its principal place of business at Coimbatore, has been dissolved, and {p} wants to give public notice of the dissolution.',
    answer: 'Notice to the Registrar of Firms, and publication in the Official Gazette and in at least one vernacular newspaper circulating in the district',
    wrong: [
      err('Notice to the Registrar of Firms alone', 'Stopped at the first half of the rule.', 'Section 72 also requires publication in the Official Gazette and a vernacular newspaper.', true),
      err('A letter to each customer of the firm', 'Mixed up actual notice with public notice.', 'Section 72 sets out how public notice is given.'),
      err('Publication in the firm’s own trade circular', 'Thought any publication will do.', 'Section 72 names the Official Gazette and a vernacular newspaper.'),
    ],
    rule: 'Section 72(a): for the dissolution of a registered firm, public notice is given by notice to the Registrar under Section 63 and by publication in the Official Gazette and in at least one vernacular newspaper circulating in the district of the firm’s place or principal place of business.',
  },
];

const LIABILITY_KEY: Record<string, string> = {
  'no-notice': '{q} is liable to {t}: partners stay liable until public notice is given',
  notice: '{q} is not liable: public notice ended the liability for later acts',
  dead: 'The estate of {r} is not liable for the purchase, though no public notice was given',
  insolvent: 'The estate of {r} is not liable for the purchase, though no public notice was given',
  how: 'Notice to the Registrar of Firms, and publication in the Official Gazette and in at least one vernacular newspaper circulating in the district',
};

export const mcqLiabilityTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-liability-after-dissolution',
  conceptId: 'c6',
  difficulty: 'complex',
  ask: 'What does the Act provide?',
  scenarios: LIABILITY_CASES,
  key: LIABILITY_KEY,
  conventions: ['Any purchase in the facts is of a kind that would have bound the firm before dissolution, and the seller did not know the partner lacked authority.'],
  version: 2,
  hints: ['Partners stay liable to third parties until public notice is given.', 'The estate of a partner who dies or becomes insolvent is protected without any notice.'],
});

// ---------------------------------------------------------------- tf: settlement (c7)

const SETTLE_STATEMENTS: TfEntry[] = [
  { id: 'first-outsiders', text: 'On the settlement of accounts of {firm}, debts to third parties are paid before anything is paid to the partners.', answer: true, reason: 'Section 48(b)(i) puts the firm’s debts to third parties first.', mistake: 'Thought the partners come first.', why: 'Outsiders are paid before those who own the firm.' },
  { id: 'loan-first', text: 'A partner’s loan to the firm is repaid before the partners’ capital.', answer: true, reason: 'Section 48(b) puts advances, as distinct from capital, at (ii), ahead of capital at (iii).', mistake: 'Thought a loan ranks with capital.', why: 'An advance is a debt of the firm to the partner.' },
  { id: 'losses', text: 'Losses of a dissolved firm are paid first out of profits, next out of capital, and lastly, if necessary, by the partners individually in their profit-sharing proportions.', answer: true, reason: 'That is the order in Section 48(a).', mistake: 'Thought losses fall first on the partners’ pockets.', why: 'Partners contribute only if profits and capital are not enough.' },
  { id: 'firm-property', text: 'The property of a firm is applied first in paying the firm’s debts, and a partner’s separate property first in paying that partner’s separate debts.', answer: true, reason: 'Section 49 gives this order, and any surplus of a partner’s share in the firm’s property goes to that partner’s separate debts, and any surplus of separate property to the firm’s debts.', mistake: 'Mixed up the two kinds of property.', why: 'Each set of creditors looks first to its own fund.' },
  { id: 'capital-ratio', text: 'The residue left after paying debts, advances and capital is divided among the partners in the ratio of their capitals.', answer: false, reason: 'Section 48(b)(iv) divides the residue in the proportions in which the partners were entitled to share profits.', mistake: 'Used the capital ratio for the residue.', why: 'The residue follows the profit-sharing ratio.' },
  { id: 'capital-first', text: 'Partners’ capital is repaid before debts to third parties, because the partners own the firm.', answer: false, reason: 'Section 48(b) puts third-party debts first, then advances, then capital.', mistake: 'Reversed the order.', why: 'Partners come last, after outsiders.' },
  { id: 'unchangeable', text: 'Partners can never agree to any other mode of settlement than the one in Section 48.', answer: false, reason: 'Section 48 applies subject to agreement by the partners.', mistake: 'Treated Section 48 as fixed.', why: 'The partners may agree otherwise among themselves.' },
  { id: 'no-contribution', text: 'A partner need never pay anything into a dissolved firm from personal money.', answer: false, reason: 'Under Section 48(a), if profits and capital do not cover the losses, the partners make up the rest individually in their profit-sharing proportions.', mistake: 'Treated a partner’s liability as limited to capital.', why: 'A partner of a firm has no limited liability.' },
];

const SETTLE_VERDICTS: Record<string, boolean> = { 'first-outsiders': true, 'loan-first': true, losses: true, 'firm-property': true, 'capital-ratio': false, 'capital-first': false, unchangeable: false, 'no-contribution': false };

export const tfSettlementTemplate = bankTf({
  id: 'L17.tf-settlement',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: SETTLE_STATEMENTS,
  key: SETTLE_VERDICTS,
  hints: ['Outsiders first, then partners’ advances, then capital, then the residue in the profit-sharing proportions.'],
});

// ---------------------------------------------------------------- mcq: the order of payment (c7)

const PAY = [
  'Debts of the firm to third parties',
  'Advances made by partners, as distinct from capital',
  'Amounts due to partners on account of capital',
  'The residue, divided in the profit-sharing proportions',
] as const;

const PAY_BEFORE: Record<string, string> = {
  [PAY[0]]: 'third parties are always paid before any partner',
  [PAY[1]]: 'an advance is a debt of the firm, which ranks ahead of capital',
  [PAY[2]]: 'there is a residue only after capital has been repaid',
};

function payRank(text: string): number {
  const rules: [RegExp, number][] = [
    [/third parties/, 1],
    [/^Advances/, 2],
    [/on account of capital/, 3],
    [/^The residue/, 4],
  ];
  return rules.find(([re]) => re.test(text))?.[1] ?? 0;
}

const PAY_ASK = 'Arrange these in the order in which the assets of the firm are applied:';

export const mcqSettlementOrderTemplate: Template<McqQuestion> = {
  ...meta('L17.mcq-settlement-order', 'c7', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const order = [...PAY];
    const shown = rng.shuffle(order);
    if (shown.every((s, i) => s === order[i])) return null;
    const errors = neighbourSwaps(order).map(({ at, seq }) => {
      const first = order[at] ?? '';
      const second = order[at + 1] ?? '';
      return err(sequenceText(shown, seq), `Put “${second}” before “${first}”.`, `“${first}” comes first: ${PAY_BEFORE[first] ?? ''}.`, at === 0 ? true : undefined);
    });
    const list = shown.map((s, i) => `${ROMAN[i]} ${s}`).join('\n');
    return mcqBody(rng, {
      prompt: { text: `${v.firm} is dissolved, and its assets have been sold.\n\n${PAY_ASK}\n${list}` },
      conventions: [ACT, 'The partners have made no agreement that varies Section 48.'],
      hints: ['Outsiders before partners.', 'Among the partners’ claims, a loan before capital, and the residue last.'],
      working: [{ title: 'The order in Section 48(b)', text: order.map((s) => `${ROMAN[shown.indexOf(s)]} ${s}`).join(', then ') + '.' }],
      explanation: `${sequenceText(shown, order)}. Section 48(b) applies the assets to third-party debts, then partners’ advances, then capital, then divides the residue in the profit-sharing proportions.`,
      correct: sequenceText(shown, order),
      errors,
    });
  },
  verify(q) {
    if (q.conventions[0] !== ACT || !q.prompt.text.includes(PAY_ASK)) return false;
    const shown = readLabelled(q.prompt.text);
    if (shown.length !== 4 || shown.some((s) => payRank(s) === 0)) return false;
    const sorted = [...shown].sort((a, b) => payRank(a) - payRank(b));
    return mcqOk(q, sequenceText(shown, sorted));
  },
};

// ---------------------------------------------------------------- amounts (c7)

const UNIT = 60000;
const RATIOS: [number, number][] = [
  [3, 2],
  [2, 1],
  [3, 1],
  [4, 1],
];

/** Every rupee figure in the text, in order. */
export function figures(text: string): number[] {
  return [...text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

const ratioOf = (text: string): [number, number] | null => {
  const m = /in the ratio (\d+):(\d+)/.exec(text);
  return m === null ? null : [Number(m[1]), Number(m[2])];
};

const conventionsSettle = [ACT, 'The partners have made no agreement that varies Section 48. All figures are final, and there are no costs of realisation.'];

export const mcqSettlementAmountTemplate: Template<McqQuestion> = {
  ...meta('L17.mcq-settlement-amount', 'c7', 'mcq', 'complex', 1),
  generate(rng: Rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const [a, b] = rng.pick(RATIOS);
    const whole = a + b;
    const debts = UNIT * rng.int(3, 12);
    const loan = UNIT * rng.int(1, 4);
    const capP = UNIT * rng.int(4, 12);
    const capQ = UNIT * rng.int(4, 12);
    const residue = UNIT * rng.int(1, 6);
    const cash = debts + loan + capP + capQ + residue;
    const shareP = (residue * a) / whole;
    const right = loan + capP + shareP;
    const errors = [
      err(rupees(capP + shareP), 'Left out the loan to the firm.', 'The loan is repaid under Section 48(b)(ii), before capital.', true),
      err(rupees(loan + capP + residue / 2), 'Divided the residue equally.', 'The residue goes in the profit-sharing proportions.'),
      err(rupees(((cash - debts) * a) / whole), 'Shared everything left after the creditors in the profit-sharing proportions.', 'Advances and capital are repaid first; only the residue follows the profit-sharing proportions.'),
      err(rupees(loan + capP + ((residue + debts) * a) / whole), 'Paid the partners without first deducting the creditors.', 'The third-party debts come first, so they reduce the residue.'),
    ];
    return mcqBody(rng, {
      prompt: {
        text: `${v.firm} is dissolved. ${v.p} and ${v.q} share profits in the ratio ${a}:${b}. The assets realise ${rupees(cash)}. The firm owes ${rupees(debts)} to outside creditors and ${rupees(loan)} to ${v.p} for a loan. The capital accounts stand at ${rupees(capP)} for ${v.p} and ${rupees(capQ)} for ${v.q}.\n\nHow much does ${v.p} receive in all under Section 48?`,
      },
      conventions: conventionsSettle,
      hints: ['Pay the creditors, then the loan, then the capitals.', 'What is left is the residue: divide it in the profit-sharing ratio.'],
      working: [
        { title: 'Residue', text: `${rupees(cash)} less ${rupees(debts)} creditors, ${rupees(loan)} loan and ${rupees(capP + capQ)} capital leaves ${rupees(residue)}.` },
        { title: 'Receipt', text: `${v.p} receives the loan ${rupees(loan)}, capital ${rupees(capP)} and ${a}/${whole} of the residue, ${rupees(shareP)}: ${rupees(right)}.` },
      ],
      explanation: `${v.p} receives ${rupees(right)}: the loan, the capital and ${a}/${whole} of the residue of ${rupees(residue)}.`,
      correct: rupees(right),
      errors,
    });
  },
  verify(q) {
    const ratio = ratioOf(q.prompt.text);
    const n = figures(q.prompt.text);
    if (ratio === null || n.length !== 5) return false;
    const [a, b] = ratio;
    const [cash, debts, loan, capP, capQ] = n as [number, number, number, number, number];
    const residue = cash - debts - loan - capP - capQ;
    // Work the other partner's receipt, and take it from what is left after the creditors.
    const otherGets = capQ + (residue * b) / (a + b);
    return residue > 0 && mcqOk(q, rupees(cash - debts - otherGets));
  },
};

export const mcqSettlementDeficiencyTemplate: Template<McqQuestion> = {
  ...meta('L17.mcq-settlement-deficiency', 'c7', 'mcq', 'complex', 1),
  generate(rng: Rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const [a, b] = rng.pick(RATIOS);
    const whole = a + b;
    const n = rng.pick([10, 12, 15, 20]);
    const total = UNIT * n;
    const k = rng.int(3, n - 3);
    const capP = UNIT * k;
    const capQ = total - capP;
    const loss = UNIT * rng.int(1, Math.floor(n / 4));
    const debts = UNIT * rng.int(3, 10);
    const cash = debts + total - loss;
    const lossP = (loss * a) / whole;
    const right = capP - lossP;
    if (right <= 0 || capQ - (loss * b) / whole <= 0) return null;
    const errors = [
      err(rupees(((total - loss) * capP) / total), 'Paid the capitals rateably out of what was left.', 'A capital deficiency is a loss, borne in the profit-sharing proportions under Section 48(a).', true),
      err(rupees(capP - loss / 2), 'Shared the loss equally.', 'Losses follow the profit-sharing proportions.'),
      ...(capP > ((loss + debts) * a) / whole ? [err(rupees(capP - ((loss + debts) * a) / whole), 'Charged the creditors to the partners as a loss as well.', 'The creditors were paid from the assets; only the shortfall on capital is a loss.')] : []),
      err(rupees(capP), 'Repaid the capital in full.', 'There is not enough left to repay the capitals in full.'),
    ];
    return mcqBody(rng, {
      prompt: {
        text: `${v.firm} is dissolved. ${v.p} and ${v.q} share profits and losses in the ratio ${a}:${b}. The assets realise ${rupees(cash)}. The firm owes ${rupees(debts)} to outside creditors. The capital accounts stand at ${rupees(capP)} for ${v.p} and ${rupees(capQ)} for ${v.q}. There are no profits or reserves.\n\nHow much does ${v.p} receive on account of capital under Section 48?`,
      },
      conventions: conventionsSettle,
      hints: ['Pay the creditors first and see what is left for the capitals.', 'The shortfall is a loss: share it in the profit-sharing ratio and charge it to the capitals.'],
      working: [
        { title: 'The deficiency', text: `After the creditors, ${rupees(cash - debts)} is left against capitals of ${rupees(total)}, a deficiency of ${rupees(loss)}.` },
        { title: 'Sharing it', text: `${v.p} bears ${a}/${whole} of it, ${rupees(lossP)}, and receives ${rupees(capP)} less ${rupees(lossP)}: ${rupees(right)}.` },
      ],
      explanation: `${v.p} receives ${rupees(right)}: a deficiency of capital is a loss under Section 48(a), borne in the profit-sharing proportions.`,
      correct: rupees(right),
      errors,
    });
  },
  verify(q) {
    const ratio = ratioOf(q.prompt.text);
    const n = figures(q.prompt.text);
    if (ratio === null || n.length !== 4) return false;
    const [a, b] = ratio;
    const [cash, debts, capP, capQ] = n as [number, number, number, number];
    const left = cash - debts;
    const shortfall = capP + capQ - left;
    // The other partner's final capital is taken from what is left for the two capitals.
    const otherGets = capQ - (shortfall * b) / (a + b);
    return shortfall > 0 && mcqOk(q, rupees(left - otherGets));
  },
};

// ---------------------------------------------------------------- long: the mode of settlement (c7)

const SETTLE_PROMPTS = [
  (v: Record<string, string>) => `${v.firm} has been dissolved. Explain to ${v.p}, one of its partners, how the accounts are settled under Section 48 of the Indian Partnership Act, 1932.`,
  (v: Record<string, string>) => `State the rules for settling accounts between partners after the dissolution of a firm, so that the partners of ${v.firm} know who is paid, and in what order.`,
  (v: Record<string, string>) => `${v.q} says that partners should be repaid their capital before outside creditors. Explain the correct mode of settlement of accounts after dissolution.`,
];

export const longSettlementTemplate = longTemplate({
  id: 'L17.long-settlement',
  conceptId: 'c7',
  difficulty: 'medium',
  marks: 5,
  build: (v, rng) => ({
    prompt: rng.pick(SETTLE_PROMPTS)(v),
    hints: ['Take Section 48(a) on losses first, then the four steps of Section 48(b).'],
    working: 'Losses and how they are met; then the four applications of the assets in order. All of this is subject to agreement between the partners.',
    explanation: 'Subject to agreement, losses are met from profits, capital and then the partners; the assets go to outsiders, advances, capital and the residue, in that order.',
    steps: [
      { text: 'Losses (Section 48(a)): subject to agreement, losses, including deficiencies of capital, are paid first out of profits, next out of capital, and lastly, if necessary, by the partners individually in their profit-sharing proportions.', marks: 1 },
      { text: 'Third-party debts (Section 48(b)(i)): the assets, including sums the partners contribute to make up a deficiency of capital, are applied first in paying the firm’s debts to third parties.', marks: 1 },
      { text: 'Advances (Section 48(b)(ii)): next, each partner is paid rateably what is due from the firm for advances, as distinct from capital.', marks: 1 },
      { text: 'Capital (Section 48(b)(iii)): next, each partner is paid rateably what is due on account of capital.', marks: 1 },
      { text: 'Residue (Section 48(b)(iv)): any residue is divided among the partners in the proportions in which they were entitled to share profits.', marks: 1 },
    ],
  }),
  check: () => [/^Losses \(Section 48\(a\)\): /, /^Third-party debts \(Section 48\(b\)\(i\)\): /, /^Advances \(Section 48\(b\)\(ii\)\): /, /^Capital \(Section 48\(b\)\(iii\)\): /, /^Residue \(Section 48\(b\)\(iv\)\): /],
});

export const settlementTemplates: Template[] = [
  mcqAfterDissolutionTemplate,
  tfConsequencesTemplate,
  mcqLiabilityTemplate,
  tfSettlementTemplate,
  mcqSettlementOrderTemplate,
  mcqSettlementAmountTemplate,
  mcqSettlementDeficiencyTemplate,
  longSettlementTemplate,
] as Template[];

