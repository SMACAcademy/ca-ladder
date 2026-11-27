/**
 * A17 Admission of a partner: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Goodwill is adjusted through the capital accounts in the sacrificing ratio and is never
 * raised in the books (AS 26); revaluation results and reserves go to the old partners in their old ratio.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A17';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const REVALUED = 'Assets and liabilities are revalued in the books through a Revaluation Account.';
const NO_GOODWILL = 'Goodwill is not to be raised in the books.';
const FLUCTUATING = 'Capitals are fluctuating: every adjustment goes through the partners’ capital accounts.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'New ratio and sacrificing ratio',
    oneLiner: 'The new partner’s share comes out of the old partners’ shares; what each gives up is that partner’s sacrifice.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c2',
    title: 'Revaluation of assets and liabilities',
    oneLiner: 'Assets and liabilities are brought to their present values, and the profit or loss goes to the old partners in their old ratio.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c3',
    title: 'Reserves and accumulated profits or losses',
    oneLiner: 'Reserves and past profits or losses in the books belong to the old partners and are cleared to them in their old ratio.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c4',
    title: 'Goodwill on admission',
    oneLiner: 'The new partner pays for a share of goodwill, in cash or through capital, and the old partners are credited in their sacrificing ratio.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c5',
    title: 'Hidden goodwill',
    oneLiner: 'When the new partner’s capital is to match the profit share, the capital it implies for the whole firm, less the actual capital, is goodwill.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Adjusting capitals on admission',
    oneLiner: 'Capitals can be brought into the new ratio, either by fixing the new partner’s capital from the old partners’ or the old partners’ from the new partner’s.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c7',
    title: 'Capital accounts and balance sheet after admission',
    oneLiner: 'Every adjustment passes through the capital accounts, and the new balance sheet shows revalued figures, no reserves and the new capitals.',
    links: ['c2', 'c6'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A17:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: 'Kabir and Leela share profits in the ratio 2:1. They admit Mohan for a 1/4 share of future profits, given up by the old partners in their old ratio. What is the new profit-sharing ratio of Kabir, Leela and Mohan?',
    },
    conventions: [],
    hints: ['The old partners keep 3/4 of the profit between them, still in the ratio 2:1.'],
    working: [
      { title: 'Old partners’ new shares', text: 'Kabir 2/3 × 3/4 = 1/2; Leela 1/3 × 3/4 = 1/4' },
      { title: 'New ratio', text: 'Kabir 1/2, Leela 1/4, Mohan 1/4, which is 2:1:1.' },
    ],
    explanation: 'The old partners share the remaining 3/4 in their old ratio 2:1, so the new shares are 1/2, 1/4 and 1/4: 2:1:1.',
    options: [
      { id: 'a', text: '2:1:1' },
      { id: 'b', text: '8:4:3' },
      { id: 'c', text: '3:3:2' },
      { id: 'd', text: '5:4:3' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Left the old shares unchanged and added the new share.', why: 'The old partners give up the new share, so their own shares fall.', key: true },
      { value: 'c', mistake: 'Split what is left equally between the old partners.', why: 'They keep sharing what is left in their old ratio.' },
      { value: 'd', mistake: 'Took the whole new share from Kabir alone.', why: 'Both old partners give up part of the new share, in their old ratio.' },
    ],
  },
  {
    id: 'lesson:A17:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Kabir and Leela have capitals of ${r(240000)} and ${r(180000)} after all adjustments. Mohan is admitted for a 1/6 share and is to bring capital in proportion to that share, on the basis of the old partners’ adjusted capitals. What capital must Mohan bring?`,
    },
    conventions: [WHOLE_RUPEES],
    hints: ['The old partners’ capital covers their combined 5/6 share.', 'Find the whole capital, then take 1/6 of it.'],
    working: [
      { title: 'Old capital', text: `${r(240000)} + ${r(180000)} = ${r(420000)}` },
      { title: 'Whole capital', text: `${r(420000)} ÷ 5/6 = ${r(504000)}` },
      { title: 'Mohan’s capital', text: `${r(504000)} × 1/6 = ${r(84000)}` },
    ],
    explanation: `${r(420000)} stands for 5/6 of the firm, so the whole capital is ${r(504000)} and Mohan brings 1/6 of it, ${r(84000)}.`,
    unit: 'rupees',
    answer: 84000,
    tolerance: 0,
    display: r(84000),
    errors: [
      { value: 70000, mistake: 'Took 1/6 of the old partners’ capital.', why: 'The old capital is only 5/6 of the whole, so work out the whole first.', key: true },
      { value: 210000, mistake: 'Gave the new partner the average old capital.', why: 'The capital follows the profit share, not the number of partners.' },
    ],
  },
];

/** The worked example: Rekha and Sameer (3:2) admit Tara for a 1/4 share. */
const EX = {
  caps: [300000, 200000],
  reserve: 50000,
  land: 300000,
  machinery: 150000,
  stock: 80000,
  debtors: 60000,
  bank: 40000,
  creditors: 80000,
  goodwill: 120000,
  taraCapital: 200000,
};

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Rekha and Sameer have run a hardware shop together for years. Tara, who has worked with them, now wants to join as a partner. Before Tara signs, several questions need answers. How will profits be shared from now on? Are the figures in the books still right, or has the building gone up in value and the machinery gone down? Who owns the reserve the two of them have saved? Should Tara pay something for the customers and name the shop has built up? And how much capital should Tara bring? Admission of a partner is about settling each of these, in order, so that nobody gains or loses unfairly.',
  },
  {
    type: 'steps',
    title: 'An admission, step by step',
    steps: [
      { title: '1. New ratio and sacrificing ratio', md: 'Work out every partner’s new share. Each old partner’s sacrifice is the old share less the new share.' },
      { title: '2. Revaluation', md: 'Record each change in value through a Revaluation Account: rises in assets and falls in liabilities are gains; falls in assets, new provisions and new liabilities are losses. Share the result among the old partners in their old ratio.' },
      { title: '3. Reserves and past profits or losses', md: 'Transfer a general reserve or a credit balance of the Profit and Loss Account to the old partners’ capitals in their old ratio; a debit balance (an accumulated loss) is debited to them in the same ratio.' },
      { title: '4. Goodwill', md: 'The new partner pays for a share of goodwill. A premium brought in cash, or the amount charged to the new partner’s capital when no cash is brought, is credited to the old partners in their sacrificing ratio. Goodwill itself is not raised in the books.' },
      { title: '5. Capitals', md: 'Record the new partner’s capital. If agreed, bring all capitals into the new ratio, with surpluses withdrawn and shortfalls brought in.' },
      { title: '6. Balance sheet', md: 'Draw up the new balance sheet: revalued assets and liabilities, no reserve, the bank balance including all cash brought in, and the new capitals.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Which ratio for which item',
      head: ['Item', 'Who shares it', 'Ratio'],
      rows: [
        ['Profit or loss on revaluation', 'Old partners', 'Old ratio'],
        ['General reserve and accumulated profit', 'Old partners', 'Old ratio'],
        ['Accumulated loss (Profit and Loss debit balance)', 'Old partners', 'Old ratio'],
        ['Goodwill already in the books, written off', 'Old partners', 'Old ratio'],
        ['Premium for goodwill, or goodwill charged to the new partner', 'Old partners who give up a share', 'Sacrificing ratio'],
        ['Profits earned after the admission', 'All partners', 'New ratio'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Worked example: Rekha, Sameer and Tara',
    md: [
      `Rekha and Sameer share profits 3:2. Their balance sheet on 31 March 2026 shows Sundry Creditors ${r(EX.creditors)}, General Reserve ${r(EX.reserve)}, capitals ${r(EX.caps[0] ?? 0)} and ${r(EX.caps[1] ?? 0)}; and Land and Building ${r(EX.land)}, Machinery ${r(EX.machinery)}, Stock ${r(EX.stock)}, Sundry Debtors ${r(EX.debtors)} and Cash at Bank ${r(EX.bank)}.`,
      `On 1 April 2026 Tara is admitted for a 1/4 share, given up by the old partners in their old ratio. Tara brings ${r(EX.taraCapital)} as capital and the share of goodwill in cash; the firm’s goodwill is valued at ${r(EX.goodwill)}. Land and Building is to rise by 10%, Machinery to fall by 10%, and a 5% provision for doubtful debts is created.`,
      `**Ratios.** New shares: Rekha 3/5 × 3/4 = 9/20, Sameer 2/5 × 3/4 = 6/20, Tara 5/20, so 9:6:5. Sacrificing ratio = old ratio 3:2.`,
      `**Revaluation.** Gain ${r(30000)} on land; losses ${r(15000)} on machinery and ${r(3000)} provision. Profit ${r(12000)}: Rekha ${r(7200)}, Sameer ${r(4800)}.`,
      `**Reserve.** ${r(50000)} in 3:2: Rekha ${r(30000)}, Sameer ${r(20000)}.`,
      `**Goodwill.** Premium ${r(120000)} × 1/4 = ${r(30000)}, credited 3:2: Rekha ${r(18000)}, Sameer ${r(12000)}.`,
      `**Capitals.** Rekha ${r(300000)} + ${r(30000)} + ${r(7200)} + ${r(18000)} = ${r(355200)}; Sameer ${r(200000)} + ${r(20000)} + ${r(4800)} + ${r(12000)} = ${r(236800)}; Tara ${r(200000)}.`,
      `**Bank.** ${r(40000)} + ${r(200000)} + ${r(30000)} = ${r(270000)}.`,
    ].join('\n'),
    table: {
      caption: 'Balance sheet of the new firm on 1 April 2026',
      head: ['Liabilities', '₹', 'Assets', '₹'],
      rows: [
        ['Sundry Creditors', r(80000), 'Land and Building', r(330000)],
        ['Rekha’s Capital', r(355200), 'Machinery', r(135000)],
        ['Sameer’s Capital', r(236800), 'Stock', r(80000)],
        ['Tara’s Capital', r(200000), 'Sundry Debtors less provision', r(57000)],
        ['—', '—', 'Cash at Bank', r(270000)],
        ['Total', r(872000), 'Total', r(872000)],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**Hidden goodwill.** When the question says the new partner’s capital is to be in proportion to the profit share and no premium is brought, that capital tells you what the whole firm is worth.',
      'Hidden goodwill = new partner’s capital ÷ new partner’s share − (old partners’ adjusted capitals + new partner’s capital).',
      `For example, a partner bringing ${r(100000)} for a 1/4 share implies a whole capital of ${r(400000)}; if the old partners’ adjusted capitals total ${r(260000)}, hidden goodwill is ${r(400000)} − ${r(360000)} = ${r(40000)}. The new partner is charged with 1/4 of it.`,
      '**Capital adjustment.** If the old partners’ capitals set the base, whole capital = their adjusted capital ÷ their combined share. If the new partner’s capital sets the base, whole capital = new partner’s capital ÷ new partner’s share, and each old partner’s required capital is that total × the new share.',
    ].join('\n\n'),
  },
  {
    type: 'why',
    md: 'Why two different ratios for the old partners? Revaluation profits, reserves and past losses arose while the old partners shared profits in the old ratio, so they belong to them in that ratio. Goodwill is different: the new partner pays for profit the old partners will give up in future, so each is paid in proportion to what that partner gives up, the sacrificing ratio.',
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A17.card-${String(n).padStart(2, '0')}`,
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
    'New share of an old partner (share given up in the old ratio)',
    'Old share × (1 − new partner’s share). The old partners keep sharing what is left in their old ratio.',
    `Old ratio 3:1, new partner 1/5: old shares 3/4 × 4/5 = 3/5 and 1/4 × 4/5 = 1/5, so 3:1:1. A profit of ${r(500000)} then gives ${r(300000)}, ${r(100000)} and ${r(100000)}.`,
    'Leaving the old shares unchanged and simply adding the new partner’s share.',
  ),
  card(
    2,
    'c1',
    'Sacrificing ratio',
    'The ratio of what each old partner gives up: old share − new share. It equals the old ratio only when the new share is given up in the old ratio.',
    `Old 1:1, new 3:2:1 → sacrifices 1/2 − 1/2 = 0 and 1/2 − 1/3 = 1/6; only the second partner sacrifices. Premium of ${r(60000)} goes wholly to that partner.`,
    'Assuming the sacrificing ratio is always the old ratio.',
  ),
  card(
    3,
    'c2',
    'Gains and losses on revaluation',
    'Gain: a rise in an asset, a fall in a liability, an asset not yet recorded. Loss: a fall in an asset, a new provision, a liability not yet recorded.',
    `Premises up ${r(40000)}, stock down ${r(8000)}, outstanding rent ${r(5000)} recorded: profit ${r(27000)}.`,
    'Treating a new provision for doubtful debts or an unrecorded liability as a gain.',
  ),
  card(
    4,
    'c2',
    'Revaluation result: who and in what ratio',
    'The old partners, in their old ratio. The new partner was not there when the values changed.',
    `Profit ${r(36000)}, old ratio 2:1: ${r(24000)} and ${r(12000)}; the new partner gets nothing.`,
    'Sharing the revaluation profit in the new ratio, new partner included.',
  ),
  card(
    5,
    'c3',
    'General reserve on admission',
    'Debit General Reserve and credit the old partners’ capital accounts in their old ratio.',
    `Reserve ${r(90000)}, old ratio 2:1 → ${r(60000)} and ${r(30000)}.`,
    'Giving the new partner a share of a reserve built up before joining.',
  ),
  card(
    6,
    'c3',
    'Accumulated loss on admission',
    'A debit balance in the Profit and Loss Account is a past loss: debit the old partners’ capitals in their old ratio and credit the Profit and Loss Account.',
    `Debit balance ${r(40000)}, old ratio 3:1 → ${r(30000)} and ${r(10000)} debited.`,
    'Crediting the capitals as if the debit balance were a profit.',
  ),
  card(
    7,
    'c4',
    'Premium brought in cash',
    'Bank Dr (capital + premium); new partner’s Capital Cr (capital); Premium for Goodwill Cr (premium). Then Premium for Goodwill Dr; old partners’ Capitals Cr in the sacrificing ratio.',
    `Goodwill ${r(150000)}, share 1/5: premium ${r(30000)}.`,
    'Crediting the premium to the new partner’s own capital account.',
  ),
  card(
    8,
    'c4',
    'Premium not brought in cash',
    'Debit the new partner’s capital account with that share of goodwill and credit the old partners in their sacrificing ratio. Goodwill is not raised in the books.',
    `Goodwill ${r(200000)}, share 1/4, sacrifices 3:1: new partner Dr ${r(50000)}; old partners Cr ${r(37500)} and ${r(12500)}.`,
    'Passing no entry because no cash came in.',
  ),
  card(
    9,
    'c5',
    'Hidden goodwill',
    'Only when the new partner’s capital is to be in proportion to the share: capital ÷ share − (old adjusted capitals + new partner’s capital).',
    `${r(90000)} for 1/3 → whole ${r(270000)}; old partners’ adjusted capitals ${r(150000)}, so actual capital ${r(150000)} + ${r(90000)} = ${r(240000)}; hidden goodwill ${r(30000)}.`,
    'Leaving the new partner’s own capital out of the actual capital.',
  ),
  card(
    10,
    'c5',
    'Charging hidden goodwill',
    'The new partner is charged with that share of the hidden goodwill, credited to the old partners in their sacrificing ratio.',
    `Hidden goodwill ${r(60000)}, share 1/4: new partner’s capital Dr ${r(15000)}.`,
    'Charging the new partner with the whole hidden goodwill.',
  ),
  card(
    11,
    'c6',
    'New partner’s capital from the old partners’ capitals',
    'Whole capital = old partners’ adjusted capitals ÷ their combined share; new partner’s capital = whole × new share.',
    `Adjusted ${r(300000)}, new share 1/4: whole ${r(400000)}, new partner ${r(100000)}.`,
    'Taking the new share straight off the old partners’ capital.',
  ),
  card(
    12,
    'c6',
    'Old capitals fixed from the new partner’s capital',
    'Whole capital = new partner’s capital ÷ new share; each old partner needs whole × new share. A shortfall is brought in; a surplus is withdrawn.',
    `New partner ${r(80000)} for 1/5 → whole ${r(400000)}; a partner with a 2/5 share needs ${r(160000)}; with ${r(175000)}, ${r(15000)} is withdrawn.`,
    'Splitting the old partners’ part of the capital in the old ratio instead of the new.',
  ),
  card(
    13,
    'c7',
    'Closing capital of an old partner',
    'Opening capital + reserve share ± revaluation share + goodwill credit (± any capital adjustment).',
    `${r(250000)} + ${r(20000)} + ${r(6000)} + ${r(15000)} = ${r(291000)}.`,
    'Leaving out the goodwill credit or the reserve when carrying the balance down.',
  ),
  card(
    14,
    'c7',
    'Bank in the new balance sheet',
    'Old bank balance + capital brought in + premium brought in (when it stays in the business) ± any capital adjustments in cash.',
    `${r(45000)} + ${r(150000)} + ${r(25000)} = ${r(220000)}.`,
    'Forgetting the premium, or showing the reserve again on the liabilities side.',
  ),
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
    prompt: { text: `${TF_ASK}\n\nNeha and Omar share profits equally. They admit Pooja for a 1/3 share, which Neha and Omar give up equally. The new profit-sharing ratio of Neha, Omar and Pooja is 1:1:1.` },
    conventions: [],
    hints: ['Each old partner gives up half of 1/3.'],
    working: [{ title: 'New shares', text: 'Neha 1/2 − 1/6 = 1/3; Omar 1/2 − 1/6 = 1/3; Pooja 1/3.' }],
    explanation: 'True. Each old partner gives up 1/6 and keeps 1/3, the same as Pooja’s 1/3, so the new ratio is 1:1:1.',
    answer: true,
    reason: 'Each old partner gives up 1/6 of the profit and keeps 1/3, which equals Pooja’s 1/3 share, so all three share equally.',
    errors: [{ value: false, mistake: 'Took the full 1/3 from each old partner.', why: 'The 1/3 is given up between them, 1/6 each.', key: true }],
  },
  {
    id: id(2),
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Ravi is admitted, the debit balance of the Profit and Loss Account shown in the balance sheet is shared by all the partners, Ravi included, in the new ratio.` },
    conventions: [],
    hints: ['When was this loss made?'],
    working: [{ title: 'Who bears it', text: 'The loss was made before Ravi joined: old partners, old ratio.' }],
    explanation: 'False. An accumulated loss belongs to the old partners and is debited to their capital accounts in their old ratio.',
    answer: false,
    reason: 'The accumulated loss was made before the admission, so it is debited to the old partners’ capital accounts in their old ratio; the new partner bears none of it.',
    errors: [{ value: true, mistake: 'Shared a past loss with the new partner.', why: 'Only profits and losses after the admission are shared in the new ratio.', key: true }],
  },
  {
    id: id(3),
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nSana joins a firm for a 1/5 share and brings ${r(120000)} as capital. Nothing is said about the capital being in proportion to the share. The firm’s goodwill must still be inferred from Sana’s capital.` },
    conventions: [NO_GOODWILL],
    hints: ['When does the new partner’s capital tell us the value of the whole firm?'],
    working: [{ title: 'Condition', text: 'Hidden goodwill needs the capital to be in proportion to the share; it is not here.' }],
    explanation: 'False. Goodwill is inferred from the new partner’s capital only when that capital is agreed to be in proportion to the profit share.',
    answer: false,
    reason: 'Hidden goodwill is worked out from the new partner’s capital only when the capital is to be in proportion to the profit share; otherwise the capital is just an agreed amount.',
    errors: [{ value: true, mistake: 'Inferred goodwill from any capital brought in.', why: 'Without the proportion, the capital says nothing about the firm’s value.', key: true }],
  },
  {
    id: id(4),
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'On the admission of a partner, which of these changes is a gain, credited to the Revaluation Account?' },
    conventions: [REVALUED],
    hints: ['Does the change make the old partners better off?'],
    working: [{ title: 'Test', text: 'A rise in an asset is a gain; a new provision, a new liability and a fall in an asset are losses.' }],
    explanation: 'A rise in the value of an asset makes the old partners better off, so it is credited to the Revaluation Account.',
    options: [
      { id: 'a', text: 'Creating a provision for doubtful debts' },
      { id: 'b', text: 'Raising the value of the premises' },
      { id: 'c', text: 'Recording an outstanding electricity bill' },
      { id: 'd', text: 'Writing down the stock' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took a new provision as a gain.', why: 'A provision lowers what the debtors are worth, so it is a loss.', key: true },
      { value: 'c', mistake: 'Took a new liability as a gain.', why: 'A liability will have to be paid, so recording it is a loss.' },
      { value: 'd', mistake: 'Took a fall in an asset as a gain.', why: 'Stock written down is worth less, which is a loss.' },
    ],
  },
  {
    id: id(5),
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A new partner brings a premium for goodwill in cash, and it is first credited to a Premium for Goodwill Account. The premium is then credited to:' },
    conventions: [NO_GOODWILL, FLUCTUATING],
    hints: ['The premium pays for profit the old partners give up.'],
    working: [{ title: 'Rule', text: 'Premium: sacrificing partners, sacrificing ratio.' }],
    explanation: 'The premium compensates the old partners for what each gives up, so it is credited to them in their sacrificing ratio.',
    options: [
      { id: 'a', text: 'The old partners’ capital accounts in their old ratio' },
      { id: 'b', text: 'All the partners’ capital accounts in the new ratio' },
      { id: 'c', text: 'The old partners’ capital accounts in their sacrificing ratio' },
      { id: 'd', text: 'The new partner’s capital account' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Used the old ratio for the premium.', why: 'The premium follows what each partner gives up; that is the old ratio only when the share is given up in the old ratio.', key: true },
      { value: 'b', mistake: 'Shared the premium with the new partner.', why: 'The new partner paid the premium and cannot be compensated by it.' },
      { value: 'd', mistake: 'Treated the premium as the new partner’s capital.', why: 'The premium is paid for goodwill and belongs to the old partners.' },
    ],
  },
  {
    id: id(6),
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: `Uma and Vikram share profits 3:2. Wasim is admitted, and the new ratio of Uma, Vikram and Wasim is 2:2:1. Wasim brings ${r(150000)} as capital, and the old partners’ capitals are to be in the new ratio on the basis of Wasim’s capital. What capital should Uma have?` },
    conventions: [],
    hints: ['Whole capital = Wasim’s capital ÷ Wasim’s share.', 'Uma needs the whole capital × Uma’s new share.'],
    working: [
      { title: 'Whole capital', text: `${r(150000)} ÷ 1/5 = ${r(750000)}` },
      { title: 'Uma', text: `${r(750000)} × 2/5 = ${r(300000)}` },
    ],
    explanation: `The whole capital is ${r(750000)}, and Uma’s new share of 2/5 needs ${r(300000)}.`,
    options: [
      { id: 'a', text: r(360000) },
      { id: 'b', text: r(300000) },
      { id: 'c', text: r(240000) },
      { id: 'd', text: r(450000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Split the old partners’ part of the capital in the old ratio.', why: 'Capitals are to follow the new ratio: whole capital × new share.', key: true },
      { value: 'c', mistake: 'Applied the new share to the old partners’ part only.', why: `The new share applies to the whole capital of ${r(750000)}.` },
      { value: 'd', mistake: 'Used Uma’s old share of the whole capital.', why: 'The capitals are to be in the new ratio.' },
    ],
  },
  {
    id: id(7),
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: 'Arun and Bina share profits 5:3. Chetan is admitted, and the new profit-sharing ratio of Arun, Bina and Chetan is agreed at 5:2:3. Calculate the sacrificing ratio of Arun and Bina.' },
    conventions: ['Type the ratio in its lowest terms, in the order the partners are named, for example 3:2.'],
    hints: ['Sacrifice = old share − new share.', 'Use a common denominator of 40.'],
    working: [
      { title: 'Arun', text: '5/8 − 5/10 = 25/40 − 20/40 = 5/40' },
      { title: 'Bina', text: '3/8 − 2/10 = 15/40 − 8/40 = 7/40' },
      { title: 'Ratio', text: '5:7' },
    ],
    explanation: 'Arun gives up 5/40 and Bina 7/40, so the sacrificing ratio is 5:7.',
    unit: 'ratio',
    answer: 5 / 7,
    tolerance: 0,
    display: '5:7',
    errors: [
      { value: 5 / 3, mistake: 'Used the old ratio.', why: 'The new ratio was agreed separately, so the sacrifices must be worked out.', key: true },
      { value: 5 / 2, mistake: 'Used the old partners’ terms of the new ratio.', why: 'The sacrificing ratio compares what each gives up.' },
      { value: 7 / 5, mistake: 'Wrote the ratio in the reverse order.', why: 'Arun comes first.' },
    ],
  },
  {
    id: id(8),
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: 'Deepa and Eshan share profits 2:1. Farah is admitted for a 1/4 share, given up by the old partners in their old ratio. The changes below are agreed on admission. Find Deepa’s share of the profit or loss on revaluation.',
      tables: [
        {
          head: ['Item', 'Book value', 'Change agreed'],
          rows: [
            ['Land and Building', r(400000), 'Increase by 15%'],
            ['Stock', r(150000), `Revalue at ${r(138000)}`],
            ['Sundry Debtors', r(120000), 'Provide 5% for doubtful debts'],
            ['Outstanding Wages', '—', `Record an unrecorded liability of ${r(9000)}`],
          ],
        },
      ],
    },
    conventions: [REVALUED, 'Enter a profit as a positive amount and a loss as a negative amount.', WHOLE_RUPEES],
    hints: ['Work out the profit or loss on revaluation first.', 'It belongs to the old partners in their old ratio.'],
    working: [
      { title: 'Revaluation result', text: `+ ${r(60000)} − ${r(12000)} − ${r(6000)} − ${r(9000)} = profit of ${r(33000)}` },
      { title: 'Deepa’s share', text: `${r(33000)} × 2/3 = ${r(22000)}` },
    ],
    explanation: `Revaluation shows a profit of ${r(33000)}; Deepa’s share in the old ratio 2:1 is ${r(22000)}.`,
    unit: 'rupees',
    answer: 22000,
    tolerance: 0,
    display: `Profit of ${r(22000)}`,
    errors: [
      { value: 16500, mistake: 'Shared the result in the new ratio, including Farah.', why: 'Farah was not a partner when the values changed.', key: true },
      { value: 42000, mistake: 'Treated the provision and the outstanding wages as gains.', why: 'A new provision and a new liability are both losses.' },
      { value: 33000, mistake: 'Gave Deepa the whole result.', why: 'The result is shared between the old partners.' },
    ],
  },
  {
    id: id(9),
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Gopal and Hema have capitals of ${r(150000)} and ${r(110000)} after all adjustments. Irfan is admitted for a 1/4 share, brings ${r(100000)} as capital and no premium for goodwill; the capital is to be in proportion to Irfan’s share. Calculate the hidden goodwill of the firm.` },
    conventions: [NO_GOODWILL, WHOLE_RUPEES],
    hints: ['Irfan’s capital ÷ Irfan’s share gives the whole capital.', 'Deduct all the actual capital, Irfan’s included.'],
    working: [
      { title: 'Whole capital', text: `${r(100000)} ÷ 1/4 = ${r(400000)}` },
      { title: 'Actual capital', text: `${r(150000)} + ${r(110000)} + ${r(100000)} = ${r(360000)}` },
      { title: 'Hidden goodwill', text: `${r(400000)} − ${r(360000)} = ${r(40000)}` },
    ],
    explanation: `Irfan’s capital values the firm at ${r(400000)}, but the capitals total ${r(360000)}; the gap of ${r(40000)} is hidden goodwill.`,
    unit: 'rupees',
    answer: 40000,
    tolerance: 0,
    display: r(40000),
    errors: [
      { value: 140000, mistake: 'Left Irfan’s own capital out of the actual capital.', why: 'The actual capital of the new firm includes Irfan’s capital.', key: true },
      { value: 10000, mistake: 'Gave Irfan’s share of the goodwill.', why: 'The question asks for the goodwill of the whole firm.' },
      { value: 400000, mistake: 'Took the whole capital as the goodwill.', why: 'Goodwill is only the part not covered by actual capital.' },
    ],
  },
  {
    id: id(10),
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Jai and Kiran share profits 3:1. Lata is admitted for a 1/5 share, given up equally by Jai and Kiran. The goodwill of the firm is valued at ${r(200000)}. Lata cannot bring any premium for goodwill. Pass the journal entry for goodwill.` },
    conventions: [NO_GOODWILL, FLUCTUATING, WHOLE],
    hints: ['Lata’s share of goodwill is charged to Lata’s capital.', 'Each old partner gives up 1/10, so they are credited equally.'],
    working: [
      { title: 'Lata’s share of goodwill', text: `${r(200000)} × 1/5 = ${r(40000)}` },
      { title: 'Sacrifices', text: 'Jai 1/10, Kiran 1/10: credited equally.' },
    ],
    explanation: `Lata’s capital account is debited with ${r(40000)}, and Jai and Kiran are credited with ${r(20000)} each, their sacrificing ratio being 1:1.`,
    accounts: ["Lata's Capital A/c", "Jai's Capital A/c", "Kiran's Capital A/c", 'Goodwill A/c', 'Premium for Goodwill A/c', 'Bank A/c'],
    answer: [
      { account: "Lata's Capital A/c", side: 'dr', amount: 40000 },
      { account: "Jai's Capital A/c", side: 'cr', amount: 20000 },
      { account: "Kiran's Capital A/c", side: 'cr', amount: 20000 },
    ],
    narration: 'Being Lata’s share of goodwill adjusted through the capital accounts.',
    errors: [
      {
        value: [
          { account: "Lata's Capital A/c", side: 'dr', amount: 40000 },
          { account: "Jai's Capital A/c", side: 'cr', amount: 30000 },
          { account: "Kiran's Capital A/c", side: 'cr', amount: 10000 },
        ],
        mistake: 'Credited the old partners in their old ratio.',
        why: 'Goodwill follows the sacrificing ratio, which is 1:1 here.',
        key: true,
      },
      {
        value: [
          { account: "Jai's Capital A/c", side: 'dr', amount: 20000 },
          { account: "Kiran's Capital A/c", side: 'dr', amount: 20000 },
          { account: "Lata's Capital A/c", side: 'cr', amount: 40000 },
        ],
        mistake: 'Reversed the debit and the credit.',
        why: 'Lata owes the goodwill, so Lata’s capital is debited.',
      },
    ],
  },
  {
    id: id(11),
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'format',
    difficulty: 'medium',
    marks: 5,
    prompt: {
      text: 'Meena and Nikhil share profits 3:2 and admit Ojas for a 1/4 share. The changes below are agreed on admission. Prepare the Revaluation Account.',
      tables: [
        {
          head: ['Item', 'Book value', 'Change agreed'],
          rows: [
            ['Premises', r(220000), 'Increase by 10%'],
            ['Furniture', r(50000), 'Reduce by 10%'],
            ['Sundry Debtors', r(100000), 'Provide 2% for doubtful debts'],
          ],
        },
      ],
    },
    conventions: [REVALUED, 'Show each partner’s share of the result on its own row.', WHOLE],
    hints: ['Losses on the debit side, gains on the credit side.', 'The balance is shared by Meena and Nikhil in 3:2.'],
    working: [
      { title: 'Changes', text: `Premises + ${r(22000)}; Furniture − ${r(5000)}; provision − ${r(2000)}` },
      { title: 'Profit', text: `${r(15000)}: Meena ${r(9000)}, Nikhil ${r(6000)}` },
    ],
    explanation: `Gains of ${r(22000)} less losses of ${r(7000)} leave a profit of ${r(15000)}, credited to Meena and Nikhil in their old ratio 3:2.`,
    title: 'Revaluation Account',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: [
      'To Furniture A/c',
      'By Furniture A/c',
      'To Provision for Doubtful Debts A/c',
      'By Provision for Doubtful Debts A/c',
      "To Meena's Capital A/c",
      "To Nikhil's Capital A/c",
      "To Ojas's Capital A/c",
      'By Premises A/c',
      'To Premises A/c',
      'Total',
    ],
    answer: [
      { label: 'To Furniture A/c', cells: [5000, null] },
      { label: 'To Provision for Doubtful Debts A/c', cells: [2000, null] },
      { label: "To Meena's Capital A/c", cells: [9000, null] },
      { label: "To Nikhil's Capital A/c", cells: [6000, null] },
      { label: 'By Premises A/c', cells: [null, 22000] },
      { label: 'Total', cells: [22000, 22000], subtotal: true },
    ],
    alternatives: { "To Meena's Capital A/c": ['To Meena’s Capital A/c'], "To Nikhil's Capital A/c": ['To Nikhil’s Capital A/c'], Total: ['Totals'] },
    errors: [
      { value: "To Meena's Capital A/c", mistake: 'Shared the profit with Ojas in the new ratio.', why: 'Ojas was not a partner when the values changed.', key: true },
      { value: 'To Provision for Doubtful Debts A/c', mistake: 'Credited the provision to the Revaluation Account.', why: 'A new provision is a loss and goes on the debit side.' },
    ],
  },
  {
    id: id(12),
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Explain the difference between the old ratio, the new ratio and the sacrificing ratio on the admission of a partner, and say what each is used for.' },
    conventions: [],
    hints: ['Think about which items arose before the admission and which after.'],
    working: [{ title: 'Plan the answer', text: 'Define each ratio and give the items it is used for.' }],
    explanation: 'The old ratio settles everything that arose before the admission, the new ratio shares future profits, and the sacrificing ratio settles goodwill.',
    steps: [
      { text: 'Old ratio: the ratio in which the old partners shared profits before the admission; used for the revaluation result, reserves, accumulated profits or losses and goodwill already in the books.', marks: 1 },
      { text: 'New ratio: the ratio in which all the partners, the new one included, share profits after the admission; used for profits and losses from then on.', marks: 1 },
      { text: 'Sacrificing ratio: the ratio of what each old partner gives up (old share − new share); used to share the premium or the goodwill charged to the new partner.', marks: 1 },
      { text: 'Link: the sacrificing ratio equals the old ratio only when the new partner’s share is given up in the old ratio; otherwise it must be worked out.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map(id);

const ladder = [
  lessonLevel(T, 1, 'Lesson: welcoming a new partner'),
  cardsLevel(T, 2, 'Cards: ratios, revaluation and goodwill'),
  questionLevel(T, 3, 'recognition', 'Spot the treatment', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2, 4, 5),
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
    'Guided entries',
    6,
    0.7,
    { kinds: ['entry'], difficulty: ['easy'] },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Ratios and revaluation', 8, 0.7, {
    templateIds: [
      'A17.mcq-new-ratio-equal',
      'A17.mcq-new-ratio-surrender',
      'A17.sacrificing-ratio-stated',
      'A17.new-ratio-profit-share',
      'A17.revaluation-partner-share',
      'A17.format-revaluation-account',
      'A17.entry-accumulated-loss',
    ],
    handwrittenIds: hw(8, 11),
  }),
  questionLevel(T, 7, 'medium', 'Goodwill and capitals', 8, 0.7, {
    templateIds: [
      'A17.premium-credit',
      'A17.entry-premium-distribution',
      'A17.entry-goodwill-not-brought',
      'A17.entry-existing-goodwill',
      'A17.hidden-goodwill',
      'A17.new-partner-capital',
      'A17.tf-goodwill',
      'A17.set-journalise-admission',
    ],
    handwrittenIds: hw(3, 6, 9, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'entry', 'format'],
    difficulty: ['complex'],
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
  questionLevel(T, 11, 'long', 'Exam-length admission', 2, 0.6, {
    templateIds: ['A17.set-full-admission', 'A17.long-adjustments-on-admission'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Admission of a partner', definition: 'Bringing a new partner into an existing firm, which ends the old agreement and starts a new one between all the partners.' },
  { term: 'New profit-sharing ratio', definition: 'The ratio in which all the partners, the new one included, share profits after the admission.' },
  { term: 'Sacrificing ratio', definition: 'The ratio in which the old partners give up profit to the new partner: each partner’s old share less new share.' },
  { term: 'Revaluation Account', definition: 'An account that records gains and losses on revaluing assets and liabilities; its balance goes to the old partners in their old ratio.' },
  { term: 'Premium for goodwill', definition: 'Cash the new partner brings to pay for a share of the firm’s goodwill; it is credited to the old partners in their sacrificing ratio.' },
  { term: 'Hidden goodwill', definition: 'Goodwill inferred from the new partner’s capital when that capital is to be in proportion to the profit share.' },
  { term: 'Accumulated loss', definition: 'A debit balance of the Profit and Loss Account shown on the assets side; on admission it is debited to the old partners in their old ratio.' },
  { term: 'Adjusted capital', definition: 'A partner’s capital after the reserve, the revaluation result, goodwill and any other admission adjustments.' },
  { term: 'Fluctuating capital', definition: 'A capital account that takes every adjustment directly, so its balance changes from year to year.' },
  { term: 'Surplus capital', definition: 'The amount by which a partner’s adjusted capital exceeds the capital required in the new ratio; it is withdrawn or moved to a current account.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U10',
    unitTitle: 'Partnership and LLP Accounts',
    title: 'Admission of a partner',
    summary:
      'What changes when a new partner joins: the new and sacrificing ratios, revaluation of assets and liabilities, reserves and past profits or losses, goodwill brought in cash or through capital, hidden goodwill, adjusting capitals and the balance sheet of the new firm.',
    order: 17,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
