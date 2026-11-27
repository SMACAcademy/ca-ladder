/**
 * Examiner probe for A08. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here, for seeds 1000 to 1200 of every
 * template. Each test also records which branch every seed took (scenario, basis, pattern, wording)
 * and fails if a branch the template can take never appears. Wrong options that depend on a rate are
 * checked under the printed rounding convention.
 */
import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A08';

const SEEDS = Array.from({ length: 201 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** First number in a cell or string: '₹ 1,20,000', '450 kg', '₹ 52.37'. */
function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /\d[\d,]*(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const grab = (text: string, re: RegExp) => num(re.exec(text)?.[1]);
const rows = (q: Question) => q.prompt.tables?.[0]?.rows ?? [];
const rowAmt = (q: Question, start: string) => num(rows(q).find((r) => (r[0] ?? '').startsWith(start))?.[1]);
const r0 = (x: number) => Math.round(x + 1e-9);
const r2 = (x: number) => Math.round((x + 1e-9) * 100) / 100;
const optionText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const errValues = (q: NumericQuestion) => q.errors.map((e) => e.value);
const keyValue = (q: NumericQuestion) => q.errors.find((e) => e.key === true)?.value;

function branches(seen: Set<string>, expected: string[]) {
  for (const b of expected) expect(seen.has(b), `branch ${b} never appeared`).toBe(true);
}

// ---------------------------------------------------------------- inventory arithmetic, written afresh

interface Lot {
  qty: number;
  price: number;
}
type Line = { kind: 'opening' | 'receipt'; qty: number; price: number; date: string } | { kind: 'issue'; qty: number; date: string };

/** A perpetual ledger table: Date | Particulars | Quantity | Rate per unit. */
function perpetualLines(q: Question): Line[] {
  return rows(q).map((r) => {
    const date = r[0] ?? '';
    const p = r[1] ?? '';
    if (/^Opening/.test(p)) return { kind: 'opening', qty: num(r[2]), price: num(r[3]), date };
    if (/^Received/.test(p)) return { kind: 'receipt', qty: num(r[2]), price: num(r[3]), date };
    return { kind: 'issue', qty: num(r[2]), date };
  });
}

/** Each line's value and balance on FIFO, unit by unit. */
function fifoRun(lines: Line[]) {
  let units: number[] = [];
  return lines.map((l) => {
    let value = 0;
    if (l.kind === 'issue') {
      value = units.slice(0, l.qty).reduce((a, b) => a + b, 0);
      units = units.slice(l.qty);
    } else {
      units = units.concat(Array.from({ length: l.qty }, () => l.price));
      value = l.qty * l.price;
    }
    return { line: l, value, bq: units.length, bv: units.reduce((a, b) => a + b, 0) };
  });
}

/** Each line on the perpetual weighted average: rate to 2 dp after a receipt, issue value to the rupee. */
function wamRun(lines: Line[]) {
  let bq = 0;
  let bv = 0;
  let rate = 0;
  return lines.map((l) => {
    let value: number;
    if (l.kind === 'issue') {
      value = r0(l.qty * rate);
      bq -= l.qty;
      bv -= value;
    } else {
      value = l.qty * l.price;
      bq += l.qty;
      bv += value;
      rate = r2(bv / bq);
    }
    return { line: l, value, bq, bv, rate };
  });
}

const lotsOf = (q: Question): Lot[] => rows(q).map((r) => ({ qty: num(r[2]), price: num(r[3]) }));
const totalCost = (lots: Lot[]) => lots.reduce((s, l) => s + l.qty * l.price, 0);
const totalQty = (lots: Lot[]) => lots.reduce((s, l) => s + l.qty, 0);
function latestUnits(lots: Lot[], n: number): number {
  let need = n;
  let v = 0;
  for (const l of [...lots].reverse()) {
    const take = Math.min(need, l.qty);
    v += take * l.price;
    need -= take;
  }
  return v;
}
const leftOf = (q: Question) => grab(q.prompt.text, /so ([\d,]+) /);

// ================================================================ cost

describe('A08 probe: cost components', () => {
  it('cost-of-purchase: price less trade discount plus freight and transit insurance', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.cost-of-purchase', s);
      const list = rowAmt(q, 'List price');
      const disc = rowAmt(q, 'Trade discount');
      const ans = list - disc + rowAmt(q, 'Freight inward') + rowAmt(q, 'Insurance');
      expect(q.answer, `seed ${s}`).toBe(ans);
      expect(keyValue(q)).toBe(ans + rowAmt(q, 'GST'));
      expect(rowAmt(q, 'GST')).toBe(r0((list - disc) * 0.18));
      seen.add(`disc${Math.round((disc / list) * 100)}`);
    }
    branches(seen, ['disc5', 'disc10']);
  });

  it('cost-manufactured-unit: variable per unit made plus fixed over normal capacity', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.cost-manufactured-unit', s);
      const cap = grab(q.prompt.text, /normal capacity is ([\d,]+) units/);
      const made = grab(q.prompt.text, /made only ([\d,]+) units/);
      const variable = rowAmt(q, 'Direct materials') + rowAmt(q, 'Direct labour') + rowAmt(q, 'Variable production');
      const fixed = rowAmt(q, 'Fixed production');
      expect(q.answer, `seed ${s}`).toBe(variable / made + fixed / cap);
      expect(keyValue(q)).toBe(r0((variable + fixed) / made));
      expect(errValues(q)).toContain(q.answer + rowAmt(q, 'Materials lost') / made);
    }
  });

  it('normal-abnormal-wastage: both the loss written off and the closing inventory', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.normal-abnormal-wastage', s);
      const t = q.prompt.text;
      const bought = grab(t, /bought ([\d,]+) /);
      const price = grab(t, /at ₹ ([\d,]+) per/);
      const freight = grab(t, /paid ₹ ([\d,]+) as freight/);
      const normal = grab(t, /A loss of (\d+)% /);
      const actual = grab(t, /In fact (\d+)% was lost/);
      const perGood = (bought * price + freight) / ((bought * (100 - normal)) / 100);
      if (/abnormal loss to be written off/.test(t)) {
        seen.add('loss');
        expect(q.answer, `seed ${s}`).toBe(r0(((bought * (actual - normal)) / 100) * perGood));
      } else {
        seen.add('closing');
        expect(q.answer, `seed ${s}`).toBe(r0(((bought * (100 - actual)) / 100) * perGood));
      }
    }
    branches(seen, ['loss', 'closing']);
  });

  const INCLUDED = /Freight inward|cannot be recovered|Wages of workers|Fixed production overheads|being transported|between two production stages/;

  it('mcq-cost-included and mcq-cost-excluded: exactly one option on the asked side', () => {
    for (const s of SEEDS) {
      const inc = build<McqQuestion>('A08.mcq-cost-included', s);
      expect(inc.options.filter((o) => INCLUDED.test(o.text)).map((o) => o.id)).toEqual([inc.answer]);
      const exc = build<McqQuestion>('A08.mcq-cost-excluded', s);
      expect(exc.options.filter((o) => !INCLUDED.test(o.text)).map((o) => o.id)).toEqual([exc.answer]);
    }
  });

  it('tf-cost-components: verdict from the rule alone', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<TfQuestion>('A08.tf-cost-components', s);
      const t = q.prompt.text;
      const v = /freight inward|Trade discounts|fixed production overheads|Storage needed between/.test(t);
      expect(q.answer, `seed ${s}: ${t}`).toBe(v);
      seen.add(String(v));
    }
    branches(seen, ['true', 'false']);
  });

  it('entry-abnormal-loss: cost from selling price, split into claim and loss', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A08.entry-abnormal-loss', s);
      const t = q.prompt.text;
      const sp = grab(t, /selling price of ₹ ([\d,]+)/);
      const gp = grab(t, /gross profit of (\d+)% on sales/);
      const claim = grab(t, /claim for (\d+)% /);
      const cost = (sp * (100 - gp)) / 100;
      const amt = (a: string) => q.answer.find((l) => l.account === a)?.amount;
      expect(amt('Purchases A/c'), `seed ${s}`).toBe(cost);
      expect(amt('Insurance Claim A/c')).toBe(r0((cost * claim) / 100));
      expect(amt('Loss by Fire A/c')).toBe(cost - r0((cost * claim) / 100));
      seen.add(`gp${gp}`);
    }
    branches(seen, ['gp20', 'gp25']);
  });
});

// ================================================================ net realisable value and the lower of the two

function itemsOf(q: Question) {
  return rows(q).map((r) => ({ name: r[0] ?? '', qty: num(r[1]), cost: num(r[2]), nrv: num(r[3]) }));
}

describe('A08 probe: net realisable value', () => {
  it('nrv-finished and nrv-wip', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.nrv-finished', s);
      const r = rows(q)[0] ?? [];
      const held = grab(q.prompt.text, /holds ([\d,]+) /);
      const sp = num(r[0]);
      const comm = num(r[1]);
      expect(q.answer, `seed ${s}`).toBe(held * (sp - (sp * comm) / 100 - num(r[2])));
      const w = build<NumericQuestion>('A08.nrv-wip', s);
      const units = grab(w.prompt.text, /has ([\d,]+) units/);
      expect(w.answer, `seed ${s}`).toBe(units * (rowAmt(w, 'Expected selling') - rowAmt(w, 'Further cost') - rowAmt(w, 'Selling and delivery')));
      expect(keyValue(w)).toBe(units * (rowAmt(w, 'Expected selling') - rowAmt(w, 'Selling and delivery')));
    }
  });

  it('tf-nrv: verdict from the rule alone', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<TfQuestion>('A08.tf-nrv', s);
      const t = q.prompt.text;
      const v = !/could buy the same goods|even if the finished products/.test(t);
      expect(q.answer, `seed ${s}: ${t}`).toBe(v);
      seen.add(/contract price/.test(t) ? 'contract' : String(v));
    }
    branches(seen, ['true', 'false', 'contract']);
  });

  it('writedown-amount, lcnrv-item-wise, mcq-lcnrv-value, entry-closing-stock: item by item', () => {
    for (const s of SEEDS) {
      const wd = build<NumericQuestion>('A08.writedown-amount', s);
      const items = itemsOf(wd);
      expect(wd.answer, `seed ${s}`).toBe(items.reduce((a, i) => a + Math.max(0, i.cost - i.nrv) * i.qty, 0));
      const lc = build<NumericQuestion>('A08.lcnrv-item-wise', s);
      expect(lc.answer).toBe(itemsOf(lc).reduce((a, i) => a + Math.min(i.cost, i.nrv) * i.qty, 0));
      const tc = itemsOf(lc).reduce((a, i) => a + i.cost * i.qty, 0);
      const tn = itemsOf(lc).reduce((a, i) => a + i.nrv * i.qty, 0);
      expect(keyValue(lc)).toBe(Math.min(tc, tn));
      const m = build<McqQuestion>('A08.mcq-lcnrv-value', s);
      expect(num(optionText(m))).toBe(itemsOf(m).reduce((a, i) => a + Math.min(i.cost, i.nrv) * i.qty, 0));
      const e = build<EntryQuestion>('A08.entry-closing-stock', s);
      const v = itemsOf(e).reduce((a, i) => a + Math.min(i.cost, i.nrv) * i.qty, 0);
      expect(e.answer).toEqual([
        { account: 'Closing Stock A/c', side: 'dr', amount: v },
        { account: 'Trading A/c', side: 'cr', amount: v },
      ]);
    }
  });

  it('materials-held-for-production: both the stays-at-cost and the written-down branch', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.materials-held-for-production', s);
      const kg = grab(q.prompt.text, /holds ([\d,]+) kg/);
      const above = rowAmt(q, 'Net realisable value of one') >= rowAmt(q, 'Cost of one finished');
      seen.add(above ? 'at cost' : 'written down');
      expect(q.answer, `seed ${s}`).toBe(kg * (above ? rowAmt(q, 'Cost of the raw') : rowAmt(q, 'Replacement cost')));
    }
    branches(seen, ['at cost', 'written down']);
  });

  it('set-lcnrv: each item at the lower of cost and selling price less commission', () => {
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A08.set-lcnrv', s);
      const comm = grab(q.prompt.text, /commission of (\d+)% /);
      const items = itemsOf(q).map((i) => ({ ...i, nrv: (i.nrv * (100 - comm)) / 100 }));
      const answers = q.items.map((i) => (i as NumericQuestion).answer);
      items.forEach((i, k) => expect(answers[k], `seed ${s} item ${k}`).toBe(r0(Math.min(i.cost, i.nrv) * i.qty)));
      expect(answers.at(-1)).toBe(r0(items.reduce((a, i) => a + Math.max(0, i.cost - i.nrv) * i.qty, 0)));
    }
  });
});

// ================================================================ FIFO and weighted average

describe('A08 probe: cost formulas', () => {
  it('fifo-closing and mcq-fifo-cogs: the latest units are left', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.fifo-closing', s);
      const lots = lotsOf(q);
      expect(q.answer, `seed ${s}`).toBe(latestUnits(lots, leftOf(q)));
      const m = build<McqQuestion>('A08.mcq-fifo-cogs', s);
      const ml = lotsOf(m);
      expect(num(optionText(m))).toBe(totalCost(ml) - latestUnits(ml, leftOf(m)));
    }
  });

  it('fifo-issue-value and wam-perpetual-issue: the last issue, every pattern', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.fifo-issue-value', s);
      const lines = perpetualLines(q);
      seen.add(`fifo:${lines.map((l) => l.kind[0]).join('')}`);
      const run = fifoRun(lines);
      const lastIssue = [...run].reverse().find((x) => x.line.kind === 'issue');
      expect(q.answer, `seed ${s}`).toBe(lastIssue?.value);
      expect(q.prompt.text).toContain(lastIssue?.line.date ?? '?');

      const w = build<NumericQuestion>('A08.wam-perpetual-issue', s);
      const wl = perpetualLines(w);
      seen.add(`wam:${wl.map((l) => l.kind[0]).join('')}`);
      const wr = wamRun(wl);
      const last = [...wr].reverse().find((x) => x.line.kind === 'issue');
      expect(w.answer, `seed ${s}`).toBe(last?.value);
      // Key slip: one average for all receipts, worked to 2 dp as the convention says.
      const ins = wl.filter((l) => l.kind !== 'issue') as Lot[];
      expect(keyValue(w), `seed ${s} key`).toBe(r0((last?.line.qty ?? 0) * r2(totalCost(ins) / totalQty(ins))));
    }
    branches(seen, ['fifo:oriri', 'fifo:oriiri', 'wam:oriri']);
  });

  it('format-stores-ledger-fifo and format-stores-ledger-wam: every row', () => {
    for (const s of SEEDS) {
      for (const [id, run] of [
        ['A08.format-stores-ledger-fifo', fifoRun],
        ['A08.format-stores-ledger-wam', wamRun],
      ] as const) {
        const q = build<FormatQuestion>(id, s);
        const r = run(perpetualLines(q));
        expect(q.answer.length, `${id} seed ${s}`).toBe(r.length);
        r.forEach((x, k) => {
          const cells = q.answer[k]?.cells ?? [];
          expect(cells[4], `${id} seed ${s} row ${k} balance qty`).toBe(x.bq);
          expect(cells[5], `${id} seed ${s} row ${k} balance value`).toBe(x.bv);
          if (x.line.kind === 'issue') expect(cells[3]).toBe(x.value);
          if (x.line.kind === 'receipt') expect(cells[1]).toBe(x.value);
        });
      }
    }
  });

  it('mcq-perpetual-closing: final balance, key slip at a 2 dp period rate', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-perpetual-closing', s);
      const lines = perpetualLines(q);
      const r = wamRun(lines);
      const last = r.at(-1);
      expect(num(optionText(q)), `seed ${s}`).toBe(last?.bv);
      const ins = lines.filter((l) => l.kind !== 'issue') as Lot[];
      const keyId = q.errors.find((e) => e.key === true)?.value;
      const keyText = q.options.find((o) => o.id === keyId)?.text;
      expect(num(keyText), `seed ${s} key`).toBe(r0((last?.bq ?? 0) * r2(totalCost(ins) / totalQty(ins))));
    }
  });

  it('wam-rate, wam-periodic-closing, set-fifo-wam: one rate for the period; slips under the 2 dp convention', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.wam-rate', s);
      const lots = lotsOf(q);
      expect(q.answer, `seed ${s}`).toBe(r2(totalCost(lots) / totalQty(lots)));

      const c = build<NumericQuestion>('A08.wam-periodic-closing', s);
      const cl = lotsOf(c);
      const left = leftOf(c);
      expect(c.answer, `seed ${s}`).toBe(r0(left * r2(totalCost(cl) / totalQty(cl))));
      const simple = cl.reduce((a, l) => a + l.price, 0) / cl.length;
      expect(keyValue(c), `seed ${s} key`).toBe(r0(left * r2(simple)));
      const purchases = cl.slice(1);
      const noOpening = r0(left * r2(totalCost(purchases) / totalQty(purchases)));
      if (noOpening !== c.answer) expect(errValues(c), `seed ${s} no-opening slip`).toContain(noOpening);

      const st = build<SetQuestion>('A08.set-fifo-wam', s);
      const sl = lotsOf(st);
      const sleft = leftOf(st);
      const rate = r2(totalCost(sl) / totalQty(sl));
      const a = st.items.map((i) => i as NumericQuestion);
      expect(a[0]?.answer, `seed ${s}`).toBe(latestUnits(sl, sleft));
      expect(a[1]?.answer).toBe(rate);
      expect(a[2]?.answer, `seed ${s} ${sleft} x ${rate} ${JSON.stringify(sl)}`).toBe(r0(sleft * rate));
      expect(a[3]?.answer).toBe(totalCost(sl) - r0(sleft * rate));
      const sSimple = r0(sleft * r2(sl.reduce((x, l) => x + l.price, 0) / sl.length));
      if (sSimple !== a[2]?.answer) expect(a[2]?.errors.map((e) => e.value)).toContain(sSimple);
      expect(st.items.every((i) => i.id.startsWith('gen:A08.set-fifo-wam:2:'))).toBe(true);
    }
  });

  it('mcq-cost-formula, tf-fifo-wam: verdicts from the rule; LIFO never right', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-cost-formula', s);
      const specific = /custom-built|bridal|plots of land/.test(q.prompt.text);
      seen.add(specific ? 'specific' : 'formula');
      expect(optionText(q), `seed ${s}`).toBe(specific ? 'Specific identification of the cost of each item' : 'FIFO or the weighted average cost formula');
      const t = build<TfQuestion>('A08.tf-fifo-wam', s);
      const v = /rise steadily|whether the stores ledger is kept|new rate is worked out after each receipt/.test(t.prompt.text);
      expect(t.answer, `seed ${s}`).toBe(v);
      if (/LIFO/.test(t.prompt.text)) expect(t.answer).toBe(false);
    }
    branches(seen, ['specific', 'formula']);
  });
});

// ================================================================ record systems and counts on another date

function basisCost(text: string, sales: number): number {
  const gp = /gross profit of (\d+)% on sales/.exec(text);
  if (gp) return (sales * (100 - Number(gp[1]))) / 100;
  const mk = /cost plus (\d+)%/.exec(text);
  return (sales * 100) / (100 + Number(mk?.[1]));
}

describe('A08 probe: records and counts', () => {
  it('cogs-periodic and shortage-perpetual', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.cogs-periodic', s);
      expect(q.answer, `seed ${s}`).toBe(rowAmt(q, 'Opening') + rowAmt(q, 'Purchases') - rowAmt(q, 'Purchase returns') + rowAmt(q, 'Carriage inwards') - rowAmt(q, 'Closing'));
      const sh = build<NumericQuestion>('A08.shortage-perpetual', s);
      const t = sh.prompt.text;
      const short = grab(t, /balance of ([\d,]+) /) - grab(t, /finds only ([\d,]+) /);
      expect(sh.answer).toBe((short - grab(t, /A shortage of ([\d,]+) /)) * grab(t, /rate is ₹ ([\d,]+) /));
    }
  });

  it('mcq-record-systems, tf-record-systems', () => {
    const seen = new Set<string>();
    const PERPETUAL = /recorded as it happens|ledger balance is compared|bin cards with a running balance/;
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-record-systems', s);
      const askPerpetual = /perpetual inventory system/.test(q.prompt.text);
      seen.add(askPerpetual ? 'perpetual' : 'periodic');
      expect(PERPETUAL.test(optionText(q)), `seed ${s}`).toBe(askPerpetual);
      const t = build<TfQuestion>('A08.tf-record-systems', s);
      expect(t.answer).toBe(/without counting|found only after the closing|Bin cards/.test(t.prompt.text));
    }
    branches(seen, ['perpetual', 'periodic']);
  });

  it('roll-back, roll-forward, roll-back-returns, long-roll-back: both bases', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      for (const id of ['A08.roll-back', 'A08.roll-back-returns'] as const) {
        const q = build<NumericQuestion>(id, s);
        const t = q.prompt.text;
        seen.add(/gross profit/.test(t) ? 'margin' : 'markup');
        const sr = rowAmt(q, 'Sales returns');
        const pr = rowAmt(q, 'Purchase returns');
        const ans = rowAmt(q, 'Inventory counted') + basisCost(t, rowAmt(q, 'Sales made')) - rowAmt(q, 'Purchases received') - (Number.isNaN(sr) ? 0 : basisCost(t, sr)) + (Number.isNaN(pr) ? 0 : pr);
        expect(q.answer, `${id} seed ${s}`).toBe(r0(ans));
      }
      const f = build<NumericQuestion>('A08.roll-forward', s);
      expect(f.answer, `seed ${s}`).toBe(r0(rowAmt(f, 'Inventory counted') + rowAmt(f, 'Purchases received') - basisCost(f.prompt.text, rowAmt(f, 'Sales made'))));
      const l = build<LongQuestion>('A08.long-roll-back', s);
      const lt = l.prompt.text;
      const lv = rowAmt(l, 'Inventory counted') + basisCost(lt, rowAmt(l, 'Sales made')) - rowAmt(l, 'Purchases received') - basisCost(lt, rowAmt(l, 'Sales returns')) + rowAmt(l, 'Purchase returns');
      expect(num(/= (₹ [\d,]+)$/.exec(l.steps.at(-1)?.text ?? '')?.[1]), `long seed ${s}`).toBe(r0(lv));
    }
    branches(seen, ['margin', 'markup']);
  });

  it('mcq-count-adjustment: direction from whether the goods were in hand at the year end', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-count-adjustment', s);
      const t = q.prompt.text;
      const after = /, after the year end\. Between/.test(t);
      const leftAfter = /sold and delivered|returned to a supplier/.test(t);
      const add = after ? leftAfter : !leftAfter;
      seen.add(`${after ? 'after' : 'before'}:${add ? 'add' : 'deduct'}`);
      expect(optionText(q), `seed ${s}: ${t}`).toBe(add ? 'Add its cost to the count value' : 'Deduct its cost from the count value');
    }
    branches(seen, ['after:add', 'after:deduct', 'before:add', 'before:deduct']);
  });
});

// ================================================================ scope

describe('A08 probe: scope of AS 2', () => {
  const OUT = /construction contract|stock-in-trade|service provider|Livestock and crops|definition of property, plant and equipment/;

  it('mcq-scope and tf-scope: current exclusions; no superseded spares wording', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-scope', s);
      const askOut = /NOT dealt with/.test(q.prompt.text);
      seen.add(askOut ? 'out' : 'in');
      expect(OUT.test(optionText(q)), `seed ${s}`).toBe(askOut);
      expect(q.options.some((o) => /used irregularly|one particular machine/.test(o.text))).toBe(false);
      const t = build<TfQuestion>('A08.tf-scope', s);
      const isOut = /share broker|construction contracts is valued|definition of property, plant and equipment/.test(t.prompt.text);
      expect(t.answer, `seed ${s}`).toBe(!isOut);
      expect(/used irregularly|one particular machine/.test(t.prompt.text)).toBe(false);
    }
    branches(seen, ['out', 'in']);
  });
});

// ================================================================ goods on approval, in transit and on consignment

describe('A08 probe: goods on approval, in transit and on consignment', () => {
  it('stock-to-show: own goods away from the godown added at cost, the principal’s goods taken out', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.stock-to-show', s);
      const t = q.prompt.text;
      seen.add(/gross profit/.test(t) ? 'margin' : 'markup');
      const r = (start: string) => rowAmt(q, start);
      const onApprovalSp = r('Goods sent to customers on approval') - r('Of these, approved');
      const owned = r('Goods in the firm’s godown') + basisCost(t, onApprovalSp) + r('Goods bought, in transit') + r('Of these, unsold with the agent');
      expect(q.answer, `seed ${s}`).toBe(r0(owned - r('A principal’s goods')));
      // The key slip adds the goods on approval at their selling price.
      expect(keyValue(q), `seed ${s}`).toBe(r0(q.answer - basisCost(t, onApprovalSp) + onApprovalSp));
      // Goods sold and in transit to customers never enter the answer.
      expect(errValues(q)).toContain(r0(q.answer + basisCost(t, r('Goods sold, in transit'))));
      expect(new Set(errValues(q)).size).toBe(8);
    }
    branches(seen, ['margin', 'markup']);
  });

  it('mcq-goods-away and tf-goods-away: treatment follows ownership', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-goods-away', s);
      const t = q.prompt.text;
      const sold = /approved by the customer on|sold to a customer were dispatched/.test(t);
      const principals = /received from a principal/.test(t);
      const want = principals ? 'Deduct its cost from the count value' : sold ? 'Make no adjustment' : 'Add its cost to the count value';
      seen.add(want);
      expect(optionText(q), `seed ${s}: ${t}`).toBe(want);
      const f = build<TfQuestion>('A08.tf-goods-away', s);
      const ft = f.prompt.text;
      const falseOnes = /at their selling price|because the agent holds them|holds for sale as an agent|in transit to the customer on the year-end date, remain/;
      expect(f.answer, `tf seed ${s}: ${ft}`).toBe(!falseOnes.test(ft));
      seen.add(`tf:${f.answer}`);
    }
    branches(seen, ['Deduct its cost from the count value', 'Make no adjustment', 'Add its cost to the count value', 'tf:true', 'tf:false']);
  });

  it('set-goods-away: a later count, goods on approval partly returned, a principal’s goods', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A08.set-goods-away', s);
      const t = q.prompt.text;
      seen.add(/gross profit/.test(t) ? 'margin' : 'markup');
      const r = (start: string) => rowAmt(q, start);
      const sold = basisCost(t, r('Sales from 1 April'));
      const kept = basisCost(t, r('Goods sent on approval') - r('Of these, returned'));
      const stock = r('Goods in the godown') + sold - r('Purchases received') + kept - r('A principal’s goods');
      const answers = q.items.map((i) => (i.kind === 'numeric' ? i.answer : NaN));
      expect(answers, `seed ${s}`).toEqual([r0(sold), r0(kept), r0(stock)]);
      expect(q.items.reduce((a, i) => a + i.marks, 0)).toBe(q.marks);
    }
    branches(seen, ['margin', 'markup']);
  });
});

describe('A08 probe: goods away, every slip by name (second examiner)', () => {
  const swapCost = (t: string, sp: number) => {
    const gp = /gross profit of (\d+)% on sales/.exec(t);
    if (gp) return (sp * 100) / (100 + Number(gp[1]));
    const mk = /cost plus (\d+)%/.exec(t);
    return (sp * (100 - Number(mk?.[1]))) / 100;
  };
  const byMistake = (q: NumericQuestion) => new Map(q.errors.map((e) => [e.mistake, e.value]));

  it('stock-to-show: each of the eight slips is the exact result of its named mistake', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A08.stock-to-show', s);
      const t = q.prompt.text;
      const r = (start: string) => rowAmt(q, start);
      const spAway = r('Goods sent to customers on approval') - r('Of these, approved');
      const a = q.answer;
      const m = byMistake(q);
      const swapName = /gross profit/.test(t) ? 'Read the gross profit on sales as a mark-up on cost.' : 'Read the mark-up on cost as a gross profit on sales.';
      expect(m.get('Added the goods on approval at selling price.'), `seed ${s}`).toBe(a - basisCost(t, spAway) + spAway);
      expect(m.get(swapName)).toBe(r0(a - basisCost(t, spAway) + swapCost(t, spAway)));
      expect(m.get('Added all the goods sent on approval, including those already approved.')).toBe(a + basisCost(t, r('Of these, approved')));
      expect(m.get('Left out the goods in transit to the firm.')).toBe(a - r('Goods bought, in transit'));
      expect(m.get('Added the goods in transit to customers.')).toBe(a + basisCost(t, r('Goods sold, in transit')));
      expect(m.get('Added all the goods sent to the agent.')).toBe(a - r('Of these, unsold') + r('Goods sent to an agent'));
      expect(m.get('Left out the goods with the agent.')).toBe(a - r('Of these, unsold'));
      expect(m.get('Kept the principal’s goods in the stock.')).toBe(a + r('A principal’s goods'));
      expect(m.size).toBe(8);
      expect(errValues(q)).not.toContain(a);
      for (const v of errValues(q)) expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('set-goods-away: each part’s slips are exact and named', () => {
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A08.set-goods-away', s);
      const t = q.prompt.text;
      const r = (start: string) => rowAmt(q, start);
      const swapName = /gross profit/.test(t) ? 'Read the gross profit on sales as a mark-up on cost.' : 'Read the mark-up on cost as a gross profit on sales.';
      const sales = r('Sales from 1 April');
      const keptSp = r('Goods sent on approval') - r('Of these, returned');
      const [p1, p2, p3] = q.items as NumericQuestion[];
      const m1 = byMistake(p1 as NumericQuestion);
      expect(m1.get('Gave the sales at selling price.'), `seed ${s}`).toBe(sales);
      expect(m1.get(swapName)).toBe(r0(swapCost(t, sales)));
      const m2 = byMistake(p2 as NumericQuestion);
      expect(m2.get('Added all the goods sent on approval, including those returned before the count.')).toBe(basisCost(t, r('Goods sent on approval')));
      expect(m2.get('Added the goods at selling price.')).toBe(keptSp);
      expect(m2.get(swapName)).toBe(r0(swapCost(t, keptSp)));
      const a = (p3 as NumericQuestion).answer;
      const m3 = byMistake(p3 as NumericQuestion);
      expect(m3.get('Kept the principal’s goods in the stock.')).toBe(a + r('A principal’s goods'));
      expect(m3.get('Added all the goods sent on approval, including those returned before the count.')).toBe(a + basisCost(t, r('Of these, returned')));
      expect(m3.get('Added the sales at selling price.')).toBe(a - basisCost(t, sales) + sales);
      expect(m3.get('Left out the goods still with customers on approval.')).toBe(a - basisCost(t, keptSp));
      for (const p of [p1, p2, p3] as NumericQuestion[]) {
        expect(new Set(errValues(p)).size).toBe(p.errors.length);
        expect(errValues(p)).not.toContain(p.answer);
        expect(p.errors.filter((e) => e.key === true)).toHaveLength(1);
      }
    }
  });

  it('mcq-goods-away: all six situations, the key slip always shown, the answer’s place varies', () => {
    const situations = new Set<string>();
    const places = new Set<number>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A08.mcq-goods-away', s);
      situations.add(/On that date, (.+?)\. In finding/.exec(q.prompt.text)?.[1] ?? '?');
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      const key = q.errors.find((e) => e.key === true);
      expect(q.options.some((o) => o.id === key?.value), `seed ${s}`).toBe(true);
      places.add([...q.options].sort((x, y) => x.text.localeCompare(y.text)).findIndex((o) => o.id === q.answer));
      for (const e of q.errors) expect(e.why).not.toMatch(/not in the count.*not in the count/);
    }
    expect(situations.size).toBe(6);
    expect(places.size).toBeGreaterThanOrEqual(3);
  });

  const TF_FRAGMENTS: [RegExp, boolean][] = [
    [/on sale or return, not yet approved and still within the approval period/, true],
    [/at their selling price\.$/, false],
    [/because the agent holds them/, false],
    [/holds for sale as an agent on consignment form part/, false],
    [/bought by .+ still in transit on the year-end date, are part/, true],
    [/sold by .+ in transit to the customer on the year-end date, remain/, false],
    [/brought into its stock at cost, or at net realisable value if that is lower/, true],
    [/leaves them out of its own closing stock/, true],
  ];

  it('tf-goods-away: all eight statements appear, each with its verdict', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<TfQuestion>('A08.tf-goods-away', s);
      const t = q.prompt.text;
      const hit = TF_FRAGMENTS.filter(([re]) => re.test(t));
      expect(hit, `seed ${s}: ${t}`).toHaveLength(1);
      expect(q.answer, `seed ${s}: ${t}`).toBe(hit[0]?.[1]);
      seen.add(String(hit[0]?.[0]));
    }
    expect(seen.size).toBe(8);
  });
});

describe('A08 probe: coverage', () => {
  it('every template was probed', () => {
    for (const t of templates) expect(probed.has(t.id), `${t.id} not probed`).toBe(true);
  });
});

describe('A08 probe: the answer’s place among the options (seeds 1000 to 1300)', () => {
  it('mcq-lcnrv-value: the answer is neither the smallest nor the largest on at least a quarter of seeds; the double write-down slip is exact', () => {
    let inside = 0;
    let shown = 0;
    for (let s = 1000; s <= 1300; s++) {
      const q = build<McqQuestion>('A08.mcq-lcnrv-value', s);
      const vals = q.options.map((o) => num(o.text));
      const a = num(optionText(q));
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) inside++;
      const items = itemsOf(q);
      const lower = items.reduce((t, i) => t + Math.min(i.cost, i.nrv) * i.qty, 0);
      const down = items.reduce((t, i) => t + Math.max(0, i.cost - i.nrv) * i.qty, 0);
      const e = q.errors.find((x) => x.mistake === 'Took the items below cost at net realisable value and then deducted their write-down again.');
      if (e !== undefined) {
        shown++;
        expect(num(q.options.find((o) => o.id === e.value)?.text), `seed ${s}`).toBe(lower - down);
      }
    }
    expect(inside / 301).toBeGreaterThanOrEqual(0.25);
    expect(shown).toBeGreaterThan(0);
  });
});

describe('A08 examiner (fix-place-al): every slip of mcq-lcnrv-value from the printed table, seeds 2000 to 2600', () => {
  it('each shown slip is the exact result of its named mistake, the options are distinct, and the answer sits inside on a fair share', () => {
    const place = { min: 0, max: 0, inside: 0 };
    let n = 0;
    for (let s = 2000; s <= 2600; s++, n++) {
      const q = build<McqQuestion>('A08.mcq-lcnrv-value', s);
      const xs = itemsOf(q);
      const add = (f: (i: { qty: number; cost: number; nrv: number }) => number) => xs.reduce((t, i) => t + f(i) * i.qty, 0);
      const value = add((i) => Math.min(i.cost, i.nrv));
      const tc = add((i) => i.cost);
      const tn = add((i) => i.nrv);
      const down = add((i) => Math.max(0, i.cost - i.nrv));
      const slips: Record<string, number> = {
        'Compared total cost with total net realisable value.': Math.min(tc, tn),
        'Valued every item at cost.': tc,
        'Valued every item at net realisable value.': tn,
        'Took the higher figure for each item.': add((i) => Math.max(i.cost, i.nrv)),
        'Took the items below cost at net realisable value and then deducted their write-down again.': value - down,
      };
      expect(num(optionText(q)), `seed ${s}`).toBe(value);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      expect(down).toBeGreaterThan(0); // the double write-down never ties the answer
      for (const e of q.errors) {
        expect(slips[e.mistake], `seed ${s}: ${e.mistake}`).toBeDefined();
        expect(num(q.options.find((o) => o.id === e.value)?.text), `seed ${s}: ${e.mistake}`).toBe(slips[e.mistake]);
      }
      const vals = q.options.map((o) => num(o.text));
      if (value === Math.min(...vals)) place.min++;
      else if (value === Math.max(...vals)) place.max++;
      else place.inside++;
    }
    expect(place.max).toBe(0);
    expect(place.inside / n).toBeGreaterThanOrEqual(0.4);
  });
});
