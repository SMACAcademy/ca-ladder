/**
 * A08 Inventories: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Treatments follow AS 2 as taught at Foundation: lower of cost and net realisable value
 * item by item, cost by FIFO or weighted average (LIFO is not permitted).
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A08';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const AS2 = 'Inventories are valued as per AS 2: at the lower of cost and net realisable value.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What goes into the cost of inventories',
    oneLiner: 'Cost is the purchase price, conversion costs and other costs of bringing goods to their present location and condition, and nothing else.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Net realisable value',
    oneLiner: 'Net realisable value is the expected selling price less the costs still needed to complete the goods and to sell them.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Lower of cost and net realisable value, item by item',
    oneLiner: 'Each item is shown at the lower of its cost and its net realisable value; a gain on one item never covers a loss on another.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'FIFO and choosing a cost formula',
    oneLiner: 'Distinct items keep their own cost; interchangeable items use FIFO or weighted average, and under FIFO the oldest units go out first.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Weighted average: periodic and perpetual',
    oneLiner: 'The periodic average is worked once for the period; the perpetual average is worked again after every receipt.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Periodic and perpetual inventory systems',
    oneLiner: 'The perpetual system keeps a running balance checked by counts; the periodic system finds inventory only by a count.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Counting inventory on a date other than the year end',
    oneLiner: 'A count taken before or after the year end is adjusted, at cost, for goods that moved in or out between the two dates.',
    links: ['c6', 'c3'],
  },
  {
    id: 'c8',
    title: 'What AS 2 covers',
    oneLiner: 'AS 2 applies to goods held for sale, goods in production for sale and materials for production, with a few named exclusions.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c9',
    title: 'Goods on approval, in transit and on consignment',
    oneLiner: 'Stock is what the firm owns, not what it holds: goods with customers on approval, purchases in transit after title has passed and goods with an agent are added at cost; a principal’s goods held as agent are taken out.',
    links: ['c7', 'c3'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A08:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Kaveri Traders holds two lines of fans on 31 March 2026. Ceiling fans cost ${r(12000)} and will realise ${r(15000)} after selling costs. Table fans cost ${r(9000)} and will realise only ${r(7500)}. At what amount is the closing inventory shown?`,
    },
    conventions: [AS2, 'Cost and net realisable value are compared item by item.', WHOLE_RUPEES],
    hints: ['Take the lower figure for each line of fans.', 'Then add the two.'],
    working: [
      { title: 'Ceiling fans', text: `Lower of ${r(12000)} and ${r(15000)} = ${r(12000)}` },
      { title: 'Table fans', text: `Lower of ${r(9000)} and ${r(7500)} = ${r(7500)}` },
      { title: 'Total', text: `${r(12000)} + ${r(7500)} = ${r(19500)}` },
    ],
    explanation: `Item by item, the ceiling fans stay at cost and the table fans are written down to net realisable value: ${r(19500)}.`,
    unit: 'rupees',
    answer: 19500,
    tolerance: 0,
    display: r(19500),
    errors: [
      { value: 21000, mistake: 'Compared total cost with total net realisable value.', why: `Total cost ${r(21000)} is below total net realisable value ${r(22500)}, but the comparison must be item by item, so the loss on table fans is not hidden.`, key: true },
      { value: 22500, mistake: 'Valued both lines at net realisable value.', why: 'Ceiling fans realise more than cost, so they stay at cost; profit is not taken before the sale.' },
      { value: 27000, mistake: 'Took the higher figure for each line.', why: 'Inventory is valued at the lower of cost and net realisable value.' },
    ],
  },
  {
    id: 'lesson:A08:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nThe rent of the godown where Kaveri Traders keeps finished fans awaiting sale is part of the cost of its closing inventory.` },
    conventions: [],
    hints: ['Does the rent help bring the fans to their present location and condition?', 'When is storage part of cost?'],
    working: [{ title: 'Check the statement', text: 'The fans are already in saleable condition; storing them is not a step in producing them.' }],
    explanation:
      'False. Storage costs are left out of cost unless they are necessary in the production process before a further stage. Storing goods that are ready for sale is not.',
    answer: false,
    reason: 'Storage costs are excluded from cost unless they are necessary in the production process before a further production stage; storing goods awaiting sale is not.',
    errors: [
      {
        value: true,
        mistake: 'Treated every cost of holding goods as part of their cost.',
        why: 'AS 2 includes only costs of purchase, conversion and bringing the goods to their present location and condition.',
        key: true,
      },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Kaveri Traders counts its fans**',
      `It is 31 March and Kaveri Traders, a fan dealer in Madurai, has a godown still holding fans. The owner needs a figure for them, because whatever is still in hand was not sold this year and must not be charged as a cost of this year’s sales.`,
      '',
      `Two questions decide the figure. First, what did the fans cost? That is the price paid after trade discount, plus the freight and transit insurance to bring them to the godown. The GST on the bill does not count, because it comes back as input tax credit, and nor does the salary of the shop staff, because that is a cost of selling, not of buying.`,
      '',
      `Second, what will the fans fetch? A batch of table fans got wet in the monsoon and will now sell only at a discount. If the owner kept them at cost, the balance sheet would show an asset worth more than the business will ever receive. So each line of fans goes in at its cost, or at what it will realise if that is lower.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the lower of the two?**',
      'Inventory is carried forward to be sold next year. If it will realise less than it cost, the loss has already happened, so it is recognised now, not when the goods are sold.',
      'If it will realise more than cost, the profit has not happened yet: it is earned only on sale. So inventory is never written up above cost.',
      'Comparing item by item stops a profit expected on one line from hiding a loss already suffered on another.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'What goes into the cost of inventories under AS 2',
      head: ['Included in cost', 'Left out of cost'],
      rows: [
        ['Purchase price less trade discounts and rebates', 'Taxes recovered later, such as GST with input tax credit'],
        ['Duties and taxes that cannot be recovered', 'Abnormal wastage of materials, labour or other costs'],
        ['Freight inward, transit insurance and handling', 'Storage, unless needed in production before a further stage'],
        ['Direct labour and production overheads', 'Administrative overheads that do not bring goods to their present location and condition'],
        ['Fixed production overheads, shared over normal capacity', 'Selling and distribution costs'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Valuing closing inventory, step by step',
    steps: [
      { title: '1. Is it inventory under AS 2?', md: 'Goods held for sale, work in progress for sale and materials for production are. Construction contract work in progress, shares held as stock-in-trade, service providers’ work in progress and some producers’ inventories are not.' },
      { title: '2. Find the cost of each item', md: 'Distinct items keep their own cost (specific identification). Interchangeable items use FIFO or the weighted average formula. LIFO is not allowed.' },
      { title: '3. Find the net realisable value of each item', md: 'Expected selling price, less costs still needed to complete the item, less the costs of making the sale.' },
      { title: '4. Take the lower, item by item', md: 'Add the lower figures. Materials for production stay at cost if the finished goods will sell at or above cost.' },
      { title: '5. Adjust a count taken on another date', md: 'Undo, at cost, every movement of goods between the count date and the year end.' },
      { title: '6. Count what the firm owns, not what it holds', md: 'Add goods with customers on approval, goods bought and in transit once title has passed, and goods unsold with an agent, all at cost. Take out goods held for a principal on consignment. Goods already approved or sold and dispatched are sales, not stock.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'FIFO and weighted average on the same figures',
    md: [
      `Kaveri Traders starts April with 100 table fans at ${r(900)}. It buys 200 at ${r(960)} on 10 April and sells 180 on 20 April. 120 fans are left.`,
      '',
      `**FIFO**: the 180 sold are the 100 old fans and 80 of the new ones, so the 120 left are all from the 10 April lot: 120 × ${r(960)} = ${r(115200)}.`,
      '',
      `**Weighted average**: goods available are 300 fans costing ${r(90000)} + ${r(192000)} = ${r(282000)}, so the rate is ${r(282000)} / 300 = ${r(940)}. The 120 left are worth 120 × ${r(940)} = ${r(112800)}.`,
      '',
      'Here the only receipt comes before the only issue, so the periodic and perpetual averages agree. When an issue comes between two receipts, the perpetual system prices it at the rate on that day, so the two can differ. A rate that does not come out exact is worked to 2 decimal places, and the question says how values are rounded.',
    ].join('\n'),
    table: {
      head: ['Method', 'Closing inventory', 'Cost of goods sold'],
      rows: [
        ['FIFO', r(115200), r(166800)],
        ['Weighted average', r(112800), r(169200)],
      ],
    },
  },
  {
    type: 'example',
    title: 'A count taken after the year end',
    md: [
      `Kaveri Traders could count only on 6 April 2026, when the fans in hand cost ${r(410000)}. Between 1 April and 6 April it sold fans for ${r(50000)} at a gross profit of 20% on sales, and received a new lot costing ${r(36000)}.`,
      '',
      `The fans sold were in the godown on 31 March, so add them back at cost: ${r(50000)} × 80% = ${r(40000)}. The new lot arrived after 31 March, so take it out.`,
      '',
      `Inventory on 31 March 2026 = ${r(410000)} + ${r(40000)} − ${r(36000)} = ${r(414000)}.`,
    ].join('\n'),
  },
  {
    type: 'example',
    title: 'Goods the count misses, and goods it should not include',
    md: [
      `On 31 March 2026 the fans in Kaveri Traders’ godown cost ${r(340000)}. That figure includes table fans costing ${r(26000)} that a Coimbatore maker sent for Kaveri to sell as its agent: they belong to the maker, so they come out.`,
      '',
      `Fans priced at ${r(30000)} went to a dealer on approval, and the approval period runs to 15 April. Until the dealer approves them they are still Kaveri’s, but the ${r(30000)} carries a profit of 20% on sales, so they go back in at cost: ${r(30000)} × 80% = ${r(24000)}.`,
      '',
      `A lot costing ${r(18000)}, bought on terms that pass title on dispatch, left the supplier on 29 March and arrives on 3 April: Kaveri owns it, so it is added. Fans costing ${r(40000)} lie unsold with Kaveri’s agent in Salem: still Kaveri’s, so they are added too.`,
      '',
      `Stock on 31 March 2026 = ${r(340000)} − ${r(26000)} + ${r(24000)} + ${r(18000)} + ${r(40000)} = ${r(396000)}.`,
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A08.card-${String(n).padStart(2, '0')}`,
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
    'Cost of purchase',
    'Purchase price less trade discounts and rebates, plus duties and taxes that cannot be recovered, plus freight, handling and other costs of bringing the goods in.',
    `List price ${r(50000)} less 10% trade discount = ${r(45000)}; add freight ${r(1200)} and transit insurance ${r(300)}: cost ${r(46500)}. GST with input tax credit is left out.`,
    'Adding GST that will be recovered as input tax credit, or forgetting to take off the trade discount.',
  ),
  card(
    2,
    'c1',
    'Costs left out of inventory under AS 2',
    'Abnormal wastage; storage unless needed in production before a further stage; administrative overheads that do not bring goods to their present location and condition; selling costs.',
    `Of a month’s costs of ${r(80000)}, sales staff salaries of ${r(12000)} and ${r(3000)} of abnormal wastage are expenses of the month, not part of inventory.`,
    'Treating every cost of the business as part of the cost of goods in hand.',
  ),
  card(
    3,
    'c1',
    'Fixed production overheads and normal capacity',
    'Fixed production overheads are shared over the normal capacity. When output is lower, the unabsorbed part is an expense of the year, not loaded onto the units made.',
    `Fixed overheads ${r(240000)}, normal capacity 20,000 units, actual output 16,000: ${r(12)} a unit goes into cost; the unabsorbed ${r(48000)} is an expense.`,
    'Dividing fixed overheads by the units actually made, which overstates inventory in a slack year.',
  ),
  card(
    4,
    'c2',
    'Net realisable value',
    'Estimated selling price in the ordinary course of business, less the estimated costs of completion and the estimated costs necessary to make the sale.',
    `Selling price ${r(500)}, commission 10%, delivery ${r(20)}: net realisable value = ${r(500)} − ${r(50)} − ${r(20)} = ${r(430)} a unit.`,
    'Using the selling price without deducting the costs of making the sale.',
  ),
  card(
    5,
    'c2',
    'Net realisable value of work in progress',
    'Start from the selling price of the finished item and deduct what is still to be spent: the cost to complete it and the cost to sell it. The cost already incurred is not deducted.',
    `Finished price ${r(1200)}, cost to complete ${r(300)}, selling costs ${r(60)}: net realisable value ${r(840)} a unit, compared with the ${r(900)} already spent.`,
    'Forgetting the cost to complete, or deducting the cost already spent.',
  ),
  card(
    6,
    'c3',
    'Lower of cost and net realisable value, item by item',
    'Each item or group of similar items goes in at the lower of its cost and net realisable value. Profit expected on one item is not set off against a loss on another.',
    `Item A: cost ${r(8000)}, net realisable value ${r(10000)} → ${r(8000)}. Item B: cost ${r(6000)}, net realisable value ${r(5000)} → ${r(5000)}. Inventory ${r(13000)}, not the ${r(14000)} a total comparison gives.`,
    'Comparing total cost with total net realisable value.',
  ),
  card(
    7,
    'c3',
    'Raw materials held for production',
    'Materials are not written down below cost if the finished goods they go into will sell at or above cost. If the finished goods will sell below cost, the materials are written down, and replacement cost may be the best measure of their net realisable value.',
    `Steel costing ${r(70)} a kg now costs ${r(62)} to replace. Finished pumps cost ${r(4000)} and sell at ${r(4600)}: the steel stays at ${r(70)} a kg.`,
    'Writing materials down just because their own price fell.',
  ),
  card(
    8,
    'c4',
    'FIFO (first-in, first-out)',
    'The oldest units are taken to be sold or issued first, so the units left are the latest ones bought. The closing figure is the same on the periodic and perpetual systems.',
    `Opening 100 at ${r(50)}, bought 200 at ${r(55)}, 220 sold: the 80 left are at ${r(55)}, worth ${r(4400)}.`,
    'Valuing the units left at the oldest prices.',
  ),
  card(
    9,
    'c4',
    'Choosing a cost formula under AS 2',
    'Items that are not interchangeable, or made for a particular order, use specific identification of their own cost. Interchangeable items use FIFO or weighted average. LIFO is not permitted.',
    `A custom machine costing ${r(380000)} made to a customer’s order keeps that cost; identical bags of cement use FIFO or weighted average.`,
    'Using LIFO, or applying a formula to items that each have their own identity.',
  ),
  card(
    10,
    'c5',
    'Periodic weighted average',
    'One rate for the period: total cost of goods available divided by total units available, worked to 2 decimal places when it is not exact. Units sold and units left both carry it.',
    `300 units at ${r(40)} and 500 at ${r(44)}: ${r(34000)} / 800 = ${r(42.5, { paise: true })} a unit.`,
    'Taking a simple average of the prices without weighting them by quantity.',
  ),
  card(
    11,
    'c5',
    'Perpetual weighted average',
    'A new rate after each receipt: balance value divided by balance quantity. Each issue is priced at the rate on the day of issue, and the balance falls by the issue value.',
    `Balance 200 at ${r(50)}; receive 300 at ${r(55)}: new rate ${r(26500)} / 500 = ${r(53)}. An issue of 250 is valued at ${r(13250)}.`,
    'Using one average for the whole period, which is the periodic method.',
  ),
  card(
    12,
    'c6',
    'Perpetual inventory system',
    'Every receipt and issue is recorded as it happens in stores ledgers or bin cards, so the balance is known at any time. Counts are still taken to check it and to find shortages.',
    `The ledger shows 1,200 kg at ${r(65)}; a count finds 1,180 kg. The 20 kg shortage, ${r(1300)}, is looked into and, if abnormal, written off.`,
    'Thinking a perpetual system removes the need to count.',
  ),
  card(
    13,
    'c6',
    'Periodic inventory system',
    'No running balance is kept. Closing inventory is found by a count, and the cost of goods sold is a balancing figure, so losses are hidden in it.',
    `Opening ${r(60000)} + purchases ${r(400000)} − closing count ${r(75000)} = cost of goods sold ${r(385000)}.`,
    'Expecting the periodic system to show shortages separately.',
  ),
  card(
    14,
    'c7',
    'Count taken after the year end',
    'Work back to the year end at cost: add the cost of goods sold and purchase returns sent out after the year end; deduct goods received and sales returns received after it.',
    `Count ${r(300000)}, sales after the year end ${r(40000)} at 25% profit on sales (cost ${r(30000)}), purchases ${r(20000)}: year-end inventory ${r(310000)}.`,
    'Adding sales at selling price instead of at cost.',
  ),
  card(
    15,
    'c7',
    'Count taken before the year end',
    'Work forward to the year end at cost: add goods received after the count and deduct the cost of goods sold after the count.',
    `Count on 25 March ${r(200000)}, purchases to 31 March ${r(15000)}, sales ${r(24000)} at cost plus 20% (cost ${r(20000)}): inventory ${r(195000)}.`,
    'Moving the figures the wrong way, or mixing up profit on sales with mark-up on cost.',
  ),
  card(
    16,
    'c8',
    'What counts as inventory under AS 2',
    'Assets held for sale in the ordinary course of business, assets in production for such sale, and materials and supplies to be consumed in production or in rendering services.',
    `A garment factory holds cloth costing ${r(250000)}, half-stitched shirts costing ${r(120000)} and finished shirts costing ${r(400000)}: all three are inventories.`,
    'Leaving out raw materials or work in progress because they are not yet ready for sale.',
  ),
  card(
    17,
    'c8',
    'What AS 2 does not cover',
    'Work in progress under construction contracts; shares, debentures and other financial instruments held as stock-in-trade; service providers’ work in progress; producers’ livestock, crops, forest products and mineral ores measured at net realisable value under established practice.',
    `A share broker’s stock of shares worth ${r(900000)} is not valued under AS 2; a trader’s goods costing ${r(900000)} are.`,
    'Assuming everything held for sale falls under AS 2.',
  ),
  card(
    18,
    'c9',
    'Goods sent on approval (sale or return)',
    'Until the customer approves the goods, or keeps them beyond the approval period, there is no sale and they remain the sender’s stock. They are added at cost, or net realisable value if lower, not at the price on the approval note. Goods already approved are sales.',
    `Goods sent on approval at ${r(36000)}, priced at cost plus 25%, not yet approved on 31 March: add ${r(28800)} to the count.`,
    'Adding the goods at the price charged, or adding goods the customer has already approved.',
  ),
  card(
    19,
    'c9',
    'Goods in transit',
    'Ownership, not arrival, decides. Goods bought on terms that pass title on dispatch belong to the buyer while on the road and are added to its stock; goods sold and dispatched on those terms belong to the customer and stay out of the seller’s stock.',
    `Goods costing ${r(45000)}, dispatched by the supplier on 29 March and received on 2 April, title passing on dispatch: add ${r(45000)} to the count on 31 March.`,
    'Counting only the goods that have arrived, or keeping goods already sold in the seller’s stock.',
  ),
  card(
    20,
    'c9',
    'Goods on consignment',
    'The principal (consignor) owns consigned goods until the agent (consignee) sells them. Goods unsold with the agent are part of the principal’s stock at cost; the agent takes a principal’s goods out of its own count.',
    `A principal sends goods costing ${r(80000)} to an agent, who sells goods costing ${r(50000)}: the principal adds the ${r(30000)} unsold to its stock, and the agent leaves them out of its own.`,
    'Deciding ownership by who holds the goods.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const hwId = (n: number) => `${HW}:${T}:${String(n).padStart(2, '0')}`;

const handwritten: Question[] = [
  {
    id: hwId(1),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nCarriage outwards paid by Meera & Co. on goods delivered to customers is part of the cost of its closing inventory.` },
    conventions: [],
    hints: ['Which way do the goods travel?', 'Is it a cost of buying or of selling?'],
    working: [{ title: 'Check the statement', text: 'Carriage outwards takes goods to customers, so it is a selling cost.' }],
    explanation: 'False. Carriage outwards is a selling and distribution cost, which AS 2 excludes from the cost of inventories.',
    answer: false,
    reason: 'Carriage outwards is a selling and distribution cost, and AS 2 excludes selling costs from the cost of inventories.',
    errors: [{ value: true, mistake: 'Mixed up carriage outwards with carriage inwards.', why: 'Carriage inwards brings goods in and is part of cost; carriage outwards takes them to customers and is a selling cost.', key: true }],
  },
  {
    id: hwId(2),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nSaraswati Stores may set off the amount by which the net realisable value of its notebooks exceeds their cost against the amount by which its pens have fallen below cost, and write down only the net figure.`,
    },
    conventions: [],
    hints: ['How does AS 2 compare cost and net realisable value?', 'Is the profit on notebooks earned yet?'],
    working: [{ title: 'Check the statement', text: 'The comparison is item by item; the pens are written down in full and the notebooks stay at cost.' }],
    explanation: 'False. Cost and net realisable value are compared item by item, so the full fall on the pens is written off and the notebooks stay at cost.',
    answer: false,
    reason: 'AS 2 compares cost and net realisable value item by item, so an unearned profit on notebooks cannot be used to cover the loss on pens.',
    errors: [{ value: true, mistake: 'Compared the inventory as a whole.', why: 'A total comparison lets an unearned profit hide a loss that has already happened.', key: true }],
  },
  {
    id: hwId(3),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nArjun Traders counted its inventory on 7 April 2026. To find the inventory on 31 March 2026, goods bought and received between 1 April and 7 April 2026 are deducted from the count value.`,
    },
    conventions: [],
    hints: ['Were those goods in hand on 31 March?', 'Are they included in the count on 7 April?'],
    working: [{ title: 'Check the statement', text: 'The goods are in the count but arrived after 31 March, so they are taken out.' }],
    explanation: 'True. Goods received after the year end are included in the later count but were not in hand on 31 March, so their cost is deducted.',
    answer: true,
    reason: 'Goods received after the year end are in the count but were not part of the inventory on 31 March, so their cost is deducted from the count value.',
    errors: [{ value: false, mistake: 'Added the purchases back.', why: 'Working back to the year end, goods that arrived after it must come out of the count.', key: true }],
  },
  {
    id: hwId(4),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Prices of goods have risen through the year. Which cost formula values the closing inventory at the most recent purchase prices?' },
    conventions: [],
    hints: ['Which units are left when the oldest units go out first?'],
    working: [{ title: 'Think about what is left', text: 'If the oldest units are sold first, the units left are the latest ones bought.' }],
    explanation: 'FIFO assumes the oldest units go out first, so the closing inventory is made up of the latest purchases at their prices.',
    options: [
      { id: 'a', text: 'Weighted average, periodic' },
      { id: 'b', text: 'First-in, first-out (FIFO)' },
      { id: 'c', text: 'Simple average of the purchase prices' },
      { id: 'd', text: 'Weighted average, perpetual' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Chose the periodic weighted average.', why: 'An average mixes old and new prices, so it does not give the latest prices.', key: true },
      { value: 'c', mistake: 'Chose a simple average.', why: 'A simple average mixes all prices without weights; it is not a cost formula AS 2 uses.' },
      { value: 'd', mistake: 'Chose the perpetual weighted average.', why: 'A running average still mixes older prices into the rate.' },
    ],
  },
  {
    id: hwId(5),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Tara Book House holds 200 sets of reference books. Each set is expected to sell for ${r(450)}; a commission of 10% of the selling price and packing and delivery of ${r(15)} a set will be paid on sale. What is the net realisable value of the 200 sets?`,
    },
    conventions: ['Net realisable value is the estimated selling price less the estimated costs necessary to make the sale.'],
    hints: ['Work out the net amount per set first.', 'Deduct both the commission and the delivery cost.'],
    working: [
      { title: 'Per set', text: `${r(450)} − ${r(45)} − ${r(15)} = ${r(390)}` },
      { title: 'For 200 sets', text: `200 × ${r(390)} = ${r(78000)}` },
    ],
    explanation: `Net realisable value deducts all the costs of making the sale: ${r(390)} a set, ${r(78000)} for 200 sets.`,
    options: [
      { id: 'a', text: r(90000) },
      { id: 'b', text: r(81000) },
      { id: 'c', text: r(78000) },
      { id: 'd', text: r(87000) },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Gave the selling price without deducting selling costs.', why: 'Net realisable value is what is left after the costs of making the sale.', key: true },
      { value: 'b', mistake: 'Deducted only the commission.', why: 'Packing and delivery is also a cost necessary to make the sale.' },
      { value: 'd', mistake: 'Deducted only the packing and delivery.', why: 'The commission is also a cost necessary to make the sale.' },
    ],
  },
  {
    id: hwId(6),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which of these is NOT dealt with by AS 2, Valuation of Inventories?' },
    conventions: [],
    hints: ['AS 2 leaves out financial instruments held as stock-in-trade.'],
    working: [{ title: 'Check the scope', text: 'Shares held as stock-in-trade are financial instruments, which AS 2 excludes.' }],
    explanation: 'Shares held as stock-in-trade are financial instruments, which are outside AS 2. The other three are inventories under AS 2.',
    options: [
      { id: 'a', text: 'Raw materials held by a factory for use in production' },
      { id: 'b', text: 'Partly finished garments in a garment factory' },
      { id: 'c', text: 'Goods bought by a trader for resale' },
      { id: 'd', text: 'Shares held as stock-in-trade by a share broker' },
    ],
    answer: 'd',
    errors: [
      { value: 'b', mistake: 'Thought a manufacturer’s work in progress is outside AS 2.', why: 'Only construction contract and service providers’ work in progress are excluded; a factory’s work in progress is an inventory.', key: true },
      { value: 'a', mistake: 'Thought raw materials are not inventories.', why: 'Materials to be consumed in production are inventories under AS 2.' },
      { value: 'c', mistake: 'Thought a trader’s goods are outside AS 2.', why: 'Goods held for sale in the ordinary course of business are inventories.' },
    ],
  },
  {
    id: hwId(7),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: 'Vikram Paints deals in primer tins. During the year ended 31 March 2026 it sold 450 tins, leaving 450 tins in hand. Find the value of the closing inventory.',
      tables: [
        {
          head: ['Date', 'Particulars', 'Quantity', 'Rate per unit'],
          rows: [
            ['1 April 2025', 'Opening inventory', '200 tins', r(50)],
            ['12 August 2025', 'Purchased', '300 tins', r(55)],
            ['15 January 2026', 'Purchased', '400 tins', r(60)],
          ],
        },
      ],
    },
    conventions: ['Cost is worked out on the first-in, first-out (FIFO) method.', 'The net realisable value of the tins is above cost.', WHOLE_RUPEES],
    hints: ['Under FIFO the tins left are the latest ones bought.', 'The last purchase covers 400 tins; the other 50 come from the purchase before it.'],
    working: [{ title: 'Latest tins first', text: `400 × ${r(60)} + 50 × ${r(55)} = ${r(24000)} + ${r(2750)} = ${r(26750)}` }],
    explanation: `Under FIFO the 450 tins left are the 400 from January at ${r(60)} and 50 from August at ${r(55)}: ${r(26750)}.`,
    unit: 'rupees',
    answer: 26750,
    tolerance: 0,
    display: r(26750),
    errors: [
      { value: 23750, mistake: 'Valued the tins left at the oldest prices.', why: 'Under FIFO the oldest tins are sold first, so the tins left are the latest purchases.', key: true },
      { value: 27000, mistake: 'Valued every tin left at the latest price.', why: 'The January purchase covers only 400 of the 450 tins left.' },
      { value: 25250, mistake: 'Used the weighted average rate.', why: 'The question asks for FIFO.' },
    ],
  },
  {
    id: hwId(8),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c5',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: 'Sunita Kitchenware deals in steel tumblers. During the year ended 31 March 2026 it sold 650 tumblers, leaving 350 in hand. Find the value of the closing inventory.',
      tables: [
        {
          head: ['Date', 'Particulars', 'Quantity', 'Rate per unit'],
          rows: [
            ['1 April 2025', 'Opening inventory', '300 units', r(40)],
            ['9 July 2025', 'Purchased', '500 units', r(44)],
            ['20 December 2025', 'Purchased', '200 units', r(47)],
          ],
        },
      ],
    },
    conventions: [
      'Cost is worked out on the weighted average method, with one average for the whole period (periodic).',
      'Work each weighted average rate to 2 decimal places, and round each value to the nearest rupee.',
      'The net realisable value of the tumblers is above cost.',
    ],
    hints: ['Total cost of goods available ÷ total units available gives the rate.', 'Multiply the units left by the rate.'],
    working: [
      { title: 'Goods available', text: `${r(12000)} + ${r(22000)} + ${r(9400)} = ${r(43400)} for 1,000 units` },
      { title: 'Rate', text: `${r(43400)} / 1,000 = ${r(43.4, { paise: true })}` },
      { title: 'Closing inventory', text: `350 × ${r(43.4, { paise: true })} = ${r(15190)}` },
    ],
    explanation: `The periodic average is ${r(43.4, { paise: true })} a unit, so the 350 tumblers left are worth ${r(15190)}.`,
    unit: 'rupees',
    answer: 15190,
    tolerance: 0,
    display: r(15190),
    errors: [
      { value: 15285, mistake: 'Used a simple average of the three prices.', why: 'The weighted average weights each price by the units bought at it.', key: true },
      { value: 16450, mistake: 'Valued the tumblers left at the latest price.', why: 'The weighted average rate mixes all the prices of the goods available.' },
      { value: 16000, mistake: 'Used FIFO.', why: 'The question asks for the weighted average method.' },
    ],
  },
  {
    id: hwId(9),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 4,
    prompt: {
      text: 'Imran Crockery House took its inventory count on 9 April 2026, not on 31 March 2026, and valued it at cost. The firm earns a gross profit of 25% on sales. Find the value of the inventory on 31 March 2026.',
      tables: [
        {
          head: ['Between 1 April and the count date', 'Amount'],
          rows: [
            ['Inventory counted, at cost', r(342000)],
            ['Sales made', r(60000)],
            ['Purchases received', r(28000)],
            ['Sales returns received (goods sold before the year end)', r(8000)],
          ],
        },
      ],
    },
    conventions: [
      'Inventory is valued at cost; its net realisable value is higher.',
      'Sales and sales returns are at the firm’s usual selling price; purchases received after the year end were bought after it.',
      WHOLE_RUPEES,
    ],
    hints: ['Turn sales and sales returns into cost first.', 'Add back goods that left after the year end; take out goods that came in after it.'],
    working: [
      { title: 'At cost', text: `Sales ${r(60000)} × 75% = ${r(45000)}; sales returns ${r(8000)} × 75% = ${r(6000)}` },
      { title: 'Back to 31 March', text: `${r(342000)} + ${r(45000)} − ${r(28000)} − ${r(6000)} = ${r(353000)}` },
    ],
    explanation: `The goods sold were in hand on 31 March and are added back at cost; the purchases and the returned goods came in afterwards and are taken out. Inventory on 31 March 2026: ${r(353000)}.`,
    unit: 'rupees',
    answer: 353000,
    tolerance: 0,
    display: r(353000),
    errors: [
      { value: 366000, mistake: 'Used selling prices for the sales and the returns.', why: 'Inventory is valued at cost, so the adjustments are made at cost.', key: true },
      { value: 365000, mistake: 'Added the sales returns instead of deducting them.', why: 'The returned goods are in the count but had been sold before 31 March, so they come out.' },
      { value: 331000, mistake: 'Moved every figure the wrong way.', why: 'Working back to the year end, goods that left are added back and goods that came in are taken out.' },
    ],
  },
  {
    id: hwId(10),
    templateId: 'handwritten',
    topicId: T,
    conceptId: 'c1',
    kind: 'entry',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `On 14 January 2026, goods costing ${r(50000)} were destroyed by fire in the godown of Priya Toy World. The insurance company admitted a claim of ${r(35000)}. Pass the journal entry.`,
    },
    conventions: [
      'The cost of goods destroyed is credited to the Purchases Account.',
      'The claim admitted is debited to an Insurance Claim Account; the rest of the loss is debited to a Loss by Fire Account.',
      'Amounts are in whole rupees.',
    ],
    hints: ['The goods leave the cost of goods available at cost.', 'Split the cost between what the insurer will pay and what the firm bears.'],
    working: [{ title: 'Split the cost', text: `Claim ${r(35000)}; loss borne ${r(50000)} − ${r(35000)} = ${r(15000)}` }],
    explanation: `Purchases is credited with the cost of ${r(50000)}. The claim admitted, ${r(35000)}, is an amount receivable; the balance of ${r(15000)} is an abnormal loss for the Profit and Loss Account.`,
    accounts: ['Purchases A/c', 'Insurance Claim A/c', 'Loss by Fire A/c', 'Sales A/c', 'Cash A/c'],
    answer: [
      { account: 'Insurance Claim A/c', side: 'dr', amount: 35000 },
      { account: 'Loss by Fire A/c', side: 'dr', amount: 15000 },
      { account: 'Purchases A/c', side: 'cr', amount: 50000 },
    ],
    narration: 'Being goods destroyed by fire, with the claim admitted by the insurance company',
    errors: [
      {
        value: [
          { account: 'Loss by Fire A/c', side: 'dr', amount: 50000 },
          { account: 'Purchases A/c', side: 'cr', amount: 50000 },
        ],
        mistake: 'Ignored the insurance claim.',
        why: 'The amount the insurer has admitted will be received, so it is debited to the Insurance Claim Account, not written off.',
        key: true,
      },
      {
        value: [
          { account: 'Insurance Claim A/c', side: 'dr', amount: 35000 },
          { account: 'Loss by Fire A/c', side: 'dr', amount: 15000 },
          { account: 'Sales A/c', side: 'cr', amount: 50000 },
        ],
        mistake: 'Credited Sales Account.',
        why: 'The goods were not sold; they leave the cost of goods available, so Purchases is credited.',
      },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map(hwId);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what is the inventory worth?'),
  cardsLevel(T, 2, 'Cards: rules, formulas and adjustments'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 4, 6),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 8, 0.7, {
    kinds: ['numeric', 'entry'],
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
    { kinds: ['tf', 'mcq', 'numeric', 'entry', 'set'], difficulty: ['medium'], handwrittenIds: hw(2, 5) },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Cost, net realisable value and write-downs', 8, 0.7, {
    templateIds: ['A08.normal-abnormal-wastage', 'A08.nrv-wip', 'A08.lcnrv-item-wise', 'A08.entry-abnormal-loss', 'A08.set-lcnrv', 'A08.mcq-cost-excluded'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 7, 'medium', 'FIFO and weighted average', 8, 0.7, {
    templateIds: ['A08.fifo-issue-value', 'A08.mcq-fifo-cogs', 'A08.wam-periodic-closing', 'A08.wam-perpetual-issue', 'A08.tf-fifo-wam'],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 8, 'medium', 'Counting around the year end', 8, 0.7, {
    templateIds: ['A08.roll-back', 'A08.roll-forward', 'A08.mcq-count-adjustment', 'A08.mcq-goods-away', 'A08.shortage-perpetual', 'A08.tf-scope'],
    handwrittenIds: hw(3),
  }),
  questionLevel(T, 9, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'mcq', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(9),
  }),
  questionLevel(T, 10, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 11, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 12, 'long', 'Exam-length questions', 3, 0.6, {
    templateIds: ['A08.format-stores-ledger-fifo', 'A08.format-stores-ledger-wam', 'A08.long-roll-back'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Inventories', definition: 'Assets held for sale in the ordinary course of business, in production for such sale, or as materials and supplies to be consumed in production or in rendering services.' },
  { term: 'Net realisable value', definition: 'The estimated selling price in the ordinary course of business less the estimated costs of completion and the estimated costs necessary to make the sale.' },
  { term: 'Cost of purchase', definition: 'Purchase price, non-recoverable duties and taxes, freight, handling and other costs of acquiring the goods, less trade discounts and rebates.' },
  { term: 'Cost of conversion', definition: 'Costs of turning materials into finished goods: direct labour and a systematic share of fixed and variable production overheads.' },
  { term: 'Normal capacity', definition: 'The production expected on average over a number of periods under normal conditions; fixed production overheads are shared over it.' },
  { term: 'FIFO', definition: 'First-in, first-out: the cost formula that assumes the oldest units are sold or issued first, so the units left are the latest bought.' },
  { term: 'Weighted average cost', definition: 'Cost per unit found by dividing the total cost of units by the number of units, either once for the period (periodic) or after each receipt (perpetual).' },
  { term: 'Specific identification', definition: 'Assigning to each item its own actual cost; used for items that are not interchangeable or are made for a particular order.' },
  { term: 'Perpetual inventory system', definition: 'A system that records every receipt and issue as it happens, so the balance of each item is known at any time.' },
  { term: 'Stores ledger', definition: 'A record kept for each item of inventory, showing receipts, issues and the running balance in quantity and value.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U4',
    unitTitle: 'Inventories',
    title: 'Inventories',
    summary:
      'Valuing closing inventory under AS 2: what goes into cost, net realisable value, the lower of the two item by item, FIFO and weighted average, the periodic and perpetual systems, counts taken on another date, goods on approval, in transit and on consignment, and what the standard covers.',
    order: 8,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
