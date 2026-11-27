/**
 * A21 Issue of debentures: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Treatment follows the Companies Act, 2013 as taught at Foundation: debentures may be issued
 * at a discount, a redemption premium is provided for at issue, and a gain on redemption is not recorded
 * at issue. The rate of tax deducted at source is always a given of the question.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A21';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'What a debenture is and why it is issued', oneLiner: 'A debenture is an instrument of a company evidencing a debt: fixed interest, stated repayment, no vote.', links: ['c2', 'c3'] },
  { id: 'c2', title: 'Debentures and shares compared', oneLiner: 'Debenture holders are creditors with a fixed return and a prior claim; shareholders are owners with votes and a variable return.', links: ['c1'] },
  { id: 'c3', title: 'Kinds of debentures', oneLiner: 'Debentures are classed by security, convertibility, permanence, negotiability and priority.', links: ['c1', 'c6'] },
  { id: 'c4', title: 'Issue at par, at a premium and at a discount', oneLiner: 'The Debentures Account always takes face value; a premium goes to the Securities Premium Account and a discount to its own account.', links: ['c5', 'c8'] },
  { id: 'c5', title: 'Terms of redemption: the six cases', oneLiner: 'A premium payable on redemption is provided for at issue as a loss; a gain on redemption is not recorded at issue.', links: ['c4', 'c8'] },
  { id: 'c6', title: 'Debentures as collateral security', oneLiner: 'Debentures lodged as security for a loan bring in no money and add no debt: note them, or pass them through a suspense account.', links: ['c3'] },
  { id: 'c7', title: 'Debentures for consideration other than cash', oneLiner: 'Debentures issued to a vendor settle a debt: number issued = amount settled ÷ issue price.', links: ['c4'] },
  { id: 'c8', title: 'Writing off discount and loss on issue', oneLiner: 'Equal amounts when debentures are repaid together; the ratio of amounts outstanding when they are repaid at different dates.', links: ['c4', 'c5', 'c9'] },
  { id: 'c9', title: 'Interest on debentures and tax deducted at source', oneLiner: 'Interest runs on face value at the coupon rate, whatever the issue price; the company pays holders the net amount and remits the tax.', links: ['c8'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A21:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Godavari Sugar Ltd. issues 8,000 debentures of ${r(100)} each at a discount of 5%, redeemable at a premium of 5%. Both costs go to the Loss on Issue of Debentures Account. How much is debited to that account on allotment?` },
    conventions: ['The premium payable on redemption is provided for on allotment.', WHOLE_ANSWER],
    hints: ['Find the two costs on one debenture.', 'Add them, then multiply by the number of debentures.'],
    working: [
      { title: 'Cost per debenture', text: `${r(5)} discount + ${r(5)} redemption premium = ${r(10)}` },
      { title: 'Loss on issue', text: `8,000 × ${r(10)} = ${r(80000)}` },
    ],
    explanation: `Each debenture brings in ${r(95)} and will cost ${r(105)} to repay, so the loss is ${r(10)} a debenture, ${r(80000)} in all.`,
    unit: 'rupees',
    answer: 80000,
    tolerance: 0,
    display: r(80000),
    errors: [
      { value: 40000, mistake: 'Counted only one of the two costs.', why: 'The discount and the redemption premium are both costs of this issue.', key: true },
      { value: 840000, mistake: 'Gave the amount repayable.', why: 'That is 8,000 × ₹ 105; the loss is only the gap between that and the cash received.' },
      { value: 760000, mistake: 'Gave the cash received.', why: 'That is 8,000 × ₹ 95, what the bank gets on the issue.' },
    ],
  },
  {
    id: 'lesson:A21:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nGodavari Sugar Ltd. lodged debentures of ${r(500000)} with its bank as collateral for a loan of ${r(400000)}. Its total borrowing from the bank is therefore ${r(900000)}.` },
    conventions: [],
    hints: ['Did any money come in for the debentures?', 'What do they do for the bank?'],
    working: [{ title: 'Check the statement', text: `The debentures only secure the loan, so the company owes the bank ${r(400000)}.` }],
    explanation: `False. Collateral debentures are security for the loan, not a second loan, so the borrowing stays at ${r(400000)}.`,
    answer: false,
    reason: 'Collateral debentures bring in no money and are only security for the loan, so they do not add to the amount owed.',
    errors: [{ value: true, mistake: 'Counted the security as a further debt.', why: 'If the loan is repaid, the debentures simply come back.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Godavari Sugar Ltd. borrows from the public**',
      `Godavari Sugar Ltd. needs money for a new refinery. Its directors do not want to issue more shares, because new shareholders would share the votes and the profits for good. A bank loan would be too small. So the company offers debentures: pieces of a large loan, each of ${r(100)}, sold to the public.`,
      '',
      `Each holder lends the company money, gets interest at a fixed rate on set dates and is repaid on the stated date. Holders have no vote, and they get their interest even in a bad year. If the company is wound up, they are paid before any shareholder.`,
      '',
      `The company can set the price and the repayment on different terms. If its rate is below the market’s, it may sell a debenture of ${r(100)} for ${r(95)}. It may also promise ${r(105)} at the end. Each of these choices changes the journal entry at the very start.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why borrow instead of issuing shares?**',
      'Interest is a charge against profit, so it reduces taxable profit, while a dividend does not. Debt also leaves control where it is, because no company may issue debentures with voting rights.',
      'The price of that freedom is a fixed duty: interest and repayment must be met on time whether the year is good or bad.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Definition**: under Section 2(30) of the Companies Act, 2013, a debenture includes debenture stock, bonds and any other instrument of a company evidencing a debt, whether or not it creates a charge on the assets.',
      '• **Kinds**: secured or unsecured (naked); convertible or non-convertible; redeemable or irredeemable (perpetual); registered or bearer; first or second mortgage. A fixed charge is on specific assets; a floating charge generally covers all the assets, including future ones. A charge must be registered with the Registrar to be valid, and mortgage debentures usually have trustees who protect the holders’ interests.',
      '• **Issue price**: the Debentures Account always takes face value. A premium goes to the Securities Premium Account, whose use Section 52 governs. A discount goes to the Discount on Issue of Debentures Account. The law sets no limit on a discount on debentures, unlike shares.',
      `• **Market rate**: a company issues at a discount when the market rate is above the coupon rate, and at a premium when it is below. An 11% debenture of ${r(100)} sold at ${r(92)} costs 11 ÷ 92 × 100 = 11.96% on the cash received.`,
      '• **Instalments**: as with shares, money may be payable in full on application, or by instalments on application, on allotment and on calls. When an instalment falls due, debit the Debenture Allotment or Debenture Calls Account and credit the debentures; when it is received, debit Bank and credit that account. Application money on rejected applications is refunded, or adjusted towards allotment.',
      '• **Non-payment**: debentures, unlike shares, are not forfeited for non-payment of calls.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `Six cases for a debenture of ${r(100)}, with an issue premium or discount of ${r(5)} and a redemption price of ${r(110)} where it is above par`,
      head: ['Case', 'Issued', 'Redeemed', 'Debit besides the money received', 'Credit besides Debentures at face value'],
      rows: [
        ['1', 'At par', 'At par or below', 'None', 'None'],
        ['2', 'At a discount', 'At par or below', `Discount on Issue ${r(5)}`, 'None'],
        ['3', 'At a premium', 'At par or below', 'None', `Securities Premium ${r(5)}`],
        ['4', 'At par', 'At a premium', `Loss on Issue ${r(10)}`, `Premium on Redemption ${r(10)}`],
        ['5', 'At a discount', 'At a premium', `Discount on Issue ${r(5)}; Loss on Issue ${r(10)}`, `Premium on Redemption ${r(10)}`],
        ['6', 'At a premium', 'At a premium', `Loss on Issue ${r(10)}`, `Securities Premium ${r(5)}; Premium on Redemption ${r(10)}`],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: the first year of an issue',
    steps: [
      { title: 'The facts', md: `On 1 April 2026, Godavari Sugar Ltd. issues 20,000 11% debentures of ${r(100)} each at a discount of 4%, redeemable after 5 years at a premium of 6%. Interest is paid half-yearly, tax is deducted at a given rate of 10%, and both costs go to the Loss on Issue of Debentures Account.` },
      { title: 'Issue', md: `Debit Bank ${r(1920000)} and Loss on Issue of Debentures ${r(200000)}. Credit 11% Debentures ${r(2000000)} and Premium on Redemption of Debentures ${r(120000)}.` },
      { title: 'Half-year interest', md: `${r(2000000)} × 11% × 6/12 = ${r(110000)}. Debit Debenture Interest and credit Debenture Holders. The interest is always on face value, not on the ${r(1920000)} received.` },
      { title: 'Payment', md: `Debit Debenture Holders ${r(110000)}. Credit TDS Payable ${r(11000)} and Bank ${r(99000)}. When the tax is remitted, debit TDS Payable and credit Bank. Some solutions credit TDS Payable at the due date instead, leaving only the net amount in Debenture Holders; the expense is the same, and each question here says which form it uses.` },
      { title: 'Year-end', md: `Transfer the year’s interest of ${r(220000)} to the Profit and Loss Account, and write off ${r(200000)} ÷ 5 = ${r(40000)} of the loss. The year’s true cost of the loan is ${r(260000)}.` },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: [
      '**Why book a loss on the first day?**',
      'A redemption premium is a promise made at issue, so the cost is certain from the first day. Prudence says to recognise it at once and spread it over the years that use the money. For the same reason a gain from redeeming below par is left unrecorded until it arises.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Three more situations**',
      '• **Collateral security**: debentures may be lodged with a lender as extra security for a loan. Under the preferred method no entry is made and the fact is noted under the loan. Under the other method, debit the Debentures Suspense Account and credit the debentures, then reverse the entry when the loan is repaid. The suspense balance sits under Other Non-current Assets. Either way the lender earns interest on the loan only.',
      '• **Vendors**: debentures may settle a purchase. Number of debentures = amount settled ÷ issue price. Debit the vendor; credit the debentures at face value and any premium, or debit any discount. No cash passes.',
      '• **Writing off**: debentures repaid together are written off equally over their life, and those repaid at different dates in the ratio of the amounts outstanding each year. The charge never runs past the tenure. Any balance is shown as a non-current or current asset according to when it will be written off.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A21.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What a debenture is', 'Under Section 2(30) of the Companies Act, 2013, a debenture includes debenture stock, bonds and any other instrument of a company evidencing a debt, whether or not it creates a charge on the assets. It may be secured or unsecured.', `Mahanadi Power Ltd. sells 5,000 bonds of ${r(1000)} each, unsecured: these are debentures worth ${r(5000000)}.`, 'Thinking an instrument is a debenture only when it is secured on assets.'),
  card(2, 'c1', 'Main features of a debenture', 'A debenture evidences a loan, bears a fixed rate of interest on set dates whatever the profit, is repaid on a stated date or converted, may or may not carry a charge, and can generally be traded above or below face value. It carries no voting rights.', `A 9% debenture of ${r(1000)} earns ${r(90)} a year in a good year and a bad one.`, 'Thinking interest can be skipped in a year of loss.'),
  card(3, 'c2', 'Debentures and shares: status, control and return', 'Debenture holders are creditors with no vote; their interest is fixed and is a deductible charge. Shareholders are owners with votes; a dividend is an appropriation of profit and is not deductible.', `Interest of ${r(90000)} reduces taxable profit by ${r(90000)}; a dividend of ${r(90000)} does not reduce it.`, 'Calling debenture holders owners, or treating interest as an appropriation.'),
  card(4, 'c2', 'Debentures and shares: claims and balance sheet', 'Debentures appear under Long-term Borrowings and shares under Share Capital. Debentures may be converted as the terms allow; they are not forfeited for non-payment of calls. On liquidation debenture holders are paid before shareholders.', `On a winding up with ${r(800000)} left after other debts and debentures of ${r(500000)} outstanding, the holders take ${r(500000)} and only ${r(300000)} is left for shareholders.`, 'Putting debentures in Share Capital, or thinking shareholders are repaid first.'),
  card(5, 'c3', 'Kinds of debentures by security and priority', 'Secured debentures carry a fixed charge on specific assets or a floating charge that generally covers all assets, including future ones. Unsecured or naked debentures carry no charge. First mortgage debentures are paid first from the property charged; second mortgage debentures after them.', `From a sale of charged land for ${r(900000)}, first mortgage holders of ${r(700000)} are paid in full and second mortgage holders share ${r(200000)}.`, 'Thinking assets under a fixed charge can be sold freely.'),
  card(6, 'c3', 'Kinds of debentures by convertibility, permanence and negotiability', 'Convertible debentures become shares after a set time; non-convertible ones are repaid. Redeemable debentures are repaid under the terms; irredeemable or perpetual ones only on liquidation. Registered debentures are recorded by name and need a formal transfer; bearer debentures pass by delivery.', `A bearer debenture of ${r(1000)} is handed over with no transfer deed.`, 'Mixing up registered and bearer debentures, or redeemable and irredeemable ones.'),
  card(7, 'c4', 'Debentures at a premium', 'Credit the Debentures Account with face value and the Securities Premium Account with the extra. Its use is governed by Section 52 of the Companies Act, 2013. A company issues at a premium when the market rate is below the coupon rate.', `4,000 debentures of ${r(100)} at 5% premium: credit Debentures ${r(400000)} and Securities Premium ${r(20000)}.`, 'Crediting the whole price to the Debentures Account.'),
  card(8, 'c4', 'Debentures at a discount', 'Credit the Debentures Account with face value and debit the Discount on Issue of Debentures Account with the gap. Unlike shares, the law sets no limit on the discount. A company issues at a discount when the market rate is above the coupon rate.', `4,000 debentures of ${r(100)} at ${r(94)}: debit Application ${r(376000)} and Discount ${r(24000)}; credit Debentures ${r(400000)}.`, 'Crediting the Debentures Account with only the cash received.'),
  card(9, 'c4', 'True rate of interest on debentures', 'True rate = yearly interest per debenture ÷ issue price × 100. A discount lifts the true rate above the coupon rate and a premium lowers it, because the interest is on face value.', `A 10% debenture of ${r(100)} at ${r(80)}: 10 ÷ 80 × 100 = 12.5%.`, 'Adding the discount percentage to the coupon rate.'),
  card(10, 'c5', 'Redemption at a premium', 'At allotment, debit the Loss on Issue of Debentures Account and credit the Premium on Redemption of Debentures Account with the premium payable. The credit is a liability, a personal account, carried until redemption.', `5,000 debentures of ${r(100)} at par, redeemable at ${r(108)}: debit Loss ${r(40000)}; credit Premium on Redemption ${r(40000)}.`, 'Waiting until redemption, or crediting the Securities Premium Account.'),
  card(11, 'c5', 'Issue at a discount, redeemable at a premium', 'Loss = discount + redemption premium. They may be kept in two accounts or combined in the Loss on Issue of Debentures Account, as the question says. Only the redemption premium is credited to the Premium on Redemption of Debentures Account.', `${r(100)} issued at ${r(95)}, redeemable at ${r(106)}: loss ${r(11)} a debenture, of which ${r(6)} is credited to Premium on Redemption.`, 'Crediting the whole loss to the Premium on Redemption of Debentures Account.'),
  card(12, 'c5', 'Issue at a premium, redeemable at a premium', 'The two premiums are separate: credit the Securities Premium Account with the premium received, and provide for the redemption premium as a loss. They are not netted. A discount on redemption is not recorded at issue at all.', `${r(100)} issued at ${r(105)}, redeemable at ${r(110)}: Securities Premium ${r(5)}; Loss ${r(10)}, not a net ${r(5)}.`, 'Setting the premium received against the premium payable.'),
  card(13, 'c6', 'Collateral debentures: the two methods', 'Preferred method: no entry, and a note under the secured loan. Other method: debit Debentures Suspense and credit Debentures, reversing the entry when the loan is repaid; the suspense balance goes under Other Non-current Assets.', `Loan ${r(1000000)} backed by debentures of ${r(1200000)}: borrowings stay ${r(1000000)}, with the debentures noted.`, 'Adding the collateral debentures to borrowings, or showing the suspense balance as a liability.'),
  card(14, 'c6', 'Interest on collateral debentures', 'The lender earns interest on the loan only. The debentures earn nothing while they are held as security. If the company defaults, the lender can use the rights of a debenture holder.', `On a loan of ${r(500000)} at 11% with 12% collateral debentures of ${r(600000)}, interest is ${r(55000)}.`, 'Charging interest on the debentures as well.'),
  card(15, 'c7', 'Debentures issued to a vendor', 'Number = amount settled ÷ issue price. Debit the vendor with the amount settled; credit Debentures at face value; credit any premium to Securities Premium, or debit any discount. No cash passes.', `${r(330000)} settled at 10% premium on ${r(100)}: 3,000 debentures; credit Debentures ${r(300000)} and Securities Premium ${r(30000)}.`, 'Dividing by face value, or debiting the bank.'),
  card(16, 'c8', 'Writing off discount or loss on issue', 'Repaid together: equal amounts over the life. Repaid at different dates: the ratio of amounts outstanding each year. Debit the Profit and Loss Account. The charge cannot run beyond the tenure. Any balance is a non-current or current asset according to when it will be written off.', `Discount ${r(60000)} on debentures outstanding ${r(600000)}, ${r(400000)} and ${r(200000)}: 3 : 2 : 1 gives ${r(30000)}, ${r(20000)} and ${r(10000)}.`, 'Using equal amounts for staged repayments, or writing it all off at once.'),
  card(17, 'c9', 'Interest and tax deducted at source', 'Interest = face value × coupon rate × period, whatever the issue price. Debit Debenture Interest and credit Debenture Holders; then debit Debenture Holders and credit TDS Payable and Bank; remit the tax; transfer the full interest to the Profit and Loss Account. Each question gives the tax rate.', `${r(800000)} at 11% for 6 months is ${r(44000)}; at a given 10% tax, holders get ${r(39600)}.`, 'Working interest on the issue price, or charging only the net amount as the expense.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A21:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nDebenture stock issued by Shivalik Hotels Ltd. falls within the meaning of a debenture under the Companies Act, 2013.` },
    conventions: [],
    hints: ['How wide is the definition of a debenture?'],
    working: [{ title: 'Check the statement', text: 'The definition includes debenture stock, bonds and any other instrument evidencing a debt.' }],
    explanation: 'True. The definition in the Act expressly includes debenture stock.',
    answer: true,
    reason: 'Section 2(30) defines a debenture to include debenture stock, bonds and any other instrument of a company evidencing a debt.',
    errors: [{ value: false, mistake: 'Thought only a document titled debenture qualifies.', why: 'The definition looks at the debt, not the label.', key: true }],
  },
  {
    id: 'hw:A21:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nTapti Chemicals Ltd. may sell a building under a fixed charge in favour of its debenture holders without their consent.` },
    conventions: [],
    hints: ['What does a fixed charge do to a specific asset?'],
    working: [{ title: 'Check the statement', text: 'Assets under a fixed charge cannot be sold without the consent of the debenture holders.' }],
    explanation: 'False. A fixed charge is a mortgage on specific assets, so they cannot be sold without the consent of the debenture holders.',
    answer: false,
    reason: 'A fixed charge is a mortgage on specific assets, which cannot be sold without the consent of the debenture holders.',
    errors: [{ value: true, mistake: 'Confused a fixed charge with a floating charge.', why: 'A fixed charge attaches to a specific asset.', key: true }],
  },
  {
    id: 'hw:A21:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nDeccan Pharma Ltd. cannot issue debentures below face value, because shares may not be issued at a discount.` },
    conventions: [],
    hints: ['Does the bar on shares carry over to debentures?'],
    working: [{ title: 'Check the statement', text: 'The law sets no limit on the price at which debentures are issued.' }],
    explanation: 'False. The bar applies to shares; the law sets no limit on a discount on debentures.',
    answer: false,
    reason: 'The law sets no restriction on the price at which debentures may be issued, so they may be issued at a discount, unlike shares.',
    errors: [{ value: true, mistake: 'Carried the rule for shares over to debentures.', why: 'A debenture is a loan, not share capital.', key: true }],
  },
  {
    id: 'hw:A21:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Vindhya Steel Ltd. issued 25,000 debentures of ${r(100)} each at a premium of 4%, payable in full on application. How much did the bank receive?` },
    conventions: ['The issue was fully subscribed and all the money was received.', WHOLE_ANSWER],
    hints: ['What did each applicant pay?'],
    working: [
      { title: 'Issue price', text: `${r(100)} + ${r(4)} = ${r(104)}` },
      { title: 'Cash', text: `25,000 × ${r(104)} = ${r(2600000)}` },
    ],
    explanation: `The bank gets the issue price on each debenture: ${r(2600000)}, of which ${r(2500000)} is credited to the debentures and ${r(100000)} to the Securities Premium Account.`,
    unit: 'rupees',
    answer: 2600000,
    tolerance: 0,
    display: r(2600000),
    errors: [
      { value: 2500000, mistake: 'Used face value.', why: 'Applicants pay the premium as well.', key: true },
      { value: 100000, mistake: 'Gave the premium alone.', why: 'That is only the part credited to the Securities Premium Account.' },
      { value: 2400000, mistake: 'Treated the premium as a discount.', why: 'A premium is added to face value.' },
    ],
  },
  {
    id: 'hw:A21:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Kaveri Polymers Ltd. bought plant from Indus Builders for ${r(330000)} and settled it by issuing 11% debentures of ${r(100)} each at a premium of 10%. With how much is the Debentures Account credited?` },
    conventions: [WHOLE_ANSWER],
    hints: ['Find the number of debentures first.', 'The Debentures Account takes face value.'],
    working: [
      { title: 'Number', text: `${r(330000)} ÷ ${r(110)} = 3,000` },
      { title: 'Credit', text: `3,000 × ${r(100)} = ${r(300000)}` },
    ],
    explanation: `3,000 debentures are issued. The Debentures Account takes ${r(300000)} and the Securities Premium Account ${r(30000)}.`,
    unit: 'rupees',
    answer: 300000,
    tolerance: 0,
    display: r(300000),
    errors: [
      { value: 330000, mistake: 'Credited the amount owed.', why: 'The premium goes to the Securities Premium Account.', key: true },
      { value: 30000, mistake: 'Gave the premium.', why: 'That is the credit to the Securities Premium Account.' },
      { value: 297000, mistake: 'Took 10% off the amount owed.', why: 'The premium is 10% of face value, not of the amount owed.' },
    ],
  },
  {
    id: 'hw:A21:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c9',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `On 1 October 2026, Aravali Motors Ltd. issued 30,000 11% debentures of ${r(100)} each at a discount of 5%. What is the debenture interest expense for the year ended 31 March 2027?` },
    conventions: ['Interest is worked on the face value by complete months.', 'Tax deducted at source does not change the expense.', WHOLE_ANSWER],
    hints: ['For how many months were the debentures out?', 'Interest is on face value.'],
    working: [
      { title: 'Face value', text: `30,000 × ${r(100)} = ${r(3000000)}` },
      { title: 'Interest', text: `${r(3000000)} × 11% × 6/12 = ${r(165000)}` },
    ],
    explanation: `Six months’ interest on face value is ${r(165000)}, the full expense even though tax will be deducted from what holders receive.`,
    unit: 'rupees',
    answer: 165000,
    tolerance: 0,
    display: r(165000),
    errors: [
      { value: 330000, mistake: 'Charged a full year.', why: 'The debentures were out for six months of the year.', key: true },
      { value: 156750, mistake: 'Worked interest on the issue price.', why: 'Interest runs on face value.' },
      { value: 148500, mistake: 'Took the net of a 10% tax.', why: 'The expense is the full interest.' },
    ],
  },
  {
    id: 'hw:A21:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Thar Solar Power Ltd. took a bank loan of ${r(1200000)} and lodged 11% debentures of nominal value ${r(1500000)} with the bank as collateral security. Pass the journal entry needed.` },
    conventions: ['No entry is made for the collateral debentures; the fact is only noted under the loan.', WHOLE],
    hints: ['Which of the two events brought in money?'],
    working: [{ title: 'Record', text: `Only the loan of ${r(1200000)} is entered; the debentures are noted under it.` }],
    explanation: `The bank advanced ${r(1200000)}, so that is the entry; the debentures appear only as a note under the loan.`,
    accounts: ['Bank A/c', 'Bank Loan A/c', '11% Debentures A/c', 'Debentures Suspense A/c'],
    answer: [
      { account: 'Bank A/c', side: 'dr', amount: 1200000 },
      { account: 'Bank Loan A/c', side: 'cr', amount: 1200000 },
    ],
    narration: 'Being a bank loan taken, secured collaterally by debentures.',
    errors: [
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 1500000 },
          { account: 'Bank Loan A/c', side: 'cr', amount: 1500000 },
        ],
        mistake: 'Used the nominal value of the debentures.',
        why: 'The loan is the money advanced, not the security lodged.',
        key: true,
      },
      {
        value: [
          { account: 'Debentures Suspense A/c', side: 'dr', amount: 1500000 },
          { account: '11% Debentures A/c', side: 'cr', amount: 1500000 },
        ],
        mistake: 'Used the suspense method.',
        why: 'The question says no entry is made for the collateral debentures.',
      },
    ],
  },
  {
    id: 'hw:A21:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Sahyadri Cements Ltd. offered 40,000 debentures of ${r(100)} each at ${r(95)}, payable in full on application. Applications came in for 46,000 debentures with the full price, and those for 6,000 were rejected. Pass the journal entry for the refund.` },
    conventions: ['All money is received and paid through the bank.', WHOLE],
    hints: ['What did the rejected applicants pay per debenture?'],
    working: [{ title: 'Refund', text: `6,000 × ${r(95)} = ${r(570000)}` }],
    explanation: `The rejected applicants get back the ${r(95)} they paid on each debenture, ${r(570000)} in all, which reduces the Debenture Application Account.`,
    accounts: ['Debenture Application A/c', 'Bank A/c', 'Discount on Issue of Debentures A/c', 'Debenture Allotment A/c'],
    answer: [
      { account: 'Debenture Application A/c', side: 'dr', amount: 570000 },
      { account: 'Bank A/c', side: 'cr', amount: 570000 },
    ],
    narration: 'Being application money on 6,000 debentures refunded.',
    errors: [
      {
        value: [
          { account: 'Debenture Application A/c', side: 'dr', amount: 600000 },
          { account: 'Bank A/c', side: 'cr', amount: 600000 },
        ],
        mistake: 'Refunded at face value.',
        why: `Applicants paid ${r(95)}, not ${r(100)}.`,
        key: true,
      },
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 570000 },
          { account: 'Debenture Application A/c', side: 'cr', amount: 570000 },
        ],
        mistake: 'Reversed the entry.',
        why: 'Money is leaving the bank.',
      },
    ],
  },
  {
    id: 'hw:A21:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Nilgiri Textiles Ltd. has a loss on issue of debentures of ${r(240000)}. The debentures are all repayable together after 4 years. Pass the journal entry for the write-off at the end of the first year.` },
    conventions: ['The loss is written off in equal amounts over the life of the debentures, by charging the Profit and Loss Account.', WHOLE],
    hints: ['One year’s share is a quarter of the loss.'],
    working: [{ title: 'One year', text: `${r(240000)} ÷ 4 = ${r(60000)}` }],
    explanation: `${r(60000)} is charged to the Profit and Loss Account and ${r(180000)} stays in the loss account.`,
    accounts: ['Profit and Loss A/c', 'Loss on Issue of Debentures A/c', 'Premium on Redemption of Debentures A/c', 'Bank A/c'],
    answer: [
      { account: 'Profit and Loss A/c', side: 'dr', amount: 60000 },
      { account: 'Loss on Issue of Debentures A/c', side: 'cr', amount: 60000 },
    ],
    narration: 'Being loss on issue of debentures written off.',
    errors: [
      {
        value: [
          { account: 'Profit and Loss A/c', side: 'dr', amount: 240000 },
          { account: 'Loss on Issue of Debentures A/c', side: 'cr', amount: 240000 },
        ],
        mistake: 'Wrote off the whole loss.',
        why: 'It is spread over the four years.',
        key: true,
      },
      {
        value: [
          { account: 'Premium on Redemption of Debentures A/c', side: 'dr', amount: 60000 },
          { account: 'Loss on Issue of Debentures A/c', side: 'cr', amount: 60000 },
        ],
        mistake: 'Set the loss against the redemption premium.',
        why: 'That premium is a liability that stays until redemption.',
      },
    ],
  },
  {
    id: 'hw:A21:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'long',
    difficulty: 'medium',
    marks: 5,
    prompt: { text: 'Explain how the terms of issue and the terms of redemption decide the journal entry on the allotment of debentures.' },
    conventions: [],
    hints: ['Take the issue terms first, then the redemption terms.', 'Say what happens to each premium and each discount.'],
    working: [{ title: 'Plan the answer', text: 'One point each: face value, issue premium, issue discount, redemption premium, redemption discount.' }],
    explanation: 'Face value always goes to the Debentures Account; issue terms decide the premium or discount; a redemption premium is provided for at once; a redemption discount is left out.',
    steps: [
      { text: 'Face value: the Debentures Account is credited with face value in every case.', marks: 1 },
      { text: 'Issue at a premium: the extra received is credited to the Securities Premium Account.', marks: 1 },
      { text: 'Issue at a discount: the shortfall is debited to the Discount on Issue of Debentures Account, or to the Loss on Issue of Debentures Account if the two are combined.', marks: 1 },
      { text: 'Redemption at a premium: debit the Loss on Issue of Debentures Account and credit the Premium on Redemption of Debentures Account at allotment, on the ground of prudence.', marks: 1 },
      { text: 'Redemption at a discount: no gain is recorded at issue, so the entry is the same as for redemption at par.', marks: 1 },
    ],
  },
  {
    id: 'hw:A21:11',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Narmada Cables Ltd. issued 12,000 10% debentures of ${r(100)} each at par, payable ${r(40)} on application, ${r(40)} on allotment and ${r(20)} on a first and final call. Pass the journal entry for the call money falling due.` },
    conventions: ['Call money is recorded through a Debenture Calls Account.', WHOLE],
    hints: ['How much falls due on the call, per debenture?', 'The money has not been received yet.'],
    working: [{ title: 'Call', text: `12,000 × ${r(20)} = ${r(240000)}` }],
    explanation: `The call brings the Debentures Account up to full face value, so ${r(240000)} is debited to the Debenture Calls Account and credited to the debentures.`,
    accounts: ['Debenture Calls A/c', '10% Debentures A/c', 'Debenture Allotment A/c', 'Bank A/c'],
    answer: [
      { account: 'Debenture Calls A/c', side: 'dr', amount: 240000 },
      { account: '10% Debentures A/c', side: 'cr', amount: 240000 },
    ],
    narration: 'Being first and final call money due.',
    errors: [
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 240000 },
          { account: 'Debenture Calls A/c', side: 'cr', amount: 240000 },
        ],
        mistake: 'Recorded the receipt instead of the amount falling due.',
        why: 'The question asks for the money falling due; the receipt is a separate entry.',
        key: true,
      },
      {
        value: [
          { account: 'Debenture Allotment A/c', side: 'dr', amount: 240000 },
          { account: '10% Debentures A/c', side: 'cr', amount: 240000 },
        ],
        mistake: 'Used the Allotment Account.',
        why: 'Money due on a call goes through the Debenture Calls Account.',
      },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: borrowing through debentures'),
  cardsLevel(T, 2, 'Cards: kinds, issue terms, write-off and interest'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 8, 0.8, { kinds: ['tf'], difficulty: ['easy'], handwrittenIds: hw(1, 2) }),
  questionLevel(T, 4, 'practice', 'First entries and figures', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'], handwrittenIds: hw(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hw(3, 11) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The terms of issue and redemption', 8, 0.7, {
    templateIds: ['A21.num-loss-combined', 'A21.num-excess-refund', 'A21.num-true-rate', 'A21.entry-case-par-premium', 'A21.entry-case-premium-premium', 'A21.entry-instalment-allotment'],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 7, 'medium', 'Collateral, vendors and interest', 8, 0.7, {
    templateIds: ['A21.entry-collateral', 'A21.entry-vendor', 'A21.entry-interest-paid', 'A21.num-interest-net', 'A21.format-holders-account'],
    handwrittenIds: hw(5, 6, 7, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'entry', 'format'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'numeric', 'entry', 'format', 'set', 'long'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hw(10) }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, { templateIds: ['A21.set-six-cases', 'A21.set-first-year', 'A21.long-debentures-vs-shares'] }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Debenture', definition: 'An instrument of a company evidencing a debt, whether or not it creates a charge on the company’s assets; it includes debenture stock and bonds.' },
  { term: 'Coupon rate', definition: 'The stated rate of interest on a debenture, worked on its face value.' },
  { term: 'Charge', definition: 'A right of lenders over assets of the company, securing payment of what they are owed.' },
  { term: 'Fixed charge', definition: 'A mortgage on specific assets, which cannot be sold without the consent of the debenture holders.' },
  { term: 'Floating charge', definition: 'A charge that generally covers all the assets of the company, including future ones.' },
  { term: 'Naked debenture', definition: 'An unsecured debenture, resting only on the company’s promise to pay.' },
  { term: 'Perpetual debenture', definition: 'An irredeemable debenture, not repayable during the life of the company.' },
  { term: 'Bearer debenture', definition: 'A debenture transferable by delivery, with no record of holders kept by the company.' },
  { term: 'Discount on Issue of Debentures', definition: 'The amount by which face value exceeds the issue price; written off over the life of the debentures.' },
  { term: 'Loss on Issue of Debentures', definition: 'The cost recognised at issue for a premium payable on redemption, and for any discount combined with it.' },
  { term: 'Premium on Redemption of Debentures', definition: 'A liability for the amount payable above face value on redemption, carried until the debentures are redeemed.' },
  { term: 'Collateral security', definition: 'Secondary or supporting security for a loan, which the lender can realise if the loan is not repaid when due.' },
  { term: 'Debentures Suspense Account', definition: 'The account debited when collateral debentures are recorded in the books; shown under Other Non-current Assets.' },
  { term: 'Tax deducted at source', definition: 'Tax the company holds back from interest and remits to the tax authorities on the holders’ behalf.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U11',
    unitTitle: 'Company Accounts',
    title: 'Issue of debentures',
    summary:
      'What debentures are and how they differ from shares, their kinds, issue at par, a premium or a discount, the six terms of issue and redemption, collateral security, issue to vendors, writing off discount and loss, and interest with tax deducted at source.',
    order: 21,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
