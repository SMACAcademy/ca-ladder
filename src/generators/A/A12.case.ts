/**
 * The A12 case model: one manufacturer's trial balance and adjustments, the four statements worked out
 * from it, the printed tables, and a reader that turns the printed tables back into a case. `verify`
 * rebuilds the statements from what the learner sees, and `profitByNominals` reaches the net profit
 * by a second route (all nominal credits less all nominal debits) so a slip in the statements shows up.
 */
import { table } from '@/content/rich';
import type { FormatRow, Table } from '@/content/types';
import type { Rng } from '../rng';
import { BY_PRODUCT_CREDIT, FY_END, SCRAP_CREDIT, near, pickMaker, pickYear, readAmount, roundToUnit, rupees, sumOf, yearEnd, type Maker } from './A12.shared';

export interface CaseData {
  scrap: boolean;
  plant: number;
  furniture: number;
  osRaw: number;
  wipOpen: number;
  osFinished: number;
  purchases: number;
  returns: number;
  wages: number;
  carriage: number;
  royalty: number;
  rent: number;
  repairs: number;
  insurance: number;
  sales: number;
  salesReturns: number;
  subsidiary: number;
  salaries: number;
  carriageOut: number;
  general: number;
  debtors: number;
  creditors: number;
  bank: number;
  drawings: number;
  capital: number;
  csRaw: number;
  wipClose: number;
  csFinished: number;
  outWages: number;
  outSalaries: number;
  /** Factory share of the rent as a fraction. */
  rentN: number;
  rentD: number;
  plantRate: number;
  furnitureRate: number;
  provisionRate: number;
}

export interface Case extends CaseData {
  maker: Maker;
  y: number;
}

/** Labels of the statements; those shared with the trader's accounts keep their names. */
export const S = {
  raw: 'To Raw Materials Consumed',
  wages: 'To Direct Wages',
  carriage: 'To Carriage on Purchases',
  royalty: 'To Royalty',
  rentF: 'To Factory Rent',
  repairs: 'To Repairs to Plant',
  insurance: 'To Insurance of Factory',
  depPlant: 'To Depreciation on Plant and Machinery',
  wipOpen: 'To Opening Work-in-Progress',
  wipClose: 'By Closing Work-in-Progress',
  byProduct: 'By By-products at Net Realisable Value',
  scrap: 'By Sale of Scrap',
  cop: 'By Cost of Production transferred to Trading A/c',
  osFinished: 'To Opening Stock of Finished Goods',
  copIn: 'To Cost of Production',
  gpCd: 'To Gross Profit c/d',
  sales: 'By Sales less Returns',
  csFinished: 'By Closing Stock of Finished Goods',
  gpBd: 'By Gross Profit b/d',
  salaries: 'To Salaries',
  rentO: 'To Office Rent',
  carriageOut: 'To Carriage Outwards',
  general: 'To General Expenses',
  depFurniture: 'To Depreciation on Furniture and Fittings',
  provision: 'To Bad Debts and Provision',
  np: 'To Net Profit transferred to Capital',
  capital: 'Capital',
  creditors: 'Sundry Creditors',
  outWages: 'Outstanding Wages',
  outSalaries: 'Outstanding Salaries',
  plant: 'Plant and Machinery',
  furniture: 'Furniture and Fittings',
  stockRaw: 'Closing Stock of Raw Materials',
  stockWip: 'Closing Work-in-Progress',
  stockFinished: 'Closing Stock of Finished Goods',
  debtors: 'Sundry Debtors less Provision',
  bank: 'Cash at Bank',
} as const;

export const left = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [n, null], given } : { label, cells: [n, null] });
export const right = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [null, n], given } : { label, cells: [null, n] });
export const totalRow = (n: number): FormatRow => ({ label: 'Total', cells: [n, n], subtotal: true });

export interface Statements {
  raw: number;
  prime: number;
  factory: number;
  cop: number;
  gp: number;
  np: number;
  closingCapital: number;
  total: number;
  wagesCharged: number;
  rentF: number;
  rentO: number;
  depPlant: number;
  depFurniture: number;
  provision: number;
  manufacturing: FormatRow[];
  trading: FormatRow[];
  pl: FormatRow[];
  bs: FormatRow[];
}

export function statementsOf(c: CaseData): Statements {
  const raw = c.osRaw + c.purchases - c.returns - c.csRaw;
  const wagesCharged = c.wages + c.outWages;
  const prime = raw + wagesCharged + c.carriage + c.royalty;
  const rentF = (c.rent * c.rentN) / c.rentD;
  const rentO = c.rent - rentF;
  const depPlant = (c.plant * c.plantRate) / 100;
  const depFurniture = (c.furniture * c.furnitureRate) / 100;
  const provision = (c.debtors * c.provisionRate) / 100;
  const factory = prime + rentF + c.repairs + c.insurance + depPlant;
  const cop = factory + c.wipOpen - c.wipClose - c.subsidiary;
  const manufacturing = [
    left(S.raw, raw),
    left(S.wages, wagesCharged),
    left(S.carriage, c.carriage, true),
    left(S.royalty, c.royalty, true),
    left(S.rentF, rentF),
    left(S.repairs, c.repairs, true),
    left(S.insurance, c.insurance, true),
    left(S.depPlant, depPlant),
    left(S.wipOpen, c.wipOpen, true),
    right(S.wipClose, c.wipClose),
    right(c.scrap ? S.scrap : S.byProduct, c.subsidiary),
    right(S.cop, cop),
    totalRow(factory + c.wipOpen),
  ];
  const netSales = c.sales - c.salesReturns;
  const gp = netSales + c.csFinished - c.osFinished - cop;
  const trading = [
    left(S.osFinished, c.osFinished, true),
    left(S.copIn, cop),
    left(S.gpCd, gp),
    right(S.sales, netSales),
    right(S.csFinished, c.csFinished),
    totalRow(netSales + c.csFinished),
  ];
  const salaries = c.salaries + c.outSalaries;
  const np = gp - salaries - rentO - c.carriageOut - c.general - depFurniture - provision;
  const pl = [
    left(S.salaries, salaries),
    left(S.rentO, rentO),
    left(S.carriageOut, c.carriageOut, true),
    left(S.general, c.general, true),
    left(S.depFurniture, depFurniture),
    left(S.provision, provision),
    left(S.np, np),
    right(S.gpBd, gp),
    totalRow(gp),
  ];
  const closingCapital = c.capital + np - c.drawings;
  const total = closingCapital + c.creditors + c.outWages + c.outSalaries;
  const bs = [
    left(S.capital, closingCapital),
    left(S.creditors, c.creditors, true),
    left(S.outWages, c.outWages),
    left(S.outSalaries, c.outSalaries),
    right(S.plant, c.plant - depPlant),
    right(S.furniture, c.furniture - depFurniture),
    right(S.stockRaw, c.csRaw),
    right(S.stockWip, c.wipClose),
    right(S.stockFinished, c.csFinished),
    right(S.debtors, c.debtors - provision),
    right(S.bank, c.bank, true),
    totalRow(total),
  ];
  return { raw, prime, factory, cop, gp, np, closingCapital, total, wagesCharged, rentF, rentO, depPlant, depFurniture, provision, manufacturing, trading, pl, bs };
}

/** The net profit as all nominal credits less all nominal debits, with the closing stocks as credits. */
export function profitByNominals(c: CaseData): number {
  const credits = c.sales + c.returns + c.subsidiary + c.csRaw + c.wipClose + c.csFinished;
  const debits =
    c.salesReturns + c.osRaw + c.wipOpen + c.osFinished + c.purchases + c.wages + c.outWages + c.carriage + c.royalty + c.rent + c.repairs + c.insurance + c.salaries + c.outSalaries + c.carriageOut + c.general;
  return credits - debits - (c.plant * c.plantRate) / 100 - (c.furniture * c.furnitureRate) / 100 - (c.debtors * c.provisionRate) / 100;
}

// ---------------------------------------------------------------- building a case

export function buildCase(rng: Rng): Case | null {
  const maker = pickMaker(rng);
  const y = pickYear(rng);
  const b = rng.step(600000, 1800000, 10000);
  // A small uneven part keeps two rows of the trial balance from showing the same figure.
  const pct = (lo: number, hi: number) => roundToUnit((b * rng.int(lo, hi)) / 100, 500) + rng.step(100, 2900, 100);
  const [rentN, rentD] = rng.pick([[3, 4], [4, 5], [2, 3], [7, 10]] as const);
  const d: Omit<CaseData, 'capital'> = {
    scrap: maker.scrap,
    plant: roundToUnit((b * rng.int(50, 110)) / 100, 20000),
    furniture: roundToUnit((b * rng.int(8, 15)) / 100, 10000),
    osRaw: pct(10, 18),
    wipOpen: pct(4, 9),
    osFinished: pct(8, 14),
    purchases: b,
    returns: pct(1, 3),
    wages: pct(25, 38),
    carriage: pct(1, 3),
    royalty: pct(2, 5),
    rent: rentD * rng.step(4000, 30000, 1000),
    repairs: pct(2, 5),
    insurance: pct(1, 2),
    sales: roundToUnit(b * (rng.int(190, 240) / 100), 10000),
    salesReturns: pct(1, 3),
    subsidiary: pct(1, 3),
    salaries: pct(8, 12),
    carriageOut: pct(1, 3),
    general: pct(2, 4),
    debtors: roundToUnit((b * rng.int(15, 30)) / 100, 10000),
    creditors: pct(10, 20),
    bank: pct(5, 15),
    drawings: pct(5, 10),
    csRaw: pct(10, 18),
    wipClose: pct(4, 9),
    csFinished: pct(8, 14),
    outWages: pct(1, 3),
    outSalaries: pct(1, 2),
    rentN,
    rentD,
    plantRate: rng.pick([10, 15]),
    furnitureRate: rng.pick([5, 10]),
    provisionRate: rng.pick([2, 5]),
  };
  // Capital balances the trial balance.
  const dr =
    d.plant + d.furniture + d.osRaw + d.wipOpen + d.osFinished + d.purchases + d.wages + d.carriage + d.royalty + d.rent + d.repairs + d.insurance + d.salesReturns + d.salaries + d.carriageOut + d.general + d.debtors + d.bank + d.drawings;
  const cr = d.returns + d.sales + d.subsidiary + d.creditors;
  const capital = dr - cr;
  if (capital < 200000) return null;
  const c: Case = { ...d, capital, maker, y };
  const s = statementsOf(c);
  if (s.gp <= 0 || s.np <= 0 || d.wipOpen === d.wipClose || d.csRaw === d.osRaw) return null;
  return c;
}

// ---------------------------------------------------------------- printed tables

const SUBSIDIARY_SCRAP = 'Sale of Scrap';
const SUBSIDIARY_BY = 'Sale of By-product';

const TB_MAP: [keyof CaseData | 'sub', string, 'dr' | 'cr'][] = [
  ['capital', 'Capital', 'cr'],
  ['drawings', 'Drawings', 'dr'],
  ['plant', 'Plant and Machinery', 'dr'],
  ['furniture', 'Furniture and Fittings', 'dr'],
  ['osRaw', 'Stock of Raw Materials, 1 April', 'dr'],
  ['wipOpen', 'Work-in-Progress, 1 April', 'dr'],
  ['osFinished', 'Stock of Finished Goods, 1 April', 'dr'],
  ['purchases', 'Purchases of Raw Materials', 'dr'],
  ['returns', 'Purchases Returns', 'cr'],
  ['wages', 'Direct Wages', 'dr'],
  ['carriage', 'Carriage on Purchases', 'dr'],
  ['royalty', 'Royalty on Units Produced', 'dr'],
  ['rent', 'Rent', 'dr'],
  ['repairs', 'Repairs to Plant', 'dr'],
  ['insurance', 'Insurance of Factory', 'dr'],
  ['sales', 'Sales', 'cr'],
  ['salesReturns', 'Sales Returns', 'dr'],
  ['sub', '', 'cr'],
  ['salaries', 'Salaries', 'dr'],
  ['carriageOut', 'Carriage Outwards', 'dr'],
  ['general', 'General Expenses', 'dr'],
  ['debtors', 'Sundry Debtors', 'dr'],
  ['creditors', 'Sundry Creditors', 'cr'],
  ['bank', 'Cash at Bank', 'dr'],
];

export function tbTable(c: Case): Table {
  const rows = TB_MAP.map(([k, label, side]) => {
    const name = k === 'sub' ? (c.scrap ? SUBSIDIARY_SCRAP : SUBSIDIARY_BY) : label;
    const n = k === 'sub' ? c.subsidiary : (c[k] as number);
    return [name, side === 'dr' ? rupees(n) : '—', side === 'cr' ? rupees(n) : '—'];
  });
  const dr = sumOf(rows.map((r) => (r[1] === '—' ? 0 : readAmount(r[1]))));
  return table(['Particulars', 'Dr ₹', 'Cr ₹'], [...rows, ['Total', rupees(dr), rupees(dr)]], `Trial balance on ${yearEnd(c.y)}`);
}

export function adjustmentsTable(c: Case): Table {
  const lines = [
    `Closing stocks: raw materials ${rupees(c.csRaw)}, work-in-progress ${rupees(c.wipClose)}, finished goods ${rupees(c.csFinished)}.`,
    `Direct wages of ${rupees(c.outWages)} and salaries of ${rupees(c.outSalaries)} are outstanding.`,
    `Rent is shared ${c.rentN}/${c.rentD} to the factory and the rest to the office.`,
    `Charge depreciation on Plant and Machinery at ${c.plantRate}% and on Furniture and Fittings at ${c.furnitureRate}%.`,
    `Make a provision for doubtful debts of ${c.provisionRate}% on Sundry Debtors.`,
  ];
  return table(['No.', 'Adjustment'], lines.map((l, i) => [String(i + 1), l]));
}

export const caseConventions = (c: { scrap: boolean }): string[] => [
  FY_END,
  c.scrap ? SCRAP_CREDIT : `${BY_PRODUCT_CREDIT} The sale figure in the trial balance is that value.`,
  'Plant and Machinery is used only in the factory, and Furniture and Fittings only in the office. Depreciation is charged for the full year.',
  'Direct wages are the wages of the factory, salaries those of the office, and repairs, insurance and royalty all relate to the factory.',
  'Finished goods are transferred to the Trading Account at cost of production.',
];

/** Rebuild the case from the printed tables alone; null when a figure cannot be read. */
export function caseFromTables(tables: Table[] | undefined): CaseData | null {
  const tb = tables?.[0]?.rows;
  const adj = tables?.[1]?.rows;
  if (!tb || !adj) return null;
  const amount = (label: string) => {
    const r = tb.find((x) => x[0] === label);
    if (!r) return NaN;
    return readAmount(r[1] === '—' ? r[2] : r[1]);
  };
  const out: Record<string, number | boolean> = {};
  for (const [k, label] of TB_MAP) if (k !== 'sub') out[k] = amount(label);
  const scrap = tb.some((r) => r[0] === SUBSIDIARY_SCRAP);
  const sub = amount(scrap ? SUBSIDIARY_SCRAP : SUBSIDIARY_BY);
  const text = adj.map((r) => r[1]).join(' ');
  const n = (re: RegExp) => {
    const hit = re.exec(text);
    return hit ? Number((hit[1] ?? '').replace(/,/g, '')) : NaN;
  };
  const share = /shared (\d+)\/(\d+) to the factory/.exec(text);
  const data = {
    ...(out as unknown as CaseData),
    scrap,
    subsidiary: sub,
    csRaw: n(/raw materials ₹ ([\d,]+)/),
    wipClose: n(/work-in-progress ₹ ([\d,]+)/),
    csFinished: n(/finished goods ₹ ([\d,]+)/),
    outWages: n(/Direct wages of ₹ ([\d,]+)/),
    outSalaries: n(/salaries of ₹ ([\d,]+)/),
    rentN: Number(share?.[1]),
    rentD: Number(share?.[2]),
    plantRate: n(/Plant and Machinery at (\d+)%/),
    furnitureRate: n(/Furniture and Fittings at (\d+)%/),
    provisionRate: n(/debts of (\d+)%/),
  };
  return Object.values(data).some((v) => typeof v === 'number' && !Number.isFinite(v)) ? null : data;
}

export const agrees = (c: CaseData, s: Statements) => near(profitByNominals(c), s.np) && near(s.closingCapital + c.creditors + c.outWages + c.outSalaries, sumOf(s.bs.filter((r) => !r.subtotal).map((r) => r.cells[1] ?? 0)));

export { yearEnd };
