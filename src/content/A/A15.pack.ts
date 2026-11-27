/**
 * A15 Partnership basics and profit appropriation; LLP accounts: the topic pack (concepts, lesson,
 * cards, hand-written questions, ladder and glossary). Where the partners have not agreed, the Indian
 * Partnership Act rules apply: equal sharing, no interest on capital or drawings, no salary, and 6% a year
 * on a partner's loan.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A15';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const FIXED =
  'The partners’ capitals are fixed: interest, salary, commission, shares of profit, drawings and interest on drawings are recorded in the partners’ current accounts.';
const FLUCTUATING = 'The partners’ capitals are fluctuating: every adjustment is recorded in the partners’ capital accounts.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Partnership firm and LLP',
    oneLiner: 'A firm is an agreement to share profits with unlimited liability; an LLP is a body corporate whose partners’ liability is limited.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'When the deed is silent',
    oneLiner: 'Without an agreement: equal shares, no interest on capital or drawings, no salary, and 6% a year on a partner’s loan.',
    links: ['c1', 'c4', 'c6'],
  },
  {
    id: 'c3',
    title: 'Fixed and fluctuating capitals',
    oneLiner: 'Fixed capitals keep routine items in current accounts; fluctuating capitals take everything in one capital account.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c4',
    title: 'Interest on capital',
    oneLiner: 'Allowed only if agreed, on capital for the months it was in the business, and only out of profits.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c5',
    title: 'Interest on drawings',
    oneLiner: 'Charged only if agreed, from the date of each drawing to the year end, by products or an average period.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Salary, commission and the appropriation account',
    oneLiner: 'Charges are met first; the Profit and Loss Appropriation Account then shares out what is left among the partners.',
    links: ['c4', 'c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Guarantee of minimum profit',
    oneLiner: 'A guaranteed partner gets at least the minimum; the guarantors make good any shortfall in their agreed ratio.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Past adjustments',
    oneLiner: 'An error found after the accounts are closed is put right by one entry for each partner’s net effect.',
    links: ['c4', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story firm: Meera and Farhan, sharing 3:2, with the year's figures. */
const S = {
  capM: 500000,
  capF: 300000,
  iocRate: 8,
  salaryF: 6000,
  commM: 5,
  drawM: 80000,
  drawF: 60000,
  iodRate: 10,
  profit: 360000,
};
const IOC_M = (S.capM * S.iocRate) / 100;
const IOC_F = (S.capF * S.iocRate) / 100;
const SAL_F = 12 * S.salaryF;
const COMM_M = (S.profit * S.commM) / 100;
const IOD_M = (S.drawM * S.iodRate * 6) / 1200;
const IOD_F = (S.drawF * S.iodRate * 6) / 1200;
const DIVISIBLE = S.profit + IOD_M + IOD_F - IOC_M - IOC_F - SAL_F - COMM_M;
const SHARE_M = (DIVISIBLE * 3) / 5;
const SHARE_F = (DIVISIBLE * 2) / 5;
const CLOSE_M = S.capM + IOC_M + COMM_M + SHARE_M - S.drawM - IOD_M;
const CLOSE_F = S.capF + IOC_F + SAL_F + SHARE_F - S.drawF - IOD_F;
const APPROPRIATED = IOC_M + IOC_F + SAL_F + COMM_M + SHARE_M + SHARE_F;

const lessonChecks: Question[] = [
  {
    id: 'lesson:A15:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Meera drew ${r(S.drawM)} from the firm during the year ended 31 March 2026, on dates nobody recorded. Interest on drawings is charged at ${S.iodRate}% a year. Find the interest on Meera’s drawings.` },
    conventions: ['The dates of the drawings are not known, so interest is charged on the total for an average period of six months.', FY_END, WHOLE_RUPEES],
    hints: ['With unknown dates, take the drawings as out for half the year on average.'],
    working: [{ title: 'Interest', text: `${r(S.drawM)} × ${S.iodRate}% × 6/12 = ${r(IOD_M)}` }],
    explanation: `Unknown dates mean an average period of six months: ${r(S.drawM)} × ${S.iodRate}% × 6/12 = ${r(IOD_M)}.`,
    unit: 'rupees',
    answer: IOD_M,
    tolerance: 0,
    display: r(IOD_M),
    errors: [
      { value: (S.drawM * S.iodRate) / 100, mistake: 'Charged interest for the whole year.', why: 'With dates unknown, the drawings are taken as made evenly, so they are out for six months on average.', key: true },
      { value: Math.round((S.drawM * S.iodRate * 6.5) / 1200), mistake: 'Used six and a half months.', why: 'Six and a half months is the average only for equal drawings at the start of every month.' },
    ],
  },
  {
    id: 'lesson:A15:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Pooja and Sana share profits equally. The net profit for the year ended 31 March 2026 is ${r(240000)}. Interest on capital comes to ${r(30000)} for Pooja and ${r(20000)} for Sana, Sana gets a salary of ${r(4000)} a month, and interest on drawings is ${r(2000)} in all. Find each partner’s share of the remaining profit.`,
    },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['Add the interest on drawings to the net profit.', 'Take off interest on capital and the salary for twelve months, then halve the rest.'],
    working: [
      { title: 'Profit to share', text: `${r(240000)} + ${r(2000)} - ${r(50000)} - ${r(48000)} = ${r(144000)}` },
      { title: 'Each share', text: `${r(144000)} ÷ 2 = ${r(72000)}` },
    ],
    explanation: `Interest on drawings adds ${r(2000)}; interest on capital (${r(50000)}) and salary (${r(48000)}) come off, leaving ${r(144000)}, so each partner gets ${r(72000)}.`,
    unit: 'rupees',
    answer: 72000,
    tolerance: 0,
    display: r(72000),
    errors: [
      { value: 71000, mistake: 'Did not add the interest on drawings.', why: 'Interest on drawings is credited to the appropriation account and adds to the profit shared.', key: true },
      { value: 94000, mistake: 'Took off one month’s salary instead of twelve.', why: `The salary is ${r(4000)} a month: ${r(48000)} for the year.` },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Meera and Farhan go into business together**',
      'Meera and Farhan open a wholesale stationery business. Meera brings more money; Farhan will run the shop every day. Before they start, they write a **partnership deed**: how profits are shared, whether capital earns interest, whether drawings are charged interest, and what Farhan is paid for the daily work.',
      'A partnership is the relation between people who have agreed to share the profits of a business run by all of them or any of them acting for all. The firm has no legal existence apart from its partners, and each partner’s liability for its debts is unlimited.',
      'A **limited liability partnership (LLP)** is different: it is a body corporate, registered under its own law, with perpetual succession, and each partner’s liability is limited to the agreed contribution. Its accounts are kept on the same lines: partners’ capital (contribution) accounts and an appropriation of the year’s profit.',
      'At the year end the partners first find the net profit in the Profit and Loss Account, after **charges** such as interest on a partner’s loan or rent paid to a partner. Then the **Profit and Loss Appropriation Account** shares that profit out: interest on capital, salary and commission to partners, and finally the shares of what is left. Interest on drawings is added to the profit being shared.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'What applies when the deed is silent, and what a deed commonly changes',
      head: ['Item', 'Deed silent (Indian Partnership Act)', 'Where it is recorded'],
      rows: [
        ['Sharing of profits and losses', 'Equally, whatever the capitals', 'Profit and Loss Appropriation Account'],
        ['Interest on capital', 'None; if agreed, only out of profits', 'Profit and Loss Appropriation Account (debit)'],
        ['Interest on drawings', 'None', 'Profit and Loss Appropriation Account (credit)'],
        ['Salary or commission to a partner', 'None', 'Profit and Loss Appropriation Account (debit)'],
        ['Interest on a partner’s loan', '6% a year, even in a year of loss', 'Profit and Loss Account (a charge)'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why loan interest is a charge but interest on capital is not**',
      'A partner who lends money to the firm stands in the same place as any lender: the firm must pay for the use of that money whether it makes a profit or not, so the interest is an expense that comes before profit is found.',
      'Capital is the partner’s stake as an owner. Interest on it is a way of sharing out the profit fairly between partners who put in different amounts, so it can only come out of profit. If the profit is smaller than the interest due, the profit is shared in the ratio of the interest due and nothing more is allowed.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: the appropriation account and the capital accounts',
    steps: [
      {
        title: 'The facts',
        md: `Meera and Farhan share profits 3:2, with fluctuating capitals of ${r(S.capM)} and ${r(S.capF)} on 1 April 2025. The deed allows interest on capital at ${S.iocRate}% a year, a salary of ${r(S.salaryF)} a month to Farhan, and a commission to Meera of ${S.commM}% of the net profit before appropriations; it charges interest on drawings at ${S.iodRate}% a year. Drawings, dates unknown: Meera ${r(S.drawM)}, Farhan ${r(S.drawF)}. Net profit for the year ended 31 March 2026: ${r(S.profit)}.`,
      },
      {
        title: 'Working note 1: the items to appropriate',
        md: [
          `Interest on capital: Meera ${r(S.capM)} × ${S.iocRate}% = ${r(IOC_M)}; Farhan ${r(S.capF)} × ${S.iocRate}% = ${r(IOC_F)}`,
          `Salary to Farhan: ${r(S.salaryF)} × 12 = ${r(SAL_F)}`,
          `Commission to Meera: ${r(S.profit)} × ${S.commM}% = ${r(COMM_M)}`,
          `Interest on drawings (six months): Meera ${r(IOD_M)}; Farhan ${r(IOD_F)}`,
        ].join('\n'),
      },
      {
        title: 'Working note 2: the profit to share',
        md: `${r(S.profit)} + ${r(IOD_M + IOD_F)} - ${r(IOC_M + IOC_F)} - ${r(SAL_F)} - ${r(COMM_M)} = ${r(DIVISIBLE)}, shared 3:2: Meera ${r(SHARE_M)}, Farhan ${r(SHARE_F)}.`,
      },
      {
        title: 'Profit and Loss Appropriation Account',
        md: [
          `Debit side: interest on capital ${r(IOC_M)} and ${r(IOC_F)}; salary ${r(SAL_F)}; commission ${r(COMM_M)}; shares of profit ${r(SHARE_M)} and ${r(SHARE_F)}. Total ${r(APPROPRIATED)}.`,
          `Credit side: net profit ${r(S.profit)}; interest on drawings ${r(IOD_M)} and ${r(IOD_F)}. Total ${r(S.profit + IOD_M + IOD_F)}.`,
        ].join('\n'),
      },
      {
        title: 'Capital accounts at the year end',
        md: [
          `Meera: ${r(S.capM)} + ${r(IOC_M)} + ${r(COMM_M)} + ${r(SHARE_M)} - ${r(S.drawM)} - ${r(IOD_M)} = **${r(CLOSE_M)}**`,
          `Farhan: ${r(S.capF)} + ${r(IOC_F)} + ${r(SAL_F)} + ${r(SHARE_F)} - ${r(S.drawF)} - ${r(IOD_F)} = **${r(CLOSE_F)}**`,
          'With fixed capitals the same items would go to current accounts instead, and the capital accounts would stay at the opening figures.',
        ].join('\n'),
      },
    ],
  },
  {
    type: 'example',
    title: 'Interest on drawings: the average period',
    md: 'Interest on drawings runs from the date of each drawing to the year end. For irregular drawings, multiply each amount by its months and charge one month’s interest on the total of the products. For equal drawings at regular times, use the average period below; when the dates are not known at all, use six months.',
    table: {
      head: ['Equal drawings made', 'Months each is out', 'Average period'],
      rows: [
        ['At the start of every month', '12, 11, … 1', '6.5 months'],
        ['In the middle of every month', '11.5, 10.5, … 0.5', '6 months'],
        ['At the end of every month', '11, 10, … 0', '5.5 months'],
        ['At the start of every quarter', '12, 9, 6, 3', '7.5 months'],
        ['At the end of every quarter', '9, 6, 3, 0', '4.5 months'],
        ['On dates not known', '—', '6 months'],
      ],
    },
  },
  {
    type: 'text',
    md: [
      '**Three more situations**',
      '• **Fixed or fluctuating capitals.** With fixed capitals, each partner has a capital account that changes only when capital is brought in or permanently withdrawn, and a current account for every routine item; a current account can end in debit. With fluctuating capitals, the one capital account takes everything.',
      '• **Guarantee of minimum profit.** If a partner is guaranteed a minimum share and the actual share falls short, the guarantor makes good the deficiency: one partner alone, or several in the ratio they agreed (their own profit ratio if nothing else is said). The guaranteed partner bears none of it.',
      '• **Past adjustments.** If, after the accounts are closed, an item such as interest on capital is found to have been left out, work out for each partner what should have been credited and what was wrongly received as profit. Pass one entry for the net effect: debit the partners who gained, credit those who lost. The firm’s total capital does not change.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A15.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'What makes a partnership?',
    'An agreement between two or more persons to share the profits of a business carried on by all of them or any of them acting for all. Each partner is an agent of the firm and of the others, and liability is unlimited.',
    `Kiran and Divya each put ${r(200000)} into a printing business and agree to share its profits; either may sign orders for the firm. That is a partnership.`,
    'Thinking that joint ownership of property alone, without sharing the profits of a business, makes a partnership.',
  ),
  card(
    2,
    'c1',
    'Partnership firm or LLP?',
    'A firm has no separate legal existence, unlimited liability, optional registration and may end on a partner’s death. An LLP is a body corporate with limited liability, compulsory incorporation, perpetual succession and at least two designated partners.',
    `If an LLP owes ${r(1000000)} it cannot pay, each partner’s loss is limited to the agreed contribution, say ${r(200000)}; in a firm, partners’ private assets can be called on.`,
    'Assuming an LLP partner is liable without limit, like a partner in a firm.',
  ),
  card(
    3,
    'c2',
    'Five rules when the deed is silent',
    'Profits and losses shared equally; no interest on capital; no interest on drawings; no salary or commission; interest at 6% a year on a partner’s loan.',
    `Capitals ${r(600000)} and ${r(200000)}, profit ${r(160000)}, no agreement: ${r(80000)} each, not 3:1.`,
    'Sharing profits in the capital ratio, or allowing 6% interest on capital, when nothing has been agreed.',
  ),
  card(
    4,
    'c2',
    'Interest on a partner’s loan',
    'A charge against profit: 6% a year when the deed is silent, from the date of the loan, payable even in a year of loss. It is debited to the Profit and Loss Account.',
    `Loan of ${r(300000)} on 1 October 2025, deed silent: ${r(300000)} × 6% × 6/12 = ${r(9000)} for the year ended 31 March 2026.`,
    'Allowing the rate the lending partner asks for, or treating the interest as an appropriation of profit.',
  ),
  card(
    5,
    'c3',
    'Fixed capital method',
    'Two accounts per partner. The capital account changes only for capital brought in or permanently withdrawn; interest, salary, commission, profit, drawings and interest on drawings go to the current account, which may end in debit.',
    `Fixed capital ${r(500000)}; current account: credits ${r(90000)}, drawings and interest ${r(110000)}, so a debit balance of ${r(20000)}.`,
    'Debiting drawings or crediting salary to the fixed capital account.',
  ),
  card(
    6,
    'c3',
    'Fluctuating capital method',
    'One account per partner. Every credit (interest, salary, commission, profit) and every debit (drawings, interest on drawings) goes to the capital account, so its balance changes every year.',
    `Opening ${r(400000)} + interest ${r(32000)} + profit ${r(90000)} - drawings ${r(60000)} - interest on drawings ${r(3000)} = closing ${r(459000)}.`,
    'Opening current accounts when the question says capitals are fluctuating.',
  ),
  card(
    7,
    'c4',
    'Interest on capital with changes in capital',
    'Opening capital for twelve months, plus capital brought in for the months from its date, less capital withdrawn for the months after its date, all at the agreed rate.',
    `${r(600000)} on 1 April, ${r(120000)} added on 1 January, 8%: ${r(48000)} + ${r(120000)} × 8% × 3/12 = ${r(50400)}.`,
    'Taking interest on the closing capital, which already includes the year’s profit and drawings.',
  ),
  card(
    8,
    'c4',
    'Interest on capital when profit is short',
    'As an appropriation it is allowed only out of profits. If the profit is less than the interest due, the profit is shared in the ratio of the interest due; there is no loss. If the deed makes it a charge, full interest is allowed even with a loss.',
    `Interest due ${r(30000)} and ${r(20000)}; profit ${r(40000)}: allowed ${r(24000)} and ${r(16000)}.`,
    'Allowing full interest and showing a loss when the deed treats interest on capital as an appropriation.',
  ),
  card(
    9,
    'c5',
    'Interest on drawings: product method',
    'Multiply each drawing by the months from its date to the year end, add the products, and charge one month’s interest on the total: products × rate ÷ 12.',
    `${r(20000)} on 1 July (9 months) and ${r(10000)} on 1 January (3 months): products ${r(210000)}; at 12%, ${r(2100)}.`,
    'Counting the months from 1 April up to each drawing instead of from the drawing to 31 March.',
  ),
  card(
    10,
    'c5',
    'Average periods for equal drawings',
    'Start of each month 6.5 months; middle 6; end 5.5. Start of each quarter 7.5; end 4.5. Dates not known: 6 months on the total.',
    `${r(10000)} at the end of every month at 9%: ${r(120000)} × 9% × 5.5/12 = ${r(4950)}.`,
    'Using six months for every pattern, which is right only for mid-month drawings or unknown dates.',
  ),
  card(
    11,
    'c6',
    'Charge or appropriation?',
    'Charges (Profit and Loss Account): interest on partners’ loans, rent to a partner, employees’ salaries. Appropriations (Profit and Loss Appropriation Account): interest on capital, partners’ salary and commission, transfer of shares of profit; interest on drawings is credited there.',
    `Rent of ${r(180000)} paid to a partner is a charge; a partner’s salary of ${r(180000)} is an appropriation.`,
    'Debiting a partner’s salary to the Profit and Loss Account as if the partner were an employee.',
  ),
  card(
    12,
    'c6',
    'Commission on profit after charging it',
    'If the commission is c% of the profit after charging that commission, it equals profit before commission × c ÷ (100 + c).',
    `Profit before commission ${r(440000)}, commission 10% after charging it: ${r(440000)} × 10/110 = ${r(40000)}.`,
    'Taking c% of the profit before commission, which is right only when the deed says so.',
  ),
  card(
    13,
    'c7',
    'Guarantee of minimum profit',
    'Share the profit in the agreed ratio first. If the guaranteed partner’s share is below the minimum, the deficiency is made good by the guarantor; if it is above, the actual share stands.',
    `Shares 2:2:1 of ${r(250000)} give the third partner ${r(50000)}; a guarantee of ${r(60000)} means a deficiency of ${r(10000)}.`,
    'Paying the guaranteed amount even in a year when the actual share is higher.',
  ),
  card(
    14,
    'c7',
    'Who bears the deficiency?',
    'Only the guarantors: one partner alone, or several in the ratio they agreed. If the guarantee is by the firm with no ratio stated, the other partners bear it in their own profit-sharing ratio.',
    `Deficiency ${r(10000)} guaranteed by two partners equally: ${r(5000)} each; the guaranteed partner bears nothing.`,
    'Sharing the deficiency among all the partners, including the one who was guaranteed.',
  ),
  card(
    15,
    'c8',
    'Past adjustment: the net-effect table',
    'For each partner: what should have been credited (for example interest on capital) less the share of the same total wrongly received as profit. Positive means credit the partner, negative means debit.',
    `Equal capitals, interest omitted ${r(40000)} each (${r(120000)} in all), ratio 3:2:1: nets -${r(20000)}, nil and +${r(20000)}.`,
    'Crediting the full omitted interest without taking back the profit already shared.',
  ),
  card(
    16,
    'c8',
    'The single adjustment entry',
    'Debit the partners who gained and credit those who lost, through capital accounts (current accounts if capitals are fixed). The closed accounts are not redrawn, and the total of the partners’ capitals does not change.',
    `Net effects -${r(20000)} and +${r(20000)}: first partner’s current account Dr ${r(20000)}, third partner’s current account Cr ${r(20000)}.`,
    'Reversing the entry: debiting the partner who should receive more.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A15:01',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nPriya and Ravi are partners in an LLP. Priya is personally liable for a wrongful act committed by Ravi in the course of the LLP’s business.` },
    conventions: [],
    hints: ['In an LLP, whose obligations are a partner’s own?'],
    working: [{ title: 'Check the statement', text: 'An LLP partner answers for that partner’s own wrongful acts, not another partner’s.' }],
    explanation: 'False. A partner of an LLP is not personally liable for the wrongful act or omission of another partner; the LLP itself, and the partner who acted, are liable.',
    answer: false,
    reason: 'A partner of an LLP is not personally liable for the wrongful act or omission of another partner.',
    errors: [{ value: true, mistake: 'Applied the joint liability of a partnership firm to an LLP.', why: 'In a firm all partners are liable for each other’s acts in the business; an LLP limits that.', key: true }],
  },
  {
    id: 'hw:A15:02',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c4',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nNandini and Rekha’s deed allows interest on capital at 10% a year as an appropriation of profit. The interest due is ${r(50000)} but the profit before interest is only ${r(30000)}. Each partner gets the full interest, and the shortfall of ${r(20000)} is shared as a loss.`,
    },
    conventions: [],
    hints: ['An appropriation shares out profit; can it share out more than there is?'],
    working: [{ title: 'Check the statement', text: `Only ${r(30000)} is available, so only ${r(30000)} is allowed, in the ratio of the interest due.` }],
    explanation: `False. Interest on capital as an appropriation is limited to the profit: the ${r(30000)} is shared in the ratio of the interest due, and no loss arises.`,
    answer: false,
    reason: 'Interest on capital treated as an appropriation is allowed only out of profits, so the available profit is shared in the ratio of the interest due and no loss arises.',
    errors: [{ value: true, mistake: 'Treated interest on capital as a charge.', why: 'Only if the deed makes it a charge is full interest allowed with a resulting loss.', key: true }],
  },
  {
    id: 'hw:A15:03',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIshita and Jatin keep fixed capitals. The interest on capital allowed to Ishita is credited to Ishita’s capital account.` },
    conventions: [],
    hints: ['Under fixed capitals, which account takes the routine items of the year?'],
    working: [{ title: 'Check the statement', text: 'Fixed capitals: interest on capital goes to the current account.' }],
    explanation: 'False. With fixed capitals the capital account changes only for capital introduced or withdrawn; interest on capital is credited to the current account.',
    answer: false,
    reason: 'With fixed capitals, interest on capital is credited to the partner’s current account, not the capital account.',
    errors: [{ value: true, mistake: 'Mixed up the fixed and fluctuating methods.', why: 'Crediting the capital account is right only for fluctuating capitals.', key: true }],
  },
  {
    id: 'hw:A15:04',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Kavya and Lokesh are partners in Lotus Stationers. The firm pays Kavya ${r(15000)} a month as rent for a shop that Kavya owns. How is the rent of ${r(180000)} for the year treated?` },
    conventions: [],
    hints: ['Would the firm pay this rent to any owner of the shop?'],
    working: [{ title: 'Classify', text: 'Rent for the firm’s use of a partner’s property is a business expense: a charge.' }],
    explanation: 'Rent paid to a partner is an expense of the firm, a charge debited to the Profit and Loss Account before the profit is found.',
    options: [
      { id: 'a', text: 'Debited to the Profit and Loss Account as an expense' },
      { id: 'b', text: 'Debited to the Profit and Loss Appropriation Account' },
      { id: 'c', text: 'Debited to Kavya’s capital account as drawings' },
      { id: 'd', text: 'Credited to the Profit and Loss Appropriation Account' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated every payment to a partner as an appropriation.', why: 'The rent is paid for the use of property, as it would be to anyone; it is a charge.', key: true },
      { value: 'c', mistake: 'Treated the rent as drawings.', why: 'Kavya is paid for the shop; the amount is an expense of the firm, not a withdrawal.' },
      { value: 'd', mistake: 'Put the rent on the wrong side.', why: 'Rent paid is an expense of the firm, a debit.' },
    ],
  },
  {
    id: 'hw:A15:05',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: `Harish drew ${r(10000)} at the end of every month during the year ended 31 March 2026. Interest on drawings is charged at 9% a year from the date of each drawing to 31 March. What is the interest on Harish’s drawings?` },
    conventions: [],
    hints: ['Total the drawings, then find the average period for end-of-month drawings.'],
    working: [{ title: 'Interest', text: `${r(120000)} × 9% × 5.5/12 = ${r(4950)}` }],
    explanation: `End-of-month drawings are out for 5.5 months on average: ${r(120000)} × 9% × 5.5/12 = ${r(4950)}.`,
    options: [
      { id: 'a', text: r(5400) },
      { id: 'b', text: r(4950) },
      { id: 'c', text: r(5850) },
      { id: 'd', text: r(10800) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Used the six-month average for unknown dates.', why: 'The dates are known: drawings at the end of each month average 5.5 months.', key: true },
      { value: 'c', mistake: 'Took the drawings as made at the start of each month.', why: 'Start-of-month drawings average 6.5 months; these were at the end.' },
      { value: 'd', mistake: 'Charged a full year on the total.', why: 'Each drawing is out only from its own date to 31 March.' },
    ],
  },
  {
    id: 'hw:A15:06',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Rohan, Sana and Tarun share profits 2:2:1. Rohan and Sana have guaranteed Tarun a minimum profit of ${r(60000)} a year and bear any deficiency equally. The profit for the year ended 31 March 2026 is ${r(250000)}. How much of the deficiency does Sana bear?`,
    },
    conventions: [],
    hints: ['Find Tarun’s share first.', 'Split the shortfall equally between the two guarantors.'],
    working: [
      { title: 'Tarun’s share', text: `${r(250000)} × 1/5 = ${r(50000)}; deficiency ${r(60000)} - ${r(50000)} = ${r(10000)}` },
      { title: 'Sana’s part', text: `${r(10000)} ÷ 2 = ${r(5000)}` },
    ],
    explanation: `Tarun falls short by ${r(10000)}, which Rohan and Sana bear equally: ${r(5000)} each.`,
    options: [
      { id: 'a', text: r(4000) },
      { id: 'b', text: r(10000) },
      { id: 'c', text: r(5000) },
      { id: 'd', text: r(30000) },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Shared the deficiency among all three partners.', why: 'Tarun is the guaranteed partner and bears none of it.', key: true },
      { value: 'b', mistake: 'Charged the whole deficiency to Sana.', why: 'Rohan and Sana bear it equally.' },
      { value: 'd', mistake: 'Split the guaranteed amount instead of the deficiency.', why: `Tarun keeps the ${r(50000)} earned; only the ${r(10000)} shortfall is made good.` },
    ],
  },
  {
    id: 'hw:A15:07',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Gauri’s capital in the firm was ${r(600000)} on 1 April 2025. Gauri brought in a further ${r(120000)} on 1 January 2026. The deed allows interest on capital at 8% a year. Find the interest on Gauri’s capital for the year ended 31 March 2026.` },
    conventions: ['Interest on capital is calculated for the months each amount of capital stayed in the business.', FY_END, WHOLE_RUPEES],
    hints: ['A full year on the opening capital.', 'The new capital earns interest from 1 January to 31 March.'],
    working: [
      { title: 'Opening capital', text: `${r(600000)} × 8% = ${r(48000)}` },
      { title: 'Capital brought in', text: `${r(120000)} × 8% × 3/12 = ${r(2400)}` },
      { title: 'Total', text: r(50400) },
    ],
    explanation: `The opening capital earns a full year, ${r(48000)}, and the new capital three months, ${r(2400)}: ${r(50400)}.`,
    unit: 'rupees',
    answer: 50400,
    tolerance: 0,
    display: r(50400),
    errors: [
      { value: 48000, mistake: 'Ignored the capital brought in during the year.', why: 'The new capital earns interest from the date it came in.', key: true },
      { value: 57600, mistake: 'Charged a full year on the new capital.', why: 'It was in the business for three months only.' },
      { value: 55200, mistake: 'Counted the months from 1 April to 1 January.', why: 'Interest runs from the date the capital came in to 31 March.' },
    ],
  },
  {
    id: 'hw:A15:08',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Arjun, a partner in Godavari Motors, is entitled to a commission of 10% of the net profit after charging such commission. The net profit for the year ended 31 March 2026, before the commission, is ${r(440000)}. Find Arjun’s commission.` },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['If the profit after commission is 100, the commission is 10 and the profit before it 110.'],
    working: [{ title: 'Commission', text: `${r(440000)} × 10/110 = ${r(40000)}` }],
    explanation: `The commission is 10/110 of the profit before it: ${r(40000)}, which is 10% of the ${r(400000)} left.`,
    unit: 'rupees',
    answer: 40000,
    tolerance: 0,
    display: r(40000),
    errors: [
      { value: 44000, mistake: 'Took 10% of the profit before commission.', why: 'The deed bases the commission on the profit after charging it.', key: true },
      { value: 48889, mistake: 'Divided by 90 instead of 110.', why: 'Profit after commission plus the commission gives the profit before it, so the base is 110.' },
      { value: 400000, mistake: 'Gave the profit left after the commission.', why: 'The question asks for the commission, the difference between the two.' },
    ],
  },
  {
    id: 'hw:A15:09',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c8',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 4,
    prompt: {
      text: `Kiran, Manoj and Divya share profits 3:2:1 and each has a fixed capital of ${r(400000)}. After the accounts for the year ended 31 March 2026 were closed, it was found that interest on capital at 10% a year had been left out. Find the net adjustment to Kiran’s current account.`,
    },
    conventions: [
      'The error is corrected by one adjustment entry through the partners’ current accounts; the closed accounts are not redrawn.',
      FIXED,
      'Enter a credit (an amount due to the partner) as a positive number and a debit as a negative number.',
      WHOLE_RUPEES,
    ],
    hints: ['Interest due to each partner: 10% of the capital.', 'The same total was shared 3:2:1 as profit; take Kiran’s part back.'],
    working: [
      { title: 'Interest due', text: `${r(40000)} each, ${r(120000)} in all` },
      { title: 'Profit to take back from Kiran', text: `${r(120000)} × 3/6 = ${r(60000)}` },
      { title: 'Net effect', text: `${r(40000)} - ${r(60000)}: debit of ${r(20000)}` },
    ],
    explanation: `Kiran should have had ${r(40000)} of interest but received ${r(60000)} of that total as profit, so Kiran’s current account is debited with ${r(20000)}.`,
    unit: 'rupees',
    answer: -20000,
    tolerance: 0,
    display: `Debit of ${r(20000)}`,
    errors: [
      { value: 20000, mistake: 'Reversed the direction of the adjustment.', why: 'Kiran received more as profit than the interest due, so Kiran is debited.', key: true },
      { value: 40000, mistake: 'Credited the omitted interest without taking back the profit.', why: 'The total was already shared as profit and must come back in the profit ratio.' },
      { value: -60000, mistake: 'Took back the profit but did not credit the interest.', why: 'Both halves of the correction are needed.' },
      { value: 0, mistake: 'Took the profit back equally from all partners.', why: 'The profit was shared 3:2:1, so it comes back 3:2:1.' },
    ],
  },
  {
    id: 'hw:A15:10',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c6',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `Uma and Varun share profits 3:2 and have fluctuating capitals of ${r(500000)} and ${r(300000)}. The deed allows interest on capital at 6% a year. Pass the journal entry for interest on capital for the year ended 31 March 2026.`,
    },
    conventions: ['Interest on capital is calculated on the capital at the start of the year.', 'Pass the entry directly through the Profit and Loss Appropriation Account.', FLUCTUATING, WHOLE],
    hints: ['Work out each partner’s interest on that partner’s own capital.'],
    working: [
      { title: 'Interest', text: `Uma ${r(500000)} × 6% = ${r(30000)}; Varun ${r(300000)} × 6% = ${r(18000)}` },
      { title: 'Entry', text: `Profit and Loss Appropriation A/c Dr ${r(48000)}; Uma’s Capital A/c Cr ${r(30000)}; Varun’s Capital A/c Cr ${r(18000)}` },
    ],
    explanation: 'Interest on capital is an appropriation: the appropriation account is debited and each capital account is credited with the interest on that capital.',
    accounts: ['Profit and Loss Appropriation A/c', 'Uma’s Capital A/c', 'Varun’s Capital A/c', 'Profit and Loss A/c', 'Uma’s Current A/c', 'Varun’s Current A/c'],
    answer: [
      { account: 'Profit and Loss Appropriation A/c', side: 'dr', amount: 48000 },
      { account: 'Uma’s Capital A/c', side: 'cr', amount: 30000 },
      { account: 'Varun’s Capital A/c', side: 'cr', amount: 18000 },
    ],
    narration: 'Being interest on capital at 6% a year allowed to the partners.',
    errors: [
      {
        value: [
          { account: 'Profit and Loss Appropriation A/c', side: 'dr', amount: 48000 },
          { account: 'Uma’s Capital A/c', side: 'cr', amount: 28800 },
          { account: 'Varun’s Capital A/c', side: 'cr', amount: 19200 },
        ],
        mistake: 'Shared the interest in the profit-sharing ratio.',
        why: 'Each partner gets interest on that partner’s own capital.',
        key: true,
      },
      {
        value: [
          { account: 'Profit and Loss A/c', side: 'dr', amount: 48000 },
          { account: 'Uma’s Capital A/c', side: 'cr', amount: 30000 },
          { account: 'Varun’s Capital A/c', side: 'cr', amount: 18000 },
        ],
        mistake: 'Debited the Profit and Loss A/c.',
        why: 'Interest on capital is an appropriation of profit, not an expense.',
      },
      {
        value: [
          { account: 'Profit and Loss Appropriation A/c', side: 'dr', amount: 48000 },
          { account: 'Uma’s Current A/c', side: 'cr', amount: 30000 },
          { account: 'Varun’s Current A/c', side: 'cr', amount: 18000 },
        ],
        mistake: 'Credited current accounts.',
        why: 'With fluctuating capitals there are no current accounts; the capital accounts are credited.',
      },
    ],
  },
  {
    id: 'hw:A15:11',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c6',
    kind: 'format',
    difficulty: 'complex',
    marks: 5,
    prompt: {
      text: `Tanvi and Yusuf share profits 3:2, with capitals of ${r(400000)} and ${r(200000)}. On 1 April 2025 Yusuf lent the firm ${r(200000)}; the deed says nothing about interest on such loans. The profit for the year ended 31 March 2026, before interest on that loan, is ${r(312000)}. The deed allows interest on capital at 10% a year and a salary of ${r(5000)} a month to Tanvi. Prepare the Profit and Loss Appropriation Account.`,
    },
    conventions: ['Interest on capital is calculated on the capital at the start of the year.', 'The loan was outstanding for the whole year.', FY_END, WHOLE],
    hints: ['Interest on the loan is a charge: find the net profit after it first.', 'Then allow interest on capital and the salary, and share the rest 3:2.'],
    working: [
      { title: 'Net profit', text: `${r(312000)} - ${r(200000)} × 6% = ${r(312000)} - ${r(12000)} = ${r(300000)}` },
      { title: 'Appropriations', text: `Interest on capital ${r(40000)} and ${r(20000)}; salary ${r(60000)}` },
      { title: 'Profit to share', text: `${r(300000)} - ${r(120000)} = ${r(180000)}: Tanvi ${r(108000)}, Yusuf ${r(72000)}` },
    ],
    explanation: 'The loan interest at 6% is charged in the Profit and Loss Account, so the appropriation account starts from the net profit after it.',
    title: 'Profit and Loss Appropriation Account for the year ended 31 March 2026',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: [
      'To Interest on Capital: Tanvi',
      'To Interest on Capital: Yusuf',
      'To Salary: Tanvi',
      'To Share of Profit: Tanvi',
      'To Share of Profit: Yusuf',
      'By Profit and Loss A/c',
      'Total',
      'To Interest on Loan: Yusuf',
      'By Interest on Capital: Tanvi',
      'To Salary: Yusuf',
    ],
    answer: [
      { label: 'To Interest on Capital: Tanvi', cells: [40000, null] },
      { label: 'To Interest on Capital: Yusuf', cells: [20000, null] },
      { label: 'To Salary: Tanvi', cells: [60000, null] },
      { label: 'To Share of Profit: Tanvi', cells: [108000, null] },
      { label: 'To Share of Profit: Yusuf', cells: [72000, null] },
      { label: 'By Profit and Loss A/c', cells: [null, 300000] },
      { label: 'Total', cells: [300000, 300000], subtotal: true },
    ],
    alternatives: { 'By Profit and Loss A/c': ['By Net Profit'], Total: ['Totals'] },
    errors: [
      { value: 'By Profit and Loss A/c', mistake: 'Started from the profit before interest on the loan.', why: 'Interest on a partner’s loan is a charge; the appropriation account takes the net profit after it.', key: true },
      { value: 'To Share of Profit: Tanvi', mistake: 'Shared the profit in the capital ratio.', why: 'The partners share profits 3:2.' },
    ],
  },
  {
    id: 'hw:A15:12',
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c6',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Distinguish between a charge against profit and an appropriation of profit in a partnership firm, giving examples of each.' },
    conventions: [],
    hints: ['Think about when each is made, which account takes it, and what happens in a year of loss.'],
    working: [{ title: 'Plan the answer', text: 'Give four contrasts: meaning, account, effect of a loss, and examples.' }],
    explanation: 'Charges are expenses met before profit is found; appropriations divide the profit among the partners.',
    steps: [
      { text: 'Meaning: a charge against profit is an expense the firm must meet before its profit is found; an appropriation is a division of the profit already found among the partners.', marks: 1 },
      { text: 'Account: charges are debited to the Profit and Loss Account; appropriations are debited to the Profit and Loss Appropriation Account.', marks: 1 },
      { text: 'Year of loss: charges are made even when the firm makes a loss; appropriations such as interest on capital are made only out of profits.', marks: 1 },
      { text: 'Examples: interest on a partner’s loan and rent paid to a partner are charges; interest on capital, partners’ salary and commission and the shares of profit are appropriations.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: sharing a firm’s profit'),
  cardsLevel(T, 2, 'Cards: rules, formats and shortcuts'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 8, 0.7, {
    kinds: ['numeric', 'entry'],
    difficulty: ['easy'],
    handwrittenIds: hw(7),
  }),
  questionLevel(
    T,
    5,
    'guided',
    'Guided practice',
    6,
    0.7,
    { kinds: ['tf', 'mcq', 'numeric', 'entry', 'format'], difficulty: ['medium'], handwrittenIds: hw(2, 5) },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Interest on capital and drawings', 8, 0.7, {
    templateIds: [
      'A15.iod-even-pattern',
      'A15.ioc-with-changes',
      'A15.entry-interest-on-drawings',
      'A15.tf-iod-average-period',
      'A15.mcq-fixed-capital-placement',
      'A15.closing-capital-fluctuating',
    ],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 7, 'medium', 'Appropriation and guarantees', 8, 0.7, {
    templateIds: [
      'A15.share-after-appropriations',
      'A15.commission-on-profit',
      'A15.guarantee-by-one-partner',
      'A15.entry-guarantee',
      'A15.format-appropriation-account',
      'A15.format-capital-accounts-fluctuating',
      'A15.set-journalise-appropriations',
    ],
    handwrittenIds: hw(6, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'entry', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hw(9, 11),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(12),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, {
    templateIds: ['A15.set-appropriation-and-partners-accounts', 'A15.format-current-accounts-fixed', 'A15.long-firm-vs-llp'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Partnership deed', definition: 'The written agreement between partners that sets out their capital, profit-sharing ratio, interest, remuneration and other rights.' },
  { term: 'Limited liability partnership (LLP)', definition: 'A body corporate formed under its own law, separate from its partners, whose partners’ liability is limited to their agreed contribution.' },
  { term: 'Designated partner', definition: 'A partner of an LLP named as responsible for its legal compliance; every LLP needs at least two, one resident in India.' },
  { term: 'Profit and Loss Appropriation Account', definition: 'The account that shares out a firm’s net profit among the partners as interest on capital, salary, commission and shares of profit.' },
  { term: 'Charge against profit', definition: 'An expense met before profit is found, such as interest on a partner’s loan or rent paid to a partner.' },
  { term: 'Appropriation of profit', definition: 'A division of profit already found, such as interest on capital, a partner’s salary or commission, or a share of profit.' },
  { term: 'Fixed capital', definition: 'A method under which a partner’s capital account changes only when capital is introduced or withdrawn; other items go to a current account.' },
  { term: 'Current account', definition: 'The account that records a partner’s interest, salary, commission, share of profit, drawings and interest on drawings when capitals are fixed.' },
  { term: 'Product method', definition: 'Working out interest by multiplying each amount by the months it was outstanding and charging one month’s interest on the total of the products.' },
  { term: 'Past adjustment', definition: 'A correction, made after the accounts are closed, of an error that affected the partners’ shares, passed as one entry for each partner’s net effect.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U10',
    unitTitle: 'Partnership and LLP Accounts',
    title: 'Partnership basics and profit appropriation; LLP accounts',
    summary:
      'How a firm differs from an LLP, the rules that apply when the deed is silent, fixed and fluctuating capitals, interest on capital and drawings, salary and commission through the appropriation account, guarantees of minimum profit and past adjustments.',
    order: 15,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
