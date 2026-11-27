/**
 * A12 numeric templates on single ideas: raw materials consumed, prime cost, factory cost, the factory
 * share of a shared expense, cost of production, cost per unit, closing finished stock, gross profit,
 * profit on manufacture and a corrected cost of production. Every `verify` reads the printed table
 * again and recomputes by its own route (`costsFromTable` adds the rows of each class).
 */
import type { NumericQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AT_COST,
  AT_MARKET,
  CARRIAGE_DIRECT,
  COST_OF_PRODUCTION_MEANS,
  FACTORY_MEANS,
  FY_END,
  LB,
  PRIME_MEANS,
  WHOLE_ANSWER,
  answerIs,
  costTable,
  costsFromTable,
  count,
  creditConvention,
  err,
  get,
  meta,
  numericBody,
  pickMaker,
  pickYear,
  readAmount,
  rich,
  roundToUnit,
  rowsOf,
  rupees,
  table,
  units,
  yearEnd,
  type Maker,
} from './A12.shared';

const r100 = (n: number) => roundToUnit(n, 100);

/** A believable year of a factory; every figure a whole number of hundreds. */
export interface CostFigures {
  osRaw: number;
  purchases: number;
  returns: number;
  csRaw: number;
  carriage: number;
  wages: number;
  royalty: number;
  indirectWages: number;
  stores: number;
  rent: number;
  insurance: number;
  repairs: number;
  depPlant: number;
  wipOpen: number;
  wipClose: number;
  credit: number;
  officeSalaries: number;
  officeRent: number;
}

export function costFigures(rng: Rng): CostFigures {
  const b = rng.step(500000, 2500000, 10000);
  // A small uneven part keeps two rows from showing the same figure.
  const pct = (lo: number, hi: number) => r100((b * rng.int(lo, hi)) / 100) + rng.step(100, 4900, 100);
  const wipOpen = pct(5, 12);
  let wipClose = pct(5, 12);
  if (wipClose === wipOpen) wipClose += 1000;
  return {
    osRaw: pct(10, 20),
    purchases: b,
    returns: pct(1, 3),
    csRaw: pct(10, 20),
    carriage: pct(1, 3),
    wages: pct(20, 35),
    royalty: pct(2, 6),
    indirectWages: pct(3, 6),
    stores: pct(1, 3),
    rent: pct(4, 8),
    insurance: pct(1, 2),
    repairs: pct(2, 4),
    depPlant: pct(4, 8),
    wipOpen,
    wipClose,
    credit: pct(1, 3),
    officeSalaries: pct(6, 10),
    officeRent: pct(2, 4),
  };
}

/** Each stage of the cost, step by step, as the Manufacturing Account builds it. */
export function stages(f: CostFigures) {
  const raw = f.osRaw + f.purchases - f.returns - f.csRaw;
  const direct = f.carriage + f.royalty;
  const prime = raw + f.wages + direct;
  const overheads = f.indirectWages + f.stores + f.rent + f.insurance + f.repairs + f.depPlant;
  const factory = prime + overheads;
  const production = factory + f.wipOpen - f.wipClose - f.credit;
  return { raw, direct, prime, overheads, factory, production };
}

export const creditRow = (m: Maker, n: number): [string, number] => [m.scrap ? LB.scrap : LB.byProduct, n];
export const rawRows = (f: CostFigures): [string, number][] => [
  [LB.osRaw, f.osRaw],
  [LB.purchases, f.purchases],
  [LB.returns, f.returns],
  [LB.csRaw, f.csRaw],
];
export const overheadRows = (f: CostFigures): [string, number][] => [
  [LB.indirectWages, f.indirectWages],
  [LB.stores, f.stores],
  [LB.rent, f.rent],
  [LB.insurance, f.insurance],
  [LB.repairs, f.repairs],
  [LB.depPlant, f.depPlant],
];
export const directRows = (f: CostFigures): [string, number][] => [
  [LB.carriage, f.carriage],
  [LB.wages, f.wages],
  [LB.royalty, f.royalty],
];

// ---------------------------------------------------------------- c2: raw materials

export const rawConsumedTemplate: Template<NumericQuestion> = {
  ...meta('A12.raw-materials-consumed', 'c2', 'numeric', 'easy', 2),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const f = costFigures(rng);
    const raw = stages(f).raw;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${m.firm}, ${m.city}, makes ${m.goods} from ${m.material}. Find the raw materials consumed in the year ended ${yearEnd(y)}.`,
          `From the store records of ${m.firm} for the year ended ${yearEnd(y)}, work out the raw materials consumed.`,
        ]),
        [costTable(rawRows(f))],
      ),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['Start with what was on hand, add what came in net of returns.', 'Whatever is still in the store was not consumed.'],
      working: [{ title: 'Raw materials consumed', text: `${rupees(f.osRaw)} + ${rupees(f.purchases)} - ${rupees(f.returns)} - ${rupees(f.csRaw)} = ${rupees(raw)}` }],
      explanation: `Opening stock plus net purchases less closing stock gives ${rupees(raw)}.`,
      answer: raw,
      errors: [
        err(raw + f.csRaw, 'Did not deduct the closing stock.', 'Materials still in the store on 31 March were not used.', true),
        err(raw + f.returns, 'Did not deduct the returns.', 'Materials sent back to suppliers never entered production.'),
        err(raw - f.osRaw, 'Left out the opening stock.', 'Materials on hand on 1 April were available to be used.'),
        err(f.purchases - f.returns, 'Took net purchases as the consumption.', 'Consumption also depends on the stock at the start and the end.'),
      ],
    });
  },
  verify(q) {
    return answerIs(q, costsFromTable(rowsOf(q)).raw);
  },
};

const CR_OPEN = 'Creditors for raw materials on 1 April';
const CR_CLOSE = 'Creditors for raw materials on 31 March';
const PAID = 'Paid to creditors during the year';

export const rawFromCreditorsTemplate: Template<NumericQuestion> = {
  ...meta('A12.raw-materials-from-creditors', 'c2', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const open = rng.step(100000, 600000, 10000);
    const close = open + rng.step(-8, 12, 1) * 10000;
    const paid = rng.step(1200000, 3000000, 10000);
    const os = rng.step(100000, 400000, 10000);
    let cs = rng.step(100000, 400000, 10000);
    if (cs === os) cs += 20000;
    if (close === open || close <= 0) return null;
    const purchases = paid + close - open;
    const raw = os + purchases - cs;
    return numericBody({
      prompt: rich(`All raw materials of ${m.firm} are bought on credit. From the figures below, find the raw materials consumed in the year ended ${yearEnd(y)}.`, [
        costTable([
          [CR_OPEN, open],
          [PAID, paid],
          [CR_CLOSE, close],
          [LB.osRaw, os],
          [LB.csRaw, cs],
        ]),
      ]),
      conventions: [FY_END, 'There were no returns, discounts or cash purchases.', WHOLE_ANSWER],
      hints: ['Purchases are the balancing figure of the creditors’ account.', 'Then use opening stock + purchases - closing stock.'],
      working: [
        { title: 'Purchases', text: `${rupees(paid)} + ${rupees(close)} - ${rupees(open)} = ${rupees(purchases)}` },
        { title: 'Raw materials consumed', text: `${rupees(os)} + ${rupees(purchases)} - ${rupees(cs)} = ${rupees(raw)}` },
      ],
      explanation: `Paid to creditors, plus what is still owed at the end, less what was owed at the start, gives purchases of ${rupees(purchases)}; the stock adjustment then gives ${rupees(raw)}.`,
      answer: raw,
      errors: [
        err(os + paid - cs, 'Took the cash paid as the purchases.', 'Cash paid includes last year’s debts and leaves out what is still owed.', true),
        err(os + paid + open - close - cs, 'Swapped the opening and closing creditors.', 'The closing creditors are purchases not yet paid for, so they are added.'),
        err(purchases, 'Stopped at purchases.', 'Consumption still needs the opening and closing stock.'),
        err(raw + cs, 'Did not deduct the closing stock.', 'Materials still in the store were not used.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    // The creditors' account, then the stock movement.
    const purchases = get(rows, PAID) + get(rows, CR_CLOSE) - get(rows, CR_OPEN);
    return answerIs(q, purchases - (get(rows, LB.csRaw) - get(rows, LB.osRaw)));
  },
};

// ---------------------------------------------------------------- c3: prime cost

export const primeCostTemplate: Template<NumericQuestion> = {
  ...meta('A12.prime-cost', 'c3', 'numeric', 'easy', 2),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const f = costFigures(rng);
    const raw = stages(f).raw;
    const prime = raw + f.carriage + f.wages + f.royalty;
    return numericBody({
      prompt: rich(`Find the prime cost of ${m.firm} for the year ended ${yearEnd(y)}.`, [
        costTable([['Raw materials consumed', raw], ...directRows(f), [LB.rent, f.rent], [LB.depPlant, f.depPlant], [LB.officeSalaries, f.officeSalaries]]),
      ]),
      conventions: [FY_END, PRIME_MEANS, CARRIAGE_DIRECT, WHOLE_ANSWER],
      hints: ['Prime cost takes only what can be traced to the units made.', 'Rent and depreciation of the factory are overheads.'],
      working: [{ title: 'Prime cost', text: `${rupees(raw)} + ${rupees(f.wages)} + ${rupees(f.carriage)} + ${rupees(f.royalty)} = ${rupees(prime)}` }],
      explanation: `Raw materials consumed, direct wages and direct expenses make the prime cost of ${rupees(prime)}. Factory rent and depreciation of plant are overheads; office salaries are not a manufacturing cost.`,
      answer: prime,
      errors: [
        err(prime + f.rent + f.depPlant, 'Added the factory overheads.', 'Rent and depreciation are not traced to the units made, so they come after prime cost.', true),
        err(prime - f.royalty, 'Left out the royalty.', 'Royalty based on units produced varies directly with production, so it is a direct expense.'),
        err(prime + f.officeSalaries, 'Added the office salaries.', 'Office salaries belong to the Profit and Loss Account.'),
        err(raw + f.wages, 'Left out every direct expense.', 'Prime cost includes direct expenses as well as materials and wages.'),
      ],
    });
  },
  verify(q) {
    return answerIs(q, costsFromTable(rowsOf(q)).prime);
  },
};

export const unitRateCostTemplate: Template<NumericQuestion> = {
  ...meta('A12.unit-rate-prime-cost', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const n = rng.step(10000, 200000, 5000);
    const sold = n - rng.step(1000, 4000, 500);
    const wip = rng.step(1000, 6000, 500);
    const mat = rng.int(15, 60);
    const wage = 2 * rng.int(2, 12);
    const roy = rng.int(1, 6);
    const materials = (n + wip) * mat;
    const prime = materials + n * (wage + roy);
    return numericBody({
      prompt: rich(`${m.firm} made ${m.goods} under a licence during the year ended ${yearEnd(y)}. From the rates below, find the prime cost of the year.`, [
        table(['Item', 'Figure'], [
          ['Units produced', count(n)],
          ['Units sold', count(sold)],
          ['Units in closing work-in-progress', count(wip)],
          ['Materials per unit', rupees(mat)],
          ['Wages per unit produced', rupees(wage)],
          ['Royalty per unit produced', rupees(roy)],
        ]),
      ]),
      conventions: [
        FY_END,
        PRIME_MEANS,
        'There was no opening work-in-progress. The units in closing work-in-progress are not counted in the units produced; they have received all their materials, but no wages or royalty yet.',
        WHOLE_ANSWER,
      ],
      hints: ['Materials went into the unfinished units as well as the units produced.', 'Wages and royalty follow the units produced.'],
      working: [
        { title: 'Materials', text: `(${count(n)} + ${count(wip)}) × ${rupees(mat)} = ${rupees(materials)}` },
        { title: 'Wages', text: `${count(n)} × ${rupees(wage)} = ${rupees(n * wage)}` },
        { title: 'Royalty', text: `${count(n)} × ${rupees(roy)} = ${rupees(n * roy)}` },
        { title: 'Prime cost', text: `Total of the three: ${rupees(prime)}` },
      ],
      explanation: `Materials for finished and unfinished units, with wages and royalty on the units produced, add up to ${rupees(prime)}.`,
      answer: prime,
      errors: [
        err(prime - wip * mat, 'Left out the materials in the closing work-in-progress.', 'Those materials were consumed this year, though the units are unfinished.', true),
        err(prime + wip * wage, 'Charged wages on the closing work-in-progress.', 'The question says those units have had no wages yet.'),
        err(prime - (n - sold) * roy, 'Worked out the royalty on the units sold.', 'This royalty depends on units produced, not on units sold.'),
        err(prime - n * roy, 'Left out the royalty.', 'Royalty on units produced is a direct expense here.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const made = get(rows, 'Units produced');
    return answerIs(q, (made + get(rows, 'Units in closing work-in-progress')) * get(rows, 'Materials per unit') + made * (get(rows, 'Wages per unit produced') + get(rows, 'Royalty per unit produced')));
  },
};

// ---------------------------------------------------------------- c4: overheads and factory cost

export const factoryCostTemplate: Template<NumericQuestion> = {
  ...meta('A12.factory-cost', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const f = costFigures(rng);
    const s = stages(f);
    return numericBody({
      prompt: rich(`Find the factory cost of ${m.firm} for the year ended ${yearEnd(y)}.`, [
        costTable([['Raw materials consumed', s.raw], ...directRows(f), ...overheadRows(f), [LB.wipOpen, f.wipOpen], [LB.wipClose, f.wipClose], [LB.officeRent, f.officeRent]]),
      ]),
      conventions: [FY_END, PRIME_MEANS, FACTORY_MEANS, CARRIAGE_DIRECT, WHOLE_ANSWER],
      hints: ['Find the prime cost first.', 'Overheads are indirect material, indirect wages and indirect expenses of the factory.'],
      working: [
        { title: 'Prime cost', text: `${rupees(s.raw)} + ${rupees(f.wages)} + ${rupees(f.carriage)} + ${rupees(f.royalty)} = ${rupees(s.prime)}` },
        { title: 'Factory overheads', text: `The six factory rows add up to ${rupees(s.overheads)}` },
        { title: 'Factory cost', text: `${rupees(s.prime)} + ${rupees(s.overheads)} = ${rupees(s.factory)}` },
      ],
      explanation: `Prime cost ${rupees(s.prime)} plus factory overheads ${rupees(s.overheads)} gives ${rupees(s.factory)}. Work-in-progress comes in after this figure, and office rent is not a factory cost.`,
      answer: s.factory,
      errors: [
        err(s.factory + f.wipOpen - f.wipClose, 'Brought in the work-in-progress.', 'As defined here, factory cost is struck before work-in-progress is adjusted.', true),
        err(s.factory - f.indirectWages - f.stores, 'Counted only indirect expenses as overheads.', 'Overheads also take in indirect wages and indirect material.'),
        err(s.factory + f.officeRent, 'Added the office rent.', 'Office rent is an expense of the Profit and Loss Account.'),
        err(s.prime, 'Stopped at prime cost.', 'Factory cost adds the factory overheads.'),
      ],
    });
  },
  verify(q) {
    return answerIs(q, costsFromTable(rowsOf(q)).factory);
  },
};

export const apportionedChargeTemplate: Template<NumericQuestion> = {
  ...meta('A12.apportioned-factory-charge', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const [fa, oa] = rng.pick([[3, 1], [4, 1], [3, 2], [7, 3]] as const);
    const [ln, ld] = rng.pick([[2, 3], [3, 4], [4, 5]] as const);
    const parts = fa + oa;
    const rent = parts * ld * rng.step(1000, 20000, 500);
    const pay = ld * rng.step(30000, 80000, 1000);
    const area = 200 * rng.int(2, 6);
    const rentF = (rent * fa) / parts;
    const payF = (pay * ln) / ld;
    const ans = rentF + payF;
    return numericBody({
      prompt: rich(
        `${m.firm} pays one rent for its premises, and one manager runs both the factory and the office. The factory occupies ${count(fa * area)} square metres and the office ${count(oa * area)} square metres. The manager spends ${ln}/${ld} of the working time in the factory and the rest in the office. How much of the two expenses goes to the Manufacturing Account for the year ended ${yearEnd(y)}?`,
        [costTable([['Rent of premises', rent], ['Manager’s salary', pay]])],
      ),
      conventions: [FY_END, 'Rent is shared by floor area, and the manager’s salary by working time.', WHOLE_ANSWER],
      hints: ['Rent: the factory’s area as a share of the total area.', 'Only the factory share is a manufacturing cost; the rest goes to the Profit and Loss Account.'],
      working: [
        { title: 'Rent', text: `${rupees(rent)} × ${fa}/${parts} = ${rupees(rentF)}` },
        { title: 'Manager’s salary', text: `${rupees(pay)} × ${ln}/${ld} = ${rupees(payF)}` },
        { title: 'Manufacturing Account', text: `${rupees(rentF)} + ${rupees(payF)} = ${rupees(ans)}` },
      ],
      explanation: `The factory bears ${rupees(rentF)} of the rent and ${rupees(payF)} of the salary, ${rupees(ans)} in all; the office share goes to the Profit and Loss Account.`,
      answer: ans,
      errors: [
        err(rent + pay, 'Charged both expenses in full.', 'Only the factory share is a cost of manufacture.', true),
        err(rent + pay - ans, 'Worked out the office share.', 'The office share goes to the Profit and Loss Account.'),
        err(rentF + pay, 'Shared the rent but not the salary.', 'The salary is shared as well.'),
        err(rent + payF, 'Shared the salary but not the rent.', 'Rent is shared by floor area.'),
      ],
    });
  },
  verify(q) {
    const a = /occupies ([\d,]+) square metres and the office ([\d,]+)/.exec(q.prompt.text);
    const l = /spends (\d)\/(\d) of the working time/.exec(q.prompt.text);
    if (a === null || l === null) return false;
    const rows = rowsOf(q);
    const f = readAmount(a[1]);
    const o = readAmount(a[2]);
    const rent = get(rows, 'Rent of premises');
    return answerIs(q, rent - (rent * o) / (f + o) + (get(rows, 'Manager’s salary') * Number(l[1])) / Number(l[2]));
  },
};

// ---------------------------------------------------------------- c5: cost of production

export const costOfProductionTemplate: Template<NumericQuestion> = {
  ...meta('A12.cost-of-production', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const f = costFigures(rng);
    const s = stages(f);
    return numericBody({
      prompt: rich(
        rng.pick([
          `Find the cost of production of the ${m.goods} that ${m.firm} transfers to the Trading Account for the year ended ${yearEnd(y)}.`,
          `${m.owner} wants the cost of the finished ${m.goods} of ${m.firm} for the year ended ${yearEnd(y)}. Work it out from the figures below.`,
        ]),
        [costTable([...rawRows(f), ...directRows(f), ...overheadRows(f), [LB.wipOpen, f.wipOpen], [LB.wipClose, f.wipClose], creditRow(m, f.credit), [LB.officeSalaries, f.officeSalaries]])],
      ),
      conventions: [FY_END, COST_OF_PRODUCTION_MEANS, creditConvention(m), WHOLE_ANSWER],
      hints: ['Add every factory cost of the year.', 'Opening work-in-progress is added and closing work-in-progress taken off.', `The ${m.byProduct} reduces the cost.`],
      working: [
        { title: 'Raw materials consumed', text: `${rupees(f.osRaw)} + ${rupees(f.purchases)} - ${rupees(f.returns)} - ${rupees(f.csRaw)} = ${rupees(s.raw)}` },
        { title: 'Prime cost', text: `${rupees(s.raw)} + ${rupees(f.wages)} + ${rupees(s.direct)} = ${rupees(s.prime)}` },
        { title: 'Factory cost', text: `${rupees(s.prime)} + ${rupees(s.overheads)} = ${rupees(s.factory)}` },
        { title: 'Cost of production', text: `${rupees(s.factory)} + ${rupees(f.wipOpen)} - ${rupees(f.wipClose)} - ${rupees(f.credit)} = ${rupees(s.production)}` },
      ],
      explanation: `Factory cost ${rupees(s.factory)}, adjusted for work-in-progress and the ${m.byProduct}, gives ${rupees(s.production)}.`,
      answer: s.production,
      errors: [
        err(s.factory - f.wipOpen + f.wipClose - f.credit, 'Swapped opening and closing work-in-progress.', 'Opening work-in-progress is finished this year, so it is added; closing work-in-progress is carried forward.', true),
        err(s.production + f.credit, `Did not deduct the ${m.byProduct}.`, 'Its value reduces the cost of the main product.'),
        err(s.factory - f.credit, 'Ignored the work-in-progress.', 'Costs move in and out of the year through opening and closing work-in-progress.'),
        err(s.production + f.officeSalaries, 'Added the office salaries.', 'Office salaries are charged in the Profit and Loss Account.'),
      ],
    });
  },
  verify(q) {
    return answerIs(q, costsFromTable(rowsOf(q)).production);
  },
};

// ---------------------------------------------------------------- c7: finished goods

export const costPerUnitTemplate: Template<NumericQuestion> = {
  ...meta('A12.cost-per-unit', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const n = rng.step(2000, 20000, 500);
    const rawU = rng.int(40, 120);
    const wageU = rng.int(10, 40);
    const rentU = rng.int(4, 12);
    const depU = rng.int(3, 10);
    const a = rng.int(2, 9);
    const b = rng.pick([2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
    const c = rng.int(1, 4);
    const u = rawU + wageU + rentU + depU + a - b - c;
    const prime = (rawU + wageU) * n;
    const factory = prime + (rentU + depU) * n;
    return numericBody({
      prompt: rich(`${m.firm} finished ${m.goods.endsWith(m.unit) ? `${count(n)} ${m.goods}` : `${units(n, m.unit)} of ${m.goods}`} in the year ended ${yearEnd(y)}. Find the cost of production per unit.`, [
        costTable([
          ['Raw materials consumed', rawU * n],
          [LB.wages, wageU * n],
          [LB.rent, rentU * n],
          [LB.depPlant, depU * n],
          [LB.wipOpen, a * n],
          [LB.wipClose, b * n],
          creditRow(m, c * n),
        ]),
      ]),
      conventions: [FY_END, COST_OF_PRODUCTION_MEANS, creditConvention(m), 'Cost per unit = cost of production ÷ units finished.', 'Give the answer in whole rupees per unit.'],
      hints: ['Find the whole cost of production first.', 'Divide by the units finished.'],
      working: [
        { title: 'Cost of production', text: `${rupees(factory)} + ${rupees(a * n)} - ${rupees(b * n)} - ${rupees(c * n)} = ${rupees(u * n)}` },
        { title: 'Per unit', text: `${rupees(u * n)} ÷ ${count(n)} = ${rupees(u)}` },
      ],
      explanation: `The cost of production of ${rupees(u * n)} over ${count(n)} units is ${rupees(u)} a unit.`,
      answer: u,
      errors: [
        err(prime / n, 'Divided the prime cost.', 'The cost per unit covers the overheads and the work-in-progress too.', true),
        err(factory / n, 'Divided the factory cost.', 'Work-in-progress and the by-product or scrap credit still have to be adjusted.'),
        err(u + c, `Did not deduct the ${m.byProduct}.`, 'Its value reduces the cost of the main product.'),
        err(u + 2 * b - 2 * a, 'Swapped opening and closing work-in-progress.', 'Opening work-in-progress is added and closing work-in-progress taken off.'),
      ],
    });
  },
  verify(q) {
    const n = /finished ([\d,]+) /.exec(q.prompt.text);
    if (n === null) return false;
    return answerIs(q, costsFromTable(rowsOf(q)).production / Number((n[1] ?? '').replace(/,/g, '')));
  },
};

export const closingFinishedStockTemplate: Template<NumericQuestion> = {
  ...meta('A12.closing-finished-stock', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const u = rng.int(30, 60) * 10;
    const k = rng.pick([-3, -2, -1, 1, 2, 3]);
    const ou = u - 10 * k;
    const a = rng.step(200, 1000, 100);
    const n = 9 * a;
    const c = rng.step(100, a + 400, 100);
    const sp = u + rng.step(40, 200, 10);
    const ans = c * u;
    return numericBody({
      prompt: rich(`From the figures of ${m.firm} for the year ended ${yearEnd(y)}, find the value of the closing stock of finished ${m.goods}.`, [
        table(['Item', 'Figure'], [
          ['Opening stock of finished goods (units)', units(a, m.unit)],
          ['Opening stock of finished goods (value)', rupees(a * ou)],
          ['Units produced in the year', units(n, m.unit)],
          ['Cost of production of the year', rupees(n * u)],
          ['Closing stock of finished goods (units)', units(c, m.unit)],
          ['Selling price per unit', rupees(sp)],
        ]),
      ]),
      conventions: [FY_END, 'Sales are on the first in, first out basis, so the closing stock comes from the goods produced in the year.', 'Net realisable value is above cost.', WHOLE_ANSWER],
      hints: ['The oldest goods are sold first.', 'So what is left is valued at this year’s cost per unit.'],
      working: [
        { title: 'Cost per unit this year', text: `${rupees(n * u)} ÷ ${count(n)} = ${rupees(u)}` },
        { title: 'Closing stock', text: `${count(c)} × ${rupees(u)} = ${rupees(ans)}` },
      ],
      explanation: `On the first in, first out basis the opening stock is sold first, so the ${units(c, m.unit)} left carry this year’s cost of ${rupees(u)} each: ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(c * ou, 'Used last year’s cost per unit.', 'The opening stock has been sold first; what is left was made this year.', true),
        err(c * (u - k), 'Used an average of the two costs.', 'The question fixes first in, first out, not an average.'),
        err(c * sp, 'Valued the stock at selling price.', 'Stock is valued at cost when that is below net realisable value.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    return answerIs(q, (get(rows, 'Cost of production of the year') * get(rows, 'Closing stock of finished goods (units)')) / get(rows, 'Units produced in the year'));
  },
};

export const grossProfitTemplate: Template<NumericQuestion> = {
  ...meta('A12.gross-profit-from-cost-of-production', 'c7', 'numeric', 'medium', 2),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const cop = rng.step(1000000, 4000000, 10000);
    const os = r100((cop * rng.int(6, 12)) / 100);
    let cs = r100((cop * rng.int(6, 12)) / 100);
    if (cs === os) cs += 5000;
    const sales = r100((cop * rng.int(120, 140)) / 100);
    const sr = r100((sales * rng.int(1, 2)) / 100);
    const co = r100((sales * rng.int(1, 2)) / 100);
    const gp = sales - sr + cs - os - cop;
    return numericBody({
      prompt: rich(`Find the gross profit of ${m.firm} for the year ended ${yearEnd(y)}.`, [
        costTable([
          ['Sales', sales],
          ['Sales returns', sr],
          ['Opening stock of finished goods', os],
          ['Cost of production', cop],
          ['Closing stock of finished goods', cs],
          [LB.carriageOut, co],
        ]),
      ]),
      conventions: [FY_END, AT_COST, WHOLE_ANSWER],
      hints: ['The cost of production takes the place of purchases in a trader’s Trading Account.', 'Carriage outwards is a selling expense.'],
      working: [{ title: 'Gross profit', text: `${rupees(sales)} - ${rupees(sr)} + ${rupees(cs)} - ${rupees(os)} - ${rupees(cop)} = ${rupees(gp)}` }],
      explanation: `Net sales and closing stock of finished goods less opening stock and the cost of production give ${rupees(gp)}. Carriage outwards is charged in the Profit and Loss Account.`,
      answer: gp,
      errors: [
        err(gp - co, 'Charged carriage outwards in the Trading Account.', 'It is a selling expense of the Profit and Loss Account.', true),
        err(gp - cs, 'Left out the closing stock of finished goods.', 'Finished goods in hand were not sold.'),
        err(gp + os, 'Left out the opening stock of finished goods.', 'It was available for sale in the year.'),
        err(gp + sr, 'Did not deduct the sales returns.', 'Goods returned by customers are not sales.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const costOfSales = get(rows, 'Opening stock of finished goods') + get(rows, 'Cost of production') - get(rows, 'Closing stock of finished goods');
    return answerIs(q, get(rows, 'Sales') - get(rows, 'Sales returns') - costOfSales);
  },
};

// ---------------------------------------------------------------- c8: transfer above cost

export const profitOnManufactureTemplate: Template<NumericQuestion> = {
  ...meta('A12.profit-on-manufacture', 'c8', 'numeric', 'medium', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const n = rng.step(5000, 30000, 1000);
    const f = rng.step(1000000, 4000000, 10000);
    const o = r100((f * rng.int(3, 8)) / 100);
    let c = r100((f * rng.int(3, 8)) / 100);
    if (c === o) c += 3000;
    const cop = f + o - c;
    const p = Math.ceil((cop * (1 + rng.int(10, 20) / 100)) / n / 5) * 5;
    const sold = n - rng.step(500, 3000, 500);
    const mv = n * p;
    const ans = mv - cop;
    return numericBody({
      prompt: rich(`${m.firm} carries its output to the Trading Account at the market price, to see what the factory earns on its own. Find the profit on manufacture for the year ended ${yearEnd(y)}.`, [
        table(['Item', 'Figure'], [
          ['Factory cost', rupees(f)],
          [LB.wipOpen, rupees(o)],
          [LB.wipClose, rupees(c)],
          ['Units produced', units(n, m.unit)],
          ['Units sold', units(sold, m.unit)],
          ['Market price per unit', rupees(p)],
        ]),
      ]),
      conventions: [FY_END, AT_MARKET, 'There is no by-product or scrap.', WHOLE_ANSWER],
      hints: ['First find the cost of production.', 'All the units produced leave the Manufacturing Account, sold or not.'],
      working: [
        { title: 'Cost of production', text: `${rupees(f)} + ${rupees(o)} - ${rupees(c)} = ${rupees(cop)}` },
        { title: 'Market value of output', text: `${count(n)} × ${rupees(p)} = ${rupees(mv)}` },
        { title: 'Profit on manufacture', text: `${rupees(mv)} - ${rupees(cop)} = ${rupees(ans)}` },
      ],
      explanation: `The output is credited at ${rupees(mv)} against a cost of production of ${rupees(cop)}, so the Manufacturing Account shows a profit of ${rupees(ans)}, which goes to the Profit and Loss Account.`,
      answer: ans,
      errors: [
        err(mv - (f - o + c), 'Swapped opening and closing work-in-progress.', 'Opening work-in-progress is added and closing work-in-progress taken off.', true),
        err(mv - f, 'Ignored the work-in-progress.', 'The market value is set against the cost of production, not the factory cost.'),
        err(sold * p - cop, 'Valued only the units sold.', 'Every unit produced is transferred to the Trading Account.'),
        err(mv, 'Gave the market value of the output.', 'The profit is that value less the cost of production.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    return answerIs(q, get(rows, 'Units produced') * get(rows, 'Market price per unit') - get(rows, 'Factory cost') - get(rows, LB.wipOpen) + get(rows, LB.wipClose));
  },
};

export const gpAtMarketTemplate: Template<NumericQuestion> = {
  ...meta('A12.gross-profit-at-market-transfer', 'c8', 'numeric', 'complex', 3),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const n = rng.step(5000, 30000, 1000);
    const cop = n * rng.int(60, 300);
    const p = Math.ceil(((cop / n) * (1 + rng.int(8, 15) / 100)) / 5) * 5;
    const mv = n * p;
    const os = r100((cop * rng.int(4, 8)) / 100);
    let cs = r100((cop * rng.int(4, 8)) / 100);
    if (cs === os) cs += 2000;
    const sales = r100((mv * rng.int(112, 125)) / 100);
    const gp = sales + cs - os - mv;
    const pm = mv - cop;
    return numericBody({
      prompt: rich(`${m.firm} transfers its ${m.goods} to the Trading Account at the market price. Find the gross profit shown by the Trading Account for the year ended ${yearEnd(y)}.`, [
        table(['Item', 'Figure'], [
          ['Sales', rupees(sales)],
          ['Opening stock of finished goods at cost', rupees(os)],
          ['Closing stock of finished goods at cost', rupees(cs)],
          ['Cost of production', rupees(cop)],
          ['Units produced', units(n, m.unit)],
          ['Market price per unit', rupees(p)],
        ]),
      ]),
      conventions: [FY_END, AT_MARKET, WHOLE_ANSWER],
      hints: ['The Trading Account is charged with the transfer value, not with the cost.', 'The profit on manufacture stays in the Manufacturing Account.'],
      working: [
        { title: 'Transfer value', text: `${count(n)} × ${rupees(p)} = ${rupees(mv)}` },
        { title: 'Gross profit', text: `${rupees(sales)} + ${rupees(cs)} - ${rupees(os)} - ${rupees(mv)} = ${rupees(gp)}` },
        { title: 'Check', text: `Profit on manufacture ${rupees(pm)} + gross profit ${rupees(gp)} = ${rupees(pm + gp)}, the gross profit had the goods gone across at cost.` },
      ],
      explanation: `The Trading Account is charged ${rupees(mv)}, so it shows ${rupees(gp)}. The other ${rupees(pm)} of the profit appears as profit on manufacture.`,
      answer: gp,
      errors: [
        err(gp + pm, 'Charged the Trading Account at cost of production.', 'The transfer is at market price, so that is the figure the Trading Account bears.', true),
        err(gp - cs, 'Left out the closing stock of finished goods.', 'Finished goods in hand were not sold.'),
        err(gp + os, 'Left out the opening stock of finished goods.', 'It was available for sale in the year.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const costOfSales = get(rows, 'Opening stock of finished goods at cost') + get(rows, 'Units produced') * get(rows, 'Market price per unit') - get(rows, 'Closing stock of finished goods at cost');
    return answerIs(q, get(rows, 'Sales') - costOfSales);
  },
};

// ---------------------------------------------------------------- c9: correcting a draft

export const correctedCostTemplate: Template<NumericQuestion> = {
  ...meta('A12.corrected-cost-of-production', 'c9', 'numeric', 'complex', 4),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const draft = rng.step(1500000, 5000000, 10000);
    const commission = rng.step(20000, 90000, 1000);
    const owed = rng.step(10000, 60000, 1000);
    const wipTaken = rng.step(80000, 300000, 1000);
    const wipGap = rng.step(11000, 70000, 1000);
    const wipRight = wipTaken + wipGap;
    const credit = rng.step(5000, 50000, 500);
    const ans = draft - commission + owed - wipGap - credit;
    const creditLine = m.scrap ? `sale of ${m.byProduct}, ${rupees(credit)},` : `${m.byProduct}, at a net realisable value of ${rupees(credit)},`;
    return numericBody({
      prompt: rich(
        `A draft Manufacturing Account of ${m.firm} for the year ended ${yearEnd(y)} shows a cost of production of ${rupees(draft)}. On review it is found that:\n1. commission of ${rupees(commission)} to salesmen was debited to this account;\n2. factory wages of ${rupees(owed)} for March are outstanding and were not recorded;\n3. closing work-in-progress was taken at ${rupees(wipTaken)}; the correct figure is ${rupees(wipRight)};\n4. ${creditLine} was credited to the Profit and Loss Account, not to this account.\nFind the corrected cost of production.`,
      ),
      conventions: [FY_END, creditConvention(m), 'Every other figure in the draft is correct.', WHOLE_ANSWER],
      hints: ['Ask of each item whether it raises or lowers the cost of the factory.', 'Closing work-in-progress and the credit in item 4 are on the credit side.'],
      working: [
        { title: 'Add', text: `Outstanding wages ${rupees(owed)}` },
        { title: 'Take out', text: `${rupees(commission)} + (${rupees(wipRight)} - ${rupees(wipTaken)}) + ${rupees(credit)} = ${rupees(commission + wipGap + credit)}` },
        { title: 'Corrected cost', text: `${rupees(draft)} + ${rupees(owed)} - ${rupees(commission + wipGap + credit)} = ${rupees(ans)}` },
      ],
      explanation: `Commission to salesmen is a selling expense, the outstanding wages are a cost of the year, and a larger closing work-in-progress and the credit moved in both lower the cost. The cost of production becomes ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(ans + 2 * wipGap, 'Added the increase in closing work-in-progress.', 'Closing work-in-progress is a credit, so a larger figure lowers the cost of production.', true),
        err(ans - owed, 'Left out the outstanding wages.', 'Wages of the year are charged whether or not they have been paid.'),
        err(ans + commission, 'Kept the commission.', 'Commission to salesmen is a selling expense.'),
        err(ans + credit, 'Made no change for item 4.', 'The credit belongs in the Manufacturing Account, which reduces the cost of production.'),
        err(ans + 2 * credit, 'Added the amount in item 4.', 'It is a credit, so it reduces the cost of production.'),
      ],
    });
  },
  verify(q) {
    const nums = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((x) => readAmount(x[1]));
    const [draft, commission, owed, taken, right, credit] = nums as [number, number, number, number, number, number];
    return nums.length === 6 && answerIs(q, draft + owed - commission - (right - taken) - credit);
  },
};

export const numericTemplates: Template[] = [
  rawConsumedTemplate,
  rawFromCreditorsTemplate,
  primeCostTemplate,
  unitRateCostTemplate,
  factoryCostTemplate,
  apportionedChargeTemplate,
  costOfProductionTemplate,
  costPerUnitTemplate,
  closingFinishedStockTemplate,
  grossProfitTemplate,
  profitOnManufactureTemplate,
  gpAtMarketTemplate,
  correctedCostTemplate,
];
