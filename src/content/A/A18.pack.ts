/**
 * A18 Retirement and death of a partner: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Goodwill follows AS 26 as taught at Foundation: it is adjusted through the
 * capital accounts of the partners who gain, and the Indian Partnership Act rules apply where nothing is
 * agreed (6% a year on an amount left unpaid to an outgoing partner).
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A18';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const RATIO_ANSWER = 'Type the ratio in lowest terms, for example 3:2.';
const NO_GOODWILL_AC = 'Goodwill is not to appear in the books; it is adjusted through the partners’ capital accounts.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The new ratio and the gaining ratio',
    oneLiner: 'The continuing partners take over the outgoing share; each one’s gain is the new share less the old share.',
    links: ['c3', 'c4'],
  },
  {
    id: 'c2',
    title: 'Revaluation of assets and liabilities',
    oneLiner: 'Changes in values are put through a Revaluation Account, and its result goes to all the partners in the old ratio.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c3',
    title: 'Goodwill on retirement or death',
    oneLiner: 'The outgoing partner is credited with a share of goodwill, paid by the continuing partners in their gaining ratio.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c4',
    title: 'Reserves and accumulated profits or losses',
    oneLiner: 'Reserves, undistributed profits and accumulated losses belong to all the partners and are shared in the old ratio.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c5',
    title: 'Amount due to the retiring partner and its settlement',
    oneLiner: 'The closing balance of the retiring partner’s capital account is paid at once, or turned into a loan repaid with interest.',
    links: ['c3', 'c8'],
  },
  {
    id: 'c6',
    title: 'Share of profit up to the date of death',
    oneLiner: 'A partner who dies during the year is given a share of profit for the part-year, estimated on time or on sales.',
    links: ['c8', 'c1'],
  },
  {
    id: 'c7',
    title: 'Joint life and separate life policies',
    oneLiner: 'A policy paid for by the firm is the firm’s asset, so the amount it brings in is shared by all the partners.',
    links: ['c8', 'c4'],
  },
  {
    id: 'c8',
    title: 'The deceased partner’s capital account and the executor’s account',
    oneLiner: 'The deceased partner’s account gathers every share and closes to the executor’s account, which is paid with interest.',
    links: ['c6', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story firm: Kaveri Textiles, Meera, Nikhil and Pooja sharing 3:2:1; Pooja retires on 31 March 2026. */
const STORY = {
  caps: [300000, 200000, 150000],
  reserve: 60000,
  up: 36000,
  down: 6000,
  goodwill: 120000,
  paid: 85000,
};
const REVAL = STORY.up - STORY.down;
const SH = [3, 2, 1].map((x) => x / 6);
const part = (x: number, i: number) => Math.round(x * (SH[i] ?? 0));
const POOJA_GW = part(STORY.goodwill, 2);
const GW_MEERA = (POOJA_GW * 3) / 5;
const GW_NIKHIL = (POOJA_GW * 2) / 5;
const DUE = (STORY.caps[2] ?? 0) + part(STORY.reserve, 2) + part(REVAL, 2) + POOJA_GW;
const MEERA_END = (STORY.caps[0] ?? 0) + part(STORY.reserve, 0) + part(REVAL, 0) - GW_MEERA;
const NIKHIL_END = (STORY.caps[1] ?? 0) + part(STORY.reserve, 1) + part(REVAL, 1) - GW_NIKHIL;

const lessonChecks: Question[] = [
  {
    id: 'lesson:A18:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: 'Meera, Nikhil and Pooja of Kaveri Textiles share profits in the ratio 3:2:1. Suppose that on Pooja’s retirement Meera and Nikhil agree to share future profits in the ratio 4:3. Find their gaining ratio.',
    },
    conventions: [RATIO_ANSWER],
    hints: ['Gain = new share − old share, for each of them.', 'Put both gains on a common denominator before writing the ratio.'],
    working: [
      { title: 'Meera', text: '4/7 − 3/6 = 24/42 − 21/42 = 3/42' },
      { title: 'Nikhil', text: '3/7 − 2/6 = 18/42 − 14/42 = 4/42' },
      { title: 'Gaining ratio', text: '3/42 : 4/42 = 3:4' },
    ],
    explanation: 'Meera gains 3/42 and Nikhil 4/42 of the firm, so they gain in the ratio 3:4, even though Meera has the larger new share.',
    unit: 'ratio',
    answer: 0.75,
    tolerance: 0,
    display: '3:4',
    errors: [
      { value: 4 / 3, mistake: 'Gave the new ratio as the gaining ratio.', why: 'The new ratio is each partner’s whole future share; the gain is only the part added to the old share.', key: true },
      { value: 1.5, mistake: 'Used the old ratio of the continuing partners.', why: 'The gain equals the old ratio only when nothing new is agreed.' },
      { value: 1, mistake: 'Subtracted the ratio terms directly.', why: 'Terms of different ratios are parts of different totals; turn them into fractions first.' },
    ],
  },
  {
    id: 'lesson:A18:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nOn Pooja’s retirement from Kaveri Textiles, the General Reserve of ${r(60000)} is shared only by Meera and Nikhil, because they are the partners who carry on the business.`,
    },
    conventions: [],
    hints: ['When was the reserve built up?', 'Was Pooja a partner then?'],
    working: [{ title: 'Check the statement', text: 'The reserve was set aside from profits earned while all three were partners, so all three share it in the old ratio 3:2:1.' }],
    explanation: 'False. The reserve belongs to all the partners who were there when it was built up, Pooja included, so it is shared in the old ratio.',
    answer: false,
    reason: 'The reserve was built up from profits earned while Pooja was a partner, so it is credited to all three partners in the old ratio 3:2:1.',
    errors: [
      {
        value: true,
        mistake: 'Gave the reserve to the partners who stay.',
        why: 'Reserves belong to the old firm; the outgoing partner takes a share in the old ratio.',
        key: true,
      },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Pooja leaves Kaveri Textiles**',
      'Meera, Nikhil and Pooja run Kaveri Textiles in Surat and share profits in the ratio 3:2:1. After many years Pooja decides to retire on 31 March 2026. Meera and Nikhil will carry on the business.',
      '',
      'Pooja’s capital account shows what Pooja put in and has earned so far. But it does not yet show everything Pooja is owed. The firm has a reserve, built up from profits all three earned. The building is worth more than its book figure. And the business has a good name with customers, which brings in profits year after year.',
      '',
      'Pooja helped build all of these, and Meera and Nikhil will keep enjoying them. Before Pooja is paid, the books must be brought up to date so that Pooja gets a fair share of each.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why two different ratios?**',
      'Anything that arose while all three were partners, such as a reserve, a change in the value of assets or goodwill already in the books, belongs to the old firm. So it is shared by everyone, Pooja included, in the old ratio.',
      'Pooja’s share of goodwill is different: Meera and Nikhil take over Pooja’s share of future profits, so they pay Pooja for it. Each pays for what that partner gains, so the debit follows the **gaining ratio** (new share − old share).',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'The steps on a retirement',
    steps: [
      {
        title: '1. Ratios',
        md: 'Decide the new ratio of the continuing partners. With nothing agreed they keep their old ratio, here 3:2, and that is also their gaining ratio.',
      },
      {
        title: '2. Revaluation',
        md: `The building rises by ${r(STORY.up)} and stock falls by ${r(STORY.down)}: a revaluation profit of ${r(REVAL)}, credited 3:2:1 as ${r(part(REVAL, 0))}, ${r(part(REVAL, 1))} and ${r(part(REVAL, 2))}.`,
      },
      {
        title: '3. Reserves',
        md: `The General Reserve of ${r(STORY.reserve)} is credited 3:2:1 as ${r(part(STORY.reserve, 0))}, ${r(part(STORY.reserve, 1))} and ${r(part(STORY.reserve, 2))}.`,
      },
      {
        title: '4. Goodwill',
        md: `Goodwill is valued at ${r(STORY.goodwill)}. Pooja’s 1/6 share, ${r(POOJA_GW)}, is credited to Pooja and debited to Meera ${r(GW_MEERA)} and Nikhil ${r(GW_NIKHIL)} in the gaining ratio 3:2. No Goodwill Account is opened.`,
      },
      {
        title: '5. Settlement',
        md: `Pooja’s account now shows ${r(DUE)}. Pooja is paid ${r(STORY.paid)} by cheque and ${r(DUE - STORY.paid)} is moved to Pooja’s loan account. With no rate agreed, it earns interest at 6% a year until paid.`,
      },
    ],
  },
  {
    type: 'example',
    title: 'Worked example: the capital accounts of Kaveri Textiles on 31 March 2026',
    md: `All three accounts are kept side by side. Pooja’s account is closed; Meera and Nikhil carry down ${r(MEERA_END)} and ${r(NIKHIL_END)}.`,
    table: {
      head: ['Particulars', 'Meera', 'Nikhil', 'Pooja'],
      rows: [
        ['By Balance b/d', r(STORY.caps[0] ?? 0), r(STORY.caps[1] ?? 0), r(STORY.caps[2] ?? 0)],
        ['By General Reserve A/c', r(part(STORY.reserve, 0)), r(part(STORY.reserve, 1)), r(part(STORY.reserve, 2))],
        ['By Revaluation A/c', r(part(REVAL, 0)), r(part(REVAL, 1)), r(part(REVAL, 2))],
        ['By Meera’s and Nikhil’s Capital A/cs (goodwill)', '—', '—', r(POOJA_GW)],
        ['To Pooja’s Capital A/c (goodwill)', r(GW_MEERA), r(GW_NIKHIL), '—'],
        ['To Bank A/c', '—', '—', r(STORY.paid)],
        ['To Pooja’s Loan A/c', '—', '—', r(DUE - STORY.paid)],
        ['To Balance c/d', r(MEERA_END), r(NIKHIL_END), '—'],
      ],
    },
  },
  {
    type: 'text',
    md: [
      '**When a partner dies instead**',
      'Suppose Pooja had died on 31 December 2025 instead. The same steps apply, with four more:',
      `• **Profit to the date of death.** The year is not over, so Pooja’s share is estimated: on the basis of time from last year’s profit (say ${r(360000)} × 9/12 × 1/6 = ${r(45000)}), or on the basis of sales, at last year’s rate of profit on sales. It is credited through a Profit and Loss Suspense Account.`,
      `• **Life policies.** If the firm’s joint life policy pays ${r(300000)} and the premiums were charged as an expense, the amount is shared by all three in the old ratio: Pooja’s estate gets ${r(50000)}.`,
      '• **Executor’s account.** The balance of Pooja’s capital account is transferred to Pooja’s executor’s account, because it is now owed to the estate.',
      '• **Interest.** Until paid, the executor’s balance earns the agreed rate, or 6% a year when nothing is agreed.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Which ratio for which item',
      head: ['Item', 'Shared by', 'Ratio'],
      rows: [
        ['Reserves and undistributed profits', 'All partners', 'Old ratio'],
        ['Accumulated losses', 'All partners', 'Old ratio'],
        ['Profit or loss on revaluation', 'All partners', 'Old ratio'],
        ['Goodwill already in the books (written off)', 'All partners', 'Old ratio'],
        ['Outgoing partner’s share of goodwill', 'Continuing partners who gain', 'Gaining ratio'],
        ['Life policy amount (premiums charged as expense)', 'All partners', 'Old ratio'],
        ['Profits after the change', 'Continuing partners', 'New ratio'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why the outgoing partner’s balance is a liability**',
      'Once Pooja has left, Pooja is no longer an owner. What the firm still owes is a debt to an outsider, so it is shown in a loan account (or, on a death, an executor’s account) among the liabilities, and the law gives interest on it at 6% a year when nothing else is agreed.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A18.card-${String(n).padStart(2, '0')}`,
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
    'Gaining ratio on a retirement',
    'Gain of each continuing partner = new share − old share. When nothing is agreed, the continuing partners keep their old ratio, which is then both their new ratio and their gaining ratio.',
    `Old ratio 4:3:2, the third partner retires, nothing agreed: new ratio and gaining ratio 4:3. With goodwill of ${r(189000)}, the outgoing 2/9 share is ${r(42000)}, paid ${r(24000)} and ${r(18000)}.`,
    'Working old share − new share (the admission formula) and reading the result as a gain.',
  ),
  card(
    2,
    'c1',
    'New ratio when the outgoing share is taken over in a stated ratio',
    'Write the outgoing share as a fraction of the firm, split it in the stated ratio, and add each part to the old share. The stated ratio is itself the gaining ratio.',
    `Old ratio 5:3:2; the third partner’s 2/10 is taken over 1:1. New shares 5/10 + 1/10 = 6/10 and 3/10 + 1/10 = 4/10: new ratio 3:2, gaining ratio 1:1. With goodwill of ${r(100000)}, each pays ${r(10000)} of the outgoing ${r(20000)}.`,
    'Adding the ratio terms directly without first turning them into fractions of the same firm.',
  ),
  card(
    3,
    'c2',
    'Revaluation Account: which side?',
    'Debit (losses): a fall in an asset, a new or higher provision, a liability brought in. Credit (gains): a rise in an asset, an unrecorded asset brought in, a liability reduced. The balance goes to all the partners in the old ratio.',
    `Building up ${r(50000)}, stock down ${r(8000)}, provision of ${r(6000)} created: profit ${r(36000)}, shared 3:2:1 as ${r(18000)}, ${r(12000)} and ${r(6000)}.`,
    'Treating a new provision for doubtful debts as a gain, or leaving the outgoing partner out of the result.',
  ),
  card(
    4,
    'c2',
    'Why does the outgoing partner share the revaluation result?',
    'The change in values happened while the outgoing partner was still a partner. The gain or loss belongs to the old firm, so it is shared in the old ratio before the partner is paid.',
    `Revaluation loss ${r(30000)}, old ratio 2:2:1: the outgoing partner with 1/5 is debited ${r(6000)}.`,
    'Sharing the revaluation result in the new ratio among the continuing partners only.',
  ),
  card(
    5,
    'c3',
    'Entry for goodwill on a retirement',
    'Gaining partners’ Capital A/cs Dr (in the gaining ratio); To outgoing partner’s Capital A/c (that partner’s share of the firm’s goodwill). No Goodwill Account is raised, because goodwill the firm has not bought is not recorded.',
    `Goodwill ${r(240000)}, old ratio 3:2:1, the 1/6 partner retires, nothing agreed: debit the others ${r(24000)} and ${r(16000)}; credit the retiring partner ${r(40000)}.`,
    'Debiting the continuing partners with their own shares of the whole goodwill instead of the outgoing share.',
  ),
  card(
    6,
    'c3',
    'Goodwill already in the balance sheet, and hidden goodwill',
    'Goodwill already in the books is first written off among all the partners in the old ratio. If the outgoing partner is paid a lump sum above the balance due, the excess is that partner’s share of goodwill, borne by the gaining partners.',
    `Balance due ${r(260000)}, paid ${r(300000)} in full settlement: hidden goodwill ${r(40000)}, borne 3:1 as ${r(30000)} and ${r(10000)}.`,
    'Writing off book goodwill among the continuing partners only, or charging the excess payment to the Profit and Loss Account.',
  ),
  card(
    7,
    'c4',
    'Reserves and accumulated profits or losses',
    'General Reserve and a credit balance of the Profit and Loss Account are credited, and a debit balance (accumulated loss) is debited, to all the partners in the old ratio.',
    `General Reserve ${r(90000)} and a debit balance of ${r(15000)} in the Profit and Loss Account, old ratio 2:2:1: net ${r(75000)}, so the 1/5 partner is credited ${r(15000)}.`,
    'Adding a debit balance of the Profit and Loss Account as if it were a profit.',
  ),
  card(
    8,
    'c4',
    'Workmen Compensation and Investment Fluctuation Reserves',
    'Meet the claim out of the Workmen Compensation Reserve and the fall in investments out of the Investment Fluctuation Reserve; only what is left of each is shared in the old ratio.',
    `Workmen Compensation Reserve ${r(50000)} with a claim of ${r(20000)}: ${r(30000)} is shared. Investment Fluctuation Reserve ${r(24000)}, investments down ${r(9000)}: ${r(15000)} is shared.`,
    'Sharing the whole of each special reserve and ignoring the claim or the fall in value.',
  ),
  card(
    9,
    'c5',
    'Amount due to a retiring partner',
    'Capital + share of reserves, revaluation profit and goodwill + profit and interest to the date of retirement − drawings − share of losses. It is the closing balance of the retiring partner’s capital account.',
    `Capital ${r(200000)} + reserve ${r(30000)} + goodwill ${r(40000)} − revaluation loss ${r(10000)} − drawings ${r(20000)} = ${r(240000)}.`,
    'Forgetting to deduct drawings, or adding the whole goodwill of the firm instead of the partner’s share.',
  ),
  card(
    10,
    'c5',
    'Settling the amount due',
    'Paid at once: Capital A/c Dr; To Bank A/c. Left in the firm: Capital A/c Dr; To Loan A/c. With no rate agreed the outgoing partner is entitled to interest at 6% a year (or, at that partner’s choice, a share of profits earned with the money). In instalments: each year interest on the balance is credited and instalment plus interest paid.',
    `Loan ${r(300000)} repaid in 3 yearly instalments with 10% interest: pay ${r(130000)}, then ${r(120000)}, then ${r(110000)}.`,
    'Charging interest on the original loan every year instead of on the balance still unpaid.',
  ),
  card(
    11,
    'c5',
    'Adjusting the continuing partners’ capitals',
    'Required capital = agreed total capital × new share. A partner below it brings in the shortfall; a partner above it withdraws the surplus (or the difference goes to current accounts, if so agreed).',
    `Total ${r(600000)} in 2:1 requires ${r(400000)} and ${r(200000)}. Adjusted capitals ${r(350000)} and ${r(230000)}: the first brings in ${r(50000)}, the second withdraws ${r(30000)}.`,
    'Dividing the total capital in the old ratio instead of the new one.',
  ),
  card(
    12,
    'c6',
    'Profit to the date of death: time basis',
    'Share = past profit (last year, or an average, as the deed says) × months from 1 April to the date of death ÷ 12 × the deceased partner’s share. Profit and Loss Suspense A/c Dr; To deceased partner’s Capital A/c.',
    `Last year’s profit ${r(480000)}, death on 30 September, share 1/4: ${r(480000)} × 6/12 × 1/4 = ${r(60000)}.`,
    'Giving a full year’s share, or counting the months after the death.',
  ),
  card(
    13,
    'c6',
    'Profit to the date of death: sales (turnover) basis',
    'Rate of profit = last year’s profit ÷ last year’s sales. Share = sales from 1 April to the date of death × that rate × the deceased partner’s share.',
    `Last year: sales ${r(5000000)}, profit ${r(500000)} (10%). Sales to the date of death ${r(1800000)}, share 2/5: ${r(1800000)} × 10% × 2/5 = ${r(72000)}.`,
    'Working the share on months when the deed asks for the sales basis.',
  ),
  card(
    14,
    'c7',
    'Joint life policy, premiums charged as an expense',
    'The premium is debited to the Profit and Loss Account each year. On a death the policy amount is received (Bank A/c Dr; To Joint Life Policy A/c) and then shared: Joint Life Policy A/c Dr; To all partners’ Capital A/cs in the old ratio.',
    `Policy ${r(600000)}, old ratio 3:2:1, the 1/6 partner dies: that partner’s capital account is credited ${r(100000)}.`,
    'Crediting the whole policy amount to the partner who died.',
  ),
  card(
    15,
    'c7',
    'Separate life policies',
    'Each partner has a policy paid for by the firm. On one partner’s death the firm collects the sum assured on that policy; the other policies are worth their surrender values. When the premiums are expenses, the whole claim is shared by all the partners in the old ratio.',
    `Sum assured on the deceased partner’s policy ${r(400000)}; surrender values of the others ${r(60000)} and ${r(50000)}: claim ${r(510000)}, of which a 1/3 partner gets ${r(170000)}.`,
    'Leaving out the surrender values, or crediting the deceased partner with the whole sum assured.',
  ),
  card(
    16,
    'c8',
    'Executor’s account',
    'The deceased partner’s capital account is closed: Capital A/c Dr; To Executor’s A/c. The executor is paid as agreed, at once or in instalments; interest on the unpaid balance is credited to the executor’s account (6% a year when nothing is agreed).',
    `${r(400000)} due on 30 September, unpaid until 31 March, no rate agreed: interest ${r(400000)} × 6% × 6/12 = ${r(12000)}.`,
    'Charging a full year’s interest in the year of death, or charging interest on an amount already paid.',
  ),
  card(
    17,
    'c8',
    'The deceased partner’s capital account',
    'Credit: opening capital, shares of reserves, revaluation profit, goodwill (from the gaining partners), profit to the date of death and any life policy amount. Debit: drawings and shares of losses. The balancing figure is transferred to the executor’s account.',
    `Capital ${r(200000)} + reserve ${r(20000)} + profit ${r(15000)} + policy ${r(50000)} − drawings ${r(10000)} = ${r(275000)} owed to the executor.`,
    'Leaving the drawings out, or crediting the whole policy amount to the deceased partner.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A18:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nAsha, Bimal and Charu are partners in Indus Optics, sharing profits in the ratio 2:2:1. Charu retires and nothing is agreed about the future ratio. Asha and Bimal will now share profits equally.`,
    },
    conventions: [],
    hints: ['With nothing agreed, which ratio do the continuing partners keep?', 'Write their old ratio in lowest terms.'],
    working: [{ title: 'Check the statement', text: 'Asha and Bimal keep their old ratio 2:2 between themselves, which is 1:1.' }],
    explanation: 'True. With nothing agreed, Asha and Bimal keep their old ratio 2:2, which is the same as sharing equally.',
    answer: true,
    reason: 'With nothing agreed, the continuing partners keep their old ratio between themselves, and 2:2 is the same as 1:1.',
    errors: [
      {
        value: false,
        mistake: 'Thought the outgoing share must change the ratio.',
        why: 'Charu’s share is taken over in the ratio 2:2, so Asha and Bimal stay equal.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A18:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nWhen Devika retires from Sindhu Caterers, the firm opens a Goodwill Account at the full value of its goodwill and keeps it in the balance sheet of the continuing partners.`,
    },
    conventions: ['The firm has never bought goodwill from anyone.'],
    hints: ['May a firm record goodwill it has built up itself?', 'How is the retiring partner paid for goodwill instead?'],
    working: [
      {
        title: 'Check the statement',
        text: 'Goodwill the firm has built up itself is not recorded in its books. The retiring partner’s share is credited to that partner and debited to the gaining partners.',
      },
    ],
    explanation: 'False. Self-generated goodwill is not shown in the books; Devika’s share is adjusted through the capital accounts of the partners who gain.',
    answer: false,
    reason: 'Goodwill the firm has not bought is not recorded in its books, so Devika’s share of goodwill is adjusted by debiting the gaining partners’ capital accounts and crediting Devika’s.',
    errors: [
      {
        value: true,
        mistake: 'Recorded goodwill the firm built up itself.',
        why: 'Only goodwill that has been paid for is recorded; on a retirement it is adjusted through the capital accounts.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A18:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nFarida, Gopal and Hema are partners in Ravi Pharma, sharing profits in the ratio 2:1:1. Hema dies on 30 June 2025. On the basis of time, using last year’s profit of ${r(480000)}, Hema’s share of profit up to the date of death is ${r(30000)}.`,
    },
    conventions: [FY_END],
    hints: ['How many months from 1 April to 30 June?', 'Hema’s share is 1/4.'],
    working: [{ title: 'Check the statement', text: `${r(480000)} × 3/12 × 1/4 = ${r(30000)}` }],
    explanation: `True. Three months of last year’s profit is ${r(120000)}, and Hema’s 1/4 share of it is ${r(30000)}.`,
    answer: true,
    reason: `From 1 April to 30 June is 3 months, so the share is ${r(480000)} × 3/12 × 1/4 = ${r(30000)}.`,
    errors: [
      {
        value: false,
        mistake: 'Took a full year’s share or the months after the death.',
        why: 'The share covers only the 3 months from 1 April to the date of death.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A18:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Jaya, Kiran and Latif share profits in the ratio 2:2:1. Latif retires. The balance sheet shows a Workmen Compensation Reserve of ${r(50000)}, and a claim of ${r(20000)} is to be met from it. How much of this reserve is credited to Latif?`,
    },
    conventions: ['The claim is kept in the books as a liability.'],
    hints: ['Meet the claim first.', 'Only what is left of the reserve is shared, in the old ratio.'],
    working: [{ title: 'Free reserve', text: `${r(50000)} − ${r(20000)} = ${r(30000)}; Latif’s 1/5 share = ${r(6000)}` }],
    explanation: `The claim of ${r(20000)} is a liability met from the reserve. The remaining ${r(30000)} is shared 2:2:1, so Latif gets ${r(6000)}.`,
    options: [
      { id: 'a', text: r(10000) },
      { id: 'b', text: r(6000) },
      { id: 'c', text: r(4000) },
      { id: 'd', text: r(30000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Shared the whole reserve and ignored the claim.', why: 'The claim is met out of the reserve first; only the balance belongs to the partners.', key: true },
      { value: 'c', mistake: 'Shared the claim instead of the balance.', why: 'The claim is a liability to the workers; it is the remaining reserve that is shared.' },
      { value: 'd', mistake: 'Gave Latif the whole free reserve.', why: 'The free reserve is shared by all the partners in the old ratio.' },
    ],
  },
  {
    id: 'hw:A18:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Manoj, Neela and Omkar share profits in the ratio 3:2:1. The firm charges its joint life policy premiums to the Profit and Loss Account. Omkar dies, and the policy pays ${r(600000)}. How much is credited to Omkar’s capital account?`,
    },
    conventions: [],
    hints: ['Who paid for the policy?', 'The amount belongs to the firm and is shared in the old ratio.'],
    working: [{ title: 'Omkar’s share', text: `${r(600000)} × 1/6 = ${r(100000)}` }],
    explanation: `The premiums were borne by all three partners as an expense, so the policy amount is shared 3:2:1 and Omkar is credited ${r(100000)}.`,
    options: [
      { id: 'a', text: r(600000) },
      { id: 'b', text: r(200000) },
      { id: 'c', text: r(100000) },
      { id: 'd', text: 'Nothing; the amount goes to Manoj and Neela' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Credited the whole policy amount to the partner who died.', why: 'The policy is the firm’s asset, paid for by all the partners, so all of them share the amount.', key: true },
      { value: 'b', mistake: 'Shared the policy amount equally.', why: 'The old ratio 3:2:1 applies.' },
      { value: 'd', mistake: 'Gave the policy amount to the surviving partners only.', why: 'Omkar shared the cost of the premiums, so Omkar’s estate shares the amount.' },
    ],
  },
  {
    id: 'hw:A18:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Pallavi dies on 30 September 2025, and ${r(300000)} is credited to Pallavi’s executor’s account. Nothing is paid until 31 March 2026. No rate of interest has been agreed, and the executor chooses interest rather than a share of profits. What interest is credited to the executor’s account for the year ended 31 March 2026?`,
    },
    conventions: ['Interest is simple interest, worked by months.'],
    hints: ['With no rate agreed, the law allows 6% a year.', 'Count the months from 30 September to 31 March.'],
    working: [{ title: 'Interest', text: `${r(300000)} × 6% × 6/12 = ${r(9000)}` }],
    explanation: `The executor is entitled to 6% a year on the unpaid amount for the 6 months: ${r(9000)}.`,
    options: [
      { id: 'a', text: r(9000) },
      { id: 'b', text: r(18000) },
      { id: 'c', text: 'Nil' },
      { id: 'd', text: r(309000) },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Charged interest for a full year.', why: 'The amount was unpaid for only 6 months of the year.', key: true },
      { value: 'c', mistake: 'Allowed no interest because no rate was agreed.', why: 'When nothing is agreed, the law gives 6% a year on the unpaid amount.' },
      { value: 'd', mistake: 'Gave the balance with interest instead of the interest.', why: 'The question asks for the interest only.' },
    ],
  },
  {
    id: 'hw:A18:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: 'Qadir, Rekha and Sunil are partners in Pune Packers, sharing profits in the ratio 5:3:2. Sunil retires, and Qadir and Rekha take over Sunil’s share in the ratio 2:1. Find the new ratio of Qadir and Rekha.',
    },
    conventions: [RATIO_ANSWER],
    hints: ['Sunil’s share is 2/10 of the firm.', 'Split it 2:1 and add each part to the old share.'],
    working: [
      { title: 'Qadir', text: '5/10 + 2/10 × 2/3 = 15/30 + 4/30 = 19/30' },
      { title: 'Rekha', text: '3/10 + 2/10 × 1/3 = 9/30 + 2/30 = 11/30' },
    ],
    explanation: 'The new shares are 19/30 and 11/30, so the new ratio is 19:11.',
    unit: 'ratio',
    answer: 19 / 11,
    tolerance: 0,
    display: '19:11',
    errors: [
      { value: 7 / 4, mistake: 'Added the ratio terms directly.', why: 'Sunil’s share is 2/10 of the firm; split it as a fraction, then add each part to the old share.', key: true },
      { value: 2, mistake: 'Gave the ratio of taking over as the new ratio.', why: '2:1 is the gaining ratio; the new share is the old share plus the part taken over.' },
      { value: 5 / 3, mistake: 'Kept the old ratio.', why: 'The shares change because Sunil’s share is taken over 2:1, not 5:3.' },
    ],
  },
  {
    id: 'hw:A18:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: 'Tanvi, Uday and Vimal share profits in the ratio 2:2:1. Uday dies on 30 September 2025. The deed provides that a deceased partner’s share of profit up to the date of death is worked out on the basis of sales, at last year’s rate of profit on sales. Find Uday’s share.',
      tables: [
        {
          head: ['Item', 'Detail'],
          rows: [
            ['Sales for the year ended 31 March 2025', r(4000000)],
            ['Profit for the year ended 31 March 2025', r(400000)],
            ['Sales from 1 April 2025 to 30 September 2025', r(1500000)],
          ],
        },
      ],
    },
    conventions: ['The share is worked on the basis of sales (turnover).', FY_END, WHOLE_ANSWER],
    hints: ['Rate of profit = last year’s profit ÷ last year’s sales.', 'Apply it to the sales up to the date of death, then take Uday’s 2/5.'],
    working: [
      { title: 'Rate of profit on sales', text: `${r(400000)} / ${r(4000000)} = 10%` },
      { title: 'Profit to the date of death', text: `${r(1500000)} × 10% = ${r(150000)}` },
      { title: 'Uday’s share', text: `${r(150000)} × 2/5 = ${r(60000)}` },
    ],
    explanation: `On the sales basis the profit to the date of death is ${r(150000)}, and Uday’s 2/5 share is ${r(60000)}.`,
    unit: 'rupees',
    answer: 60000,
    tolerance: 0,
    display: r(60000),
    errors: [
      { value: 80000, mistake: 'Worked the share on the basis of time.', why: 'The deed asks for the sales basis, so the sales of the period decide the profit, not the 6 months.', key: true },
      { value: 160000, mistake: 'Gave a full year’s share of last year’s profit.', why: 'Only the profit on the sales up to the date of death is shared.' },
      { value: 150000, mistake: 'Gave the firm’s profit for the period instead of Uday’s share.', why: 'Uday takes 2/5 of it.' },
      { value: 600000, mistake: 'Shared the sales instead of the profit on them.', why: 'Only 10% of the sales is profit.' },
    ],
  },
  {
    id: 'hw:A18:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 4,
    prompt: {
      text: 'Waman, Yusuf and Zoya are partners in Nashik Agro, sharing profits equally. Zoya retires on 31 March 2026. Using the figures below, find the amount due to Zoya.',
      tables: [
        {
          head: ['Item', 'Detail'],
          rows: [
            ['Balance of Zoya’s capital account', r(240000)],
            ['General Reserve', r(90000)],
            ['Result of revaluation', `Loss of ${r(18000)}`],
            ['Goodwill of the firm', r(150000)],
            ['Zoya’s drawings for the year, not yet closed to the capital account', r(15000)],
          ],
        },
      ],
    },
    conventions: [NO_GOODWILL_AC, 'The profit for the year has already been credited to the capital accounts.', WHOLE_ANSWER],
    hints: ['Zoya’s share of each firm-level figure is 1/3.', 'Add the shares of reserve and goodwill; deduct the revaluation loss and the drawings.'],
    working: [
      { title: 'Shares', text: `Reserve ${r(30000)}; revaluation loss ${r(6000)}; goodwill ${r(50000)}` },
      { title: 'Amount due', text: `${r(240000)} + ${r(30000)} − ${r(6000)} + ${r(50000)} − ${r(15000)} = ${r(299000)}` },
    ],
    explanation: `Zoya’s capital account gathers a third of the reserve and the goodwill, less a third of the revaluation loss and the drawings, closing at ${r(299000)}.`,
    unit: 'rupees',
    answer: 299000,
    tolerance: 0,
    display: r(299000),
    errors: [
      { value: 399000, mistake: 'Credited the whole goodwill of the firm.', why: 'Zoya is paid only for Zoya’s one-third share of the goodwill.', key: true },
      { value: 314000, mistake: 'Did not deduct the drawings.', why: 'Drawings reduce what the firm owes the partner.' },
      { value: 311000, mistake: 'Treated the revaluation loss as a profit.', why: 'A loss on revaluation reduces what is due.' },
    ],
  },
  {
    id: 'hw:A18:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'entry',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Anil, Bina and Chitra are partners in Hampi Tours, sharing profits in the ratio 3:2:1. Chitra retires, and Anil and Bina agree to share future profits equally. The goodwill of the firm is valued at ${r(180000)}. Pass the journal entry for goodwill.`,
    },
    conventions: [NO_GOODWILL_AC, WHOLE],
    hints: ['Work out new share − old share for Anil and for Bina.', 'Only a partner who gains is debited.'],
    working: [
      { title: 'Gains', text: 'Anil: 1/2 − 3/6 = 0. Bina: 1/2 − 2/6 = 1/6.' },
      { title: 'Amounts', text: `Chitra’s share ${r(180000)} × 1/6 = ${r(30000)}, all paid by Bina.` },
    ],
    explanation: `Anil’s share does not change, so only Bina gains. Bina pays Chitra ${r(30000)} for the whole of Chitra’s 1/6 share.`,
    accounts: ['Anil’s Capital A/c', 'Bina’s Capital A/c', 'Chitra’s Capital A/c', 'Goodwill A/c', 'Revaluation A/c'],
    answer: [
      { account: 'Bina’s Capital A/c', side: 'dr', amount: 30000 },
      { account: 'Chitra’s Capital A/c', side: 'cr', amount: 30000 },
    ],
    narration: 'Being Chitra’s share of goodwill adjusted through the capital account of the gaining partner.',
    errors: [
      {
        value: [
          { account: 'Anil’s Capital A/c', side: 'dr', amount: 15000 },
          { account: 'Bina’s Capital A/c', side: 'dr', amount: 15000 },
          { account: 'Chitra’s Capital A/c', side: 'cr', amount: 30000 },
        ],
        mistake: 'Debited the continuing partners in the new ratio.',
        why: 'They pay only for what each gains; Anil gains nothing.',
        key: true,
      },
      {
        value: [
          { account: 'Anil’s Capital A/c', side: 'dr', amount: 18000 },
          { account: 'Bina’s Capital A/c', side: 'dr', amount: 12000 },
          { account: 'Chitra’s Capital A/c', side: 'cr', amount: 30000 },
        ],
        mistake: 'Debited the continuing partners in their old ratio.',
        why: 'A new ratio has been agreed, so the gains are not in the old ratio.',
      },
    ],
  },
  {
    id: 'hw:A18:11',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'format',
    difficulty: 'medium',
    marks: 4,
    prompt: {
      text: 'Deepak, Esha and Faiz share profits in the ratio 2:1:1. Faiz dies on 30 June 2025. Using the figures below, prepare Faiz’s capital account and transfer the balance to the executor’s account.',
      tables: [
        {
          head: ['Item', 'Detail'],
          rows: [
            ['Faiz’s capital on 1 April 2025', r(200000)],
            ['General Reserve', r(80000)],
            ['Profit for the year ended 31 March 2025', r(240000)],
            ['Joint life policy amount received', r(200000)],
            ['Faiz’s drawings from 1 April 2025 to 30 June 2025', r(10000)],
          ],
        },
      ],
    },
    conventions: [
      'The share of profit up to the date of death is based on the previous year’s profit, on the basis of time, and is credited through a Profit and Loss Suspense Account.',
      'The firm charges the policy premiums to the Profit and Loss Account; the policy amount is shared by all the partners in the old ratio.',
      'Goodwill is ignored.',
      WHOLE,
    ],
    hints: ['Faiz’s share is 1/4.', 'From 1 April to 30 June is 3 months.', 'The executor gets the balancing figure.'],
    working: [
      { title: 'Shares', text: `Reserve ${r(20000)}; profit ${r(240000)} × 3/12 × 1/4 = ${r(15000)}; policy ${r(50000)}` },
      { title: 'Due to the executor', text: `${r(200000)} + ${r(20000)} + ${r(15000)} + ${r(50000)} − ${r(10000)} = ${r(275000)}` },
    ],
    explanation: `Faiz’s account is credited with a quarter of the reserve, the profit for 3 months and a quarter of the policy, less drawings; the ${r(275000)} left is owed to the estate.`,
    title: 'Faiz’s Capital A/c',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: [
      'To Drawings A/c',
      'To Faiz’s Executor’s A/c',
      'By Balance b/d',
      'By General Reserve A/c',
      'By Profit and Loss Suspense A/c',
      'By Joint Life Policy A/c',
      'Total',
      'To Profit and Loss Suspense A/c',
      'To Faiz’s Loan A/c',
    ],
    answer: [
      { label: 'To Drawings A/c', cells: [10000, null] },
      { label: 'To Faiz’s Executor’s A/c', cells: [275000, null] },
      { label: 'By Balance b/d', cells: [null, 200000], given: true },
      { label: 'By General Reserve A/c', cells: [null, 20000] },
      { label: 'By Profit and Loss Suspense A/c', cells: [null, 15000] },
      { label: 'By Joint Life Policy A/c', cells: [null, 50000] },
      { label: 'Total', cells: [285000, 285000], subtotal: true },
    ],
    alternatives: {
      'To Faiz’s Executor’s A/c': ["To Faiz's Executor's A/c", 'To Faiz’s Executor’s Account'],
      'By Profit and Loss Suspense A/c': ['By Profit and Loss Suspense Account'],
      'By Joint Life Policy A/c': ['By Joint Life Policy Account'],
    },
    errors: [
      { value: 'By Joint Life Policy A/c', mistake: 'Credited the whole policy amount to Faiz.', why: 'The policy amount is shared by all the partners in the old ratio, so Faiz gets a quarter.', key: true },
      { value: 'By Profit and Loss Suspense A/c', mistake: 'Credited a full year’s share of profit.', why: 'Faiz was a partner for only 3 months of the year.' },
    ],
  },
  {
    id: 'hw:A18:12',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: {
      text: 'Gita is retiring from Konkan Spices after twenty years. Explain the ways in which the firm may settle the amount due to Gita, and the interest Gita is entitled to if part of it is left unpaid.',
    },
    conventions: [],
    hints: ['Think of paying at once, paying later and paying in parts.', 'What does the law give when no rate is agreed?'],
    working: [{ title: 'Plan the answer', text: 'Give one point each on paying in full, a loan, instalments, and interest.' }],
    explanation: 'The amount due may be paid in full, left as a loan, or paid in instalments; whatever is unpaid earns the agreed interest, or 6% a year (or a share of profits) when nothing is agreed.',
    steps: [
      { text: 'Payment in full: if the firm has the cash, the whole amount due is paid at once, debiting Gita’s capital account and crediting the bank account.', marks: 1 },
      { text: 'Transfer to a loan account: the amount, or the part not paid, is credited to Gita’s loan account and shown as a liability until it is repaid.', marks: 1 },
      { text: 'Instalments: the loan may be repaid in agreed instalments, each year paying one instalment of principal together with the interest on the balance outstanding.', marks: 1 },
      { text: 'Interest: the agreed rate applies; if nothing is agreed, the Indian Partnership Act lets the outgoing partner claim interest at 6% a year on the unpaid amount, or instead a share of the profits earned with it.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: when a partner leaves'),
  cardsLevel(T, 2, 'Cards: ratios, entries and settlements'),
  questionLevel(T, 3, 'recognition', 'Spot the ratio', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 8, 0.7, {
    kinds: ['numeric'],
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
  questionLevel(T, 6, 'medium', 'Ratios, revaluation and goodwill', 8, 0.7, {
    templateIds: [
      'A18.gaining-ratio-agreed',
      'A18.new-ratio-taken-over',
      'A18.revaluation-share',
      'A18.format-revaluation-account',
      'A18.goodwill-valued-share',
      'A18.hidden-goodwill',
      'A18.entry-goodwill-gaining',
      'A18.reserve-share-special',
    ],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 7, 'medium', 'Settling with the retiring partner', 8, 0.7, {
    templateIds: ['A18.amount-due', 'A18.entry-settlement', 'A18.loan-interest-default', 'A18.mcq-unpaid-balance', 'A18.set-journalise-retirement'],
    handwrittenIds: hw(12),
  }),
  questionLevel(T, 8, 'medium', 'When a partner dies', 8, 0.7, {
    templateIds: [
      'A18.death-profit-turnover',
      'A18.death-profit-average',
      'A18.entry-profit-suspense',
      'A18.entry-jlp-distribution',
      'A18.tf-life-policies',
      'A18.executor-interest',
      'A18.entry-executor-transfer',
    ],
    handwrittenIds: hw(6, 8, 11),
  }),
  questionLevel(T, 9, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'entry', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hw(9),
  }),
  questionLevel(T, 10, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 11, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 12, 'long', 'Exam-length questions (10 marks)', 2, 0.6, {
    templateIds: ['A18.set-full-retirement', 'A18.set-full-death', 'A18.long-retirement-adjustments', 'A18.long-death-adjustments'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Retirement', definition: 'A partner leaving a firm while the other partners carry on the business.' },
  { term: 'Gaining ratio', definition: 'The ratio in which the continuing partners take over the outgoing partner’s share: each partner’s new share less old share.' },
  { term: 'New ratio', definition: 'The ratio in which the continuing partners share profits after a partner leaves.' },
  { term: 'Revaluation Account', definition: 'A nominal account that records the gains and losses from revaluing assets and liabilities when the firm is reconstituted.' },
  { term: 'Hidden goodwill', definition: 'The excess of a lump sum paid to an outgoing partner over the balance due, treated as that partner’s share of goodwill.' },
  { term: 'Amount due', definition: 'The closing balance of an outgoing partner’s capital account after every adjustment: what the firm owes that partner.' },
  { term: 'Profit and Loss Suspense Account', definition: 'An account debited with a deceased partner’s share of profit for the part-year, until the year’s profit is known.' },
  { term: 'Joint life policy', definition: 'An insurance policy taken by a firm on the lives of all its partners together, payable on the first death or on maturity.' },
  { term: 'Surrender value', definition: 'The amount an insurer pays if a policy is given up before it matures.' },
  { term: 'Executor', definition: 'The person who represents a deceased partner’s estate and receives what the firm owes that partner.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U10',
    unitTitle: 'Partnership and LLP Accounts',
    title: 'Retirement and death of a partner',
    summary:
      'What a firm owes a partner who retires or dies: the gaining ratio, revaluation, goodwill and reserves, settling the amount due by loan or instalments, profit up to the date of death, life policies and the executor’s account.',
    order: 18,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
