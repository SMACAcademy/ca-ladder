/**
 * A19 Dissolution of firms and LLPs including piecemeal distribution: the topic pack (concepts, lesson,
 * cards, hand-written questions, ladder and glossary). Paper 1 is a descriptive paper, so no question here
 * is multiple choice. The order of settlement agrees with Section 48 as taught in L17.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A19';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const GARNER = 'The rule in Garner vs. Murray applies: the solvent partners bear an insolvent partner’s deficiency in the ratio of their capitals.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Dissolution of a partnership and of a firm', oneLiner: 'A change among partners reconstitutes the partnership; only when the business ends is the firm dissolved and the books closed.', links: ['c2', 'c3'] },
  { id: 'c2', title: 'The order of settlement', oneLiner: 'Cash goes to third parties, then partners’ advances, then capital, and any residue in the profit-sharing ratio.', links: ['c1', 'c4'] },
  { id: 'c3', title: 'The Realisation Account', oneLiner: 'Assets and outside liabilities pass through one account, whose balance is the profit or loss on closing the firm.', links: ['c2', 'c4'] },
  { id: 'c4', title: 'Closing the partners’ accounts', oneLiner: 'Reserves, the result on realisation and assets taken over reach the capital accounts, which close against the last of the cash.', links: ['c3', 'c5'] },
  { id: 'c5', title: 'Insolvency of a partner', oneLiner: 'All partners share the realisation loss; the insolvent partner’s deficiency then falls on the solvent partners in their capital ratio.', links: ['c4', 'c6'] },
  { id: 'c6', title: 'Insolvency of all the partners', oneLiner: 'Creditors are kept out of the Realisation Account, and what they cannot be paid goes to a Deficiency Account that closes the capitals.', links: ['c5', 'c2'] },
  { id: 'c7', title: 'Piecemeal distribution: maximum loss method', oneLiner: 'Each instalment is treated as the last and everything unsold as worthless, so no partner is ever overpaid.', links: ['c2', 'c8'] },
  { id: 'c8', title: 'Piecemeal distribution: highest relative capital method', oneLiner: 'The partner with the most capital per unit of profit share is paid first, until the capitals stand in the profit-sharing ratio.', links: ['c7', 'c2'] },
  { id: 'c9', title: 'Winding up of a limited liability partnership', oneLiner: 'An LLP is wound up voluntarily or by the Tribunal, and its books close through a Realisation Account as a firm’s do.', links: ['c3', 'c1'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A19:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Ketan, Lata and Mohan of Bhima Hardware share profits in the ratio 2:2:1, and their capitals are ${r(300000)}, ${r(240000)} and ${r(60000)}. Suppose the first cash for the partners were ${r(60000)} instead. By the maximum loss method, how much does Ketan get?`,
    },
    conventions: ['A partner’s deficiency at a distribution is written off against the other partners in their profit-sharing ratio.', WHOLE_ANSWER],
    hints: ['Maximum loss = capitals less cash.', 'Share it 2:2:1; Mohan goes into debit.', 'Ketan and Lata carry that debit equally.'],
    working: [
      { title: 'Maximum possible loss', text: `${r(600000)} − ${r(60000)} = ${r(540000)}, shared ${r(216000)}, ${r(216000)} and ${r(108000)}` },
      { title: 'After the loss', text: `Ketan ${r(84000)}; Lata ${r(24000)}; Mohan a debit of ${r(48000)}` },
      { title: 'Write-off', text: `Each carries ${r(24000)}: Ketan ${r(60000)}, Lata nil` },
    ],
    explanation: `After the possible loss and the write-off, Ketan alone is safe to pay, and takes the whole ${r(60000)}.`,
    unit: 'rupees',
    answer: 60000,
    tolerance: 0,
    display: r(60000),
    errors: [
      { value: 24000, mistake: 'Shared the cash in the profit-sharing ratio.', why: 'That could overpay Lata and Mohan; the method shares the possible loss, not the cash.', key: true },
      { value: 84000, mistake: 'Ignored Mohan’s debit.', why: 'Mohan cannot repay now, so the others carry the debit.' },
      { value: 30000, mistake: 'Shared the cash in the ratio of the capitals.', why: 'The method shares the possible loss, not the cash.' },
    ],
  },
  {
    id: 'lesson:A19:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Bhima Hardware is dissolved, Lata’s loan to the firm is repaid after the partners’ capitals.` },
    conventions: [],
    hints: ['Is a loan the same thing as capital?', 'Recall the order: third parties, advances, capital.'],
    working: [{ title: 'Check the statement', text: 'Section 48(b) puts partners’ advances ahead of capital.' }],
    explanation: 'False. A partner’s advance is paid before capital.',
    answer: false,
    reason: 'Under Section 48(b), third-party debts are paid first, then partners’ advances, and only then capital.',
    errors: [{ value: true, mistake: 'Treated the loan as part of capital.', why: 'An advance is distinct from capital and ranks ahead of it.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Bhima Hardware closes its doors**',
      'Ketan, Lata and Mohan have run Bhima Hardware in Pandharpur for many years, sharing profits in the ratio 2:2:1. A large chain opens nearby, sales fall away, and the three agree that the shop must close.',
      '',
      'This is not like a partner retiring. Nobody will carry on. The stock must be sold, the customers’ dues collected, the suppliers paid, and whatever is left handed back. When that is done, the books are closed for good.',
      '',
      'The questions are simple ones. Who is paid first? What did the firm gain or lose by closing? And what happens if the money comes in slowly, or if one of the three cannot pay what is owed?',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a Realisation Account?**',
      'Selling up throws out many small gains and losses: stock below cost, a van above book value, a discount from a supplier. Putting them all through one account gives a single figure, the profit or loss on realisation, which the partners share in the profit-sharing ratio.',
      'Cash, capitals and reserves stay out, because they are not being turned into money.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Closing the books of a firm',
    steps: [
      { title: '1. Assets across', md: 'Debit the Realisation Account with every asset except cash and bank, at book value. Debtors go at the gross figure.' },
      { title: '2. Liabilities across', md: 'Credit it with outside liabilities and with provisions against assets. Accumulated profits and losses stay out.' },
      { title: '3. Receipts and payments', md: 'Credit what the assets fetch, including assets taken over by partners at the agreed value. Debit what is paid to creditors and the expenses.' },
      { title: '4. Share the result', md: 'The balance is the profit or loss on realisation, shared in the profit-sharing ratio.' },
      { title: '5. Pay in the proper order', md: 'Repay partners’ loans, transfer reserves to the capital accounts, and pay each capital balance. The cash and the capitals close together.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Who gets the cash, and which ratio applies',
      head: ['Item', 'Order or treatment', 'Ratio'],
      rows: [
        ['Debts to third parties', 'Paid first', 'As they fall due'],
        ['Partners’ advances', 'Paid second', 'Rateably, if cash is short'],
        ['Capitals', 'Paid third', 'A shortfall is a loss, shared in the profit-sharing ratio'],
        ['Residue', 'Paid last', 'Profit-sharing ratio'],
        ['Profit or loss on realisation', 'Goes to all partners, insolvent or not', 'Profit-sharing ratio'],
        ['Insolvent partner’s deficiency', 'Goes to solvent partners with credit capitals', 'Capital ratio'],
      ],
    },
  },
  {
    type: 'text',
    md: [
      '**When a partner cannot pay**',
      `Suppose Mohan’s account ends with a debit of ${r(60000)} and Mohan is insolvent. The realisation loss has already been shared by all three. The ${r(60000)} that cannot be collected is a different loss, and under the rule in Garner vs. Murray the solvent partners bear it in the ratio of their capitals.`,
      '',
      '• With fixed capitals, use the fixed capitals.',
      '• With fluctuating capitals, use the capitals after reserves and drawings, but before the result on realisation.',
      '• A solvent partner with a debit balance has no capital to bear it, and simply pays what is owed.',
      '• The deed comes first: if it lays down another method, follow it.',
      '',
      'If nobody can pay and the creditors cannot be met in full, keep the creditors out of the Realisation Account. What they lose goes to a Deficiency Account, which closes the capitals.',
      '',
      'An LLP closes its books in the same way. It is wound up voluntarily or by the Tribunal, on grounds such as having fewer than two partners for more than six months, or failing to file its statements or returns for five consecutive financial years.',
    ].join('\n'),
  },
  {
    type: 'example',
    title: 'Worked example: the first cash for the partners of Bhima Hardware',
    md: `Outsiders are paid, and ${r(120000)} is the first cash for the partners. By the maximum loss method, treat everything unsold as worthless: the possible loss is ${r(600000)} − ${r(120000)} = ${r(480000)}. Mohan goes into debit by ${r(36000)}, and Ketan and Lata carry it. By the highest relative capital method the capitals per unit of profit share are ${r(150000)}, ${r(120000)} and ${r(60000)}, so Ketan alone gets the first ${r(60000)}, then Ketan and Lata share the next ${r(240000)} equally: from this ${r(120000)} the same amounts.`,
    table: {
      head: ['Particulars', 'Ketan', 'Lata', 'Mohan'],
      rows: [
        ['Capital balances', r(300000), r(240000), r(60000)],
        ['Less: maximum possible loss, 2:2:1', r(192000), r(192000), r(96000)],
        ['Deficiency written off, 1:1', r(18000), r(18000), '—'],
        ['Cash paid', r(90000), r(30000), '—'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A19.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Dissolution of a partnership or of a firm', 'Partnership: the relation among partners changes, the business goes on, a Revaluation Account is prepared and the books stay open. Firm: the business ends, a Realisation Account is prepared and the books are closed.', `A partner with a ${r(100000)} capital retires and the others carry on: only the partnership is dissolved.`, 'Preparing a Realisation Account when a partner merely retires.'),
  card(2, 'c1', 'When a firm stands dissolved', 'By agreement of the partners; when all partners but one become insolvent; when the business becomes illegal; by notice in a partnership at will; or by order of the court. The court may act on grounds such as unsound mind, permanent incapacity, misconduct, persistent breach of the agreement, transfer of the whole of a partner’s interest, continuing losses, or what is just and equitable.', `A firm that can carry on only at a loss, say ${r(50000)} a year, may be dissolved by the court.`, 'Treating the court’s grounds as automatic: the court may order dissolution, but need not.'),
  card(3, 'c1', 'Refund of premium on early dissolution', 'A partner who paid a premium for a fixed term gets a reasonable refund if the firm ends early, borne by the other partners in their profit-sharing ratio. No claim arises on a death, on dissolution mainly due to that partner’s own misconduct, or under an agreement with no provision for return.', `Premium ${r(100000)} for 5 years, dissolved after 3, refund in proportion: ${r(40000)}.`, 'Refunding for the years already run instead of those unexpired.'),
  card(4, 'c2', 'Order of settlement (Section 48)', 'Subject to agreement: (i) debts to third parties; (ii) partners’ advances, rateably; (iii) capital, rateably, once any loss has been shared; (iv) the residue, in the profit-sharing ratio. Losses are met first out of profits, next out of capital, and lastly by the partners individually in the profit-sharing ratio.', `Cash ${r(500000)}, creditors ${r(300000)}, a partner’s loan ${r(50000)}: ${r(150000)} is left for capitals.`, 'Treating a partner’s loan as capital.'),
  card(5, 'c2', 'A shortfall of capital', 'If the cash left is less than the capitals, the difference is a loss, shared in the profit-sharing ratio; each capital is then paid after its share of the loss.', `Capitals ${r(300000)} and ${r(100000)}, shared equally, cash ${r(300000)}: loss ${r(100000)}, so pay ${r(250000)} and ${r(50000)}.`, 'Sharing the cash in the ratio of the capitals instead of sharing the loss.'),
  card(6, 'c3', 'What goes through the Realisation Account', 'Debit: assets other than cash and bank, at gross book value; amounts paid on liabilities; expenses. Credit: outside liabilities; provisions against assets; amounts realised; assets taken over by partners. Reserves, accumulated losses, loans from partners and capitals stay out.', `Debtors ${r(50000)} and provision ${r(2000)}: debit ${r(50000)}, credit ${r(2000)}.`, 'Transferring debtors net of the provision, or transferring the bank balance.'),
  card(7, 'c3', 'Assets and liabilities taken over by a partner', 'Asset: partner’s Capital A/c Dr; To Realisation A/c, at the agreed value. Liability or expense met by a partner: Realisation A/c Dr; To partner’s Capital A/c.', `A van taken over at ${r(60000)}: debit the partner’s capital ${r(60000)}, credit Realisation A/c.`, 'Reversing the entry: the person who gets value is debited.'),
  card(8, 'c3', 'Goodwill and unrecorded items on dissolution', 'Goodwill in the balance sheet goes across like any asset. Goodwill not in the books needs no entry unless it fetches something. Unrecorded assets sold are credited to the Realisation Account, and unrecorded liabilities paid are debited.', `A patent never recorded is sold for ${r(25000)}: Bank A/c Dr; To Realisation A/c.`, 'Leaving unrecorded items out because they are not in the balance sheet.'),
  card(9, 'c4', 'Reserves and accumulated losses on dissolution', 'General Reserve and a credit balance of Profit and Loss go to the capital accounts in the profit-sharing ratio; a debit balance is debited to them in that ratio. None of these passes through the Realisation Account.', `Reserve ${r(90000)} in the ratio 2:1: credit ${r(60000)} and ${r(30000)}.`, 'Crediting the reserve to the Realisation Account.'),
  card(10, 'c4', 'Closing the capital accounts', 'Credit opening balances, reserves and any realisation profit. Debit any realisation loss and assets taken over. A partner in debit pays in; a partner in credit is paid. The bank closes at nil with them.', `Capital ${r(200000)} + reserve ${r(20000)} − loss ${r(10000)} − stock taken ${r(30000)} = ${r(180000)} paid.`, 'Forgetting the asset taken over when working the final payment.'),
  card(11, 'c4', 'Partner’s loan and a debit capital', 'A partner’s loan is repaid after outsiders and before capital, but any debit balance on the same partner’s capital account is set off against it first.', `Loan ${r(50000)}, debit capital ${r(20000)}: pay ${r(30000)} after the set-off.`, 'Paying the loan in full to a partner who owes the firm.'),
  card(12, 'c5', 'The capital-ratio rule on insolvency', 'Normal loss on realisation: all partners in the profit-sharing ratio. Loss from insolvency: solvent partners in the capital ratio (the rule in Garner vs. Murray), unless the deed provides otherwise.', `Deficiency ${r(30000)}, solvent capitals ${r(200000)} and ${r(100000)}: bear ${r(20000)} and ${r(10000)}.`, 'Sharing the deficiency in the profit-sharing ratio.'),
  card(13, 'c5', 'Which capitals form the ratio', 'Fixed capitals: the fixed amounts, ignoring current accounts. Fluctuating capitals: after reserves, drawings and interest to the date of dissolution, but before the result on realisation.', `Capital ${r(300000)} + reserve share ${r(30000)} − drawings ${r(10000)} = ${r(320000)} for the ratio.`, 'Taking the capitals after the realisation loss.'),
  card(14, 'c5', 'When the capital-ratio rule has no work to do', 'A solvent partner with a debit balance bears none of the deficiency. The rule does not apply in a firm of two partners, where there is an agreement to share otherwise, or when all the partners are insolvent.', `Partners with capitals of ${r(100000)} and ${r(50000)} in credit and one solvent partner in debit: only the first two bear it, 2:1.`, 'Charging a solvent partner who has no capital in credit.'),
  card(15, 'c6', 'All partners insolvent', 'Do not transfer creditors to the Realisation Account. Pay them what is available, including what the estates pay. Transfer the unpaid part to a Deficiency Account, and close each capital account to it by its balancing figure, the worst first.', `Creditors ${r(80000)}, available ${r(50000)}: ${r(30000)} goes to the Deficiency Account.`, 'Leaving the private estates’ payments out of the cash for creditors.'),
  card(16, 'c7', 'Maximum loss method', 'At each instalment: maximum loss = capital balances − cash in hand. Share it in the profit-sharing ratio. Write any debit off against the others, by capitals or by the profit-sharing ratio as the question says. Pay what is left.', `Capitals ${r(30000)} and ${r(10000)}, shared equally, cash ${r(10000)}: loss ${r(30000)}, shares ${r(15000)}: pay ${r(10000)} to the first.`, 'Sharing the cash, rather than the possible loss, in the profit-sharing ratio.'),
  card(17, 'c7', 'Before the partners get anything', 'Set aside estimated expenses, then pay creditors and partners’ loans out of the instalments. Any saving on the estimate is added to the last instalment.', `Instalment ${r(50000)}, bank ${r(10000)}, set aside ${r(5000)}, creditors ${r(40000)}: ${r(15000)} left.`, 'Paying capitals while outsiders are still owed money.'),
  card(18, 'c8', 'Highest relative capital method', 'Divide each capital by the partner’s profit-sharing figure. The smallest is the base. Work out proportionate capitals; the rest is excess. Repeat between those with an excess. Pay the excesses off first, and then share everything in the profit-sharing ratio.', `Capitals ${r(150000)}, ${r(90000)}, ${r(30000)} in 3:2:1: first ${r(15000)} to the first partner alone, next ${r(75000)} shared 3:2.`, 'Paying the partner with the largest capital in rupees first.'),
  card(19, 'c9', 'Winding up an LLP', 'Voluntarily or by the Tribunal. Grounds before the Tribunal: the LLP’s own wish; fewer than two partners for more than six months; acts against the sovereignty and integrity of India; failure to file for five consecutive financial years; and the just and equitable ground. Inability to pay debts is still listed in many texts, but that clause of Section 64 has been omitted, and such a case now falls under the insolvency code.', `An LLP with capital of ${r(200000)}, left with one partner for seven months, may be wound up by the Tribunal.`, 'Thinking one missed annual return is enough.'),
  card(20, 'c5', 'Consequences of a partner’s insolvency', 'The partner ceases to be a partner on the date of the order of adjudication. The firm is dissolved on that date unless there is a contract to the contrary. The insolvent partner’s estate is not liable for acts of the firm after that date, and the firm is not liable for that partner’s acts after it.', `A contract for ${r(90000)} made by the firm after the order does not bind the insolvent partner’s estate.`, 'Treating the partner as still in the firm until the books are closed.'),
  card(21, 'c6', 'When all the partners are insolvent', 'All the partners are insolvent when the firm’s assets and their private estates together cannot pay the liabilities in full. No solvent partner is left to bear a deficiency, so the capital-ratio rule has no work to do: what the creditors lose is what closes the capital accounts.', `Liabilities ${r(300000)}, firm’s assets and estates ${r(240000)}: creditors lose ${r(60000)}.`, 'Looking for a capital ratio when nobody is solvent.'),
  card(22, 'c8', 'The two piecemeal methods give the same payments', 'With all partners solvent and the final loss within the capitals, the maximum loss and highest relative capital methods pay each partner the same total. They differ only in the working: one reworks the loss at each instalment, and the other fixes the order of payment at the start.', `Capitals ${r(60000)} and ${r(20000)}, shared equally: under either method the first ${r(40000)} of cash goes to the first partner.`, 'Expecting different payments from the two methods.'),
  card(23, 'c9', 'Closing the books of an LLP', 'The books close through a Realisation Account as a firm’s do. Unrecorded assets sold and bad debts recovered are credited; unrecorded liabilities paid are debited; the result goes to the partners’ capital accounts in the profit-sharing ratio.', `An unrecorded investment sold for ${r(25000)}: Bank A/c Dr; To Realisation A/c.`, 'Leaving a recovery of bad debts out because the debt is no longer in the books.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A19:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nAfter paying its creditors and repaying its partners’ loans and capitals, Godavari Tiles has ${r(60000)} left. The partners share this in the profit-sharing ratio.` },
    conventions: [],
    hints: ['What does Section 48 say about the residue?'],
    working: [{ title: 'Check the statement', text: 'Section 48(b)(iv) divides the residue in the proportions in which profits are shared.' }],
    explanation: 'True. The residue goes in the profit-sharing ratio.',
    answer: true,
    reason: 'Under Section 48(b)(iv), any residue is divided among the partners in the proportions in which they share profits.',
    errors: [{ value: false, mistake: 'Used the capital ratio.', why: 'Capitals have already been repaid; what is left is profit.', key: true }],
  },
  {
    id: 'hw:A19:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA liability of ${r(15000)} taken over by a partner on dissolution is debited to the Realisation Account and credited to that partner’s capital account.` },
    conventions: [],
    hints: ['Who has given value to the firm?'],
    working: [{ title: 'Check the statement', text: 'The partner has met a cost of the firm, so the partner is credited and the Realisation Account is debited.' }],
    explanation: 'True. The firm no longer owes the outsider, and instead owes the partner.',
    answer: true,
    reason: 'The partner has discharged a cost of the firm, so the Realisation Account is debited and the partner’s capital account is credited.',
    errors: [{ value: false, mistake: 'Reversed the entry.', why: 'The partner gives value here and so is credited.', key: true }],
  },
  {
    id: 'hw:A19:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nAn insolvent partner’s share of the loss on realisation is left out of the Realisation Account result and shared only by the solvent partners.` },
    conventions: [],
    hints: ['Separate the two losses.'],
    working: [{ title: 'Check the statement', text: 'All partners share the realisation loss. Only the resulting deficiency falls on the solvent partners.' }],
    explanation: 'False. The insolvent partner is charged with a share of the loss like any other partner.',
    answer: false,
    reason: 'The loss on realisation is shared by all the partners in the profit-sharing ratio; only the deficiency that results falls on the solvent partners.',
    errors: [{ value: true, mistake: 'Left the insolvent partner out of the realisation loss.', why: 'The two losses are separate, and the first is shared by everyone.', key: true }],
  },
  {
    id: 'hw:A19:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: 'Farida and Gopal dissolve their firm. Find the profit or loss on realisation.',
      tables: [{ head: ['Item', 'Detail'], rows: [['Assets at book value', r(500000)], ['Realised from the assets', r(530000)], ['Creditors at book value', r(120000)], ['Paid to creditors', r(114000)], ['Realisation expenses', r(9000)]] }],
    },
    conventions: ['Enter a profit as a positive amount and a loss as a negative amount.', WHOLE_ANSWER],
    hints: ['Add the gain on the assets and the saving on creditors.', 'Deduct the expenses.'],
    working: [{ title: 'Result', text: `${r(30000)} + ${r(6000)} − ${r(9000)} = ${r(27000)}` }],
    explanation: `The assets gain ${r(30000)} and the creditors save ${r(6000)}; after expenses of ${r(9000)} the profit is ${r(27000)}.`,
    unit: 'rupees',
    answer: 27000,
    tolerance: 0,
    display: r(27000),
    errors: [
      { value: 36000, mistake: 'Left out the expenses.', why: 'Expenses are debited to the Realisation Account.', key: true },
      { value: 21000, mistake: 'Left out the saving on creditors.', why: 'Paying less than book value is a gain.' },
      { value: 30000, mistake: 'Compared only the assets with what they fetched.', why: 'The creditors and the expenses also count.' },
    ],
  },
  {
    id: 'hw:A19:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Ankit, Bela and Chirag share profits in the ratio 3:2:1. Chirag is insolvent, with a debit balance of ${r(48000)}, and Chirag’s estate pays 25 paise in the rupee. The fixed capitals of Ankit and Bela are ${r(300000)} and ${r(100000)}. Find the part of the deficiency borne by Ankit.`,
    },
    conventions: [GARNER, 'Capitals are fixed, so the deficiency is shared in the ratio of the fixed capitals.', WHOLE_ANSWER],
    hints: ['Recovery = debit balance × 25 paise in each rupee.', 'The rest is shared 3:1.'],
    working: [
      { title: 'Deficiency', text: `${r(48000)} − ${r(12000)} = ${r(36000)}` },
      { title: 'Ankit’s part', text: `${r(36000)} × 3/4 = ${r(27000)}` },
    ],
    explanation: `The estate pays ${r(12000)}; the other ${r(36000)} is shared 3:1 by capitals.`,
    unit: 'rupees',
    answer: 27000,
    tolerance: 0,
    display: r(27000),
    errors: [
      { value: 21600, mistake: 'Used the profit-sharing ratio.', why: 'The deficiency follows the capital ratio.', key: true },
      { value: 36000, mistake: 'Ignored what the estate paid.', why: 'Only the amount not recovered is a loss.' },
      { value: 9000, mistake: 'Gave Bela’s part.', why: 'Bela has the smaller capital.' },
    ],
  },
  {
    id: 'hw:A19:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `Devika is insolvent, and Devika’s estate pays nothing. After the loss on realisation, Devika’s capital account has a debit balance of ${r(70000)}. Devika has also lent ${r(25000)} to the firm. Find the deficiency to be borne by the solvent partners.`,
    },
    conventions: ['The loan is set off against the debit balance before anything is paid to Devika.', WHOLE_ANSWER],
    hints: ['Devika cannot be paid a loan while owing the firm more than that.'],
    working: [{ title: 'Deficiency', text: `${r(70000)} − ${r(25000)} = ${r(45000)}` }],
    explanation: `The loan is set off, and only ${r(45000)} remains to be borne.`,
    unit: 'rupees',
    answer: 45000,
    tolerance: 0,
    display: r(45000),
    errors: [
      { value: 70000, mistake: 'Did not set off the loan.', why: 'A partner’s loan is set off against that partner’s debit balance.', key: true },
      { value: 95000, mistake: 'Added the loan.', why: 'The loan reduces what Devika owes.' },
      { value: 25000, mistake: 'Gave the loan as the deficiency.', why: 'The deficiency is what remains after the set-off.' },
    ],
  },
  {
    id: 'hw:A19:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 4,
    prompt: {
      text: `Hema, Imran and Jaya share profits in the ratio 3:2:1, with capitals of ${r(150000)}, ${r(90000)} and ${r(30000)}. By the highest relative capital method, how much is paid to Hema alone before Imran gets anything?`,
    },
    conventions: ['Cash is distributed by the highest relative capital (proportionate capital) method.', WHOLE_ANSWER],
    hints: ['Capital per unit of profit share: 50,000, 45,000 and 30,000.', 'Compare Hema and Imran on what is left over Jaya’s base.'],
    working: [
      { title: 'First round', text: `Proportionate to Jaya: ${r(90000)}, ${r(60000)}, ${r(30000)}. Excess ${r(60000)} and ${r(30000)}.` },
      { title: 'Second round', text: `On Imran’s excess, Hema’s proportion is ${r(45000)}, so Hema alone gets ${r(60000)} − ${r(45000)} = ${r(15000)}.` },
    ],
    explanation: `Hema’s excess over the proportion to Imran is ${r(15000)}, paid first.`,
    unit: 'rupees',
    answer: 15000,
    tolerance: 0,
    display: r(15000),
    errors: [
      { value: 60000, mistake: 'Stopped after one round.', why: 'Imran has an excess too, so the two must be compared.', key: true },
      { value: 45000, mistake: 'Gave Hema’s proportionate excess.', why: 'That part is shared with Imran.' },
      { value: 30000, mistake: 'Gave Imran’s excess.', why: 'The question asks what Hema gets alone.' },
    ],
  },
  {
    id: 'hw:A19:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `On the dissolution of a firm, Esha’s capital account shows a debit balance of ${r(20000)}, and Esha has lent the firm ${r(50000)}. Pass the journal entry to set the debit balance off against the loan.` },
    conventions: [WHOLE],
    hints: ['Which account is reduced by the set-off?', 'A debit balance is closed by a credit.'],
    working: [{ title: 'Entry', text: `Debit Esha’s Loan A/c and credit Esha’s Capital A/c with ${r(20000)}.` }],
    explanation: `The firm owes Esha ${r(20000)} less on the loan, and the capital account is cleared.`,
    accounts: ['Esha’s Loan A/c', 'Esha’s Capital A/c', 'Bank A/c', 'Realisation A/c'],
    answer: [
      { account: 'Esha’s Loan A/c', side: 'dr', amount: 20000 },
      { account: 'Esha’s Capital A/c', side: 'cr', amount: 20000 },
    ],
    narration: 'Being the debit balance of the capital account set off against the loan.',
    errors: [
      { value: [{ account: 'Esha’s Capital A/c', side: 'dr', amount: 20000 }, { account: 'Esha’s Loan A/c', side: 'cr', amount: 20000 }], mistake: 'Reversed the entry.', why: 'A debit balance is closed by a credit.', key: true },
      { value: [{ account: 'Esha’s Loan A/c', side: 'dr', amount: 50000 }, { account: 'Bank A/c', side: 'cr', amount: 50000 }], mistake: 'Paid the loan in full.', why: 'The debit balance must be set off first.' },
    ],
  },
  {
    id: 'hw:A19:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'format',
    difficulty: 'medium',
    marks: 4,
    prompt: {
      text: 'Kunal and Leena dissolve their firm. Prepare the Bank Account.',
      tables: [{ head: ['Item', 'Detail'], rows: [['Bank balance', r(40000)], ['Assets realised', r(600000)], ['Creditors paid', r(200000)], ['Realisation expenses paid', r(10000)], ['Due to Kunal on closing', r(270000)], ['Due to Leena on closing', r(160000)]] }],
    },
    conventions: ['All receipts and payments pass through the bank account.', WHOLE],
    hints: ['Receipts on the debit side, payments on the credit side.', 'The account closes at nil.'],
    working: [{ title: 'Totals', text: `Each side comes to ${r(640000)}.` }],
    explanation: `Receipts of ${r(640000)} meet the outside payments of ${r(210000)} and the ${r(430000)} due to the partners.`,
    title: 'Bank A/c',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: ['To Realisation A/c (assets realised)', 'By Realisation A/c (creditors paid)', 'By Realisation A/c (expenses)', 'By Kunal’s Capital A/c', 'By Leena’s Capital A/c', 'Total', 'By Balance c/d', 'To Creditors A/c'],
    answer: [
      { label: 'To Balance b/d', cells: [40000, null], given: true },
      { label: 'To Realisation A/c (assets realised)', cells: [600000, null] },
      { label: 'By Realisation A/c (creditors paid)', cells: [null, 200000] },
      { label: 'By Realisation A/c (expenses)', cells: [null, 10000] },
      { label: 'By Kunal’s Capital A/c', cells: [null, 270000] },
      { label: 'By Leena’s Capital A/c', cells: [null, 160000] },
      { label: 'Total', cells: [640000, 640000], subtotal: true },
    ],
    alternatives: {
      'To Realisation A/c (assets realised)': ['To Realization A/c (assets realised)'],
      'By Realisation A/c (creditors paid)': ['By Realization A/c (creditors paid)'],
      'By Realisation A/c (expenses)': ['By Realization A/c (expenses)'],
    },
    errors: [
      { value: 'By Realisation A/c (creditors paid)', mistake: 'Left out the creditors.', why: 'They are paid out of the bank before the partners.', key: true },
      { value: 'By Kunal’s Capital A/c', mistake: 'Left a balance in the bank.', why: 'On dissolution the bank closes with the capital accounts.' },
    ],
  },
  {
    id: 'hw:A19:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'long',
    difficulty: 'complex',
    marks: 4,
    prompt: { text: 'State the circumstances in which the rule of sharing an insolvent partner’s deficiency in the capital ratio does not apply.' },
    conventions: [],
    hints: ['Think about who has capital in credit.', 'Think about how many are solvent, and what the partners have agreed.'],
    working: [{ title: 'Plan the answer', text: 'Give one point for each circumstance.' }],
    explanation: 'The rule does not reach a solvent partner in debit, a firm of two partners, a firm with an agreement to the contrary, or a firm whose partners are all insolvent.',
    steps: [
      { text: 'A solvent partner whose capital account has a debit balance does not bear the deficiency, and only pays what is owed.', marks: 1 },
      { text: 'In a firm of two partners there is only one solvent partner, who bears the whole deficiency.', marks: 1 },
      { text: 'Where the partners have agreed how a deficiency is to be shared, the agreement is followed.', marks: 1 },
      { text: 'When all the partners are insolvent there is no solvent partner to bear it, and the creditors’ loss goes to a Deficiency Account.', marks: 1 },
    ],
  },
  {
    id: 'hw:A19:11',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'long',
    difficulty: 'medium',
    marks: 5,
    prompt: { text: 'Explain the steps by which the books of a partnership firm are closed on dissolution.' },
    conventions: [],
    hints: ['Begin with the Realisation Account.', 'End with the cash and the capitals.'],
    working: [{ title: 'Plan the answer', text: 'Give one point for each step.' }],
    explanation: 'Assets and liabilities pass through the Realisation Account, whose result goes to the partners; loans are repaid, reserves are transferred, and the capitals close against the cash.',
    steps: [
      { text: 'Transfer all assets except cash and bank to the debit of the Realisation Account at book value, with debtors at the gross figure.', marks: 1 },
      { text: 'Transfer outside liabilities and provisions against assets to the credit of the Realisation Account.', marks: 1 },
      { text: 'Record what the assets fetch or are taken over for, and what is paid to outsiders and for expenses, in the Realisation Account.', marks: 1 },
      { text: 'Share the profit or loss on realisation among the partners in the profit-sharing ratio, and transfer reserves and accumulated losses to the capital accounts in the same ratio.', marks: 1 },
      { text: 'Repay partners’ loans, then close the capital accounts: a partner in debit pays in and a partner in credit is paid, and the bank closes at nil.', marks: 1 },
    ],
  },
  {
    id: 'hw:A19:12',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Nisha paid a premium on joining a firm, on the terms that it would not be dissolved for six years. It is dissolved after two. Explain what decides the refund, and when no refund can be claimed.' },
    conventions: [],
    hints: ['What three things fix the amount?', 'When does the claim fall away?'],
    working: [{ title: 'Plan the answer', text: 'Give the factors, then who bears it, then the cases with no claim.' }],
    explanation: 'The refund is what is reasonable given the terms and the time; the others bear it; and it falls away on death, Nisha’s own misconduct, or an agreement silent on return.',
    steps: [
      { text: 'The refund is what is reasonable, having regard to the terms on which Nisha was admitted.', marks: 1 },
      { text: 'Regard is also had to the period agreed and the period that has already expired.', marks: 1 },
      { text: 'The amount is borne by the other partners in their profit-sharing ratio.', marks: 1 },
      { text: 'No claim arises if the firm ends through a death, if dissolution is mainly due to Nisha’s own misconduct, or if it is under an agreement with no provision for the return of the premium.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: when the business ends'),
  cardsLevel(T, 2, 'Cards: order, ratios and methods'),
  questionLevel(T, 3, 'recognition', 'True or false', 10, 0.8, { kinds: ['tf'], difficulty: ['easy'], handwrittenIds: hw(1) }),
  questionLevel(T, 4, 'practice', 'First calculations', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'], handwrittenIds: hw(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'numeric', 'entry', 'format'], difficulty: ['medium'], handwrittenIds: hw(2, 3) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The Realisation Account and settlement', 8, 0.7, {
    templateIds: ['A19.realisation-adjusted', 'A19.entry-takeover', 'A19.tf-realisation', 'A19.format-realisation', 'A19.rateable-advances', 'A19.capital-shortfall', 'A19.format-settlement-order', 'A19.final-payment', 'A19.llp-realisation'],
    handwrittenIds: hw(8, 9, 11),
  }),
  questionLevel(T, 7, 'medium', 'When partners cannot pay', 8, 0.7, {
    templateIds: ['A19.deficiency-fixed', 'A19.entry-deficiency', 'A19.tf-insolvency', 'A19.all-insolvent-shortfall', 'A19.premium-refund'],
    handwrittenIds: hw(5, 6, 12),
  }),
  questionLevel(T, 8, 'medium', 'Paying out in instalments', 8, 0.7, {
    templateIds: ['A19.cash-for-partners', 'A19.maximum-loss-payment', 'A19.tf-piecemeal', 'A19.relative-excess'],
  }),
  questionLevel(T, 9, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'format'], difficulty: ['complex'], handwrittenIds: hw(7) }),
  questionLevel(T, 10, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'numeric', 'entry', 'format', 'set', 'long'], difficulty: ['easy', 'medium', 'complex'] }),
  questionLevel(T, 11, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 12, 'long', 'Exam-length questions (10 marks)', 2, 0.6, {
    templateIds: ['A19.set-maximum-loss', 'A19.set-relative-capital', 'A19.set-full-insolvency', 'A19.long-circumstances', 'A19.long-llp'],
    handwrittenIds: hw(10),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Dissolution of a firm', definition: 'The ending of the partnership among all the partners, so that the business stops and the books are closed.' },
  { term: 'Realisation Account', definition: 'The account through which assets and outside liabilities are closed, showing the profit or loss on dissolution.' },
  { term: 'Deficiency', definition: 'The debit balance of an insolvent partner’s capital account that cannot be recovered.' },
  { term: 'Capital ratio', definition: 'The ratio of the solvent partners’ capitals, in which an insolvent partner’s deficiency is shared.' },
  { term: 'Deficiency Account', definition: 'The account that takes the creditors’ unpaid balance when all the partners are insolvent, and closes the capital accounts.' },
  { term: 'Piecemeal distribution', definition: 'Paying partners in stages as the assets are sold, rather than waiting for all the cash.' },
  { term: 'Maximum loss method', definition: 'A way of paying each instalment as if it were the last, treating everything unsold as worthless.' },
  { term: 'Highest relative capital method', definition: 'A way of paying partners first by excess capital per unit of profit share, also called the proportionate capital method.' },
  { term: 'Excess capital', definition: 'A partner’s capital above the amount proportionate to the partner with the lowest capital per unit of profit share.' },
  { term: 'Winding up', definition: 'The process by which a limited liability partnership is brought to an end, voluntarily or by the Tribunal.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U10',
    unitTitle: 'Partnership and LLP Accounts',
    title: 'Dissolution of firms and LLPs including piecemeal distribution',
    summary:
      'How a firm’s life ends: the order of settlement, the Realisation Account, closing the capitals, insolvency of a partner, paying out by instalments under the maximum loss and proportionate capital methods, and the winding up of an LLP.',
    order: 19,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
