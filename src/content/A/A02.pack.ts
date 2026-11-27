/**
 * A02 Capital and revenue; contingent assets and liabilities; accounting policies; measurement and
 * estimates; accounting standards: the topic pack. Treatments follow the current Accounting Standards
 * (AS 1, AS 5, AS 10, AS 26 and AS 29) as taught at Foundation.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A02';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const AS29 = 'Apply AS 29 (Provisions, Contingent Liabilities and Contingent Assets).';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Capital and revenue expenditure',
    oneLiner: 'Spending that buys or improves an asset for future years is capital; spending that keeps the business running this year is revenue.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Capital and revenue receipts',
    oneLiner: 'Money earned in the normal course of business is a revenue receipt; money from selling fixed assets, borrowing or the owner is a capital receipt.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'Deferred revenue expenditure today',
    oneLiner: 'Revenue spending with a long benefit is written off when incurred under the current standards, unless a standard allows an asset.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c4',
    title: 'Provisions, contingent liabilities and contingent assets',
    oneLiner: 'A probable outflow is provided for, a possible one is disclosed, a remote one is ignored, and a contingent asset is not recognised.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c5',
    title: 'Accounting policies: choosing, disclosing and changing them',
    oneLiner: 'Policies are the principles and methods a business adopts; significant ones are disclosed and changed only for reasons AS 5 accepts.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c6',
    title: 'Measurement bases',
    oneLiner: 'An item can be measured at historical cost, current cost, realisable value or present value.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Changes in accounting estimates',
    oneLiner: 'A revised estimate is applied from the period of the change onwards; earlier years are not restated.',
    links: ['c5', 'c4'],
  },
  {
    id: 'c8',
    title: 'Accounting Standards: purpose and who sets them',
    oneLiner: 'Standards narrow the choice of treatments so statements are comparable; ICAI formulates them and the law prevails over them.',
    links: ['c5', 'c3'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A02:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `On 1 October 2025, Bhavani Stores bought a billing machine for ${r(60000)} and put it to use at once, but debited the amount to the Repairs A/c. By how much is the profit for the year ended 31 March 2026 understated?`,
    },
    conventions: [
      'Depreciation on the machine is charged at 10% a year on cost, on the straight-line method.',
      'Depreciation is charged for the months the asset is in use.',
      'No depreciation has yet been charged on the amount wrongly debited.',
      FY_END,
      WHOLE_RUPEES,
    ],
    hints: ['The whole cost was charged; only six months of depreciation should have been.'],
    working: [
      { title: 'Depreciation that should be charged', text: `${r(60000)} × 10% × 6/12 = ${r(3000)}.` },
      { title: 'Understatement', text: `${r(60000)} − ${r(3000)} = ${r(57000)}.` },
    ],
    explanation: `Profit bore ${r(60000)} instead of ${r(3000)} of depreciation, so it is understated by ${r(57000)}.`,
    unit: 'rupees',
    answer: 57000,
    tolerance: 0,
    display: r(57000),
    errors: [
      { value: 60000, mistake: 'Forgot the depreciation that should still be charged.', why: 'Once the machine is capitalised, six months of depreciation is still an expense.', key: true },
      { value: 54000, mistake: 'Charged a full year’s depreciation.', why: 'The machine was in use for six months only.' },
    ],
  },
  {
    id: 'lesson:A02:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `A customer has sued Meera Electricals for ${r(500000)}. Its lawyers say the firm may lose, but a loss is not probable. How is the claim treated?`,
    },
    conventions: [AS29],
    hints: ['Probable: provide. Possible: disclose. Remote: nothing.'],
    working: [{ title: 'Apply AS 29', text: 'A possible but not probable outflow is a contingent liability: disclosed, not recognised.' }],
    explanation: 'The outflow is possible but not probable, so the claim is disclosed in the notes as a contingent liability and nothing is recognised.',
    options: [
      { id: 'a', text: `Recognise a provision for ${r(500000)}` },
      { id: 'b', text: 'Disclose it as a contingent liability in the notes' },
      { id: 'c', text: 'Neither recognise nor disclose it' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Provided for an outflow that is only possible.', why: 'A provision needs a probable outflow.', key: true },
      { value: 'c', mistake: 'Ignored a possible obligation.', why: 'Only a remote possibility is left undisclosed.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Kaveri Traders buys a delivery van, pays for its registration, fills its tank and later mends a puncture. Some of this spending will help the business for years; some is used up straight away. Sorting each item into capital or revenue decides what reaches this year’s profit and what stays in the Balance Sheet. The same care runs through the rest of the topic: claims that may or may not have to be paid, the policies a business picks, the basis on which it measures items, the estimates it revises, and the standards that keep everyone’s accounts comparable.',
  },
  {
    type: 'table',
    table: {
      caption: 'Capital or revenue: the quick test',
      head: ['Item', 'Capital', 'Revenue'],
      rows: [
        ['Expenditure', 'Buys an asset, adds to its capacity, or brings it into use (price, freight, installation)', 'Keeps the business running or the asset in its usual condition (wages, rent, repairs, fuel)'],
        ['Receipt', 'Sale of a fixed asset, a loan, the owner’s fresh capital, a claim for a destroyed fixed asset', 'Sales, interest, rent, commission, dividend, a claim for destroyed stock'],
        ['Where it goes', 'Balance Sheet (an asset, liability or capital)', 'Trading or Profit and Loss Account'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Treating a claim or a pending case under AS 29',
    steps: [
      { title: 'Who will pay?', md: 'If the business may have to pay, it is a possible liability; if it may receive, it is a possible asset.' },
      { title: 'Liability: how likely?', md: 'Probable and reliably estimable: recognise a provision at the best estimate. Possible: disclose a contingent liability. Remote: neither recognise nor disclose.' },
      { title: 'Asset: how certain?', md: 'Not yet virtually certain: a contingent asset, not recognised and not disclosed in the financial statements. Virtually certain: recognise the asset and the income.' },
    ],
  },
  {
    type: 'example',
    title: 'Policy or estimate?',
    md: `Lotus Garments changes its inventory cost formula from FIFO to weighted average cost: that is a change in accounting policy, allowed only if a statute or a standard requires it or it gives a more appropriate presentation. It also finds that a machine with a book value of ${r(240000)}, being written off at ${r(40000)} a year over 6 more years, will last only 4 more years, so the yearly charge becomes ${r(240000)} ÷ 4 = ${r(60000)}: that is a change in estimate, so the extra ${r(20000)} falls in this year and the years after, and earlier years are left as they were.`,
  },
  {
    type: 'table',
    table: {
      caption: 'Measurement bases',
      head: ['Basis', 'An asset is measured at', 'A liability is measured at'],
      rows: [
        ['Historical cost', 'The amount paid when it was acquired', 'The amount received for the obligation'],
        ['Current cost', 'The amount needed to buy it, or an equivalent, today', 'The undiscounted amount needed to settle it today'],
        ['Realisable (settlement) value', 'The amount it would fetch if sold today in an orderly way', 'The undiscounted amount expected to settle it in the normal course'],
        ['Present value', 'The discounted future net cash inflows', 'The discounted future net cash outflows'],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why write off a launch campaign at once, even when it helps sales for years? The current standards accept as an asset only something the business controls and can measure; an advertising campaign, start-up costs or research do not pass that test, so carrying them forward would show an asset that is not there. Only where a standard itself allows it, as AS 26 does for qualifying development costs, does such spending become an asset.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (id: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `${T}.card${String(id).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Capital expenditure', 'Spending that buys a fixed asset, adds to its capacity or life, or brings it into use. It goes to the Balance Sheet and reaches profit only through depreciation.', `A ${r(250000)} lathe plus ${r(15000)} installation: ${r(265000)} is capitalised.`, 'Charging installation or freight on an asset to profit because no asset is bought with it.'),
  card(2, 'c1', 'Revenue expenditure', 'Spending whose benefit is used up within the year, or that only keeps an asset in its usual condition. It is charged to the Trading or Profit and Loss Account.', `Repairs of ${r(18000)} after a van breaks down are charged to profit in full.`, 'Treating a large repair bill as capital because of its size.'),
  card(3, 'c1', 'Effect of charging capital expenditure to revenue', 'Profit is understated by the cost less the depreciation that should have been charged, and assets are understated by the same amount.', `A ${r(120000)} machine at 10% charged to repairs for a full year: profit understated by ${r(108000)}.`, 'Forgetting that depreciation is still charged once the item is capitalised.'),
  card(4, 'c1', 'Repair or improvement', 'A repair restores an asset to its usual condition (revenue); an improvement adds capacity, life or a new use (capital), and fees for carrying it out go with it.', `Re-roofing a leak ${r(25000)} is revenue; an extra storey ${r(800000)} plus architect’s fees ${r(40000)} is capital.`, 'Calling every replacement of a part an improvement.'),
  card(5, 'c2', 'Capital receipt', 'Money from selling a fixed asset, borrowing, the owner’s fresh capital, or a claim for a destroyed fixed asset. It is not income.', `A bank loan of ${r(500000)} is a capital receipt, not profit.`, 'Treating any cash coming in as income.'),
  card(6, 'c2', 'Revenue receipt', 'Money earned in the normal course of business: sales, interest, rent, commission, dividends, discounts received. It is credited as income.', `Interest of ${r(12000)} on a fixed deposit is a revenue receipt.`, 'Calling a dividend capital because it comes from an investment.'),
  card(7, 'c2', 'Insurance claims: which class?', 'A claim takes the class of what it replaces: for a destroyed machine it is a capital receipt; for destroyed stock it is a revenue receipt.', `Claim for burnt stock ${r(80000)}: revenue. Claim for a burnt machine ${r(150000)}: capital.`, 'Treating every insurance claim the same way.'),
  card(8, 'c3', 'Deferred revenue expenditure under the current standards', 'Revenue spending whose benefit may last several years, such as a launch campaign, is written off in the year it is incurred, unless a standard specifically allows an asset.', `A ${r(900000)} launch campaign is charged in full to this year’s profit.`, 'Spreading the campaign over the years it is expected to help.'),
  card(9, 'c3', 'Spending AS 26 writes off at once', 'Research costs, start-up and preliminary expenses, training, advertising and promotion, and relocation costs are expensed when incurred. Development costs that meet every AS 26 condition are the exception: they become an intangible asset.', `Research ${r(200000)}: expense. Qualifying development ${r(600000)}: intangible asset.`, 'Treating research like development.'),
  card(10, 'c4', 'Provision under AS 29', 'Recognised only when there is a present obligation from a past event, an outflow is probable and the amount can be reliably estimated. Measured at the best estimate of the amount payable.', `Claim ${r(800000)}, probable loss, likely settlement ${r(550000)}: provide ${r(550000)}.`, 'Providing for the full amount claimed.'),
  card(11, 'c4', 'Contingent liability', 'A possible obligation that depends on a future event, or a present obligation whose outflow is not probable or cannot be measured. Not recognised; disclosed in the notes unless the outflow is remote.', `A guarantee of ${r(1000000)} for a borrower paying on time is disclosed, not provided for.`, 'Disclosing claims whose chance of outflow is remote.'),
  card(12, 'c4', 'Contingent asset', 'A possible asset that depends on a future event. Not recognised and not disclosed in the financial statements; usually mentioned in the report of the approving authority when an inflow is probable. Recognised once virtually certain.', `A ${r(300000)} claim against a supplier that the firm expects to win stays out of the Balance Sheet.`, 'Showing an expected win as an asset or income.'),
  card(13, 'c5', 'Fundamental assumptions and considerations in AS 1', 'Fundamental assumptions: going concern, consistency, accrual (disclosed only if not followed). Major considerations in selecting policies: prudence, substance over form, materiality.', `A firm that drops the going concern basis for its ${r(4500000)} of assets must say so.`, 'Listing prudence as a fundamental assumption.'),
  card(14, 'c5', 'When a policy may change (AS 5)', 'Only if a statute requires it, an Accounting Standard requires it, or it gives a more appropriate presentation. A material effect is disclosed and quantified where possible.', `Moving inventory from FIFO to weighted average, which changes closing stock by ${r(35000)}, needs one of the three reasons and disclosure.`, 'Changing a policy to show a better profit.'),
  card(15, 'c6', 'The four measurement bases', 'Historical cost (amount paid at acquisition), current cost (cost to acquire today), realisable or settlement value (amount on sale today, or undiscounted amount to settle), present value (discounted future cash flows).', `Paid ${r(500000)}; buy today ${r(560000)}; sell today ${r(380000)}: current cost is ${r(560000)}.`, 'Confusing current cost (buying today) with realisable value (selling today).'),
  card(16, 'c7', 'Change in an accounting estimate', 'A revision of a judgement such as useful life, residual value, a provision rate or (under AS 10) the depreciation method. Applied in the period of change and later periods; not a prior period item.', `Book value ${r(360000)} over a revised remaining life of 3 years: ${r(120000)} a year from now on.`, 'Restating earlier years for a revised estimate.'),
  card(17, 'c8', 'Accounting Standards: purpose and status', 'Standards narrow the choice of treatments so statements are uniform and comparable. The ICAI’s Accounting Standards Board formulates them; for companies the Central Government notifies them. They apply to material items, and the law prevails over a standard.', `Two traders each with ${r(2000000)} of inventory may still use FIFO or weighted average, but must disclose which.`, 'Thinking standards remove every choice or override the law.'),
];

// ---------------------------------------------------------------- hand-written questions

const hwBase = (n: number, conceptId: string) => ({
  id: `${HW}:${T}:${String(n).padStart(2, '0')}`,
  templateId: HW,
  topicId: T,
  conceptId,
});

const handwritten: Question[] = [
  {
    ...hwBase(1, 'c1'),
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWages of ${r(22000)} paid by Arjun Traders to its own workers for installing a new machine are revenue expenditure, because wages are a running cost.` },
    conventions: [],
    hints: ['Ask what the wages were paid for.'],
    working: [{ title: 'Check the statement', text: 'The wages bring the machine into working condition, so they are part of its cost.' }],
    explanation: 'False. Wages spent on installing an asset are capital expenditure and are added to the cost of the machine.',
    answer: false,
    reason: 'Wages spent on installing a new machine are part of the cost of bringing it into use, so they are capital expenditure.',
    errors: [{ value: true, mistake: 'Treated all wages as revenue expenditure.', why: 'The purpose of the spending, not its name, decides the class.', key: true }],
  },
  {
    ...hwBase(2, 'c4'),
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nSahyadri Engineering Works expects to win a claim of ${r(400000)} against a supplier, so it should show the amount as a receivable and as income for the year.` },
    conventions: [AS29],
    hints: ['Is the receipt virtually certain, or only expected?'],
    working: [{ title: 'Check the statement', text: 'An expected win is a contingent asset, which is not recognised.' }],
    explanation: 'False. A claim the firm only expects to win is a contingent asset; it is recognised only when the inflow becomes virtually certain.',
    answer: false,
    reason: 'A claim the firm expects to win is a contingent asset, which AS 29 does not allow to be recognised until the inflow is virtually certain.',
    errors: [{ value: true, mistake: 'Recognised income that may never be received.', why: 'Recognising a contingent asset could show income that is never realised.', key: true }],
  },
  {
    ...hwBase(3, 'c3'),
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nNilgiri Bakers spends ${r(300000)} on research into a sugar-free recipe. Under AS 26 this research cost is charged to profit in the year it is incurred.` },
    conventions: ['Apply the current Accounting Standards.'],
    hints: ['Research and development are treated differently under AS 26.'],
    working: [{ title: 'Check the statement', text: 'AS 26 requires research costs to be expensed when incurred.' }],
    explanation: 'True. At the research stage no asset can be shown to arise, so the cost is expensed.',
    answer: true,
    reason: 'AS 26 requires research costs to be expensed when incurred, because no future benefit can yet be shown.',
    errors: [{ value: false, mistake: 'Treated research like qualifying development.', why: 'Only development costs that meet every AS 26 condition become an asset.', key: true }],
  },
  {
    ...hwBase(4, 'c7'),
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Ganga Roadways revises the useful life of its trucks, the revision is a prior period item, because the earlier estimate turned out to be wrong.` },
    conventions: [],
    hints: ['Is revising an estimate the same as correcting an error?'],
    working: [{ title: 'Check the statement', text: 'A revision on new information is a change in estimate, applied prospectively.' }],
    explanation: 'False. A prior period item arises from an error or omission; a revised estimate is applied from the period of the change.',
    answer: false,
    reason: 'Revising an estimate on new information is a change in accounting estimate applied prospectively, not a prior period item arising from an error.',
    errors: [{ value: true, mistake: 'Confused a revision of an estimate with the correction of an error.', why: 'The earlier estimate was made in good faith on the information then available.', key: true }],
  },
  {
    ...hwBase(5, 'c2'),
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which one of the following receipts of Patil Printing Press is a revenue receipt?' },
    conventions: [],
    hints: ['Look for money earned in the normal course of business.'],
    working: [{ title: 'Classify', text: 'Commission earned on orders arranged for another firm is income of the year.' }],
    explanation: 'Commission earned is a revenue receipt; the other items come from selling an asset, borrowing or the owner.',
    options: [
      { id: 'a', text: 'Proceeds from selling an old printing machine' },
      { id: 'b', text: 'Commission earned on orders arranged for another firm' },
      { id: 'c', text: 'A loan received from a bank' },
      { id: 'd', text: 'Additional capital brought in by the proprietor' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated money from selling a fixed asset as income.', why: 'Selling a fixed asset gives a capital receipt.', key: true },
      { value: 'c', mistake: 'Treated borrowed money as income.', why: 'A loan creates a liability that must be repaid.' },
      { value: 'd', mistake: 'Treated the owner’s investment as income.', why: 'Capital brought in is not earned by the business.' },
    ],
  },
  {
    ...hwBase(6, 'c6'),
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A liability is carried at the undiscounted amount expected to be paid to settle it in the normal course of business. Which measurement basis is this?' },
    conventions: [],
    hints: ['Undiscounted, in the normal course: is that a past, current or settlement amount?'],
    working: [{ title: 'Match the basis', text: 'Realisable (settlement) value carries a liability at the undiscounted amount expected to settle it.' }],
    explanation: 'This is realisable (settlement) value.',
    options: [
      { id: 'a', text: 'Historical cost' },
      { id: 'b', text: 'Present value' },
      { id: 'c', text: 'Realisable (settlement) value' },
      { id: 'd', text: 'Current cost' },
    ],
    answer: 'c',
    errors: [
      { value: 'b', mistake: 'Treated an undiscounted amount as a discounted one.', why: 'Present value discounts the future outflows.', key: true },
      { value: 'a', mistake: 'Took a settlement amount for the amount received at the start.', why: 'Historical cost records the amount received for the obligation.' },
      { value: 'd', mistake: 'Mixed up settling today with settling in the normal course.', why: 'Current cost is the undiscounted amount needed to settle the liability today.' },
    ],
  },
  {
    ...hwBase(7, 'c5'),
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Konark Furniture Mart discloses the accounting policy it used for an item that it treated wrongly in its accounts. What is the effect of the disclosure?' },
    conventions: [],
    hints: ['Can a note make a wrong treatment right?'],
    working: [{ title: 'Apply AS 1', text: 'Disclosure of a policy does not remedy a wrong or inappropriate treatment.' }],
    explanation: 'The treatment remains wrong and must be corrected; disclosure only explains what was done.',
    options: [
      { id: 'a', text: 'The wrong treatment becomes acceptable' },
      { id: 'b', text: 'The wrong treatment is not remedied by the disclosure' },
      { id: 'c', text: 'The item becomes a change in accounting estimate' },
      { id: 'd', text: 'The item need not be shown in the accounts at all' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought disclosure can cure a wrong treatment.', why: 'AS 1 states that disclosure does not remedy a wrong treatment.', key: true },
      { value: 'c', mistake: 'Confused a wrong treatment with a revised estimate.', why: 'A revised estimate rests on new information; a wrong treatment is an error.' },
      { value: 'd', mistake: 'Thought disclosure replaces recording the item.', why: 'The item must still be recognised correctly in the accounts.' },
    ],
  },
  {
    ...hwBase(8, 'c8'),
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'An Accounting Standard and the law governing Malabar Spice Exporters require different treatments of an item. Which should the firm follow?' },
    conventions: [],
    hints: ['Standards are framed within the law.'],
    working: [{ title: 'Rule', text: 'Where a standard conflicts with the law, the law prevails.' }],
    explanation: 'The law prevails over an Accounting Standard; the standard cannot override it.',
    options: [
      { id: 'a', text: 'The Accounting Standard' },
      { id: 'b', text: 'Whichever gives the higher profit' },
      { id: 'c', text: 'The law' },
      { id: 'd', text: 'Either, as long as the choice is disclosed' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Thought standards rank above the law.', why: 'Accounting Standards cannot override the law.', key: true },
      { value: 'b', mistake: 'Chose the treatment by its effect on profit.', why: 'The effect on profit is never the test.' },
      { value: 'd', mistake: 'Thought disclosure makes either acceptable.', why: 'Disclosure does not make a treatment that breaks the law acceptable.' },
    ],
  },
  {
    ...hwBase(9, 'c1'),
    kind: 'numeric',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: 'During the year ended 31 March 2026, Vindhya Tiles spent the amounts below on its kiln. How much should be charged to the Profit and Loss Account?',
      tables: [
        {
          head: ['Item', 'Amount'],
          rows: [
            ['Relining the kiln with heat-saving bricks that raise its output by a fifth', r(240000)],
            ['Fitting charges for the new lining', r(18000)],
            ['Replacing a cracked burner with an identical one', r(14000)],
            ['Annual servicing of the kiln', r(9000)],
          ],
        },
      ],
    },
    conventions: ['Spending that improves the asset or adds to its capacity is capital; spending that keeps it in its usual condition is revenue.', FY_END, WHOLE_RUPEES],
    hints: ['Mark each item as an improvement or as upkeep.', 'Fitting charges for an improvement go with the improvement.'],
    working: [
      { title: 'Capital', text: `${r(240000)} + ${r(18000)} = ${r(258000)}.` },
      { title: 'Revenue', text: `${r(14000)} + ${r(9000)} = ${r(23000)}.` },
    ],
    explanation: `Only the like-for-like replacement and the servicing, ${r(23000)}, are revenue expenditure.`,
    unit: 'rupees',
    answer: 23000,
    tolerance: 0,
    display: r(23000),
    errors: [
      { value: 281000, mistake: 'Charged all spending on the kiln to profit.', why: 'The relining raises output and, with its fitting charges, is capital.', key: true },
      { value: 41000, mistake: 'Treated the fitting charges as revenue.', why: 'Fitting charges for an improvement are part of its cost.' },
      { value: 9000, mistake: 'Treated the burner replacement as an improvement.', why: 'An identical replacement only restores the kiln to its usual condition.' },
    ],
  },
  {
    ...hwBase(10, 'c4'),
    kind: 'numeric',
    difficulty: 'complex',
    marks: 2,
    prompt: {
      text: 'At 31 March 2026, Thar Cold Storage lists the claims below. What total amount of provisions should it recognise?',
      tables: [
        {
          head: ['Claim', 'Amount claimed', 'Best estimate if the claim succeeds', 'Chance the claim succeeds'],
          rows: [
            ['Customer claim for spoiled goods', r(600000), r(420000), 'Probable'],
            ['Disputed electricity demand', r(250000), r(250000), 'Possible'],
            ['Former employee’s claim', r(150000), r(90000), 'Remote'],
            ['Claim by the firm against an insurer', r(200000), r(200000), 'Probable'],
          ],
        },
      ],
    },
    conventions: [AS29, 'Each provision is measured at the best estimate of the amount payable.', WHOLE_RUPEES],
    hints: ['Only probable claims against the firm are provided for, at the best estimate.'],
    working: [{ title: 'Probable claims against the firm', text: `Customer claim: ${r(420000)}.` }],
    explanation: `Only the customer claim is a probable outflow; it is provided for at ${r(420000)}.`,
    unit: 'rupees',
    answer: 420000,
    tolerance: 0,
    display: r(420000),
    errors: [
      { value: 670000, mistake: 'Provided for claims that are only possible.', why: 'A possible outflow is disclosed, not provided for.', key: true },
      { value: 600000, mistake: 'Used the amount claimed.', why: 'A provision is measured at the best estimate.' },
      { value: 220000, mistake: 'Netted the firm’s own claim against the provision.', why: 'A contingent asset is not recognised, so it cannot reduce a provision.' },
    ],
  },
  {
    ...hwBase(11, 'c1'),
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'Explain the difference between capital expenditure and revenue expenditure, with one example of each, and state the effect on profit of treating one as the other.' },
    conventions: [],
    hints: ['Cover the benefit period, the treatment in the accounts, examples and the effect of a mistake.'],
    working: [{ title: 'Plan the answer', text: 'One point at a time: benefit, treatment, examples, effect of an error.' }],
    explanation: 'Capital expenditure brings benefit beyond the year and goes to the Balance Sheet; revenue expenditure is used up in the year and is charged to profit. Mixing them up misstates both profit and assets.',
    steps: [
      { text: 'Benefit: capital expenditure buys or improves an asset, or brings it into use, and benefits several years; revenue expenditure is used up within the year or keeps an asset in its usual condition.', marks: 1 },
      { text: 'Treatment: capital expenditure is shown as an asset and reaches profit only through depreciation; revenue expenditure is charged to the Trading or Profit and Loss Account.', marks: 1 },
      { text: 'Examples: buying a machine and paying for its installation is capital; repairs, wages for production and rent are revenue.', marks: 1 },
      { text: 'Effect of errors: capital charged to revenue understates profit and assets; revenue treated as capital overstates profit and assets.', marks: 1 },
    ],
  },
  {
    ...hwBase(12, 'c4'),
    kind: 'long',
    difficulty: 'complex',
    marks: 5,
    prompt: { text: 'Distinguish between a provision and a contingent liability under AS 29, and explain how a contingent asset is treated.' },
    conventions: [AS29],
    hints: ['Compare the conditions, the treatment and the measurement; then turn to the asset side.'],
    working: [{ title: 'Plan the answer', text: 'Conditions for a provision, what makes something contingent, treatment of each, then contingent assets.' }],
    explanation: 'A provision is a recognised liability for a probable, measurable outflow; a contingent liability is only disclosed (unless remote); a contingent asset is neither recognised nor disclosed until the inflow is virtually certain.',
    steps: [
      { text: 'Provision: a present obligation from a past event, a probable outflow, and a reliable estimate; it is recognised at the best estimate of the amount payable.', marks: 1 },
      { text: 'Contingent liability: a possible obligation depending on an uncertain future event, or a present obligation whose outflow is not probable or cannot be measured reliably.', marks: 1 },
      { text: 'Treatment: a provision is recognised in the Balance Sheet; a contingent liability is not recognised but disclosed in the notes, unless the possibility of an outflow is remote.', marks: 1 },
      { text: 'Contingent asset: a possible asset depending on an uncertain future event; it is not recognised and not disclosed in the financial statements, though it is usually mentioned in the report of the approving authority when an inflow is probable.', marks: 1 },
      { text: 'When the inflow becomes virtually certain, the asset is no longer contingent and the asset and the related income are recognised.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: capital or revenue, and what may happen'),
  cardsLevel(T, 2, 'Cards: tests, rules and standards'),
  questionLevel(T, 3, 'recognition', 'Spot the class', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 5, 6),
  }),
  questionLevel(
    T,
    4,
    'guided',
    'Guided practice',
    6,
    0.7,
    { kinds: ['tf', 'mcq', 'numeric', 'set'], difficulty: ['medium'], handwrittenIds: hw(2, 7) },
    { hintsOpen: true },
  ),
  questionLevel(T, 5, 'practice', 'Classification and profit', 8, 0.7, {
    templateIds: [
      'A02.num-capex-charged-to-revenue',
      'A02.num-repair-or-improvement',
      'A02.num-revenue-receipts',
      'A02.mcq-which-revenue-expenditure',
      'A02.set-classify-six',
    ],
    handwrittenIds: hw(9),
  }),
  questionLevel(T, 6, 'medium', 'Policies, estimates and measurement', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium'],
    conceptIds: ['c4', 'c5', 'c6', 'c7', 'c8'],
    handwrittenIds: hw(4, 8),
  }),
  questionLevel(T, 7, 'complex', 'Harder problems', 6, 0.7, {
    difficulty: ['complex'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 8, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'set'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 9, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 10, 'long', 'Exam-length questions', 3, 0.6, {
    templateIds: ['A02.set-classify-six'],
    handwrittenIds: hw(11, 12),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Capital expenditure', definition: 'Spending that buys a fixed asset, improves it, or brings it into use, with benefit beyond the current year.' },
  { term: 'Revenue expenditure', definition: 'Spending whose benefit is used up within the year, or that keeps an asset in its usual condition.' },
  { term: 'Capital receipt', definition: 'Money that is not earned in the normal course of business, such as a loan, fresh capital or the sale proceeds of a fixed asset.' },
  { term: 'Revenue receipt', definition: 'Money earned in the normal course of business, such as sales, interest, rent or commission.' },
  { term: 'Deferred revenue expenditure', definition: 'Revenue spending whose benefit may last several years; under the current standards it is written off when incurred unless a standard allows an asset.' },
  { term: 'Provision', definition: 'A liability of uncertain timing or amount, recognised when an outflow is probable and can be reliably estimated.' },
  { term: 'Contingent liability', definition: 'A possible obligation, or one whose outflow is not probable or cannot be measured; disclosed in the notes unless the outflow is remote.' },
  { term: 'Contingent asset', definition: 'A possible asset depending on an uncertain future event; not recognised or disclosed in the financial statements until the inflow is virtually certain.' },
  { term: 'Accounting policies', definition: 'The specific accounting principles, and the methods of applying them, adopted in preparing and presenting financial statements.' },
  { term: 'Accounting estimate', definition: 'A judgement about a figure that cannot be measured exactly, such as a useful life or a provision rate.' },
  { term: 'Measurement basis', definition: 'The basis on which an item is valued: historical cost, current cost, realisable (settlement) value or present value.' },
  { term: 'Accounting Standards', definition: 'Written rules on recognising, measuring, presenting and disclosing items, which narrow the alternatives so statements are comparable.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U1',
    unitTitle: 'Theoretical Framework',
    title: 'Capital and revenue; contingent assets and liabilities; accounting policies; measurement and estimates; accounting standards',
    summary:
      'Sorting spending and receipts into capital and revenue and seeing the effect on profit; the current treatment of deferred revenue expenditure; provisions, contingent liabilities and contingent assets; choosing and changing accounting policies; measurement bases; changes in estimates; and what Accounting Standards are for.',
    order: 2,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
