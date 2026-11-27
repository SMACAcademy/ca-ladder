/**
 * A20 Company accounts: introduction; issue, forfeiture and re-issue of shares: the topic pack
 * (concepts, lesson, cards, hand-written questions, ladder and glossary). Treatment follows the
 * Companies Act, 2013 and Schedule III as taught at Foundation: no issue of shares at a discount (bar the
 * narrow statutory exceptions such as sweat equity), and a discount on re-issue never more than the
 * amount forfeited on those shares.
 */
import { fact, factEntry } from '@/content/facts';
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A20';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';

/** Table F interest ceilings in force on the lesson date, with the dates they took effect. */
const ON = '2026-04-01';
const ARREARS = fact('tableFCallsInArrearsMaxPct', ON);
const ADVANCE = fact('tableFCallsInAdvanceMaxPct', ON);
const FROM = (() => {
  const [y, m, d] = factEntry('tableFCallsInArrearsMaxPct', ON).from.split('-').map(Number) as [number, number, number];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
})();

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'What a company is, and its kinds', oneLiner: 'A company is a separate legal person with perpetual succession and limited liability; it may be private, public or a one person company.', links: ['c2'] },
  { id: 'c2', title: 'Share capital and its kinds', oneLiner: 'Authorised, issued, subscribed, called-up and paid-up capital each narrow the one before; shares are equity or preference.', links: ['c1', 'c9'] },
  { id: 'c3', title: 'Issue of shares at par and at a premium', oneLiner: 'Money comes in on application, allotment and calls; share capital takes face value and any premium goes to the Securities Premium Account.', links: ['c2', 'c4', 'c5'] },
  { id: 'c4', title: 'Calls in arrears and calls in advance', oneLiner: 'An unpaid call is money owed to the company; money paid before a call is a liability until the call is made; interest runs on both.', links: ['c3', 'c9'] },
  { id: 'c5', title: 'Over-subscription and pro-rata allotment', oneLiner: 'When more shares are applied for than offered, some applications are rejected and refunded and the rest get shares in proportion, their excess money going towards allotment.', links: ['c3', 'c6'] },
  { id: 'c6', title: 'Forfeiture of shares', oneLiner: 'Shares are cancelled for non-payment: share capital is debited with the amount called up and the money already received is kept in the Share Forfeiture Account.', links: ['c4', 'c7'] },
  { id: 'c7', title: 'Re-issue of forfeited shares and capital reserve', oneLiner: 'Forfeited shares may be re-issued at a discount no larger than the amount forfeited on them; what is left on re-issued shares is capital reserve.', links: ['c6', 'c9'] },
  { id: 'c8', title: 'Issue of shares for consideration other than cash', oneLiner: 'Shares issued to a vendor settle what the company owes for assets, so the vendor’s account is debited instead of the bank.', links: ['c3'] },
  { id: 'c9', title: 'Share capital in the balance sheet', oneLiner: 'The share capital note shows subscribed and called-up capital less calls unpaid plus forfeited shares; premium and capital reserve are reserves.', links: ['c2', 'c4', 'c7'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A20:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Sahyadri Cements Ltd. forfeits 300 equity shares of ${r(10)} each held by Arvind Bhatt, who paid ${r(3)} on application and ${r(3)} on allotment but did not pay the first and final call of ${r(4)}. The shares were issued at par. How much is credited to the Share Forfeiture Account?`,
    },
    conventions: ['The call had been made before the forfeiture.', WHOLE_ANSWER],
    hints: ['The forfeiture account keeps what was actually received.', 'Add the instalments Arvind Bhatt paid on each share.'],
    working: [
      { title: 'Paid per share', text: `${r(3)} + ${r(3)} = ${r(6)}` },
      { title: 'Amount forfeited', text: `300 × ${r(6)} = ${r(1800)}` },
    ],
    explanation: `Arvind Bhatt paid ${r(6)} a share, so ${r(1800)} is credited to the Share Forfeiture Account. Share capital is debited with ${r(3000)}, the amount called up, and the unpaid call of ${r(1200)} is cancelled.`,
    unit: 'rupees',
    answer: 1800,
    tolerance: 0,
    display: r(1800),
    errors: [
      { value: 3000, mistake: 'Credited the called-up value of the shares.', why: 'Share capital is debited with the called-up value; the forfeiture account keeps only the money received.', key: true },
      { value: 1200, mistake: 'Credited the unpaid call.', why: 'The unpaid call is cancelled through the call account; it was never received.' },
      { value: 900, mistake: 'Counted only the application money.', why: 'The allotment money was paid too, and it is forfeited with the rest.' },
    ],
  },
  {
    id: 'lesson:A20:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nSahyadri Cements Ltd. may re-issue Arvind Bhatt’s 300 forfeited shares as fully paid at ${r(3)} each, because the shares have been forfeited.`,
    },
    conventions: [`${r(6)} a share was forfeited on these shares of ${r(10)} each.`],
    hints: ['What is the largest discount the company may allow on each share?', 'Compare the discount with the amount forfeited per share.'],
    working: [{ title: 'Check the discount', text: `A price of ${r(3)} means a discount of ${r(7)} a share, but only ${r(6)} a share was forfeited.` }],
    explanation: `False. The discount on re-issue may not exceed the amount forfeited on those shares, ${r(6)} a share, so the lowest price as fully paid is ${r(4)}.`,
    answer: false,
    reason: `The discount on re-issue may not be more than the amount forfeited on each share; here that is ${r(6)}, so the shares cannot be re-issued as fully paid below ${r(4)} each.`,
    errors: [
      { value: true, mistake: 'Thought forfeited shares can be re-issued at any price.', why: 'The discount on re-issue is limited to the money already forfeited on those shares.', key: true },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Sahyadri Cements Ltd. raises money**',
      `Sahyadri Cements Ltd. wants to build a new kiln and needs fresh capital. No single owner can supply it, so the company invites the public to buy its equity shares. Each share has a face value of ${r(10)}, but because the company is doing well, investors are asked to pay ${r(12)} a share: the extra ${r(2)} is a premium.`,
      '',
      `Investors do not pay everything at once. They send ${r(3)} a share with their application, ${r(5)} (including the premium) when shares are allotted to them, and the last ${r(4)} when the company makes a call. More people apply than there are shares, so some applications are turned down and the rest get fewer shares than they asked for.`,
      '',
      'One investor never pays after applying. Months later the board cancels that investor’s shares and keeps the money already paid. Then it sells the same shares to someone else, a little below face value. Every one of these steps needs its own journal entry, and that is what this topic teaches.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why so many separate accounts?**',
      'A company is a person in law, separate from the people who own its shares. It has to show exactly how much share capital its members have put in and how much they still owe, because creditors rely on that capital.',
      'So each instalment gets its own account (application, allotment, each call) until it is paid, share capital is always kept at face value, and any premium is kept apart in the Securities Premium Account, whose uses the Companies Act, 2013 restricts. A company may not issue shares below face value; the Act allows only narrow exceptions, such as sweat equity shares.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Kinds of capital**: authorised (the ceiling in the memorandum) ≥ issued ≥ subscribed ≥ called-up ≥ paid-up. Paid-up capital is called-up capital less calls unpaid.',
      '• **Each instalment**: when it falls due, debit its account and credit share capital (and the Securities Premium Account with any premium); when cash comes in, debit the bank and credit the instalment account.',
      `• **Calls in arrears** are amounts not paid; they are deducted from called-up capital. **Calls in advance** are amounts paid before a call is made; they are a liability until the call. Under Table F, interest on calls in arrears may be charged at up to ${ARREARS}% a year and interest on calls in advance paid at up to ${ADVANCE}% a year (rates in force from ${FROM}).`,
      '• **Pro-rata allotment**: rejected applicants get all their money back; the excess money of applicants allotted fewer shares goes towards the allotment money they owe, and only a surplus beyond that is refunded.',
      '• **Forfeiture**: debit share capital with the amount called up on the shares, debit the Securities Premium Account only with premium that was due but never received, credit each unpaid instalment, and credit the money received to the Share Forfeiture Account.',
      '• **Re-issue**: credit share capital with the paid-up value given; any discount is debited to the Share Forfeiture Account and may not exceed the amount forfeited on those shares. What is left on the re-issued shares is a capital profit, transferred to Capital Reserve.',
      '• **Shares to a vendor**: debit the vendor’s account and credit share capital and the Securities Premium Account; no cash passes.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `Sahyadri Cements Ltd.: 1,00,000 equity shares of ${r(10)} each issued at ${r(12)}`,
      head: ['Event', 'Debit', 'Credit', 'Amount'],
      rows: [
        ['Application money received on 1,50,000 shares', 'Bank', 'Equity Share Application', r(450000)],
        ['Applications for 10,000 shares rejected and refunded', 'Equity Share Application', 'Bank', r(30000)],
        ['Application money on shares allotted', 'Equity Share Application', 'Equity Share Capital', r(300000)],
        ['Excess of pro-rata applicants kept towards allotment', 'Equity Share Application', 'Equity Share Allotment', r(120000)],
        ['Allotment money due (₹ 3 capital + ₹ 2 premium)', 'Equity Share Allotment', 'Equity Share Capital ₹ 3,00,000; Securities Premium ₹ 2,00,000', r(500000)],
        ['First and final call due', 'Equity Share First and Final Call', 'Equity Share Capital', r(400000)],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: forfeiture and re-issue',
    steps: [
      {
        title: 'The facts',
        md: `Kiran Desai applied for 700 shares of Sahyadri Cements Ltd. and was allotted 500 (the pro-rata ratio was 7 to 5). Kiran paid the application money of ${r(3)} a share on 700 shares and nothing more. After the call, the 500 shares were forfeited, and later re-issued to Meera Joshi at ${r(8)} each as fully paid.`,
      },
      { title: 'Amount forfeited', md: `All the application money is forfeited, including the excess on the 200 shares not allotted, because it had been kept towards allotment: 700 × ${r(3)} = ${r(2100)}, which is ${r(4.2, { paise: true })} a share.` },
      {
        title: 'Forfeiture entry',
        md: `Debit Equity Share Capital ${r(5000)} (500 × ${r(10)}) and Securities Premium ${r(1000)} (500 × ${r(2)}, never received). Credit Equity Share Allotment ${r(1900)} (${r(2500)} due less ${r(600)} excess already kept), Equity Share First and Final Call ${r(2000)} and Share Forfeiture ${r(2100)}.`,
      },
      { title: 'Re-issue entry', md: `Debit Bank ${r(4000)} (500 × ${r(8)}) and Share Forfeiture ${r(1000)} (the discount of ${r(2)} a share, within the ${r(4.2, { paise: true })} forfeited). Credit Equity Share Capital ${r(5000)}.` },
      { title: 'Capital reserve', md: `${r(2100)} − ${r(1000)} = ${r(1100)} is left in the Share Forfeiture Account on shares that have all been re-issued, so it is transferred to Capital Reserve.` },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: [
      '**Why the forfeited money becomes capital reserve, not profit**',
      'The money kept from Kiran Desai came from a dealing in the company’s own shares, not from selling cement. It is a capital profit, so it goes to Capital Reserve under Reserves and Surplus and never through the Statement of Profit and Loss.',
      'Until the shares are re-issued, the forfeited money is shown with share capital in the share capital note, because it is part of what members have paid in. The discount limit protects capital: after a re-issue, the company has received at least the full face value of each share, once from the old holder and once from the new.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A20.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Main features of a company', 'A company is a separate legal entity, so it owns property and sues in its own name; it has perpetual succession, so it outlives any member; members of a company limited by shares are liable only for any amount unpaid on their shares; shares are transferable; and it is managed by a board of directors.', `A member holding 1,000 shares of ${r(10)} each with ${r(2)} a share unpaid can be asked for at most ${r(2000)} towards the company’s debts.`, 'Treating a company like a partnership, where the death of a member or personal liability for debts would follow.'),
  card(2, 'c1', 'Private, public and one person companies', 'A private company restricts the transfer of its shares and may not invite the public to subscribe for its securities. A public company is any company that is not private, and its shares are freely transferable. A one person company has a single member.', `A public company may invite the public to subscribe for shares worth ${r(5000000)}; a private company may not make that invitation at all.`, 'Thinking a private company can raise money from the general public.'),
  card(3, 'c2', 'The kinds of share capital, largest first', 'Authorised capital is the ceiling in the memorandum; issued capital is the part offered; subscribed capital the part taken up; called-up capital the part asked for so far; paid-up capital is called-up capital less calls unpaid. Reserve capital is uncalled capital that can be called only on winding up.', `Subscribed 50,000 shares of ${r(10)}, ${r(8)} called up, ${r(2000)} unpaid: called-up ${r(400000)}, paid-up ${r(398000)}.`, 'Adding authorised capital into the balance-sheet total, or forgetting to deduct calls unpaid.'),
  card(4, 'c2', 'Equity shares and preference shares', 'Preference shares carry a preferential right to dividend, usually at a fixed rate, and to repayment of capital on winding up; their voting rights are limited. Equity shares take the dividend the board declares after preference dividend and carry full voting rights.', `With profits of ${r(300000)} and a preference dividend of ${r(80000)}, the preference shareholders are paid first and equity shareholders share what the board declares from the rest.`, 'Thinking preference shareholders vote on every resolution, or that equity dividend is fixed.'),
  card(5, 'c3', 'Issue at a premium: the allotment entry', 'When allotment money including the premium falls due, debit the Equity Share Allotment Account with the full amount and credit Equity Share Capital with the capital part and the Securities Premium Account with the premium. Share capital always stands at face value.', `20,000 shares, ${r(5)} due on allotment including ${r(2)} premium: debit Allotment ${r(100000)}; credit Share Capital ${r(60000)} and Securities Premium ${r(40000)}.`, 'Crediting the whole allotment money, premium included, to share capital.'),
  card(6, 'c3', 'Securities premium: what it may be used for, and no discount issue', 'Under Section 52 the premium may be used only to issue fully paid bonus shares, write off preliminary expenses, write off the expenses or commission of an issue of securities, provide for premium on redemption of preference shares or debentures, and buy back the company’s own shares. Shares may not be issued below face value, apart from narrow exceptions such as sweat equity shares.', `A balance of ${r(250000)} in the Securities Premium Account may meet issue expenses of ${r(40000)}, but may not pay a dividend.`, 'Treating securities premium as a free reserve that can pay dividends or absorb trading losses.'),
  card(7, 'c4', 'Calls in arrears', `An unpaid call is either left in the call account or moved to a Calls-in-Arrears Account; either way it is deducted from called-up capital in the share capital note. Under Table F the company may charge interest on it at up to ${ARREARS}% a year (in force from ${FROM}); that interest is income.`, `600 shares fail to pay a call of ${r(4)} for 5 months: arrears ${r(2400)}; interest at ${ARREARS}% = ${r((2400 * ARREARS * 5) / 1200)}.`, 'Adding calls in arrears to share capital, or showing them as trade receivables.'),
  card(8, 'c4', 'Calls in advance', `Money received for a call not yet made is credited to a Calls in Advance Account, a liability shown under Other Current Liabilities. When the call is made, debit Calls in Advance and credit the call account. Under Table F, interest on it may be paid at up to ${ADVANCE}% a year (in force from ${FROM}); that interest is an expense.`, `500 shares pay a final call of ${r(3)} four months early: advance ${r(1500)}; interest at ${ADVANCE}% = ${r((1500 * ADVANCE * 4) / 1200)}.`, 'Crediting money received early straight to the call account or to share capital.'),
  card(9, 'c5', 'Pro-rata allotment', 'Shares allotted = shares applied for × shares offered ÷ shares applied for by the pro-rata group. Rejected applicants are refunded in full; the excess application money of pro-rata applicants is first adjusted towards the allotment money they owe, and only a surplus beyond it is refunded.', `Applied 1,500, allotted 1,000; application ${r(3)}, allotment ${r(5)}: excess ${r(1500)} reduces allotment due of ${r(5000)} to ${r(3500)}.`, 'Refunding all the excess application money instead of adjusting it towards allotment.'),
  card(10, 'c6', 'The forfeiture entry', 'Debit share capital with the amount called up on the forfeited shares; credit each unpaid allotment or call account (or Calls in Arrears); credit the amount received to the Share Forfeiture Account. The member loses both the shares and the money paid.', `200 shares of ${r(10)}, fully called, ${r(6)} paid: debit Share Capital ${r(2000)}; credit Call ${r(800)} and Share Forfeiture ${r(1200)}.`, 'Debiting share capital only with the amount received, or refunding the money paid.'),
  card(11, 'c6', 'Forfeiture when shares were issued at a premium', 'If the premium was received, it stays in the Securities Premium Account and is not touched. If the premium was due but never received, debit the Securities Premium Account with it on forfeiture. Only money received towards capital is forfeited.', `100 shares at a premium of ${r(2)}; allotment of ${r(5)} (premium included) unpaid: debit Share Capital ${r(1000)} and Securities Premium ${r(200)}.`, 'Reversing a premium that had already been received.'),
  card(12, 'c7', 'Re-issue of forfeited shares', 'Credit share capital with the paid-up value given to the new holder. A discount on re-issue is debited to the Share Forfeiture Account and may not exceed the amount forfeited on those shares; a price above face value gives a premium.', `Shares of ${r(10)} with ${r(6)} forfeited each can be re-issued as fully paid at ${r(4)} or more; at ${r(7)} the discount is ${r(3)}.`, 'Allowing a discount larger than the amount forfeited per share.'),
  card(13, 'c7', 'Capital reserve on re-issue', 'After a re-issue, the forfeited amount on the re-issued shares, less the discount allowed on them, is a capital profit transferred to Capital Reserve. The amount on shares not yet re-issued stays in the Share Forfeiture Account.', `400 shares forfeited at ${r(6)} each; 300 re-issued at a discount of ${r(2)}: capital reserve 300 × (${r(6)} − ${r(2)}) = ${r(1200)}.`, 'Transferring the whole Share Forfeiture balance, including shares not yet re-issued.'),
  card(14, 'c8', 'Shares issued to a vendor', 'When shares settle a purchase, number of shares = amount settled in shares ÷ issue price. Debit the vendor’s account; credit share capital with face value and the Securities Premium Account with any premium. No cash passes.', `Price ${r(360000)} settled in shares of ${r(10)} at ${r(12)}: 30,000 shares; credit Share Capital ${r(300000)} and Securities Premium ${r(60000)}.`, 'Dividing by face value instead of issue price, or debiting the bank.'),
  card(15, 'c9', 'The share capital note under Schedule III', 'Show authorised and issued capital for information, then subscribed and called-up capital, less calls unpaid, plus forfeited shares (the amount originally paid up on shares not re-issued). Calls in advance go under Other Current Liabilities; securities premium and capital reserve under Reserves and Surplus.', `Called-up ${r(800000)}, calls unpaid ${r(4000)}, forfeited shares ${r(1500)}: share capital ${r(797500)}.`, 'Putting calls in advance or securities premium inside share capital.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A20:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIf the assets of Indus Paints Ltd., a company limited by shares, fall short of its debts, Meghna Sethi, who holds fully paid shares in it, can be made to pay the shortfall from personal savings.` },
    conventions: [],
    hints: ['What does limited liability limit?', 'Is anything unpaid on Meghna Sethi’s shares?'],
    working: [{ title: 'Check the statement', text: 'A member’s liability is limited to any amount unpaid on the shares held. The shares are fully paid, so nothing more can be asked for.' }],
    explanation: 'False. In a company limited by shares, a member is liable only for any amount unpaid on the shares; fully paid shares carry no further liability.',
    answer: false,
    reason: 'In a company limited by shares, a member’s liability is limited to any amount unpaid on the shares held, and Meghna Sethi’s shares are fully paid.',
    errors: [{ value: true, mistake: 'Treated a shareholder like a partner with unlimited liability.', why: 'The company is a separate legal person; its debts are its own, and members risk only what is unpaid on their shares.', key: true }],
  },
  {
    id: 'hw:A20:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Godavari Sugar Ltd. re-issues forfeited shares, the board may allow any discount it thinks fit, since the shares were already paid for once.` },
    conventions: [],
    hints: ['Where does the discount on re-issue come from?', 'What is the most it can be?'],
    working: [{ title: 'Check the statement', text: 'The discount is met from the Share Forfeiture Account, so it may not exceed the amount forfeited on the shares re-issued.' }],
    explanation: 'False. The discount on re-issue may not exceed the amount forfeited on those shares.',
    answer: false,
    reason: 'The discount on re-issue is met from the amount forfeited on those shares, so it may not exceed that amount.',
    errors: [{ value: true, mistake: 'Thought forfeited shares can be re-issued at any price.', why: 'A larger discount would leave the company with less than face value for the shares, which amounts to an issue at a discount.', key: true }],
  },
  {
    id: 'hw:A20:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Konark Paper Mills Ltd. issues shares to a vendor in payment for a machine, the entry for the issue of shares has no debit to the Bank Account.` },
    conventions: [],
    hints: ['Does any cash change hands?', 'Which account is closed by the issue of shares?'],
    working: [{ title: 'Check the statement', text: 'The shares settle what is owed to the vendor, so the vendor’s account is debited; no cash is received.' }],
    explanation: 'True. Shares issued for a consideration other than cash settle the vendor’s account; the Bank Account is not touched.',
    answer: true,
    reason: 'Shares issued for a consideration other than cash are recorded by debiting the vendor’s account and crediting share capital and any premium; no cash is received.',
    errors: [{ value: false, mistake: 'Thought every issue of shares brings cash in.', why: 'Here the consideration is the machine already received, so the shares settle a debt instead.', key: true }],
  },
  {
    id: 'hw:A20:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Sunrise Foods Ltd. has authorised capital of 5,00,000 equity shares of ${r(10)} each. It issued 3,00,000 shares, of which 2,80,000 were subscribed. ${r(8)} a share has been called up, and calls of ${r(6000)} are unpaid. What is its called-up capital?`,
    },
    conventions: ['No shares have been forfeited.'],
    hints: ['Called-up capital counts subscribed shares at the amount called so far.', 'Calls unpaid affect paid-up capital, not called-up capital.'],
    working: [{ title: 'Called-up capital', text: `2,80,000 × ${r(8)} = ${r(2240000)}` }],
    explanation: `Called-up capital is subscribed shares × amount called: 2,80,000 × ${r(8)} = ${r(2240000)}.`,
    options: [
      { id: 'a', text: r(2800000) },
      { id: 'b', text: r(2240000) },
      { id: 'c', text: r(2234000) },
      { id: 'd', text: r(2400000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took subscribed capital at full face value.', why: `Only ${r(8)} a share has been called up so far.`, key: true },
      { value: 'c', mistake: 'Deducted the calls unpaid.', why: 'That gives paid-up capital; called-up capital is before deducting calls unpaid.' },
      { value: 'd', mistake: 'Used the issued shares.', why: 'Only subscribed shares can be called up.' },
    ],
  },
  {
    id: 'hw:A20:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Thar Solar Power Ltd. pays interest to shareholders who paid the final call before it was made. How is this interest treated?' },
    conventions: [],
    hints: ['Who is paying whom?', 'Is the interest a cost of the company or a share of its profit?'],
    working: [{ title: 'Classify', text: 'The company pays for the early use of shareholders’ money, so the interest is an expense.' }],
    explanation: 'Interest on calls in advance is an expense of the company, debited to the Statement of Profit and Loss.',
    options: [
      { id: 'a', text: 'As income of the company' },
      { id: 'b', text: 'As an expense debited to the Statement of Profit and Loss' },
      { id: 'c', text: 'As an addition to share capital' },
      { id: 'd', text: 'As a deduction from the Securities Premium Account' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Confused calls in advance with calls in arrears.', why: 'Interest on calls in arrears is income; interest the company pays on calls in advance is an expense.', key: true },
      { value: 'c', mistake: 'Treated the interest as capital.', why: 'Share capital records only called-up amounts at face value.' },
      { value: 'd', mistake: 'Charged the interest to securities premium.', why: 'Securities premium may be used only for the purposes Section 52 lists; paying interest is not one.' },
    ],
  },
  {
    id: 'hw:A20:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'After re-issuing all its forfeited shares, Narmada Fertilisers Ltd. has a credit balance left in the Share Forfeiture Account. Where is it transferred?' },
    conventions: [],
    hints: ['Is the gain from trading or from a dealing in the company’s own shares?'],
    working: [{ title: 'Classify', text: 'The balance is a capital profit on re-issued shares.' }],
    explanation: 'The balance on re-issued shares is a capital profit and is transferred to Capital Reserve.',
    options: [
      { id: 'a', text: 'Capital Reserve' },
      { id: 'b', text: 'Securities Premium Account' },
      { id: 'c', text: 'General Reserve' },
      { id: 'd', text: 'Statement of Profit and Loss' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Credited Securities Premium.', why: 'Securities premium comes from issuing shares above face value; the forfeiture balance is a capital profit for Capital Reserve.', key: true },
      { value: 'c', mistake: 'Credited General Reserve.', why: 'General Reserve is built from revenue profits; this is a capital profit.' },
      { value: 'd', mistake: 'Treated it as income of the year.', why: 'It arises from a dealing in share capital, not from operations.' },
    ],
  },
  {
    id: 'hw:A20:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Aravali Motors Ltd. issued 30,000 equity shares of ${r(10)} each at ${r(12)}, payable ${r(3)} on application, ${r(5)} on allotment (including the premium of ${r(2)}) and ${r(4)} on the first and final call. All the shares were allotted. How much is credited to Equity Share Capital when the allotment money falls due?`,
    },
    conventions: [WHOLE_ANSWER],
    hints: ['Split the allotment money into its capital part and its premium.', 'Only the capital part goes to share capital.'],
    working: [
      { title: 'Capital part per share', text: `${r(5)} − ${r(2)} = ${r(3)}` },
      { title: 'Credited to share capital', text: `30,000 × ${r(3)} = ${r(90000)}` },
    ],
    explanation: `Of the ${r(5)} due on allotment, ${r(2)} is premium, so share capital is credited with 30,000 × ${r(3)} = ${r(90000)} and the Securities Premium Account with ${r(60000)}.`,
    unit: 'rupees',
    answer: 90000,
    tolerance: 0,
    display: r(90000),
    errors: [
      { value: 150000, mistake: 'Credited the premium to share capital as well.', why: 'The premium goes to the Securities Premium Account; share capital takes face value only.', key: true },
      { value: 60000, mistake: 'Gave the premium.', why: 'That is the credit to the Securities Premium Account.' },
      { value: 180000, mistake: 'Added the application money.', why: 'Application money was credited to share capital in an earlier entry.' },
    ],
  },
  {
    id: 'hw:A20:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Brahmaputra Tea Estates Ltd. offered 50,000 equity shares of ${r(10)} each at par, payable ${r(3)} on application, ${r(4)} on allotment and ${r(3)} on the first and final call. Applications were received for 80,000 shares and every applicant was allotted shares pro rata. Ishaan Ghosh applied for 1,600 shares. How much did Ishaan Ghosh pay on allotment?`,
    },
    conventions: ['Excess application money is adjusted towards the allotment money due; any surplus is refunded.', WHOLE_ANSWER],
    hints: ['Find the shares allotted first.', 'Application money on the shares not allotted counts towards allotment.'],
    working: [
      { title: 'Shares allotted', text: '1,600 × 50,000 ÷ 80,000 = 1,000' },
      { title: 'Allotment due', text: `1,000 × ${r(4)} = ${r(4000)}` },
      { title: 'Excess application money', text: `600 × ${r(3)} = ${r(1800)}` },
      { title: 'Paid on allotment', text: `${r(4000)} − ${r(1800)} = ${r(2200)}` },
    ],
    explanation: `Ishaan Ghosh was allotted 1,000 shares and owed ${r(4000)} on allotment, less ${r(1800)} of excess application money already held, so ${r(2200)} was paid.`,
    unit: 'rupees',
    answer: 2200,
    tolerance: 0,
    display: r(2200),
    errors: [
      { value: 4000, mistake: 'Did not adjust the excess application money.', why: 'The money paid on the 600 shares not allotted is kept and used towards allotment.', key: true },
      { value: 6400, mistake: 'Charged allotment money on every share applied for.', why: 'Allotment money is due only on the 1,000 shares allotted.' },
      { value: 1800, mistake: 'Gave the excess application money.', why: 'That is the amount adjusted, not the amount paid.' },
    ],
  },
  {
    id: 'hw:A20:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `Vindhya Steel Ltd. forfeited 400 equity shares of ${r(10)} each, issued at par, held by Lata Menon. Lata Menon paid ${r(2)} on application and ${r(3)} on allotment but did not pay the first call of ${r(3)} or the final call of ${r(2)}. Pass the journal entry for the forfeiture.`,
    },
    conventions: ['Both calls had been made before the forfeiture.', 'No Calls-in-Arrears Account is kept.', WHOLE],
    hints: ['Debit share capital with the amount called up.', 'Cancel each unpaid call and keep the money received.'],
    working: [
      { title: 'Share capital', text: `400 × ${r(10)} = ${r(4000)}` },
      { title: 'Unpaid calls', text: `First call 400 × ${r(3)} = ${r(1200)}; final call 400 × ${r(2)} = ${r(800)}` },
      { title: 'Forfeited', text: `400 × ${r(5)} = ${r(2000)}` },
    ],
    explanation: `Share capital is debited with ${r(4000)}, the two unpaid calls are credited to cancel them, and the ${r(2000)} received is credited to the Share Forfeiture Account.`,
    accounts: ['Equity Share Capital A/c', 'Equity Share First Call A/c', 'Equity Share Final Call A/c', 'Share Forfeiture A/c', 'Bank A/c', 'Capital Reserve A/c'],
    answer: [
      { account: 'Equity Share Capital A/c', side: 'dr', amount: 4000 },
      { account: 'Equity Share First Call A/c', side: 'cr', amount: 1200 },
      { account: 'Equity Share Final Call A/c', side: 'cr', amount: 800 },
      { account: 'Share Forfeiture A/c', side: 'cr', amount: 2000 },
    ],
    narration: 'Being 400 shares forfeited for non-payment of the first and final calls.',
    errors: [
      {
        value: [
          { account: 'Equity Share Capital A/c', side: 'dr', amount: 2000 },
          { account: 'Share Forfeiture A/c', side: 'cr', amount: 2000 },
        ],
        mistake: 'Debited share capital with the amount received only.',
        why: 'The whole called-up value leaves share capital, and the unpaid calls must be cancelled too.',
        key: true,
      },
      {
        value: [
          { account: 'Equity Share Capital A/c', side: 'dr', amount: 4000 },
          { account: 'Share Forfeiture A/c', side: 'cr', amount: 4000 },
        ],
        mistake: 'Credited the whole called-up value to Share Forfeiture.',
        why: 'The calls were never received, so they are cancelled through their own accounts.',
      },
    ],
  },
  {
    id: 'hw:A20:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Explain how forfeiture of shares and the re-issue of forfeited shares are recorded in the books of a company, and what happens to the balance of the Share Forfeiture Account.' },
    conventions: [],
    hints: ['Take forfeiture first, then re-issue, then the balance left.', 'Think about the limit on the discount.'],
    working: [{ title: 'Plan the answer', text: 'One point each: the forfeiture entry, premium on forfeiture, the re-issue entry with its limit, and the balance left over.' }],
    explanation: 'Forfeiture cancels the shares and keeps the money received; re-issue credits share capital, with any discount met from forfeited money up to its amount; the remaining balance on re-issued shares goes to Capital Reserve.',
    steps: [
      { text: 'Forfeiture entry: share capital is debited with the amount called up on the forfeited shares, each unpaid instalment is credited to cancel it, and the money received is credited to the Share Forfeiture Account.', marks: 1 },
      { text: 'Premium on forfeiture: a premium that was due but never received is reversed by debiting the Securities Premium Account; a premium already received is left untouched.', marks: 1 },
      { text: 'Re-issue: the bank is debited with the price received and share capital credited with the paid-up value given; any discount is debited to the Share Forfeiture Account and may not exceed the amount forfeited on those shares.', marks: 1 },
      { text: 'Balance: the forfeited amount left on re-issued shares is transferred to Capital Reserve; the amount on shares not yet re-issued stays in the Share Forfeiture Account and is added to paid-up capital in the share capital note.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: raising money through shares'),
  cardsLevel(T, 2, 'Cards: capital, calls, forfeiture and re-issue'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 3, 4) }),
  questionLevel(T, 4, 'practice', 'First entries and figures', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'], handwrittenIds: hw(7) }),
  questionLevel(
    T,
    5,
    'guided',
    'Guided practice',
    6,
    0.7,
    { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hw(2, 5) },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Calls and pro-rata allotment', 8, 0.7, {
    templateIds: [
      'A20.num-interest-arrears',
      'A20.num-interest-advance',
      'A20.num-prorata-allotment-cash',
      'A20.entry-call-arrears',
      'A20.entry-calls-in-advance',
      'A20.entry-prorata-adjustment',
      'A20.set-issue-at-premium',
    ],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 7, 'medium', 'Forfeiture and re-issue', 8, 0.7, {
    templateIds: [
      'A20.num-forfeit-premium',
      'A20.num-capital-reserve',
      'A20.num-min-reissue-price',
      'A20.entry-forfeit-par',
      'A20.entry-reissue',
      'A20.entry-capital-reserve-transfer',
    ],
    handwrittenIds: hw(6, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'entry', 'format'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, { templateIds: ['A20.set-forfeit-reissue', 'A20.long-company-features'] }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Authorised capital', definition: 'The maximum share capital a company may issue, fixed by its memorandum of association.' },
  { term: 'Issued capital', definition: 'The part of the authorised capital offered to the public or to others for subscription.' },
  { term: 'Subscribed capital', definition: 'The part of the issued capital taken up by those who applied for shares.' },
  { term: 'Called-up capital', definition: 'The part of the face value of subscribed shares that the company has asked shareholders to pay so far.' },
  { term: 'Paid-up capital', definition: 'Called-up capital less calls unpaid: the share capital members have actually paid in on shares they still hold.' },
  { term: 'Securities premium', definition: 'The amount received on shares above their face value, kept in the Securities Premium Account and usable only as Section 52 allows.' },
  { term: 'Calls in arrears', definition: 'Allotment or call money that has fallen due but has not been paid.' },
  { term: 'Calls in advance', definition: 'Money received from a shareholder before the company has made the call it relates to; a liability until the call.' },
  { term: 'Pro-rata allotment', definition: 'Allotment of shares to applicants in proportion to the shares they applied for, when an issue is over-subscribed.' },
  { term: 'Forfeiture of shares', definition: 'Cancellation of shares for non-payment of allotment or call money; the member loses the shares and the money already paid.' },
  { term: 'Re-issue of forfeited shares', definition: 'Selling forfeited shares again, at par, at a premium, or at a discount no larger than the amount forfeited on them.' },
  { term: 'Capital reserve', definition: 'A reserve of capital profits, such as the gain left on re-issued forfeited shares, shown under Reserves and Surplus.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U11',
    unitTitle: 'Company Accounts',
    title: 'Company accounts: introduction; issue, forfeiture and re-issue of shares',
    summary:
      'What a company is and how it raises share capital: the kinds of capital, issue at par and at a premium, calls in arrears and in advance, pro-rata allotment, forfeiture, re-issue and capital reserve, shares issued to vendors, and the share capital note in the balance sheet.',
    order: 20,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
