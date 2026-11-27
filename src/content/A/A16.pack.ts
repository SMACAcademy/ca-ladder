/**
 * A16 Goodwill in partnership: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Only purchased goodwill is recorded; a firm's own goodwill is valued and adjusted through the
 * capital accounts, in the sacrificing ratio on admission and the gaining ratio on retirement or death.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A16';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const NO_GOODWILL = 'Goodwill is not to be raised in the books; it is adjusted through the partners’ capital accounts.';
const FLUCTUATING = 'Capitals are fluctuating: every adjustment goes through the partners’ capital accounts.';
const NORMAL = 'Normal profit is capital employed × the normal rate of return.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What goodwill is and when it is recorded',
    oneLiner: 'Goodwill is the value of expected profits above normal; only goodwill paid for is recorded in the books.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Average profit method',
    oneLiner: 'Goodwill is a simple or weighted average of past profits multiplied by an agreed number of years’ purchase.',
    links: ['c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'Adjusting profits before valuing',
    oneLiner: 'Past profits are corrected for errors, abnormal items, non-trade income and fair charges for partners’ work and capital.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Super profit method',
    oneLiner: 'Super profit is average profit less normal profit, and goodwill is that excess multiplied by the years’ purchase.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Annuity and capitalisation methods',
    oneLiner: 'The annuity method discounts the super profit; capitalisation asks what capital would earn the profit at the normal rate.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Hidden goodwill',
    oneLiner: 'When no value is stated, the capital a new partner’s share implies for the whole firm, less the actual capital, is goodwill.',
    links: ['c5', 'c8'],
  },
  {
    id: 'c7',
    title: 'Sacrificing and gaining ratios',
    oneLiner: 'Old share less new share is a sacrifice; new share less old share is a gain; these ratios decide who pays whom.',
    links: ['c8', 'c1'],
  },
  {
    id: 'c8',
    title: 'Adjusting goodwill through capital accounts',
    oneLiner: 'Those who gain a share pay those who give one up, through the capital accounts, on admission, change in ratio, retirement or death.',
    links: ['c7', 'c1'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A16:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `A firm has capital employed of ${r(1000000)} and an average profit of ${r(170000)}. The normal rate of return is 12%. Calculate the super profit.` },
    conventions: [NORMAL, WHOLE_RUPEES],
    hints: ['Find the normal profit first.'],
    working: [
      { title: 'Normal profit', text: `${r(1000000)} × 12% = ${r(120000)}` },
      { title: 'Super profit', text: `${r(170000)} − ${r(120000)} = ${r(50000)}` },
    ],
    explanation: `Capital of ${r(1000000)} should earn ${r(120000)}, so the firm earns ${r(50000)} above normal.`,
    unit: 'rupees',
    answer: 50000,
    tolerance: 0,
    display: r(50000),
    errors: [
      { value: 120000, mistake: 'Stopped at the normal profit.', why: 'Super profit is the excess of the average profit over it.', key: true },
      { value: 149600, mistake: 'Applied the rate to the average profit.', why: 'The normal rate applies to capital employed.' },
    ],
  },
  {
    id: 'lesson:A16:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nNew partner Kunal cannot bring cash for goodwill, so no entry for goodwill is passed.` },
    conventions: [NO_GOODWILL],
    hints: ['Does Kunal still owe the old partners anything?'],
    working: [{ title: 'Treatment', text: 'Debit Kunal’s capital; credit the sacrificing partners.' }],
    explanation: 'False. Kunal’s share of goodwill is charged to Kunal’s capital and credited to the partners who give up a share.',
    answer: false,
    reason: 'The new partner still pays for the share of goodwill, so it is adjusted through the capital accounts even though no cash comes in.',
    errors: [{ value: true, mistake: 'Thought an entry needs cash.', why: 'Capital accounts can be adjusted with no cash.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Nandini and Prakash run a stationery shop in a busy market. Customers come back year after year, suppliers give them credit, and the shop earns more than others of its size. Reena wants to join them and take a quarter of the future profits. The shelves and stock are in the books, but the shop’s reputation is not, and it is the reputation that brings in the extra profit. Should Reena pay for a share of it? How much is it worth? And who should receive the money? Those are the three questions of this topic.\n\nGoodwill is valued on a change in the profit-sharing ratio, on an admission, on a retirement or death, and when the business is dissolved or sold. What makes it worth more: good-quality goods, the owners’ reputation, a good location, near-monopoly rights such as a main agency, trademarks and patents, managerial skill, research that lowers cost, and special contracts for materials.',
  },
  {
    type: 'table',
    table: {
      caption: 'The methods of valuing goodwill',
      head: ['Method', 'Formula'],
      rows: [
        ['Average profit', 'Average profit × years’ purchase'],
        ['Super profit', '(Average profit − normal profit) × years’ purchase'],
        ['Annuity', 'Super profit × present value of an annuity of ₹ 1'],
        ['Capitalising the average profit', 'Average profit ÷ normal rate − capital employed'],
        ['Capitalising the super profit', 'Super profit ÷ normal rate'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Worked example: one firm, five values',
    md: [
      `Nandini and Prakash’s profits for three years were ${r(240000)}, ${r(270000)} and ${r(300000)}. Capital employed is ${r(1800000)} and the normal rate of return is 12%. The present value of an annuity of ₹ 1 for 3 years at 12% is 2.4018.`,
      `**Average.** Simple: ${r(810000)} ÷ 3 = ${r(270000)}. At 2 years’ purchase, goodwill is ${r(540000)}.`,
      `**Weighted.** Weights 1, 2, 3: ${r(1680000)} ÷ 6 = ${r(280000)}. At 2 years’ purchase, goodwill is ${r(560000)}.`,
      `**Super profit.** Normal profit ${r(1800000)} × 12% = ${r(216000)}. Super profit ${r(270000)} − ${r(216000)} = ${r(54000)}. At 3 years’ purchase, goodwill is ${r(162000)}.`,
      `**Annuity.** ${r(54000)} × 2.4018 = ${r(129697)}, to the nearest rupee.`,
      `**Capitalisation.** ${r(54000)} ÷ 12% = ${r(450000)}. Or ${r(270000)} ÷ 12% − ${r(1800000)} = ${r(2250000)} − ${r(1800000)} = ${r(450000)}, the same answer.`,
      `**The entry.** If the ${r(162000)} is agreed and Reena takes 1/4 from the old partners in their old ratio 3:2, Reena’s share is ${r(40500)}. With no cash brought for goodwill: Reena’s Capital A/c Dr ${r(40500)}; Nandini’s Capital A/c Cr ${r(24300)}; Prakash’s Capital A/c Cr ${r(16200)}.`,
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Getting the profit right first',
    steps: [
      { title: '1. Correct errors', md: 'A capital item charged to revenue is added back, less depreciation for the months in use. Overvalued closing stock is deducted that year and added the next, because it is the next year’s opening stock.' },
      { title: '2. Remove abnormal items', md: 'Add back abnormal losses, such as a fire. Take out abnormal gains and income from non-trade investments.' },
      { title: '3. Charge fair costs', md: 'If the deed says so, deduct fair remuneration for the partners and interest on capital.' },
      { title: '4. Choose the average', md: 'A simple average suits profits with no clear trend. A clear rise or fall calls for a weighted average, with the highest weight on the latest year.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Who pays whom',
      head: ['Occasion', 'Who is debited', 'Who is credited', 'Ratio'],
      rows: [
        ['Admission', 'New partner (or bank, if cash is brought)', 'Old partners who give up a share', 'Sacrificing ratio'],
        ['Change in ratio', 'Partners who gain', 'Partners who give up a share', 'Each for the change in share'],
        ['Retirement or death', 'Continuing partners who gain', 'Outgoing partner', 'Gaining ratio'],
        ['Goodwill already in the books', 'Partners as they stood before the change', 'Goodwill A/c', 'Old ratio'],
        ['Premium paid privately', 'No entry', 'No entry', 'Paid in the sacrificing ratio, outside the books'],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why is goodwill kept out of the books when everyone agrees it is real? An asset is recorded only if its cost can be measured reliably, and nobody has paid for goodwill a firm built up itself. A value agreed between partners is an opinion, not a cost. So the agreed value is used only to settle fairly between the partners, through their capital accounts. Goodwill bought from someone else is different: the price paid above net assets is a real cost.',
  },
  {
    type: 'text',
    md: [
      '**Hidden goodwill.** Sometimes no value is stated and it has to be inferred from the arrangement of capital and profit share. A new partner’s capital for a share tells you the size of the whole firm.',
      `Hidden goodwill = new partner’s capital ÷ new partner’s share − capitals of all the partners, the new one included. A partner bringing ${r(50000)} for a 1/4 share implies ${r(200000)}; if the old capitals are ${r(90000)} and ${r(40000)}, the actual capital is ${r(180000)} and hidden goodwill is ${r(20000)}.`,
    ].join('\n\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A16.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Goodwill', 'What a firm’s good name is worth, because it is expected to go on earning more than similar firms. It cannot be touched, but it can be valued in money.', `Net assets ${r(500000)}, sold for ${r(560000)}: the buyer pays ${r(60000)} for goodwill.`, 'Saying goodwill cannot be valued because it cannot be seen.'),
  card(2, 'c1', 'When goodwill is valued', 'On a change in the profit-sharing ratio, an admission, a retirement or death, and when the business is sold or dissolved.', `A change of ratio with goodwill of ${r(90000)}: a partner gaining 1/9 pays ${r(10000)}.`, 'Forgetting that a change in ratio needs a valuation even though nobody joins or leaves.'),
  card(3, 'c1', 'Purchased goodwill and self-generated goodwill', 'Only goodwill paid for in money or money’s worth is recorded. Goodwill a firm built up itself is never raised in the books; it is adjusted through the capital accounts.', `Price ${r(360000)}, net assets ${r(300000)}: Goodwill A/c Dr ${r(60000)}.`, 'Opening a Goodwill Account on an admission or a retirement.'),
  card(19, 'c1', 'What affects the value of goodwill', 'Quality of the goods, the owners’ reputation, the location, near-monopoly rights, trademarks and patents, managerial skill, research that lowers cost, and special contracts for materials.', `Two shops each with net assets of ${r(500000)}: the one in a busy market, earning above normal, is sold for ${r(560000)}.`, 'Thinking goodwill depends only on the past profit figures.'),
  card(4, 'c2', 'Simple average method', 'Goodwill = total profits ÷ number of years × years’ purchase. Use it when the profits show no clear trend. A loss year is deducted and still counts as a year.', `${r(180000)}, ${r(260000)}, ${r(280000)}: average ${r(240000)}; at 2 years’ purchase ${r(480000)}.`, 'Stopping at the average and not multiplying by the years’ purchase.'),
  card(5, 'c2', 'Weighted average method', 'Goodwill = total of profit × weight ÷ total of the weights × years’ purchase. Use it for a clear rising or falling trend, with the highest weight on the latest year.', `${r(100000)}, ${r(160000)}, ${r(220000)} with weights 1, 2, 3: ${r(1080000)} ÷ 6 = ${r(180000)}.`, 'Dividing the total of the products by the number of years, not the total of the weights.'),
  card(6, 'c3', 'Abnormal items in past profits', 'Add back abnormal losses. Deduct abnormal gains and income from non-trade investments. The aim is the profit the trade can keep earning.', `Profit ${r(300000)} after a fire loss of ${r(20000)}: use ${r(320000)}.`, 'Deducting an abnormal loss that has already been charged.'),
  card(7, 'c3', 'Correcting errors in past profits', 'A capital item charged to revenue is added back, less depreciation. Overvalued closing stock is deducted in that year and added in the next.', `Closing stock of year 1 overvalued by ${r(10000)}: year 1 − ${r(10000)}, year 2 + ${r(10000)}.`, 'Correcting the stock in one year only.'),
  card(8, 'c4', 'Normal profit and capital employed', 'Normal profit = capital employed × normal rate of return. Capital employed = trade assets − outside liabilities. The normal rate can be a market rate plus a rate for risk.', `Capital ${r(800000)}, market rate 9% + risk 3%: normal profit ${r(96000)}.`, 'Applying the normal rate to the profit instead of the capital.'),
  card(9, 'c4', 'Super profit method', 'Super profit = average profit − normal profit. Goodwill = super profit × years’ purchase. If there is no excess over normal, this basis gives no goodwill.', `Average ${r(150000)}, normal ${r(110000)}: super profit ${r(40000)}; at 3 years’ purchase ${r(120000)}.`, 'Multiplying the average profit by the years’ purchase.'),
  card(10, 'c5', 'Annuity method', 'Goodwill = super profit × present value of an annuity of ₹ 1 for the years and rate stated. It allows for the time value of money, so it gives less than the same number of years’ purchase.', `Super profit ${r(40000)}, factor 3.6048: ${r(144192)}, against ${r(200000)} at 5 years’ purchase.`, 'Multiplying by the number of years when a factor is given.'),
  card(11, 'c5', 'Capitalisation method', 'Goodwill = average profit ÷ normal rate − capital employed. It equals super profit ÷ normal rate, because one is the other rearranged.', `Average ${r(120000)}, 10%, capital ${r(900000)}: ${r(1200000)} − ${r(900000)} = ${r(300000)}; super profit ${r(30000)} ÷ 10% = ${r(300000)}.`, 'Stopping at the capitalised value without deducting capital employed.'),
  card(12, 'c6', 'Hidden goodwill', 'When no value of goodwill is given, it is inferred from the arrangement of capital and profit share: new partner’s capital ÷ share − capitals of all the partners, the new one included.', `${r(90000)} for 1/3: whole ${r(270000)}; actual ${r(240000)}; hidden goodwill ${r(30000)}.`, 'Leaving the new partner’s own capital out of the actual capital.'),
  card(13, 'c6', 'Hidden goodwill only fills a gap', 'It is worked out when the value of goodwill is not given. If a value or a premium is stated, use that and infer nothing.', `A partner brings ${r(100000)} for 1/4 and goodwill is agreed at ${r(120000)}: the share of goodwill is ${r(30000)}, and nothing is inferred.`, 'Working out hidden goodwill when a value is already stated.'),
  card(14, 'c7', 'Sacrificing ratio', 'Each old partner’s old share − new share, as a ratio. It equals the old ratio only when the new share is given up in the old ratio; if only the new partner’s share is given, take the old ratio. A partner with no sacrifice is not credited.', `Old 1:1, new 3:2:1: sacrifices 0 and 1/6. A premium of ${r(60000)} all goes to the second partner.`, 'Assuming the sacrificing ratio is always the old ratio.'),
  card(15, 'c7', 'Gaining ratio', 'Each continuing partner’s new share − old share, as a ratio. It equals the old ratio only when the outgoing share is taken in that ratio.', `Old 3:2:1, third retires, new 5:3: gains 1/8 and 1/24, a ratio of 3:1. Outgoing goodwill ${r(40000)}: ${r(30000)} and ${r(10000)}.`, 'Using the new ratio, which shows what each ends up with, not what each gains.'),
  card(16, 'c8', 'Goodwill entry on a change in ratio', 'Partners who gain Dr; partners who give up a share Cr; each with goodwill × change in share. A partner with no change has no entry.', `Goodwill ${r(120000)}, a partner gains 1/6: Dr ${r(20000)}.`, 'Debiting the partner who gives up a share.'),
  card(17, 'c8', 'Premium for goodwill on admission', 'Cash brought: Bank Dr; old partners’ Capitals Cr in the sacrificing ratio. No cash: new partner’s Capital Dr instead. Paid privately: no entry in the firm’s books. A question may route the cash through a Premium for Goodwill Account first; the final credits are the same.', `Goodwill ${r(120000)}, share 1/4, sacrificing ratio 2:1: ${r(30000)} is ${r(20000)} and ${r(10000)}.`, 'Crediting the premium to the new partner’s own capital.'),
  card(18, 'c8', 'Goodwill on retirement or death', 'Continuing partners Dr in the gaining ratio; outgoing partner’s Capital Cr with that partner’s share of the goodwill. Goodwill already in the books is first written off in the old ratio.', `Goodwill ${r(180000)}, outgoing share 1/6: credit ${r(30000)}.`, 'Crediting the outgoing partner with the whole goodwill.'),
];

// ---------------------------------------------------------------- hand-written questions

const id = (n: number) => `hw:${T}:${String(n).padStart(2, '0')}`;

const handwritten: Question[] = [
  {
    id: id(1),
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA firm whose partners admit Nisha should open a Goodwill Account for the value the partners agree.` },
    conventions: [],
    hints: ['Has the firm paid anyone for this goodwill?'],
    working: [{ title: 'Test', text: 'No money or money’s worth has been paid, so nothing is raised.' }],
    explanation: 'False. A firm’s own goodwill is not raised in the books; its value is adjusted through the capital accounts.',
    answer: false,
    reason: 'No money or money’s worth has been paid for the firm’s own goodwill, so it is adjusted through the capital accounts and not raised in the books.',
    errors: [{ value: true, mistake: 'Recorded goodwill the firm built up itself.', why: 'Only purchased goodwill has a reliable cost.', key: true }],
  },
  {
    id: id(2),
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nAvinash pays a premium for goodwill privately to the old partners. No entry for it is passed in the firm’s books.` },
    conventions: [],
    hints: ['Does the money pass through the firm?'],
    working: [{ title: 'Test', text: 'The payment is outside the business.' }],
    explanation: 'True. The money never reaches the firm, so its books do not record it.',
    answer: true,
    reason: 'A premium paid outside the business never passes through the firm, so no entry is needed in its books.',
    errors: [{ value: false, mistake: 'Recorded a payment made outside the firm.', why: 'The books record only what passes through the firm.', key: true }],
  },
  {
    id: id(3),
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA firm’s profits have fallen in each of the last four years, so the highest weight goes to the first of those years.` },
    conventions: [],
    hints: ['Which year says most about the future?'],
    working: [{ title: 'Rule', text: 'A trend, up or down: the latest year weighs most.' }],
    explanation: 'False. The latest year always takes the highest weight, because it says most about future profits.',
    answer: false,
    reason: 'In a weighted average the highest weight goes to the latest year, whether profits are rising or falling.',
    errors: [{ value: true, mistake: 'Gave the oldest year the most weight.', why: 'The direction of the trend does not change the rule.', key: true }],
  },
  {
    id: id(4),
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `The profits of a firm for three years were ${r(180000)}, ${r(220000)} and ${r(260000)}. Calculate goodwill at 2 years’ purchase of the simple average profit.` },
    conventions: [WHOLE_RUPEES],
    hints: ['Average the three profits, then multiply.'],
    working: [
      { title: 'Average', text: `${r(660000)} ÷ 3 = ${r(220000)}` },
      { title: 'Goodwill', text: `${r(220000)} × 2 = ${r(440000)}` },
    ],
    explanation: `The average profit of ${r(220000)} at 2 years’ purchase gives ${r(440000)}.`,
    unit: 'rupees',
    answer: 440000,
    tolerance: 0,
    display: r(440000),
    errors: [
      { value: 220000, mistake: 'Stopped at the average profit.', why: 'Multiply by the years’ purchase.', key: true },
      { value: 1320000, mistake: 'Multiplied the total profit.', why: 'The years’ purchase applies to the average.' },
      { value: 520000, mistake: 'Used the latest year’s profit.', why: 'The average of all three years is asked for.' },
    ],
  },
  {
    id: id(5),
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `A firm has capital employed of ${r(2000000)} and an average profit of ${r(340000)}. The normal rate of return is 12%. Calculate goodwill at 3 years’ purchase of the super profit.` },
    conventions: [NORMAL, WHOLE_RUPEES],
    hints: ['Normal profit first, then super profit.'],
    working: [
      { title: 'Normal profit', text: `${r(2000000)} × 12% = ${r(240000)}` },
      { title: 'Super profit', text: `${r(340000)} − ${r(240000)} = ${r(100000)}` },
      { title: 'Goodwill', text: `${r(100000)} × 3 = ${r(300000)}` },
    ],
    explanation: `The excess of ${r(100000)} over normal profit, at 3 years’ purchase, gives ${r(300000)}.`,
    unit: 'rupees',
    answer: 300000,
    tolerance: 0,
    display: r(300000),
    errors: [
      { value: 1020000, mistake: 'Applied the years’ purchase to the average profit.', why: 'This method values only the super profit.', key: true },
      { value: 100000, mistake: 'Stopped at the super profit.', why: 'Multiply by the years’ purchase.' },
      { value: 720000, mistake: 'Applied the years’ purchase to the normal profit.', why: 'Goodwill rests on the excess over normal.' },
    ],
  },
  {
    id: id(6),
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `A firm’s super profit is ${r(60000)} a year and is expected to last 5 years. The present value of an annuity of ₹ 1 for 5 years at 15% is 3.3522. Calculate goodwill by the annuity method.` },
    conventions: ['Use the factor printed and round the answer to the nearest rupee.'],
    hints: ['Multiply the super profit by the factor.'],
    working: [{ title: 'Goodwill', text: `${r(60000)} × 3.3522 = ${r(201132)}` }],
    explanation: `The present value of the super profit is ${r(201132)}.`,
    unit: 'rupees',
    answer: 201132,
    tolerance: 0,
    display: r(201132),
    errors: [
      { value: 300000, mistake: 'Multiplied by the number of years.', why: 'The factor allows for the time value of money.', key: true },
      { value: 400000, mistake: 'Capitalised the super profit.', why: 'The annuity method uses the factor given.' },
      { value: 60000, mistake: 'Stopped at the super profit.', why: 'Goodwill is its present value.' },
    ],
  },
  {
    id: id(7),
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: 'Bela and Chirag share profits 5:4. Dev is admitted, and the new ratio of Bela, Chirag and Dev is 4:2:3. Calculate the sacrificing ratio of Bela and Chirag.' },
    conventions: ['Type the ratio in its lowest terms, in the order the partners are named, for example 3:2.'],
    hints: ['Sacrifice = old share − new share.', 'All the shares are over 9.'],
    working: [
      { title: 'Bela', text: '5/9 − 4/9 = 1/9' },
      { title: 'Chirag', text: '4/9 − 2/9 = 2/9' },
      { title: 'Ratio', text: '1:2' },
    ],
    explanation: 'Bela gives up 1/9 and Chirag 2/9, so the sacrificing ratio is 1:2.',
    unit: 'ratio',
    answer: 1 / 2,
    tolerance: 0,
    display: '1:2',
    errors: [
      { value: 5 / 4, mistake: 'Used the old ratio.', why: 'A new ratio is stated, so the sacrifices must be worked out.', key: true },
      { value: 2, mistake: 'Used the new terms of the two partners.', why: 'The sacrificing ratio compares what each gives up.' },
    ],
  },
  {
    id: id(8),
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Gita and Harsh have capitals of ${r(130000)} and ${r(90000)} after all adjustments. Ila is admitted for a 1/5 share and brings ${r(60000)} as capital, which is to be in proportion to the share. No premium is brought. Calculate the hidden goodwill of the firm.` },
    conventions: [NO_GOODWILL, WHOLE_RUPEES],
    hints: ['Ila’s capital ÷ Ila’s share gives the whole capital.', 'Deduct all the actual capital.'],
    working: [
      { title: 'Whole capital', text: `${r(60000)} ÷ 1/5 = ${r(300000)}` },
      { title: 'Actual capital', text: `${r(130000)} + ${r(90000)} + ${r(60000)} = ${r(280000)}` },
      { title: 'Hidden goodwill', text: `${r(300000)} − ${r(280000)} = ${r(20000)}` },
    ],
    explanation: `The whole capital should be ${r(300000)}, and the partners have ${r(280000)}, so ${r(20000)} is hidden goodwill.`,
    unit: 'rupees',
    answer: 20000,
    tolerance: 0,
    display: r(20000),
    errors: [
      { value: 80000, mistake: 'Left Ila’s own capital out of the actual capital.', why: 'The actual capital includes Ila’s capital.', key: true },
      { value: 4000, mistake: 'Gave Ila’s share of the goodwill.', why: 'The goodwill of the whole firm is asked for.' },
      { value: 300000, mistake: 'Took the whole capital as the goodwill.', why: 'Goodwill is the part not covered by actual capital.' },
    ],
  },
  {
    id: id(9),
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Jaya, Kartik and Leena share profits equally. They change the ratio to 3:2:1. The goodwill of the firm is valued at ${r(120000)}. Pass the journal entry for goodwill.` },
    conventions: [NO_GOODWILL, FLUCTUATING, WHOLE],
    hints: ['New share less old share for each partner.', 'A partner with no change has no entry.'],
    working: [
      { title: 'Changes', text: 'Jaya + 1/6; Kartik nil; Leena − 1/6' },
      { title: 'Amount', text: `${r(120000)} × 1/6 = ${r(20000)}` },
    ],
    explanation: `Jaya gains 1/6 and pays Leena, who gives up 1/6, ${r(20000)}. Kartik’s share does not change.`,
    accounts: ["Jaya's Capital A/c", "Kartik's Capital A/c", "Leena's Capital A/c", 'Goodwill A/c', 'Bank A/c'],
    answer: [
      { account: "Jaya's Capital A/c", side: 'dr', amount: 20000 },
      { account: "Leena's Capital A/c", side: 'cr', amount: 20000 },
    ],
    narration: 'Being goodwill adjusted through the capital accounts on the change in ratio.',
    errors: [
      {
        value: [
          { account: "Leena's Capital A/c", side: 'dr', amount: 20000 },
          { account: "Jaya's Capital A/c", side: 'cr', amount: 20000 },
        ],
        mistake: 'Debited the partner who gives up a share.',
        why: 'The partner who gains pays, so that capital is debited.',
        key: true,
      },
    ],
  },
  {
    id: id(10),
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Manu, Neela and Om share profits 3:2:1. Om retires, and Manu and Neela will share profits 5:3. The goodwill of the firm is valued at ${r(240000)}. Pass the journal entry for goodwill.` },
    conventions: [NO_GOODWILL, FLUCTUATING, WHOLE],
    hints: ['Om’s share of goodwill is 1/6.', 'Gain = new share − old share.'],
    working: [
      { title: 'Om’s share', text: `${r(240000)} × 1/6 = ${r(40000)}` },
      { title: 'Gains', text: 'Manu 5/8 − 1/2 = 1/8; Neela 3/8 − 1/3 = 1/24: a ratio of 3:1' },
    ],
    explanation: `Om is credited with ${r(40000)}, paid by Manu ${r(30000)} and Neela ${r(10000)}, their gaining ratio being 3:1.`,
    accounts: ["Manu's Capital A/c", "Neela's Capital A/c", "Om's Capital A/c", 'Goodwill A/c', 'Bank A/c'],
    answer: [
      { account: "Manu's Capital A/c", side: 'dr', amount: 30000 },
      { account: "Neela's Capital A/c", side: 'dr', amount: 10000 },
      { account: "Om's Capital A/c", side: 'cr', amount: 40000 },
    ],
    narration: 'Being Om’s share of goodwill adjusted through the capital accounts of the partners who gain.',
    errors: [
      {
        value: [
          { account: "Manu's Capital A/c", side: 'dr', amount: 25000 },
          { account: "Neela's Capital A/c", side: 'dr', amount: 15000 },
          { account: "Om's Capital A/c", side: 'cr', amount: 40000 },
        ],
        mistake: 'Debited the partners in their new ratio.',
        why: 'Each pays for what that partner gains, so the gaining ratio applies.',
        key: true,
      },
    ],
  },
  {
    id: id(11),
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'format',
    difficulty: 'medium',
    marks: 5,
    prompt: {
      text: `A firm’s capital employed is ${r(1500000)} and the normal rate of return is 10%. Goodwill is to be valued at 2 years’ purchase of the super profit, worked on the simple average of the profits below. Fill in the statement.`,
      tables: [{ head: ['Year', 'Profit'], rows: [['Year 1', r(210000)], ['Year 2', r(250000)], ['Year 3', r(290000)]] }],
    },
    conventions: [NORMAL, WHOLE],
    hints: ['Total, average, normal profit, super profit, goodwill.'],
    working: [
      { title: 'Average', text: `${r(750000)} ÷ 3 = ${r(250000)}` },
      { title: 'Super profit', text: `${r(250000)} − ${r(150000)} = ${r(100000)}` },
    ],
    explanation: `The super profit of ${r(100000)} at 2 years’ purchase gives goodwill of ${r(200000)}.`,
    title: 'Statement of goodwill',
    columns: ['₹'],
    labels: ['Total of the profits', 'Average profit', 'Normal profit', 'Super profit', 'Goodwill', 'Capitalised value'],
    answer: [
      { label: 'Total of the profits', cells: [750000] },
      { label: 'Average profit', cells: [250000] },
      { label: 'Normal profit', cells: [150000] },
      { label: 'Super profit', cells: [100000] },
      { label: 'Goodwill', cells: [200000] },
    ],
    alternatives: {},
    errors: [
      { value: 'Normal profit', mistake: 'Applied the normal rate to the average profit.', why: 'The normal rate applies to capital employed.', key: true },
    ],
  },
  {
    id: id(12),
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Write a short note on the methods of valuing goodwill.' },
    conventions: [],
    hints: ['Name each method and give its formula.'],
    working: [{ title: 'Plan the answer', text: 'One point for each family of methods.' }],
    explanation: 'Goodwill may be valued on average profit, on super profit (by years’ purchase or annuity), or by capitalisation.',
    steps: [
      { text: 'Average profit: a simple or weighted average of adjusted past profits, multiplied by the years’ purchase.', marks: 1 },
      { text: 'Super profit: the average profit less the normal profit on capital employed, multiplied by the years’ purchase.', marks: 1 },
      { text: 'Annuity: the super profit multiplied by the present value of an annuity of ₹ 1, which allows for the time value of money.', marks: 1 },
      { text: 'Capitalisation: the average profit divided by the normal rate less capital employed, which equals the super profit divided by the normal rate.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map(id);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what is a good name worth?'),
  cardsLevel(T, 2, 'Cards: methods, ratios and entries'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 10, 0.8, {
    kinds: ['tf'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 8, 0.7, {
    kinds: ['numeric'],
    difficulty: ['easy'],
    handwrittenIds: hw(4, 7),
  }),
  questionLevel(
    T,
    5,
    'guided',
    'Guided entries',
    6,
    0.7,
    { kinds: ['entry'], difficulty: ['easy', 'medium'] },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Valuing goodwill', 8, 0.7, {
    templateIds: [
      'A16.average-with-loss',
      'A16.weighted-average',
      'A16.remuneration-interest',
      'A16.super-profit',
      'A16.format-super-statement',
      'A16.annuity',
      'A16.capitalise-average',
      'A16.capitalise-super',
      'A16.tf-super-methods',
    ],
    handwrittenIds: hw(3, 5, 6, 11),
  }),
  questionLevel(T, 7, 'medium', 'Adjusting goodwill', 8, 0.7, {
    templateIds: [
      'A16.hidden-goodwill',
      'A16.entry-change-in-ratio',
      'A16.entry-admission-capital',
      'A16.entry-retire-or-death',
      'A16.entry-existing-goodwill',
      'A16.tf-recording',
      'A16.tf-treatment',
    ],
    handwrittenIds: hw(8, 9, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'entry', 'format'],
    difficulty: ['complex'],
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(12),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length goodwill', 2, 0.6, {
    templateIds: ['A16.set-value-three-ways', 'A16.set-goodwill-on-retirement', 'A16.long-treatments'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Goodwill', definition: 'What a firm’s good name is worth, because it is expected to go on earning more than similar firms.' },
  { term: 'Purchased goodwill', definition: 'Goodwill paid for in money or money’s worth, such as the price of a business above its net assets; it may be recorded.' },
  { term: 'Self-generated goodwill', definition: 'Goodwill a firm has built up itself; nothing was paid for it, so it is not recorded.' },
  { term: 'Years’ purchase', definition: 'The number of years’ average profit or super profit a buyer agrees to pay for goodwill.' },
  { term: 'Normal rate of return', definition: 'The rate similar firms earn on capital, often a market rate plus a rate for risk.' },
  { term: 'Normal profit', definition: 'Capital employed multiplied by the normal rate of return.' },
  { term: 'Capital employed', definition: 'The assets used in the trade less outside liabilities.' },
  { term: 'Super profit', definition: 'The excess of the average profit over the normal profit.' },
  { term: 'Annuity method', definition: 'Goodwill found by multiplying the super profit by the present value of an annuity of ₹ 1.' },
  { term: 'Capitalisation', definition: 'Finding the capital that would earn a given profit at the normal rate: the profit divided by that rate.' },
  { term: 'Hidden goodwill', definition: 'Goodwill not stated in figures but inferred from a new partner’s capital and profit share.' },
  { term: 'Gaining ratio', definition: 'The ratio of what continuing partners gain: each partner’s new share less old share.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U10',
    unitTitle: 'Partnership and LLP Accounts',
    title: 'Goodwill in partnership',
    summary:
      'What goodwill is and when it may be recorded; valuing it by average profit, super profit, annuity and capitalisation; adjusting past profits; hidden goodwill; sacrificing and gaining ratios; and the capital account entries on admission, change in ratio, retirement and death.',
    order: 16,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
