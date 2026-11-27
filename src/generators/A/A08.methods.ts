/**
 * A08 templates on cost formulas: FIFO and the choice of formula (c4), and the weighted average
 * method, periodic and perpetual (c5), including the stores ledger formats.
 */
import type { CommonError, FormatQuestion, FormatRow, McqQuestion, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { fifoClosing, fifoLedger, fifoTake, periodicClosing, periodicRate, wamLedger, type Layer, type LedgerLine, type Move } from './A08.model';
import {
  FIFO,
  RATE_2DP,
  RATE_ANSWER,
  RUPEES,
  WAM_PERIODIC,
  WAM_PERPETUAL,
  WHOLE,
  WHOLE_ANSWER,
  amountOf,
  answerText,
  dayIn,
  err,
  meta,
  near,
  numericBody,
  numericMcq,
  pickGoods,
  pickYear,
  qty,
  range,
  rate2,
  rupees,
  sumOf,
  textMcq,
  tfTemplate,
  retrying,
  withRetries,
  yearEnd,
  type Body,
  type Goods,
} from './A08.shared';

const rowsOf = (q: { prompt: { tables?: Table[] } }, t = 0) => q.prompt.tables?.[t]?.rows ?? [];

// ================================================================ data

/** A whole-rupee price near `prev`, moving in direction `dir` by 2% to 8%. */
function nextPrice(rng: Rng, prev: number, dir: number): number {
  const step = Math.max(1, Math.round((prev * rng.int(2, 8)) / 100));
  return Math.max(1, prev + dir * step);
}

/** Distinct days of one month, in order. */
function days(rng: Rng, n: number): number[] {
  return rng
    .shuffle(Array.from({ length: 26 }, (_, i) => i + 2))
    .slice(0, n)
    .sort((a, b) => a - b);
}

interface Periodic {
  g: Goods;
  y: number;
  layers: Layer[];
  sold: number;
  closing: number;
}

/** Opening inventory and two or three purchases in one year, units sold and units left. */
function periodicData(rng: Rng, purchases = rng.int(2, 3)): Periodic {
  const g = pickGoods(rng);
  const dir = rng.bool() ? 1 : -1;
  let p = rng.int(g.lo, g.hi);
  const layers: Layer[] = [{ qty: rng.step(100, 500, 10), price: p }];
  for (let i = 0; i < purchases; i++) {
    p = nextPrice(rng, p, dir);
    layers.push({ qty: rng.step(100, 600, 10), price: p });
  }
  const available = sumOf(layers.map((l) => l.qty));
  const closing = Math.round((available * rng.int(15, 45)) / 1000) * 10;
  return { g, y: pickYear(rng), layers, sold: available - closing, closing };
}

const MONTH_DATES = (y: number) => ['1 April', '18 June', '9 October', '22 January', '14 March'].map((d, i) => `${d} ${i < 3 ? y : y + 1}`);

function periodicTable(d: Periodic): Table {
  const dates = MONTH_DATES(d.y);
  return table(
    ['Date', 'Particulars', 'Quantity', 'Rate per unit'],
    d.layers.map((l, i) => [dates[i] ?? '', i === 0 ? 'Opening inventory' : 'Purchased', qty(l.qty, d.g.unit), rupees(l.price)]),
  );
}

function periodicText(d: Periodic, ask: string): string {
  return `${d.g.firm} deals in ${d.g.item}. Its inventory and purchases for the year ended ${yearEnd(d.y)} are below. During the year it sold ${qty(d.sold, d.g.unit)}, so ${qty(d.closing, d.g.unit)} were left on ${yearEnd(d.y)}. ${ask}`;
}

function readPeriodic(q: { prompt: { text: string; tables?: Table[] } }): { layers: Layer[]; closing: number; sold: number } {
  const layers = rowsOf(q).map((r) => ({ qty: amountOf(r[2]), price: amountOf(r[3]) }));
  const num = (re: RegExp) => Number((re.exec(q.prompt.text)?.[1] ?? 'NaN').replace(/,/g, ''));
  return { layers, sold: num(/sold ([\d,]+) /), closing: num(/so ([\d,]+) /) };
}

/** Prices of every unit in order of arrival: a route to FIFO that does not use layers. */
function unitPrices(layers: Layer[]): number[] {
  return layers.flatMap((l) => Array.from({ length: l.qty }, () => l.price));
}

const available = (layers: Layer[]) => sumOf(layers.map((l) => l.qty * l.price));
const simpleAverage = (layers: Layer[]) => sumOf(layers.map((l) => l.price)) / layers.length;
/** Value at a rate first worked to 2 decimal places, as the RATE_2DP convention tells the learner to do. */
const at2dp = (units: number, r: number) => (units * Math.round(roundTo(r, 2) * 100)) / 100;

// ================================================================ c4: FIFO closing

export const fifoClosingTemplate: Template<NumericQuestion> = {
  ...meta('A08.fifo-closing', 'c4', 'numeric', 'easy', 2),
  generate: retrying((rng) => {
    const d = periodicData(rng);
    const value = fifoClosing(d.layers, d.closing);
    const last = d.layers.at(-1) as Layer;
    const ordered = [...d.layers].reverse();
    const used: string[] = [];
    let need = d.closing;
    for (const l of ordered) {
      if (need === 0) break;
      const take = Math.min(need, l.qty);
      used.push(`${qty(take, d.g.unit)} × ${rupees(l.price)}`);
      need -= take;
    }
    return numericBody({
      prompt: rich(periodicText(d, 'Find the value of the closing inventory.'), [periodicTable(d)]),
      conventions: [FIFO, 'The net realisable value of the goods is above cost.', WHOLE_ANSWER],
      hints: ['Under FIFO the oldest units are sold first.', 'So the units left are the latest ones bought: start from the last purchase and work back.'],
      working: [{ title: 'Latest units first', text: `${used.join(' + ')} = ${rupees(value)}` }],
      explanation: `Under FIFO the goods sold come from the oldest units, so the ${qty(d.closing, d.g.unit)} left are valued at the latest purchase prices: ${rupees(value)}.`,
      answer: value,
      errors: [
        err(fifoTake(d.layers, d.closing).value, 'Valued the units left at the oldest prices.', 'Under FIFO the oldest units go out first, so the units left are the most recent purchases.', true),
        err(d.closing * last.price, 'Valued every unit left at the latest price.', 'The last purchase may not cover all the units left; the rest come from the purchase before it.'),
        err(d.closing * periodicRate(d.layers), 'Used the weighted average rate.', 'The question asks for FIFO, which values the units left at the latest prices, not at an average.'),
        err(d.closing * simpleAverage(d.layers), 'Used a simple average of the prices.', 'FIFO values the units left at actual purchase prices, latest first.'),
      ],
    });
  }),
  verify(q) {
    const { layers, closing } = readPeriodic(q);
    return near(q.answer, sumOf(unitPrices(layers).slice(-closing)));
  },
};

// ================================================================ perpetual data

interface Perpetual {
  g: Goods;
  y: number;
  month: number;
  opening: Layer;
  moves: Move[];
  dates: string[];
}

const PATTERNS: ('R' | 'I')[][] = [
  ['R', 'I', 'R', 'I'],
  ['I', 'R', 'I', 'R', 'I'],
  ['R', 'I', 'I', 'R', 'I'],
  ['R', 'R', 'I', 'I'],
];

/**
 * Opening balance and a run of receipts and issues within one month; every issue leaves some units.
 * Receipt prices are chosen so that each new weighted average rate comes out at no more than 2
 * decimal places, and issue quantities so that every issue value is a whole rupee: the perpetual
 * weighted average ledger then needs no rounding that could be read two ways. Null when no such
 * choice exists for this draw.
 */
function perpetualData(rng: Rng, pattern = rng.pick(PATTERNS)): Perpetual | null {
  const g = pickGoods(rng);
  const dir = rng.bool() ? 1 : -1;
  let p = rng.int(g.lo, g.hi);
  const opening = { qty: rng.step(100, 400, 10), price: p };
  let bq = opening.qty;
  let bv = opening.qty * opening.price;
  const moves: Move[] = [];
  for (const m of pattern) {
    const r = bv / bq;
    if (m === 'R') {
      const target = nextPrice(rng, p, dir);
      const span = Math.max(3, Math.round(target * 0.03));
      const prices = Array.from({ length: 2 * span + 1 }, (_, i) => target - span + i)
        .filter((c) => c > 0 && c !== p)
        .sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
      const twoDp = (x: number) => Number.isInteger(Math.round(x * 1e6) / 1e4);
      let pick: { q: number; c: number } | undefined;
      for (const q of rng.shuffle(range(100, 500, 10))) {
        const c = prices.find((x) => twoDp((bv + q * x) / (bq + q)));
        if (c !== undefined) {
          pick = { q, c };
          break;
        }
      }
      if (pick === undefined) return null;
      const { q, c: price } = pick;
      p = price;
      bq += q;
      bv += q * price;
      moves.push({ type: 'receipt', qty: q, price });
    } else {
      const lo = Math.max(10, Math.round((bq * 0.4) / 10) * 10);
      const hi = Math.round((bq * 0.85) / 10) * 10;
      const fits = range(lo, hi, 10).filter((q) => q < bq && Number.isInteger(Math.round(q * r * 1e6) / 1e6));
      if (fits.length === 0) return null;
      const q = rng.pick(fits);
      bq -= q;
      bv -= q * r;
      moves.push({ type: 'issue', qty: q });
    }
  }
  const y = pickYear(rng);
  const month = rng.int(0, 11);
  const ds = [1, ...days(rng, moves.length)];
  return { g, y, month, opening, moves, dates: ds.map((d) => dayIn(y, month, d)) };
}

const label = (d: Perpetual, i: number) => {
  const date = d.dates[i] ?? '';
  if (i === 0) return `${date}: Opening balance`;
  return `${date}: ${d.moves[i - 1]?.type === 'receipt' ? 'Received' : 'Issued'}`;
};

function perpetualTable(d: Perpetual): Table {
  return table(
    ['Date', 'Particulars', 'Quantity', 'Rate per unit'],
    [
      [d.dates[0] ?? '', 'Opening balance', qty(d.opening.qty, d.g.unit), rupees(d.opening.price)],
      ...d.moves.map((m, i) => [d.dates[i + 1] ?? '', m.type === 'receipt' ? 'Received from the supplier' : 'Issued to the workshop', qty(m.qty, d.g.unit), m.type === 'receipt' ? rupees(m.price) : '—']),
    ],
  );
}

function readPerpetual(q: { prompt: { tables?: Table[] } }): { opening: Layer; moves: Move[] } {
  const [first, ...rest] = rowsOf(q);
  const opening = { qty: amountOf(first?.[2]), price: amountOf(first?.[3]) };
  const moves: Move[] = rest.map((r) =>
    (r[1] ?? '').startsWith('Received') ? { type: 'receipt', qty: amountOf(r[2]), price: amountOf(r[3]) } : { type: 'issue', qty: amountOf(r[2]) },
  );
  return { opening, moves };
}

/** FIFO by individual units: each issue takes units off the front of a queue of unit prices. */
function fifoByUnits(opening: Layer, moves: Move[]): { issues: number[]; balances: number[] } {
  let queue = unitPrices([opening]);
  const issues: number[] = [];
  const balances: number[] = [];
  for (const m of moves) {
    if (m.type === 'receipt') {
      queue = queue.concat(unitPrices([m]));
      issues.push(0);
    } else {
      issues.push(sumOf(queue.slice(0, m.qty)));
      queue = queue.slice(m.qty);
    }
    balances.push(sumOf(queue));
  }
  return { issues, balances };
}

/** Perpetual weighted average with exact values, rounded only for display: the check route. */
function wamExact(opening: Layer, moves: Move[]): { issues: number[]; balances: number[] } {
  let units = opening.qty;
  let value = opening.qty * opening.price;
  const issues: number[] = [];
  const balances: number[] = [];
  for (const m of moves) {
    if (m.type === 'receipt') {
      units += m.qty;
      value += m.qty * m.price;
      issues.push(0);
    } else {
      const out = (value * m.qty) / units;
      units -= m.qty;
      value -= out;
      issues.push(roundTo(out, 0));
    }
    balances.push(roundTo(value, 0));
  }
  return { issues, balances };
}

const lastIssueIndex = (moves: Move[]) => moves.map((m) => m.type).lastIndexOf('issue');

function perpetualText(d: Perpetual, ask: string) {
  return `${d.g.firm} keeps a stores ledger for ${d.g.item} on the perpetual system. The movements for the month are below. ${ask}`;
}

// ================================================================ c4: FIFO issue value

export const fifoIssueValueTemplate: Template<NumericQuestion> = {
  ...meta('A08.fifo-issue-value', 'c4', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const d = perpetualData(rng, rng.pick([PATTERNS[0], PATTERNS[2]]) as ('R' | 'I')[]);
    if (d === null) return null;
    const lines = fifoLedger(d.opening, d.moves);
    const k = lastIssueIndex(d.moves);
    const issue = d.moves[k];
    const line = lines[k + 1];
    if (issue?.type !== 'issue' || line === undefined) return null;
    // The layers just before the issue: it must draw on at least two of them.
    let layers: Layer[] = [{ ...d.opening }];
    for (const m of d.moves.slice(0, k)) layers = m.type === 'receipt' ? [...layers, { qty: m.qty, price: m.price }] : fifoTake(layers, m.qty).left;
    if ((layers[0]?.qty ?? 0) >= issue.qty) return null;
    const latest = [...d.moves.slice(0, k)].reverse().find((m) => m.type === 'receipt');
    if (latest?.type !== 'receipt') return null;
    const parts: string[] = [];
    let need = issue.qty;
    for (const l of layers) {
      if (need === 0) break;
      const take = Math.min(need, l.qty);
      parts.push(`${qty(take, d.g.unit)} × ${rupees(l.price)}`);
      need -= take;
    }
    return numericBody({
      prompt: rich(perpetualText(d, `Find the value of the issue on ${d.dates[k + 1]}.`), [perpetualTable(d)]),
      conventions: [FIFO, WHOLE_ANSWER],
      hints: ['Keep track of which lots are left after each issue.', 'An issue uses up the oldest lot first, then moves to the next.'],
      working: [
        { title: 'Lots in hand before the issue', text: layers.map((l) => `${qty(l.qty, d.g.unit)} at ${rupees(l.price)}`).join('; ') },
        { title: 'Issue, oldest first', text: `${parts.join(' + ')} = ${rupees(line.value)}` },
      ],
      explanation: `Under FIFO each issue takes the oldest units still in hand. The issue on ${d.dates[k + 1]} uses up the oldest lot and part of the next: ${rupees(line.value)}.`,
      answer: line.value,
      errors: [
        err(issue.qty * latest.price, 'Valued the whole issue at the latest price.', 'FIFO issues the oldest units first; the latest purchase is the last to be used.', true),
        err(issue.qty * (layers[0]?.price ?? 0), 'Valued the whole issue at the price of the oldest lot.', 'The oldest lot does not cover the whole issue; the rest comes from the next lot at its own price.'),
        err(issue.qty * simpleAverage(layers), 'Used a simple average of the lot prices.', 'FIFO uses the actual prices of the lots, oldest first.'),
      ],
    });
  }),
  verify(q) {
    const { opening, moves } = readPerpetual(q);
    const k = lastIssueIndex(moves);
    return near(q.answer, fifoByUnits(opening, moves).issues[k] ?? NaN);
  },
};

// ================================================================ c4: FIFO cost of goods sold

export const mcqFifoCogsTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-fifo-cogs', 'c4', 'mcq', 'medium', 1),
  generate: withRetries((rng) => {
    const d = periodicData(rng);
    const total = available(d.layers);
    const cogs = total - fifoClosing(d.layers, d.closing);
    return numericMcq(rng, {
      prompt: rich(periodicText(d, 'What is the cost of goods sold for the year?'), [periodicTable(d)]),
      conventions: [FIFO, 'The net realisable value of the goods is above cost.'],
      hints: ['Cost of goods available = opening inventory + purchases.', 'Value the units left under FIFO and take them off.'],
      working: [
        { title: 'Goods available', text: rupees(total) },
        { title: 'Closing inventory under FIFO', text: rupees(fifoClosing(d.layers, d.closing)) },
        { title: 'Cost of goods sold', text: `${rupees(total)} − ${rupees(fifoClosing(d.layers, d.closing))} = ${rupees(cogs)}` },
      ],
      explanation: `Cost of goods sold is the cost of goods available less the closing inventory at FIFO: ${rupees(cogs)}.`,
      answer: cogs,
      format: RUPEES,
      errors: [
        err(total - fifoTake(d.layers, d.closing).value, 'Valued the units left at the oldest prices.', 'Under FIFO the units left are the latest purchases, so the units sold carry the oldest prices.', true),
        err(total, 'Did not deduct the closing inventory.', 'Only the goods sold are charged; the units left are carried forward as inventory.'),
        err(total - d.closing * periodicRate(d.layers), 'Valued the units left at the weighted average rate.', 'The question asks for FIFO.'),
        err(d.sold * (d.layers.at(-1)?.price ?? 0), 'Charged the units sold at the latest price.', 'Under FIFO the units sold carry the oldest prices.'),
      ],
    });
  }),
  verify(q) {
    const { layers, closing } = readPeriodic(q);
    const prices = unitPrices(layers);
    return answerText(q) === rupees(sumOf(prices.slice(0, prices.length - closing)));
  },
};

// ================================================================ stores ledger formats

const COLUMNS = ['Receipts qty', 'Receipts ₹', 'Issues qty', 'Issues ₹', 'Balance qty', 'Balance ₹'];

function ledgerRows(d: Perpetual, lines: LedgerLine[]): FormatRow[] {
  return lines.map((l, i) => {
    const m = l.move;
    const cells =
      m.type === 'opening'
        ? [null, null, null, null, l.balanceQty, l.balanceValue]
        : m.type === 'receipt'
          ? [m.qty, l.value, null, null, l.balanceQty, l.balanceValue]
          : [null, null, m.qty, l.value, l.balanceQty, l.balanceValue];
    return { label: label(d, i), cells, ...(i <= 1 ? { given: true } : {}) };
  });
}

function rowsMatch(answer: FormatRow[], expected: { issues: number[]; balances: number[] }, opening: Layer, moves: Move[]): boolean {
  if (answer.length !== moves.length + 1) return false;
  const first = answer[0];
  if (!first || first.cells[4] !== opening.qty || !near(first.cells[5] ?? NaN, opening.qty * opening.price)) return false;
  let units = opening.qty;
  return moves.every((m, i) => {
    const row = answer[i + 1];
    if (!row) return false;
    units += m.type === 'receipt' ? m.qty : -m.qty;
    const issue = m.type === 'issue' ? (row.cells[3] ?? NaN) : 0;
    return near(issue, expected.issues[i] ?? NaN) && row.cells[4] === units && near(row.cells[5] ?? NaN, expected.balances[i] ?? NaN);
  });
}

type FormatBody = Body<FormatQuestion>;

function ledgerBody(d: Perpetual, lines: LedgerLine[], rng: Rng, p: Pick<FormatBody, 'prompt' | 'conventions' | 'hints' | 'working' | 'explanation' | 'errors'>): FormatBody {
  const answer = ledgerRows(d, lines);
  return {
    ...p,
    title: `Stores ledger: ${d.g.item}`,
    columns: COLUMNS,
    labels: rng.shuffle(answer.filter((r) => !r.given).map((r) => r.label)),
    answer,
    alternatives: {},
  };
}

/** One working line per movement, showing the lots an issue draws on. */
function fifoWorking(d: Perpetual) {
  let layers: Layer[] = [{ ...d.opening }];
  return d.moves.map((m, i) => {
    let text: string;
    if (m.type === 'receipt') {
      layers = [...layers, { qty: m.qty, price: m.price }];
      text = `${qty(m.qty, d.g.unit)} × ${rupees(m.price)} = ${rupees(m.qty * m.price)}`;
    } else {
      const parts: string[] = [];
      let need = m.qty;
      for (const l of layers) {
        if (need === 0) break;
        const take = Math.min(need, l.qty);
        parts.push(`${qty(take, d.g.unit)} × ${rupees(l.price)}`);
        need -= take;
      }
      const { value, left } = fifoTake(layers, m.qty);
      layers = left;
      text = `${parts.join(' + ')} = ${rupees(value)}`;
    }
    const bal = layers.map((l) => `${qty(l.qty, d.g.unit)} at ${rupees(l.price)}`).join(', ');
    return { title: label(d, i + 1), text: `${text}; balance ${bal}, ${rupees(sumOf(layers.map((l) => l.qty * l.price)))}` };
  });
}

export const formatStoresLedgerFifoTemplate: Template<FormatQuestion> = {
  ...meta('A08.format-stores-ledger-fifo', 'c4', 'format', 'complex', 6),
  generate: retrying((rng) => {
    const d = perpetualData(rng, rng.pick([PATTERNS[0], PATTERNS[2], PATTERNS[3]]) as ('R' | 'I')[]);
    if (d === null) return null;
    const lines = fifoLedger(d.opening, d.moves);
    // The key row: the first issue that draws on more than one lot.
    let layers: Layer[] = [{ ...d.opening }];
    let keyRow = -1;
    d.moves.forEach((m, i) => {
      if (m.type === 'receipt') layers = [...layers, { qty: m.qty, price: m.price }];
      else {
        if (keyRow === -1 && (layers[0]?.qty ?? 0) < m.qty) keyRow = i + 1;
        layers = fifoTake(layers, m.qty).left;
      }
    });
    if (keyRow < 2) return null;
    return ledgerBody(d, lines, rng, {
      prompt: rich(perpetualText(d, 'Prepare the stores ledger on the FIFO method. The first two lines are filled in for you.'), [perpetualTable(d)]),
      conventions: [FIFO, 'Enter quantities as plain numbers and values in whole rupees; leave a cell blank where nothing is entered.', WHOLE],
      hints: [
        'After each line, note which lots make up the balance.',
        'An issue takes the oldest lot first; when that runs out, it moves to the next lot at its own price.',
        'Balance ₹ is the sum of the lots still in hand.',
      ],
      working: fifoWorking(d),
      explanation: 'Under FIFO each issue is priced from the oldest lots still in hand, so the balance always consists of the most recent receipts.',
      errors: [
        { value: label(d, keyRow), mistake: 'Priced the whole issue at one lot’s rate.', why: 'This issue is larger than the oldest lot in hand, so part of it comes from the next lot at that lot’s price.', key: true },
      ],
    });
  }),
  verify(q) {
    const { opening, moves } = readPerpetual(q);
    return rowsMatch(q.answer, fifoByUnits(opening, moves), opening, moves) && q.answer.every((r) => r.given === true || q.labels.includes(r.label));
  },
};

export const formatStoresLedgerWamTemplate: Template<FormatQuestion> = {
  ...meta('A08.format-stores-ledger-wam', 'c5', 'format', 'complex', 6),
  generate: retrying((rng) => {
    const d = perpetualData(rng, rng.pick([PATTERNS[0], PATTERNS[1], PATTERNS[2]]) as ('R' | 'I')[]);
    if (d === null) return null;
    const lines = wamLedger(d.opening, d.moves);
    if (lines === null) return null;
    const firstIssueAfterReceipt = d.moves.findIndex((m, i) => m.type === 'issue' && d.moves.slice(0, i).some((x) => x.type === 'receipt'));
    if (firstIssueAfterReceipt + 1 < 2) return null;
    return ledgerBody(d, lines, rng, {
      prompt: rich(
        perpetualText(d, 'Prepare the stores ledger on the weighted average method, working a new average rate after each receipt. The first two lines are filled in for you.'),
        [perpetualTable(d)],
      ),
      conventions: [WAM_PERPETUAL, RATE_2DP, 'Rates are not entered in the ledger; enter quantities as plain numbers and values in whole rupees, and leave a cell blank where nothing is entered.'],
      hints: [
        'After each receipt, rate = balance ₹ / balance quantity, to 2 decimal places.',
        'Price each issue at the latest rate and round the value to the nearest rupee.',
        'Balance ₹ after an issue = balance before − the rounded issue value.',
      ],
      working: lines.slice(1).map((l, i) => ({
        title: label(d, i + 1),
        text:
          l.move.type === 'receipt'
            ? `Balance ${rupees(l.balanceValue)} / ${qty(l.balanceQty, d.g.unit)} = ${rate2(l.rate ?? 0)} per ${d.g.per}`
            : `${qty(l.move.qty, d.g.unit)} × ${rate2(l.rate ?? 0)} = ${rupees(l.value)}; balance ${rupees(l.balanceValue)}`,
      })),
      explanation: 'On the perpetual weighted average method, each receipt changes the average rate; issues are priced at the rate in force on the day of issue.',
      errors: [
        { value: label(d, firstIssueAfterReceipt + 1), mistake: 'Priced the issue at the receipt price instead of the new average.', why: 'After a receipt the new rate is the balance value divided by the balance quantity, which mixes the old and new prices.', key: true },
      ],
    });
  }),
  verify(q) {
    const { opening, moves } = readPerpetual(q);
    return rowsMatch(q.answer, wamExact(opening, moves), opening, moves) && q.answer.every((r) => r.given === true || q.labels.includes(r.label));
  },
};

// ================================================================ c5: periodic weighted average rate

export const wamRateTemplate: Template<NumericQuestion> = {
  ...meta('A08.wam-rate', 'c5', 'numeric', 'easy', 2),
  generate: retrying((rng) => {
    const d = periodicData(rng);
    const pc = periodicClosing(d.layers, d.closing);
    if (pc === null) return null;
    const units = sumOf(d.layers.map((l) => l.qty));
    const purchases = d.layers.slice(1);
    return numericBody({
      unit: 'plain',
      prompt: rich(periodicText(d, 'Find the weighted average cost per unit for the year.'), [periodicTable(d)]),
      conventions: [WAM_PERIODIC, RATE_ANSWER],
      hints: ['Weighted average rate = total cost of goods available / total units available.', 'Include the opening inventory as well as the purchases.'],
      working: [
        { title: 'Goods available', text: `${qty(units, d.g.unit)} costing ${rupees(available(d.layers))}` },
        { title: 'Rate', text: `${rupees(available(d.layers))} / ${qty(units, d.g.unit)} = ${rate2(pc.rate)} per ${d.g.per} (to 2 decimal places)` },
      ],
      explanation: `The weighted average rate weights each price by the units bought at it: ${rupees(available(d.layers))} over ${qty(units, d.g.unit)} gives ${rate2(pc.rate)} per ${d.g.per}.`,
      answer: pc.rate,
      errors: [
        err(simpleAverage(d.layers), 'Took a simple average of the prices.', 'A weighted average gives each price a weight equal to the units bought at it.', true),
        err(available(purchases) / sumOf(purchases.map((l) => l.qty)), 'Left out the opening inventory.', 'The periodic average covers all goods available: opening inventory and purchases.'),
        err(simpleAverage(purchases), 'Averaged the purchase prices only, without weights.', 'Both the opening inventory and the quantities bought at each price count.'),
      ],
    });
  }),
  verify(q) {
    const { layers } = readPeriodic(q);
    const units = sumOf(layers.map((l) => l.qty));
    return near(q.answer, roundTo(sumOf(layers.map((l) => l.qty * l.price)) / units, 2)) && q.display === rate2(q.answer);
  },
};

// ================================================================ c5: periodic weighted average closing value

export const wamPeriodicClosingTemplate: Template<NumericQuestion> = {
  ...meta('A08.wam-periodic-closing', 'c5', 'numeric', 'medium', 3, 2),
  generate: retrying((rng) => {
    const d = periodicData(rng);
    const pc = periodicClosing(d.layers, d.closing);
    if (pc === null) return null;
    const units = sumOf(d.layers.map((l) => l.qty));
    const purchases = d.layers.slice(1);
    return numericBody({
      prompt: rich(periodicText(d, 'Find the value of the closing inventory.'), [periodicTable(d)]),
      conventions: [WAM_PERIODIC, RATE_2DP, 'The net realisable value of the goods is above cost.'],
      hints: ['First find the weighted average rate for all goods available.', 'Multiply the units left by that rate.'],
      working: [
        { title: 'Rate', text: `${rupees(available(d.layers))} / ${qty(units, d.g.unit)} = ${rate2(pc.rate)}` },
        { title: 'Closing inventory', text: `${qty(d.closing, d.g.unit)} × ${rate2(pc.rate)} = ${rupees(pc.value)}` },
      ],
      explanation: `With one average for the period, every unit available, sold or left, carries ${rate2(pc.rate)}. The ${qty(d.closing, d.g.unit)} left are worth ${rupees(pc.value)}.`,
      answer: pc.value,
      errors: [
        err(at2dp(d.closing, simpleAverage(d.layers)), 'Used a simple average of the prices.', 'A weighted average weights each price by the units bought at it.', true),
        err(fifoClosing(d.layers, d.closing), 'Used FIFO.', 'The question asks for the weighted average method.'),
        err(at2dp(d.closing, available(purchases) / sumOf(purchases.map((l) => l.qty))), 'Left the opening inventory out of the average.', 'The periodic average covers the opening inventory and all purchases.'),
        err(d.closing * (d.layers.at(-1)?.price ?? 0), 'Valued the units left at the latest price.', 'The weighted average rate mixes all the prices of the goods available.'),
      ],
    });
  }),
  verify(q) {
    const { layers, closing } = readPeriodic(q);
    const exact = (closing * sumOf(layers.map((l) => l.qty * l.price))) / sumOf(layers.map((l) => l.qty));
    return near(q.answer, roundTo(exact, 0));
  },
};

// ================================================================ c5: perpetual weighted average issue

export const wamPerpetualIssueTemplate: Template<NumericQuestion> = {
  ...meta('A08.wam-perpetual-issue', 'c5', 'numeric', 'medium', 3, 2),
  generate: retrying((rng) => {
    // Receipt, issue, receipt, issue: with both receipts first the perpetual rate equals the period
    // rate, so the key slip would vanish.
    const d = perpetualData(rng, PATTERNS[0] as ('R' | 'I')[]);
    if (d === null) return null;
    const lines = wamLedger(d.opening, d.moves);
    if (lines === null) return null;
    const k = lastIssueIndex(d.moves);
    const issue = d.moves[k];
    const line = lines[k + 1];
    if (issue?.type !== 'issue' || line === undefined) return null;
    const allIn: Layer[] = [d.opening, ...d.moves.flatMap((m) => (m.type === 'receipt' ? [{ qty: m.qty, price: m.price }] : []))];
    const latest = allIn.at(-1) as Layer;
    const fifo = fifoLedger(d.opening, d.moves)[k + 1]?.value ?? NaN;
    return numericBody({
      prompt: rich(perpetualText(d, `Find the value of the issue on ${d.dates[k + 1]}.`), [perpetualTable(d)]),
      conventions: [WAM_PERPETUAL, RATE_2DP],
      hints: ['Work out a new rate after every receipt: balance ₹ / balance quantity.', 'Use the rate in force on the day of the issue.'],
      working: lines.slice(1, k + 2).map((l, i) => ({
        title: label(d, i + 1),
        text:
          l.move.type === 'receipt'
            ? `Balance ${rupees(l.balanceValue)} / ${qty(l.balanceQty, d.g.unit)} = ${rate2(l.rate ?? 0)}`
            : `${qty(l.move.qty, d.g.unit)} × ${rate2(l.rate ?? 0)} = ${rupees(l.value)}; balance ${rupees(l.balanceValue)}`,
      })),
      explanation: `On the perpetual method the rate is recalculated after every receipt. The issue on ${d.dates[k + 1]} is priced at ${rate2(line.rate ?? 0)}: ${rupees(line.value)}.`,
      answer: line.value,
      errors: [
        err(at2dp(issue.qty, periodicRate(allIn)), 'Used one average for the whole month.', 'The perpetual method recalculates the rate after each receipt; a period average is the periodic method.', true),
        err(fifo, 'Priced the issue on FIFO.', 'The question asks for the weighted average method.'),
        err(issue.qty * latest.price, 'Priced the issue at the latest receipt price.', 'After a receipt, the rate is the average of the balance, not the new price.'),
      ],
    });
  }),
  verify(q) {
    const { opening, moves } = readPerpetual(q);
    return near(q.answer, wamExact(opening, moves).issues[lastIssueIndex(moves)] ?? NaN);
  },
};

// ================================================================ c5: perpetual closing (MCQ)

export const mcqPerpetualClosingTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-perpetual-closing', 'c5', 'mcq', 'complex', 1, 2),
  generate: withRetries((rng) => {
    const d = perpetualData(rng, rng.pick([PATTERNS[1], PATTERNS[2]]) as ('R' | 'I')[]);
    if (d === null) return null;
    const lines = wamLedger(d.opening, d.moves);
    if (lines === null) return null;
    const last = lines.at(-1) as LedgerLine;
    const allIn: Layer[] = [d.opening, ...d.moves.flatMap((m) => (m.type === 'receipt' ? [{ qty: m.qty, price: m.price }] : []))];
    const fifo = fifoLedger(d.opening, d.moves).at(-1)?.balanceValue ?? NaN;
    return numericMcq(rng, {
      prompt: rich(perpetualText(d, 'What is the value of the balance at the end of the month?'), [perpetualTable(d)]),
      conventions: [WAM_PERPETUAL, RATE_2DP],
      hints: ['Recalculate the rate after each receipt.', 'Balance ₹ after an issue = balance before − the issue value.'],
      working: lines.slice(1).map((l, i) => ({
        title: label(d, i + 1),
        text:
          l.move.type === 'receipt'
            ? `Balance ${rupees(l.balanceValue)} / ${qty(l.balanceQty, d.g.unit)} = ${rate2(l.rate ?? 0)}`
            : `Issue ${qty(l.move.qty, d.g.unit)} × ${rate2(l.rate ?? 0)} = ${rupees(l.value)}; balance ${rupees(l.balanceValue)}`,
      })),
      explanation: `Working the ledger line by line, with a new rate after each receipt, leaves ${qty(last.balanceQty, d.g.unit)} worth ${rupees(last.balanceValue)}.`,
      answer: last.balanceValue,
      format: RUPEES,
      errors: [
        err(at2dp(last.balanceQty, periodicRate(allIn)), 'Used one average for the whole month.', 'That is the periodic method; the perpetual method recalculates the rate after each receipt.', true),
        err(fifo, 'Used FIFO.', 'The question asks for the weighted average method.'),
        err(last.balanceQty * (allIn.at(-1)?.price ?? 0), 'Valued the balance at the latest receipt price.', 'The balance carries the average rate, not the last price paid.'),
      ],
    });
  }, 80),
  verify(q) {
    const { opening, moves } = readPerpetual(q);
    return answerText(q) === rupees(wamExact(opening, moves).balances.at(-1) ?? NaN);
  },
};

// ================================================================ c5: true/false on FIFO and weighted average

const TF_METHOD_ITEMS: { statement: string; answer: boolean; reason: string; mistake: string; why: string }[] = [
  {
    statement: 'When purchase prices rise steadily through the year, FIFO gives a higher closing inventory than the weighted average method.',
    answer: true,
    reason: 'FIFO leaves the latest, dearer purchases in closing inventory, while the weighted average mixes in the older, cheaper prices.',
    mistake: 'Thought the two methods always give the same closing figure.',
    why: 'FIFO values what is left at the latest prices; the average blends all prices, so in rising prices it is lower.',
  },
  {
    statement: 'Under FIFO, the closing inventory is the same whether the stores ledger is kept on the periodic or the perpetual system.',
    answer: true,
    reason: 'Under FIFO the units left are always the latest units received, whenever the issues are priced.',
    mistake: 'Thought the timing of issues changes the FIFO closing figure.',
    why: 'Whatever the order of issues, the oldest units leave first, so the same latest units remain.',
  },
  {
    statement: 'Under the weighted average method, the periodic and perpetual systems always give the same closing inventory.',
    answer: false,
    reason: 'The perpetual system recalculates the average after each receipt and prices issues at the rate on the day, so its closing figure usually differs from one period average.',
    mistake: 'Treated the perpetual average as the same as the period average.',
    why: 'Issues made before a receipt carry the earlier rate on the perpetual system, which changes what is left.',
  },
  {
    statement: 'On the perpetual weighted average method, a new rate is worked out after each receipt.',
    answer: true,
    reason: 'Each receipt changes the balance value and quantity, so the average rate is recalculated, and issues are priced at the latest rate.',
    mistake: 'Thought the rate is worked out once for the period.',
    why: 'That is the periodic method; the perpetual method keeps a running average.',
  },
  {
    statement: 'A trader may value interchangeable goods on the last-in, first-out (LIFO) basis under AS 2.',
    answer: false,
    reason: 'AS 2 allows only FIFO or the weighted average cost formula for interchangeable items; LIFO is not permitted.',
    mistake: 'Thought any consistent cost formula is allowed.',
    why: 'AS 2 names the formulas that may be used, and LIFO is not one of them.',
  },
  {
    statement: 'The weighted average rate is found by adding the purchase prices and dividing by the number of purchases.',
    answer: false,
    reason: 'That is a simple average. The weighted average divides the total cost of goods available by the total units available.',
    mistake: 'Confused a simple average with a weighted average.',
    why: 'Each price must be weighted by the units bought at it.',
  },
];

export const tfFifoWamTemplate = tfTemplate({
  id: 'A08.tf-fifo-wam',
  conceptId: 'c5',
  difficulty: 'medium',
  items: TF_METHOD_ITEMS.map((item) => () => ({ ...item, working: item.reason })),
  hints: ['Under FIFO what remains is always the latest units.', 'Ask whether the rate is worked once for the period or after every receipt.'],
  judge(t) {
    if (/rise steadily|whether the stores ledger is kept|new rate is worked out after each receipt/.test(t)) return true;
    if (/always give the same closing|last-in, first-out|adding the purchase prices/.test(t)) return false;
    return undefined;
  },
});

// ================================================================ c4: choosing a cost formula

const SPECIFIC = 'Specific identification of the cost of each item';
const FIFO_OR_WAM = 'FIFO or the weighted average cost formula';
const FORMULA_CASES = [
  { text: 'custom-built machines, each made to a particular customer’s order', specific: true },
  { text: 'designer bridal outfits, each stitched to a client’s measurements', specific: true },
  { text: 'plots of land held for sale by a property dealer, each with its own location and price', specific: true },
  { text: 'identical 50 kg bags of cement bought at different prices through the year', specific: false },
  { text: 'standard-size LED bulbs bought in large lots from several suppliers', specific: false },
  { text: 'loose wheat stored together in one silo', specific: false },
] as const;

export const mcqCostFormulaTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-cost-formula', 'c4', 'mcq', 'easy', 1),
  generate: retrying((rng) => {
    const c = rng.pick(FORMULA_CASES);
    const correct = c.specific ? SPECIFIC : FIFO_OR_WAM;
    const other = c.specific ? FIFO_OR_WAM : SPECIFIC;
    return textMcq(rng, {
      prompt: rich(`An inventory consists of ${c.text}. Which cost formula does AS 2 require for it?`),
      conventions: [],
      hints: ['Are the items interchangeable, or does each have its own identity?', 'AS 2 names the formulas it allows.'],
      working: [{ title: 'Interchangeable or not?', text: c.specific ? 'Each item is distinct and is kept for a particular use, so its own cost is identified.' : 'The items are interchangeable, so a cost formula assigns cost: FIFO or weighted average.' }],
      explanation: c.specific
        ? 'Items that are not ordinarily interchangeable, or are made for specific projects, are costed by specific identification of their individual costs.'
        : 'For large numbers of interchangeable items, AS 2 requires FIFO or the weighted average cost formula.',
      correct,
      errors: [
        err(other, c.specific ? 'Applied a cost formula to distinct items.' : 'Tried to identify each interchangeable unit.', c.specific ? 'Formulas such as FIFO are for interchangeable items; distinct items carry their own cost.' : 'Specific identification is for items that are not interchangeable; for identical units it would let the business choose which cost to keep.', true),
        err('Last-in, first-out (LIFO)', 'Chose LIFO.', 'AS 2 does not permit LIFO.'),
        err('Replacement cost on the balance sheet date', 'Chose replacement cost.', 'Replacement cost is not a cost formula; inventory is measured at the lower of cost and net realisable value.'),
        err('A standard cost fixed once and never reviewed', 'Chose an unreviewed standard cost.', 'Standard costs may be used only if they are regularly reviewed and give results close to actual cost.'),
      ],
    });
  }),
  verify(q) {
    const c = FORMULA_CASES.find((x) => q.prompt.text.includes(x.text));
    return c !== undefined && answerText(q) === (c.specific ? SPECIFIC : FIFO_OR_WAM);
  },
};

// ================================================================ c5: set comparing FIFO and weighted average

const SET_FIFO_WAM_VERSION = 2;

export const setFifoWamTemplate: Template<SetQuestion> = {
  ...meta('A08.set-fifo-wam', 'c5', 'set', 'complex', 4, SET_FIFO_WAM_VERSION),
  generate: retrying((rng, ctx) => {
    const d = periodicData(rng, 3);
    const pc = periodicClosing(d.layers, d.closing);
    if (pc === null) return null;
    const total = available(d.layers);
    const fifo = fifoClosing(d.layers, d.closing);
    const id = 'A08.set-fifo-wam';
    const part = (n: number, text: string, answer: number, unit: 'rupees' | 'plain', conventions: string[], errors: CommonError<number>[]): NumericQuestion => ({
      id: `gen:${id}:${SET_FIFO_WAM_VERSION}:${ctx.seed}#${n}`,
      templateId: id,
      topicId: 'A08',
      conceptId: n === 1 ? 'c4' : 'c5',
      kind: 'numeric',
      difficulty: 'complex',
      marks: 1,
      prompt: rich(text),
      conventions,
      hints: [],
      working: [],
      explanation: `The answer is ${unit === 'plain' ? rate2(answer) : rupees(answer)}.`,
      unit,
      answer,
      tolerance: 0,
      display: unit === 'plain' ? rate2(answer) : rupees(answer),
      errors: errors.filter((e) => Math.abs(e.value - answer) > 1e-9 && e.value > 0).map((e) => ({ ...e, value: roundTo(e.value, unit === 'plain' ? 2 : 0) })),
    });
    const units = sumOf(d.layers.map((l) => l.qty));
    return {
      prompt: rich(periodicText(d, 'Answer each part.'), [periodicTable(d)]),
      conventions: ['The net realisable value of the goods is above cost.', RATE_2DP],
      hints: ['FIFO leaves the latest units in closing inventory.', 'The periodic average is total cost of goods available over total units available.'],
      working: [
        { title: 'Goods available', text: `${qty(units, d.g.unit)} costing ${rupees(total)}` },
        { title: 'FIFO closing', text: rupees(fifo) },
        { title: 'Weighted average', text: `${rupees(total)} / ${qty(units, d.g.unit)} = ${rate2(pc.rate)}; ${qty(d.closing, d.g.unit)} × ${rate2(pc.rate)} = ${rupees(pc.value)}` },
        { title: 'Cost of goods sold, weighted average', text: `${rupees(total)} − ${rupees(pc.value)} = ${rupees(total - pc.value)}` },
      ],
      explanation: `FIFO gives a closing inventory of ${rupees(fifo)}; the periodic weighted average gives ${rupees(pc.value)} at ${rate2(pc.rate)} a unit, and a cost of goods sold of ${rupees(total - pc.value)}.`,
      items: [
        part(1, 'Value of the closing inventory on FIFO.', fifo, 'rupees', [FIFO, WHOLE_ANSWER], [err(fifoTake(d.layers, d.closing).value, 'Used the oldest prices.', 'FIFO leaves the latest units.')]),
        part(2, 'Weighted average cost per unit for the year (periodic).', pc.rate, 'plain', [WAM_PERIODIC, RATE_ANSWER], [err(simpleAverage(d.layers), 'Took a simple average.', 'Weight each price by its units.')]),
        part(3, 'Value of the closing inventory on the periodic weighted average method.', pc.value, 'rupees', [WAM_PERIODIC, WHOLE_ANSWER], [err(at2dp(d.closing, simpleAverage(d.layers)), 'Used a simple average.', 'Weight each price by its units.')]),
        part(4, 'Cost of goods sold on the periodic weighted average method.', total - pc.value, 'rupees', [WAM_PERIODIC, WHOLE_ANSWER], [err(total, 'Did not deduct the closing inventory.', 'Only goods sold are charged.')]),
      ],
    };
  }),
  verify(q) {
    const { layers, closing } = readPeriodic(q);
    const total = sumOf(layers.map((l) => l.qty * l.price));
    const units = sumOf(layers.map((l) => l.qty));
    const r = roundTo(total / units, 2);
    const answers = q.items.map((i) => (i.kind === 'numeric' ? i.answer : NaN));
    return (
      q.items.length === 4 &&
      near(answers[0] ?? NaN, sumOf(unitPrices(layers).slice(-closing))) &&
      near(answers[1] ?? NaN, r) &&
      near(answers[2] ?? NaN, roundTo((closing * total) / units, 0)) &&
      near(answers[3] ?? NaN, total - (answers[2] ?? NaN)) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const methodTemplates: Template[] = [
  fifoClosingTemplate,
  fifoIssueValueTemplate,
  mcqFifoCogsTemplate,
  formatStoresLedgerFifoTemplate,
  mcqCostFormulaTemplate,
  wamRateTemplate,
  wamPeriodicClosingTemplate,
  wamPerpetualIssueTemplate,
  mcqPerpetualClosingTemplate,
  formatStoresLedgerWamTemplate,
  tfFifoWamTemplate,
  setFifoWamTemplate,
] as Template[];

