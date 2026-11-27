/**
 * A24 Redemption of debentures: the topic pack. The reserve and investment percentages come from the
 * facts module. Section 71 stays literal; a figure set by rule 18(7) does not. Classes of company are
 * taught as the question states them. Purchase in the open market is named and not worked, as it is
 * outside the Foundation scope.
 */
import { fact, factEntry } from '@/content/facts';
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A24';
const ON = '2026-04-01';
const DRR = fact('drrAdequacyPct', ON);
const INV = fact('drrInvestmentPct', ON);
const FROM = (() => {
  const [y, m, d] = factEntry('drrAdequacyPct', ON).from.split('-').map(Number) as [number, number, number];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
})();

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';
const RULE = `Where rule 18(7) applies to the class of company, the reserve is ${DRR}% of the debentures outstanding and the sum invested or deposited is ${INV}% of the debentures maturing during the year ending on the next 31 March; both figures are those of the rule as substituted on ${FROM}.`;
const OTHER_UNLISTED = 'The company is unlisted and is not a bank, NBFC, housing finance company or AIFI.';

const concepts: Concept[] = [
  { id: 'c1', title: 'What redemption is, and Section 71', oneLiner: 'Redemption repays debentures on the terms of their issue; debentures carry no votes, and a conversion option needs a special resolution.', links: ['c2', 'c7'] },
  { id: 'c2', title: 'Who must keep a Debenture Redemption Reserve', oneLiner: 'The class of company decides: only an unlisted company outside the financial classes keeps the reserve.', links: ['c1', 'c3', 'c4'] },
  { id: 'c3', title: 'How much the reserve must be', oneLiner: 'The reserve is measured on the debentures outstanding, leaves out any convertible portion, and is built from profits available for dividend.', links: ['c2', 'c5'] },
  { id: 'c4', title: 'The investment or deposit', oneLiner: 'By 30 April a sum is set apart against the debentures maturing in the coming year, and it is a separate test from the reserve.', links: ['c2', 'c5'] },
  { id: 'c5', title: 'Entries on redemption in a lump sum', oneLiner: 'Cash in the investment, credit the holders with nominal value and premium, pay them, and move the reserve to General Reserve.', links: ['c3', 'c4', 'c6'] },
  { id: 'c6', title: 'Redemption by instalments', oneLiner: 'A specified portion is repaid at set intervals, so debentures, interest and the reserve needed all fall step by step.', links: ['c5'] },
  { id: 'c7', title: 'Conversion into shares', oneLiner: 'The amount due is settled in shares at the conversion price: face value to share capital and the excess to securities premium.', links: ['c1', 'c3'] },
];

const lessonCheck: Question = {
  id: 'lesson:A24:01',
  templateId: 'lesson',
  topicId: T,
  conceptId: 'c3',
  kind: 'numeric',
  difficulty: 'easy',
  marks: 2,
  prompt: { text: `Satpura Minerals Ltd. has debentures of ${r(6000000)} outstanding and a reserve balance of ${r(250000)}. Find the amount to transfer from the Profit and Loss Account before redemption.` },
  conventions: [RULE, OTHER_UNLISTED, WHOLE_ANSWER],
  hints: ['Work out the reserve required.', 'Only the shortfall is transferred.'],
  working: [
    { title: 'Required', text: `${DRR}% of ${r(6000000)} = ${r((6000000 * DRR) / 100)}` },
    { title: 'Shortfall', text: `${r((6000000 * DRR) / 100)} − ${r(250000)} = ${r((6000000 * DRR) / 100 - 250000)}` },
  ],
  explanation: `The reserve must reach ${r((6000000 * DRR) / 100)}, and the existing balance counts towards it.`,
  unit: 'rupees',
  answer: (6000000 * DRR) / 100 - 250000,
  tolerance: 0,
  display: r((6000000 * DRR) / 100 - 250000),
  errors: [
    { value: (6000000 * DRR) / 100, mistake: 'Transferred the whole reserve required.', why: 'The existing balance counts towards the requirement.', key: true },
    { value: (6000000 * INV) / 100 - 250000, mistake: 'Used the investment percentage.', why: `The reserve is ${DRR}%.` },
    { value: 250000, mistake: 'Gave the existing balance.', why: 'That is what is already there.' },
  ],
};

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: `**Redemption** means repaying debentures. Debentures may be redeemed after a fixed number of years, at any time after a set period has passed, on a specified notice, or by annual drawing, always on the **terms of their issue**; a departure from those terms is a default, and the Tribunal may then order redemption on the application of a holder or the debenture trustee.\n\nThe ways of redeeming are a **lump sum**, **instalments** and **conversion into shares**. A company may also buy its debentures in the open market, but that is outside this level. The money may come out of profits or from a fresh issue. Under Section 71 of the Companies Act, 2013, debentures carry no voting rights, and an option to convert needs a special resolution. A charge on assets, fixed or floating, depends on the terms of issue and is registered; trustees commonly act for holders of mortgage debentures.`,
  },
  {
    type: 'table',
    table: {
      caption: `Rule 18(7), as substituted on ${FROM}: the class of company decides`,
      head: ['Debentures issued by', 'Reserve', 'Investment or deposit'],
      rows: [
        ['All India Financial Institution (AIFI) regulated by the Reserve Bank of India (RBI), or banking company', 'None', 'None'],
        ['Other financial institution under Section 2(72)', 'As for an NBFC', 'No separate provision'],
        ['Listed non-banking financial company (NBFC), housing finance company or other listed company, on a public issue', 'None', `${INV}% of debentures maturing`],
        ['Unlisted NBFC or housing finance company, on a private placement', 'None', 'None'],
        ['Other unlisted company', `${DRR}% of debentures outstanding`, `${INV}% of debentures maturing`],
      ],
    },
  },
  {
    type: 'why',
    md: `Why two requirements? The **reserve** only stops profit being paid out as dividend; it brings in no cash. The **investment** puts real money aside, by 30 April, for debentures maturing in the year ending on the next 31 March, in deposits with a scheduled bank free of charge or lien, or in unencumbered government or trust securities or notified bonds. It may be used only for those debentures and may not fall below ${INV}% of them. So they can differ: a listed company on a public issue keeps no reserve but must still invest. A listed company keeps no reserve on a private placement either; since the amendment of 5 June 2020 the investment rule names only a listed company’s public issue, so the questions here show a listed company on a public issue, where every statement of the rule agrees. The reserve comes out of profits available for dividend, may be used only for redemption, and on partly convertible debentures covers only the non-convertible portion.`,
  },
  {
    type: 'steps',
    title: 'Entries, in order',
    steps: [
      { title: 'After allotment', md: 'Profit and Loss A/c Dr, To Debenture Redemption Reserve A/c. Debenture Redemption Reserve Investment A/c Dr, To Bank A/c. The law allows the reserve at any time before redemption and the investment by 30 April; questions take both straight after allotment, or on the first day of the year when no allotment date is given.' },
      { title: 'Interest on the investment', md: 'Bank A/c Dr, To Interest on Debenture Redemption Reserve Investment A/c; then that account Dr, To Profit and Loss A/c, when the interest is not reinvested.' },
      { title: 'At redemption', md: 'Bank A/c Dr, To Debenture Redemption Reserve Investment A/c. Debentures A/c Dr and Premium on Redemption of Debentures A/c Dr, To Debentureholders A/c. Debentureholders A/c Dr, To Bank A/c.' },
      { title: 'Afterwards', md: 'Profit and Loss A/c Dr, To Premium on Redemption of Debentures A/c, when the premium was not provided earlier. Section 52 also lets a company provide for this premium out of securities premium, so each question states the treatment. Debenture Redemption Reserve A/c Dr, To General Reserve A/c.' },
    ],
  },
  {
    type: 'example',
    title: 'Conversion at the redemption value',
    md: `Holders of 3,000 debentures of ${r(100)} each, redeemable at 110, take equity shares of ${r(10)} at ${r(25)}. The amount due is 3,000 × ${r(110)} = ${r(330000)}, so ${r(330000)} / ${r(25)} = 13,200 shares are issued. Debentureholders A/c Dr ${r(330000)}, To Equity Share Capital A/c ${r(132000)}, To Securities Premium A/c ${r(198000)}. The terms of issue decide the basis: other terms convert at nominal value. Under **instalments** the same logic applies step by step: each repayment lowers the debentures, the interest and the reserve needed.`,
  },
  { type: 'check', question: lessonCheck },
];

const card = (id: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({ id: `A24.card.${String(id).padStart(2, '0')}`, conceptId, front, back, example, usualMistake });

const cards: Card[] = [
  card(1, 'c1', 'What does redemption of debentures mean?', 'Repaying debentures according to the terms of their issue, in cash or by conversion into shares.', `Debentures of ${r(500000)} repayable after five years are redeemed when that period ends.`, 'Thinking debentures can be repaid only on winding up; they are redeemed during the life of the company.'),
  card(2, 'c1', 'When may debentures be redeemed?', 'After a fixed number of years, at any time after a set period, on a specified notice, or by annual drawing.', `An issue of ${r(1000000)} may be redeemed by a drawing of ${r(200000)} each year.`, 'Assuming every issue falls due on one single date.'),
  card(3, 'c1', 'Section 71: voting rights and conversion', 'Debentures cannot carry voting rights, and an option to convert them into shares needs a special resolution.', `A holder of debentures of ${r(100000)} has no vote at a general meeting.`, 'Treating a debentureholder as a member of the company.'),
  card(4, 'c2', 'Which class must keep a Debenture Redemption Reserve?', 'An unlisted company that is not a bank, NBFC, housing finance company or AIFI.', `Such a company with debentures of ${r(1000000)} keeps ${r((1000000 * DRR) / 100)}.`, 'Requiring the reserve from every company that issues debentures.'),
  card(5, 'c2', 'Which classes keep no reserve?', 'AIFIs and banking companies on any issue; listed companies on a public issue; unlisted NBFCs and housing finance companies on a private placement.', `A bank with debentures of ${r(50000000)} needs no reserve at all, so ${r(0)} is set aside.`, 'Thinking that no reserve also means no investment for a listed company.'),
  card(6, 'c3', 'How much is the Debenture Redemption Reserve?', `${DRR}% of the value of the debentures outstanding, in force from ${FROM}.`, `Debentures of ${r(800000)} need a reserve of ${r((800000 * DRR) / 100)}.`, 'Measuring the reserve on the redemption amount, premium included.'),
  card(7, 'c3', 'Partly convertible debentures and the reserve', 'The reserve is created only on the non-convertible portion.', `Of ${r(1000000)}, 40% converts: the reserve is ${DRR}% of ${r(600000)}.`, 'Taking the reserve on the whole issue.'),
  card(8, 'c3', 'Where does the reserve come from?', 'Profits available for payment of dividend, and it may be used only for redeeming debentures.', `Profit and Loss A/c Dr ${r(50000)}, To Debenture Redemption Reserve A/c ${r(50000)}.`, 'Using the reserve to pay a dividend.'),
  card(9, 'c4', 'The investment or deposit', `By 30 April each year, at least ${INV}% of the debentures maturing in the year ending on the next 31 March.`, `With ${r(400000)} maturing, the sum is ${r((400000 * INV) / 100)}.`, 'Taking the percentage on all debentures outstanding.'),
  card(10, 'c4', 'Where may the investment or deposit go?', 'Deposits with a scheduled bank free of charge or lien, unencumbered government securities, certain trust securities, and notified bonds.', `A deposit of ${r(60000)} with a scheduled bank, free of any lien, qualifies.`, 'Offering a deposit that is pledged against a loan.'),
  card(11, 'c5', 'Entry for the amount due on redemption at a premium', 'Debentures A/c Dr and Premium on Redemption of Debentures A/c Dr, To Debentureholders A/c.', `On ${r(100000)} at 5%: Dr ${r(100000)} and Dr ${r(5000)}, Cr ${r(105000)}.`, 'Debiting the debentures with the premium as well.'),
  card(12, 'c5', 'What happens to the reserve after redemption?', 'It is transferred to General Reserve.', `Debenture Redemption Reserve A/c Dr ${r(100000)}, To General Reserve A/c ${r(100000)}.`, 'Using Capital Redemption Reserve, which belongs to preference shares.'),
  card(13, 'c6', 'Lump sum against instalments', 'A lump sum repays the whole issue in one lot; instalments repay a specified portion at set intervals.', `${r(900000)} repaid in three instalments means ${r(300000)} each time.`, 'Charging interest on the original issue after an instalment.'),
  card(14, 'c7', 'Shares issued on conversion', 'Amount converted divided by the conversion price of a share; when the terms convert at the redemption value, that amount includes the premium.', `${r(210000)} at ${r(20)} a share gives 10,500 shares.`, 'Dividing by the face value of the share.'),
  card(15, 'c7', 'Entry on conversion', 'Debentureholders A/c Dr, To Equity Share Capital A/c at face value, To Securities Premium A/c with the excess.', `${r(200000)} at ${r(25)} on ${r(10)} shares: capital ${r(80000)}, premium ${r(120000)}.`, 'Crediting the whole amount to share capital.'),
];

const base = (n: number, conceptId: string, difficulty: Question['difficulty'], marks: number) => ({ id: `hw:A24:${String(n).padStart(2, '0')}`, templateId: 'handwritten', topicId: T, conceptId, difficulty, marks });
const tf = (n: number, conceptId: string, statement: string, answer: boolean, reason: string, mistake: string, why: string): Question => ({
  ...base(n, conceptId, 'easy', 2),
  kind: 'tf',
  prompt: { text: `${TF_ASK}\n\n${statement}` },
  conventions: [],
  hints: ['Check the statement against the rule.'],
  working: [{ title: 'Check', text: reason }],
  explanation: `${answer ? 'True' : 'False'}. ${reason}`,
  answer,
  reason,
  errors: [{ value: !answer, mistake, why, key: true }],
});

const handwritten: Question[] = [
  tf(1, 'c1', 'A debentureholder of Kosi Ceramics Ltd. may vote at its annual general meeting.', false, 'Section 71 bars debentures that carry voting rights.', 'Treated a lender as a member.', 'Debentureholders are creditors.'),
  tf(2, 'c4', 'Palghat Rubber Ltd., a listed company that needs no reserve on its public issue, must still invest or deposit a sum for debentures maturing in the coming year.', true, 'The reserve and the investment are separate tests, and a listed company on a public issue still invests or deposits.', 'Assumed no reserve means no investment.', 'The rule treats them separately.'),
  tf(3, 'c5', 'Once all its debentures are redeemed, Chenab Woollens Ltd. transfers its Debenture Redemption Reserve to General Reserve.', true, 'After redemption the reserve is free and moves to General Reserve.', 'Thought the reserve stays for good.', 'Its purpose ended with the redemption.'),
  {
    ...base(4, 'c2', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Which company must keep a Debenture Redemption Reserve?' },
    conventions: [],
    hints: ['Only one class keeps it.'],
    working: [{ title: 'Apply the rule', text: 'Only an unlisted company outside the financial classes keeps the reserve.' }],
    explanation: 'Banks, listed companies on a public issue and unlisted NBFCs on a private placement need no reserve.',
    options: [
      { id: 'a', text: 'A banking company' },
      { id: 'b', text: 'An unlisted company that is not a bank, NBFC, housing finance company or AIFI' },
      { id: 'c', text: 'A listed company on a public issue' },
      { id: 'd', text: 'An unlisted NBFC on a private placement' },
    ],
    answer: 'b',
    errors: [
      { value: 'c', mistake: 'Thought listed companies need the reserve.', why: 'A listed company on a public issue invests or deposits but keeps no reserve.', key: true },
      { value: 'a', mistake: 'Thought banks need the reserve.', why: 'Banking companies are exempt on every issue.' },
      { value: 'd', mistake: 'Thought an unlisted NBFC needs the reserve.', why: 'It is exempt on a private placement.' },
    ],
  },
  {
    ...base(5, 'c7', 'medium', 3),
    kind: 'numeric',
    prompt: { text: `Holders of 4,000 debentures of ${r(100)} each in Kosi Ceramics Ltd., redeemable at a premium of 5%, take equity shares of ${r(10)} each at ${r(20)}. Find the number of shares issued.` },
    conventions: ['The debentures are converted at their redemption value, premium included.', 'Give the answer as a whole number of shares.'],
    hints: ['Find the amount due first.', 'Divide by the issue price.'],
    working: [
      { title: 'Amount due', text: `4,000 × ${r(105)} = ${r(420000)}` },
      { title: 'Shares', text: `${r(420000)} / ${r(20)} = 21,000` },
    ],
    explanation: 'The amount due, premium included, is divided by the issue price of a share.',
    unit: 'count',
    answer: 21000,
    tolerance: 0,
    display: '21,000 shares',
    errors: [
      { value: 20000, mistake: 'Ignored the premium.', why: 'The conversion is at the redemption value.', key: true },
      { value: 42000, mistake: 'Divided by the face value.', why: 'Shares are issued at the conversion price.' },
      { value: 40000, mistake: 'Ignored the premium and the conversion price.', why: 'Use the redemption value and the issue price.' },
    ],
  },
  {
    ...base(6, 'c4', 'medium', 3),
    kind: 'numeric',
    prompt: { text: `Shivalik Bearings Ltd. has debentures of ${r(2000000)} outstanding, of which ${r(500000)} mature in the year ending 31 March 2028. Find the least sum to invest or deposit on or before 30 April 2027.` },
    conventions: [RULE, OTHER_UNLISTED, WHOLE_ANSWER],
    hints: ['Only the debentures maturing count.'],
    working: [{ title: 'Investment', text: `${INV}% of ${r(500000)} = ${r((500000 * INV) / 100)}` }],
    explanation: 'The investment is measured on the debentures maturing in the coming year.',
    unit: 'rupees',
    answer: (500000 * INV) / 100,
    tolerance: 0,
    display: r((500000 * INV) / 100),
    errors: [
      { value: (2000000 * INV) / 100, mistake: 'Took the percentage on all debentures outstanding.', why: 'Only debentures maturing in the coming year count.', key: true },
      { value: (500000 * DRR) / 100, mistake: 'Used the reserve percentage.', why: `The investment is ${INV}%.` },
      { value: (2000000 * DRR) / 100, mistake: 'Worked out the reserve.', why: 'The question asks for the investment.' },
    ],
  },
  {
    ...base(7, 'c5', 'medium', 3),
    kind: 'entry',
    prompt: { text: `Nagarjuna Glass Ltd. redeems ${r(400000)} of 9% debentures at a premium of 5%. Pass the journal entry for the amount due to the debentureholders.` },
    conventions: ['No provision was made earlier for the premium.', WHOLE],
    hints: ['The debentures close at nominal value.'],
    working: [{ title: 'Amount due', text: `${r(400000)} + ${r(20000)} = ${r(420000)}` }],
    explanation: 'The premium has its own account, and the holders are credited with the total.',
    accounts: ['9% Debentures A/c', 'Premium on Redemption of Debentures A/c', 'Debentureholders A/c', 'Bank A/c', 'General Reserve A/c'],
    answer: [
      { account: '9% Debentures A/c', side: 'dr', amount: 400000 },
      { account: 'Premium on Redemption of Debentures A/c', side: 'dr', amount: 20000 },
      { account: 'Debentureholders A/c', side: 'cr', amount: 420000 },
    ],
    narration: 'Being the amount due to debentureholders on redemption.',
    errors: [
      {
        value: [
          { account: '9% Debentures A/c', side: 'dr', amount: 400000 },
          { account: 'Debentureholders A/c', side: 'cr', amount: 400000 },
        ],
        mistake: 'Left out the premium.',
        why: 'The holders are owed the premium as well.',
        key: true,
      },
    ],
  },
  {
    ...base(8, 'c2', 'medium', 5),
    kind: 'long',
    prompt: { text: 'Explain how the class of company affects the Debenture Redemption Reserve and the investment or deposit.' },
    conventions: [RULE],
    hints: ['Take the classes one at a time.'],
    working: [{ title: 'Plan the answer', text: 'Banks and AIFIs, listed companies, unlisted financial classes, other unlisted companies, partly convertible debentures.' }],
    explanation: 'A full answer takes each class in turn and keeps the reserve and the investment apart.',
    steps: [
      { text: 'AIFIs regulated by the RBI and banking companies need neither, on public or private issues.', marks: 1 },
      { text: `Listed companies, including NBFCs and housing finance companies, need no reserve on a public issue but invest or deposit ${INV}% of debentures maturing.`, marks: 1 },
      { text: 'Unlisted NBFCs and housing finance companies need neither on a private placement.', marks: 1 },
      { text: `Other unlisted companies keep a reserve of ${DRR}% of debentures outstanding and invest or deposit ${INV}% of debentures maturing.`, marks: 1 },
      { text: 'For partly convertible debentures the reserve is created only on the non-convertible portion.', marks: 1 },
    ],
  },
];

const hw = (...ns: number[]) => ns.map((n) => `hw:A24:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: repaying debentures'),
  cardsLevel(T, 2, 'Cards: reserve, investment, redemption and conversion'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 2, 3, 4) }),
  questionLevel(T, 4, 'practice', 'First entries and figures', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'] }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hw(5, 6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Class of company and the reserve', 8, 0.7, {
    templateIds: ['A24.num-drr-class', 'A24.num-drr-topup', 'A24.num-drr-partly-convertible', 'A24.mcq-class-treatment', 'A24.tf-reserve-rules'],
  }),
  questionLevel(T, 7, 'medium', 'Redemption and conversion', 8, 0.7, {
    templateIds: ['A24.num-cash-lump-sum', 'A24.num-general-reserve', 'A24.num-instalment-drr', 'A24.num-conversion-shares', 'A24.num-conversion-premium', 'A24.entry-amount-due', 'A24.entry-conversion', 'A24.format-holders-account'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'format'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hw(8) }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, { templateIds: ['A24.set-redemption-schedule', 'A24.set-lump-sum-journal'] }),
];

const glossary = [
  { term: 'Redemption of debentures', definition: 'Repaying debentures according to the terms of their issue.' },
  { term: 'Debenture Redemption Reserve', definition: 'A reserve created out of profits available for dividend and usable only for redeeming debentures.' },
  { term: 'Debenture Redemption Reserve Investment', definition: 'Money invested or deposited to be available for debentures maturing, also called a debenture redemption fund.' },
  { term: 'Annual drawing', definition: 'Selecting the debentures to be redeemed each year, usually by lot.' },
  { term: 'Premium on redemption', definition: 'The amount paid to a debentureholder above the nominal value on redemption.' },
  { term: 'Partly convertible debenture', definition: 'A debenture of which one portion converts into shares and the rest is redeemed in cash.' },
  { term: 'Conversion ratio', definition: 'The number of shares given for a stated number of debentures on conversion.' },
  { term: 'Debenture trustee', definition: 'A person who acts for the debentureholders and protects their interests.' },
  { term: 'NBFC', definition: 'A non-banking financial company registered with the Reserve Bank of India.' },
  { term: 'AIFI', definition: 'An All India Financial Institution regulated by the Reserve Bank of India.' },
  { term: 'Financial classes', definition: 'In this topic: banks, NBFCs, housing finance companies and AIFIs.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U11',
    unitTitle: 'Company Accounts',
    title: 'Redemption of debentures',
    summary: 'How debentures are repaid: Section 71, the Debenture Redemption Reserve and investment by class of company, entries on redemption in a lump sum and by instalments, and conversion into shares.',
    order: 24,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
