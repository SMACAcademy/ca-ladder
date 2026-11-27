/**
 * A23 Redemption of preference shares: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Treatment follows Section 55 and Section 52 of the Companies Act, 2013. Every
 * question assumes a company in the prescribed class under Section 133, so the premium on redemption
 * comes out of profits; the other case is taught as a rule but never needed for an answer.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A23';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const S133 =
  'The company is in the prescribed class whose financial statements comply with the Accounting Standards under Section 133 of the Companies Act, 2013, and the preference shares were issued after that Act came into force, so the premium on redemption is provided out of profits, not out of the Securities Premium Account.';
const PROCEEDS = 'Proceeds of a fresh issue means the amount credited to share capital; any securities premium received is not counted.';

const CRR = 'Capital Redemption Reserve';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'What redemption is and why companies use it', oneLiner: 'Redemption repays preference shareholders at an agreed time and amount; redeemable shares help a company raise money and later reshape its capital.', links: ['c2'] },
  { id: 'c2', title: 'The conditions of Section 55', oneLiner: 'Articles must authorise the issue, the shares must be fully paid, and they are redeemed only out of divisible profits or a fresh issue of shares, normally within 20 years.', links: ['c1', 'c3', 'c4', 'c8'] },
  { id: 'c3', title: 'Redemption by a fresh issue of shares', oneLiner: 'New shares replace the capital redeemed; proceeds mean the amount credited to share capital, so premium and debentures do not count.', links: ['c2', 'c5', 'c7'] },
  { id: 'c4', title: 'Redemption out of profits and Capital Redemption Reserve', oneLiner: 'Divisible profits equal to the nominal value redeemed are locked in a reserve that can only become fully paid bonus shares.', links: ['c2', 'c5'] },
  { id: 'c5', title: 'Combining a fresh issue and profits', oneLiner: 'The transfer to Capital Redemption Reserve is the nominal value redeemed less the proceeds of the fresh issue.', links: ['c3', 'c4', 'c7'] },
  { id: 'c6', title: 'Premium on redemption', oneLiner: 'A premium is paid to holders on top of nominal value and is provided out of profits, so it never enters the reserve.', links: ['c2', 'c7'] },
  { id: 'c7', title: 'The minimum fresh issue', oneLiner: 'Section 55 needs proceeds equal to nominal value less usable profits, at face value per share; cash needs are met at the issue price; the issue must pass both.', links: ['c3', 'c5', 'c6'] },
  { id: 'c8', title: 'Partly paid preference shares', oneLiner: 'The final call comes first; unpaid shares are forfeited and not redeemed, and their balance goes to Capital Reserve.', links: ['c2', 'c5'] },
  { id: 'c9', title: 'After the redemption', oneLiner: 'The balance sheet shows new capital and the reserve in place of the shares redeemed, and any holder not yet paid remains a liability.', links: ['c4', 'c5'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A23:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Kosi Jute Mills Ltd. redeems preference shares of nominal value ${r(500000)} at par. It issues equity shares of nominal value ${r(300000)} at a premium of 20% for the purpose. How much goes to ${CRR}?` },
    conventions: [S133, PROCEEDS, WHOLE_ANSWER],
    hints: ['Start from the nominal value redeemed.', 'Count the new shares at face value only.'],
    working: [{ title: 'Transfer', text: `${r(500000)} − ${r(300000)} = ${r(200000)}` }],
    explanation: `The premium received of ${r(60000)} is not proceeds, so the transfer is ${r(500000)} − ${r(300000)} = ${r(200000)}.`,
    unit: 'rupees',
    answer: 200000,
    tolerance: 0,
    display: r(200000),
    errors: [
      { value: 140000, mistake: 'Counted the securities premium received as proceeds.', why: 'Only the amount credited to share capital is proceeds.', key: true },
      { value: 500000, mistake: 'Ignored the fresh issue.', why: 'The proceeds reduce the transfer.' },
      { value: 300000, mistake: 'Gave the proceeds of the fresh issue.', why: 'The reserve covers what the proceeds do not.' },
    ],
  },
  {
    id: 'lesson:A23:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA company may redeem preference shares on which a call is still unpaid by repaying the holder only the amount paid in.` },
    conventions: [],
    hints: ['What must be true of a share before it is redeemed?'],
    working: [{ title: 'Check the statement', text: 'Section 55 allows redemption of fully paid shares only.' }],
    explanation: 'False. The arrears must be received first, or the shares forfeited; a share that is not fully paid cannot be redeemed.',
    answer: false,
    reason: 'Section 55 allows only fully paid shares to be redeemed, so the arrears must be received or the shares forfeited first.',
    errors: [{ value: true, mistake: 'Thought arrears can be netted off on redemption.', why: 'Unpaid capital is part of the cover for outsiders and must come in first.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Tapti Glassworks Ltd. keeps a promise**',
      `Some years ago Tapti Glassworks Ltd. needed money for a new furnace, but investors would not buy shares they might never be able to sell. So it issued 4,000 9% redeemable preference shares of ${r(100)} each, promising to buy them back on a fixed date at a premium of 5%. That repayment at an agreed time and amount is **redemption**.`,
      '',
      `The date has now arrived. The holders are owed ${r(420000)}. Paying them looks like an ordinary debt, yet the law treats it very differently: ${r(400000)} of share capital is about to leave the company, and the company’s creditors have been relying on that capital. The rules of Section 55 of the Companies Act, 2013 exist so that the gap is filled.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why does the law care?**',
      'Creditors are paid before shareholders. Share capital is their cushion. If a company could simply hand capital back, the cushion would shrink and outsiders would carry more risk.',
      `So the gap must be filled in one of two ways. New shares may replace the old ones, which brings in new capital. Or divisible profits may be locked in a ${CRR}: money that could have gone out as dividend stays in the business for good, and can only ever turn into share capital through a bonus issue.`,
      'That is also why only fully paid shares can be redeemed: the part still unpaid is itself cover for outsiders, and it must come in first.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The rules**',
      '• **Why issue them**: to raise money in a dull primary market; to attract investors to shares that are not traded; to repay when capital is in surplus; and because no dividend is due in a loss, unlike interest on debentures. Preference dividend is an appropriation of profit, not a charge.',
      '• **Section 55**: the Articles must authorise the issue; the shares are redeemable within a period normally not exceeding 20 years (only infrastructure projects may go longer), so irredeemable preference shares cannot be issued; they must be fully paid; and they are redeemed only out of divisible profits or a fresh issue of shares made for the purpose.',
      '• **Proceeds of a fresh issue**: the amount credited to share capital. Securities premium received is left out. Debentures, loans and bonus shares bring in no qualifying proceeds at all. An issue at a discount does not arise, since Section 53 bars it apart from sweat equity shares.',
      `• **${CRR}**: nominal value redeemed less proceeds of the fresh issue, taken from divisible profits such as General Reserve, the Profit and Loss Account or another free reserve. Securities premium, capital reserve, a revaluation reserve and forfeited share money cannot be used. Its one use is to issue fully paid bonus shares.`,
      '• **Premium on redemption**: for a company in the prescribed class whose accounts comply with the Accounting Standards under Section 133, it comes out of profits. Such a company also cannot use securities premium to write off preliminary expenses. Other companies may use profits or securities premium, as may this class for shares issued before the Act began. Every question here uses the prescribed class, and says so.',
      '• **Partly paid shares**: make the final call and receive it before redeeming; a call in arrears on fully called shares must also come in first (debit Bank, credit Calls in Arrears). Where a company has both fully paid and partly paid shares, only the fully paid ones are redeemed. A holder who will not pay may be forfeited: those shares are not redeemed, and the balance is moved to Capital Reserve (debit Share Forfeiture, credit Capital Reserve).',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: the minimum fresh issue',
    steps: [
      { title: 'The facts', md: `Tapti Glassworks Ltd. has General Reserve of ${r(150000)}, of which ${r(30000)} must be kept, and a Profit and Loss credit of ${r(110000)}. Its Securities Premium Account holds ${r(40000)}. It will redeem ${r(400000)} at 5% premium and issue the fewest equity shares of ${r(10)} each, at ${r(12)}, that Section 55 allows.` },
      { title: 'Profits usable', md: `(${r(150000)} − ${r(30000)}) + ${r(110000)} = ${r(230000)}. Securities premium is left out because it is not divisible profit.` },
      { title: 'Set aside the premium', md: `${r(230000)} − ${r(20000)} = ${r(210000)} is left to back the nominal value.` },
      { title: 'Minimum proceeds', md: `${r(400000)} − ${r(210000)} = ${r(190000)}.` },
      { title: 'Minimum shares', md: `${r(190000)} ÷ ${r(10)} = 19,000 shares. Divide by face value, not by ${r(12)}, because premium is not proceeds. A fraction would be rounded up, as would a figure that must be a multiple of, say, 50: rounding down would breach Section 55.` },
      { title: 'The funds test', md: `Section 55 is about capital; paying the holders is about cash. Take the amount payable less the cash the company can spare, including investments it can sell, and divide by the issue price. Here the 19,000 shares bring in ${r(228000)}. If the cash test gives a bigger number, issue that number instead, since the issue must pass both.` },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Tapti Glassworks Ltd.: the entries',
      head: ['Event', 'Debit', 'Credit', 'Amount'],
      rows: [
        ['Fresh issue', 'Bank', `Equity Share Capital ${r(190000)}; Securities Premium ${r(38000)}`, r(228000)],
        ['Transfer to the reserve', `General Reserve ${r(120000)}; Profit and Loss ${r(90000)}`, CRR, r(210000)],
        ['Amount due on redemption', `Redeemable Preference Share Capital ${r(400000)}; Premium on Redemption ${r(20000)}`, 'Preference Shareholders', r(420000)],
        ['Payment', 'Preference Shareholders', 'Bank', r(420000)],
        ['Premium written off', 'Profit and Loss', 'Premium on Redemption', r(20000)],
      ],
    },
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: [
      '**Why is the premium kept out of the reserve?**',
      `The reserve replaces capital, and only ${r(400000)} of capital left. The ${r(20000)} premium was never capital: it is simply an extra cost of repaying, so it is charged to profits.`,
      'After redemption, the balance sheet shows the old preference capital gone and new equity capital and the reserve standing in its place. If some holders cannot be traced, what they are owed stays in the Preference Shareholders Account as a liability until it is paid.',
      'For a company outside the prescribed class, securities premium may meet the premium on redemption. If securities premium, including the premium on the fresh issue, covers the premium on redemption, no profits are needed for it and the minimum issue is worked as above. If it does not, the fresh issue and the profits left depend on each other, and an equation is needed. That case is not used in this topic.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A23.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What redemption of preference shares means', 'Redemption is the repayment of preference shareholders at a prearranged amount and time, under the terms on which the shares were issued. The redemption date is the maturity date, and redemption lets a company adjust its financial structure.', `Shares of nominal value ${r(300000)} redeemable at 5% premium repay ${r(315000)} on the agreed date.`, 'Thinking redemption is a purchase in the market at whatever price the shares fetch.'),
  card(2, 'c1', 'Why a company issues redeemable preference shares', 'It is a way to raise money in a dull primary market; investors accept shares that are hard to sell if the company will repay them; the shares can be repaid when funds are surplus; and no dividend is due in a loss, while interest on debentures is.', `A company with a loss of ${r(40000)} pays no preference dividend, but still owes its debenture interest.`, 'Treating preference dividend as a charge against profits; it is an appropriation of profit.'),
  card(3, 'c2', 'The conditions of Section 55', 'A company limited by shares may issue redeemable preference shares if its Articles authorise it. They are redeemable within a period normally not exceeding 20 years, or longer only for infrastructure projects, must be fully paid when redeemed, and are redeemed only out of divisible profits or the proceeds of a fresh issue of shares.', `A company cannot redeem ${r(200000)} of shares out of a bank loan of ${r(200000)}.`, 'Assuming any money the company can find may be used for redemption.'),
  card(4, 'c2', 'Irredeemable preference shares', 'Under the Companies Act, 2013, a company cannot issue irredeemable preference shares: every preference share must be redeemed within the period the Act allows.', `An issue of ${r(500000)} of preference shares must carry a redemption term.`, 'Believing preference shares can stay in issue for ever.'),
  card(5, 'c3', 'What counts as proceeds of a fresh issue', 'Proceeds of a fresh issue means the amount credited to share capital, whether the shares are issued at par or at a premium. Securities premium received is not proceeds. Debentures and bonus shares give no proceeds.', `10,000 shares of ${r(10)} issued at ${r(13)} give proceeds of ${r(100000)}, not ${r(130000)}.`, 'Counting the whole cash received, premium included, as proceeds.'),
  card(6, 'c3', 'Fresh equity issue: reasons, advantages and disadvantages', 'A company prefers it when the capital is needed for good, when divisible profits are too small, or when cash is short. It involves no net cash outflow and new shares may command a premium. But future earnings are diluted, and an issue to outsiders changes the shareholding; a rights issue softens that.', `Redeeming ${r(400000)} with an equal fresh issue at par leaves cash unchanged.`, 'Forgetting that an issue to outsiders changes who owns the company.'),
  card(7, 'c4', `The ${CRR}: amount and use`, 'When shares are redeemed out of profits, a sum equal to the nominal amount so redeemed is transferred from divisible profits to this reserve. The rules on reduction of share capital apply to it as if it were paid-up capital, and it may be used only to issue fully paid bonus shares.', `Redeeming ${r(250000)} at a 10% premium wholly out of profits: transfer ${r(250000)}.`, 'Using the reserve to write off losses or expenses.'),
  card(8, 'c4', `What can and cannot fund the ${CRR}`, 'Only divisible profits count: General Reserve, the Profit and Loss Account and other free reserves such as a Dividend Equalisation Reserve, or the free part of any reserve. Securities premium, capital reserve, revaluation reserve, forfeited share money and unclaimed dividend cannot be used.', `Of an Investment Allowance Reserve of ${r(20000)} with ${r(8000)} not free, only ${r(12000)} can be used.`, 'Debiting securities premium or capital reserve to create the reserve.'),
  card(9, 'c4', 'Redemption out of profits: advantages and disadvantage', 'The percentage of equity shareholding does not change, and surplus funds are put to use. The disadvantage is reduced liquidity: cash falls, or assets such as investments may have to be sold.', `Paying ${r(300000)} from reserves leaves equity holdings as they were, but ${r(300000)} less cash.`, 'Thinking redemption out of profits costs no cash.'),
  card(10, 'c5', 'Transfer when a fresh issue and profits are combined', `Transfer to ${CRR} = nominal value redeemed less proceeds of the fresh issue. Equally, proceeds needed = nominal value less profits available for dividend. New capital and the reserve together replace exactly what left.`, `Redeem ${r(600000)}; issue shares of nominal value ${r(250000)} at a premium: transfer ${r(350000)}.`, 'Taking the amount payable, premium included, as the starting figure.'),
  card(11, 'c6', 'Premium on redemption', 'It is debited to a Premium on Redemption of Preference Shares Account and then written off. A company in the prescribed class under Section 133 provides it out of profits; other companies may use profits or securities premium, as may that class for shares issued before the Act began.', `5% premium on ${r(400000)}: debit Premium on Redemption ${r(20000)}, then debit Profit and Loss ${r(20000)}.`, 'Adding the premium to the transfer to the reserve.'),
  card(12, 'c6', 'Section 52: uses of securities premium', 'It may be used to issue fully paid bonus shares, write off preliminary expenses, write off expenses of, commission on or discount on securities, provide for premium on redemption of preference shares or debentures, and buy the company’s own shares or securities. The prescribed class under Section 133 cannot use it for preliminary expenses or premium on redemption, and its bonus and issue-expense uses are worded for equity shares.', `A prescribed-class company with ${r(90000)} of securities premium still charges a ${r(10000)} premium on redemption to profits.`, 'Using securities premium to pay dividends or write off trading losses.'),
  card(13, 'c7', 'Minimum fresh issue under Section 55', 'First find the divisible profits that may be used, keeping any balance the board has fixed. Deduct the premium payable out of profits. Minimum proceeds = nominal value less that figure. Minimum shares = minimum proceeds ÷ face value, rounded up, and up to the next multiple if shares come in multiples.', `Proceeds of ${r(100000)} in shares of ${r(7)}: 14,285.7, so 14,286 shares; in multiples of 100, 14,300.`, 'Rounding down, or dividing by the issue price.'),
  card(14, 'c7', 'Minimum fresh issue to provide funds', 'Amount payable to the holders less the cash available, including sale proceeds of investments and after any balance to be kept, is the sum to raise. Divide it by the issue price, premium included, because premium is real cash. If both tests apply, issue the larger number.', `Raise ${r(240000)} at ${r(12)} a share: 20,000 shares.`, 'Dividing by face value, or using the book value of investments rather than the sale price.'),
  card(15, 'c8', 'Redeeming partly paid preference shares', 'Partly called-up shares: make the final call and receive it first. Fully called shares in arrears: receive the arrears first. If a company has both fully paid and partly paid shares, only the fully paid ones are redeemed and the others are left as they are.', `5,000 shares of ${r(100)} with ${r(70)} paid: a final call of ${r(150000)} comes in, then ${r(500000)} is redeemed.`, 'Repaying the amount paid in without making the shares fully paid.'),
  card(16, 'c8', 'Forfeiting preference shares before redemption', 'Debit share capital with the amount called up, credit Calls in Arrears with the unpaid call, and credit the Share Forfeiture Account (also called the Shares Forfeited Account) with the money received. The number of shares redeemed falls. The shares will not be re-issued, so the balance goes to Capital Reserve; it cannot fund the redemption reserve.', `200 shares of ${r(100)} with ${r(70)} paid: debit Share Capital ${r(20000)}; credit Calls in Arrears ${r(6000)} and Share Forfeiture ${r(14000)}.`, 'Still redeeming the forfeited shares, or crediting the balance to General Reserve.'),
  card(17, 'c8', 'Proceeds of a fresh issue that is not yet fully paid', 'Only the capital money received by the date of redemption counts as proceeds. Premium received and calls falling due after redemption are left out.', `Shares of ${r(10)}, ${r(6)} of capital received and ${r(4)} due later: 10,000 shares give proceeds of ${r(60000)}.`, 'Counting the full face value of shares that are not yet paid up.'),
  card(18, 'c9', 'After redemption in the balance sheet', `The shares redeemed leave share capital. New shares join share capital, ${CRR} and any added securities premium appear under Reserves and Surplus, and the premium and transfer reduce the reserves they came from. Bank rises by the issue price and falls by the amount paid. Partly paid shares stay at the amount paid up.`, `Redeem ${r(400000)}, proceeds ${r(190000)}: the reserve shows ${r(210000)}.`, 'Showing the premium on redemption as an asset, or leaving it unwritten off.'),
  card(19, 'c9', 'Holders who cannot be traced', 'The redemption entry credits the Preference Shareholders Account with the full amount due. Cash goes only to the holders who can be traced, and the balance stays as a liability until paid. The transfer to the reserve is not affected.', `100 shares due ${r(110)} each and untraced: a liability of ${r(11000)} remains.`, 'Treating the unpaid amount as cancelled, or reducing the transfer to the reserve.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A23:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA company that issues redeemable preference shares agrees to repay them, and the date is commonly stated on the share certificate.` },
    conventions: [],
    hints: ['What does redemption mean?'],
    working: [{ title: 'Check the statement', text: 'Redemption is repayment at a prearranged amount and time, and the maturity date is usually printed on the certificate.' }],
    explanation: 'True. The shares are issued on the terms that they will be repaid, and the maturity date usually appears on the certificate.',
    answer: true,
    reason: 'Redeemable preference shares are issued on terms that they will be repaid at an agreed time and amount, and the date is usually printed on the certificate.',
    errors: [{ value: false, mistake: 'Thought repayment terms are fixed only when the company chooses to redeem.', why: 'The terms are part of the issue.', key: true }],
  },
  {
    id: 'hw:A23:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIndus Paints Ltd. may transfer its Capital Reserve to ${CRR} when it redeems preference shares out of profits.` },
    conventions: [],
    hints: ['Could the Capital Reserve have been paid out as dividend?'],
    working: [{ title: 'Check the statement', text: 'The transfer must come from divisible profits, and a capital reserve is not divisible.' }],
    explanation: 'False. Only divisible profits can be transferred, and a capital reserve is not divisible.',
    answer: false,
    reason: 'The transfer must come out of divisible profits, and a capital reserve is not available for dividend.',
    errors: [{ value: true, mistake: 'Treated every reserve as available.', why: 'Only profits otherwise available for dividend can fund the reserve.', key: true }],
  },
  {
    id: 'hw:A23:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c9',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen a preference shareholder cannot be traced at redemption, the amount due remains a liability of the company.` },
    conventions: [],
    hints: ['Has the debt to the holder gone away?'],
    working: [{ title: 'Check the statement', text: 'The redemption entry makes the amount due; until it is paid, it stays in the Preference Shareholders Account.' }],
    explanation: 'True. The amount stays in the Preference Shareholders Account until it is paid.',
    answer: true,
    reason: 'The amount due is credited to the Preference Shareholders Account and stays there as a liability until it is paid.',
    errors: [{ value: false, mistake: 'Treated the unpaid amount as cancelled.', why: 'Failing to trace a holder does not end what is owed.', key: true }],
  },
  {
    id: 'hw:A23:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Sunrise Foods Ltd. redeems preference shares of nominal value ${r(800000)} at a premium of 10%. It issues equity shares of nominal value ${r(500000)} at par for the purpose. What is the transfer to ${CRR}?` },
    conventions: [S133, PROCEEDS],
    hints: ['Transfer = nominal value less proceeds.'],
    working: [{ title: 'Transfer', text: `${r(800000)} − ${r(500000)} = ${r(300000)}` }],
    explanation: `The premium stays out of the reserve, so the transfer is ${r(800000)} − ${r(500000)} = ${r(300000)}.`,
    options: [
      { id: 'a', text: r(380000) },
      { id: 'b', text: r(300000) },
      { id: 'c', text: r(800000) },
      { id: 'd', text: r(880000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Started from the amount payable, premium included.', why: 'The reserve is worked from nominal value.', key: true },
      { value: 'c', mistake: 'Ignored the fresh issue.', why: 'The proceeds reduce the transfer.' },
      { value: 'd', mistake: 'Gave the amount payable.', why: 'That is what the holders receive, not the transfer.' },
    ],
  },
  {
    id: 'hw:A23:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Out of what must a company in the prescribed class under Section 133 provide the premium payable on redeeming preference shares issued after the Companies Act, 2013 came into force?' },
    conventions: [],
    hints: ['This class of company has lost one source that others keep.'],
    working: [{ title: 'Apply Section 55', text: 'For this class, the premium is provided out of profits before redemption.' }],
    explanation: 'The premium is provided out of the profits of the company, before the shares are redeemed.',
    options: [
      { id: 'a', text: 'The Securities Premium Account' },
      { id: 'b', text: 'The profits of the company' },
      { id: 'c', text: 'Capital Redemption Reserve' },
      { id: 'd', text: 'Capital Reserve' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Used securities premium.', why: 'That source is closed to this class of company.', key: true },
      { value: 'c', mistake: 'Used Capital Redemption Reserve.', why: 'That reserve may be used only for fully paid bonus shares.' },
      { value: 'd', mistake: 'Used Capital Reserve.', why: 'A capital reserve is not a profit available for this purpose.' },
    ],
  },
  {
    id: 'hw:A23:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Why does Section 55 allow only fully paid preference shares to be redeemed?' },
    conventions: [],
    hints: ['Who relies on capital that is still to be called?'],
    working: [{ title: 'Reason it out', text: 'Cover for outsiders includes uncalled capital, so it must not be lost on redemption.' }],
    explanation: 'Cover for outsiders depends on capital called up and capital still to be called, so that capital must come in before redemption.',
    options: [
      { id: 'a', text: 'To protect the cover available to outsiders' },
      { id: 'b', text: 'To increase the dividend on equity shares' },
      { id: 'c', text: 'To reduce the premium on redemption' },
      { id: 'd', text: 'To avoid a transfer to reserves' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Linked the rule to equity dividend.', why: 'The rule concerns outsiders’ cover, not dividends.', key: true },
      { value: 'c', mistake: 'Linked the rule to the premium.', why: 'The premium depends on the terms of issue.' },
      { value: 'd', mistake: 'Thought it avoids the reserve.', why: 'The reserve is still needed for any redemption out of profits.' },
    ],
  },
  {
    id: 'hw:A23:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `A company will redeem preference shares of nominal value ${r(705000)} at par, and has ${r(430000)} of divisible profits available. It will issue the fewest equity shares of ${r(7)} each, at par, that comply with Section 55, in multiples of 100. How many shares must it issue?` },
    conventions: [S133, PROCEEDS, 'A part share, or a figure that is not a multiple, is taken up to the next higher multiple.', 'Give the answer as a whole number of shares.'],
    hints: ['Find the minimum proceeds.', 'Divide by the amount each share brings in.', 'Go up to the next multiple of 100.'],
    working: [
      { title: 'Minimum proceeds', text: `${r(705000)} − ${r(430000)} = ${r(275000)}` },
      { title: 'Shares', text: `${r(275000)} ÷ ${r(7)} = 39,285.71, so up to the next multiple of 100` },
    ],
    explanation: '39,200 shares would fall short of the proceeds needed, so the issue is 39,300 shares, the next multiple of 100.',
    unit: 'count',
    answer: 39300,
    tolerance: 0,
    display: '39,300 shares',
    errors: [
      { value: 39200, mistake: 'Rounded down to a multiple of 100.', why: 'That leaves part of the nominal value uncovered and breaks Section 55.', key: true },
      { value: 39286, mistake: 'Ignored the rule on multiples.', why: 'Shares here may be issued only in multiples of 100.' },
      { value: 100800, mistake: 'Did not deduct the profits available.', why: 'Only the part profits cannot cover needs a fresh issue.' },
    ],
  },
  {
    id: 'hw:A23:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `A company has 6,000 redeemable preference shares of ${r(100)} each, ${r(80)} paid. It makes the final call and all of it is received. It then redeems all the shares at par out of profits, with no fresh issue. How much goes to ${CRR}?` },
    conventions: [S133, WHOLE_ANSWER],
    hints: ['Are the shares fully paid by the date of redemption?', 'The transfer is at nominal value.'],
    working: [{ title: 'Transfer', text: `6,000 × ${r(100)} = ${r(600000)}` }],
    explanation: `The final call makes the shares fully paid, so the nominal value redeemed is ${r(600000)}.`,
    unit: 'rupees',
    answer: 600000,
    tolerance: 0,
    display: r(600000),
    errors: [
      { value: 480000, mistake: 'Used the amount paid before the final call.', why: 'The call makes the shares fully paid before redemption.', key: true },
      { value: 120000, mistake: 'Gave the final call.', why: 'The transfer covers the whole nominal value redeemed.' },
      { value: 720000, mistake: 'Added the final call to the nominal value.', why: 'The call is part of the nominal value, not extra.' },
    ],
  },
  {
    id: 'hw:A23:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `A company has redeemed preference shares at a premium, debiting ${r(30000)} to the Premium on Redemption of Preference Shares Account. Pass the entry writing it off.` },
    conventions: [S133, 'The premium on redemption is written off against the Profit and Loss Account.', WHOLE],
    hints: ['Close the premium account.', 'This company must use profits.'],
    working: [{ title: 'Write off', text: `Debit Profit and Loss ${r(30000)}; credit Premium on Redemption ${r(30000)}.` }],
    explanation: 'The premium account is closed against the Profit and Loss Account.',
    accounts: ['Profit and Loss A/c', 'Premium on Redemption of Preference Shares A/c', 'Securities Premium A/c', 'Capital Redemption Reserve A/c', 'Bank A/c', 'Preference Shareholders A/c'],
    answer: [
      { account: 'Profit and Loss A/c', side: 'dr', amount: 30000 },
      { account: 'Premium on Redemption of Preference Shares A/c', side: 'cr', amount: 30000 },
    ],
    narration: 'Being the premium on redemption written off.',
    errors: [
      {
        value: [
          { account: 'Securities Premium A/c', side: 'dr', amount: 30000 },
          { account: 'Premium on Redemption of Preference Shares A/c', side: 'cr', amount: 30000 },
        ],
        mistake: 'Wrote the premium off against the Securities Premium Account.',
        why: 'This company must provide the premium out of profits.',
        key: true,
      },
      {
        value: [
          { account: 'Premium on Redemption of Preference Shares A/c', side: 'dr', amount: 30000 },
          { account: 'Profit and Loss A/c', side: 'cr', amount: 30000 },
        ],
        mistake: 'Reversed the entry.',
        why: 'The premium account has a debit balance, so it is closed by a credit.',
      },
    ],
  },
  {
    id: 'hw:A23:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: `Explain why a company must create a ${CRR} when it redeems preference shares out of profits, and how it may use that reserve.` },
    conventions: [],
    hints: ['Who is being protected?', 'Think about the source, the amount and the use.'],
    working: [{ title: 'Plan the answer', text: 'One point each: the purpose, the source, the amount and the use.' }],
    explanation: 'The reserve keeps profits in the business in place of the capital redeemed, so outsiders’ cover is not reduced.',
    steps: [
      { text: 'Purpose: repaying share capital would reduce the cover for creditors, so the capital redeemed must be replaced.', marks: 1 },
      { text: 'Source: the transfer comes from divisible profits, which could otherwise have been paid as dividend.', marks: 1 },
      { text: 'Amount: it equals the nominal value redeemed less the proceeds of any fresh issue; the premium stays out of it.', marks: 1 },
      { text: 'Use: the reserve is treated like paid-up capital and may be used only to issue fully paid bonus shares.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: repaying preference shareholders'),
  cardsLevel(T, 2, 'Cards: Section 55, the reserve and the minimum issue'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 3, 4) }),
  questionLevel(T, 4, 'practice', 'First entries and figures', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'] }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hw(2, 5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The transfer to the reserve', 8, 0.7, {
    templateIds: ['A23.num-crr-fresh-premium', 'A23.entry-crr-transfer', 'A23.mcq-crr-figure', 'A23.tf-crr', 'A23.tf-fresh-issue', 'A23.mcq-premium-use', 'A23.num-cash-untraced'],
    handwrittenIds: hw(6, 9),
  }),
  questionLevel(T, 7, 'medium', 'Minimum issue and partly paid shares', 8, 0.7, {
    templateIds: ['A23.num-min-proceeds', 'A23.num-min-shares', 'A23.entry-sale-investments', 'A23.entry-final-call', 'A23.tf-partly-paid'],
    handwrittenIds: hw(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'entry', 'format'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hw(10) }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, { templateIds: ['A23.set-redemption-fresh-issue', 'A23.long-section-55'] }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Redemption', definition: 'Repayment of preference shareholders at a prearranged amount and time.' },
  { term: 'Redeemable preference shares', definition: 'Preference shares issued on terms that the company will repay them within the period the Act allows.' },
  { term: 'Divisible profits', definition: 'Profits that could otherwise lawfully be paid out as dividend, such as General Reserve and the Profit and Loss Account.' },
  { term: CRR, definition: 'A reserve created out of divisible profits for the nominal value redeemed otherwise than from a fresh issue, usable only for fully paid bonus shares.' },
  { term: 'Proceeds of a fresh issue', definition: 'The amount credited to share capital on an issue of shares for the purpose of redemption, leaving out any securities premium.' },
  { term: 'Premium on redemption', definition: 'The amount paid to holders above nominal value when shares are redeemed.' },
  { term: 'Minimum fresh issue', definition: 'The fewest new shares that comply with Section 55 and, where needed, provide the cash for the redemption.' },
  { term: 'Partly called-up shares', definition: 'Shares on which part of the face value has not yet been asked for by the company.' },
  { term: 'Calls in arrears', definition: 'Call money that has fallen due but has not been paid.' },
  { term: 'Share forfeiture', definition: 'Cancellation of shares for non-payment of a call; the holder loses the shares and the money paid on them.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U11',
    unitTitle: 'Company Accounts',
    title: 'Redemption of preference shares',
    summary: `Why companies issue redeemable preference shares, the conditions of Section 55, redemption by a fresh issue, out of profits or both, the ${CRR}, premium on redemption, the minimum fresh issue, partly paid shares, and the balance sheet afterwards.`,
    order: 23,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
