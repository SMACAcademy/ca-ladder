/**
 * A12 statement templates: the Manufacturing Account from a cost table (the exam's 5 marks), the
 * Manufacturing Account from a trial balance with adjustments, the Trading Account of a manufacturer,
 * the four statements as one set, and the net profit of a case. Each `verify` reads the printed tables
 * back and rebuilds the rows from them.
 */
import type { FormatQuestion, FormatRow, NumericQuestion, SetQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { S, adjustmentsTable, agrees, buildCase, caseConventions, caseFromTables, left, right, statementsOf, tbTable, totalRow, type Case, type Statements } from './A12.case';
import { costFigures, creditRow, directRows, overheadRows, rawRows, stages } from './A12.numeric';
import {
  AT_COST,
  COST_OF_PRODUCTION_MEANS,
  FY_END,
  LB,
  T_FORM,
  TOPIC,
  WHOLE_ANSWER,
  answerIs,
  costTable,
  costsFromTable,
  count,
  creditConvention,
  err,
  formatBody,
  formatOk,
  get,
  meta,
  numericBody,
  pickMaker,
  pickYear,
  rich,
  rowsOf,
  rupees,
  sumOf,
  table,
  units,
  yearEnd,
  CARRIAGE_DIRECT,
  type Body,
} from './A12.shared';

const DR_CR = ['Dr ₹', 'Cr ₹'];
const LIAB_ASSET = ['Liabilities ₹', 'Assets ₹'];

const MFG_DISTRACTORS = ['To Office Salaries', 'To Carriage Outwards', 'To Closing Work-in-Progress', 'By Opening Work-in-Progress', 'By Sales', 'To Gross Profit c/d'];
const TRADING_DISTRACTORS = ['To Raw Materials Consumed', 'To Carriage Outwards', 'By Closing Work-in-Progress', 'To Closing Stock of Finished Goods', 'By Opening Stock of Finished Goods'];
const PL_DISTRACTORS = ['To Direct Wages', 'To Factory Rent', 'To Drawings', 'By Closing Stock of Finished Goods', 'To Depreciation on Plant and Machinery'];
const BS_DISTRACTORS = ['Drawings', 'Opening Work-in-Progress', 'Net Profit', 'Gross Profit', 'Provision for Doubtful Debts', 'Cost of Production'];

/** Row labels accepted besides the ones printed in the answer. */
const OTHER_NAMES: Record<string, string[]> = {
  [S.osFinished]: ['To Opening Stock', 'To Stock of Finished Goods (opening)'],
  [S.csFinished]: ['By Closing Stock', 'By Stock of Finished Goods (closing)'],
  [S.copIn]: ['To Manufacturing A/c', 'To Cost of Goods transferred from Manufacturing A/c'],
  [S.cop]: ['By Trading A/c', 'By Cost of Finished Goods transferred to Trading A/c'],
  [S.raw]: ['To Raw Material Consumed'],
  [S.wipOpen]: ['To Opening Work-in-Process'],
  [S.wipClose]: ['By Closing Work-in-Process'],
};

function withNames(b: Body<FormatQuestion> | null): Body<FormatQuestion> | null {
  if (b === null) return null;
  const extra = Object.fromEntries(b.answer.filter((r) => r.given !== true && OTHER_NAMES[r.label]).map((r) => [r.label, OTHER_NAMES[r.label] as string[]]));
  return { ...b, alternatives: { ...b.alternatives, ...extra } };
}

// ---------------------------------------------------------------- Manufacturing Account from a cost table

const LABELS: [string, string, boolean][] = [
  [LB.wages, 'To Direct Wages', true],
  [LB.carriage, 'To Carriage on Purchases', true],
  [LB.royalty, 'To Royalty', true],
  [LB.indirectWages, 'To Wages for Factory Maintenance', false],
  [LB.stores, 'To Stores and Lubricants', false],
  [LB.rent, 'To Factory Rent', false],
  [LB.insurance, 'To Insurance of Factory Shed', false],
  [LB.repairs, 'To Repairs to Plant', false],
  [LB.depPlant, 'To Depreciation of Plant', false],
];

/** The rows of the account read from the printed table alone. */
function rowsFromCostTable(rows: string[][]): FormatRow[] {
  const c = costsFromTable(rows);
  const scrap = rows.some((r) => r[0] === LB.scrap);
  const credit = get(rows, scrap ? LB.scrap : LB.byProduct);
  const open = get(rows, LB.wipOpen);
  return [
    left(S.raw, c.raw),
    ...LABELS.map(([from, to, given]) => left(to, get(rows, from), given)),
    left(S.wipOpen, open),
    right(S.wipClose, get(rows, LB.wipClose)),
    right(scrap ? S.scrap : S.byProduct, credit),
    right(S.cop, c.production),
    totalRow(c.factory + open),
  ];
}

export const formatManufacturingTemplate: Template<FormatQuestion> = {
  ...meta('A12.format-manufacturing', 'c5', 'format', 'medium', 5),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const f = costFigures(rng);
    const s = stages(f);
    const printed = costTable([...rawRows(f), ...directRows(f), ...overheadRows(f), [LB.wipOpen, f.wipOpen], [LB.wipClose, f.wipClose], creditRow(m, f.credit), [LB.officeSalaries, f.officeSalaries], [LB.carriageOut, f.carriage + 500]]);
    const answer = rowsFromCostTable(printed.rows);
    const text = rng.pick([
      `${m.owner} runs ${m.firm}, ${m.city}, which makes ${m.goods}. From the figures below, prepare the Manufacturing Account for the year ended ${yearEnd(y)}.`,
      `Prepare the Manufacturing Account of ${m.firm} for the year ended ${yearEnd(y)} from the figures below.`,
    ]);
    return withNames(
      formatBody(rng, {
        prompt: rich(text, [printed]),
        conventions: [FY_END, CARRIAGE_DIRECT, 'Show raw materials consumed as one row.', creditConvention(m), COST_OF_PRODUCTION_MEANS, AT_COST, T_FORM],
        hints: ['Raw materials consumed first, then direct costs, then factory overheads.', 'Opening work-in-progress is debited and closing work-in-progress credited.', 'The cost of production is the figure that makes the two sides equal.'],
        working: [
          { title: 'Raw materials consumed', text: `${rupees(f.osRaw)} + ${rupees(f.purchases)} - ${rupees(f.returns)} - ${rupees(f.csRaw)} = ${rupees(s.raw)}` },
          { title: 'Prime cost', text: `${rupees(s.raw)} + ${rupees(f.wages)} + ${rupees(s.direct)} = ${rupees(s.prime)}` },
          { title: 'Factory cost', text: `${rupees(s.prime)} + ${rupees(s.overheads)} = ${rupees(s.factory)}` },
          { title: 'Cost of production', text: `${rupees(s.factory)} + ${rupees(f.wipOpen)} - ${rupees(f.wipClose)} - ${rupees(f.credit)} = ${rupees(s.production)}` },
        ],
        explanation: `The debit side totals ${rupees(s.factory + f.wipOpen)}. Taking off closing work-in-progress and the ${m.byProduct} leaves ${rupees(s.production)} to transfer. Office salaries and carriage outwards do not belong here.`,
        title: `Manufacturing Account of ${m.firm} for the year ended ${yearEnd(y)}`,
        columns: DR_CR,
        answer,
        distractors: MFG_DISTRACTORS,
        errors: [
          err(S.wipOpen, 'Credited the opening work-in-progress.', 'Opening work-in-progress is a cost brought into the year, so it goes on the debit side.', true),
          err(S.raw, 'Took purchases as raw materials consumed.', 'Consumption needs the stocks and the returns.'),
          err(S.cop, 'Added the by-product or scrap to the cost.', 'Its value is credited, which reduces the cost of production.'),
        ],
      }),
    );
  },
  verify(q) {
    return formatOk(q, rowsFromCostTable(rowsOf(q))) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- bodies from a case

type FormatBody = Body<FormatQuestion>;

function mfgBody(rng: Rng, c: Case, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  const end = yearEnd(c.y);
  return withNames(
    formatBody(rng, {
      prompt,
      conventions,
      hints: ['Adjust wages for what is outstanding.', 'Only the factory share of rent and depreciation of plant go here.', 'The cost of production makes the two sides equal.'],
      working: [
        { title: 'Raw materials consumed', text: `${rupees(c.osRaw)} + ${rupees(c.purchases)} - ${rupees(c.returns)} - ${rupees(c.csRaw)} = ${rupees(s.raw)}` },
        { title: 'Direct wages', text: `${rupees(c.wages)} + ${rupees(c.outWages)} = ${rupees(s.wagesCharged)}` },
        { title: 'Factory rent', text: `${rupees(c.rent)} × ${c.rentN}/${c.rentD} = ${rupees(s.rentF)}` },
        { title: 'Depreciation of plant', text: `${rupees(c.plant)} × ${c.plantRate}% = ${rupees(s.depPlant)}` },
        { title: 'Prime and factory cost', text: `Prime cost ${rupees(s.prime)}; factory cost ${rupees(s.factory)}` },
        { title: 'Cost of production', text: `${rupees(s.factory)} + ${rupees(c.wipOpen)} - ${rupees(c.wipClose)} - ${rupees(c.subsidiary)} = ${rupees(s.cop)}` },
      ],
      explanation: `The cost of production of ${rupees(s.cop)} is carried to the Trading Account.`,
      title: `Manufacturing Account of ${c.maker.firm} for the year ended ${end}`,
      columns: DR_CR,
      answer: s.manufacturing,
      distractors: MFG_DISTRACTORS,
      errors: [
        err(S.wages, 'Left out the outstanding wages.', 'Wages of the year are charged whether or not they have been paid.', true),
        err(S.rentF, 'Charged the whole rent to the factory.', 'Only the factory share is a cost of manufacture.'),
        err(S.raw, 'Did not deduct the purchases returns.', 'Materials sent back never entered production.'),
      ],
    }),
  );
}

function tradingBody(rng: Rng, c: Case, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return withNames(
    formatBody(rng, {
      prompt,
      conventions,
      hints: ['Only finished goods appear here.', 'The cost of production comes from the Manufacturing Account.', 'Gross profit balances the account.'],
      working: [{ title: 'Gross profit', text: `${rupees(c.sales - c.salesReturns)} + ${rupees(c.csFinished)} - ${rupees(c.osFinished)} - ${rupees(s.cop)} = ${rupees(s.gp)}` }],
      explanation: `The Trading Account deals only in finished goods and shows a gross profit of ${rupees(s.gp)}.`,
      title: `Trading Account of ${c.maker.firm} for the year ended ${yearEnd(c.y)}`,
      columns: DR_CR,
      answer: s.trading,
      distractors: TRADING_DISTRACTORS,
      errors: [
        err(S.csFinished, 'Took all three closing stocks to the Trading Account.', 'Raw materials and work-in-progress are dealt with in the Manufacturing Account.', true),
        err(S.sales, 'Did not deduct the sales returns.', 'Goods returned by customers are not sales.'),
      ],
    }),
  );
}

function plBody(rng: Rng, c: Case, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return withNames(
    formatBody(rng, {
      prompt,
      conventions,
      hints: ['Start from the gross profit.', 'The office share of rent and the depreciation of furniture go here.', 'Net profit balances the account.'],
      working: [
        { title: 'Salaries', text: `${rupees(c.salaries)} + ${rupees(c.outSalaries)} = ${rupees(c.salaries + c.outSalaries)}` },
        { title: 'Office rent', text: `${rupees(c.rent)} - ${rupees(s.rentF)} = ${rupees(s.rentO)}` },
        { title: 'Depreciation of furniture', text: `${rupees(c.furniture)} × ${c.furnitureRate}% = ${rupees(s.depFurniture)}` },
        { title: 'Provision', text: `${rupees(c.debtors)} × ${c.provisionRate}% = ${rupees(s.provision)}` },
      ],
      explanation: `After the office and selling expenses the net profit is ${rupees(s.np)}, transferred to capital.`,
      title: `Profit and Loss Account of ${c.maker.firm} for the year ended ${yearEnd(c.y)}`,
      columns: DR_CR,
      answer: s.pl,
      distractors: PL_DISTRACTORS,
      errors: [
        err(S.salaries, 'Left out the outstanding salaries.', 'Salaries of the year are charged whether or not they have been paid.', true),
        err(S.rentO, 'Charged the factory share of rent here as well.', 'Only the office share comes to the Profit and Loss Account.'),
      ],
    }),
  );
}

function bsBody(rng: Rng, c: Case, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return withNames(
    formatBody(rng, {
      prompt,
      conventions,
      hints: ['All three closing stocks are assets.', 'Every adjustment has a second effect here.', 'Both sides must total the same.'],
      working: [
        { title: 'Closing capital', text: `${rupees(c.capital)} + ${rupees(s.np)} - ${rupees(c.drawings)} = ${rupees(s.closingCapital)}` },
        { title: 'Fixed assets', text: `Plant ${rupees(c.plant - s.depPlant)}; furniture ${rupees(c.furniture - s.depFurniture)}` },
        { title: 'Debtors', text: `${rupees(c.debtors)} - ${rupees(s.provision)} = ${rupees(c.debtors - s.provision)}` },
      ],
      explanation: `The capital closes at ${rupees(s.closingCapital)}, and both sides total ${rupees(s.total)}.`,
      title: `Balance Sheet of ${c.maker.firm} as at ${yearEnd(c.y)}`,
      columns: LIAB_ASSET,
      answer: s.bs,
      distractors: BS_DISTRACTORS,
      errors: [
        err(S.stockRaw, 'Left the closing stock of raw materials out of the Balance Sheet.', 'All three stocks are current assets on 31 March.', true),
        err(S.capital, 'Did not deduct the drawings from the capital.', 'Drawings reduce what the business owes the proprietor.'),
        err(S.debtors, 'Did not deduct the provision from the debtors.', 'Debtors are shown at the amount expected to be collected.'),
      ],
    }),
  );
}

function caseOf(rng: Rng): Case | null {
  for (let i = 0; i < 6; i++) {
    const c = buildCase(rng);
    if (c !== null) return c;
  }
  return null;
}

export const formatManufacturingAdjustedTemplate: Template<FormatQuestion> = {
  ...meta('A12.format-manufacturing-adjusted', 'c9', 'format', 'complex', 6),
  generate(rng) {
    const c = caseOf(rng);
    if (c === null) return null;
    const s = statementsOf(c);
    const end = yearEnd(c.y);
    return mfgBody(rng, c, s, rich(`From the trial balance of ${c.maker.firm} and the adjustments below, prepare the Manufacturing Account for the year ended ${end}.`, [tbTable(c), adjustmentsTable(c)]), [...caseConventions(c), T_FORM]);
  },
  verify(q) {
    const c = caseFromTables(q.prompt.tables);
    return c !== null && agrees(c, statementsOf(c)) && formatOk(q, statementsOf(c).manufacturing) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- Trading Account with closing stock by units

export const formatTradingTemplate: Template<FormatQuestion> = {
  ...meta('A12.format-trading', 'c7', 'format', 'medium', 4),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const u = rng.int(40, 200) * 5;
    const n = rng.step(4000, 30000, 1000);
    const cu = rng.step(300, 2000, 100);
    const cop = n * u;
    const os = cop / 10 + rng.step(1000, 9000, 1000);
    const sales = Math.round((cop * rng.int(125, 145)) / 100 / 1000) * 1000;
    const sr = Math.round((sales * rng.int(1, 3)) / 100 / 100) * 100;
    const co = rng.step(8000, 40000, 500);
    const cs = cu * u;
    const net = sales - sr;
    const gp = net + cs - os - cop;
    const answer: FormatRow[] = [left(S.osFinished, os, true), left(S.copIn, cop), left(S.gpCd, gp), right(S.sales, net), right(S.csFinished, cs), totalRow(net + cs)];
    return withNames(
      formatBody(rng, {
        prompt: rich(`Prepare the Trading Account of ${m.firm} for the year ended ${yearEnd(y)}.`, [
          table(['Item', 'Figure'], [
            ['Sales', rupees(sales)],
            ['Sales returns', rupees(sr)],
            ['Opening stock of finished goods', rupees(os)],
            ['Cost of production', rupees(cop)],
            ['Units produced', units(n, m.unit)],
            ['Closing stock of finished goods (units)', units(cu, m.unit)],
            [LB.carriageOut, rupees(co)],
          ]),
        ]),
        conventions: [FY_END, AT_COST, 'Sales are on the first in, first out basis, so the closing stock is valued at this year’s cost per unit, which is below net realisable value.', T_FORM],
        hints: ['Find this year’s cost per unit.', 'Value the closing units at that cost.', 'Gross profit balances the account.'],
        working: [
          { title: 'Cost per unit', text: `${rupees(cop)} ÷ ${count(n)} = ${rupees(u)}` },
          { title: 'Closing stock', text: `${count(cu)} × ${rupees(u)} = ${rupees(cs)}` },
          { title: 'Gross profit', text: `${rupees(net)} + ${rupees(cs)} - ${rupees(os)} - ${rupees(cop)} = ${rupees(gp)}` },
        ],
        explanation: `The cost of production replaces purchases, and the closing stock carries this year’s cost of ${rupees(u)} a unit, giving a gross profit of ${rupees(gp)}.`,
        title: `Trading Account of ${m.firm} for the year ended ${yearEnd(y)}`,
        columns: DR_CR,
        answer,
        distractors: TRADING_DISTRACTORS,
        errors: [
          err(S.csFinished, 'Valued the closing stock at the wrong cost per unit.', 'The goods left were made this year, so they carry this year’s cost.', true),
          err(S.sales, 'Did not deduct the sales returns.', 'Goods returned by customers are not sales.'),
          err(S.gpCd, 'Charged carriage outwards in the Trading Account.', 'It is a selling expense of the Profit and Loss Account.'),
        ],
      }),
    );
  },
  verify(q) {
    const rows = rowsOf(q);
    const cop = get(rows, 'Cost of production');
    const cs = (cop * get(rows, 'Closing stock of finished goods (units)')) / get(rows, 'Units produced');
    const net = get(rows, 'Sales') - get(rows, 'Sales returns');
    const os = get(rows, 'Opening stock of finished goods');
    const expected = [left(S.osFinished, os, true), left(S.copIn, cop), left(S.gpCd, net + cs - os - cop), right(S.sales, net), right(S.csFinished, cs), totalRow(net + cs)];
    return formatOk(q, expected) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- the four statements as a set

export const setFinalAccountsTemplate: Template<SetQuestion> = {
  ...meta('A12.set-final-accounts', 'c9', 'set', 'complex', 16),
  generate(rng, ctx): Body<SetQuestion> | null {
    const c = caseOf(rng);
    if (c === null) return null;
    const s = statementsOf(c);
    const end = yearEnd(c.y);
    const conv = caseConventions(c);
    const parts: [FormatBody | null, string, number][] = [
      [mfgBody(rng, c, s, rich(`(a) Prepare the Manufacturing Account for the year ended ${end}.`), conv), 'c5', 5],
      [tradingBody(rng, c, s, rich(`(b) Prepare the Trading Account for the year ended ${end}.`), conv), 'c7', 3],
      [plBody(rng, c, s, rich(`(c) Prepare the Profit and Loss Account for the year ended ${end}.`), conv), 'c9', 4],
      [bsBody(rng, c, s, rich(`(d) Prepare the Balance Sheet as at ${end}.`), conv), 'c9', 4],
    ];
    if (parts.some(([b]) => b === null)) return null;
    const id = 'A12.set-final-accounts';
    const items = parts.map(([b, conceptId, marks], i) => ({
      ...(b as FormatBody),
      id: `gen:${id}:1:${ctx.seed}#${i + 1}`,
      templateId: id,
      topicId: TOPIC,
      conceptId,
      kind: 'format' as const,
      difficulty: 'complex' as const,
      marks,
      hints: [],
      working: [],
    }));
    return {
      prompt: rich(`${c.maker.owner} makes ${c.maker.goods} as ${c.maker.firm}, ${c.maker.city}. From the trial balance and adjustments below, prepare the Manufacturing Account, the Trading Account and the Profit and Loss Account for the year ended ${end}, and the Balance Sheet as at that date.`, [tbTable(c), adjustmentsTable(c)]),
      conventions: [...conv, T_FORM],
      hints: ['Work out each adjustment before drawing up any account.', 'Each account hands its result to the next: cost of production, gross profit, net profit.', 'All three closing stocks go to the Balance Sheet.'],
      working: [
        { title: 'Cost of production', text: rupees(s.cop) },
        { title: 'Gross profit', text: rupees(s.gp) },
        { title: 'Net profit', text: rupees(s.np) },
        { title: 'Closing capital', text: `${rupees(c.capital)} + ${rupees(s.np)} - ${rupees(c.drawings)} = ${rupees(s.closingCapital)}` },
      ],
      explanation: `Cost of production ${rupees(s.cop)}, gross profit ${rupees(s.gp)}, net profit ${rupees(s.np)}, and the Balance Sheet totals ${rupees(s.total)} on both sides.`,
      items,
    };
  },
  verify(q) {
    const c = caseFromTables(q.prompt.tables);
    if (c === null) return false;
    const s = statementsOf(c);
    const want = [s.manufacturing, s.trading, s.pl, s.bs];
    return (
      agrees(c, s) &&
      q.items.length === 4 &&
      q.items.every((x, i) => x.kind === 'format' && formatOk(x, want[i] ?? []) && x.errors.some((e) => e.key === true)) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- net profit of a case

export const netProfitCaseTemplate: Template<NumericQuestion> = {
  ...meta('A12.net-profit-of-manufacturer', 'c9', 'numeric', 'complex', 4),
  generate(rng) {
    const c = caseOf(rng);
    if (c === null) return null;
    const s = statementsOf(c);
    return numericBody({
      prompt: rich(`From the trial balance of ${c.maker.firm} and the adjustments below, find the net profit for the year ended ${yearEnd(c.y)}.`, [tbTable(c), adjustmentsTable(c)]),
      conventions: [...caseConventions(c), WHOLE_ANSWER],
      hints: ['Cost of production first, then gross profit, then net profit.', 'Closing stocks of all three kinds reduce the cost.'],
      working: [
        { title: 'Cost of production', text: rupees(s.cop) },
        { title: 'Gross profit', text: rupees(s.gp) },
        { title: 'Net profit', text: `${rupees(s.gp)} - ${rupees(s.gp - s.np)} = ${rupees(s.np)}` },
      ],
      explanation: `Cost of production ${rupees(s.cop)} gives a gross profit of ${rupees(s.gp)}; the office and selling expenses leave a net profit of ${rupees(s.np)}.`,
      answer: s.np,
      errors: [
        err(s.np - c.wipClose, 'Left out the closing work-in-progress.', 'Unfinished goods carried forward reduce the cost of this year.', true),
        err(s.np + c.outWages, 'Left out the outstanding wages.', 'Wages of the year are charged whether or not they have been paid.'),
        err(s.np + c.wipOpen, 'Left out the opening work-in-progress.', 'Work brought in from last year is finished this year.'),
        err(s.np + s.depPlant, 'Left out the depreciation of plant.', 'Depreciation of plant is a factory overhead.'),
        err(s.np + s.provision, 'Left out the provision for doubtful debts.', 'The provision is charged in the Profit and Loss Account.'),
      ],
    });
  },
  verify(q) {
    const c = caseFromTables(q.prompt.tables);
    return c !== null && agrees(c, statementsOf(c)) && answerIs(q, statementsOf(c).np);
  },
};

export const statementTemplates: Template[] = [formatManufacturingTemplate, formatManufacturingAdjustedTemplate, formatTradingTemplate, setFinalAccountsTemplate, netProfitCaseTemplate];
