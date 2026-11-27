/**
 * E14 Keynesian determination of national income: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Paper 4 conventions: amounts in ₹ crore, prices
 * constant with unused capacity, investment, government purchases and exports autonomous, taxes
 * lump sum unless a tax share t is stated, and the multiplier k = 1 ÷ (1 − MPC) = 1 ÷ MPS.
 */
import { formatRupees } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E14';
const HW = 'hw';

/** '₹ 1,560 crore'. */
const cr = (n: number) => `${formatRupees(n)} crore`;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Circular flow of income',
    oneLiner: 'Households sell factor services to firms for incomes and spend them on firms’ output; government and the rest of the world add more flows.',
    links: ['c8', 'c4'],
  },
  {
    id: 'c2',
    title: 'Consumption and saving functions',
    oneLiner: 'C = a + bY and S = −a + (1 − b)Y: MPC + MPS = 1 and APC + APS = 1, and saving is zero at the break-even income.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c3',
    title: 'Investment',
    oneLiner: 'Firms invest while the marginal efficiency of capital exceeds the rate of interest; in the simple model investment is autonomous.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c4',
    title: 'Two-sector equilibrium',
    oneLiner: 'Income settles where Y = C + I, or planned saving = planned investment: Y = (a + I) ÷ (1 − b).',
    links: ['c2', 'c5'],
  },
  {
    id: 'c5',
    title: 'The investment multiplier',
    oneLiner: 'A change in autonomous spending changes income by k times itself, k = 1 ÷ (1 − MPC) = 1 ÷ MPS.',
    links: ['c4', 'c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Three sectors: government and taxes',
    oneLiner: 'Y = C + I + G with C = a + b(Y − T): a lump-sum tax cuts spending by bT; a tax share t shrinks the multiplier to 1 ÷ [1 − b(1 − t)].',
    links: ['c5', 'c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Four sectors: foreign trade',
    oneLiner: 'Y = C + I + G + X − M; imports rising with income leak abroad, so k = 1 ÷ (1 − b + m).',
    links: ['c5', 'c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Leakages and injections',
    oneLiner: 'Saving, taxes and imports leak out; investment, government purchases and exports flow in; equilibrium needs S + T + M = I + G + X.',
    links: ['c1', 'c4', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: a ₹ 100 crore bridge, re-spent round by round with MPC 0.8. */
const ROUNDS: [string, string, string, string][] = [
  ['1', '₹ 100 crore', '₹ 80 crore', '₹ 20 crore'],
  ['2', '₹ 80 crore', '₹ 64 crore', '₹ 16 crore'],
  ['3', '₹ 64 crore', '₹ 51.2 crore', '₹ 12.8 crore'],
  ['4', '₹ 51.2 crore', '₹ 40.96 crore', '₹ 10.24 crore'],
  ['All rounds', '₹ 500 crore', '₹ 400 crore', '₹ 100 crore'],
];

/** Two boxes and four flows: money flows solid, real flows dashed. */
function circularFlowDiagram(): string {
  const arrow = (y: number, right: boolean, label: string, dashed: boolean) => {
    const [x1, x2] = [104, 236];
    const head = right ? `${x2},${y} ${x2 - 8},${y - 4} ${x2 - 8},${y + 4}` : `${x1},${y} ${x1 + 8},${y - 4} ${x1 + 8},${y + 4}`;
    return [
      `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="currentColor" stroke-width="1.5"${dashed ? ' stroke-dasharray="5 4"' : ''}/>`,
      `<polygon points="${head}"/>`,
      `<text x="170" y="${y - 6}" text-anchor="middle">${label}</text>`,
    ];
  };
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="currentColor" font-size="12">',
    '<rect x="6" y="56" width="96" height="128" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    '<rect x="238" y="56" width="96" height="128" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    '<text x="54" y="124" text-anchor="middle" font-size="13">Households</text>',
    '<text x="286" y="124" text-anchor="middle" font-size="13">Firms</text>',
    ...arrow(80, true, 'Spending on goods', false),
    ...arrow(110, false, 'Goods and services', true),
    ...arrow(140, true, 'Factor services', true),
    ...arrow(170, false, 'Factor incomes', false),
    '<text x="170" y="212" text-anchor="middle">Solid: money flows. Dashed: real flows.</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const YD_LUMP = 'Taxes are a lump sum that does not change with income, and C depends on disposable income Yd = Y − T.';
const UNITS = 'All amounts are in ₹ crore, and Y stands for national income.';
const FIXED = 'Prices are constant and the economy has unused capacity, so a change in spending changes output.';
const TWO = 'The economy has two sectors only: households and firms, with no government and no foreign trade.';
const AUTO_I = 'Investment is autonomous: it does not change with income.';

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E14:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `In a two-sector economy the marginal propensity to consume is 0.75. Investment rises by ${cr(60)}. By how much does equilibrium national income rise?` },
    conventions: [UNITS, TWO, AUTO_I, FIXED],
    hints: ['k = 1 ÷ (1 − MPC).'],
    working: [
      { title: 'Multiplier', text: 'k = 1 ÷ (1 − 0.75) = 4' },
      { title: 'Rise in income', text: `4 × ${cr(60)} = ${cr(240)}` },
    ],
    explanation: `A quarter of each extra rupee leaks into saving, so the multiplier is 4 and income rises by ${cr(240)}.`,
    options: [
      { id: 'a', text: cr(80) },
      { id: 'b', text: cr(60) },
      { id: 'c', text: cr(240) },
      { id: 'd', text: cr(45) },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Used 1 ÷ MPC as the multiplier.', why: 'The multiplier is 1 ÷ (1 − MPC) = 1 ÷ MPS.', key: true },
      { value: 'b', mistake: 'Took income to rise only by the new investment.', why: 'The new spending is re-spent round after round.' },
      { value: 'd', mistake: 'Multiplied by the MPC instead of by the multiplier.', why: 'The MPC is the share re-spent in one round only.' },
    ],
  },
  {
    id: 'lesson:E14:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'In a closed economy the marginal propensity to consume out of disposable income is 0.8, and the government takes 25% of every rupee of income in tax. What is the investment multiplier?' },
    conventions: ['Taxes are a fixed share t of income (T = tY), and C depends on disposable income Yd = Y − T.', 'Figures in the options are rounded to two decimal places.'],
    hints: ['Of an extra rupee of income, households keep 0.75 and spend 0.8 of that.'],
    working: [
      { title: 'Re-spent out of an extra rupee', text: '0.8 × 0.75 = 0.6' },
      { title: 'Multiplier', text: 'k = 1 ÷ (1 − 0.6) = 2.50' },
    ],
    explanation: 'Tax and saving both leak, so only 0.6 of each extra rupee is re-spent and the multiplier is 2.50, not 5.',
    options: [
      { id: 'a', text: '2.50' },
      { id: 'b', text: '5.00' },
      { id: 'c', text: '2.22' },
      { id: 'd', text: '1.25' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Left the tax leakage out of the multiplier.', why: 'With a tax share t, k = 1 ÷ [1 − b(1 − t)].', key: true },
      { value: 'c', mistake: 'Took the tax rate off the MPC.', why: 'The slope is b(1 − t) = 0.6, not b − t = 0.55.' },
      { value: 'd', mistake: 'Used 1 ÷ MPC.', why: 'The multiplier is 1 ÷ (1 − slope), not 1 ÷ MPC.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One bridge, many incomes**',
      `The government of Ratnadesh, an imaginary economy, spends ${cr(100)} on a new bridge. The builders, workers and suppliers who receive that money are richer by ${cr(100)}. They spend 80% of it on food, clothes and rent, and save the rest.`,
      '',
      `Their spending of ${cr(80)} becomes income for shopkeepers and landlords, who in turn spend 80% of it, and so on. Each round is smaller than the last because a fifth leaks into saving.`,
      '',
      `Add up every round and national income rises by ${cr(500)}, five times the first spending. The table below follows the first rounds.`,
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The bridge spending, round by round, with MPC 0.8',
      head: ['Round', 'Extra income', 'Spent (80%)', 'Saved (20%)'],
      rows: ROUNDS.map((r) => [...r]),
    },
  },
  {
    type: 'why',
    md: [
      '**Why the rounds stop at five times**',
      'Every rupee of extra income is split: the MPC is spent and becomes someone else’s income, the MPS leaks into saving. The rounds go on until the savings add up to the first spending. With MPS 0.2 that takes income of 1 ÷ 0.2 = 5 times the spending.',
      'So the multiplier is k = 1 ÷ MPS = 1 ÷ (1 − MPC). Anything else that leaks out of each round, such as taxes or imports, makes k smaller.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules** (amounts in ₹ crore; b is the MPC)',
      '• **Consumption function** C = a + bY; **saving function** S = −a + (1 − b)Y. MPC + MPS = 1 and APC + APS = 1. Saving is zero at the **break-even income** a ÷ (1 − b).',
      '• **Investment** is undertaken while the marginal efficiency of capital is above the rate of interest; in the model it is **autonomous**.',
      '• **Two sectors**: Y = C + I, so Y = (a + I) ÷ (1 − b); equivalently planned S = planned I.',
      '• **Multiplier**: ΔY = k × ΔI, k = 1 ÷ (1 − b) = 1 ÷ MPS.',
      '• **Three sectors**, lump-sum tax T: Y = (a − bT + I + G) ÷ (1 − b). With a tax share t: k = 1 ÷ [1 − b(1 − t)]. Equal rises in G and a lump-sum T raise Y by the same amount (balanced-budget multiplier 1).',
      '• **Four sectors**, M = M0 + mY: Y = (a − bT + I + G + X − M0) ÷ (1 − b + m), so k = 1 ÷ (MPS + MPM).',
      '• **Leakages** S, T, M; **injections** I, G, X. Equilibrium: S + T + M = I + G + X.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: circularFlowDiagram(),
    alt: 'Two boxes, Households on the left and Firms on the right, joined by four arrows. From households to firms: spending on goods, a money flow, and factor services, a real flow. From firms to households: goods and services, a real flow, and factor incomes, a money flow.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: three and then four sectors',
    steps: [
      {
        title: 'The facts',
        md: `In the imaginary economy of Sonapur, C = 100 + 0.75Yd, investment is ${cr(200)}, government purchases are ${cr(150)} and a lump-sum tax of ${cr(80)} is collected.`,
      },
      { title: 'Autonomous spending', md: `100 − 0.75 × 80 + 200 + 150 = 100 − 60 + 350 = ${cr(390)}. The tax cuts spending by MPC × T = 60, not by the whole 80.` },
      { title: 'Three-sector income', md: `Y = 390 ÷ (1 − 0.75) = 390 ÷ 0.25 = ${cr(1560)}.` },
      {
        title: 'Open the economy',
        md: `Add exports of ${cr(120)} and imports M = 30 + 0.05Y. Autonomous spending becomes 390 + 120 − 30 = ${cr(480)}, and the multiplier 1 ÷ (0.25 + 0.05) = 1 ÷ 0.3.`,
      },
      { title: 'Four-sector income', md: `Y = 480 ÷ 0.3 = ${cr(1600)}.` },
      {
        title: 'Check: leakages = injections',
        md: `At Y = 1,600: Yd = 1,520, C = 1,240, S = 280, T = 80, M = 110, so S + T + M = 470 = I + G + X = 200 + 150 + 120.`,
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a tax cut does less than the same rise in government purchases**',
      'Government purchases are spent in full in the first round. A tax cut only raises disposable income, and households save part of it, so the first round of spending is MPC × the cut.',
      'That is why the tax multiplier, b ÷ (1 − b), is smaller than the purchases multiplier, 1 ÷ (1 − b), and why raising G and lump-sum T together still raises income, by exactly the amount of the rise.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E14.card-${String(n).padStart(2, '0')}`,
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
    'Two-sector circular flow of income',
    'Households supply factor services to firms and receive factor incomes (rent, wages, interest, profit); they spend those incomes on firms’ goods and services. Real flows go one way and money flows the other.',
    `Firms pay households ${cr(1000)} of factor incomes; if households spend all of it, firms receive ${cr(1000)} back as sales.`,
    'Calling the supply of labour a money flow, or factor incomes a real flow.',
  ),
  card(
    2,
    'c1',
    'Four-sector circular flow of income',
    'The government takes taxes and buys goods; the rest of the world buys exports and sells imports. Spending on domestic output is C + I + G + (X − M).',
    `C ${cr(3000)}, I ${cr(800)}, G ${cr(700)}, X ${cr(400)}, M ${cr(500)}: domestic firms receive ${cr(4400)}.`,
    'Adding imports to spending instead of taking them off.',
  ),
  card(
    3,
    'c2',
    'MPC and MPS',
    'MPC = ΔC ÷ ΔY, the share of extra income spent; MPS = ΔS ÷ ΔY, the share saved. With no taxes, MPC + MPS = 1.',
    `Income rises by ${cr(200)} and consumption by ${cr(150)}: MPC = 0.75, MPS = 0.25.`,
    'Dividing the level of consumption by the level of income, which gives the APC.',
  ),
  card(
    4,
    'c2',
    'APC and APS',
    'APC = C ÷ Y and APS = S ÷ Y, with APC + APS = 1. When autonomous consumption a is positive, APC is above the MPC and falls as income rises.',
    `C = 100 + 0.8Y at Y = ${cr(1000)}: C = ${cr(900)}, APC = 0.9, APS = 0.1, while MPC = 0.8.`,
    'Taking the APS to equal the MPS.',
  ),
  card(
    5,
    'c2',
    'Saving function from the consumption function',
    'S = Y − C, so from C = a + bY the saving function is S = −a + (1 − b)Y: intercept −a, slope the MPS.',
    `C = 120 + 0.75Y gives S = −120 + 0.25Y; at Y = ${cr(2000)}, S = ${cr(380)}.`,
    'Writing the intercept as +a, or using the MPC as the slope of the saving function.',
  ),
  card(
    6,
    'c2',
    'Break-even level of income',
    'The income at which consumption equals income and saving is zero: Y = a ÷ (1 − b). Below it households dissave; above it they save.',
    `C = 150 + 0.75Y: break-even income = 150 ÷ 0.25 = ${cr(600)}.`,
    'Dividing a by the MPC instead of by 1 − MPC.',
  ),
  card(
    7,
    'c3',
    'Investment: MEC against the rate of interest',
    'Firms undertake a project while its marginal efficiency of capital (expected return) is above the rate of interest. A fall in the rate brings more projects in. In the simple model investment is autonomous: it does not depend on income.',
    `Projects returning 12%, 9% and 6% costing ${cr(100)}, ${cr(80)} and ${cr(50)}: at 8% interest planned investment is ${cr(180)}.`,
    'Investing when the rate of interest is above the expected return.',
  ),
  card(
    8,
    'c4',
    'Two-sector equilibrium income',
    'Income settles where aggregate demand C + I equals output Y, which is also where planned saving equals planned investment: Y = (a + I) ÷ (1 − b).',
    `C = 60 + 0.8Y and I = ${cr(140)}: Y = 200 ÷ 0.2 = ${cr(1000)}; there S = −60 + 0.2 × 1,000 = ${cr(140)} = I.`,
    'Dividing by the MPC instead of by the MPS.',
  ),
  card(
    9,
    'c4',
    'Planned and actual: unplanned stocks',
    'Actual (ex-post) saving always equals actual investment, because unsold goods count as investment in stocks. Planned (ex-ante) amounts are equal only at equilibrium. If output exceeds demand, stocks pile up and firms cut output.',
    `C = 60 + 0.8Y, I = ${cr(140)}, output ${cr(1200)}: demand is ${cr(1160)}, so ${cr(40)} of unplanned stocks pile up and output falls towards ${cr(1000)}.`,
    'Treating the identity of actual saving and investment as the equilibrium condition.',
  ),
  card(
    10,
    'c5',
    'Investment multiplier',
    'k = ΔY ÷ ΔI = 1 ÷ (1 − MPC) = 1 ÷ MPS. The larger the MPC, the larger the multiplier. It works in both directions: a fall in investment cuts income by k times the fall.',
    `MPC 0.9: k = 10, so a fall in investment of ${cr(30)} cuts income by ${cr(300)}.`,
    'Using 1 ÷ MPC, or treating the MPS given in a question as the MPC.',
  ),
  card(
    11,
    'c5',
    'Finding the MPC from the multiplier',
    'k = ΔY ÷ ΔI, then MPS = 1 ÷ k and MPC = 1 − 1 ÷ k. Use the changes, not the levels.',
    `Investment up ${cr(50)}, income up ${cr(250)}: k = 5, MPS = 0.2, MPC = 0.8.`,
    'Giving ΔI ÷ ΔY, which is the MPS, as the MPC.',
  ),
  card(
    12,
    'c6',
    'Three sectors with a lump-sum tax',
    'Y = C + I + G with C = a + b(Y − T): Y = (a − bT + I + G) ÷ (1 − b). Purchases multiplier 1 ÷ (1 − b); tax multiplier (the effect of a change in a lump-sum tax) −b ÷ (1 − b). Some texts also call 1 ÷ [1 − b(1 − t)], the multiplier with a proportional tax, a tax multiplier; a question states which it means.',
    `C = 40 + 0.8Yd, I ${cr(100)}, G ${cr(60)}, T ${cr(50)}: Y = (40 − 40 + 160) ÷ 0.2 = ${cr(800)}.`,
    'Taking the whole tax off spending instead of MPC × T, or leaving the tax out.',
  ),
  card(
    13,
    'c6',
    'Balanced-budget multiplier',
    'If government purchases and lump-sum taxes rise by the same amount, income rises by that amount: the purchases effect 1 ÷ (1 − b) less the tax effect b ÷ (1 − b) leaves 1.',
    `G and T both up ${cr(40)} with MPC 0.75: +${cr(160)} − ${cr(120)} = +${cr(40)}.`,
    'Thinking the spending and the tax cancel out, so income does not change.',
  ),
  card(
    14,
    'c6',
    'Multiplier with a proportional tax',
    'If tax is a share t of income, only (1 − t) of extra income is disposable, so k = 1 ÷ [1 − b(1 − t)], smaller than 1 ÷ (1 − b). With a lump-sum part as well, T = T0 + tY: Y = (a − bT0 + I + G) ÷ [1 − b(1 − t)].',
    `MPC 0.8, t = 25%: k = 1 ÷ (1 − 0.6) = 2.5, against 5 with no tax; with I + G + a = ${cr(500)}, Y = ${cr(1250)}.`,
    'Leaving the tax leakage out of the multiplier.',
  ),
  card(
    15,
    'c7',
    'Open-economy multiplier',
    'With imports M = M0 + mY, part of each extra rupee goes abroad: k = 1 ÷ (1 − b + m) = 1 ÷ (MPS + MPM). With a tax share t as well: k = 1 ÷ [1 − b(1 − t) + m].',
    `MPC 0.75, MPM 0.15: k = 1 ÷ 0.4 = 2.5; a rise in exports of ${cr(40)} raises income by ${cr(100)}.`,
    'Leaving the import leakage (or the tax leakage) out of the open-economy multiplier.',
  ),
  card(
    16,
    'c8',
    'Leakages, injections and the paradox of thrift',
    'Leakages: saving, taxes, imports. Injections: investment, government purchases, exports. Equilibrium: S + T + M = I + G + X. If everyone tries to save more with investment fixed, income falls and total saving ends unchanged: the paradox of thrift.',
    `I ${cr(500)}, G ${cr(400)}, X ${cr(300)}, T ${cr(450)}, M ${cr(350)} at equilibrium: planned saving is ${cr(400)}.`,
    'Using the two-sector rule S = I in an economy with government and trade.',
  ),
  card(
    17,
    'c4',
    'Deflationary and inflationary gaps',
    'Keynesian equilibrium need not be at full employment. If aggregate demand at full-employment output falls short of it, the shortfall is a deflationary (recessionary, contractionary) gap: stocks pile up, output and jobs fall. If it exceeds that output, the excess is an inflationary gap: real output cannot rise, so prices do. Neither wages nor interest rates fall enough to close a deflationary gap by themselves.',
    `Full-employment output ${cr(5000)}, C + I at that output ${cr(4700)}: a deflationary gap of ${cr(300)}.`,
    'Thinking an economy in equilibrium must be at full employment.',
  ),
  card(
    18,
    'c6',
    'Transfer payments in the three-sector model',
    'Transfers TR add to disposable income: Yd = Y − T + TR, so C = a + b(Y − T + TR) and Y = (a − bT + bTR + I + G) ÷ (1 − b). Only the MPC share of a transfer is spent, unlike a government purchase.',
    `C = 80 + 0.8Yd, I ${cr(150)}, G ${cr(120)}, T ${cr(100)}, TR ${cr(40)}: Y = (80 − 80 + 32 + 150 + 120) ÷ 0.2 = ${cr(1510)}.`,
    'Adding the whole transfer to spending as if it were a government purchase.',
  ),
  card(
    19,
    'c5',
    'What weakens the multiplier',
    'Leakages cut each round of spending: progressive taxes, idle saving and cash holding, demand met from stocks or imports, buying existing assets or securities, undistributed profits, repaying debts, and full employment (extra spending only raises prices). In poorer economies the MPC is high but the multiplier is low, because output cannot respond quickly.',
    'A rise in investment of ₹ 100 crore raises income by ₹ 400 crore with an MPC of 0.75, but by less if part of the extra income goes on imports.',
    'Expecting the multiplier to work fully when the economy is already at full employment.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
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

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'In the two-sector circular flow of income, which of these is a money flow from firms to households?',
    conventions: ['A real flow is a flow of goods, services or factor services; a money flow is a flow of payments.'],
    hints: ['Look for a payment, made by firms.'],
    working: [['Who pays whom', 'Wages are paid by firms to the households that supply labour.']],
    explanation: 'Wages are a payment, so a money flow, and they go from the firms that hire labour to the households that supply it.',
    options: ['Wages paid to workers', 'Labour supplied by workers', 'Household spending on goods', 'Goods delivered to households'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took a real flow for a money flow.', why: 'Labour is a factor service, a real flow from households to firms.', key: true },
      c: { mistake: 'Read the direction of the flow the wrong way round.', why: 'Household spending is money going from households to firms.' },
      d: { mistake: 'Took a real flow for a money flow.', why: 'Goods are a real flow from firms to households.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'The marginal propensity to consume in an economy is 0.8 and there are no taxes. What is the marginal propensity to save?',
    conventions: ['Figures in the options are rounded to two decimal places.'],
    hints: ['MPC + MPS = 1.'],
    working: [['MPS', '1 − 0.8 = 0.20']],
    explanation: 'Each extra rupee of income is either spent or saved, so MPS = 1 − MPC = 0.20.',
    options: ['1.25', '0.20', '0.80', '5.00'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took 1 ÷ MPC.', why: 'MPS is 1 − MPC, not its reciprocal.' },
      c: { mistake: 'Gave the MPC itself.', why: 'The MPS is the share of extra income saved: 1 − 0.8.', key: true },
      d: { mistake: 'Gave the multiplier, 1 ÷ MPS.', why: 'The question asks for the MPS, not the multiplier.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'easy',
    text: `The consumption function is C = 50 + 0.6Y, in ₹ crore. What is the average propensity to consume when national income is ${cr(1000)}?`,
    conventions: [UNITS, 'Figures in the options are rounded to two decimal places.'],
    hints: ['Find C at this income, then APC = C ÷ Y.'],
    working: [
      ['Consumption', `50 + 0.6 × 1,000 = ${cr(650)}`],
      ['APC', '650 ÷ 1,000 = 0.65'],
    ],
    explanation: 'The APC is 0.65, above the MPC of 0.6 because of the autonomous consumption of 50.',
    options: ['0.35', '0.40', '0.65', '0.60'],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave the APS, the share of income saved.', why: 'APC is the share consumed: C ÷ Y.' },
      b: { mistake: 'Gave the MPS, 1 − MPC.', why: 'The question asks for the average propensity to consume.' },
      d: { mistake: 'Gave the MPC, the slope of the consumption function.', why: 'APC = total consumption ÷ total income, which includes autonomous consumption.', key: true },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: `In a two-sector economy, C = 60 + 0.8Y and investment is ${cr(140)}. What is the equilibrium level of national income?`,
    conventions: [UNITS, TWO, AUTO_I, FIXED],
    hints: ['Y = (a + I) ÷ (1 − b).'],
    working: [
      ['Autonomous spending', `60 + 140 = ${cr(200)}`],
      ['Equilibrium', `200 ÷ (1 − 0.8) = ${cr(1000)}`],
    ],
    explanation: `At ${cr(1000)}, consumption is ${cr(860)} and C + I = ${cr(1000)}; saving equals investment, ${cr(140)}.`,
    options: [cr(700), cr(200), cr(250), cr(1000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Left autonomous consumption out.', why: 'Autonomous consumption is part of autonomous spending and is multiplied too.' },
      b: { mistake: 'Added autonomous spending without the multiplier.', why: 'Each rupee spent is re-spent round after round.' },
      c: { mistake: 'Used 1 ÷ MPC as the multiplier.', why: 'The multiplier is 1 ÷ (1 − MPC) = 5.', key: true },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'Which of these is an injection into the circular flow of income?',
    conventions: [],
    hints: ['An injection is spending that does not come from households’ consumption out of domestic income.'],
    working: [['Injections', 'Investment, government purchases and exports.']],
    explanation: 'Export earnings are spending by the rest of the world on domestic output, so they are an injection.',
    options: ['Exports of tea', 'Imports of crude oil', 'Income tax paid by households', 'Household saving in bank deposits'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took imports, a leakage, for an injection.', why: 'Imports send spending abroad.', key: true },
      c: { mistake: 'Took a tax, a leakage, for an injection.', why: 'Taxes take income out of the flow.' },
      d: { mistake: 'Took saving, a leakage, for an injection.', why: 'Saving is income not spent on domestic output.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `In a two-sector economy the marginal propensity to save is 0.25. Investment rises by ${cr(60)}. By how much does equilibrium income rise?`,
    conventions: [UNITS, TWO, AUTO_I, FIXED],
    hints: ['With the MPS given, k = 1 ÷ MPS.'],
    working: [
      ['Multiplier', 'k = 1 ÷ 0.25 = 4'],
      ['Rise in income', `4 × 60 = ${cr(240)}`],
    ],
    explanation: `A quarter of each extra rupee is saved, so income rises until the extra saving matches the ${cr(60)}: by ${cr(240)}.`,
    options: [cr(15), cr(80), cr(240), cr(60)],
    answer: 'c',
    errors: {
      a: { mistake: 'Multiplied by the MPS instead of dividing by it.', why: 'k = 1 ÷ MPS.' },
      b: { mistake: 'Treated the MPS as if it were the MPC, working out 1 ÷ (1 − 0.25).', why: 'With the MPS given, k = 1 ÷ MPS directly.', key: true },
      d: { mistake: 'Took income to rise only by the new investment.', why: 'The investment is re-spent round after round.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: `In a closed economy, C = 40 + 0.8Yd, investment is ${cr(100)}, government purchases are ${cr(60)} and lump-sum taxes are ${cr(50)}. What is the equilibrium level of national income?`,
    conventions: [UNITS, YD_LUMP, FIXED],
    hints: ['Autonomous spending: a − bT + I + G.', 'Divide by 1 − b.'],
    working: [
      ['Autonomous spending', `40 − 0.8 × 50 + 100 + 60 = ${cr(160)}`],
      ['Equilibrium', `160 ÷ 0.2 = ${cr(800)}`],
    ],
    explanation: `The lump-sum tax cuts spending by MPC × T = 40, so autonomous spending is ${cr(160)} and income ${cr(800)}.`,
    options: [cr(750), cr(800), cr(1000), cr(200)],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the whole tax off spending.', why: 'Households pay part of the tax out of saving, so spending falls by MPC × T.' },
      c: { mistake: 'Left the tax out.', why: 'The tax cuts disposable income and so consumption.', key: true },
      d: { mistake: 'Used 1 ÷ MPC as the multiplier.', why: 'The multiplier is 1 ÷ (1 − MPC) = 5.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'In an open economy the marginal propensity to consume is 0.75 and the marginal propensity to import is 0.15. Taxes are lump sum. What is the investment multiplier?',
    conventions: ['Imports rise with income: M = M0 + mY.', 'Figures in the options are rounded to two decimal places.'],
    hints: ['k = 1 ÷ (MPS + MPM).'],
    working: [
      ['Leakage per rupee', '0.25 + 0.15 = 0.40'],
      ['Multiplier', '1 ÷ 0.40 = 2.50'],
    ],
    explanation: 'Saving and imports both leak out of each round, so k = 1 ÷ 0.40 = 2.50.',
    options: ['4.00', '10.00', '6.67', '2.50'],
    answer: 'd',
    errors: {
      a: { mistake: 'Left the import leakage out of the multiplier.', why: 'Part of each extra rupee is spent on imports and does not become domestic income.', key: true },
      b: { mistake: 'Treated imports as an injection.', why: 'Imports are a leakage, so the MPM is added to the MPS.' },
      c: { mistake: 'Treated imports as the only leakage.', why: 'Saving leaks too.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: `In a closed economy with an MPC of 0.75, the government raises its purchases by ${cr(40)} and raises lump-sum taxes by the same ${cr(40)}. By how much does equilibrium income change?`,
    conventions: [UNITS, YD_LUMP, FIXED],
    hints: ['Purchases multiplier 1 ÷ (1 − b); tax multiplier −b ÷ (1 − b).'],
    working: [
      ['Purchases', `40 ÷ 0.25 = +${cr(160)}`],
      ['Tax', `−0.75 × 40 ÷ 0.25 = −${cr(120)}`],
      ['Net', `+${cr(40)}`],
    ],
    explanation: `The balanced-budget multiplier is 1: income rises by the ${cr(40)} of extra purchases.`,
    options: [cr(40), cr(160), cr(0), cr(120)],
    answer: 'a',
    errors: {
      b: { mistake: 'Left out the effect of the tax rise.', why: 'The higher tax cuts consumption, offsetting part of the spending effect.', key: true },
      c: { mistake: 'Took the spending and the tax to cancel out.', why: 'The tax cuts consumption by only MPC × tax.' },
      d: { mistake: 'Gave the size of the tax effect alone.', why: 'The net change is the purchases effect less the tax effect.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c3',
    difficulty: 'complex',
    text: `Firms can choose among four projects: P returns 12% a year and costs ${cr(100)}, Q returns 9% and costs ${cr(80)}, R returns 8% and costs ${cr(60)}, and S returns 6% and costs ${cr(50)}. The rate of interest falls from 10% to 7% a year. By how much does planned investment rise?`,
    conventions: [UNITS, 'Firms undertake every project whose marginal efficiency of capital is above the rate of interest, and none whose return is below it.'],
    hints: ['Find planned investment at 10% and at 7%.', 'Take the difference.'],
    working: [
      ['At 10%', `Only P clears the rate: ${cr(100)}`],
      ['At 7%', `P, Q and R clear it: 100 + 80 + 60 = ${cr(240)}`],
      ['Rise', `240 − 100 = ${cr(140)}`],
    ],
    explanation: `The lower rate makes Q and R worth doing, so planned investment rises by ${cr(140)}; S, at 6%, still does not clear 7%.`,
    options: [cr(240), cr(190), cr(140), cr(100)],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave the new total instead of the rise.', why: `Investment was already ${cr(100)} at 10%.`, key: true },
      b: { mistake: 'Also counted project S, which returns less than 7%.', why: 'A project is undertaken only when it earns more than the rate of interest.' },
      d: { mistake: 'Gave planned investment before the fall in the rate.', why: 'The question asks how much it rises.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one bridge, many incomes'),
  cardsLevel(T, 2, 'Cards: functions, multipliers and flows'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'E14.circular-flow-real-or-money',
      'E14.leakage-or-injection',
      'E14.equilibrium-condition',
      'E14.term-definition',
      'E14.autonomous-or-induced',
      'E14.invest-mec-vs-interest',
    ],
    handwrittenIds: hwIds(1, 5),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Functions and two-sector income', 10, 0.7, {
    templateIds: [
      'E14.saving-function-from-consumption',
      'E14.break-even-income',
      'E14.saving-at-income',
      'E14.aps-at-income',
      'E14.investment-from-mec-schedule',
      'E14.equilibrium-from-saving-function',
      'E14.consumption-at-equilibrium',
      'E14.investment-needed-for-rise',
      'E14.induced-consumption-in-rise',
    ],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Government and trade', 10, 0.7, {
    templateIds: [
      'E14.circular-flow-sectors',
      'E14.three-sector-equilibrium-lump-sum',
      'E14.multiplier-proportional-tax',
      'E14.open-economy-multiplier',
      'E14.three-sector-equilibrium-transfers',
      'E14.deflationary-or-inflationary-gap',
    ],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(7, 9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Circular flow of income', definition: 'The continuous flow of factor services, goods and payments between households, firms, the government and the rest of the world.' },
  { term: 'Consumption function', definition: 'The relation between consumption and income at each level of income, such as C = a + bY.' },
  { term: 'Marginal propensity to consume (MPC)', definition: 'The share of an extra rupee of income spent on consumption: ΔC ÷ ΔY.' },
  { term: 'Average propensity to consume (APC)', definition: 'Total consumption as a share of total income: C ÷ Y.' },
  { term: 'Marginal propensity to save (MPS)', definition: 'The share of an extra rupee of income saved: ΔS ÷ ΔY, equal to 1 − MPC when there are no taxes.' },
  { term: 'Break-even level of income', definition: 'The income at which consumption equals income and saving is zero.' },
  { term: 'Autonomous investment', definition: 'Investment that does not depend on the level of income.' },
  { term: 'Marginal efficiency of capital', definition: 'The expected rate of return on a new capital asset, compared with the rate of interest when deciding to invest.' },
  { term: 'Equilibrium income', definition: 'The level of income at which aggregate demand equals output, so planned leakages equal planned injections.' },
  { term: 'Investment multiplier', definition: 'The ratio of the change in income to the change in investment that caused it: 1 ÷ (1 − MPC).' },
  { term: 'Balanced-budget multiplier', definition: 'The change in income when government purchases and lump-sum taxes change by the same amount; its value is 1.' },
  { term: 'Marginal propensity to import (MPM)', definition: 'The share of an extra rupee of income spent on imports: ΔM ÷ ΔY.' },
  { term: 'Leakage', definition: 'Income that is not passed on as spending on domestic output: saving, taxes and imports.' },
  { term: 'Injection', definition: 'Spending on domestic output that does not come from households’ consumption out of domestic income: investment, government purchases and exports.' },
  { term: 'Paradox of thrift', definition: 'If everyone tries to save more at each income while investment stays the same, income falls and total saving ends unchanged.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U6',
    unitTitle: 'Determination of National Income',
    title: 'Keynesian determination of national income',
    summary:
      'How the level of national income is set by spending: the circular flow, the consumption and saving functions, investment, equilibrium in two, three and four sectors, the multiplier with and without taxes and imports, and leakages and injections.',
    order: 14,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
