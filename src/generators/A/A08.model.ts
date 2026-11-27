/**
 * A08 inventory arithmetic: FIFO layers, periodic and perpetual weighted average, and the stores
 * ledger built from a list of receipts and issues. Pure functions; templates call them in
 * `generate`, and `verify` recomputes by a different route.
 */
import { roundTo } from '@/engine/math/money';

export interface Layer {
  qty: number;
  price: number;
}

export type Move = { type: 'receipt'; qty: number; price: number } | { type: 'issue'; qty: number };

/** Take `qty` units from the front of the layers (oldest first). Throws when there are too few units. */
export function fifoTake(layers: Layer[], qty: number): { value: number; left: Layer[] } {
  let need = qty;
  let value = 0;
  const left: Layer[] = [];
  for (const l of layers) {
    if (need === 0) {
      left.push({ ...l });
      continue;
    }
    const take = Math.min(need, l.qty);
    value += take * l.price;
    need -= take;
    if (l.qty > take) left.push({ qty: l.qty - take, price: l.price });
  }
  if (need > 0) throw new RangeError(`fifoTake: ${need} units short`);
  return { value, left };
}

/** Value of the latest `qty` units bought: the closing inventory under FIFO. */
export function fifoClosing(layers: Layer[], qty: number): number {
  const reversed = [...layers].reverse();
  return fifoTake(reversed, qty).value;
}

export interface LedgerLine {
  move: Move | { type: 'opening'; qty: number; price: number };
  /** Receipt or issue value (0 on the opening line). */
  value: number;
  balanceQty: number;
  balanceValue: number;
  /** Perpetual weighted average only: the rate used for an issue or set after a receipt (2 decimals). */
  rate?: number;
}

/** Perpetual FIFO stores ledger. Every value is exact (prices are whole rupees). */
export function fifoLedger(opening: Layer, moves: Move[]): LedgerLine[] {
  let layers: Layer[] = [{ ...opening }];
  const out: LedgerLine[] = [
    { move: { type: 'opening', ...opening }, value: opening.qty * opening.price, balanceQty: opening.qty, balanceValue: opening.qty * opening.price },
  ];
  for (const m of moves) {
    if (m.type === 'receipt') {
      layers = [...layers, { qty: m.qty, price: m.price }];
      const bq = layers.reduce((s, l) => s + l.qty, 0);
      const bv = layers.reduce((s, l) => s + l.qty * l.price, 0);
      out.push({ move: m, value: m.qty * m.price, balanceQty: bq, balanceValue: bv });
    } else {
      const { value, left } = fifoTake(layers, m.qty);
      layers = left;
      out.push({ move: m, value, balanceQty: layers.reduce((s, l) => s + l.qty, 0), balanceValue: layers.reduce((s, l) => s + l.qty * l.price, 0) });
    }
  }
  return out;
}

/**
 * Perpetual weighted average stores ledger. After each receipt the rate is the balance value over
 * the balance quantity, rounded to 2 decimals; an issue is valued at the current rate and rounded to
 * the nearest rupee; the balance value falls by the rounded issue value. Returns null when the
 * rounding could change an answer: an issue whose value differs from the exact (unrounded) route, or
 * a rate that sits near a half paisa.
 */
export function wamLedger(opening: Layer, moves: Move[]): LedgerLine[] | null {
  let bq = opening.qty;
  let bv = opening.qty * opening.price;
  let exactBv = bv;
  let r = opening.price;
  const out: LedgerLine[] = [{ move: { type: 'opening', ...opening }, value: bv, balanceQty: bq, balanceValue: bv, rate: r }];
  for (const m of moves) {
    if (m.type === 'receipt') {
      bq += m.qty;
      bv += m.qty * m.price;
      exactBv += m.qty * m.price;
      const raw = bv / bq;
      if (Math.abs(raw * 100 - Math.floor(raw * 100) - 0.5) < 0.05) return null;
      r = roundTo(raw, 2);
      out.push({ move: m, value: m.qty * m.price, balanceQty: bq, balanceValue: bv, rate: r });
    } else {
      if (m.qty > bq) return null;
      const value = roundTo(m.qty * r, 0);
      const exact = (m.qty * exactBv) / bq;
      if (roundTo(exact, 0) !== value) return null;
      const keepRate = roundTo(bv / bq, 2);
      if (keepRate !== r) return null; // the held rate and a recomputed rate must agree
      exactBv -= exact;
      bq -= m.qty;
      bv -= value;
      if (Math.abs(roundTo(exactBv, 0) - bv) > 1e-9) return null;
      out.push({ move: m, value, balanceQty: bq, balanceValue: bv, rate: r });
    }
  }
  return out;
}

/** Periodic weighted average rate: total cost of goods available over total units available. */
export function periodicRate(layers: Layer[]): number {
  const q = layers.reduce((s, l) => s + l.qty, 0);
  const v = layers.reduce((s, l) => s + l.qty * l.price, 0);
  return v / q;
}

/**
 * Closing value at the periodic rate rounded to 2 decimals, rounded to the nearest rupee; null when
 * using the unrounded rate would give a different rupee figure, or the rate sits near a half paisa.
 */
export function periodicClosing(layers: Layer[], closingQty: number): { rate: number; value: number } | null {
  const raw = periodicRate(layers);
  if (Math.abs(raw * 100 - Math.floor(raw * 100) - 0.5) < 0.05) return null;
  const r = roundTo(raw, 2);
  // Units times whole paise, so a value that ends in exactly half a rupee is rounded up, not lost to binary error.
  const value = roundTo((closingQty * Math.round(r * 100)) / 100, 0);
  if (roundTo(closingQty * raw, 0) !== value) return null;
  return { rate: r, value };
}
