/**
 * A12 Final accounts of manufacturing entities: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). It builds on the trader's final accounts of A11, keeping their
 * layouts and account names, and teaches what a factory adds: the Manufacturing Account.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A12';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const BY_PRODUCT = 'By-products are credited to the Manufacturing Account at net realisable value, reducing the cost of the main product.';
const CARRIAGE = 'Carriage on purchases of raw materials is shown as a direct expense, not inside raw materials consumed.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Why a Manufacturing Account', oneLiner: 'A manufacturer adds a Manufacturing Account to find the cost of the finished goods made, which then replaces purchases in the Trading Account.', links: ['c5', 'c8'] },
  { id: 'c2', title: 'Raw materials consumed', oneLiner: 'Raw materials consumed are the opening stock plus net purchases less the closing stock of raw materials.', links: ['c3'] },
  { id: 'c3', title: 'Direct costs and prime cost', oneLiner: 'Prime cost adds direct wages and direct expenses, such as royalty on units produced, to raw materials consumed.', links: ['c2', 'c4'] },
  { id: 'c4', title: 'Factory overheads and factory cost', oneLiner: 'Overheads are indirect material, indirect wages and indirect expenses of the factory; added to prime cost they give factory cost.', links: ['c3', 'c5'] },
  { id: 'c5', title: 'Work-in-progress and cost of production', oneLiner: 'Opening work-in-progress is debited and closing work-in-progress credited; the balance is the cost of production carried to the Trading Account.', links: ['c4', 'c6'] },
  { id: 'c6', title: 'By-products and scrap', oneLiner: 'A by-product arises from the same materials and process; its net realisable value, or the sale of scrap, is credited and reduces the cost of the main product.', links: ['c5'] },
  { id: 'c7', title: 'Finished goods, quantities and cost per unit', oneLiner: 'The Trading Account deals only in finished goods; units sold follow from the quantity columns and closing stock is taken at this year’s cost on first in, first out.', links: ['c5', 'c9'] },
  { id: 'c8', title: 'Transfer at market price and profit on manufacture', oneLiner: 'Output transferred above cost shows a profit on manufacture in the Manufacturing Account and a smaller gross profit, with total profit unchanged.', links: ['c1', 'c7'] },
  { id: 'c9', title: 'Full final accounts of a manufacturer', oneLiner: 'From a trial balance and adjustments each account hands its result to the next: cost of production, gross profit, net profit, and all three closing stocks reach the Balance Sheet.', links: ['c5', 'c7'] },
];

// ---------------------------------------------------------------- lesson

/** The worked example: Nilgiri Oil Mills, year ended 31 March 2026. Figures are checked in the pack test. */
export const EXAMPLE = {
  osRaw: 120000,
  purchases: 900000,
  returns: 20000,
  csRaw: 140000,
  wages: 300000,
  carriage: 18000,
  royalty: 40000,
  indirectWages: 46000,
  stores: 14000,
  rent: 72000,
  insurance: 12000,
  repairs: 26000,
  depPlant: 60000,
  wipOpen: 64000,
  wipClose: 72000,
  oilCake: 30000,
  units: 15000,
  osFinished: 90000,
  osUnits: 1000,
  csUnits: 1500,
  sales: 1900000,
  marketPrice: 110,
} as const;

const E = EXAMPLE;
const raw = E.osRaw + E.purchases - E.returns - E.csRaw;
const prime = raw + E.wages + E.carriage + E.royalty;
const overheads = E.indirectWages + E.stores + E.rent + E.insurance + E.repairs + E.depPlant;
const factory = prime + overheads;
const cop = factory + E.wipOpen - E.wipClose - E.oilCake;
const perUnit = cop / E.units;
const csFinished = E.csUnits * perUnit;
const unitsSold = E.osUnits + E.units - E.csUnits;
const GP = E.sales + csFinished - E.osFinished - cop;
const market = E.units * E.marketPrice;
const profitOnManufacture = market - cop;
const gpAtMarket = E.sales + csFinished - E.osFinished - market;

export const EXAMPLE_RESULT = { raw, prime, overheads, factory, cop, perUnit, csFinished, unitsSold, GP, market, profitOnManufacture, gpAtMarket };

const lessonChecks: Question[] = [
  {
    id: 'lesson:A12:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Raw materials consumed are ${r(500000)}, direct wages ${r(180000)}, royalty on units produced ${r(30000)} and factory rent ${r(60000)}. Find the prime cost.` },
    conventions: ['Prime cost = raw materials consumed + direct wages + direct expenses. Royalty or hire based on units produced is treated as a direct expense.', WHOLE_RUPEES],
    hints: ['Which of the four can be traced to the units made?'],
    working: [{ title: 'Prime cost', text: `${r(500000)} + ${r(180000)} + ${r(30000)} = ${r(710000)}` }],
    explanation: `Royalty on units produced is a direct expense, so it is part of the prime cost of ${r(710000)}. Factory rent is an overhead.`,
    unit: 'rupees',
    answer: 710000,
    tolerance: 0,
    display: r(710000),
    errors: [
      { value: 770000, mistake: 'Added the factory rent.', why: 'Factory rent is an overhead, added after prime cost.', key: true },
      { value: 680000, mistake: 'Left out the royalty.', why: 'Royalty based on units produced is a direct expense.' },
      { value: 500000, mistake: 'Gave only the raw materials.', why: 'Prime cost also takes direct wages and direct expenses.' },
    ],
  },
  {
    id: 'lesson:A12:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIn the worked example, transferring the output at market price instead of at cost leaves the total of the profit on manufacture and the gross profit unchanged at ${r(GP)}.` },
    conventions: ['The stocks of finished goods are shown at cost.'],
    hints: ['Add the two profits under the transfer at market price.'],
    working: [{ title: 'Check the statement', text: `${r(profitOnManufacture)} + ${r(gpAtMarket)} = ${r(profitOnManufacture + gpAtMarket)}` }],
    explanation: `True. The ${r(profitOnManufacture)} shown in the Manufacturing Account is exactly what the Trading Account loses.`,
    answer: true,
    reason: 'A higher transfer value credits the Manufacturing Account and debits the Trading Account by the same amount, so it only moves profit from one account to the other.',
    errors: [{ value: false, mistake: 'Thought a higher transfer value makes more profit.', why: 'The business has sold nothing more; the profit is only split differently.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Arun Kurup asks what a tin of oil costs**',
      'Arun Kurup runs Nilgiri Oil Mills in Erode. Groundnuts come in at the gate, and tins of oil go out. A trader like Meera can look up what the goods cost: the supplier’s bill says so. Arun cannot. The cost of each tin lies scattered across groundnuts, wages, royalty for the pressing process, repairs, rent and depreciation.',
      '',
      'Some groundnuts are still in the store on 31 March. Some oil is half refined in the tanks. And the mill also yields oil cake, which it did not set out to make, but which can be sold.',
      '',
      'So before the Trading Account, Arun’s accountant prepares one more account: the **Manufacturing Account**. Its job is to find what the finished goods of the year cost to make. That figure then takes the place of purchases in the Trading Account, and everything else runs as it does for a trader.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a separate account?**',
      'It shows the total cost of the finished goods, element by element, so the owner can judge whether the factory is cost effective, compare one period with another, and reconcile the books with the cost records.',
      'If output goes across at market price, it also shows what the factory earns on its own, and it can help fix a production-linked bonus.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rule**',
      '• **Raw materials consumed**: opening stock of raw materials + purchases − returns − closing stock of raw materials. When all purchases are on credit, purchases = paid to creditors + closing creditors − opening creditors.',
      '• **Prime cost**: raw materials consumed + direct wages + direct expenses. A direct expense is a cost other than material or wages incurred for a specific product, such as royalty or plant hire based on units produced.',
      '• **Factory cost**: prime cost + factory overheads. Overheads, also called production or works overheads, are indirect material (repair stores, small tools, fuel and lubricants), indirect wages (maintenance) and indirect expenses (rent, insurance and depreciation of the factory).',
      '• **Cost of production**: factory cost + opening work-in-progress − closing work-in-progress − by-products or scrap.',
      '',
      'There is no one required design for this account. Some layouts list royalty and hire under factory overheads; here, those based on units produced are direct expenses, because they vary directly with production. Every question states the choices it uses: royalty and hire on units are direct, carriage on purchases is a direct expense, and factory cost is struck before work-in-progress.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Where a manufacturer’s items go',
      head: ['Item', 'Where it goes'],
      rows: [
        ['Opening and closing stock of raw materials', 'Manufacturing Account, inside raw materials consumed'],
        ['Direct wages, royalty on units produced, carriage on purchases', 'Manufacturing Account, debit, in prime cost'],
        ['Factory rent, repairs and depreciation of plant', 'Manufacturing Account, debit, as overheads'],
        ['Opening work-in-progress', 'Manufacturing Account, debit'],
        ['Closing work-in-progress', 'Manufacturing Account, credit; asset in the Balance Sheet'],
        ['By-product or sale of scrap', 'Manufacturing Account, credit'],
        ['Opening and closing stock of finished goods', 'Trading Account; the closing stock is also an asset'],
        ['Cost of production', 'Credit of the Manufacturing Account, debit of the Trading Account'],
        ['Office salaries, carriage outwards, provision for doubtful debts', 'Profit and Loss Account'],
        ['A shared expense such as rent', 'Factory share to the Manufacturing Account, office share to the Profit and Loss Account'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked example: the facts',
    md: `Nilgiri Oil Mills, year ended 31 March 2026. Oil cake is credited at net realisable value. ${r(E.units).replace('₹ ', '')} tins were finished. Opening stock of finished goods was ${r(E.osUnits).replace('₹ ', '')} tins, value ${r(E.osFinished)}; closing stock is ${r(E.csUnits).replace('₹ ', '')} tins, on first in, first out. Sales were ${r(E.sales)}.`,
    table: {
      head: ['Item', 'Amount'],
      rows: [
        ['Opening stock of raw materials', r(E.osRaw)],
        ['Purchases of raw materials', r(E.purchases)],
        ['Returns of raw materials to suppliers', r(E.returns)],
        ['Closing stock of raw materials', r(E.csRaw)],
        ['Direct wages', r(E.wages)],
        ['Carriage on purchases', r(E.carriage)],
        ['Royalty based on units produced', r(E.royalty)],
        ['Wages for factory maintenance', r(E.indirectWages)],
        ['Stores and lubricants for repairs', r(E.stores)],
        ['Factory rent', r(E.rent)],
        ['Insurance of factory shed', r(E.insurance)],
        ['Repairs to plant', r(E.repairs)],
        ['Depreciation of plant', r(E.depPlant)],
        ['Opening work-in-progress', r(E.wipOpen)],
        ['Closing work-in-progress', r(E.wipClose)],
        ['Oil cake at net realisable value', r(E.oilCake)],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: from groundnuts to gross profit',
    steps: [
      { title: 'Raw materials consumed', md: `${r(E.osRaw)} + ${r(E.purchases)} − ${r(E.returns)} − ${r(E.csRaw)} = **${r(raw)}**` },
      { title: 'Prime cost', md: `${r(raw)} + wages ${r(E.wages)} + carriage ${r(E.carriage)} + royalty ${r(E.royalty)} = **${r(prime)}**` },
      { title: 'Factory cost', md: `Overheads ${r(E.indirectWages)} + ${r(E.stores)} + ${r(E.rent)} + ${r(E.insurance)} + ${r(E.repairs)} + ${r(E.depPlant)} = ${r(overheads)}. Factory cost ${r(prime)} + ${r(overheads)} = **${r(factory)}**` },
      { title: 'Cost of production', md: `${r(factory)} + ${r(E.wipOpen)} − ${r(E.wipClose)} − ${r(E.oilCake)} = **${r(cop)}**, which is ${r(perUnit)} a tin. On the account, the debit side totals ${r(factory + E.wipOpen)}, and the credit side shows closing work-in-progress, oil cake and the cost of production.` },
      { title: 'Trading Account', md: `Closing stock: 1,500 tins came from this year, so 1,500 × ${r(perUnit)} = ${r(csFinished)}. Gross profit: ${r(E.sales)} + ${r(csFinished)} − ${r(E.osFinished)} − ${r(cop)} = **${r(GP)}**` },
      { title: 'If output went across at market price', md: `At ${r(E.marketPrice)} a tin the transfer is ${r(market)}. Profit on manufacture ${r(market)} − ${r(cop)} = ${r(profitOnManufacture)}, carried to the Profit and Loss Account. Gross profit falls to ${r(gpAtMarket)}. The two add up to the same ${r(GP)}.` },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why opening work-in-progress is added**',
      'Half-made goods from last year are finished this year, so their cost joins this year’s output. Half-made goods at the end have used this year’s costs but are not finished, so their cost is carried out to next year.',
      'It is the same logic as opening and closing stock in a Trading Account, one stage earlier.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Quantities, and practice today**',
      '• When a question gives units, keep quantity columns. The Manufacturing Account shows raw material quantities and the quantity manufactured, with work-in-progress in amounts only. The Trading Account shows finished goods manufactured, sold, opening and closing, and no raw materials or work-in-progress.',
      '• Units sold = opening units + units manufactured − closing units.',
      '• Unless told otherwise, assume first in, first out: the opening stock is sold first, so the closing stock carries this year’s cost per unit.',
      '• A trial balance question ends in all four statements. Closing stocks of raw materials, work-in-progress and finished goods are all current assets in the Balance Sheet; the Trading, Profit and Loss and Balance Sheet layouts are those of a trader.',
      '• Today a separate Manufacturing Account is rarely part of the published accounts. A non-corporate entity shows these items in its Trading Account, and a company in its statement of profit and loss. The working is the same.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A12.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What does a Manufacturing Account find?', 'The cost of the finished goods produced in the year, set out element by element. It is prepared in addition to the Trading Account, the Profit and Loss Account and the Balance Sheet.', `Cost of production ${r(1200000)} goes from the Manufacturing Account to the debit of the Trading Account.`, 'Saying it finds the gross profit; that is the job of the Trading Account.'),
  card(2, 'c1', 'Four uses of the Manufacturing Account', 'Total cost of finished goods with its elements; reconciling the books with cost records; comparing periods; at market price, showing profit on manufacture or helping fix a production-linked bonus.', `Factory cost ${r(900000)} last year and ${r(960000)} this year can be compared element by element.`, 'Naming only the cost and forgetting comparison and reconciliation.'),
  card(3, 'c2', 'Raw materials consumed', 'Opening stock of raw materials + purchases − returns − closing stock of raw materials.', `${r(80000)} + ${r(500000)} − ${r(10000)} − ${r(90000)} = ${r(480000)}.`, 'Taking purchases as consumption, or deducting the closing stock of finished goods.'),
  card(4, 'c2', 'Purchases of raw materials from creditors', 'When all purchases are on credit: paid to creditors + closing creditors − opening creditors.', `${r(700000)} + ${r(60000)} − ${r(50000)} = ${r(710000)}.`, 'Taking the cash paid as the purchases.'),
  card(5, 'c3', 'What is a direct manufacturing expense?', 'A cost, other than material or wages, incurred for a specific product, such as royalty or plant hire based on units produced.', `Royalty of ${r(3)} a unit on 40,000 units: ${r(120000)}, a direct expense.`, 'Calling every factory cost direct.'),
  card(6, 'c3', 'Prime cost', 'Raw materials consumed + direct wages + direct expenses.', `${r(480000)} + ${r(200000)} + ${r(120000)} = ${r(800000)}.`, 'Adding factory rent or depreciation before striking prime cost.'),
  card(7, 'c4', 'What are overheads?', 'The total of indirect material, indirect wages and indirect expenses of the factory; also called manufacturing, production or works overheads.', `Repair stores ${r(9000)} + maintenance wages ${r(30000)} + factory rent ${r(60000)} = ${r(99000)}.`, 'Counting only expenses and leaving out indirect material and wages.'),
  card(8, 'c4', 'A shared expense of factory and office', 'Split it: the factory share goes to the Manufacturing Account, and the office share to the Profit and Loss Account.', `Rent ${r(80000)}, factory 3/4 of the area: ${r(60000)} to Manufacturing, ${r(20000)} to Profit and Loss.`, 'Charging the whole amount to one account.'),
  card(9, 'c5', 'Work-in-progress in the Manufacturing Account', 'Opening work-in-progress is debited and closing work-in-progress credited; the closing figure is also a current asset.', `Opening ${r(40000)}, closing ${r(55000)}: cost of production falls by ${r(15000)} from factory cost.`, 'Swapping the two sides.'),
  card(10, 'c5', 'Cost of production', 'Factory cost + opening work-in-progress − closing work-in-progress − by-product or scrap credit. It goes to the debit of the Trading Account.', `${r(960000)} + ${r(40000)} − ${r(55000)} − ${r(15000)} = ${r(930000)}.`, 'Transferring factory cost without adjusting work-in-progress.'),
  card(11, 'c6', 'What is a by-product?', 'A secondary product from the same raw materials and process as the main product, without additional expense. Its value is usually small and its cost is usually unknown.', `Oil cake from pressing oil, worth ${r(40000)}, takes ${r(40000)} off the cost of the oil.`, 'Treating it as a second main product with its own costs.'),
  card(12, 'c6', 'How by-products and scrap are treated', 'A by-product is generally valued at net realisable value when its cost cannot be identified. Its value, or the sale of scrap, is credited to the Manufacturing Account.', `Sells for ${r(25000)}, selling cost ${r(3000)}: credit ${r(22000)}.`, 'Treating it as miscellaneous income, or valuing it at the lower of cost and net realisable value.'),
  card(13, 'c7', 'What the Trading Account of a manufacturer shows', 'Finished goods only: opening stock, cost of production, sales and closing stock, with quantities manufactured and sold. No raw materials or work-in-progress.', `Opening ${r(70000)} + cost of production ${r(930000)} − closing ${r(90000)} = ${r(910000)} cost of goods sold.`, 'Taking all three closing stocks to the Trading Account.'),
  card(14, 'c7', 'Closing stock of finished goods on first in, first out', 'Opening stock is taken as sold first, so closing units are valued at this year’s cost per unit, the cost of production ÷ units made.', `${r(930000)} ÷ 15,000 = ${r(62)}; 900 units left: ${r(55800)}.`, 'Using last year’s cost per unit.'),
  card(15, 'c8', 'Profit on manufacture', 'When output is transferred at market price: transfer value less cost of production. It goes to the Profit and Loss Account, and gross profit falls by the same amount.', `Market value ${r(1100000)} − cost ${r(930000)} = ${r(170000)}.`, 'Thinking the total profit has risen; it has only moved.'),
  card(16, 'c9', 'Order of a full set of a manufacturer’s accounts', 'Adjust first; Manufacturing Account to cost of production; Trading Account to gross profit; Profit and Loss Account to net profit; Balance Sheet with all three closing stocks.', `Outstanding factory wages ${r(5000)}: added to direct wages and shown as a current liability.`, 'Leaving raw materials or work-in-progress out of the Balance Sheet.'),
];

// ---------------------------------------------------------------- hand-written questions

const base = (n: number, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number) => ({
  id: `${HW}:${T}:${String(n).padStart(2, '0')}`,
  templateId: 'handwritten',
  topicId: T,
  conceptId,
  kind,
  difficulty,
  marks,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nMalabar Coir Works makes coir mats, so its Trading Account is debited with the cost of the mats produced in place of purchases.` },
    conventions: [],
    hints: ['What does the Manufacturing Account hand over?'],
    working: [{ title: 'Check the statement', text: 'Cost of production: credit of the Manufacturing Account, debit of the Trading Account.' }],
    explanation: 'True. A manufacturer makes its goods, so the cost of production takes the place of purchases.',
    answer: true,
    reason: 'A manufacturer does not buy its finished goods, so the cost of production from the Manufacturing Account takes the place of purchases in the Trading Account.',
    errors: [{ value: false, mistake: 'Thought the Trading Account still shows purchases of raw materials.', why: 'Raw materials are dealt with in the Manufacturing Account.', key: true }],
  },
  {
    ...base(2, 'c5', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nClosing work-in-progress of ${r(48000)} at Ganga Brass Works is credited to the Manufacturing Account and is also shown as a current asset.` },
    conventions: [],
    hints: ['An item outside the trial balance appears twice.'],
    working: [{ title: 'Check the statement', text: 'Closing work-in-progress: credit of the Manufacturing Account, and current asset.' }],
    explanation: 'True. Like any closing stock, it has two effects.',
    answer: true,
    reason: 'Closing work-in-progress is carried out of the year’s cost by a credit in the Manufacturing Account, and is held on the last day as a current asset.',
    errors: [{ value: false, mistake: 'Thought it appears only once.', why: 'A closing stock has two effects.', key: true }],
  },
  {
    ...base(3, 'c8', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nDeccan Steel Fabricators raises the net profit of the year by transferring its output to the Trading Account at market price instead of at cost.` },
    conventions: ['The stocks of finished goods are shown at cost.'],
    hints: ['Where does the profit on manufacture come from?'],
    working: [{ title: 'Check the statement', text: 'Profit on manufacture rises, gross profit falls by the same amount.' }],
    explanation: 'False. The transfer only splits the same profit between two accounts.',
    answer: false,
    reason: 'The transfer value credits the Manufacturing Account and debits the Trading Account equally, so it moves profit between them and leaves the net profit unchanged.',
    errors: [{ value: true, mistake: 'Counted the profit on manufacture as extra profit.', why: 'The gross profit falls by the same amount.', key: true }],
  },
  {
    ...base(4, 'c3', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these make up prime cost?' },
    conventions: [],
    hints: ['Prime cost is everything traced to the units made.'],
    working: [{ title: 'Recall', text: 'Raw materials consumed + direct wages + direct expenses.' }],
    explanation: 'Prime cost is the total of the direct items. Overheads are added after it to reach factory cost.',
    options: [
      { id: 'a', text: 'Raw materials consumed, direct wages and direct expenses' },
      { id: 'b', text: 'Raw materials consumed, direct wages and factory overheads' },
      { id: 'c', text: 'Indirect material, indirect wages and indirect expenses' },
      { id: 'd', text: 'Raw materials purchased and all factory expenses' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Put overheads in place of direct expenses.', why: 'Overheads are added after prime cost.', key: true },
      { value: 'c', mistake: 'Gave the make-up of overheads.', why: 'Those three indirect items are the overheads.' },
      { value: 'd', mistake: 'Took purchases and every factory cost.', why: 'Prime cost uses materials consumed and the direct items only.' },
    ],
  },
  {
    ...base(5, 'c6', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Kaveri Rice Mills obtains rice bran with a net realisable value of ${r(35000)}. Its cost cannot be separately identified. What is the correct treatment?` },
    conventions: [],
    hints: ['Does the rice bran add to the cost of the rice, or reduce it?'],
    working: [{ title: 'Treat', text: `Credit ${r(35000)} to the Manufacturing Account.` }],
    explanation: `The value is credited to the Manufacturing Account, which reduces the cost of the main product by ${r(35000)}.`,
    options: [
      { id: 'a', text: `Debit the Manufacturing Account with ${r(35000)}` },
      { id: 'b', text: `Credit the Manufacturing Account with ${r(35000)}` },
      { id: 'c', text: `Credit the Capital Account with ${r(35000)}` },
      { id: 'd', text: `Debit the Trading Account with ${r(35000)}` },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Added the by-product to the cost.', why: 'Its value is a recovery, not a cost.', key: true },
      { value: 'c', mistake: 'Took it straight to capital.', why: 'It is earned in the course of manufacture.' },
      { value: 'd', mistake: 'Took it to the Trading Account as a cost.', why: 'It comes from the factory and reduces the cost of production.' },
    ],
  },
  {
    ...base(6, 'c7', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Satpura Ginning Works had 400 bales at ${r(5600)} each on 1 April, made 3,600 bales at a cost of ${r(6000)} each and has 500 bales left on 31 March. What is the closing stock of finished goods?` },
    conventions: [FY_END, 'Sales are on the first in, first out basis.', 'Net realisable value is above cost.'],
    hints: ['Which goods were sold first?'],
    working: [{ title: 'Closing stock', text: `500 × ${r(6000)} = ${r(3000000)}` }],
    explanation: `The opening bales are sold first, so the 500 left were made this year at ${r(6000)} each: ${r(3000000)}.`,
    options: [
      { id: 'a', text: r(3000000) },
      { id: 'b', text: r(2800000) },
      { id: 'c', text: r(2980000) },
      { id: 'd', text: r(2400000) },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Used last year’s cost.', why: 'The opening stock was sold first.', key: true },
      { value: 'c', mistake: 'Used the average cost of the two lots.', why: 'The question fixes first in, first out.' },
      { value: 'd', mistake: 'Valued 400 bales at this year’s cost.', why: 'The closing stock is 500 bales; 400 was the opening stock.' },
    ],
  },
  {
    ...base(7, 'c2', 'numeric', 'easy', 2),
    kind: 'numeric',
    prompt: {
      text: 'Find the raw materials consumed by Vindhya Flour Mills for the year ended 31 March 2026.',
      tables: [{ head: ['Item', 'Amount'], rows: [['Opening stock of raw materials', r(230000)], ['Purchases of raw materials', r(1450000)], ['Returns of raw materials to suppliers', r(30000)], ['Closing stock of raw materials', r(180000)], ['Closing stock of finished goods', r(95000)]] }],
    },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['Only raw material figures come in.'],
    working: [{ title: 'Raw materials consumed', text: `${r(230000)} + ${r(1450000)} - ${r(30000)} - ${r(180000)} = ${r(1470000)}` }],
    explanation: `Opening stock plus net purchases less closing stock of raw materials: ${r(1470000)}. Finished goods belong to the Trading Account.`,
    unit: 'rupees',
    answer: 1470000,
    tolerance: 0,
    display: r(1470000),
    errors: [
      { value: 1650000, mistake: 'Did not deduct the closing stock of raw materials.', why: 'Materials in the store were not used.', key: true },
      { value: 1375000, mistake: 'Deducted the closing stock of finished goods as well.', why: 'Finished goods are not raw materials.' },
      { value: 1500000, mistake: 'Did not deduct the returns.', why: 'Materials sent back never entered production.' },
    ],
  },
  {
    ...base(8, 'c5', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: 'Find the cost of production of Godavari Soap Works for the year ended 31 March 2026.',
      tables: [{ head: ['Item', 'Amount'], rows: [['Prime cost', r(1640000)], ['Factory overheads', r(380000)], ['Opening work-in-progress', r(75000)], ['Closing work-in-progress', r(92000)], ['Crude glycerine at net realisable value', r(18000)], ['Office salaries', r(150000)]] }],
    },
    conventions: [FY_END, BY_PRODUCT, WHOLE_RUPEES],
    hints: ['Factory cost first.', 'Then the work-in-progress and the by-product.'],
    working: [
      { title: 'Factory cost', text: `${r(1640000)} + ${r(380000)} = ${r(2020000)}` },
      { title: 'Cost of production', text: `${r(2020000)} + ${r(75000)} - ${r(92000)} - ${r(18000)} = ${r(1985000)}` },
    ],
    explanation: `Factory cost ${r(2020000)}, adjusted for work-in-progress and crude glycerine, is ${r(1985000)}. Office salaries are not a cost of manufacture.`,
    unit: 'rupees',
    answer: 1985000,
    tolerance: 0,
    display: r(1985000),
    errors: [
      { value: 2019000, mistake: 'Swapped opening and closing work-in-progress.', why: 'Opening work-in-progress is added.', key: true },
      { value: 2003000, mistake: 'Did not deduct the by-product.', why: 'Its value reduces the cost of the main product.' },
      { value: 2135000, mistake: 'Added the office salaries.', why: 'They belong to the Profit and Loss Account.' },
    ],
  },
  {
    ...base(9, 'c8', 'numeric', 'complex', 4),
    kind: 'numeric',
    prompt: {
      text: 'Sahyadri Pump Works made 5,000 pumps at a cost of production of ₹ 85,00,000 and transfers them to the Trading Account at a market price of ₹ 2,000 each. Sales are ₹ 1,20,00,000; opening stock of finished goods at cost is ₹ 6,00,000, and closing stock at cost is ₹ 8,50,000. Find the gross profit shown by the Trading Account.',
    },
    conventions: [FY_END, 'Finished goods are transferred to the Trading Account at market price, and the stocks of finished goods are shown at cost.', WHOLE_RUPEES],
    hints: ['Charge the Trading Account with the transfer value.'],
    working: [
      { title: 'Transfer value', text: `5,000 × ${r(2000)} = ${r(10000000)}` },
      { title: 'Gross profit', text: `${r(12000000)} + ${r(850000)} - ${r(600000)} - ${r(10000000)} = ${r(2250000)}` },
    ],
    explanation: `The Trading Account shows ${r(2250000)}. The other ${r(1500000)} is the profit on manufacture.`,
    unit: 'rupees',
    answer: 2250000,
    tolerance: 0,
    display: r(2250000),
    errors: [
      { value: 3750000, mistake: 'Charged the Trading Account at cost of production.', why: 'The transfer is at market price.', key: true },
      { value: 1400000, mistake: 'Left out the closing stock.', why: 'Finished goods in hand were not sold.' },
      { value: 2850000, mistake: 'Left out the opening stock.', why: 'It was available for sale.' },
    ],
  },
  {
    ...base(10, 'c5', 'entry', 'medium', 2),
    kind: 'entry',
    prompt: { text: `The Manufacturing Account of Konkan Timber Works shows a cost of production of ${r(2640000)}. Pass the entry transferring the output to the Trading Account.` },
    conventions: [FY_END, 'Finished goods are transferred to the Trading Account at cost of production.'],
    hints: ['The Trading Account receives the goods.'],
    working: [{ title: 'Entry', text: `Trading A/c Dr ${r(2640000)}; Manufacturing A/c Cr ${r(2640000)}` }],
    explanation: `The Trading Account is debited and the Manufacturing Account credited with ${r(2640000)}.`,
    accounts: ['Trading A/c', 'Manufacturing A/c', 'Profit and Loss A/c', 'Purchases A/c'],
    answer: [
      { account: 'Trading A/c', side: 'dr', amount: 2640000 },
      { account: 'Manufacturing A/c', side: 'cr', amount: 2640000 },
    ],
    narration: 'Being cost of production transferred to the Trading Account.',
    errors: [
      {
        value: [
          { account: 'Manufacturing A/c', side: 'dr', amount: 2640000 },
          { account: 'Trading A/c', side: 'cr', amount: 2640000 },
        ],
        mistake: 'Reversed the entry.',
        why: 'The Trading Account receives the goods, so it is debited.',
        key: true,
      },
      {
        value: [
          { account: 'Purchases A/c', side: 'dr', amount: 2640000 },
          { account: 'Manufacturing A/c', side: 'cr', amount: 2640000 },
        ],
        mistake: 'Debited Purchases A/c.',
        why: 'Nothing was bought; the goods were made.',
      },
      {
        value: [
          { account: 'Profit and Loss A/c', side: 'dr', amount: 2640000 },
          { account: 'Manufacturing A/c', side: 'cr', amount: 2640000 },
        ],
        mistake: 'Debited the Profit and Loss Account.',
        why: 'Finished goods pass through the Trading Account.',
      },
    ],
  },
  {
    ...base(11, 'c5', 'format', 'medium', 5),
    kind: 'format',
    prompt: {
      text: 'Prepare the Manufacturing Account of Brahmaputra Tea Factory for the year ended 31 March 2026.',
      tables: [{ head: ['Item', 'Amount'], rows: [['Opening stock of raw materials', r(140000)], ['Purchases of raw materials', r(760000)], ['Closing stock of raw materials', r(110000)], ['Direct wages', r(260000)], ['Factory rent', r(90000)], ['Depreciation of plant', r(70000)], ['Opening work-in-progress', r(45000)], ['Closing work-in-progress', r(55000)], ['Tea waste at net realisable value', r(12000)], ['Office salaries', r(120000)]] }],
    },
    conventions: [FY_END, BY_PRODUCT, 'Show raw materials consumed as one row.', 'Finished goods are transferred to the Trading Account at cost of production.', 'Prepare the accounts in the horizontal (T) form.'],
    hints: ['Consumption first.', 'Office salaries do not belong here.', 'The cost of production balances the account.'],
    working: [
      { title: 'Raw materials consumed', text: `${r(140000)} + ${r(760000)} - ${r(110000)} = ${r(790000)}` },
      { title: 'Factory cost', text: `${r(790000)} + ${r(260000)} + ${r(90000)} + ${r(70000)} = ${r(1210000)}` },
      { title: 'Cost of production', text: `${r(1210000)} + ${r(45000)} - ${r(55000)} - ${r(12000)} = ${r(1188000)}` },
    ],
    explanation: `The debit side totals ${r(1255000)}. Closing work-in-progress and tea waste leave ${r(1188000)} to transfer.`,
    title: 'Manufacturing Account of Brahmaputra Tea Factory for the year ended 31 March 2026',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: ['To Raw Materials Consumed', 'To Opening Work-in-Progress', 'By Closing Work-in-Progress', 'By By-products at Net Realisable Value', 'By Cost of Production transferred to Trading A/c', 'Total', 'To Office Salaries', 'By Sales'],
    answer: [
      { label: 'To Raw Materials Consumed', cells: [790000, null] },
      { label: 'To Direct Wages', cells: [260000, null], given: true },
      { label: 'To Factory Rent', cells: [90000, null], given: true },
      { label: 'To Depreciation of Plant', cells: [70000, null], given: true },
      { label: 'To Opening Work-in-Progress', cells: [45000, null] },
      { label: 'By Closing Work-in-Progress', cells: [null, 55000] },
      { label: 'By By-products at Net Realisable Value', cells: [null, 12000] },
      { label: 'By Cost of Production transferred to Trading A/c', cells: [null, 1188000] },
      { label: 'Total', cells: [1255000, 1255000], subtotal: true },
    ],
    alternatives: { 'By Cost of Production transferred to Trading A/c': ['By Trading A/c'], 'To Raw Materials Consumed': ['To Raw Material Consumed'] },
    errors: [
      { value: 'To Opening Work-in-Progress', mistake: 'Credited the opening work-in-progress.', why: 'It is a cost brought into the year.', key: true },
      { value: 'To Raw Materials Consumed', mistake: 'Took purchases as raw materials consumed.', why: 'Consumption needs the two stocks.' },
    ],
  },
  {
    ...base(12, 'c9', 'long', 'medium', 4),
    kind: 'long',
    prompt: { text: 'Padma Reddy has prepared the accounts of a trading business and now owns a soap factory. Explain how the final accounts of the factory differ from those of a trader.' },
    conventions: [],
    hints: ['What is added, and what changes in each statement?'],
    working: [{ title: 'Plan the answer', text: 'One point each on the new account, the Trading Account, the Profit and Loss Account and the Balance Sheet.' }],
    explanation: 'The factory adds a Manufacturing Account; its result replaces purchases, and the Balance Sheet carries three closing stocks.',
    steps: [
      { text: 'A Manufacturing Account is added, showing raw materials consumed, direct costs, factory overheads and work-in-progress, to find the cost of production.', marks: 1 },
      { text: 'The Trading Account takes the cost of production in place of purchases and deals only in finished goods.', marks: 1 },
      { text: 'The Profit and Loss Account takes the office and selling expenses; a shared expense is split between factory and office.', marks: 1 },
      { text: 'The Balance Sheet shows three closing stocks as current assets: raw materials, work-in-progress and finished goods.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what a tin of oil costs'),
  cardsLevel(T, 2, 'Cards: from raw materials to finished goods'),
  questionLevel(T, 3, 'recognition', 'Which cost, which account?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 4),
  }),
  questionLevel(T, 4, 'practice', 'First cost figures', 8, 0.7, {
    kinds: ['numeric', 'entry'],
    difficulty: ['easy'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 5, 'guided', 'Building up the cost', 6, 0.7, {
    kinds: ['numeric', 'entry', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c3', 'c4', 'c5', 'c6'],
    handwrittenIds: hw(8, 10),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The Manufacturing Account', 6, 0.7, {
    templateIds: ['A12.format-manufacturing', 'A12.cost-of-production', 'A12.factory-cost', 'A12.apportioned-factory-charge', 'A12.mcq-work-in-progress-error'],
    handwrittenIds: hw(11),
  }),
  questionLevel(T, 7, 'medium', 'Finished goods and transfer value', 6, 0.7, {
    templateIds: ['A12.format-trading', 'A12.closing-finished-stock', 'A12.gross-profit-from-cost-of-production', 'A12.cost-per-unit', 'A12.profit-on-manufacture', 'A12.entry-transfer-of-output'],
    handwrittenIds: hw(3, 6),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hw(9),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(2, 5, 12),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length accounts', 2, 0.6, {
    templateIds: ['A12.set-final-accounts', 'A12.long-by-products'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Manufacturing Account', definition: 'An account prepared by a manufacturer to find the cost of the finished goods produced in the year.' },
  { term: 'Raw materials consumed', definition: 'Opening stock of raw materials plus net purchases less closing stock of raw materials.' },
  { term: 'Direct manufacturing expense', definition: 'A cost, other than material or wages, incurred for a specific product, such as royalty based on units produced.' },
  { term: 'Prime cost', definition: 'Raw materials consumed plus direct wages plus direct expenses.' },
  { term: 'Overhead', definition: 'The total of indirect material, indirect wages and indirect expenses; also called manufacturing, production or works overhead.' },
  { term: 'Indirect material', definition: 'Material that cannot be linked directly with the units produced, such as repair stores, small tools, fuel and lubricants.' },
  { term: 'Indirect wages', definition: 'Wages that cannot be linked directly with the units produced, such as wages for maintenance.' },
  { term: 'Factory cost', definition: 'Prime cost plus factory overheads.' },
  { term: 'Work-in-progress', definition: 'Goods partly made at a date; also called work-in-process or unfinished goods.' },
  { term: 'Cost of production', definition: 'Factory cost adjusted for opening and closing work-in-progress and for by-products or scrap; the cost of the finished goods made.' },
  { term: 'By-product', definition: 'A secondary product from the same raw materials and process as the main product, without additional expense.' },
  { term: 'Net realisable value', definition: 'The selling price less the cost of selling.' },
  { term: 'Profit on manufacture', definition: 'The excess of the market price of output transferred over its cost of production.' },
  { term: 'First in, first out', definition: 'The assumption that the oldest goods are sold first, so closing stock comes from the latest production.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U7',
    unitTitle: 'Final Accounts of Sole Proprietors',
    title: 'Final accounts of manufacturing entities',
    summary:
      'The Manufacturing Account of a sole proprietor: raw materials consumed, direct costs and prime cost, factory overheads and factory cost, work-in-progress, by-products and scrap, the cost of production carried to the Trading Account, cost per unit and closing stock of finished goods, transfer at market price, and the full final accounts of a manufacturer.',
    order: 12,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
