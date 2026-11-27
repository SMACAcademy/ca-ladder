/**
 * E16 Budget, public debt and fiscal policy: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Conventions: fiscal deficit = total expenditure − (revenue
 * receipts + non-debt capital receipts); primary deficit = fiscal deficit − net interest liabilities
 * (interest payments − interest received; just interest payments where no interest received is given);
 * revenue deficit = revenue expenditure − revenue receipts; effective revenue deficit = revenue
 * deficit − grants for creation of capital assets. FRBM targets and actual deficit or debt figures
 * are taught as mechanisms; none is printed.
 */
import { formatRupees } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E16';
const HW = 'hw';

/** '₹ 1,20,000 crore' */
const cr = (n: number) => `${formatRupees(n)} crore`;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The budget and how it is passed',
    oneLiner: 'The annual financial statement is presented, demands for grants are voted, and the Appropriation and Finance Bills authorise spending and taxes.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Revenue and capital receipts and spending',
    oneLiner: 'Capital items create or reduce a liability or an asset; anything that does neither is on the revenue account.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Revenue, fiscal and primary deficits',
    oneLiner: 'Fiscal deficit = total expenditure − revenue receipts − non-debt capital receipts; primary deficit = fiscal deficit − net interest.',
    links: ['c2', 'c4', 'c8'],
  },
  {
    id: 'c4',
    title: 'Public debt and its management',
    oneLiner: 'Internal debt moves income within the country, external debt sends resources abroad; good management keeps cost and risk low.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c5',
    title: 'Fiscal policy: aims, types and tools',
    oneLiner: 'Spending, taxes and borrowing are used for growth, jobs, stable prices and fairer incomes: expansionary in a slump, contractionary in a boom.',
    links: ['c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Automatic stabilisers',
    oneLiner: 'Progressive taxes and unemployment benefits damp swings in income without any new decision.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Crowding out',
    oneLiner: 'Borrowing-financed government spending raises interest rates and displaces some private investment.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c8',
    title: 'The FRBM Act',
    oneLiner: 'A fiscal rule: deficit targets, limits on borrowing from the central bank, statements to Parliament, reviews and an escape clause.',
    links: ['c3', 'c1'],
  },
];

// ---------------------------------------------------------------- the story budget

/** One year of an imaginary government's budget, in ₹ crore. */
const S = { rr: 150000, revExp: 180000, interest: 40000, grants: 10000, capExp: 60000, rec: 4000, dis: 6000 };
const sRd = S.revExp - S.rr;
const sErd = sRd - S.grants;
const sFd = S.revExp + S.capExp - S.rr - S.rec - S.dis;
const sPd = sFd - S.interest;

/** The crowding-out chain: four boxes joined by arrows. */
function chainDiagram(): string {
  const boxes = ['Government borrows more', 'Demand for loanable funds rises', 'Interest rates rise', 'Private investment falls'];
  const parts: string[] = [];
  boxes.forEach((label, i) => {
    const y = 12 + i * 60;
    parts.push(`<rect x="30" y="${y}" width="280" height="32" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/>`);
    parts.push(`<text x="170" y="${y + 21}" text-anchor="middle">${label}</text>`);
    if (i < boxes.length - 1) {
      parts.push(`<line x1="170" y1="${y + 32}" x2="170" y2="${y + 58}" stroke="currentColor" stroke-width="1.5"/>`);
      parts.push(`<path d="M165 ${y + 52} L170 ${y + 59} L175 ${y + 52}" fill="none" stroke="currentColor" stroke-width="1.5"/>`);
    }
  });
  return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 240">', '<g fill="currentColor" font-size="13">', ...parts, '</g>', '</svg>'].join('');
}

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E16:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `A government’s total expenditure is ${cr(250000)}. Its revenue receipts are ${cr(190000)}, recovery of loans ${cr(3000)}, disinvestment proceeds ${cr(7000)} and market borrowings ${cr(30000)}. What is the fiscal deficit?`,
    },
    conventions: ['All figures are budget figures of one financial year.'],
    hints: ['Subtract every receipt that creates no liability; borrowing is what fills the gap.'],
    working: [
      { title: 'Receipts other than borrowing', text: `${cr(190000)} + ${cr(3000)} + ${cr(7000)} = ${cr(200000)}` },
      { title: 'Fiscal deficit', text: `${cr(250000)} − ${cr(200000)} = ${cr(50000)}` },
    ],
    explanation: `The government must borrow ${cr(50000)}; the market borrowings of ${cr(30000)} finance part of it and are not subtracted.`,
    options: [
      { id: 'a', text: cr(20000) },
      { id: 'b', text: cr(50000) },
      { id: 'c', text: cr(60000) },
      { id: 'd', text: cr(53000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Subtracted market borrowings as if they were a non-debt receipt.', why: 'Borrowing finances the fiscal deficit; subtracting it hides the gap.', key: true },
      { value: 'c', mistake: 'Subtracted only revenue receipts.', why: 'Recovery of loans and disinvestment proceeds are non-debt capital receipts and are subtracted too.' },
      { value: 'd', mistake: 'Left the recovery of loans out of the receipts.', why: 'A recovery of loans brings money in without new borrowing, so it reduces the fiscal deficit.' },
    ],
  },
  {
    id: 'lesson:E16:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'The central government gives a grant to a state government to build hospitals. How does the central government classify this grant?' },
    conventions: [],
    hints: ['Ask whether the central government itself gets an asset.'],
    working: [{ title: 'Test', text: 'The hospitals belong to the state; the centre gets no asset and reduces no liability.' }],
    explanation: 'For the government that gives it, the grant is revenue expenditure, even though assets are built with it. That is why the effective revenue deficit takes such grants out.',
    options: [
      { id: 'a', text: 'Capital expenditure' },
      { id: 'b', text: 'Capital receipt' },
      { id: 'c', text: 'Revenue expenditure' },
      { id: 'd', text: 'Revenue receipt' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Thought the grant is capital expenditure because hospitals are built with it.', why: 'The hospitals are the state’s assets, not the centre’s.', key: true },
      { value: 'b', mistake: 'Treated a payment as a receipt.', why: 'The centre pays the grant out; it receives nothing.' },
      { value: 'd', mistake: 'Treated a payment as a receipt.', why: 'The grant is money going out of the central government.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One year of a government’s budget**',
      `A government expects revenue receipts (taxes, fees, interest and dividends) of ${cr(S.rr)} next year. Its revenue expenditure (salaries, subsidies, pensions, interest on its debt) will be ${cr(S.revExp)}, of which ${cr(S.interest)} is interest and ${cr(S.grants)} is grants to states for building schools.`,
      '',
      `It also plans ${cr(S.capExp)} of capital expenditure on railways and roads. On the capital side it expects to get back ${cr(S.rec)} of loans it had given and to sell shares in public sector companies for ${cr(S.dis)}.`,
      '',
      `Its running costs alone exceed its revenue by ${cr(sRd)}. Counting everything it spends and everything it receives without borrowing, it is short by ${cr(sFd)}, and that is the amount it must borrow. Half of that borrowing, ${cr(S.interest)}, only pays interest on what it borrowed in earlier years.`,
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Revenue or capital: the test and some examples',
      head: ['Class', 'The test', 'Examples'],
      rows: [
        ['Revenue receipt', 'Creates no liability and reduces no asset', 'Taxes, fees and fines, interest received, dividends'],
        ['Capital receipt', 'Creates a liability or reduces an asset', 'Borrowings, small savings, recovery of loans, disinvestment'],
        ['Revenue expenditure', 'Creates no asset and reduces no liability', 'Salaries, pensions, subsidies, interest paid, grants to states'],
        ['Capital expenditure', 'Creates an asset or reduces a liability', 'Roads and railways, loans given, repayment of loans, shares bought'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why borrowing is never subtracted in the fiscal deficit**',
      'The fiscal deficit measures how much the government has to borrow. Borrowing is the answer, not one of the receipts that reduce it: subtract it, and a large gap shrinks on paper while the debt keeps growing.',
      'Recovery of loans and disinvestment are different. They bring money in without any new liability, so they really do reduce the need to borrow. That is why they are called non-debt capital receipts.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: the four deficits of the story budget',
    steps: [
      { title: 'Revenue deficit', md: `Revenue expenditure − revenue receipts = ${cr(S.revExp)} − ${cr(S.rr)} = ${cr(sRd)}.` },
      { title: 'Effective revenue deficit', md: `Revenue deficit − grants for creation of capital assets = ${cr(sRd)} − ${cr(S.grants)} = ${cr(sErd)}.` },
      {
        title: 'Fiscal deficit',
        md: `Total expenditure − (revenue receipts + non-debt capital receipts) = (${cr(S.revExp)} + ${cr(S.capExp)}) − (${cr(S.rr)} + ${cr(S.rec)} + ${cr(S.dis)}) = ${cr(sFd)}.`,
      },
      { title: 'Primary deficit', md: `Fiscal deficit − interest payments = ${cr(sFd)} − ${cr(S.interest)} = ${cr(sPd)}.` },
      { title: 'Reading them', md: 'A revenue deficit means borrowing for current spending. A primary deficit of zero would mean the government borrows only to pay interest on past debt.' },
    ],
  },
  {
    type: 'text',
    md: [
      '**The rest of the topic in brief**',
      '• **Budget process**: the annual financial statement is laid before Parliament; the Lok Sabha votes the demands for grants (charged expenditure, such as interest on debt, is discussed but not voted); the Appropriation Bill authorises withdrawal from the Consolidated Fund of India and the Finance Bill gives effect to tax proposals. A vote on account covers the start of the year when the budget is not yet passed; a supplementary grant tops up an amount during the year.',
      '• **Public debt**: internal debt is owed to residents and mainly moves income from taxpayers to bondholders; external debt sends resources abroad when it is serviced. Treasury bills are short-term, dated securities long-term; ways and means advances cover short gaps. Debt is redeemed through sinking funds, conversion to lower interest and refunding.',
      '• **Fiscal policy** uses public expenditure, taxation and borrowing for growth, full employment, price stability, fairer distribution and external balance: **expansionary** (more spending, lower taxes) in a slump, **contractionary** in a boom. Discretionary measures need new decisions and act with time lags.',
      '• **Automatic stabilisers**, such as progressive income tax and unemployment benefits, damp swings with no new decision: the deficit widens in a slump and narrows in a boom.',
      '• **Crowding out**: borrowing-financed spending raises interest rates and displaces private investment; it is large at full employment and small in a deep recession. The opposite, **crowding in**, is when public investment such as roads and power makes private investment more profitable, so private investment rises.',
      '• **FRBM Act, 2003**: as first passed, targets to cut the fiscal deficit and eliminate the revenue deficit; limits on borrowing from the Reserve Bank of India, fiscal policy statements with the budget, reviews within the year, and an escape clause for national security or a national calamity. Amendments in 2018 added a ceiling on debt, kept the fiscal deficit as the operational target and dropped the revenue deficit target.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: chainDiagram(),
    alt: 'A chain of four boxes from top to bottom joined by arrows: the government borrows more; the demand for loanable funds rises; interest rates rise; private investment falls. This is crowding out.',
  },
  {
    type: 'why',
    md: [
      '**Why a fiscal rule needs an escape clause**',
      'A rule that can never bend breaks in a crisis: in a war or a calamity the government must spend, and a rigid target would force cuts at the worst moment. So the FRBM Act allows a deviation on stated grounds, but makes the government explain it to Parliament and show the way back.',
      'Automatic stabilisers point the same way: in a slump the deficit should widen, and in a boom it should shrink.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E16.card-${String(n).padStart(2, '0')}`,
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
    'Annual financial statement',
    'The budget: the statement of the government’s estimated receipts and expenditure for the coming financial year, laid before Parliament. It is split into a revenue budget and a capital budget.',
    'A budget for the year ahead shows estimated taxes, borrowings, salaries and capital projects; actual figures appear later in the accounts.',
    'Thinking the budget reports the actual figures of the year gone by.',
  ),
  card(
    2,
    'c1',
    'Appropriation Bill and Finance Bill',
    'The Appropriation Bill authorises the government to withdraw the voted and charged amounts from the Consolidated Fund of India. The Finance Bill gives legal effect to the tax proposals.',
    'A higher customs duty on gold announced in the budget is given effect by the Finance Bill; the money for a ministry’s schemes leaves the Consolidated Fund under the Appropriation Act.',
    'Swapping the two Bills: the Finance Bill is about taxes, the Appropriation Bill about spending.',
  ),
  card(
    3,
    'c1',
    'Vote on account, supplementary grant, charged expenditure',
    'A vote on account lets the government draw money for part of the year until the budget is passed. A supplementary grant adds money during the year. Charged expenditure, such as interest on public debt, is discussed but not voted.',
    'In an election year Parliament passes a vote on account for the first months; a flood later in the year needs a supplementary grant for relief.',
    'Thinking interest on public debt must be voted each year like other demands.',
  ),
  card(
    4,
    'c2',
    'Revenue or capital receipt?',
    'A capital receipt creates a liability (borrowings, small savings) or reduces an asset (recovery of loans, disinvestment). A revenue receipt does neither (taxes, fees, interest and dividends received).',
    `Getting back ${cr(5000)} of loans given to states reduces the government’s assets, so it is a capital receipt; the ${cr(800)} of interest on those loans is a revenue receipt.`,
    'Calling a recovery of loans a revenue receipt because money comes in.',
  ),
  card(
    5,
    'c2',
    'Revenue or capital expenditure?',
    'Capital expenditure creates an asset (roads, loans given, shares bought) or reduces a liability (repaying a loan). Revenue expenditure does neither (salaries, pensions, subsidies, interest paid).',
    `Building a railway line for ${cr(12000)} is capital expenditure; repairing an existing highway for ${cr(900)} is revenue expenditure.`,
    'Treating interest paid as capital expenditure because it arises from borrowing.',
  ),
  card(
    6,
    'c2',
    'Grants to states for building assets',
    'For the government that gives them, grants for creation of capital assets are revenue expenditure: the assets belong to the receiver. They are taken out of the revenue deficit to give the effective revenue deficit.',
    `A grant of ${cr(3000)} from the centre for state hospitals is the centre’s revenue expenditure.`,
    'Calling the grant capital expenditure because buildings are put up with it.',
  ),
  card(
    7,
    'c3',
    'Revenue deficit and effective revenue deficit',
    'Revenue deficit = revenue expenditure − revenue receipts. Effective revenue deficit = revenue deficit − grants for creation of capital assets.',
    `Revenue expenditure ${cr(180000)}, revenue receipts ${cr(150000)}, grants for capital assets ${cr(10000)}: revenue deficit ${cr(30000)}, effective revenue deficit ${cr(20000)}.`,
    'Counting the recovery of loans among revenue receipts.',
  ),
  card(
    8,
    'c3',
    'Fiscal deficit',
    'Fiscal deficit = total expenditure − (revenue receipts + non-debt capital receipts). It equals the government’s borrowing and other liabilities for the year.',
    `Total expenditure ${cr(240000)}, revenue receipts ${cr(150000)}, recovery of loans ${cr(4000)}, disinvestment ${cr(6000)}: fiscal deficit ${cr(80000)}.`,
    'Subtracting borrowings as if they were a capital receipt that reduces the deficit.',
  ),
  card(
    9,
    'c3',
    'Primary deficit',
    'Primary deficit = fiscal deficit − net interest liabilities, where net interest liabilities = interest payments − interest received on the government’s own lending. With no interest received given, that is fiscal deficit − interest payments. It shows the borrowing needed for spending other than interest on past debt. (Union budget documents take out interest payments in full; a question that uses that basis says so.)',
    `Fiscal deficit ${cr(80000)} and interest payments ${cr(40000)}: primary deficit ${cr(40000)}.`,
    'Forgetting to subtract interest, or ignoring interest received when it is given.',
  ),
  card(
    10,
    'c4',
    'Internal and external debt',
    'Internal debt is owed to lenders within the country: servicing it moves income from taxpayers to bondholders. External debt is owed abroad: servicing it sends real resources out of the country.',
    `Paying ${cr(2000)} of interest to domestic banks keeps the money at home; repaying ${cr(2000)} to a foreign lender sends it abroad.`,
    'Saying internal debt has no cost at all because “we owe it to ourselves”.',
  ),
  card(
    11,
    'c4',
    'Managing and redeeming public debt',
    'Debt management aims to raise what the government needs at low cost over the medium term with prudent risk. Debt is redeemed through a sinking fund, conversion to a lower interest rate, or refunding with new loans.',
    `Replacing ${cr(10000)} of 9% bonds with 7% bonds is conversion: interest falls from ${cr(900)} to ${cr(700)} a year.`,
    'Mixing up conversion (lower interest) with refunding (new loans to repay maturing ones).',
  ),
  card(
    12,
    'c5',
    'Expansionary and contractionary fiscal policy',
    'In a slump the government raises spending or cuts taxes (expansionary); in a boom with rising prices it cuts spending or raises taxes (contractionary).',
    `To lift demand in a recession, a government raises spending on public works by ${cr(15000)}.`,
    'Raising taxes in a recession or cutting them in an inflationary boom.',
  ),
  card(
    13,
    'c5',
    'Spending and tax multipliers',
    'With lump-sum taxes, the spending multiplier is 1 ÷ (1 − MPC) and the tax multiplier is MPC ÷ (1 − MPC), smaller because part of a tax cut is saved.',
    `With an MPC of 0.75, extra spending of ${cr(4000)} raises income by ${cr(16000)}; a tax cut of ${cr(4000)} raises it by ${cr(12000)}.`,
    'Using the spending multiplier for a tax cut.',
  ),
  card(
    14,
    'c6',
    'Automatic stabilisers',
    'Built-in features of taxes and spending, such as progressive income tax and unemployment benefits, that damp swings in income without any new decision. They make the deficit widen in a slump and narrow in a boom.',
    `When incomes rise by 10%, a progressive income tax raises collections by more than 10%, say from ${cr(1000)} to ${cr(1150)}, cooling the boom.`,
    'Calling a one-time stimulus package an automatic stabiliser.',
  ),
  card(
    15,
    'c7',
    'Crowding out',
    'Government spending financed by borrowing raises the demand for loanable funds and interest rates, so private investment falls. It is large at full employment, small in a deep recession with idle savings. The opposite, crowding in, is public investment raising private investment.',
    `Government spending rises by ${cr(10000)}, and private investment falls by ${cr(4000)}: partial crowding out.`,
    'Thinking government borrowing leaves private investment untouched.',
  ),
  card(
    16,
    'c8',
    'FRBM Act, 2003',
    'A fiscal rule for the central government: targets to cut the fiscal deficit and (as first passed) eliminate the revenue deficit, limits on borrowing from the Reserve Bank of India, fiscal policy statements laid with the budget, reviews within the year, and an escape clause for specified grounds. Amendments in 2018 added a ceiling on debt and dropped the revenue deficit target. Its aims: fairness between generations, long-run stability, better coordination of fiscal and monetary policy, and open fiscal operations.',
    `A budget that meets its fiscal deficit target only by cutting ${cr(20000)} of capital expenditure keeps the number but misses the Act’s purpose.`,
    'Thinking the Act sets tax rates, or that its targets can never be exceeded.',
  ),
  card(
    17,
    'c1',
    'Funds, speech and timetable of the Union budget',
    'The annual financial statement shows receipts and spending under the Consolidated Fund of India (all revenue, loans raised and loan repayments; spent only as Parliament appropriates), the Contingency Fund (advances for urgent unforeseen spending) and the Public Account (money held as banker, such as provident funds). The budget speech has Part A (the economy and spending plans) and Part B (tax proposals). The budget is presented on 1 February, and the railway budget has been part of it, since 2017-18. On the last allotted day the guillotine puts all remaining demands to the vote. The Finance Bill must pass within 75 days, and the Rajya Sabha must return a money bill within 14 days.',
    'Employees’ provident fund money held by the government sits in the Public Account; flood relief needed at once can be advanced from the Contingency Fund.',
    'Thinking money in the Public Account belongs to the government.',
  ),
  card(
    18,
    'c4',
    'Who manages India’s public debt',
    'The Reserve Bank manages marketable internal debt (dated securities and treasury bills) of the centre and the states through its Internal Debt Management Department, and gives states ways and means advances for short gaps in cash. External debt, mostly long-term loans from multilateral bodies, is managed by the Department of Economic Affairs of the Ministry of Finance. The aim is to meet financing needs at the lowest long-run cost and prudent risk while developing the bond market; retail investors can buy government securities directly through the Reserve Bank.',
    'A state short of cash for a week draws a ways and means advance from the Reserve Bank instead of selling a bond.',
    'Thinking the Reserve Bank manages the government’s borrowing from foreign governments.',
  ),
  card(
    19,
    'c5',
    'Lags and limits of fiscal policy',
    'Recognition lag (seeing the need), decision lag (choosing the measure), implementation lag (passing and applying it) and impact lag (waiting for results) can make a measure badly timed. Spending on defence or half-built projects is hard to cut, large public works take long to start or stop, high taxes or generous benefits can weaken incentives, and deficit financing in a poor economy can push up prices.',
    'A stimulus approved a year after a slump began starts to work just as the recovery is under way, adding to inflation.',
    'Thinking fiscal policy acts as soon as it is announced.',
  ),
  card(
    20,
    'c5',
    'Fiscal policy for growth and fairness',
    'Beyond managing demand, spending on infrastructure, education, health and research raises supply in the long run, and taxes that reward investment help growth. For fairness: progressive direct taxes, heavier indirect taxes on luxuries and lighter ones on necessities, and spending on poverty programmes, subsidised essentials and social security. Very high marginal tax rates or very generous benefits can reduce work and saving.',
    'A new rural road raises farm incomes for years; free school meals raise the incomes of poor households now.',
    'Thinking fiscal policy can only manage short-run demand.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: { text: s.text },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const YEAR = 'All figures are budget figures of one financial year.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of these is a capital receipt of the government?',
    conventions: [],
    hints: ['A capital receipt creates a liability or reduces an asset.'],
    working: [['Test', 'Selling shares in a public sector company reduces the government’s assets.']],
    explanation: 'Disinvestment proceeds are a capital receipt: the government gives up shares it owned.',
    options: ['Dividends from public sector companies', 'Disinvestment proceeds', 'Interest received on loans to states', 'GST collected'],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought a dividend is a capital receipt because it comes from an investment.', why: 'The government still holds the shares; the dividend is income on them.', key: true },
      c: { mistake: 'Thought interest on a loan is a capital item.', why: 'Interest is income; the loan itself stays as an asset.' },
      d: { mistake: 'Classed a tax as a capital receipt.', why: 'A tax creates no liability and reduces no asset.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c3',
    difficulty: 'easy',
    text: `A government’s revenue receipts are ${cr(240000)}, its revenue expenditure ${cr(285000)}, recovery of loans ${cr(7000)} and capital expenditure ${cr(70000)}. What is the revenue deficit?`,
    conventions: [YEAR],
    hints: ['Revenue deficit = revenue expenditure − revenue receipts.'],
    working: [['Revenue deficit', `${cr(285000)} − ${cr(240000)} = ${cr(45000)}`]],
    explanation: `Only the revenue account counts: revenue expenditure exceeds revenue receipts by ${cr(45000)}.`,
    options: [cr(38000), cr(115000), cr(45000), cr(108000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Classed the recovery of loans as a revenue receipt.', why: 'Getting a loan back reduces an asset, so it is a capital receipt.', key: true },
      b: { mistake: 'Added capital expenditure to revenue expenditure.', why: 'Capital expenditure belongs to the capital account.' },
      d: { mistake: 'Worked out total expenditure less revenue receipts and the recovery of loans.', why: 'That mixes in the capital account; the revenue deficit uses revenue items only.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: `A government’s fiscal deficit is ${cr(96000)}. It pays ${cr(52000)} of interest on its debt and receives ${cr(3000)} of interest on loans it has given. What is the primary deficit?`,
    conventions: [YEAR, 'Primary deficit = fiscal deficit − net interest liabilities (interest payments − interest received).'],
    hints: ['Net interest liabilities = interest paid − interest received.', 'Primary deficit = fiscal deficit − net interest liabilities.'],
    working: [
      ['Net interest liabilities', `${cr(52000)} − ${cr(3000)} = ${cr(49000)}`],
      ['Primary deficit', `${cr(96000)} − ${cr(49000)} = ${cr(47000)}`],
    ],
    explanation: `Without the net interest on past debt, the government would need to borrow ${cr(47000)}.`,
    options: [cr(96000), cr(44000), cr(145000), cr(47000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Did not subtract interest at all.', why: 'That is the fiscal deficit itself.' },
      b: { mistake: 'Took out interest payments in full, without netting interest received.', why: 'The primary deficit takes out net interest liabilities: interest paid less interest received.', key: true },
      c: { mistake: 'Added net interest liabilities.', why: 'Interest is taken out of the fiscal deficit, not added.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'medium',
    text: `A government’s total expenditure is ${cr(360000)}. Its revenue receipts are ${cr(270000)}, recovery of loans ${cr(5000)}, disinvestment proceeds ${cr(15000)} and market borrowings ${cr(50000)}. What is the fiscal deficit?`,
    conventions: [YEAR],
    hints: ['Fiscal deficit = total expenditure − (revenue receipts + non-debt capital receipts).'],
    working: [
      ['Receipts other than borrowing', `${cr(270000)} + ${cr(5000)} + ${cr(15000)} = ${cr(290000)}`],
      ['Fiscal deficit', `${cr(360000)} − ${cr(290000)} = ${cr(70000)}`],
    ],
    explanation: `The government must borrow ${cr(70000)}; market borrowings finance part of it and are not subtracted.`,
    options: [cr(20000), cr(75000), cr(90000), cr(70000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Subtracted market borrowings as if they were a non-debt receipt.', why: 'Borrowing finances the deficit, so it cannot also reduce it.', key: true },
      b: { mistake: 'Left the recovery of loans out of the receipts.', why: 'A recovery of loans is a non-debt capital receipt.' },
      c: { mistake: 'Subtracted only revenue receipts.', why: 'The non-debt capital receipts are subtracted too.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: `A government’s revenue receipts are ${cr(190000)} and its revenue expenditure is ${cr(230000)}, which includes ${cr(12000)} of grants for creation of capital assets. It also recovers ${cr(6000)} of loans. What is the effective revenue deficit?`,
    conventions: [YEAR],
    hints: ['Find the revenue deficit first, then take out the grants for creation of capital assets.'],
    working: [
      ['Revenue deficit', `${cr(230000)} − ${cr(190000)} = ${cr(40000)}`],
      ['Effective revenue deficit', `${cr(40000)} − ${cr(12000)} = ${cr(28000)}`],
    ],
    explanation: `${cr(28000)} of the revenue deficit pays for spending that creates no asset anywhere.`,
    options: [cr(40000), cr(28000), cr(52000), cr(22000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Did not subtract the grants for creation of capital assets.', why: 'That is the revenue deficit.', key: true },
      c: { mistake: 'Added the grants instead of subtracting them.', why: 'The grants are already in revenue expenditure; the effective measure removes them.' },
      d: { mistake: 'Classed the recovery of loans as a revenue receipt.', why: 'A recovery of loans is a capital receipt.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c1',
    difficulty: 'medium',
    text: 'Elections are due and Parliament cannot pass the full budget before the financial year begins. How does the government get money to run its ministries for the first few months?',
    conventions: [],
    hints: ['Look for the approval that bridges the time until the full budget is passed.'],
    working: [['Match', 'A vote on account lets the government draw money for part of the year until the budget is passed.']],
    explanation: 'A vote on account keeps the government running until the full budget is passed.',
    options: ['A supplementary grant', 'A cut motion', 'The Finance Bill', 'A vote on account'],
    answer: 'd',
    errors: {
      a: { mistake: 'Confused a vote on account with a supplementary grant.', why: 'A supplementary grant tops up an amount already approved, later in the year.', key: true },
      b: { mistake: 'Picked a motion that reduces a demand.', why: 'A cut motion proposes reducing a demand; it grants no money.' },
      c: { mistake: 'Picked the Bill for taxes.', why: 'The Finance Bill gives effect to tax proposals; it does not authorise spending.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Why does external debt place a heavier burden on a country than internal debt of the same size?',
    conventions: [],
    hints: ['Ask where the interest and repayments go.'],
    working: [['Burden', 'Servicing external debt sends resources abroad; servicing internal debt moves income between residents.']],
    explanation: 'External debt is a real burden on the whole country because repaying it transfers resources to lenders abroad.',
    options: [
      'Servicing it sends resources out of the country, while internal debt moves income between residents.',
      'External debt never has to be repaid.',
      'Internal debt carries no interest.',
      'External debt is always cheaper, so more of it is taken.',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Thought external debt is never repaid.', why: 'External loans carry interest and must be repaid.', key: true },
      c: { mistake: 'Thought internal debt is interest-free.', why: 'Government bonds held at home pay interest too.' },
      d: { mistake: 'Explained the burden by the interest rate.', why: 'The extra burden comes from resources leaving the country, not from the rate.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Which of these is an automatic stabiliser?',
    conventions: [],
    hints: ['An automatic stabiliser needs no new decision when the economy changes.'],
    working: [['Test', 'Unemployment benefits rise on their own as people lose jobs in a slump.']],
    explanation: 'Unemployment benefits act automatically: payments rise in a slump and fall in a boom under the rules already in place.',
    options: [
      'A special relief package passed in a recession',
      'A temporary cut in income tax rates',
      'Unemployment benefits paid to everyone who loses a job',
      'A new highway programme announced in a slowdown',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought any recession spending is automatic.', why: 'A relief package has to be designed and passed, so it is discretionary.' },
      b: { mistake: 'Treated a deliberate tax cut as a built-in stabiliser.', why: 'Cutting rates is a decision; a progressive tax stabilises with rates unchanged.', key: true },
      d: { mistake: 'Thought spending aimed at a slowdown must be automatic.', why: 'A new programme needs a fresh decision.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'In which case is crowding out likely to be smallest when the government borrows to raise its spending?',
    conventions: [],
    hints: ['Crowding out works through higher interest rates; ask when borrowing barely moves them.'],
    working: [['Reasoning', 'In a deep recession savings lie idle, so extra government borrowing hardly raises interest rates.']],
    explanation: 'Crowding out is smallest in a deep recession with idle savings and spare capacity.',
    options: [
      'The economy is at full employment.',
      'The economy is in a deep recession with idle savings.',
      'Private investment is very sensitive to interest rates.',
      'The market for loans is small and tight.',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought crowding out is smallest at full employment.', why: 'At full employment government demand competes directly for scarce funds and resources.', key: true },
      c: { mistake: 'Ignored the interest sensitivity of investment.', why: 'Sensitive investment falls more when rates rise.' },
      d: { mistake: 'Ignored the pressure on interest rates.', why: 'Heavy borrowing in a tight market pushes rates up sharply.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'Which of these does the Fiscal Responsibility and Budget Management Act, 2003 require of the central government?',
    conventions: [],
    hints: ['The Act is a rule for deficits, debt and openness.'],
    working: [['Recall', 'The Act sets deficit targets and requires fiscal policy statements to be laid before Parliament with the budget.']],
    explanation: 'Under the Act the government lays fiscal policy statements with the budget and works to deficit targets.',
    options: [
      'Fix the tax rates for the next five years',
      'Borrow its whole deficit from the Reserve Bank of India',
      'Stop all borrowing immediately',
      'Lay fiscal policy statements before Parliament with the budget',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought the Act sets tax rates.', why: 'Tax rates are set each year through the Finance Bill.', key: true },
      b: { mistake: 'Got the Act’s stance on central bank finance the wrong way round.', why: 'The Act restricts borrowing from the Reserve Bank of India.' },
      c: { mistake: 'Thought the Act bans borrowing.', why: 'It sets targets to reduce deficits, not an immediate end to borrowing.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c5',
    difficulty: 'complex',
    text: `The government raises its spending by ${cr(8000)} to fight a slowdown. The marginal propensity to consume is 0.75. By how much does equilibrium national income rise?`,
    conventions: ['The economy is closed, taxes are lump-sum and prices and interest rates do not change.', 'Amounts in the options are rounded to the nearest crore.'],
    hints: ['Government spending multiplier = 1 ÷ (1 − MPC).'],
    working: [
      ['Multiplier', '1 ÷ (1 − 0.75) = 4'],
      ['Rise in income', `${cr(8000)} × 4 = ${cr(32000)}`],
    ],
    explanation: `Each rupee of spending is re-spent round after round, so income rises by four times the spending: ${cr(32000)}.`,
    options: [cr(24000), cr(10667), cr(32000), cr(6000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the tax multiplier for a rise in spending.', why: 'Spending enters demand in full in the first round, so its multiplier is 1 ÷ (1 − MPC).', key: true },
      b: { mistake: 'Divided by the MPC instead of by 1 − MPC.', why: 'The multiplier is 1 ÷ MPS.' },
      d: { mistake: 'Multiplied the spending by the MPC.', why: 'That is only the second round of spending.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one year of a budget'),
  cardsLevel(T, 2, 'Cards: budgets, deficits and policy'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E16.budget-term', 'E16.budget-funds-and-devices', 'E16.which-item-is-in-class', 'E16.deficit-meaning', 'E16.debt-term', 'E16.frbm-basics', 'E16.fiscal-policy-lag', 'E16.tf-budget-process', 'E16.tf-classification'],
    handwrittenIds: hwIds(1, 7, 10),
  }),
  questionLevel(T, 4, 'practice', 'First deficits', 10, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Budgets, classes and deficits', 10, 0.7, {
    templateIds: [
      'E16.budget-step',
      'E16.class-and-reason',
      'E16.revenue-expenditure-total',
      'E16.fiscal-deficit-table',
      'E16.primary-deficit-table',
      'E16.effective-revenue-deficit',
    ],
    handwrittenIds: hwIds(5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Debt and fiscal policy', 10, 0.7, {
    templateIds: [
      'E16.debt-burden-and-management',
      'E16.fiscal-objective',
      'E16.automatic-or-discretionary',
      'E16.crowding-out',
      'E16.tf-public-debt',
      'E16.tf-crowding-out',
    ],
    handwrittenIds: hwIds(8, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(11),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(4, 9, 11),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Annual financial statement', definition: 'The budget: the government’s estimated receipts and expenditure for the coming financial year, laid before Parliament.' },
  { term: 'Appropriation Bill', definition: 'The Bill that authorises withdrawal of the voted and charged amounts from the Consolidated Fund of India.' },
  { term: 'Finance Bill', definition: 'The Bill that gives legal effect to the government’s tax proposals for the year.' },
  { term: 'Vote on account', definition: 'An approval that lets the government draw money for part of the year until the full budget is passed.' },
  { term: 'Charged expenditure', definition: 'Expenditure that Parliament may discuss but does not vote on, such as interest on public debt.' },
  { term: 'Capital receipt', definition: 'A receipt that creates a liability or reduces an asset of the government.' },
  { term: 'Capital expenditure', definition: 'Spending that creates an asset or reduces a liability of the government.' },
  { term: 'Non-debt capital receipts', definition: 'Capital receipts that create no liability: recovery of loans and disinvestment proceeds.' },
  { term: 'Revenue deficit', definition: 'Revenue expenditure less revenue receipts.' },
  { term: 'Effective revenue deficit', definition: 'Revenue deficit less grants for creation of capital assets.' },
  { term: 'Fiscal deficit', definition: 'Total expenditure less revenue receipts and non-debt capital receipts; the government’s borrowing for the year.' },
  { term: 'Primary deficit', definition: 'Fiscal deficit less net interest liabilities (interest payments less interest received); fiscal deficit less interest payments when no interest is received.' },
  { term: 'Automatic stabiliser', definition: 'A built-in feature of taxes or spending, such as a progressive income tax, that damps swings in income without a new decision.' },
  { term: 'Crowding out', definition: 'The fall in private investment caused when government borrowing pushes up interest rates.' },
  { term: 'FRBM Act', definition: 'The Fiscal Responsibility and Budget Management Act, 2003: a rule-based framework for reducing the central government’s deficits and debt.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U7',
    unitTitle: 'Public Finance',
    title: 'Budget, public debt and fiscal policy',
    summary:
      'How the budget is prepared and passed, revenue and capital receipts and expenditure, the revenue, effective revenue, fiscal and primary deficits, public debt and its management, the aims, types and tools of fiscal policy, automatic stabilisers, crowding out and the FRBM Act.',
    order: 16,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
