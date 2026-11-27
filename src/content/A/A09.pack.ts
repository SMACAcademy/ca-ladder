/**
 * A09 Depreciation and amortisation: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Treatments follow AS 10 and AS 26 as taught at Foundation.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A09';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const DIRECT_TO_ASSET = 'Depreciation is credited directly to the asset account; no provision for depreciation account is kept.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What depreciation is and the factors behind it',
    oneLiner: 'Depreciation shares the cost of an asset, less what it will fetch at the end, across the years that use it.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c2',
    title: 'Straight-line and written-down value methods',
    oneLiner: 'Straight-line charges the same amount each year; written-down value charges a fixed rate on a shrinking book value.',
    links: ['c1', 'c3', 'c5'],
  },
  {
    id: 'c3',
    title: 'Charging for part of a year',
    oneLiner: 'An asset bought or sold during the year is charged only for the months it was in use, unless the question sets another rule.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Selling or scrapping an asset',
    oneLiner: 'Bring depreciation up to the date of sale, then compare the book value with the sale price to find the profit or loss.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c5',
    title: 'Changing the method or the estimated life',
    oneLiner: 'A new method, life or residual value is applied from the year of change onwards, to the book value on that date.',
    links: ['c2', 'c1'],
  },
  {
    id: 'c6',
    title: 'Intangible assets and amortisation',
    oneLiner: 'Bought intangibles such as patents and software are written off over their useful life; this is called amortisation.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c7',
    title: 'Recording depreciation: asset account or provision account',
    oneLiner: 'Depreciation is credited either to the asset account itself or to a provision account that leaves the asset at cost.',
    links: ['c4', 'c2'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story van: cost, residual value and life, with its yearly figures under both methods. */
const VAN = { cost: 640000, residual: 40000, life: 5, wdvRate: 25 };
const VAN_SLM = (VAN.cost - VAN.residual) / VAN.life;
const VAN_YEARS = (() => {
  const rows: { year: string; slmCharge: number; slmBook: number; wdvCharge: number; wdvBook: number }[] = [];
  let slmBook = VAN.cost;
  let wdvBook = VAN.cost;
  for (let i = 1; i <= VAN.life; i++) {
    const wdvCharge = (wdvBook * VAN.wdvRate) / 100;
    slmBook -= VAN_SLM;
    wdvBook -= wdvCharge;
    rows.push({ year: `31 March ${2025 + i}`, slmCharge: VAN_SLM, slmBook, wdvCharge, wdvBook });
  }
  return rows;
})();

/** WDV book value of the van at the end of its useful life. */
const VAN_WDV_END = VAN_YEARS[VAN_YEARS.length - 1]?.wdvBook ?? VAN.cost;

/** Book value of the van against years of use, both methods, drawn in the text colour. */
function vanDiagram(): string {
  const x = (year: number) => 80 + 48 * year;
  const y = (value: number) => Math.round((180 - (value * 140) / VAN.cost) * 10) / 10;
  const line = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const slm = [VAN.cost, ...VAN_YEARS.map((row) => row.slmBook)];
  const wdv = [VAN.cost, ...VAN_YEARS.map((row) => row.wdvBook)];
  const ticks = slm.map((_, i) => `<text x="${x(i)}" y="198" text-anchor="middle">${i}</text>`).join('');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="none" stroke="currentColor">',
    `<line x1="${x(0)}" y1="180" x2="${x(5) + 8}" y2="180" stroke-width="1"/>`,
    `<line x1="${x(0)}" y1="28" x2="${x(0)}" y2="180" stroke-width="1"/>`,
    `<polyline points="${line(slm)}" stroke-width="2"/>`,
    `<polyline points="${line(wdv)}" stroke-width="2" stroke-dasharray="6 4"/>`,
    '<line x1="190" y1="46" x2="214" y2="46" stroke-width="2"/>',
    '<line x1="190" y1="68" x2="214" y2="68" stroke-width="2" stroke-dasharray="6 4"/>',
    '</g>',
    '<g fill="currentColor" font-size="13">',
    '<text x="220" y="50">SLM</text>',
    `<text x="220" y="72">WDV at ${VAN.wdvRate}%</text>`,
    `<text x="${x(0) - 6}" y="${y(VAN.cost) + 4}" text-anchor="end">${r(VAN.cost)}</text>`,
    `<text x="${x(0) - 6}" y="184" text-anchor="end">0</text>`,
    '<text x="8" y="16">Book value</text>',
    ticks,
    `<text x="${x(2.5)}" y="222" text-anchor="middle">Years of use</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: Question[] = [
  {
    id: 'lesson:A09:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Annapurna Bakery buys a billing computer for ${r(80000)} on 1 April 2025. Find the depreciation for the second year, the year ended 31 March 2027.`,
    },
    conventions: [
      'Depreciation is charged at 25% a year on the written-down value method.',
      'The computer is put to use on the day it is bought.',
      FY_END,
      WHOLE_RUPEES,
    ],
    hints: ['Find the book value at the end of the first year.', 'Apply 25% to that book value.'],
    working: [
      { title: 'Year 1', text: `${r(80000)} × 25% = ${r(20000)}; book value ${r(80000)} − ${r(20000)} = ${r(60000)}` },
      { title: 'Year 2', text: `${r(60000)} × 25% = ${r(15000)}` },
    ],
    explanation: `The written-down value method applies the rate to the book value at the start of each year: ${r(60000)} × 25% = ${r(15000)}.`,
    unit: 'rupees',
    answer: 15000,
    tolerance: 0,
    display: r(15000),
    errors: [
      {
        value: 20000,
        mistake: 'Applied the rate to the original cost again.',
        why: `On the written-down value method the second year’s rate applies to the book value after the first year’s charge, ${r(60000)}.`,
        key: true,
      },
      {
        value: 60000,
        mistake: 'Gave the book value after the first year instead of the depreciation.',
        why: `${r(60000)} is what is left after year 1; the question asks for the second year’s charge.`,
      },
      {
        value: 45000,
        mistake: 'Gave the book value at the end of the second year.',
        why: `${r(45000)} is what is left after two years; the second year’s charge is ${r(15000)}.`,
      },
    ],
  },
  {
    id: 'lesson:A09:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nAt the end of its second year, the book value of Annapurna Bakery’s delivery van is the price the van would fetch if it were sold that day.`,
    },
    conventions: [],
    hints: [
      'How is book value worked out?',
      'If book value always matched the market price, could a sale ever give a profit or a loss?',
    ],
    working: [
      {
        title: 'Check the statement',
        text: 'Book value = cost − depreciation charged so far. Nothing in that calculation looks at the market price.',
      },
    ],
    explanation:
      'False. Book value is cost less the depreciation charged so far. Depreciation spreads cost over the useful life; it does not follow the market price.',
    answer: false,
    reason:
      'Book value is cost less the depreciation charged so far. Depreciation spreads cost over the useful life; it does not follow the market price, so the van could sell for more or less than its book value.',
    errors: [
      {
        value: true,
        mistake: 'Treated depreciation as a valuation of the asset.',
        why: 'Depreciation allocates cost over the useful life. The market price is a separate figure, which is why a sale can give a profit or a loss.',
        key: true,
      },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Annapurna Bakery’s delivery van**',
      `On 1 April 2025, Annapurna Bakery in Pune buys a delivery van to carry bread to shops. The dealer’s price is ${r(625000)} and registration costs another ${r(15000)}, so the van costs the bakery ${r(VAN.cost)} by the time it is on the road. The owner plans to use it for 5 years and then expects to sell it for about ${r(VAN.residual)}.`,
      '',
      `At the end of the first year the bakery works out its profit. Should the whole ${r(VAN.cost)} count as a cost of that one year? Then year 1 would look very poor and years 2 to 5 would look better than they really were, even though the van delivered bread in every one of those years.`,
      '',
      `A fairer way: the van is used up a little each year, so share its cost among the years that use it. The bakery will get about ${r(VAN.residual)} back at the end, so the part of the cost that is really used up is ${r(VAN.cost - VAN.residual)}. Shared evenly over 5 years, that is ${r(VAN_SLM)} a year. This yearly share of the cost is **depreciation**.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why share the cost at all?**',
      'Profit compares what a year earned with what it cost to earn it. The van helps earn sales in all 5 years, so each of those years carries part of its cost. Depreciation is that part.',
      'It is an allocation of cost, not a guess at what the van would sell for today. And no cash leaves the business when depreciation is recorded: the cash went out on the day the van was bought.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rule**',
      'Three figures decide depreciation:',
      '• **Cost**: the price plus everything spent to get the asset ready for use, such as registration, freight and installation.',
      '• **Residual value**: what the business expects to get for the asset when it stops using it.',
      '• **Useful life**: how long the business expects to use it.',
      'Cost minus residual value is the **depreciable amount**: the part of the cost that is really used up.',
      '',
      'Two methods share it out:',
      '• **Straight-line method (SLM)**: yearly depreciation = (cost − residual value) ÷ useful life. The charge is the same every year.',
      '• **Written-down value method (WDV)**: yearly depreciation = book value at the start of the year × rate. The charge falls every year.',
      '',
      'The same idea handles every other case. An asset used for part of a year is charged for the months in use. When an asset is sold, its book value on the date of sale is compared with the sale price to find a profit or loss. A change in method, useful life or residual value is applied from the year of change onwards, to the book value on that date. Land is usually not depreciated because its life is not limited. Bought intangible assets such as software are written off in the same way, and this is called **amortisation**. Depreciation can be credited to the asset account itself or to a provision for depreciation account.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `Annapurna Bakery’s van: cost ${r(VAN.cost)}, useful life 5 years. SLM writes it down to the residual value of ${r(VAN.residual)}; WDV uses the rate of ${VAN.wdvRate}% the bakery has chosen`,
      head: ['Year ended', 'SLM charge', 'SLM book value', 'WDV 25% charge', 'WDV book value'],
      rows: VAN_YEARS.map((row) => [row.year, r(row.slmCharge), r(row.slmBook), r(row.wdvCharge), r(row.wdvBook)]),
    },
  },
  {
    type: 'diagram',
    svg: vanDiagram(),
    alt: `Line chart of the van’s book value over 5 years of use. The straight-line method falls by the same ${r(VAN_SLM)} every year, from ${r(VAN.cost)} to ${r(VAN.residual)}. The written-down value method at 25% falls faster in the first year, then by less each year, ending at ${r(VAN_WDV_END)} and never reaching zero.`,
  },
  {
    type: 'why',
    md: [
      '**Why the methods give different charges but the same total**',
      'Under WDV the same rate is applied to a smaller book value each year, so the charge shrinks: heavy in the early years, light later. That suits assets that give most of their service while new. SLM suits assets that give about the same service every year.',
      `Over the whole life the total cost is the same whichever method is used. Suppose the van is sold for ${r(VAN.residual)} at the end of year 5. Under SLM its book value is then exactly ${r(VAN.residual)}, so there is no profit or loss, and the total charged is the depreciation of ${r(VAN.cost - VAN.residual)}. Under WDV its book value is ${r(VAN_WDV_END)}, so the sale gives a loss of ${r(VAN_WDV_END - VAN.residual)}. Depreciation of ${r(VAN.cost - VAN_WDV_END)} plus that loss of ${r(VAN_WDV_END - VAN.residual)} is ${r(VAN.cost - VAN.residual)}, the same as under SLM.`,
      'In every case, depreciation plus any loss on sale (or minus any profit) comes to cost minus the sale price. The method changes only the timing of the charge.',
      `In practice the WDV rate is chosen so that the book value comes close to the residual value by the end of the useful life. The ${VAN.wdvRate}% used here leaves more than that, and the sale settles the difference.`,
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: part of a year, then a sale',
    steps: [
      {
        title: 'The facts',
        md: `Annapurna Bakery buys a dough-sheeting machine on 1 July 2023 for ${r(240000)}. Depreciation is 10% a year of original cost on the straight-line method, charged for the months in use. The financial year ends on 31 March. The machine is sold on 31 December 2025 for ${r(170000)}. Find the profit or loss on sale.`,
      },
      { title: 'Working note 1: full-year charge', md: `${r(240000)} × 10% = ${r(24000)} a year` },
      {
        title: 'Working note 2: depreciation up to the date of sale',
        md: [
          `2023–24: 1 July 2023 to 31 March 2024, 9 months: ${r(24000)} × 9/12 = ${r(18000)}`,
          `2024–25: full year = ${r(24000)}`,
          `2025–26: 1 April 2025 to 31 December 2025, 9 months: ${r(24000)} × 9/12 = ${r(18000)}`,
          `Total = ${r(60000)}`,
        ].join('\n'),
      },
      { title: 'Working note 3: book value on the date of sale', md: `${r(240000)} − ${r(60000)} = ${r(180000)}` },
      {
        title: 'Profit or loss',
        md: `The sale price of ${r(170000)} is less than the book value of ${r(180000)}, so there is a **loss on sale of ${r(10000)}**, charged to the Profit and Loss Account.`,
      },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A09.card-${String(n).padStart(2, '0')}`,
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
    'Depreciable amount',
    'Cost of the asset minus its estimated residual value. Cost includes every amount spent to make the asset ready for use. The depreciable amount is the total written off over the useful life.',
    `Oven price ${r(190000)} + installation ${r(10000)} = cost ${r(200000)}. Residual value ${r(20000)}. Depreciable amount = ${r(200000)} − ${r(20000)} = ${r(180000)}.`,
    'Leaving installation, freight or registration out of cost, or forgetting to deduct the residual value.',
  ),
  card(
    2,
    'c1',
    'Is depreciation a valuation of the asset? Which asset is usually not depreciated?',
    'No. Depreciation allocates the depreciable amount over the useful life; it is still charged in a year when the market price rises, as long as the residual value stays below the book value. Land is usually not depreciated, because its life is not limited.',
    `A godown is bought for ${r(5000000)}, of which the land is worth ${r(2000000)}. Only the building’s ${r(3000000)} is depreciated: at 5% a year on the straight-line method, that is ${r(150000)} a year.`,
    'Depreciating the whole price of land and building together, or skipping depreciation because the asset’s market price went up.',
  ),
  card(
    3,
    'c2',
    'Straight-line method (SLM): yearly depreciation',
    '(Cost − residual value) ÷ useful life. The charge is the same every year. As a rate: yearly depreciation ÷ cost × 100.',
    `Cost ${r(400000)}, residual value ${r(40000)}, life 6 years: (${r(400000)} − ${r(40000)}) ÷ 6 = ${r(60000)} a year, which is 15% of cost.`,
    'Dividing the cost by the life without first taking off the residual value.',
  ),
  card(
    4,
    'c2',
    'Written-down value method (WDV): yearly depreciation',
    'Book value at the start of the year × rate. The charge falls every year and the book value never reaches zero.',
    `Cost ${r(200000)} at 20% WDV. Year 1: ${r(40000)}, leaving ${r(160000)}. Year 2: ${r(160000)} × 20% = ${r(32000)}, leaving ${r(128000)}.`,
    'Applying the rate to the original cost every year, which is the straight-line method.',
  ),
  card(
    5,
    'c3',
    'Depreciation for part of a year',
    'Full-year charge × months in use ÷ 12, counted from the date of purchase or up to the date of sale, when the question says depreciation is charged for the months in use. If it says a full year’s depreciation in the year of purchase and none in the year of sale, ignore the dates within the year.',
    `Bought on 1 November 2025 for ${r(300000)}, 10% a year on the straight-line method, year ending 31 March: ${r(30000)} × 5/12 = ${r(12500)}.`,
    'Charging a full year in the year of purchase when the question asks for months in use, or miscounting the months.',
  ),
  card(
    6,
    'c3',
    'WDV after a part-year: the base for the next year',
    'The next year’s charge is the full annual rate on the book value left after the part-year charge.',
    `Bought on 1 October 2025 for ${r(400000)} at 15% WDV. 2025–26: ${r(400000)} × 15% × 6/12 = ${r(30000)}. 2026–27: (${r(400000)} − ${r(30000)}) × 15% = ${r(55500)}.`,
    'Charging only half a year again in the second year, or applying the rate to the original cost.',
  ),
  card(
    7,
    'c4',
    'Profit or loss on sale of an asset',
    'Sale proceeds − book value on the date of sale, where book value = cost − all depreciation up to the date of sale. A positive result is a profit and a negative one a loss; either goes to the Profit and Loss Account.',
    `Cost ${r(500000)}, depreciation up to the date of sale ${r(180000)}, so book value ${r(320000)}. Sold for ${r(290000)}: loss on sale ${r(30000)}.`,
    'Leaving out the depreciation for the months of the year of sale before working out the book value.',
  ),
  card(
    8,
    'c4',
    'Journal entry for a sale (depreciation credited to the asset account)',
    'Bank A/c Dr with the proceeds; Asset A/c Cr with the book value; the difference to Profit on Sale of Asset A/c (Cr) or Loss on Sale of Asset A/c (Dr).',
    `Book value ${r(85000)}, sold for ${r(92000)}: Bank A/c Dr ${r(92000)}; Machinery A/c Cr ${r(85000)}; Profit on Sale of Asset A/c Cr ${r(7000)}.`,
    'Crediting the asset account with the sale proceeds and leaving the difference sitting in the asset account.',
  ),
  card(
    9,
    'c5',
    'Change in the method of depreciation (AS 10)',
    'Treated as a change in accounting estimate and applied prospectively: from the year of change, apply the new method to the book value on that date. Earlier years’ figures stay as they are.',
    `Book value on 1 April 2025 after three years on the straight-line method: ${r(420000)}. Switching to 20% WDV: 2025–26 depreciation = ${r(420000)} × 20% = ${r(84000)}.`,
    'Applying the new rate to the original cost instead of the book value on the date of change.',
  ),
  card(
    10,
    'c5',
    'Revised useful life or residual value',
    'Spread the book value on the date of revision, less the revised residual value, over the useful life still remaining from that date.',
    `Book value ${r(300000)} on 1 April 2025; 5 years of life now remain; residual value ${r(20000)}: (${r(300000)} − ${r(20000)}) ÷ 5 = ${r(56000)} a year.`,
    'Dividing by the total revised life counted from the purchase date instead of the years still remaining.',
  ),
  card(
    11,
    'c6',
    'Amortisation',
    'The depreciation of an intangible asset (AS 26): its cost less residual value, usually nil, spread over its useful life, normally on the straight-line method.',
    `A software licence bought for ${r(360000)} with a useful life of 4 years and no residual value: amortisation ${r(90000)} a year.`,
    'Writing off a bought intangible in full in the year of purchase, or using a longer legal life when the useful life is shorter.',
  ),
  card(
    12,
    'c6',
    'Which intangibles are recorded as assets?',
    'Those the business controls, that will bring future benefits and whose cost can be measured, such as bought patents, copyrights, trademarks, software, licences and purchased goodwill. Goodwill, brands and customer lists built up inside the business are not recorded as assets.',
    `Meera & Co. pays ${r(200000)} for a patent with 8 years of useful life left: record a Patents A/c and amortise ${r(25000)} a year. The goodwill the firm has built through its own good service is not recorded.`,
    'Recording the firm’s own reputation as an asset because it clearly has value.',
  ),
  card(
    13,
    'c7',
    'Recording depreciation: asset account method',
    'Depreciation A/c Dr; Asset A/c Cr. The asset account then shows the written-down value. At the year end, Profit and Loss A/c Dr; Depreciation A/c Cr.',
    `Depreciation of ${r(45000)} on furniture: Depreciation A/c Dr ${r(45000)}, Furniture A/c Cr ${r(45000)}; then Profit and Loss A/c Dr ${r(45000)}, Depreciation A/c Cr ${r(45000)}.`,
    'Debiting the asset account, which increases the asset instead of reducing it.',
  ),
  card(
    14,
    'c7',
    'Recording depreciation: provision for depreciation method',
    'Depreciation A/c Dr; Provision for Depreciation A/c Cr. The asset account stays at original cost while the provision builds up the accumulated depreciation. The balance sheet shows cost less accumulated depreciation. On a sale, the accumulated depreciation on the asset sold is transferred out of the provision.',
    `Machinery cost ${r(800000)}, accumulated depreciation ${r(240000)}: the balance sheet shows Machinery ${r(800000)} less Provision for Depreciation ${r(240000)} = ${r(560000)}.`,
    'Crediting the year’s depreciation to the asset account when the question says a provision for depreciation account is kept.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A09:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nThe market price of the packaging machine owned by Vasudha Agro Foods rose during the year, so the firm need not charge any depreciation on it for that year.`,
    },
    conventions: ['The machine’s estimated residual value is well below its book value.'],
    hints: ['Is depreciation a measure of market price, or a share of cost?', 'Was the machine still being used up during the year?'],
    working: [
      {
        title: 'Check the statement',
        text: 'Depreciation allocates cost over the useful life; it is not a valuation. A higher market price does not cancel the year’s charge while the residual value stays below the book value.',
      },
    ],
    explanation:
      'False. Depreciation allocates the depreciable amount over the useful life. A rise in market price does not stop the machine being used up, so depreciation is still charged.',
    answer: false,
    reason:
      'Depreciation allocates the depreciable amount of the machine over its useful life. A rise in its market price does not stop the machine being used up, so depreciation is still charged.',
    errors: [
      {
        value: true,
        mistake: 'Treated depreciation as the fall in the asset’s market price.',
        why: 'Depreciation shares cost over the years of use; changes in market price do not cancel it.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A09:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nRavi Cold Chain and Sunrise Logistics each bought an identical refrigerated truck for ${r(1800000)} on the same day, and both charge depreciation at the same rate on the same method. Ravi Cold Chain credits depreciation to the truck account, while Sunrise Logistics keeps a provision for depreciation account. At the end of the second year, the book value of the truck is the same in both sets of accounts.`,
    },
    conventions: [],
    hints: [
      'Does the way depreciation is recorded change how much is charged?',
      'Under the provision method, book value = cost − balance of the provision.',
    ],
    working: [
      {
        title: 'Compare the two records',
        text: 'Asset account method: the truck account shows cost − depreciation to date. Provision method: the truck account stays at cost and the provision holds the depreciation to date, so book value = cost − provision. The figure is the same.',
      },
    ],
    explanation:
      'True. The recording method decides which account is credited, not how much depreciation is charged, so the book value is the same.',
    answer: true,
    reason:
      'The recording method changes where the depreciation is credited, not how much is charged. Under the provision method the truck appears at cost less accumulated depreciation, which equals the written-down value shown under the other method.',
    errors: [
      {
        value: false,
        mistake: 'Thought keeping a provision account changes the depreciation charged or the book value.',
        why: 'Both firms charge the same depreciation; the provision method only shows the cost and the accumulated depreciation separately.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A09:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nOver fifteen years, Kesar Sweets has built a loyal following through the quality of its sweets. The firm should record this self-built goodwill as an intangible asset and amortise it over its useful life.`,
    },
    conventions: ['The firm follows AS 26 (intangible assets).'],
    hints: ['Was this goodwill bought, or built up inside the business?', 'An intangible is recorded only when its cost can be measured reliably.'],
    working: [
      {
        title: 'Check the statement',
        text: 'Goodwill built up inside the business has no cost that can be measured reliably and cannot be separated from the business, so it is not recorded as an asset.',
      },
    ],
    explanation:
      'False. Under AS 26, goodwill generated inside the business is not recognised as an asset. Only goodwill that is bought is recorded.',
    answer: false,
    reason:
      'Under AS 26, goodwill generated inside the business is not recognised as an asset, because its cost cannot be measured reliably and it cannot be separated from the business. Only goodwill that is bought is recorded.',
    errors: [
      {
        value: true,
        mistake: 'Recorded an intangible because it clearly has value, without asking whether it was bought at a measurable cost.',
        why: 'Self-built goodwill has no reliable cost and cannot be separated from the business, so it is not recorded as an asset.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A09:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Tara Printers buys a binding machine for ${r(500000)} and pays ${r(20000)} to install it. Its estimated residual value is ${r(40000)}. What is the depreciable amount of the machine?`,
    },
    conventions: ['The installation is needed to bring the machine into working condition.'],
    hints: ['Cost includes every amount spent to make the machine ready for use.', 'Depreciable amount = cost − residual value.'],
    working: [
      { title: 'Cost', text: `${r(500000)} + ${r(20000)} = ${r(520000)}` },
      { title: 'Depreciable amount', text: `${r(520000)} − ${r(40000)} = ${r(480000)}` },
    ],
    explanation: `The machine costs ${r(520000)} including installation. Taking off the residual value of ${r(40000)} leaves a depreciable amount of ${r(480000)}.`,
    options: [
      { id: 'a', text: r(460000) },
      { id: 'b', text: r(480000) },
      { id: 'c', text: r(520000) },
      { id: 'd', text: r(560000) },
    ],
    answer: 'b',
    errors: [
      {
        value: 'a',
        mistake: 'Left the installation charges out of cost.',
        why: 'Installation is needed to make the machine usable, so it is part of cost.',
      },
      {
        value: 'c',
        mistake: 'Did not take off the residual value.',
        why: 'The residual value comes back when the machine is disposed of, so it is not written off.',
        key: true,
      },
      {
        value: 'd',
        mistake: 'Added the residual value instead of taking it off.',
        why: 'The residual value reduces the amount to be written off; it is never added to cost.',
      },
    ],
  },
  {
    id: 'hw:A09:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Indus Packaging bought a sealing machine on 1 April 2022 for ${r(600000)}, expecting to use it for 6 years with no residual value. On 1 April 2025, after three years’ depreciation, a technical review finds the machine will last 5 more years from that date. How much depreciation should be charged each year from 2025–26 onwards?`,
    },
    conventions: [
      'Depreciation is charged on the straight-line method.',
      'As per AS 10, the revised estimate is applied prospectively.',
      'The residual value is still nil.',
      FY_END,
    ],
    hints: ['Find the book value on 1 April 2025.', 'Spread that book value over the years still remaining.'],
    working: [
      { title: 'Depreciation charged so far', text: `${r(600000)} ÷ 6 × 3 = ${r(300000)}` },
      { title: 'Book value on 1 April 2025', text: `${r(600000)} − ${r(300000)} = ${r(300000)}` },
      { title: 'Revised yearly charge', text: `${r(300000)} ÷ 5 = ${r(60000)}` },
    ],
    explanation: `A revised useful life changes the charge from the year of revision onwards: the book value of ${r(300000)} is spread over the 5 years that remain.`,
    options: [
      { id: 'a', text: r(60000) },
      { id: 'b', text: r(75000) },
      { id: 'c', text: r(100000) },
      { id: 'd', text: r(37500) },
    ],
    answer: 'a',
    errors: [
      {
        value: 'b',
        mistake: 'Spread the original cost over the revised total life.',
        why: 'Three years’ depreciation has already been charged; only the book value on the date of revision is left to spread.',
      },
      {
        value: 'c',
        mistake: 'Ignored the revised estimate.',
        why: 'Useful life is reviewed, and a revised estimate changes the charge from the year of revision.',
      },
      {
        value: 'd',
        mistake: 'Divided by the total life instead of the remaining life.',
        why: 'The book value has to be written off over the 5 years still to come, not over the whole life since purchase.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A09:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Neel Electricals buys a testing machine for ${r(100000)} and compares two choices: 20% a year of original cost on the straight-line method, or 20% a year on the written-down value method. Which statement about the **third** year’s depreciation is correct?`,
    },
    conventions: ['The machine is put to use at the start of the first year.', 'Neither choice uses a residual value.'],
    hints: ['The straight-line charge is the same every year.', 'For written-down value, work out the book value at the start of each year.'],
    working: [
      { title: 'Straight-line', text: `${r(100000)} × 20% = ${r(20000)} every year` },
      {
        title: 'Written-down value',
        text: `Year 1: ${r(20000)}, leaving ${r(80000)}. Year 2: ${r(16000)}, leaving ${r(64000)}. Year 3: ${r(64000)} × 20% = ${r(12800)}.`,
      },
    ],
    explanation: `In the third year the written-down value charge has fallen to ${r(12800)}, while the straight-line charge stays at ${r(20000)}.`,
    options: [
      { id: 'a', text: `Written-down value ${r(12800)}, which is less than straight-line ${r(20000)}` },
      { id: 'b', text: `Both methods charge ${r(20000)}` },
      { id: 'c', text: `Written-down value ${r(16000)}, which is less than straight-line ${r(20000)}` },
      { id: 'd', text: `Written-down value ${r(51200)}, which is more than straight-line ${r(20000)}` },
    ],
    answer: 'a',
    errors: [
      {
        value: 'b',
        mistake: 'Applied the written-down value rate to the original cost every year.',
        why: 'On the written-down value method the rate applies to the book value at the start of each year, which keeps falling.',
        key: true,
      },
      {
        value: 'c',
        mistake: 'Stopped one year early.',
        why: `${r(16000)} is the second year’s charge; the third year’s is 20% of ${r(64000)}.`,
      },
      {
        value: 'd',
        mistake: 'Gave the book value at the end of the third year instead of the charge.',
        why: `${r(51200)} is what is left after three years; the third year’s charge is ${r(12800)}.`,
      },
    ],
  },
  {
    id: 'hw:A09:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Rana Dairy bought a milk chilling unit for ${r(460000)} and paid ${r(20000)} to transport and install it. The unit is expected to be used for 5 years and then sold for ${r(30000)}. Find the yearly depreciation.`,
    },
    conventions: [
      'Depreciation is charged on the straight-line method.',
      'The transport and installation are needed to bring the unit into use.',
      WHOLE_RUPEES,
    ],
    hints: ['Add every cost of getting the unit ready for use.', 'Take off the residual value, then divide by the useful life.'],
    working: [
      { title: 'Cost', text: `${r(460000)} + ${r(20000)} = ${r(480000)}` },
      { title: 'Depreciable amount', text: `${r(480000)} − ${r(30000)} = ${r(450000)}` },
      { title: 'Yearly depreciation', text: `${r(450000)} ÷ 5 = ${r(90000)}` },
    ],
    explanation: `The cost of ${r(480000)} less the residual value of ${r(30000)} is spread evenly over 5 years: ${r(90000)} a year.`,
    unit: 'rupees',
    answer: 90000,
    tolerance: 0,
    display: r(90000),
    errors: [
      {
        value: 96000,
        mistake: 'Did not take off the residual value.',
        why: `About ${r(30000)} comes back at the end, so only ${r(450000)} is used up over the 5 years.`,
        key: true,
      },
      {
        value: 86000,
        mistake: 'Left the transport and installation out of cost.',
        why: 'Costs of bringing an asset to working condition are part of its cost.',
      },
      {
        value: 102000,
        mistake: 'Added the residual value instead of taking it off.',
        why: 'The residual value reduces the amount to be written off.',
      },
    ],
  },
  {
    id: 'hw:A09:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: `Sana Opticals bought a lens edging machine on 1 August 2025 for ${r(240000)} and spent ${r(12000)} installing it. Find the depreciation for the year ended 31 March 2026.`,
    },
    conventions: [
      'Depreciation is charged at 10% of original cost a year on the straight-line method.',
      'The machine is put to use on the day it is bought.',
      'Depreciation is charged for the months the asset is in use.',
      FY_END,
      WHOLE_RUPEES,
    ],
    hints: ['Cost includes the installation.', 'Count the months from 1 August 2025 to 31 March 2026.'],
    working: [
      { title: 'Cost', text: `${r(240000)} + ${r(12000)} = ${r(252000)}` },
      { title: 'Months in use', text: '1 August 2025 to 31 March 2026 = 8 months' },
      { title: 'Depreciation', text: `${r(252000)} × 10% × 8/12 = ${r(16800)}` },
    ],
    explanation: `A full year’s charge would be ${r(25200)}, but the machine was in use for only 8 months: ${r(25200)} × 8/12 = ${r(16800)}.`,
    unit: 'rupees',
    answer: 16800,
    tolerance: 0,
    display: r(16800),
    errors: [
      {
        value: 25200,
        mistake: 'Charged a full year’s depreciation.',
        why: 'The machine was in use for only 8 months of the year, and the question charges for the months in use.',
        key: true,
      },
      {
        value: 16000,
        mistake: 'Left the installation out of cost.',
        why: 'Installation is needed to make the machine usable, so it is part of the cost depreciated.',
      },
      {
        value: 14700,
        mistake: 'Counted 7 months by leaving out August.',
        why: 'The machine was in use from 1 August, so August counts: August to March is 8 months.',
      },
    ],
  },
  {
    id: 'hw:A09:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 4,
    prompt: {
      text: `Jyoti Polymers bought an extrusion machine on 1 April 2022 for ${r(900000)} and charged depreciation at 10% a year of original cost on the straight-line method. From 1 April 2025 the firm decides that the written-down value method at 15% a year better matches how the machine is used. Find the depreciation for the year ended 31 March 2026.`,
    },
    conventions: [
      'As per AS 10, the change in method is a change in accounting estimate and is applied prospectively.',
      'The machine was put to use on the day it was bought.',
      FY_END,
      WHOLE_RUPEES,
    ],
    hints: [
      'Find the book value on 1 April 2025 after three years on the straight-line method.',
      'Apply the new rate to that book value.',
    ],
    working: [
      { title: 'Straight-line depreciation for 2022–23 to 2024–25', text: `${r(900000)} × 10% × 3 = ${r(270000)}` },
      { title: 'Book value on 1 April 2025', text: `${r(900000)} − ${r(270000)} = ${r(630000)}` },
      { title: 'Depreciation for 2025–26', text: `${r(630000)} × 15% = ${r(94500)}` },
    ],
    explanation: `Applied prospectively, the new method starts from the book value on the date of change: ${r(630000)} × 15% = ${r(94500)}.`,
    unit: 'rupees',
    answer: 94500,
    tolerance: 0,
    display: r(94500),
    errors: [
      {
        value: 135000,
        mistake: 'Applied the new rate to the original cost.',
        why: `The written-down value method works on the book value, which on 1 April 2025 is ${r(630000)}.`,
        key: true,
      },
      {
        value: 90000,
        mistake: 'Kept charging on the old method.',
        why: 'The change takes effect from 2025–26, so that year is charged on the new method.',
      },
      {
        value: 108000,
        mistake: 'Took off only two years’ depreciation to find the book value.',
        why: 'The machine was depreciated for three years, 2022–23, 2023–24 and 2024–25, before the change.',
      },
    ],
  },
  {
    id: 'hw:A09:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `On 30 September 2025, Lakshmi Caterers sold a cooking range for ${r(70000)}; the buyer paid by cheque. The Kitchen Equipment A/c has already been credited with depreciation up to the date of sale, which leaves a book value of ${r(62000)} for this cooking range. Journalise the sale.`,
    },
    conventions: [DIRECT_TO_ASSET, 'Record the sale in one combined journal entry.'],
    hints: [
      'The asset account gives up the book value of the cooking range.',
      'Compare the sale price with the book value: is the difference a profit or a loss?',
    ],
    working: [
      { title: 'Profit or loss on sale', text: `${r(70000)} − ${r(62000)} = ${r(8000)} profit` },
      {
        title: 'Entry',
        text: `Bank A/c Dr ${r(70000)}; Kitchen Equipment A/c Cr ${r(62000)}; Profit on Sale of Asset A/c Cr ${r(8000)}`,
      },
    ],
    explanation: `The bank receives ${r(70000)}, the Kitchen Equipment A/c is cleared of the book value of ${r(62000)}, and the excess of ${r(8000)} is a profit on sale.`,
    accounts: [
      'Bank A/c',
      'Loss on Sale of Asset A/c',
      'Kitchen Equipment A/c',
      'Depreciation A/c',
      'Profit on Sale of Asset A/c',
      'Provision for Depreciation A/c',
    ],
    answer: [
      { account: 'Bank A/c', side: 'dr', amount: 70000 },
      { account: 'Kitchen Equipment A/c', side: 'cr', amount: 62000 },
      { account: 'Profit on Sale of Asset A/c', side: 'cr', amount: 8000 },
    ],
    narration: 'Being the cooking range sold and the profit on sale recorded.',
    errors: [
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 70000 },
          { account: 'Kitchen Equipment A/c', side: 'cr', amount: 70000 },
        ],
        mistake: 'Credited the whole sale price to the asset account.',
        why: `That leaves a credit of ${r(8000)} in the account of an asset no longer owned; the excess over book value is a profit on sale.`,
        key: true,
      },
      {
        value: [
          { account: 'Bank A/c', side: 'dr', amount: 70000 },
          { account: 'Loss on Sale of Asset A/c', side: 'dr', amount: 8000 },
          { account: 'Kitchen Equipment A/c', side: 'cr', amount: 78000 },
        ],
        mistake: 'Treated the difference as a loss.',
        why: 'The sale price is more than the book value, so the business has made a profit, not a loss.',
      },
    ],
  },
  {
    id: 'hw:A09:11',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'format',
    difficulty: 'complex',
    marks: 5,
    prompt: {
      text: 'Prepare the Machinery A/c of Ruchi Food Products for the two years ended 31 March 2025 and 31 March 2026 from the details below. The business does not keep a provision for depreciation account.',
      tables: [
        {
          head: ['Date', 'Event', 'Amount'],
          rows: [
            ['1 April 2024', 'First machine bought, paid by cheque', r(400000)],
            ['1 October 2025', 'Second machine bought, paid by cheque', r(200000)],
          ],
        },
      ],
    },
    conventions: [
      'Depreciation is charged at 15% a year on the written-down value method.',
      DIRECT_TO_ASSET,
      'Each machine is put to use on the day it is bought.',
      'Depreciation is charged for the months the asset is in use.',
      'Show each year’s depreciation as a single row and each year’s totals on a Total row.',
      FY_END,
    ],
    hints: [
      `2024–25: 15% of ${r(400000)}.`,
      '2025–26: 15% of the first machine’s book value, plus 15% of the second machine for 6 months.',
      'Carry the balance down at each year end and bring it down on 1 April.',
    ],
    working: [
      { title: 'Depreciation for 2024–25', text: `${r(400000)} × 15% = ${r(60000)}` },
      { title: 'Depreciation for 2025–26 on the first machine', text: `(${r(400000)} − ${r(60000)}) × 15% = ${r(51000)}` },
      { title: 'Depreciation for 2025–26 on the second machine', text: `${r(200000)} × 15% × 6/12 = ${r(15000)}` },
      {
        title: 'Balance carried down on 31 March 2026',
        text: `${r(340000)} + ${r(200000)} − ${r(66000)} = ${r(474000)}`,
      },
    ],
    explanation: `Each year the account is debited with purchases and credited with that year’s depreciation. The 2025–26 charge of ${r(66000)} is ${r(51000)} on the first machine’s book value plus ${r(15000)} on the second machine for its 6 months in use, leaving ${r(474000)} to carry down.`,
    title: 'Machinery A/c',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: [
      'To Balance b/d',
      'By Provision for Depreciation A/c',
      'To Bank A/c',
      'By Depreciation A/c',
      'To Depreciation A/c',
      'By Balance c/d',
      'By Bank A/c',
      'Total',
    ],
    answer: [
      { label: 'To Bank A/c', cells: [400000, null] },
      { label: 'By Depreciation A/c', cells: [null, 60000] },
      { label: 'By Balance c/d', cells: [null, 340000] },
      { label: 'Total', cells: [400000, 400000], subtotal: true },
      { label: 'To Balance b/d', cells: [340000, null] },
      { label: 'To Bank A/c', cells: [200000, null] },
      { label: 'By Depreciation A/c', cells: [null, 66000] },
      { label: 'By Balance c/d', cells: [null, 474000] },
      { label: 'Total', cells: [540000, 540000], subtotal: true },
      { label: 'To Balance b/d', cells: [474000, null] },
    ],
    alternatives: {
      'To Balance b/d': ['To Balance brought down', 'To Opening Balance b/d'],
      'To Bank A/c': ['To Bank', 'To Bank Account'],
      'By Depreciation A/c': ['By Depreciation', 'By Depreciation Account'],
      'By Balance c/d': ['By Balance carried down', 'By Closing Balance c/d'],
      Total: ['Totals'],
    },
    errors: [
      {
        value: 'By Depreciation A/c',
        mistake: 'Charged a full year’s depreciation on the machine bought on 1 October 2025.',
        why: `It was in use for 6 months of that year, so its charge is ${r(15000)}, not ${r(30000)}.`,
        key: true,
      },
      {
        value: 'By Depreciation A/c',
        mistake: 'Applied the rate to the first machine’s original cost in the second year.',
        why: `On the written-down value method the rate applies to the book value at the start of the year, ${r(340000)}.`,
      },
      {
        value: 'By Balance c/d',
        mistake: 'Carried down the balance before taking off the year’s depreciation.',
        why: 'Depreciation is credited first; the balance carried down is what is left.',
      },
    ],
  },
  {
    id: 'hw:A09:12',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: {
      text: 'Mehta Hardware has always credited depreciation on its shop fittings to the Shop Fittings A/c. Its accountant proposes keeping a Provision for Depreciation A/c instead. Explain how the two ways of recording depreciation differ.',
    },
    conventions: [],
    hints: [
      'Compare which account is credited each year and what the asset account then shows.',
      'Then compare the balance sheet, the profit, and the entries on a sale.',
    ],
    working: [
      {
        title: 'Plan the answer',
        text: 'Take one point at a time: the yearly entry, the asset account, the balance sheet, then the effect on profit and on a sale.',
      },
    ],
    explanation:
      'Both ways charge the same depreciation and give the same book value. They differ in which account is credited and in how much detail the accounts and the balance sheet show.',
    steps: [
      {
        text: 'Yearly entry: under the asset account method, Depreciation A/c is debited and the Shop Fittings A/c credited; under the provision method, the credit goes to Provision for Depreciation A/c instead.',
        marks: 1,
      },
      {
        text: 'Asset account: under the asset account method it falls each year to the written-down value; under the provision method it stays at original cost and the provision builds up the accumulated depreciation.',
        marks: 1,
      },
      {
        text: 'Balance sheet: the asset account method shows only the written-down value; the provision method shows original cost less accumulated depreciation, so a reader sees both the cost and how much has been written off.',
        marks: 1,
      },
      {
        text: 'Profit and sale: the depreciation charged to the Profit and Loss A/c is the same either way; on a sale under the provision method, the accumulated depreciation on the asset sold must be transferred out of the provision before the profit or loss is found.',
        marks: 1,
      },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: sharing the cost of an asset'),
  cardsLevel(T, 2, 'Cards: rules, formats and shortcuts'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 4),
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
    'Guided practice',
    6,
    0.7,
    { kinds: ['tf', 'mcq', 'numeric', 'entry', 'format'], difficulty: ['medium'], handwrittenIds: hw(2, 5) },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Methods and part-years', 8, 0.7, {
    templateIds: [
      'A09.wdv-second-year',
      'A09.book-value-after-n',
      'A09.prorata-purchase',
      'A09.residual-from-charge',
      'A09.mcq-method-suits-asset',
      'A09.format-asset-account-one-year',
    ],
    handwrittenIds: hw(6, 8),
  }),
  questionLevel(T, 7, 'medium', 'Selling an asset', 8, 0.7, {
    templateIds: ['A09.disposal-slm-profit', 'A09.entry-disposal-loss', 'A09.set-journalise-year'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'entry', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hw(9, 11),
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
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, {
    templateIds: ['A09.format-asset-account-disposal', 'A09.long-slm-vs-wdv'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Residual value', definition: 'The amount a business expects to get for an asset when it stops using it, after the costs of disposing of it.' },
  { term: 'Useful life', definition: 'The period over which the business expects to use an asset.' },
  { term: 'Depreciable amount', definition: 'The cost of an asset less its residual value: the total to be written off over its useful life.' },
  {
    term: 'Written-down value',
    definition: 'The cost of an asset less all the depreciation charged on it so far; also the name of the method that charges a fixed rate on this figure each year.',
  },
  { term: 'Book value', definition: 'The figure at which an asset stands in the accounts on a date: cost less accumulated depreciation.' },
  { term: 'Amortisation', definition: 'Depreciation of an intangible asset, such as a patent or software, over its useful life.' },
  { term: 'Intangible asset', definition: 'An asset without physical form, such as a patent, copyright, trademark or software, that the business controls and expects to benefit from.' },
  {
    term: 'Provision for depreciation',
    definition: 'An account credited with each year’s depreciation so that the asset account can stay at original cost.',
  },
  { term: 'Accumulated depreciation', definition: 'The total depreciation charged on an asset from the date it was put to use up to a given date.' },
  {
    term: 'Change in accounting estimate',
    definition:
      'A revision of an estimate such as useful life or residual value; a change in the depreciation method is treated the same way. It is applied from the year of the change onwards.',
  },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U5',
    unitTitle: 'Depreciation and Amortisation',
    title: 'Depreciation and amortisation',
    summary:
      'Why the cost of an asset is shared across the years that use it: the straight-line and written-down value methods, part-year charges, sales, changes in estimates, amortisation of intangibles and the two ways of recording depreciation.',
    order: 9,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
