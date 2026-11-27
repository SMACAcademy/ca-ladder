/**
 * L16 relations of partners to one another: mutual rights and duties (c1: Sections 9 to 13) and the
 * firm's property and personal profits (c2: Sections 14 to 16). The two figure templates print the
 * amounts, and their verify works the answer again from the printed prompt.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, SILENT, bankMcq, bankTf, err, mcqBody, mcqOk, meta, pickVars, rupees, type Body, type McqScenario, type TfEntry } from './L16.shared';

// ---------------------------------------------------------------- mcq: mutual rights (c1)

const RIGHTS: McqScenario[] = [
  {
    id: 'salary',
    text: '{a} works full time in {firm}, while {b} and {c} only visit now and then. At the year end {a} claims a salary of {small} for the work done.',
    answer: '{a} gets no salary: a partner is not entitled to remuneration for taking part in the business.',
    wrong: [
      err('{a} gets the salary, because {a} did more work than the others.', 'Paid a partner like an employee.', 'Section 13(a): unless the contract provides for it, a partner gets no remuneration, however much work the partner does.', true),
      err('{a} gets a reasonable sum fixed by the majority of the partners.', 'Let a majority create a salary.', 'A salary needs a contract between the partners; Section 13(a) gives none.'),
      err('{a} gets a larger share of the profit in place of the salary.', 'Thought extra work changes the profit share.', 'Section 13(b): profits are shared equally unless the contract says otherwise.'),
    ],
    rule: 'Section 13(a): subject to contract, a partner is not entitled to receive remuneration for taking part in the conduct of the business.',
  },
  {
    id: 'interest',
    text: 'The partnership agreement of {firm} allows interest on capital at 10% a year. {a} has {amt} in capital. This year the firm makes a loss and has no profits from earlier years. {a} demands the interest.',
    answer: '{a} gets no interest this year: interest on capital is payable only out of profits.',
    wrong: [
      err('{a} must be paid the interest, as an expense of the firm.', 'Treated interest on capital as an expense.', 'Section 13(c): such interest is payable only out of profits, and there are none.', true),
      err('{a} must be paid the interest, but at 6% a year instead of 10%.', 'Used the rate for advances.', 'The 6% rate in Section 13(d) is for advances beyond agreed capital, not for capital.'),
      err('{a} must be paid the interest out of the capital of the other partners.', 'Charged the interest to the other partners’ capital.', 'Section 13(c) allows payment only out of profits.'),
    ],
    rule: 'Section 13(c): where a partner is entitled to interest on capital subscribed, the interest is payable only out of profits.',
  },
  {
    id: 'ordinary',
    text: '{a} and {b} want {firm} to change its supplier of packing material. {c} disagrees, and all three discuss the matter fully.',
    answer: 'The majority decides: a difference on an ordinary matter goes by the majority, after each partner has been heard.',
    wrong: [
      err('The change needs the consent of all the partners.', 'Applied the rule for a change in the nature of the business.', 'Section 12(c): a difference on an ordinary matter may be decided by a majority.', true),
      err('{c} may block the change, because any one partner has a veto.', 'Gave each partner a veto.', 'Section 12(c) gives the decision to the majority.'),
      err('The matter must go to a court, because the partners disagree.', 'Thought every dispute needs a court.', 'The Act lets the majority decide ordinary matters.'),
    ],
    rule: 'Section 12(c): a difference on ordinary matters connected with the business may be decided by a majority of the partners, and every partner has the right to express an opinion before the matter is decided.',
  },
  {
    id: 'nature',
    text: '{firm} deals in {goods}. {a} and {b} vote to give that up and run a hotel instead. {c} objects.',
    answer: 'The change cannot be made: a change in the nature of the business needs the consent of all the partners.',
    wrong: [
      err('The change stands, because the majority decides differences between partners.', 'Applied the majority rule to the nature of the business.', 'Section 12(c): the majority rule covers ordinary matters only; no change in the nature of the business without the consent of all.', true),
      err('The change stands if {a} and {b} pay {c} for the share in the firm.', 'Thought the objector can be bought out without consent.', 'The Act asks for consent of all the partners, not payment to the objector.'),
      err('The change stands, and {c} must either accept it or retire.', 'Thought the objector’s only choice is to leave.', 'Section 12(c) protects the objector: the change cannot be made.'),
    ],
    rule: 'Section 12(c): no change may be made in the nature of the business without the consent of all the partners.',
  },
  {
    id: 'books',
    text: '{c} takes no part in the daily work of {firm} and asks to see and copy its books. {a} refuses, saying that only working partners may do so.',
    answer: '{c} has the right to have access to the books and to inspect and copy them.',
    wrong: [
      err('{c} has no right to the books, because only working partners have it.', 'Confined the right to working partners.', 'Section 12(d) gives the right to every partner.', true),
      err('{c} may read the books but may not copy them.', 'Cut the right down to reading.', 'Section 12(d) covers access, inspection and copying.'),
      err('{c} may see the books only if the majority agrees.', 'Made the right depend on a vote.', 'The right belongs to each partner; it is not an ordinary matter for a vote.'),
    ],
    rule: 'Section 12(d): subject to contract, every partner has a right to have access to and to inspect and copy any of the books of the firm.',
  },
  {
    id: 'neglect',
    text: 'After repeated warnings, {a} wilfully leaves the godown of {firm} unlocked at night. Stock worth {small} is stolen.',
    answer: '{a} must indemnify the firm for the loss, because it was caused by wilful neglect.',
    wrong: [
      err('All the partners bear the loss equally, as an ordinary business loss.', 'Treated wilful neglect as a business risk.', 'Section 13(f): a loss caused by a partner’s wilful neglect in the conduct of the business falls on that partner.', true),
      err('The firm must indemnify {a}, who was acting in the business.', 'Reversed the indemnity.', 'The firm’s indemnity covers ordinary and proper conduct, not wilful neglect.'),
      err('{a} is liable only if {a} acted fraudulently.', 'Limited the indemnity to fraud.', 'Section 10 covers fraud; Section 13(f) separately covers wilful neglect.'),
    ],
    rule: 'Section 13(f): subject to contract, a partner shall indemnify the firm for any loss caused to it by the partner’s wilful neglect in the conduct of the business.',
  },
  {
    id: 'emergency',
    text: 'A flood threatens the godown of {firm} at night. {a} cannot reach the other partners and pays {small} from {a}’s own pocket to move the stock, as a person of ordinary prudence would do with such goods.',
    answer: 'The firm must indemnify {a} for the {small}, as it was paid in an emergency to protect the firm from loss.',
    wrong: [
      err('The firm need not pay, because the other partners did not consent.', 'Required consent in an emergency.', 'Section 13(e)(ii) covers exactly the act done without time to ask.', true),
      err('{a} bears the whole {small}, having chosen to pay it.', 'Treated the payment as a gift.', 'The payment protected the firm, so the firm must indemnify.'),
      err('{a} may recover the {small} only if the firm makes a profit this year.', 'Made the indemnity depend on profits.', 'Only interest on capital is tied to profits; the indemnity is not.'),
    ],
    rule: 'Section 13(e)(ii): the firm shall indemnify a partner for payments made in doing such act, in an emergency, for protecting the firm from loss, as a person of ordinary prudence would do in the person’s own case in similar circumstances.',
  },
];

const RIGHTS_KEY: Record<string, string> = {
  salary: '{a} gets no salary: a partner is not entitled to remuneration for taking part in the business.',
  interest: '{a} gets no interest this year: interest on capital is payable only out of profits.',
  ordinary: 'The majority decides: a difference on an ordinary matter goes by the majority, after each partner has been heard.',
  nature: 'The change cannot be made: a change in the nature of the business needs the consent of all the partners.',
  books: '{c} has the right to have access to the books and to inspect and copy them.',
  neglect: '{a} must indemnify the firm for the loss, because it was caused by wilful neglect.',
  emergency: 'The firm must indemnify {a} for the {small}, as it was paid in an emergency to protect the firm from loss.',
};

export const mcqMutualRightsTemplate = bankMcq({
  id: 'L16.mcq-mutual-rights',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'What is the position under the Act?',
  scenarios: RIGHTS,
  key: RIGHTS_KEY,
  conventions: [SILENT],
  hints: ['Sections 12 and 13 give the rules that apply when the agreement is silent.', 'Ask whether the matter is about running the business or about money between the partners.'],
});

// ---------------------------------------------------------------- tf: general duties (c1)

const DUTIES: TfEntry[] = [
  { id: 'faithful', text: 'The partners of {firm} are bound to carry on its business to the greatest common advantage and to be just and faithful to each other.', answer: true, reason: 'Section 9 binds partners to carry on the business to the greatest common advantage, to be just and faithful to each other, and to render true accounts and full information.', mistake: 'Thought partners owe each other only what the agreement states.', why: 'Section 9 lays these duties on every partner.' },
  { id: 'info', text: '{a} of {firm} must render true accounts and full information of all things affecting the firm to {b}, a fellow partner.', answer: true, reason: 'Section 9 requires partners to render true accounts and full information of all things affecting the firm to any partner or the partner’s legal representative.', mistake: 'Thought information need be given only when the firm’s books are audited.', why: 'The duty is owed to any partner at all times.' },
  { id: 'fraud', text: 'If {a} causes loss to {firm} by fraud in the conduct of its business, {a} must indemnify the firm.', answer: true, reason: 'Section 10 requires every partner to indemnify the firm for any loss caused by the partner’s fraud in the conduct of the business.', mistake: 'Thought all partners share a loss caused by fraud.', why: 'The partner who committed the fraud must make the loss good.' },
  { id: 'course', text: 'The mutual rights of the partners of {firm} may be fixed by a contract implied by their course of dealing.', answer: true, reason: 'Section 11(1) allows the mutual rights and duties of partners to be determined by contract, which may be express or implied by a course of dealing.', mistake: 'Thought only a written agreement counts.', why: 'A contract between partners may be implied by a course of dealing.' },
  { id: 'other-business', text: 'The partners of {firm} may validly agree that {a} shall carry on no other business while {a} is a partner.', answer: true, reason: 'Section 11(2) allows such a term despite Section 27 of the Indian Contract Act, 1872.', mistake: 'Thought every restraint on a trade is void.', why: 'Section 11(2) saves this restraint during the partnership.' },
  { id: 'no-vary', text: 'The agreed rights of the partners of {firm} cannot be varied, even with the consent of all the partners.', answer: false, reason: 'Section 11(1) allows the contract between partners to be varied by the consent of all the partners.', mistake: 'Thought a partnership agreement is fixed for ever.', why: 'All the partners together may change it.' },
  { id: 'restraint-void', text: 'A term that {a} shall carry on no other business while a partner in {firm} is void as a restraint of trade.', answer: false, reason: 'Section 11(2) makes such a term valid, despite Section 27 of the Indian Contract Act, 1872.', mistake: 'Applied the general rule on restraint of trade.', why: 'Section 11(2) is an express exception to it.' },
  { id: 'no-info', text: '{a} need give information about {firm} to {b}, a fellow partner, only if {b} works in the business.', answer: false, reason: 'Section 9 requires true accounts and full information to any partner, working or not.', mistake: 'Confined the duty to working partners.', why: 'The Act says any partner.' },
  { id: 'fraud-shared', text: 'A loss caused to {firm} by the fraud of {a} in the conduct of its business is shared equally by all the partners, with no claim against {a}.', answer: false, reason: 'Section 10 requires the partner who committed the fraud to indemnify the firm for the loss.', mistake: 'Treated a fraud as a business loss.', why: 'The fraudulent partner must make the loss good.' },
  { id: 'diligence', text: 'A partner in {firm} may leave the business unattended, as the Act lays no duty of diligence on partners.', answer: false, reason: 'Section 12(b) binds every partner, subject to contract, to attend diligently to the partner’s duties in the conduct of the business.', mistake: 'Thought only employees owe diligence.', why: 'Section 12(b) lays this duty on partners.' },
];

const DUTIES_KEY: Record<string, boolean> = { faithful: true, info: true, fraud: true, course: true, 'other-business': true, 'no-vary': false, 'restraint-void': false, 'no-info': false, 'fraud-shared': false, diligence: false };

export const tfMutualDutiesTemplate = bankTf({
  id: 'L16.tf-mutual-duties',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: DUTIES,
  key: DUTIES_KEY,
  conventions: [SILENT],
  hints: ['Sections 9 to 11 set the general duties and allow the partners to settle their rights by contract.'],
});

// ---------------------------------------------------------------- mcq: sharing a profit (c1)

const SHARE_ASK = 'How much of the profit does the first-named partner receive?';

/** The first-named partner's amount, right and under each named slip. */
const shareFigures = (profit: number, salary: number) => ({
  equal: profit / 3,
  capital: (profit * 4) / 9,
  salaryFirst: (profit - salary) / 3 + salary,
  workers: profit / 2,
  afterSalary: (profit - salary) / 3,
});

export const mcqProfitShareTemplate: Template<McqQuestion> = {
  ...meta('L16.mcq-profit-share', 'c1', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const unit = rng.step(100000, 400000, 50000);
    const profit = 9 * rng.step(30000, 90000, 5000);
    const salary = rng.step(2, 4, 1) * 30000;
    const f = shareFigures(profit, salary);
    const correct = rupees(f.equal);
    return mcqBody(rng, {
      prompt: { text: `${v.a}, ${v.b} and ${v.c} are partners in ${v.firm}. Their capitals are ${rupees(4 * unit)}, ${rupees(3 * unit)} and ${rupees(2 * unit)} in that order. ${v.a} and ${v.b} work in the business and ${v.c} does not. The profit for the year is ${rupees(profit)}. ${v.a} claims a salary of ${rupees(salary)} out of it.\n\n${SHARE_ASK}` },
      conventions: [ACT, SILENT, 'No interest on capital is allowed.'],
      hints: ['What does Section 13 say about remuneration?', 'How are profits shared when the agreement is silent?'],
      working: [{ title: 'Apply the rule', text: `Section 13(a): no salary. Section 13(b): equal shares, whatever the capitals. ${rupees(profit)} ÷ 3 = ${correct}.` }],
      explanation: `Partners share profits equally unless the contract says otherwise, and a partner gets no salary, so each receives ${correct}.`,
      correct,
      errors: [
        err(rupees(f.capital), 'Shared the profit in the ratio of capitals.', 'Section 13(b) shares profits equally, whatever each partner put in.', true),
        err(rupees(f.salaryFirst), 'Paid the salary first and shared the rest.', 'Section 13(a): no remuneration unless the contract gives it.'),
        err(rupees(f.workers), 'Left out the partner who does not work.', 'A partner who does not work still shares equally in the profit.'),
        err(rupees(f.afterSalary), 'Took the salary off the profit and gave only a third of the rest.', 'Section 13(a): no salary is paid, so nothing comes off before the profit is shared equally.'),
      ],
    });
  },
  verify(q) {
    const nums = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const profit = nums[3];
    if (profit === undefined || nums.length !== 5 || q.conventions[0] !== ACT) return false;
    return mcqOk(q, rupees(Math.round(profit / 3)));
  },
};

// ---------------------------------------------------------------- mcq: interest on an advance (c1)

const MONTHS = [3, 4, 5, 6, 8, 9, 10] as const;
const WORDS: Record<number, string> = { 3: 'three', 4: 'four', 5: 'five', 6: 'six', 8: 'eight', 9: 'nine', 10: 'ten' };
const NUMBER_OF = Object.fromEntries(Object.entries(WORDS).map(([n, w]) => [w, Number(n)])) as Record<string, number>;

export const mcqAdvanceInterestTemplate: Template<McqQuestion> = {
  ...meta('L16.mcq-advance-interest', 'c1', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const capital = rng.step(300000, 900000, 100000);
    const advance = rng.step(40000, 400000, 20000);
    const n = rng.pick(MONTHS);
    const correct = (advance * 6 * n) / 1200;
    return mcqBody(rng, {
      prompt: { text: `${v.a}, a partner in ${v.firm}, has paid in the agreed capital of ${rupees(capital)}. For the purposes of the business, ${v.a} then advances a further ${rupees(advance)} to the firm. The advance is repaid after ${WORDS[n] ?? ''} months. The firm makes a loss for the year.\n\nWhat interest is ${v.a} entitled to on the advance?` },
      conventions: [ACT, SILENT, 'Interest is simple, and counted in whole months.'],
      hints: ['An advance beyond the agreed capital is not capital. Which clause of Section 13 covers it?', 'Interest runs only for the months the advance is outstanding.'],
      working: [{ title: 'Apply the rule', text: `Section 13(d): 6% a year on the advance. ${rupees(advance)} × 6% × ${n}/12 = ${rupees(correct)}. The loss does not matter, because only interest on capital is tied to profits.` }],
      explanation: `A payment or advance beyond the agreed capital carries interest at 6% a year, whether or not the firm makes a profit: ${rupees(correct)}.`,
      correct: rupees(correct),
      errors: [
        err('Nothing, because the firm has made a loss.', 'Applied the profits rule for interest on capital to an advance.', 'Section 13(c) ties interest on capital to profits; Section 13(d) has no such limit.', true),
        err(rupees((advance * 6) / 100), 'Charged a full year’s interest.', `The advance was outstanding for only ${n} months.`),
        err(rupees(((capital + advance) * 6 * n) / 1200), 'Reckoned the interest on the capital and the advance together.', 'Section 13(d) gives interest only on the amount beyond the agreed capital.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const advance = /a further ₹ ([\d,]+)/.exec(t)?.[1];
    const n = NUMBER_OF[/after (\w+) months/.exec(t)?.[1] ?? ''];
    if (advance === undefined || n === undefined) return false;
    return mcqOk(q, rupees(Math.round((Number(advance.replace(/,/g, '')) * n) / 200)));
  },
};

// ---------------------------------------------------------------- mcq: property of the firm (c2)

const PROPERTY: McqScenario[] = [
  {
    id: 'bought',
    text: '{firm} buys a godown for {amt} with money from the firm’s bank account, and the sale deed is taken in the name of {a}. Nothing shows any contrary intention.',
    answer: 'Yes: property acquired with the firm’s money is deemed to have been acquired for the firm.',
    wrong: [
      err('No: the godown belongs to {a}, in whose name it stands.', 'Went by the name on the deed.', 'Section 14: unless a contrary intention appears, property bought with the firm’s money is the firm’s.', true),
      err('No: a firm cannot own immovable property.', 'Thought a firm can hold only movables.', 'Section 14 covers all property and rights and interests in property.'),
      err('No: only what was brought in when the firm began is its property.', 'Limited firm property to the opening stock.', 'Section 14 also covers property acquired later for the firm.'),
    ],
    rule: 'Section 14: unless a contrary intention appears, property and rights and interests in property acquired with money belonging to the firm are deemed to have been acquired for the firm.',
  },
  {
    id: 'brought',
    text: 'When {firm} is formed, {a} brings a shop into the stock of the firm as part of {a}’s capital. The shop stays in {a}’s name in the municipal records.',
    answer: 'Yes: property originally brought into the stock of the firm is property of the firm.',
    wrong: [
      err('No: the shop remains {a}’s, because the municipal records show {a}’s name.', 'Went by the name in the records.', 'Section 14 asks whether it was brought into the stock of the firm.', true),
      err('No: only property bought by the firm itself is its property.', 'Left out property brought in by partners.', 'Section 14 opens with property originally brought into the stock of the firm.'),
      err('No: the shop belongs to {a} until the firm is closed.', 'Thought a contribution is only a loan to the firm.', 'Property brought in as capital becomes property of the firm.'),
    ],
    rule: 'Section 14: subject to contract, the property of the firm includes all property originally brought into the stock of the firm.',
  },
  {
    id: 'goodwill',
    text: '{firm} has built up a strong name among customers. When the partners value the assets, {b} says that the goodwill is no asset of the firm, as it cannot be touched.',
    answer: 'Yes: the property of the firm includes the goodwill of the business.',
    wrong: [
      err('No: goodwill is not property, because it cannot be touched.', 'Thought property must be tangible.', 'Section 14 expressly includes the goodwill of the business.', true),
      err('No: goodwill belongs to the partner who earned it.', 'Gave goodwill to one partner.', 'Goodwill of the business is the firm’s.'),
      err('No: goodwill counts only if it was paid for.', 'Limited goodwill to purchased goodwill.', 'Section 14 draws no such line.'),
    ],
    rule: 'Section 14: the property of the firm includes the goodwill of the business.',
  },
  {
    id: 'used',
    text: '{a} owns a shop and lets {firm} use it without rent. The partners have agreed in writing that the shop remains {a}’s own.',
    answer: 'No: the partners agreed that it stays {a}’s, and use by the firm alone does not make it the firm’s.',
    wrong: [
      err('Yes: everything used in the firm’s business is property of the firm.', 'Treated use as ownership.', 'Section 14 is subject to contract, and the partners agreed otherwise.', true),
      err('Yes: the shop became the firm’s when no rent was charged.', 'Thought free use transfers ownership.', 'Letting a firm use a shop free does not transfer it.'),
      err('Yes: a partner cannot own anything used by the firm.', 'Thought a partner can hold nothing apart from the firm.', 'A partner may let the firm use the partner’s own property.'),
    ],
    rule: 'Section 14 applies subject to contract. The partners agreed that the shop remains {a}’s, so it is not property of the firm.',
  },
];

const PROPERTY_KEY: Record<string, string> = {
  bought: 'Yes: property acquired with the firm’s money is deemed to have been acquired for the firm.',
  brought: 'Yes: property originally brought into the stock of the firm is property of the firm.',
  goodwill: 'Yes: the property of the firm includes the goodwill of the business.',
  used: 'No: the partners agreed that it stays {a}’s, and use by the firm alone does not make it the firm’s.',
};

export const mcqFirmPropertyTemplate = bankMcq({
  id: 'L16.mcq-firm-property',
  conceptId: 'c2',
  difficulty: 'easy',
  ask: 'Is this property of the firm?',
  scenarios: PROPERTY,
  key: PROPERTY_KEY,
  hints: ['Section 14 asks how the property came to the firm, not whose name it stands in.', 'Ask whether the partners have agreed anything different.'],
});

// ---------------------------------------------------------------- mcq: personal profits (c2)

const PROFITS: McqScenario[] = [
  {
    id: 'commission',
    text: '{a}, a partner in {firm}, buys {goods} for the firm and privately takes a commission of {small} from the supplier.',
    answer: 'Yes: a profit from a transaction of the firm must be accounted for and paid to the firm.',
    wrong: [
      err('No: the commission came from the supplier, so the firm lost nothing.', 'Asked whether the firm suffered a loss.', 'Section 16(a) turns on the profit the partner made, not on any loss to the firm.', true),
      err('No: a partner may keep what a third party chooses to pay.', 'Treated the commission as a private gift.', 'It arose from a transaction of the firm.'),
      err('No: {a} need only tell the other partners about it.', 'Thought disclosure alone is enough.', 'Section 16(a) requires the partner to account for the profit and pay it to the firm.'),
    ],
    rule: 'Section 16(a): subject to contract, a partner who derives any profit from any transaction of the firm must account for that profit and pay it to the firm.',
  },
  {
    id: 'van',
    text: '{b}, a partner in {firm}, uses the firm’s delivery van at weekends to carry goods for private customers and earns {small}.',
    answer: 'Yes: a profit from the use of the firm’s property must be accounted for and paid to the firm.',
    wrong: [
      err('No: the van was not needed at weekends, so the firm lost nothing.', 'Asked whether the firm suffered a loss.', 'Section 16(a) covers any profit from the use of the firm’s property.', true),
      err('No: every partner may use the firm’s property as a part owner.', 'Thought a partner may use firm property privately.', 'Section 15: it is to be used exclusively for the purposes of the business.'),
      err('No: the work was done outside business hours.', 'Treated the timing as decisive.', 'The source of the profit decides, not the hour.'),
    ],
    rule: 'Section 16(a): a partner who derives a profit from the use of the property of the firm must account for it and pay it to the firm.',
  },
  {
    id: 'compete',
    text: 'While still a partner in {firm}, which deals in {goods}, {a} secretly runs another shop selling {goods} in the same town and earns {small} from it.',
    answer: 'Yes: all the profits of a competing business of the same nature must be paid to the firm.',
    wrong: [
      err('No: the second shop is {a}’s own, run with {a}’s own money.', 'Thought own money keeps the profit private.', 'Section 16(b) takes all the profits of a business of the same nature that competes with the firm.', true),
      err('No: {a} need pay over only the amount the firm lost by the competition.', 'Measured it by the firm’s loss.', 'Section 16(b) requires all the profits of that business.'),
      err('No: a partner may run any other business unless the agreement forbids it.', 'Left out the rule on competing business.', 'Section 16(b) applies though the agreement is silent.'),
    ],
    rule: 'Section 16(b): subject to contract, a partner who carries on a business of the same nature as and competing with that of the firm must account for and pay to the firm all profits made in that business.',
  },
  {
    id: 'unrelated',
    text: '{firm} deals in {goods}. In spare time, {a} teaches music, using nothing of the firm, its name or its business connection, and earns {small}.',
    answer: 'No: the work does not compete with the firm and uses nothing of the firm’s.',
    wrong: [
      err('Yes: whatever a partner earns during the partnership belongs to the firm.', 'Thought every earning of a partner is the firm’s.', 'Section 16 reaches only profits from the firm’s dealings, property, connection or name, and competing business.', true),
      err('Yes: a partner must give the whole of the partner’s time to the firm.', 'Read in a duty the facts do not give.', 'The agreement here bars no other work.'),
      err('Yes: partners share all their income equally.', 'Stretched equal sharing to private income.', 'Section 13(b) shares the profits of the firm only.'),
    ],
    rule: 'Section 16 covers profits from the firm’s transactions, property, business connection or name, and from a competing business of the same nature. Teaching music is none of these.',
  },
  {
    id: 'allowed',
    text: 'The partnership agreement of {firm} expressly allows {a} to keep any commission received from suppliers. {a} receives {small} as commission on the firm’s purchases.',
    answer: 'No: Section 16 applies subject to contract, and the agreement lets {a} keep it.',
    wrong: [
      err('Yes: a partner can never keep a profit from a transaction of the firm.', 'Forgot that the rule is subject to contract.', 'Section 16 opens with the words subject to contract between the partners.', true),
      err('Yes: such a term is void as being against the duty of good faith.', 'Thought the partners cannot agree this.', 'The partners may settle it by contract under Section 11(1).'),
      err('Yes: the commission must be shared equally in spite of the agreement.', 'Let equal sharing override the agreement.', 'The agreement governs.'),
    ],
    rule: 'Section 16 applies subject to contract between the partners. The agreement expressly lets {a} keep the commission.',
  },
];

const PROFITS_KEY: Record<string, string> = {
  commission: 'Yes: a profit from a transaction of the firm must be accounted for and paid to the firm.',
  van: 'Yes: a profit from the use of the firm’s property must be accounted for and paid to the firm.',
  compete: 'Yes: all the profits of a competing business of the same nature must be paid to the firm.',
  unrelated: 'No: the work does not compete with the firm and uses nothing of the firm’s.',
  allowed: 'No: Section 16 applies subject to contract, and the agreement lets {a} keep it.',
};

export const mcqPersonalProfitTemplate = bankMcq({
  id: 'L16.mcq-personal-profit',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Must the partner pay the amount to the firm?',
  scenarios: PROFITS,
  key: PROFITS_KEY,
  conventions: [SILENT],
  hints: ['Trace where the profit came from: a transaction, property, connection or name of the firm, or a competing business.', 'Then check whether the agreement says anything different.'],
});

// ---------------------------------------------------------------- tf: property and profits (c2)

const PROPERTY_TF: TfEntry[] = [
  { id: 'exclusive', text: 'The property of {firm} is to be held and used by the partners exclusively for the purposes of the business, unless they have agreed otherwise.', answer: true, reason: 'Section 15: subject to contract, the property of the firm shall be held and used by the partners exclusively for the purposes of the business.', mistake: 'Thought a partner may use firm property as the partner’s own.', why: 'Section 15 confines its use to the business.' },
  { id: 'goodwill', text: 'The goodwill of the business of {firm} is part of the property of the firm.', answer: true, reason: 'Section 14 states that the property of the firm includes the goodwill of the business.', mistake: 'Thought only tangible things are firm property.', why: 'Goodwill is named in Section 14.' },
  { id: 'name-profit', text: '{a} earns {small} by trading on the name of {firm} for a private deal. {a} must pay it to the firm, though the firm lost nothing.', answer: true, reason: 'Section 16(a) requires a partner to account for and pay to the firm any profit from the use of the firm name, whether or not the firm suffered loss.', mistake: 'Thought a loss to the firm is needed.', why: 'The test is the partner’s profit.' },
  { id: 'private-use', text: '{a} may use the delivery van of {firm} for private trips as of right, being a part owner.', answer: false, reason: 'Section 15: subject to contract, the property of the firm must be used exclusively for the purposes of the business.', mistake: 'Thought part ownership allows private use.', why: 'The use is limited to the business.' },
  { id: 'name-deed', text: 'Land bought with the money of {firm} always belongs to {a} if the deed stands in {a}’s name.', answer: false, reason: 'Section 14: unless a contrary intention appears, property acquired with money belonging to the firm is deemed to have been acquired for the firm.', mistake: 'Went by the name on the deed.', why: 'The source of the money raises the presumption.' },
  { id: 'competing-kept', text: 'A partner in {firm} who runs a competing business of the same nature need pay the firm nothing unless the agreement says so.', answer: false, reason: 'Section 16(b): subject to contract, the partner must account for and pay to the firm all profits made in that business.', mistake: 'Thought only the agreement can bar competition.', why: 'Section 16(b) applies where the agreement is silent.' },
];

const PROPERTY_TF_KEY: Record<string, boolean> = { exclusive: true, goodwill: true, 'name-profit': true, 'private-use': false, 'name-deed': false, 'competing-kept': false };

export const tfPropertyProfitsTemplate = bankTf({
  id: 'L16.tf-property-profits',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: PROPERTY_TF,
  key: PROPERTY_TF_KEY,
  conventions: [SILENT],
  hints: ['Sections 14 and 15 deal with what the firm owns and how it may be used; Section 16 deals with what a partner may keep.'],
});

export const dutiesTemplates: Template[] = [
  mcqMutualRightsTemplate,
  tfMutualDutiesTemplate,
  mcqProfitShareTemplate,
  mcqAdvanceInterestTemplate,
  mcqFirmPropertyTemplate,
  mcqPersonalProfitTemplate,
  tfPropertyProfitsTemplate,
] as Template[];
