/**
 * Examiner probe for A12. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions) with plain arithmetic written here, for seeds 50 to 349 of every template; no
 * call is made into the A12 helpers. Each wrong figure is recomputed from its named mistake. Each test
 * records the branches a template took (scrap or by-product, wording, verdict, valuation) and fails if
 * one never appears.
 */
import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A12';

const SEEDS = Array.from({ length: 300 }, (_, i) => 50 + i);
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(`A12.${id}`);
  const t = templates.find((x) => x.id === `A12.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rows = (q: Question, t = 0) => q.prompt.tables?.[t]?.rows ?? [];
/** Amount on the row labelled `label`, 0 when the row is absent. */
const tv = (q: Question, label: string, t = 0, col = 1) => {
  const r = rows(q, t).find((x) => x[0] === label);
  return r === undefined ? 0 : num(r[col]);
};
const has = (q: Question, label: string, t = 0) => rows(q, t).some((x) => x[0] === label);
const after = (s: string, before: string) => {
  const at = s.indexOf(before);
  if (at < 0) throw new Error(`no '${before}' in ${s}`);
  return num(/₹ ([\d,]+)/.exec(s.slice(at))?.[1]);
};
const hasConvention = (q: Question, text: string) => q.conventions.some((c) => c.includes(text));

function seen(branches: Set<string>, expected: string[], id: string) {
  for (const b of expected) expect(branches.has(b), `${id}: branch ${b} never seen`).toBe(true);
}

function checkSlips(q: NumericQuestion, slips: [RegExp, number][], label: string) {
  expect(q.errors.some((e) => e.key === true), `${label}: key`).toBe(true);
  for (const e of q.errors) {
    const s = slips.find(([re]) => re.test(e.mistake));
    expect(s, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(e.value, `${label}: '${e.mistake}'`).toBe(s?.[1]);
    expect(e.value, `${label}: '${e.mistake}' equals the answer`).not.toBe(q.answer);
  }
}

const optText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answerText = (q: McqQuestion) => optText(q, q.answer);
const toAmount = (q: McqQuestion, id: string) => num(optText(q, id));

const cell = (q: FormatQuestion, label: string, c: number) => q.answer.find((r) => r.label === label)?.cells[c] ?? null;

// Reading the cost tables printed by the numeric and format templates.
const RAW = (q: Question) => tv(q, 'Opening stock of raw materials') + tv(q, 'Purchases of raw materials') - tv(q, 'Returns of raw materials to suppliers') - tv(q, 'Closing stock of raw materials');
const DIRECT = (q: Question) => tv(q, 'Carriage on purchases') + tv(q, 'Royalty based on units produced');
const OVERHEADS = (q: Question) =>
  ['Wages for factory maintenance', 'Stores and lubricants for repairs', 'Factory rent', 'Insurance of factory shed', 'Repairs to plant', 'Depreciation of plant'].reduce((s, l) => s + tv(q, l), 0);
const CREDIT = (q: Question) => tv(q, 'Sale of scrap') + tv(q, 'By-product at net realisable value');

/** A full trial balance case worked from the printed table and adjustments. */
function workCase(q: Question) {
  const a = (l: string) => tv(q, l, 0, 1);
  const c = (l: string) => tv(q, l, 0, 2);
  const adj = (rows(q, 1).map((r) => r[1]) as string[]).join(' ');
  const closingRaw = after(adj, 'raw materials ');
  const closingWip = after(adj, 'work-in-progress ');
  const closingFg = after(adj, 'finished goods ');
  const owedWages = after(adj, 'Direct wages of ');
  const owedSalaries = after(adj, 'salaries of ');
  const share = /Rent is shared (\d+)\/(\d+) to the factory/.exec(adj);
  const dep = /Plant and Machinery at (\d+)% and on Furniture and Fittings at (\d+)%/.exec(adj);
  const prov = /doubtful debts of (\d+)%/.exec(adj);
  if (!share || !dep || !prov) throw new Error(adj);
  const scrap = has(q, 'Sale of Scrap');
  const credit = c('Sale of Scrap') + c('Sale of By-product');
  const rawConsumed = a('Stock of Raw Materials, 1 April') + a('Purchases of Raw Materials') - c('Purchases Returns') - closingRaw;
  const wages = a('Direct Wages') + owedWages;
  const factoryRent = (a('Rent') * Number(share[1])) / Number(share[2]);
  const depPlant = (a('Plant and Machinery') * Number(dep[1])) / 100;
  const depFurn = (a('Furniture and Fittings') * Number(dep[2])) / 100;
  const debit = rawConsumed + wages + a('Carriage on Purchases') + a('Royalty on Units Produced') + factoryRent + a('Repairs to Plant') + a('Insurance of Factory') + depPlant + a('Work-in-Progress, 1 April');
  const production = debit - closingWip - credit;
  const netSales = c('Sales') - a('Sales Returns');
  const gp = netSales + closingFg - a('Stock of Finished Goods, 1 April') - production;
  const salaries = a('Salaries') + owedSalaries;
  const officeRent = a('Rent') - factoryRent;
  const provision = (a('Sundry Debtors') * Number(prov[1])) / 100;
  const np = gp - salaries - officeRent - a('Carriage Outwards') - a('General Expenses') - depFurn - provision;
  const capital = c('Capital') - a('Drawings') + np;
  const total = rows(q, 0).find((r) => r[0] === 'Total') as string[];
  const lines = rows(q, 0).filter((r) => r[0] !== 'Total');
  return {
    scrap, credit, rawConsumed, wages, factoryRent, depPlant, depFurn, debit, production, netSales, gp, salaries, officeRent, provision, np, capital, closingRaw, closingWip, closingFg, owedWages, owedSalaries,
    drSum: lines.reduce((s, r) => s + (num(r[1]) || 0), 0),
    crSum: lines.reduce((s, r) => s + (num(r[2]) || 0), 0),
    drTotal: num(total[1]),
    crTotal: num(total[2]),
    a,
    c,
  };
}

describe('A12 probe: numeric, from the printed table', () => {
  it('raw-materials-consumed', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('raw-materials-consumed', s);
      const raw = RAW(q);
      expect(q.answer).toBe(raw);
      checkSlips(q, [
        [/closing stock/, raw + tv(q, 'Closing stock of raw materials')],
        [/returns/, raw + tv(q, 'Returns of raw materials to suppliers')],
        [/opening stock/, raw - tv(q, 'Opening stock of raw materials')],
        [/net purchases/, tv(q, 'Purchases of raw materials') - tv(q, 'Returns of raw materials to suppliers')],
      ], `seed ${s}`);
    }
  });

  it('raw-materials-from-creditors', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('raw-materials-from-creditors', s);
      const open = tv(q, 'Creditors for raw materials on 1 April');
      const close = tv(q, 'Creditors for raw materials on 31 March');
      const paid = tv(q, 'Paid to creditors during the year');
      const os = tv(q, 'Opening stock of raw materials');
      const cs = tv(q, 'Closing stock of raw materials');
      const pur = paid + close - open;
      expect(q.answer).toBe(os + pur - cs);
      checkSlips(q, [
        [/cash paid/, os + paid - cs],
        [/Swapped/, os + paid + open - close - cs],
        [/Stopped at purchases/, pur],
        [/closing stock/, os + pur],
      ], `seed ${s}`);
    }
  });

  it('prime-cost states royalty as direct', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('prime-cost', s);
      const base = tv(q, 'Raw materials consumed') + tv(q, 'Direct wages');
      const prime = base + DIRECT(q);
      expect(q.answer).toBe(prime);
      expect(hasConvention(q, 'Royalty or hire based on units produced is treated as a direct expense')).toBe(true);
      expect(hasConvention(q, 'Carriage on purchases')).toBe(true);
      checkSlips(q, [
        [/overheads/, prime + tv(q, 'Factory rent') + tv(q, 'Depreciation of plant')],
        [/Left out the royalty/, prime - tv(q, 'Royalty based on units produced')],
        [/office salaries/, prime + tv(q, 'Office salaries')],
        [/every direct expense/, base],
      ], `seed ${s}`);
    }
  });

  it('unit-rate-prime-cost', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('unit-rate-prime-cost', s);
      const n = tv(q, 'Units produced');
      const sold = tv(q, 'Units sold');
      const wip = tv(q, 'Units in closing work-in-progress');
      const mat = tv(q, 'Materials per unit');
      const wage = tv(q, 'Wages per unit produced');
      const roy = tv(q, 'Royalty per unit produced');
      const prime = (n + wip) * mat + n * wage + n * roy;
      expect(q.answer).toBe(prime);
      checkSlips(q, [
        [/Left out the materials/, n * (mat + wage + roy)],
        [/Charged wages/, prime + wip * wage],
        [/units sold/, (n + wip) * mat + n * wage + sold * roy],
        [/Left out the royalty/, prime - n * roy],
      ], `seed ${s}`);
    }
  });

  it('factory-cost', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('factory-cost', s);
      const prime = tv(q, 'Raw materials consumed') + tv(q, 'Direct wages') + DIRECT(q);
      const fac = prime + OVERHEADS(q);
      expect(q.answer).toBe(fac);
      expect(hasConvention(q, 'before work-in-progress')).toBe(true);
      checkSlips(q, [
        [/work-in-progress/, fac + tv(q, 'Opening work-in-progress') - tv(q, 'Closing work-in-progress')],
        [/only indirect expenses/, fac - tv(q, 'Wages for factory maintenance') - tv(q, 'Stores and lubricants for repairs')],
        [/office rent/, fac + tv(q, 'Office rent')],
        [/Stopped at prime cost/, prime],
      ], `seed ${s}`);
    }
  });

  it('apportioned-factory-charge', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('apportioned-factory-charge', s);
      const t = q.prompt.text;
      const areas = /occupies ([\d,]+) square metres and the office ([\d,]+)/.exec(t) as RegExpExecArray;
      const time = /spends (\d)\/(\d)/.exec(t) as RegExpExecArray;
      const f = num(areas[1]);
      const o = num(areas[2]);
      const rent = tv(q, 'Rent of premises');
      const pay = tv(q, 'Manager’s salary');
      const rentF = (rent * f) / (f + o);
      const payF = (pay * Number(time[1])) / Number(time[2]);
      expect(q.answer).toBe(rentF + payF);
      checkSlips(q, [
        [/in full/, rent + pay],
        [/office share/, rent + pay - rentF - payF],
        [/Shared the rent/, rentF + pay],
        [/Shared the salary/, rent + payF],
      ], `seed ${s}`);
    }
  });

  it('cost-of-production', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('cost-of-production', s);
      const fac = RAW(q) + tv(q, 'Direct wages') + DIRECT(q) + OVERHEADS(q);
      const open = tv(q, 'Opening work-in-progress');
      const close = tv(q, 'Closing work-in-progress');
      const cr = CREDIT(q);
      const cop = fac + open - close - cr;
      expect(q.answer).toBe(cop);
      branch.add(has(q, 'Sale of scrap') ? 'scrap' : 'by-product');
      expect(hasConvention(q, has(q, 'Sale of scrap') ? 'Sale of scrap is credited' : 'The by-product here is')).toBe(true);
      checkSlips(q, [
        [/Swapped/, fac + close - open - cr],
        [/Did not deduct/, cop + cr],
        [/Ignored/, fac - cr],
        [/office salaries/, cop + tv(q, 'Office salaries')],
      ], `seed ${s}`);
    }
    seen(branch, ['scrap', 'by-product'], 'cost-of-production');
  });

  it('cost-per-unit, no doubled unit in the wording', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('cost-per-unit', s);
      const n = num(/finished ([\d,]+)/.exec(q.prompt.text)?.[1]);
      expect(q.prompt.text).not.toMatch(/(\w+) of \w+ \1 in the year/);
      const prime = tv(q, 'Raw materials consumed') + tv(q, 'Direct wages');
      const fac = prime + tv(q, 'Factory rent') + tv(q, 'Depreciation of plant');
      const open = tv(q, 'Opening work-in-progress');
      const close = tv(q, 'Closing work-in-progress');
      const cr = CREDIT(q);
      const cop = fac + open - close - cr;
      expect(q.answer).toBe(cop / n);
      checkSlips(q, [
        [/prime cost/, prime / n],
        [/factory cost/, fac / n],
        [/Did not deduct/, (cop + cr) / n],
        [/Swapped/, (fac + close - open - cr) / n],
      ], `seed ${s}`);
    }
  });

  it('closing-finished-stock', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('closing-finished-stock', s);
      const openU = num(rows(q).find((r) => r[0]?.includes('(units)') && r[0].startsWith('Opening'))?.[1]);
      const openV = tv(q, 'Opening stock of finished goods (value)');
      const madeU = tv(q, 'Units produced in the year');
      const cop = tv(q, 'Cost of production of the year');
      const closeU = tv(q, 'Closing stock of finished goods (units)');
      const price = tv(q, 'Selling price per unit');
      const unit = cop / madeU;
      expect(closeU).toBeLessThanOrEqual(madeU);
      expect(price).toBeGreaterThan(unit);
      expect(q.answer).toBe(closeU * unit);
      checkSlips(q, [
        [/last year/, closeU * (openV / openU)],
        [/average/, (closeU * (openV + cop)) / (openU + madeU)],
        [/selling price/, closeU * price],
      ], `seed ${s}`);
    }
  });

  it('gross-profit-from-cost-of-production', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('gross-profit-from-cost-of-production', s);
      const sales = tv(q, 'Sales');
      const ret = tv(q, 'Sales returns');
      const os = tv(q, 'Opening stock of finished goods');
      const cs = tv(q, 'Closing stock of finished goods');
      const cop = tv(q, 'Cost of production');
      const gp = sales - ret + cs - os - cop;
      expect(q.answer).toBe(gp);
      checkSlips(q, [
        [/carriage outwards/, gp - tv(q, 'Carriage outwards')],
        [/closing stock/, gp - cs],
        [/opening stock/, gp + os],
        [/sales returns/, gp + ret],
      ], `seed ${s}`);
    }
  });

  it('profit-on-manufacture', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('profit-on-manufacture', s);
      const fac = tv(q, 'Factory cost');
      const open = tv(q, 'Opening work-in-progress');
      const close = tv(q, 'Closing work-in-progress');
      const made = tv(q, 'Units produced');
      const sold = tv(q, 'Units sold');
      const price = tv(q, 'Market price per unit');
      const cop = fac + open - close;
      const ans = made * price - cop;
      expect(q.answer).toBe(ans);
      expect(hasConvention(q, 'stocks of finished goods are shown at cost')).toBe(true);
      checkSlips(q, [
        [/Swapped/, made * price - (fac + close - open)],
        [/Ignored/, made * price - fac],
        [/only the units sold/, sold * price - cop],
        [/market value/, made * price],
      ], `seed ${s}`);
    }
  });

  it('gross-profit-at-market-transfer', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('gross-profit-at-market-transfer', s);
      const sales = tv(q, 'Sales');
      const os = tv(q, 'Opening stock of finished goods at cost');
      const cs = tv(q, 'Closing stock of finished goods at cost');
      const cop = tv(q, 'Cost of production');
      const transfer = tv(q, 'Units produced') * tv(q, 'Market price per unit');
      const gp = sales + cs - os - transfer;
      expect(q.answer).toBe(gp);
      checkSlips(q, [
        [/at cost of production/, sales + cs - os - cop],
        [/closing stock/, gp - cs],
        [/opening stock/, gp + os],
      ], `seed ${s}`);
    }
  });

  it('corrected-cost-of-production', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('corrected-cost-of-production', s);
      const t = q.prompt.text;
      const draft = after(t, 'cost of production of ');
      const comm = after(t, 'commission of ');
      const owed = after(t, 'factory wages of ');
      const taken = after(t, 'was taken at ');
      const right = after(t, 'correct figure is ');
      const credit = after(t, '4. ');
      const ans = draft - comm + owed - (right - taken) - credit;
      expect(right).toBeGreaterThan(taken);
      expect(q.answer).toBe(ans);
      branch.add(/4\. sale of/.test(t) ? 'scrap' : 'by-product');
      checkSlips(q, [
        [/increase in closing/, draft - comm + owed + (right - taken) - credit],
        [/outstanding wages/, ans - owed],
        [/commission/, ans + comm],
        [/no change/, ans + credit],
        [/Added the amount/, ans + 2 * credit],
      ], `seed ${s}`);
    }
    seen(branch, ['scrap', 'by-product'], 'corrected-cost-of-production');
  });
});

describe('A12 probe: formats and the case, from the printed table', () => {
  it('format-manufacturing balances to the worked cost of production', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('format-manufacturing', s);
      const raw = RAW(q);
      const debit = raw + tv(q, 'Direct wages') + DIRECT(q) + OVERHEADS(q) + tv(q, 'Opening work-in-progress');
      const cr = CREDIT(q);
      const cop = debit - tv(q, 'Closing work-in-progress') - cr;
      expect(cell(q, 'To Raw Materials Consumed', 0)).toBe(raw);
      expect(cell(q, 'By Cost of Production transferred to Trading A/c', 1)).toBe(cop);
      expect(cell(q, 'Total', 0)).toBe(debit);
      expect(cell(q, 'Total', 1)).toBe(debit);
      for (const r of q.answer) if (!r.given) expect(q.labels, r.label).toContain(r.label);
      branch.add(has(q, 'Sale of scrap') ? 'scrap' : 'by-product');
    }
    seen(branch, ['scrap', 'by-product'], 'format-manufacturing');
  });

  it('format-manufacturing-adjusted', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('format-manufacturing-adjusted', s);
      const w = workCase(q);
      expect(w.drSum).toBe(w.crSum);
      expect(w.drTotal).toBe(w.drSum);
      expect(w.crTotal).toBe(w.crSum);
      expect(cell(q, 'To Raw Materials Consumed', 0)).toBe(w.rawConsumed);
      expect(cell(q, 'To Direct Wages', 0)).toBe(w.wages);
      expect(cell(q, 'To Factory Rent', 0)).toBe(w.factoryRent);
      expect(cell(q, 'To Depreciation on Plant and Machinery', 0)).toBe(w.depPlant);
      expect(cell(q, 'By Cost of Production transferred to Trading A/c', 1)).toBe(w.production);
      expect(cell(q, 'Total', 1)).toBe(w.debit);
      branch.add(w.scrap ? 'scrap' : 'by-product');
    }
    seen(branch, ['scrap', 'by-product'], 'format-manufacturing-adjusted');
  });

  it('format-trading', () => {
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('format-trading', s);
      const net = tv(q, 'Sales') - tv(q, 'Sales returns');
      const cop = tv(q, 'Cost of production');
      const closing = (tv(q, 'Closing stock of finished goods (units)') * cop) / tv(q, 'Units produced');
      const gp = net + closing - tv(q, 'Opening stock of finished goods') - cop;
      expect(tv(q, 'Closing stock of finished goods (units)')).toBeLessThan(tv(q, 'Units produced'));
      expect(gp).toBeGreaterThan(0);
      expect(cell(q, 'By Sales less Returns', 1)).toBe(net);
      expect(cell(q, 'By Closing Stock of Finished Goods', 1)).toBe(closing);
      expect(cell(q, 'To Gross Profit c/d', 0)).toBe(gp);
      expect(cell(q, 'Total', 0)).toBe(net + closing);
    }
  });

  it('set-final-accounts: all four statements agree', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<SetQuestion>('set-final-accounts', s);
      const w = workCase(q);
      const [mf, tr, pl, bs] = q.items as [FormatQuestion, FormatQuestion, FormatQuestion, FormatQuestion];
      expect(q.items.map((i) => i.marks)).toEqual([5, 3, 4, 4]);
      expect(w.drSum).toBe(w.crSum);
      expect(cell(mf, 'By Cost of Production transferred to Trading A/c', 1)).toBe(w.production);
      expect(cell(tr, 'To Cost of Production', 0)).toBe(w.production);
      expect(cell(tr, 'By Closing Stock of Finished Goods', 1)).toBe(w.closingFg);
      expect(cell(tr, 'To Gross Profit c/d', 0)).toBe(w.gp);
      expect(cell(pl, 'By Gross Profit b/d', 1)).toBe(w.gp);
      expect(cell(pl, 'To Salaries', 0)).toBe(w.salaries);
      expect(cell(pl, 'To Office Rent', 0)).toBe(w.officeRent);
      expect(cell(pl, 'To Bad Debts and Provision', 0)).toBe(w.provision);
      expect(cell(pl, 'To Net Profit transferred to Capital', 0)).toBe(w.np);
      expect(cell(bs, 'Capital', 0)).toBe(w.capital);
      expect(cell(bs, 'Outstanding Wages', 0)).toBe(w.owedWages);
      expect(cell(bs, 'Outstanding Salaries', 0)).toBe(w.owedSalaries);
      expect(cell(bs, 'Plant and Machinery', 1)).toBe(w.a('Plant and Machinery') - w.depPlant);
      expect(cell(bs, 'Furniture and Fittings', 1)).toBe(w.a('Furniture and Fittings') - w.depFurn);
      expect(cell(bs, 'Closing Stock of Raw Materials', 1)).toBe(w.closingRaw);
      expect(cell(bs, 'Closing Work-in-Progress', 1)).toBe(w.closingWip);
      expect(cell(bs, 'Closing Stock of Finished Goods', 1)).toBe(w.closingFg);
      expect(cell(bs, 'Sundry Debtors less Provision', 1)).toBe(w.a('Sundry Debtors') - w.provision);
      const liabilities = w.capital + w.c('Sundry Creditors') + w.owedWages + w.owedSalaries;
      const assets = w.a('Plant and Machinery') - w.depPlant + w.a('Furniture and Fittings') - w.depFurn + w.closingRaw + w.closingWip + w.closingFg + w.a('Sundry Debtors') - w.provision + w.a('Cash at Bank');
      expect(liabilities).toBe(assets);
      expect(cell(bs, 'Total', 0)).toBe(liabilities);
      expect(cell(bs, 'Total', 1)).toBe(assets);
      for (const item of [mf, tr, pl, bs]) for (const r of item.answer) if (!r.given) expect(item.labels, r.label).toContain(r.label);
      branch.add(w.scrap ? 'scrap' : 'by-product');
    }
    seen(branch, ['scrap', 'by-product'], 'set-final-accounts');
  });

  it('net-profit-of-manufacturer', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('net-profit-of-manufacturer', s);
      const w = workCase(q);
      expect(q.answer).toBe(w.np);
      expect(w.np).toBeGreaterThan(0);
      checkSlips(q, [
        [/closing work-in-progress/, w.np - w.closingWip],
        [/outstanding wages/, w.np + w.owedWages],
        [/opening work-in-progress/, w.np + w.a('Work-in-Progress, 1 April')],
        [/depreciation of plant/, w.np + w.depPlant],
        [/provision/, w.np + w.provision],
      ], `seed ${s}`);
    }
  });
});

describe('A12 probe: objective items', () => {
  const tfVerdict = (id: string, table: [RegExp, boolean][], minBranches: number) => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<TfQuestion>(id, s);
      const hit = table.find(([re]) => re.test(q.prompt.text));
      expect(hit, q.prompt.text).toBeDefined();
      expect(q.answer, q.prompt.text).toBe(hit?.[1]);
      expect(q.errors[0]?.value).toBe(!q.answer);
      branch.add(String(hit?.[0]));
    }
    expect(branch.size).toBeGreaterThanOrEqual(minBranches);
  };

  it('tf verdicts, every statement both ways', () => {
    tfVerdict('tf-manufacturing-account-purpose', [
      [/is to find the cost/, true], [/is to find the gross profit/, false],
      [/^[\s\S]*Where a manufacturer prepares/, true], [/only buys and resells/, false],
      [/makes the Manufacturing Account show/, true], [/leaves the Manufacturing Account with no/, false],
      [/helps to reconcile/, true], [/cannot be used to compare/, false],
      [/items of a Manufacturing Account are shown/, true], [/every manufacturing company/, false],
    ], 10);
    tfVerdict('tf-direct-or-overhead', [
      [/unit produced is a direct/, true], [/unit produced is a factory overhead/, false],
      [/shed is an indirect/, true], [/shed is a direct/, false],
      [/are all part of the factory overheads/, true], [/direct wages are part of/, false],
      [/machines are indirect/, true], [/machines are direct/, false],
    ], 8);
    tfVerdict('tf-by-products', [
      [/A value can be placed/, true], [/given no value/, false],
      [/is credited to the Manufacturing Account/, true], [/is debited to the Manufacturing Account/, false],
      [/No additional expenses/, true], [/A separate process/, false],
    ], 6);
  });

  it('tf-work-in-progress: effect of an understatement', () => {
    for (const s of SEEDS) {
      const q = build<TfQuestion>('tf-work-in-progress', s);
      const t = q.prompt.text;
      if (/understated by .*net profit/.test(t)) expect(q.answer).toBe(/net profit of the year is understated/.test(t));
    }
  });

  it('mcq-raw-materials-consumed', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('mcq-raw-materials-consumed', s);
      const raw = RAW(q);
      expect(toAmount(q, q.answer)).toBe(raw);
      for (const e of q.errors) {
        const v = toAmount(q, e.value);
        if (/carriage/.test(e.mistake)) expect(v).toBe(raw + tv(q, 'Carriage on purchases'));
        else if (/finished goods/.test(e.mistake)) expect(v).toBe(raw - tv(q, 'Closing stock of finished goods'));
        else if (/returns/.test(e.mistake)) expect(v).toBe(raw + tv(q, 'Returns of raw materials to suppliers'));
        else if (/closing stock of raw/.test(e.mistake)) expect(v).toBe(raw + tv(q, 'Closing stock of raw materials'));
        else if (/opening stock/.test(e.mistake)) expect(v).toBe(raw - tv(q, 'Opening stock of raw materials'));
        else throw new Error(e.mistake);
      }
    }
  });

  it('mcq-direct-or-overhead has one defensible answer under its printed basis', () => {
    const branch = new Set<string>();
    const direct = /Royalty based|Hire of plant/;
    for (const s of SEEDS) {
      const q = build<McqQuestion>('mcq-direct-or-overhead', s);
      const askDirect = /direct manufacturing expense/.test(q.prompt.text);
      branch.add(askDirect ? 'direct' : 'overhead');
      expect(q.conventions.join(' ')).toMatch(askDirect ? /A direct expense is a cost/ : /Royalty or hire based on units/);
      expect(direct.test(answerText(q))).toBe(askDirect);
      if (askDirect) for (const o of q.options) if (o.id !== q.answer) expect(direct.test(o.text)).toBe(false);
    }
    seen(branch, ['direct', 'overhead'], 'mcq-direct-or-overhead');
  });

  it('mcq-where-it-goes', () => {
    const want: [RegExp, string][] = [
      [/Depreciation of plant and machinery$/, 'Debit side of the Manufacturing Account'],
      [/Outstanding factory rent, added to factory rent$/, 'Debit side of the Manufacturing Account'],
      [/Sale of scrap$/, 'Credit side of the Manufacturing Account'],
      [/Closing work-in-progress$/, 'Credit side of the Manufacturing Account'],
      [/Closing stock of finished goods$/, 'Credit side of the Trading Account'],
      [/Sales of finished goods$/, 'Credit side of the Trading Account'],
      [/Provision for doubtful debts$/, 'Debit side of the Profit and Loss Account'],
      [/Depreciation of office furniture$/, 'Debit side of the Profit and Loss Account'],
    ];
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('mcq-where-it-goes', s);
      const hit = want.find(([re]) => re.test(q.prompt.text));
      expect(answerText(q)).toBe(hit?.[1]);
      branch.add(String(hit?.[0]));
    }
    expect(branch.size).toBe(8);
  });

  it('mcq-by-product-value', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('mcq-by-product-value', s);
      const t = q.prompt.text;
      const costs = after(t, 'shows costs of ');
      const price = after(t, 'can be sold for ');
      const selling = after(t, 'selling it costs ');
      const nrv = price - selling;
      expect(toAmount(q, q.answer)).toBe(costs - nrv);
      for (const e of q.errors) {
        const v = toAmount(q, e.value);
        if (/selling price/.test(e.mistake)) expect(v).toBe(costs - price);
        else if (/Added/.test(e.mistake)) expect(v).toBe(costs + nrv);
        else if (/no credit/.test(e.mistake)) expect(v).toBe(costs);
        else throw new Error(e.mistake);
      }
    }
  });

  it('mcq-work-in-progress-error', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('mcq-work-in-progress-error', s);
      const closing = /closing work-in-progress was/.test(q.prompt.text);
      const down = /was understated by/.test(q.prompt.text);
      branch.add(`${closing ? 'closing' : 'opening'} ${down ? 'under' : 'over'}`);
      const under = closing === down;
      const x = /stated by (₹ [\d,]+)/.exec(q.prompt.text)?.[1];
      expect(answerText(q)).toBe(under ? `Cost of production overstated by ${x}; net profit understated by ${x}` : `Cost of production understated by ${x}; net profit overstated by ${x}`);
    }
    seen(branch, ['closing under', 'closing over', 'opening under', 'opening over'], 'mcq-work-in-progress-error');
  });

  it('mcq-quantity-columns', () => {
    const branch = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('mcq-quantity-columns', s);
      const t = q.prompt.text;
      const o = /had ([\d,]+) \w+ of finished goods on 1 April, produced ([\d,]+) \w+ in the year and held ([\d,]+)/.exec(t);
      if (o) {
        branch.add('units');
        expect(num(answerText(q))).toBe(num(o[1]) + num(o[2]) - num(o[3]));
      } else {
        const raw = /raw materials/.test(t);
        branch.add(raw ? 'raw' : 'finished');
        expect(t).not.toMatch(/work-in-progress/);
        expect(answerText(q)).toBe(raw ? 'Manufacturing Account' : 'Trading Account');
      }
    }
    seen(branch, ['units', 'raw', 'finished'], 'mcq-quantity-columns');
  });

  it('entries balance, and every account in a slip is offered', () => {
    const branch = new Set<string>();
    for (const id of ['entry-close-sale-of-scrap', 'entry-transfer-of-output']) {
      for (const s of SEEDS) {
        const q = build<EntryQuestion>(id, s);
        const lines = [q.answer, ...q.errors.map((e) => e.value)];
        for (const l of lines) {
          const dr = l.filter((x) => x.side === 'dr').reduce((a, x) => a + x.amount, 0);
          const cr = l.filter((x) => x.side === 'cr').reduce((a, x) => a + x.amount, 0);
          expect(dr).toBe(cr);
          for (const x of l) expect(q.accounts).toContain(x.account);
        }
        if (/closes the Manufacturing Account/.test(q.prompt.text)) {
          branch.add('close');
          const p = after(q.prompt.text, 'market price of the output ') - after(q.prompt.text, 'Cost of production ');
          expect(q.answer).toEqual([
            { account: 'Manufacturing A/c', side: 'dr', amount: p },
            { account: 'Profit and Loss A/c', side: 'cr', amount: p },
          ]);
        } else if (id === 'entry-transfer-of-output') {
          const market = q.conventions.some((c) => /at market price/.test(c));
          branch.add(market ? 'market' : 'cost');
          const want = market ? after(q.prompt.text, 'market price of the output ') : after(q.prompt.text, 'Cost of production ');
          expect(q.answer).toEqual([
            { account: 'Trading A/c', side: 'dr', amount: want },
            { account: 'Manufacturing A/c', side: 'cr', amount: want },
          ]);
        } else {
          expect(q.answer[1]?.account).toBe('Manufacturing A/c');
        }
      }
    }
    seen(branch, ['market', 'cost', 'close'], 'entry-transfer-of-output');
  });

  it('long answers: marks add up; the stems stay case-led', () => {
    for (const id of ['long-purpose-of-manufacturing-account', 'long-direct-vs-indirect-expenses', 'long-by-products']) {
      for (const s of SEEDS) {
        const q = build<LongQuestion>(id, s);
        expect(q.steps.reduce((a, x) => a + x.marks, 0)).toBe(q.marks);
        expect(q.prompt.text).not.toMatch(/short note|Distinguish|Differentiate/);
      }
    }
  });

  it('no source wording or leftovers in any seed; every template probed', () => {
    for (const t of templates) {
      for (const s of SEEDS.slice(0, 60)) {
        const text = visibleStrings(buildQuestion(t, s).question).join('\n');
        expect(text).not.toMatch(/study material|the book\b/i);
        expect(text).not.toMatch(/boxes of tin boxes|mats of coir mats|doors of wooden doors/);
      }
    }
    for (const t of templates) {
      if (t.id.startsWith('A12.tf-') || t.id.startsWith('A12.mcq-') || t.id.startsWith('A12.entry-') || t.id.startsWith('A12.long-') || t.kind === 'numeric' || t.kind === 'format' || t.kind === 'set') continue;
      throw new Error(`unclassified ${t.id}`);
    }
    expect(probed.size).toBe(templates.length);
  });
});
