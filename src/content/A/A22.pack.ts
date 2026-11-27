/**
 * A22 Bonus issue and rights issue: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Treatment follows Sections 62 and 63 of the Companies Act, 2013 and Schedule III
 * as taught at Foundation: the thirty-day limit and the bonus conditions are fixed in the Act, so they
 * stay literal. The Act lets rules shorten the fifteen days, so no question tests that lower limit.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A22';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const ORDER = 'To keep the reduction in free reserves to the minimum, the Capital Redemption Reserve and the Securities Premium are used in full first, then the General Reserve, and the Profit and Loss Account last.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'What a bonus issue is and what it does', oneLiner: 'Free shares in proportion to holdings: reserves become share capital, net worth is unchanged, and per-share figures fall.', links: ['c2', 'c3'] },
  { id: 'c2', title: 'Sources of bonus shares and the conditions', oneLiner: 'Free reserves, securities premium and capital redemption reserve may be used, never a revaluation reserve, and Section 63 sets the conditions.', links: ['c1', 'c3', 'c4'] },
  { id: 'c3', title: 'Journal entries and the order of reserves', oneLiner: 'Debit the reserves and credit Bonus to Shareholders, then transfer to share capital; for the least cut in free reserves, use the other two sources first.', links: ['c2', 'c5'] },
  { id: 'c4', title: 'Making partly paid shares fully paid', oneLiner: 'Only free reserves may pay up an amount unpaid on existing shares; the bonus is applied to a final call and no cash moves.', links: ['c2', 'c3'] },
  { id: 'c5', title: 'Authorised capital and the balance sheet after a bonus', oneLiner: 'Issued capital may not pass authorised capital, and the notes show the shares issued as bonus and the reserves that are left.', links: ['c3'] },
  { id: 'c6', title: 'The rights offer', oneLiner: 'Further shares go first to existing holders in proportion, for at most thirty days, with a right to renounce unless the articles say otherwise.', links: ['c7', 'c8'] },
  { id: 'c7', title: 'Ex-right price and the value of a right', oneLiner: 'The ex-right price is the weighted average of the cum-right and issue prices; the value of a right is the fall from cum-right to ex-right.', links: ['c6', 'c8'] },
  { id: 'c8', title: 'Accounting for a rights issue', oneLiner: 'Recorded like any issue of shares: debit the bank, credit share capital at face value and the Securities Premium Account with the rest.', links: ['c6', 'c7'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A22:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Malabar Spices Ltd. wants to issue bonus shares worth ${r(120000)} at face value with the minimum reduction in free reserves. It has a Capital Redemption Reserve of ${r(30000)}, a Securities Premium of ${r(20000)} collected in cash, a Revaluation Reserve of ${r(25000)} and a General Reserve of ${r(200000)}. How much of the General Reserve must it use?`,
    },
    conventions: [WHOLE_ANSWER],
    hints: ['Which two balances go first?', 'Which balance cannot be used at all?'],
    working: [
      { title: 'Other sources', text: `${r(30000)} + ${r(20000)} = ${r(50000)}` },
      { title: 'From the General Reserve', text: `${r(120000)} − ${r(50000)} = ${r(70000)}` },
    ],
    explanation: `The Capital Redemption Reserve and the Securities Premium cover ${r(50000)}. The Revaluation Reserve cannot be capitalised, so the General Reserve finds the other ${r(70000)}.`,
    unit: 'rupees',
    answer: 70000,
    tolerance: 0,
    display: r(70000),
    errors: [
      { value: 120000, mistake: 'Charged the whole bonus to the General Reserve.', why: 'The other two sources are used first, to spare free reserves.', key: true },
      { value: 45000, mistake: 'Used the Revaluation Reserve as well.', why: 'Reserves created by revaluation of assets cannot fund a bonus issue.' },
      { value: 100000, mistake: 'Left out the Securities Premium.', why: 'Securities premium collected in cash may fund fully paid bonus shares.' },
    ],
  },
  {
    id: 'lesson:A22:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Konark Paper Mills Ltd. offers 1 new share for every 4 shares held at ${r(30)} a share. The cum-right market price is ${r(50)}. Find the theoretical ex-right price of a share.`,
    },
    conventions: [WHOLE_ANSWER],
    hints: ['Take 4 old shares and the 1 new share they bring.', 'Add their value and divide by 5.'],
    working: [
      { title: 'Value of the block', text: `4 × ${r(50)} + 1 × ${r(30)} = ${r(230)}` },
      { title: 'Ex-right price', text: `${r(230)} ÷ 5 = ${r(46)}` },
    ],
    explanation: `Five shares are worth ${r(230)} after the issue, so each is worth ${r(46)}. The value of a right is ${r(50)} − ${r(46)} = ${r(4)} a share held.`,
    unit: 'rupees',
    answer: 46,
    tolerance: 0,
    display: r(46),
    errors: [
      { value: 40, mistake: 'Took the plain average of the two prices.', why: 'The average is weighted by 4 old shares and 1 new share.', key: true },
      { value: 34, mistake: 'Swapped the weights.', why: 'The cum-right price applies to the 4 old shares.' },
      { value: 20, mistake: 'Took the difference between the two prices.', why: 'The ex-right price is an average of the two, not their gap.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Malabar Spices Ltd. has two decisions to make**',
      `Malabar Spices Ltd. has had good years. Its 60,000 equity shares of ${r(10)} each are fully paid, and reserves have piled up. The Board wants to reward shareholders without paying out any cash, so it proposes **1 bonus share for every 3 held**: 20,000 new shares, free of cost, worth ${r(200000)} at face value.`,
      '',
      'Nobody pays anything and the company receives nothing. Reserves simply turn into share capital, which is why a bonus issue is also called a capitalisation of profits or a scrip issue.',
      '',
      `A year later the company has 80,000 shares and needs money for a new plant. This time it does want cash, so it offers existing shareholders **1 new share for every 5 held** at ${r(22)}, when the market price is ${r(40)}. This is a rights issue. Some holders subscribe. Others sell their right to an outsider. The two issues look alike but do opposite things: one moves figures inside the balance sheet, the other brings money in.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the law is strict about what funds a bonus**',
      'Share capital is the fund creditors rely on. Once a reserve becomes share capital, it can no longer be paid out as dividend. So the law lets only real, settled amounts become capital: free reserves, the securities premium account and the capital redemption reserve account.',
      'A revaluation reserve is only a gain on paper; nothing has been realised, so it may not fund a bonus. And since a bonus issue moves no cash, a company in default to depositors or to its own employees may not use one to look generous.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Bonus issue: the rules**',
      '• **Sources (Section 63)**: free reserves, the securities premium account or the capital redemption reserve account. Never reserves created by revaluation of assets. A listed company may use only securities premium collected in cash; the Act itself does not ask for this of an unlisted company.',
      '• **Conditions**: the articles allow it; the general meeting has authorised it on the Board’s recommendation; no default on interest or principal of fixed deposits or debt securities; no default on statutory dues of employees such as provident fund, gratuity and bonus; partly paid shares are made fully paid by the date of allotment.',
      '• **Also**: bonus shares may not be issued in lieu of dividend, and a decision of the Board once announced may not be withdrawn.',
      '• **Entries**: debit the reserves and credit Bonus to Shareholders Account on sanction; then debit Bonus to Shareholders and credit Equity Share Capital on issue. Amounts are at face value.',
      '• **Minimum reduction in free reserves**: use the Capital Redemption Reserve and the Securities Premium first, because they cannot pay a dividend anyway; only then touch free reserves.',
      '• **Partly paid shares**: only free reserves may pay up an amount unpaid on existing shares. Debit the reserve and credit Bonus to Shareholders; debit Share Final Call and credit Share Capital; debit Bonus to Shareholders and credit Share Final Call.',
      '• **Authorised capital**: issued capital may not exceed it, so a resolution raises it first if the bonus would pass the limit. A return of the bonus issue, with a copy of the resolution authorising it, is filed with the Registrar of Companies.',
      '• **Effects**: share capital up, accumulated profits down, net worth unchanged; earnings per share and book value per share fall; the market price adjusts, and the market usually takes the issue favourably; each holder’s percentage stays the same.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: `Malabar Spices Ltd.: bonus of ${r(200000)}, for the minimum reduction in free reserves`,
      head: ['Balance', 'Before', 'Used', 'After'],
      rows: [
        ['Capital Redemption Reserve', r(30000), r(30000), 'Nil'],
        ['Securities Premium (collected in cash)', r(50000), r(50000), 'Nil'],
        ['Revaluation Reserve', r(40000), 'Cannot be used', r(40000)],
        ['General Reserve', r(70000), r(70000), 'Nil'],
        ['Profit and Loss Account', r(300000), r(50000), r(250000)],
      ],
    },
  },
  {
    type: 'text',
    md: [
      '**Rights issue: the rules**',
      '• **Section 62(1)(a)**: further shares are offered to existing equity shareholders in proportion to their paid-up holdings, by a notice giving not less than fifteen days, or any shorter period the rules prescribe, and not more than thirty days to accept.',
      '• **Renunciation**: unless the articles say otherwise, the offer includes a right to renounce the shares in favour of anyone else, and the notice must say so. A holder may subscribe, sell the right, or let it lapse.',
      '• **Shares not taken up**: after the period ends or a holder declines, the Board may dispose of them in a way not disadvantageous to the shareholders and the company.',
      '• **When the offer need not be made to existing holders**: employee stock options and issues to any persons, each with a special resolution; the conversion of debentures or loans under an option approved by special resolution beforehand; and conversion directed by the Government.',
      '• **Ex-right price** = (cum-right value of existing shares + rights shares × issue price) ÷ (existing shares + rights shares). **Value of a right** = cum-right price − ex-right price.',
      '• **Entry**: debit the bank with the issue price; credit share capital at face value and the Securities Premium Account with any excess. A rights issue is recorded like any other issue of shares, and it raises net worth and the bank balance by the shares issued × the issue price. Shares may not be issued at a discount, except sweat equity shares under Section 53.',
      '• **Advantages**: holders keep their proportion and control; it is cheaper and easier than a public issue and likelier to succeed; it helps the company’s image. **Drawback**: the market value of the share is diluted.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: value of a right',
    steps: [
      { title: 'The facts', md: `Malabar Spices Ltd. offers 1 new share for every 5 held at ${r(22)}. The cum-right market price is ${r(40)}. Devika Rao holds 500 shares.` },
      { title: 'Ex-right price', md: `Five old shares and one new: (5 × ${r(40)} + 1 × ${r(22)}) ÷ 6 = ${r(222)} ÷ 6 = ${r(37)}.` },
      { title: 'Value of a right', md: `${r(40)} − ${r(37)} = ${r(3)} for each share held.` },
      { title: 'If Devika Rao renounces', md: `Devika Rao gives up rights to 100 shares and should receive 500 × ${r(3)} = ${r(1500)}, making up for the fall in the value of the 500 shares.` },
      { title: 'The outsider’s position', md: `The outsider pays ${r(1500)} for the rights and ${r(2200)} to the company for 100 shares: ${r(3700)} in all, or ${r(37)} a share, exactly the ex-right price. Nobody gains or loses in a fair market.` },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: [
      '**Why a rights issue does not make the holder poorer**',
      `The share falls from ${r(40)} to ${r(37)}, which looks like a loss. But the holder also gets the chance to buy at ${r(22)} shares worth ${r(37)}. That gain exactly balances the fall on the old shares, whether the holder uses the right or sells it.`,
      'The only holder who really loses is the one who does neither and lets the right lapse: the share price falls, and nothing makes up for it.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A22.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What a bonus issue is', 'A bonus issue gives existing shareholders additional shares free of cost, in proportion to their holdings. It is also called a capitalisation of profits or a scrip issue. No money comes in or goes out; reserves become share capital.', `A holder of 3,000 shares of ${r(10)} each gets 1,000 more on a 1 for 3 bonus, worth ${r(10000)} at face value, and pays nothing.`, 'Thinking a bonus issue raises money, or that it is the same as a dividend.'),
  card(2, 'c1', 'Effects of a bonus issue', 'Share capital rises, accumulated profits fall and net worth stays the same. Earnings per share and book value per share fall because the same totals are shared among more shares. The market price adjusts. Each holder’s percentage is unchanged.', `Net worth ${r(600000)} on 40,000 shares is ${r(15)} a share; after a 1 for 2 bonus, 60,000 shares give ${r(10)}.`, 'Adding the bonus to net worth, or thinking the holder’s percentage rises.'),
  card(3, 'c2', 'Sources of a bonus issue (Section 63)', 'Fully paid bonus shares may be issued out of free reserves, the securities premium account or the capital redemption reserve account. Reserves created by revaluation of assets may not be used. A listed company may use only securities premium collected in cash.', `With General Reserve ${r(90000)} and Revaluation Reserve ${r(50000)}, a bonus of ${r(120000)} cannot be funded: only ${r(90000)} is usable.`, 'Counting the Revaluation Reserve as available.'),
  card(4, 'c2', 'Conditions for a bonus issue', 'The articles must allow it; the general meeting must authorise it on the Board’s recommendation; there must be no default on interest or principal of fixed deposits or debt securities, or on statutory dues of employees; partly paid shares must be fully paid by allotment. Bonus shares may not replace a dividend, and an announced bonus may not be withdrawn.', `A company with reserves of ${r(5000000)} still may not issue bonus shares while provident fund dues remain unpaid.`, 'Thinking enough reserves is the only condition.'),
  card(5, 'c3', 'Bonus journal entries', 'On sanction: debit each reserve used and credit Bonus to Shareholders Account. On issue: debit Bonus to Shareholders Account and credit Equity Share Capital. All amounts are at face value.', `Bonus of 10,000 shares of ${r(10)}: debit General Reserve ${r(100000)}, credit Bonus to Shareholders ${r(100000)}; then debit Bonus to Shareholders, credit Equity Share Capital ${r(100000)}.`, 'Valuing the bonus shares at the market price.'),
  card(6, 'c3', 'Minimum reduction in free reserves', 'When asked to reduce free reserves as little as possible, use the Capital Redemption Reserve and the Securities Premium in full first, since they cannot pay a dividend. Only the shortfall comes from free reserves.', `Bonus ${r(200000)}, Capital Redemption Reserve ${r(40000)}, Securities Premium ${r(60000)}: free reserves used ${r(100000)}.`, 'Charging the whole bonus to the General Reserve.'),
  card(7, 'c4', 'Bonus to make partly paid shares fully paid', 'Only free reserves may do this. Debit the reserve and credit Bonus to Shareholders; debit Share Final Call and credit Share Capital; debit Bonus to Shareholders and credit Share Final Call. The Securities Premium and Capital Redemption Reserve may be used only for new fully paid bonus shares.', `20,000 shares, ${r(8)} paid of ${r(10)}: bonus ${r(40000)} from the General Reserve, and no cash moves.`, 'Using securities premium, or recording cash from shareholders.'),
  card(8, 'c5', 'Authorised capital and a bonus issue', 'Issued capital may not exceed authorised capital. If it would, a resolution in general meeting raises authorised capital first. The smallest increase is the issued capital after the bonus less the authorised capital now.', `Authorised ${r(1200000)}, issued ${r(1000000)}, bonus ${r(300000)}: authorised capital must rise by at least ${r(100000)}.`, 'Forgetting the unused authorised capital, or forgetting the check altogether.'),
  card(9, 'c5', 'Showing a bonus in the balance sheet', 'The share capital note shows the new number of fully paid shares and states how many were issued as bonus shares. The Reserves and Surplus note shows each reserve less what was used for the bonus. Net worth does not change.', `Equity capital ${r(900000)}, of which ${r(150000)} issued as bonus; reserves down by ${r(150000)}.`, 'Leaving the bonus in reserves as well as adding it to share capital.'),
  card(10, 'c6', 'The rights offer under Section 62(1)(a)', 'Further shares are offered to existing equity shareholders in proportion to their paid-up holdings, by a notice stating the shares offered and giving not less than fifteen days, or any shorter period the rules prescribe, and not more than thirty days. An offer not accepted in that time is deemed declined.', `A holder of 2,000 of 1,00,000 shares is offered 200 of a ${r(1000000)} issue of 10,000 shares at ${r(100)}.`, 'Thinking the company picks who gets the new shares.'),
  card(11, 'c6', 'Renunciation of rights', 'Unless the articles say otherwise, an offer includes a right to renounce the shares in favour of anyone else, and the notice must state it. A holder may subscribe, sell the right, or let it lapse. A holder who renounces is diluted but is paid the value of the right.', `Renouncing rights on 1,000 of 1,00,000 shares in a 1 for 10 issue cuts the holding from 1.00% to 0.91%, and the holder may charge ${r(5)} a share held.`, 'Thinking the articles must expressly grant the right to renounce.'),
  card(12, 'c6', 'When further shares need not be offered to existing holders', 'Under an employee stock option scheme or to any persons (with a registered valuer’s report for the price, for cash or otherwise), each with a special resolution; on conversion of debentures or loans under an option approved by special resolution before the issue; and on conversion directed by the Government in the public interest.', `A plan to give employees options over shares worth ${r(500000)} needs a special resolution.`, 'Thinking the exceptions need no approval.'),
  card(13, 'c7', 'Ex-right price', 'Ex-right price = (cum-right value of the existing shares + rights shares × issue price) ÷ (existing shares + rights shares). It is a weighted average, not a plain one.', `3 old shares at ${r(60)} and 1 new at ${r(40)}: ${r(220)} ÷ 4 = ${r(55)}.`, 'Taking the plain average of the two prices.'),
  card(14, 'c7', 'Value of a right', 'Value of a right = cum-right price − ex-right price, per existing share held. A buyer of one new share pays that value on each of the old shares behind it, and so holds the new share at the ex-right price.', `Cum-right ${r(60)}, ex-right ${r(55)}: value ${r(5)} a share. Rights to one new share, 3 shares behind it, cost ${r(15)}.`, 'Confusing the value per existing share with the value per new share.'),
  card(15, 'c8', 'The rights issue entry', 'Debit the bank with the issue price received; credit Equity Share Capital at face value and the Securities Premium Account with any excess. The market price does not enter the books.', `5,000 rights shares of ${r(10)} at ${r(26)}: debit Bank ${r(130000)}; credit Share Capital ${r(50000)} and Securities Premium ${r(80000)}.`, 'Crediting the whole issue price to share capital.'),
  card(16, 'c6', 'Advantages and disadvantages of a rights issue', 'Existing holders keep their proportion and control; the fall in value is made up by the cheap new shares or the sale of the right; it is cheaper and easier than a public issue and more likely to succeed; and it helps the company’s image. But the market value of the share is diluted, and an attractive price must still be judged against the true worth of the share.', `A price of ${r(30)} against a market price of ${r(45)} looks cheap, yet the share falls towards the ex-right price.`, 'Reading the fall in share price as a loss to a holder who subscribes.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A22:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA bonus issue by Indus Paints Ltd. leaves the total of its shareholders’ funds unchanged.` },
    conventions: [],
    hints: ['Which two figures move, and in which direction?'],
    working: [{ title: 'Check the statement', text: 'Reserves fall and share capital rises by the same amount; both are shareholders’ funds.' }],
    explanation: 'True. A bonus issue only moves an amount from reserves to share capital.',
    answer: true,
    reason: 'Reserves fall and share capital rises by the same amount, and both are part of shareholders’ funds, so the total does not change.',
    errors: [{ value: false, mistake: 'Saw share capital rise and forgot that reserves fall.', why: 'No money comes in; the rise in capital is matched by the fall in reserves.', key: true }],
  },
  {
    id: 'hw:A22:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nGodavari Sugar Ltd. has revalued its land and has a Revaluation Reserve of ${r(800000)}. It may use this reserve to issue fully paid bonus shares.` },
    conventions: [],
    hints: ['Has the gain been realised?'],
    working: [{ title: 'Check the statement', text: 'Section 63 forbids a bonus issue by capitalising reserves created by revaluation of assets.' }],
    explanation: 'False. Reserves created by the revaluation of assets cannot be capitalised for a bonus issue.',
    answer: false,
    reason: 'Section 63 of the Companies Act, 2013 forbids a bonus issue made by capitalising reserves created by the revaluation of assets.',
    errors: [{ value: true, mistake: 'Thought every reserve can fund a bonus.', why: 'A revaluation gain is unrealised, so the Act keeps it out.', key: true }],
  },
  {
    id: 'hw:A22:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA rights issue lets a shareholder of Sunrise Foods Ltd. keep the same percentage of the company by subscribing to the shares offered.` },
    conventions: ['All the rights shares are subscribed.'],
    hints: ['How are the new shares shared out?'],
    working: [{ title: 'Check the statement', text: 'New shares are offered in proportion to holdings, so a holder who takes them all keeps the same share of the larger total.' }],
    explanation: 'True. That is the purpose of offering further shares to existing holders first.',
    answer: true,
    reason: 'New shares are offered in proportion to existing holdings, so a holder who subscribes keeps the same percentage of the enlarged capital.',
    errors: [{ value: false, mistake: 'Thought any new issue dilutes every holder.', why: 'Only a holder who does not subscribe is diluted.', key: true }],
  },
  {
    id: 'hw:A22:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Aravali Motors Ltd. has 2,40,000 fully paid equity shares of ${r(10)} each and issues 1 bonus share for every 6 shares held. By how much does its share capital rise?` },
    conventions: [WHOLE_ANSWER],
    hints: ['Find the bonus shares first.', 'Share capital records face value.'],
    working: [
      { title: 'Bonus shares', text: '2,40,000 ÷ 6 = 40,000' },
      { title: 'Rise in share capital', text: `40,000 × ${r(10)} = ${r(400000)}` },
    ],
    explanation: `40,000 bonus shares at ${r(10)} add ${r(400000)} to share capital.`,
    unit: 'rupees',
    answer: 400000,
    tolerance: 0,
    display: r(400000),
    errors: [
      { value: 2800000, mistake: 'Gave the share capital after the issue.', why: 'The question asks for the rise only.', key: true },
      { value: 40000, mistake: 'Gave the number of bonus shares.', why: 'Multiply by the face value to get the rupee amount.' },
      { value: 14400000, mistake: 'Turned the ratio upside down.', why: 'The offer is 1 new share for every 6 held.' },
    ],
  },
  {
    id: 'hw:A22:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Thar Solar Power Ltd. has authorised capital of ${r(4800000)} and issued capital of ${r(4400000)} in fully paid equity shares of ${r(10)} each. It plans 3 bonus shares for every 11 shares held. What is the smallest increase in authorised capital it needs?` },
    conventions: ['The company has equity shares only.', WHOLE_ANSWER],
    hints: ['Value the bonus at face value.', 'Compare the new issued capital with the authorised capital.'],
    working: [
      { title: 'Bonus', text: `${r(4400000)} ÷ 11 × 3 = ${r(1200000)}` },
      { title: 'Issued capital after the bonus', text: `${r(4400000)} + ${r(1200000)} = ${r(5600000)}` },
      { title: 'Smallest increase', text: `${r(5600000)} − ${r(4800000)} = ${r(800000)}` },
    ],
    explanation: `Issued capital will be ${r(5600000)}, so authorised capital of ${r(4800000)} must rise by at least ${r(800000)}.`,
    unit: 'rupees',
    answer: 800000,
    tolerance: 0,
    display: r(800000),
    errors: [
      { value: 1200000, mistake: 'Raised it by the whole bonus.', why: `${r(400000)} of authorised capital is still unused.`, key: true },
      { value: 5600000, mistake: 'Gave the new issued capital.', why: 'The question asks for the increase.' },
      { value: 400000, mistake: 'Gave the authorised capital still unused.', why: 'That is the part of the bonus that needs no increase.' },
    ],
  },
  {
    id: 'hw:A22:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Narmada Fertilisers Ltd. offers 2 new shares for every 3 held at ${r(35)} a share. The cum-right market price is ${r(60)}. Find the value of a right, per existing share held.` },
    conventions: ['The value of a right is the cum-right price less the ex-right price, per existing share held.', WHOLE_ANSWER],
    hints: ['Find the ex-right price first.', 'Then take it from the cum-right price.'],
    working: [
      { title: 'Ex-right price', text: `(3 × ${r(60)} + 2 × ${r(35)}) ÷ 5 = ${r(250)} ÷ 5 = ${r(50)}` },
      { title: 'Value of a right', text: `${r(60)} − ${r(50)} = ${r(10)}` },
    ],
    explanation: `The share falls from ${r(60)} to ${r(50)}, so the right attached to it is worth ${r(10)}.`,
    unit: 'rupees',
    answer: 10,
    tolerance: 0,
    display: r(10),
    errors: [
      { value: 15, mistake: 'Gave the value per new share.', why: `${r(15)} is the ex-right price less the issue price; the question asks per existing share.`, key: true },
      { value: 25, mistake: 'Took the cum-right price less the issue price.', why: 'The comparison is with the ex-right price.' },
      { value: 50, mistake: 'Gave the ex-right price.', why: 'That is one step of the working.' },
    ],
  },
  {
    id: 'hw:A22:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'entry',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Vindhya Steel Ltd. sanctions a bonus of ${r(300000)} at face value. It has a Capital Redemption Reserve of ${r(80000)}, a Securities Premium of ${r(70000)} collected in cash, a General Reserve of ${r(100000)} and a credit balance of ${r(400000)} in the Profit and Loss Account. Pass the journal entry for the sanction of the bonus.` },
    conventions: [ORDER, WHOLE],
    hints: ['Take the reserves in the stated order.', 'The amount is first set aside in the Bonus to Shareholders Account.'],
    working: [{ title: 'Reserves used', text: `${r(80000)} + ${r(70000)} + ${r(100000)} = ${r(250000)}; the Profit and Loss Account finds ${r(50000)}.` }],
    explanation: `Three reserves are used up, and the Profit and Loss Account finds the last ${r(50000)}.`,
    accounts: ['Capital Redemption Reserve A/c', 'Securities Premium A/c', 'General Reserve A/c', 'Profit and Loss A/c', 'Bonus to Shareholders A/c', 'Equity Share Capital A/c', 'Bank A/c'],
    answer: [
      { account: 'Capital Redemption Reserve A/c', side: 'dr', amount: 80000 },
      { account: 'Securities Premium A/c', side: 'dr', amount: 70000 },
      { account: 'General Reserve A/c', side: 'dr', amount: 100000 },
      { account: 'Profit and Loss A/c', side: 'dr', amount: 50000 },
      { account: 'Bonus to Shareholders A/c', side: 'cr', amount: 300000 },
    ],
    narration: 'Being a bonus sanctioned, using reserves in the order resolved.',
    errors: [
      {
        value: [
          { account: 'General Reserve A/c', side: 'dr', amount: 100000 },
          { account: 'Profit and Loss A/c', side: 'dr', amount: 200000 },
          { account: 'Bonus to Shareholders A/c', side: 'cr', amount: 300000 },
        ],
        mistake: 'Used free reserves only.',
        why: 'The other two reserves go first, to spare free reserves.',
        key: true,
      },
      {
        value: [
          { account: 'Capital Redemption Reserve A/c', side: 'dr', amount: 80000 },
          { account: 'Securities Premium A/c', side: 'dr', amount: 70000 },
          { account: 'General Reserve A/c', side: 'dr', amount: 100000 },
          { account: 'Profit and Loss A/c', side: 'dr', amount: 50000 },
          { account: 'Equity Share Capital A/c', side: 'cr', amount: 300000 },
        ],
        mistake: 'Credited share capital at once.',
        why: 'The question asks for the sanction, so the credit goes to the Bonus to Shareholders Account.',
      },
    ],
  },
  {
    id: 'hw:A22:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `Deccan Pharma Ltd. has made a final call of ${r(2)} a share due on 75,000 shares and has sanctioned a bonus of ${r(150000)} from its General Reserve to meet it. Pass the journal entry that applies the bonus to the final call.` },
    conventions: ['No cash is received from shareholders.', WHOLE],
    hints: ['Which account holds the bonus now?', 'Which account shows what the shareholders owe?'],
    working: [{ title: 'Amount', text: `75,000 × ${r(2)} = ${r(150000)}` }],
    explanation: 'The Bonus to Shareholders Account settles what the shareholders owe, and both accounts close.',
    accounts: ['Bonus to Shareholders A/c', 'Equity Share Final Call A/c', 'Equity Share Capital A/c', 'General Reserve A/c', 'Bank A/c'],
    answer: [
      { account: 'Bonus to Shareholders A/c', side: 'dr', amount: 150000 },
      { account: 'Equity Share Final Call A/c', side: 'cr', amount: 150000 },
    ],
    narration: 'Being the bonus applied to the final call.',
    errors: [
      {
        value: [
          { account: 'Bonus to Shareholders A/c', side: 'dr', amount: 150000 },
          { account: 'Bank A/c', side: 'cr', amount: 150000 },
        ],
        mistake: 'Paid the bonus out in cash.',
        why: 'A bonus is never paid in cash; here it settles the call.',
        key: true,
      },
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 150000 },
          { account: 'Equity Share Final Call A/c', side: 'cr', amount: 150000 },
        ],
        mistake: 'Recorded the call as paid by the shareholders.',
        why: 'The shareholders pay nothing; the bonus meets the call.',
      },
    ],
  },
  {
    id: 'hw:A22:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'entry',
    difficulty: 'medium',
    marks: 3,
    prompt: { text: `Brahmaputra Tea Estates Ltd. has 1,20,000 fully paid equity shares of ${r(10)} each. It issues 1 new share for every 8 held at ${r(24)}, and every right is taken up. Pass the journal entry for the money received.` },
    conventions: ['The whole issue price is paid on acceptance.', 'All money is received through the bank.', WHOLE],
    hints: ['Find the new shares first.', 'Share capital takes face value.'],
    working: [
      { title: 'New shares', text: '1,20,000 ÷ 8 = 15,000' },
      { title: 'Money received', text: `15,000 × ${r(24)} = ${r(360000)}` },
      { title: 'Split', text: `Share capital 15,000 × ${r(10)} = ${r(150000)}; premium 15,000 × ${r(14)} = ${r(210000)}` },
    ],
    explanation: `The bank receives ${r(360000)}, of which ${r(150000)} is share capital and ${r(210000)} is premium.`,
    accounts: ['Bank A/c', 'Equity Share Capital A/c', 'Securities Premium A/c', 'General Reserve A/c', 'Bonus to Shareholders A/c'],
    answer: [
      { account: 'Bank A/c', side: 'dr', amount: 360000 },
      { account: 'Equity Share Capital A/c', side: 'cr', amount: 150000 },
      { account: 'Securities Premium A/c', side: 'cr', amount: 210000 },
    ],
    narration: 'Being the issue of 15,000 shares on a rights basis.',
    errors: [
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 360000 },
          { account: 'Equity Share Capital A/c', side: 'cr', amount: 360000 },
        ],
        mistake: 'Credited the whole issue price to share capital.',
        why: 'The part above face value goes to the Securities Premium Account.',
        key: true,
      },
      {
        value: [
          { account: 'Bonus to Shareholders A/c', side: 'dr', amount: 360000 },
          { account: 'Equity Share Capital A/c', side: 'cr', amount: 360000 },
        ],
        mistake: 'Treated the issue as a bonus.',
        why: 'Rights shares are paid for through the bank.',
      },
    ],
  },
  {
    id: 'hw:A22:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Explain what renunciation of rights means, what a shareholder may do on receiving a rights offer, and how the value of a right is worked out.' },
    conventions: [],
    hints: ['Start from the three choices the shareholder has.', 'Then link renouncing to the fall in the share price.'],
    working: [{ title: 'Plan the answer', text: 'One point each: the meaning, the three choices, the value of a right, and why a fair price leaves no one worse off.' }],
    explanation: 'Renunciation is giving up the right to buy in favour of someone else; its fair price is the value of a right, the fall from the cum-right to the ex-right price.',
    steps: [
      { text: 'Meaning: renunciation is the surrender of the right to buy the new shares in favour of another person; unless the articles say otherwise, the offer includes this right and the notice must state it.', marks: 1 },
      { text: 'Choices: a shareholder may subscribe for the shares, sell the right to someone else, or let it lapse.', marks: 1 },
      { text: 'Value of a right: it is the cum-right price less the ex-right price, and the ex-right price is the cum-right value of the existing shares plus the rights shares at the issue price, divided by the total shares.', marks: 1 },
      { text: 'Fairness: in a well-working market the price received makes up for the fall in the value of the holding, and the buyer ends up holding the new shares at the ex-right price.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: free shares and first offers'),
  cardsLevel(T, 2, 'Cards: bonus issues and rights issues'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 8, 0.8, { kinds: ['tf'], difficulty: ['easy'], handwrittenIds: hw(1, 3) }),
  questionLevel(T, 4, 'practice', 'First entries and figures', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'], handwrittenIds: hw(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hw(2, 5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Bonus issues and reserves', 8, 0.7, {
    templateIds: [
      'A22.num-min-free-reserves',
      'A22.num-pl-left',
      'A22.num-partly-paid-bonus',
      'A22.num-authorised-increase',
      'A22.num-book-value-after-bonus',
      'A22.entry-bonus-sequence',
      'A22.entry-partly-paid-bonus',
      'A22.set-partly-paid-bonus',
    ],
    handwrittenIds: hw(7, 8),
  }),
  questionLevel(T, 7, 'medium', 'Rights issues', 8, 0.7, {
    templateIds: ['A22.num-value-of-right', 'A22.num-dilution-percent', 'A22.num-ex-right-price', 'A22.num-rights-proceeds', 'A22.entry-rights-premium', 'A22.tf-ex-right'],
    handwrittenIds: hw(6, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'entry', 'format'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, { templateIds: ['A22.set-bonus-and-rights', 'A22.long-bonus-provisions'] }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Bonus issue', definition: 'An issue of additional fully paid shares to existing shareholders, free of cost and in proportion to their holdings, out of reserves.' },
  { term: 'Capitalisation of profits', definition: 'Turning profits or reserves into paid-up share capital; another name for a bonus issue.' },
  { term: 'Free reserves', definition: 'Reserves that, as per the latest audited balance sheet, are available for distribution as dividend; unrealised or revaluation gains are not free reserves.' },
  { term: 'Capital Redemption Reserve', definition: 'A reserve created on redeeming preference shares out of profits; it may fund fully paid bonus shares.' },
  { term: 'Revaluation reserve', definition: 'A reserve created when assets are written up on revaluation; it may not fund a bonus issue.' },
  { term: 'Bonus to Shareholders Account', definition: 'The account that holds the amount sanctioned from reserves until it goes to share capital or to a final call.' },
  { term: 'Rights issue', definition: 'An offer of further shares to existing equity shareholders in proportion to their holdings, usually below the market price.' },
  { term: 'Renunciation', definition: 'Surrendering the right to buy the shares offered in favour of another person, usually for a price.' },
  { term: 'Cum-right price', definition: 'The market price of a share before the rights issue, with the right still attached.' },
  { term: 'Ex-right price', definition: 'The theoretical price of a share just after a rights issue: the weighted average of the cum-right price and the issue price.' },
  { term: 'Value of a right', definition: 'The cum-right price less the ex-right price: what the right attached to one existing share is worth.' },
  { term: 'Book value of a share', definition: 'Net worth as per the books divided by the number of shares.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U11',
    unitTitle: 'Company Accounts',
    title: 'Bonus issue and rights issue',
    summary:
      'Free shares and first offers: the sources of a bonus issue and its conditions, the entries and the order of reserves, making partly paid shares fully paid, authorised capital, the rights offer and renunciation, ex-right price, the value of a right, and the entries for a rights issue.',
    order: 22,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
