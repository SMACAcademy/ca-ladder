/**
 * E05 templates on the market: equilibrium from a schedule and from linear functions (c7), the
 * effect of shifts with figures (c8), and producer, consumer and total surplus (c9). Each verify
 * reads the schedule or functions back and tests the shown answer by substituting it.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  FARMERS,
  GOODS,
  LINEAR_MARKET,
  MARKET_FIXED,
  RUPEES,
  answerText,
  amountOf,
  count,
  demandText,
  err,
  figureMcq,
  isWhole,
  market,
  mcqMeta,
  readDemand,
  readSigned,
  readSupply,
  rowOf,
  rupees,
  showsValue,
  supplyText,
  textMcq,
  unitsFormat,
  withRetries,
  type Good,
  type McqBody,
} from './E05.shared';

const pairText = (p: number, q: number, units: string) => `${rupees(p)} and ${count(q)} ${units}`;

// ---------------------------------------------------------------- c7: equilibrium from a schedule

/** A five-price schedule whose quantities meet at row `at`. */
function schedule(rng: Parameters<Template['generate']>[0], good: Good, at: number) {
  const p0 = good.prices[0] as number;
  const h = Math.round(p0 * rng.pick([0.1, 0.2, 0.25]));
  const fall = rng.step(40, 200, 20);
  const rise = rng.step(40, 200, 20);
  const qe = rng.step(800, 3000, 20);
  const prices = [0, 1, 2, 3, 4].map((i) => p0 + i * h);
  const qd = [0, 1, 2, 3, 4].map((i) => qe - (i - at) * fall);
  const qs = [0, 1, 2, 3, 4].map((i) => qe + (i - at) * rise);
  return { prices, qd, qs, fall, rise };
}

export const scheduleEquilibriumTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-from-schedule', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const at = rng.pick([1, 2, 3]);
    const { prices, qd, qs } = schedule(rng, good, at);
    const u = good.units;
    const pr = (i: number) => prices[i] as number;
    const correct = pairText(pr(at), qd[at] as number, u);
    const table1 = table(
      [`Price (per ${good.unit})`, `Quantity demanded (${u})`, `Quantity supplied (${u})`],
      prices.map((p, i) => [rupees(p), count(qd[i] as number), count(qs[i] as number)]),
    );
    return textMcq(rng, {
      prompt: rich(`The weekly demand and supply schedules for ${good.name} in a market are shown below. What are the equilibrium price and quantity?`, [table1]),
      conventions: [MARKET_FIXED],
      hints: ['Look for the price at which the two quantities are equal.'],
      working: [{ title: 'Equal quantities', text: `At ${rupees(pr(at))}, buyers want ${count(qd[at] as number)} and sellers offer ${count(qs[at] as number)}.` }],
      explanation: `Only at ${rupees(pr(at))} is the amount buyers want equal to the amount sellers offer. Above that price there is excess supply, and below it excess demand.`,
      correct,
      errors: [
        err(pairText(pr(at + 1), qs[at + 1] as number, u), 'Stopped at a price where sellers offer more than buyers want.', 'At that price there is excess supply, so the price would fall.', true),
        err(pairText(pr(at - 1), qd[at - 1] as number, u), 'Stopped at a price where buyers want more than sellers offer.', 'At that price there is excess demand, so the price would rise.'),
        err(pairText(pr(4), qs[4] as number, u), 'Took the highest quantity sellers offer.', 'Equilibrium needs buyers and sellers to agree, not the highest offer.'),
        err(pairText(pr(0), qd[0] as number, u), 'Took the highest quantity buyers want.', 'Equilibrium needs buyers and sellers to agree, not the largest demand.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows.length ?? 0;
    for (let r = 0; r < rows; r++) {
      const [p, qd, qs] = rowOf(q, r) as [number, number, number];
      if (qd === qs) return answerText(q).startsWith(`${rupees(p)} and ${count(qd)} `);
    }
    return false;
  },
};

// ---------------------------------------------------------------- c7: equilibrium from functions

export const equilibriumPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-price-from-functions', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const m = market(rng, good);
    if (m === null) return null;
    const { a, b, c, d, pe, qe } = m;
    return figureMcq(rng, {
      prompt: rich(`In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. What is the equilibrium price?`),
      conventions: [LINEAR_MARKET],
      hints: ['At equilibrium, Qd = Qs.', 'Collect the P terms on one side and the plain numbers on the other.'],
      working: [
        { title: 'Set Qd = Qs', text: `${count(a)} − ${b}P = −${count(c)} + ${d}P` },
        { title: 'Collect terms', text: `${count(a)} + ${count(c)} = ${b}P + ${d}P, so ${count(a + c)} = ${b + d}P` },
        { title: 'Price', text: `P = ${count(a + c)} ÷ ${b + d} = ${count(pe)}` },
      ],
      explanation: `At ${rupees(pe)} both functions give ${count(qe)} units, so the market clears there.`,
      answer: pe,
      errors: [
        err((a - c) / (b + d), 'Dropped the minus sign on the supply intercept.', `Moving −${count(c)} across the equals sign makes it +${count(c)}.`, true),
        err(a / (b + d), 'Left out the supply intercept.', 'Every plain number in the two functions counts.'),
        err((a + c) / d, 'Left out the slope of the demand function.', 'Both P terms are collected on one side.'),
        err((a + c) / b, 'Left out the slope of the supply function.', 'Both P terms are collected on one side.'),
        err((a + c) / Math.abs(d - b), 'Subtracted the slopes.', `−${b}P moves across as +${b}P, so the slopes are added.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    const p = readSigned(answerText(q));
    return Math.abs(a - b * p - (i + d * p)) < 1e-6;
  },
};

export const equilibriumQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-quantity-from-functions', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const m = market(rng, good);
    if (m === null) return null;
    const { a, b, c, d, pe, qe } = m;
    const slipPrice = (a - c) / (b + d);
    return figureMcq(rng, {
      prompt: rich(`In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. What is the equilibrium quantity?`),
      conventions: [LINEAR_MARKET],
      hints: ['First find the price at which Qd = Qs.', 'Then put that price into either function.'],
      working: [
        { title: 'Equilibrium price', text: `P = (${count(a)} + ${count(c)}) ÷ (${b} + ${d}) = ${count(pe)}` },
        { title: 'Check in demand', text: `${count(a)} − ${b} × ${count(pe)} = ${count(qe)}` },
        { title: 'Check in supply', text: `−${count(c)} + ${d} × ${count(pe)} = ${count(qe)}` },
      ],
      explanation: `The market clears at ${rupees(pe)}, where both functions give ${count(qe)} units.`,
      answer: qe,
      errors: [
        err(d * pe, 'Left out the supply intercept when substituting.', `Supply at ${rupees(pe)} is ${d} × ${count(pe)} − ${count(c)}.`, true),
        err(a - b * slipPrice, 'Used a price found with the wrong sign on the supply intercept.', `Moving −${count(c)} across the equals sign makes it +${count(c)}.`),
        err(b * pe, 'Took only the price term of the demand function.', `Demand at ${rupees(pe)} is ${count(a)} − ${b} × ${count(pe)}.`),
        err(a + c, 'Added the two intercepts and stopped.', 'That sum is only a step towards the price.'),
        err(d * slipPrice - c, 'Put a price with the wrong sign on the supply intercept into the supply function.', `Moving −${count(c)} across the equals sign makes it +${count(c)}.`),
        err(a - d * pe, 'Used the slope of supply in the demand function.', `Demand at ${rupees(pe)} is ${count(a)} − ${b} × ${count(pe)}.`),
        err(b * pe - c, 'Used the slope of demand in the supply function.', `Supply at ${rupees(pe)} is ${d} × ${count(pe)} − ${count(c)}.`),
        err((d * a) / (b + d) - c, 'Left out the supply intercept when solving for the price, then used the supply function.', 'Every plain number counts when the price is found.'),
        err(a + b * pe, 'Added the price term in the demand function.', 'The price term of demand carries a minus sign.'),
      ],
      format: unitsFormat('units'),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    // Cramer's rule on Q + bP = a and Q − dP = i.
    return showsValue(q, (a * d + i * b) / (b + d));
  },
};

export const excessAtPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('excess-demand-or-supply-at-a-price', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const m = market(rng, good);
    if (m === null) return null;
    const { a, b, c, d, pe } = m;
    const above = rng.bool();
    const p = pe + (above ? 1 : -1) * pe * rng.pick([0.1, 0.2]);
    if (!isWhole(p)) return null;
    const qd = a - b * p;
    const qs = d * p - c;
    if (qd <= 0 || qs <= 0) return null;
    const gap = Math.abs(qd - qs);
    const name = above ? 'supply' : 'demand';
    const way = above ? 'fall' : 'rise';
    const option = (kind: string, n: number, w: string) => `Excess ${kind} of ${count(n)} units; the price tends to ${w}`;
    const correct = option(name, gap, way);
    return textMcq(rng, {
      prompt: rich(`In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. The price stands at ${rupees(p)}. What is the position of the market?`),
      conventions: [LINEAR_MARKET],
      hints: ['Find Qd and Qs at this price.', 'Sellers left with stock cut the price; buyers who cannot get the good bid it up.'],
      working: [
        { title: 'Quantity demanded', text: `${count(a)} − ${b} × ${count(p)} = ${count(qd)}` },
        { title: 'Quantity supplied', text: `−${count(c)} + ${d} × ${count(p)} = ${count(qs)}` },
        { title: 'Gap', text: `${count(Math.max(qd, qs))} − ${count(Math.min(qd, qs))} = ${count(gap)}` },
      ],
      explanation: above
        ? `Sellers offer ${count(gap)} units more than buyers want, so the price tends to fall towards ${rupees(pe)}.`
        : `Buyers want ${count(gap)} units more than sellers offer, so the price tends to rise towards ${rupees(pe)}.`,
      correct,
      errors: [
        err(option(above ? 'demand' : 'supply', gap, above ? 'rise' : 'fall'), 'Mixed up excess demand and excess supply.', above ? 'Qs is above Qd, so there is excess supply.' : 'Qd is above Qs, so there is excess demand.', true),
        err(option(name, gap, above ? 'rise' : 'fall'), 'Moved the price the wrong way.', above ? 'Excess supply pushes the price down.' : 'Excess demand pushes the price up.'),
        err(option(name, qd + qs, way), 'Added the two quantities.', 'The excess is the gap between them.'),
        err(option(name, above ? qs : qd, way), 'Gave one side of the market instead of the gap.', 'The excess is the difference between the two quantities.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    const p = Number(/stands at ₹ ([\d,]+)/.exec(t)?.[1]?.replace(/,/g, ''));
    const qd = a - b * p;
    const qs = i + d * p;
    const want = qs > qd ? 'Excess supply' : 'Excess demand';
    const dir = qs > qd ? 'fall' : 'rise';
    const n = Math.abs(qd - qs);
    return answerText(q) === `${want} of ${count(n)} units; the price tends to ${dir}`;
  },
};

// ---------------------------------------------------------------- c8: a shift shown in a schedule

export const scheduleShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('new-equilibrium-from-schedule', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const at = rng.pick([1, 2, 3]);
    const { prices, qd, qs, fall, rise } = schedule(rng, good, at);
    const up = rng.bool();
    const delta = (up ? 1 : -1) * (fall + rise);
    const after = qs.map((x) => x + delta);
    if (after.some((x) => x <= 0)) return null;
    const to = up ? at - 1 : at + 1;
    const u = good.units;
    const pr = (i: number) => prices[i] as number;
    const q2 = qd[to] as number;
    const why = up ? 'a better method of production' : 'a rise in input prices';
    return textMcq(rng, {
      prompt: rich(`Because of ${why}, the supply of ${good.name} changes as shown below. Demand does not change. What are the new equilibrium price and quantity?`, [
        table(
          [`Price (per ${good.unit})`, `Quantity demanded (${u})`, `Old quantity supplied (${u})`, `New quantity supplied (${u})`],
          prices.map((p, i) => [rupees(p), count(qd[i] as number), count(qs[i] as number), count(after[i] as number)]),
        ),
      ]),
      conventions: [MARKET_FIXED],
      hints: ['Compare the demand column with the new supply column.'],
      working: [
        { title: 'Old equilibrium', text: `${rupees(pr(at))}, where both quantities are ${count(qd[at] as number)}` },
        { title: 'New equilibrium', text: `${rupees(pr(to))}, where demand and new supply are both ${count(q2)}` },
      ],
      explanation: `Supply ${up ? 'increases' : 'decreases'}, so the price ${up ? 'falls' : 'rises'} to ${rupees(pr(to))} and the quantity ${up ? 'rises' : 'falls'} to ${count(q2)} ${u}.`,
      correct: pairText(pr(to), q2, u),
      errors: [
        err(pairText(pr(at), qd[at] as number, u), 'Read the old equilibrium.', 'The old supply column no longer applies.', true),
        err(pairText(pr(at), after[at] as number, u), 'Kept the old price and read the new supply.', 'At the old price the market no longer clears, so the price moves.'),
        err(pairText(pr(to), qs[to] as number, u), 'Used the new price with the old supply column.', 'The quantity at the new equilibrium comes from the new supply column.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows.length ?? 0;
    for (let r = 0; r < rows; r++) {
      const [p, qd, , qs2] = rowOf(q, r) as [number, number, number, number];
      if (qd === qs2) return answerText(q).startsWith(`${rupees(p)} and ${count(qd)} `);
    }
    return false;
  },
};

// ---------------------------------------------------------------- c8: shifts with functions

export const demandShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('new-equilibrium-after-demand-shift', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const m = market(rng, good);
    if (m === null) return null;
    const { a, b, c, d, pe, qe } = m;
    const k = rng.pick([2, 3, 4, 5, 6, 8, 10]);
    const up = rng.bool();
    const s = (b + d) * k;
    if (!up && qe - d * k <= 0) return null;
    const p2 = up ? pe + k : pe - k;
    const q2 = up ? qe + d * k : qe - d * k;
    const a2 = up ? a + s : a - s;
    return figureMcq(rng, {
      prompt: rich(`In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. A change in buyers’ tastes ${up ? 'raises' : 'lowers'} the quantity demanded by ${count(s)} units at every price, and supply does not change. What is the new equilibrium price?`),
      conventions: [LINEAR_MARKET],
      hints: [`The new demand function is Qd = ${count(a2)} − ${b}P.`, 'Set it equal to the unchanged supply function.'],
      working: [
        { title: 'New demand', text: `Qd = ${count(a2)} − ${b}P` },
        { title: 'New equilibrium', text: `${count(a2)} + ${count(c)} = ${b + d}P, so P = ${count(p2)}` },
        { title: 'New quantity', text: `${count(a2)} − ${b} × ${count(p2)} = ${count(q2)}` },
      ],
      explanation: `The old price was ${rupees(pe)}. The shift of ${count(s)} units is shared between a price change and a quantity change, giving ${rupees(p2)} and ${count(q2)} units.`,
      answer: p2,
      errors: [
        err(pe, 'Gave the old equilibrium price.', 'The demand curve has shifted, so the market clears at another price.', true),
        err(up ? pe + s / b : pe - s / b, 'Held the quantity at the old level and read the price from the new demand function.', 'The new price must satisfy the supply function too.'),
        err(up ? pe + s / d : pe - s / d, 'Moved the quantity by the whole shift and read the price from the supply function.', 'The new price is found by solving both functions together.'),
        err(up ? pe - k : pe + k, 'Moved the price the wrong way.', up ? 'Higher demand raises the price.' : 'Lower demand reduces the price.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    const s = Number(/by ([\d,]+) units at every/.exec(t)?.[1]?.replace(/,/g, ''));
    const a2 = /raises the quantity/.test(t) ? a + s : a - s;
    const p = readSigned(answerText(q));
    return Math.abs(a2 - b * p - (i + d * p)) < 1e-6;
  },
};

export const taxShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('new-equilibrium-after-unit-tax', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const m = market(rng, good);
    if (m === null) return null;
    const { a, b, c, d, pe, qe } = m;
    const k = rng.pick([1, 2, 3]);
    const t = (b + d) * k;
    if (t > pe / 2) return null;
    const rise = d * k;
    const p2 = pe + rise;
    const q2 = qe - b * rise;
    if (q2 <= 0) return null;
    return figureMcq(rng, {
      prompt: rich(`In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. The government levies a tax of ${rupees(t)} a unit, collected from sellers. What is the new equilibrium price paid by buyers?`),
      conventions: [LINEAR_MARKET, 'P in the demand function is the price buyers pay. After the tax, sellers keep P − the tax, so supply becomes Qs = −c + d(P − tax).'],
      hints: [`Replace P in the supply function by (P − ${t}).`, 'Then set Qd = Qs again.'],
      working: [
        { title: 'New supply', text: `Qs = −${count(c)} + ${d}(P − ${t}) = −${count(c + d * t)} + ${d}P` },
        { title: 'New equilibrium', text: `${count(a)} + ${count(c + d * t)} = ${b + d}P, so P = ${count(p2)}` },
      ],
      explanation: `Buyers pay ${rupees(p2)} against ${rupees(pe)} before, and sellers keep ${rupees(p2 - t)}. The tax shifts supply to the left, the price rises by less than the tax, and the quantity falls to ${count(q2)} units.`,
      answer: p2,
      errors: [
        err(pe + t, 'Added the whole tax to the old price.', 'The quantity falls as the price rises, so the rise in price is smaller than the tax unless demand does not respond.', true),
        err(pe, 'Left the price unchanged.', 'A tax on sellers shifts the supply curve, so the price changes.'),
        err(pe + t / (b + d), 'Took the tax off the supply function without multiplying it by the slope.', `The tax sits inside the bracket, so it becomes ${d} × ${t} = ${count(d * t)}.`),
        err((a + c + d * t) / d, 'Left out the slope of the demand function.', `After the tax, the P terms are collected as ${b} + ${d}.`),
        err((a + c + d * t) / b, 'Left out the slope of the supply function.', `After the tax, the P terms are collected as ${b} + ${d}.`),
        err(p2 - t, 'Gave the price sellers keep.', 'The question asks for the price buyers pay, which includes the tax.'),
        err(pe - rise, 'Replaced P by (P + tax) in the supply function.', 'Sellers keep less than buyers pay, so the supply function takes (P − tax).'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    const tax = Number(/tax of ₹ ([\d,]+) a unit/.exec(t)?.[1]?.replace(/,/g, ''));
    const p = readSigned(answerText(q));
    return Math.abs(a - b * p - (i + d * (p - tax))) < 1e-6;
  },
};

// ---------------------------------------------------------------- c9: surplus

export const sellerSurplusTemplate: Template<McqQuestion> = {
  ...mcqMeta('producer-surplus-of-a-seller', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const who = rng.pick(FARMERS);
    const p = rng.pick(good.prices);
    const margin = p * rng.pick([0.2, 0.25, 0.3, 0.4, 0.6, 0.75]);
    if (!isWhole(margin)) return null;
    const least = p - margin;
    const n = rng.step(10, 200, 10);
    const surplus = n * margin;
    return figureMcq(rng, {
      prompt: rich(`${who} would be prepared to supply ${good.name} at any price of ${rupees(least)} a ${good.unit} or more. The market price is ${rupees(p)}, and ${who} sells ${amountOf(good, n)} at it. What is the producer surplus on this sale?`),
      conventions: [`Producer surplus = (price received − the least price the seller would accept) × units sold. The least price is the same for every ${good.unit}.`],
      hints: ['Find the gain on one unit first.', 'Multiply by the units sold.'],
      working: [
        { title: 'Gain on one unit', text: `${rupees(p)} − ${rupees(least)} = ${rupees(margin)}` },
        { title: 'On all units', text: `${rupees(margin)} × ${count(n)} = ${rupees(surplus)}` },
      ],
      explanation: `${who} receives ${rupees(margin)} a ${good.unit} more than the least acceptable price, so the producer surplus is ${rupees(surplus)}.`,
      answer: surplus,
      errors: [
        err(p * n, 'Gave the total receipts.', 'Surplus is what is received above the least acceptable price, not the whole amount.', true),
        err(least * n, 'Gave the least amount the seller would accept.', 'Surplus is the excess over that amount.'),
        err(margin, 'Stopped at the gain on one unit.', `The sale is of ${count(n)} units, so multiply.`),
        err((p + least) * n, 'Added the two prices.', 'Surplus uses the difference between the prices.'),
        err(surplus / 2, 'Halved the result as if for a triangle.', 'The least acceptable price is the same for every unit, so the shape is a rectangle: no half.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [least, p] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, ''))) as [number, number];
    const n = Number(/sells ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
    return showsValue(q, n * (p - least));
  },
};

export const surplusListTemplate: Template<McqQuestion> = {
  ...mcqMeta('surplus-from-a-list', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const sellers = rng.bool();
    const p = rng.pick([100, 120, 150, 200, 250]);
    const step = rng.pick([10, 15, 20]);
    const people = rng.shuffle([...FARMERS]).slice(0, 5);
    // Three people trade; the other two have limits beyond the market price.
    const gaps = [3 * step, 2 * step, step];
    const out = [step, 2 * step];
    const limits = sellers ? [...gaps.map((g) => p - g), ...out.map((g) => p + g)] : [...gaps.map((g) => p + g), ...out.map((g) => p - g)];
    const rows = people.map((name, i) => [name, rupees(limits[i] as number)]);
    const inSum = gaps.reduce((s, g) => s + g, 0);
    const outSum = out.reduce((s, g) => s + g, 0);
    const text = sellers
      ? `Five sellers each have one unit of a good. The table shows the least each would accept. The market price is ${rupees(p)}. What is the total producer surplus?`
      : `Five buyers each want one unit of a good. The table shows the most each would pay. The market price is ${rupees(p)}. What is the total consumer surplus?`;
    const person = sellers ? 'A seller' : 'A buyer';
    return figureMcq(rng, {
      prompt: rich(text, [table(['Person', sellers ? 'Least acceptable price' : 'Highest price willing to pay'], rows)]),
      conventions: [
        `${person} trades only if the market price is ${sellers ? 'at or above the least acceptable price' : 'at or below the highest price willing to pay'}.`,
        sellers ? 'Producer surplus of a seller = market price − least acceptable price.' : 'Consumer surplus of a buyer = highest price willing to pay − market price.',
      ],
      hints: ['First decide who actually trades at the market price.', 'Add the gains of those people only.'],
      working: [
        { title: 'Who trades', text: `${gaps.length} people, with gains of ${gaps.map(rupees).join(', ')}` },
        { title: 'Total surplus', text: rupees(inSum) },
      ],
      explanation: `Only those who gain from trade take part, and their gains add up to ${rupees(inSum)}.`,
      answer: inSum,
      errors: [
        err(inSum + outSum, 'Counted the gap for those who do not trade as a gain.', 'People who would lose at the market price do not trade, so they add nothing.', true),
        err(inSum - outSum, 'Subtracted the losses of those who do not trade.', 'People who would lose at the market price stay out, so they lose nothing.'),
        err(p * gaps.length, 'Gave the value of the trades.', 'Surplus is the gain above or below the limits, not price × units.'),
        err(gaps[0] as number, 'Took only the person with the largest gain.', 'Everyone who trades has a surplus, so add them all.'),
        err(inSum / gaps.length, 'Took the average gain.', 'The total is asked for, so add the gains.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const sellers = /producer surplus\?/.test(q.prompt.text);
    const p = Number(/market price is ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    const n = q.prompt.tables?.[0]?.rows.length ?? 0;
    let total = 0;
    for (let r = 0; r < n; r++) {
      const limit = readSigned(q.prompt.tables?.[0]?.rows[r]?.[1]);
      total += Math.max(0, sellers ? p - limit : limit - p);
    }
    return showsValue(q, total);
  },
};

export const socialSurplusTemplate: Template<McqQuestion> = {
  ...mcqMeta('social-surplus-at-equilibrium', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const b = rng.pick([4, 5, 6, 8, 10, 12]);
    const d = rng.pick([4, 5, 6, 8, 10, 12]);
    const k = rng.pick([2, 3, 4, 5, 6, 8, 10]);
    const low = rng.pick(good.prices);
    const pe = low + b * k;
    const high = pe + d * k;
    const qe = b * d * k;
    const a = b * high;
    const c = d * low;
    const cs = (qe * (high - pe)) / 2;
    const ps = (qe * (pe - low)) / 2;
    const ask = rng.pick(['total', 'producer', 'consumer'] as const);
    const answer = ask === 'total' ? cs + ps : ask === 'producer' ? ps : cs;
    if (!isWhole(cs) || !isWhole(ps)) return null;
    const label = ask === 'total' ? 'social surplus (consumer surplus + producer surplus)' : ask === 'producer' ? 'producer surplus' : 'consumer surplus';
    const errors =
      ask === 'total'
        ? [
            err(2 * answer, 'Forgot the half in the area of a triangle.', 'Each surplus is a triangle: ½ × base × height.', true),
            err(cs, 'Gave consumer surplus alone.', 'Social surplus adds producer surplus too.'),
            err(ps, 'Gave producer surplus alone.', 'Social surplus adds consumer surplus too.'),
            err(pe * qe, 'Gave the total spending at equilibrium.', 'Spending is a transfer between buyers and sellers, not a surplus.'),
          ]
        : [
            err(2 * answer, 'Forgot the half in the area of a triangle.', 'Each surplus is a triangle: ½ × base × height.', true),
            err(ask === 'producer' ? cs : ps, `Gave ${ask === 'producer' ? 'consumer' : 'producer'} surplus instead.`, ask === 'producer' ? 'Producer surplus lies between the price and the supply line.' : 'Consumer surplus lies between the demand line and the price.'),
            err(cs + ps, 'Gave the whole social surplus.', 'Only one of the two triangles is asked for.'),
            err(pe * qe, 'Gave the total spending at equilibrium.', 'Spending is a transfer between buyers and sellers, not a surplus.'),
          ];
    return figureMcq(rng, {
      prompt: rich(`In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. What is the ${label} at the equilibrium?`),
      conventions: [
        LINEAR_MARKET,
        'Buyers stop buying at the price where Qd = 0; sellers start selling at the price where Qs = 0.',
        'Consumer surplus is the triangle between the demand line and the price; producer surplus is the triangle between the price and the supply line.',
      ],
      hints: ['Find the equilibrium price and quantity.', 'Find the prices where Qd and Qs are zero.', 'Use ½ × quantity × height of each triangle.'],
      working: [
        { title: 'Equilibrium', text: `P = ${count(a + c)} ÷ ${b + d} = ${count(pe)}, Q = ${count(qe)}` },
        { title: 'Prices at zero quantity', text: `Qd = 0 at ${rupees(high)}; Qs = 0 at ${rupees(low)}` },
        { title: 'Consumer surplus', text: `½ × ${count(qe)} × (${count(high)} − ${count(pe)}) = ${rupees(cs)}` },
        { title: 'Producer surplus', text: `½ × ${count(qe)} × (${count(pe)} − ${count(low)}) = ${rupees(ps)}` },
      ],
      explanation: `Consumer surplus is ${rupees(cs)} and producer surplus is ${rupees(ps)}, so social surplus is ${rupees(cs + ps)}, the largest the market can give.`,
      answer,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    const p = (a - i) / (b + d);
    const n = a - b * p;
    const high = a / b;
    const low = -i / d;
    const value = /social surplus/.test(t) ? (n * (high - low)) / 2 : /producer surplus/.test(t) ? (n * (p - low)) / 2 : (n * (high - p)) / 2;
    return showsValue(q, value);
  },
};
