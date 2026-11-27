/**
 * Q26 relatives and aggregate indices (c1, c3): price and quantity relatives, the simple aggregate,
 * the value index, Laspeyres' and Paasche's price indices, Laspeyres' quantity index and the
 * missing-price problem. Each verify reads the printed table back and works the figures by a
 * different route (row-by-row products, or the percentage change added to 100).
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  BASE_100,
  BASKET_HEAD,
  INDEX,
  INDEX_2DP,
  ITEMS,
  NEAREST_RUPEE,
  PRICES_PER_UNIT,
  RUPEES,
  TOWNS,
  KEEPERS,
  aggregates,
  answerText,
  basePrice,
  basket,
  basketRows,
  cellsOf,
  crossTotal,
  err,
  idx,
  itemLabel,
  laterPrice,
  mcqMeta,
  meanOfRelatives,
  qtyText,
  numericMcq,
  person,
  pickItems,
  readBasket,
  readNumber,
  roundSafe,
  rupees,
  shows,
  sum,
  withRetries,
  yearPair,
  type Item,
  type McqBody,
} from './Q26.shared';

const BASKET_NOTE = 'The basket lists what one household buys in a month.';

// ---------------------------------------------------------------- c1: price relative

export const priceRelativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-relative', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const it = rng.pick(ITEMS);
    const [y0, y1] = yearPair(rng);
    const p0 = basePrice(rng, it);
    const p1 = rng.bool(0.75) ? laterPrice(rng, it, p0, 1.1, 1.8) : laterPrice(rng, it, p0, 0.6, 0.9);
    if (Math.abs(p1 - p0) < 0.1 * p0) return null;
    const rel = roundSafe((100 * p1) / p0, 2);
    if (rel === null) return null;
    const who = person(rng);
    const text = rng.pick([
      `${who} keeps a note of what ${it.name.toLowerCase()} costs in ${rng.pick(TOWNS)}. Taking ${y0} as the base year, what is the price relative for ${y1}?`,
      `The prices below are for ${it.name.toLowerCase()} at a ration shop. Find the price relative of ${y1} with ${y0} as the base year.`,
      `For ${rng.pick(KEEPERS)}, ${who} works out the price relative of ${it.name.toLowerCase()} for ${y1} on base ${y0} = 100. What is it?`,
    ]);
    const change = p1 - p0;
    return numericMcq(rng, {
      prompt: rich(text, [table(['Item (unit)', `Price ${y0}`, `Price ${y1}`], [[itemLabel(it), rupees(p0), rupees(p1)]])]),
      conventions: [BASE_100, INDEX_2DP],
      hints: ['Price relative = current-year price ÷ base-year price × 100.', 'The base-year price goes underneath.'],
      working: [{ title: 'Price relative', text: `${rupees(p1)} ÷ ${rupees(p0)} × 100 = ${idx(rel)}` }],
      explanation: `The ${y1} price is ${idx(rel)}% of the ${y0} price, so the price relative is ${idx(rel)}.`,
      answer: rel,
      errors: [
        err((100 * p0) / p1, 'Put the base-year price on top.', 'A price relative divides the current-year price by the base-year price.', true),
        err(100 + change, 'Added the rupee change in price to 100.', 'A change in rupees is not a change in index points; divide by the base-year price first.'),
        err((100 * change) / p0, 'Gave the percentage change instead of the relative.', 'The relative counts the base-year price as 100, so it is 100 plus the percentage change.'),
        err(100 + (100 * change) / p1, 'Measured the change against the current-year price.', 'Changes in an index are measured against the base year.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const [, p0Cell, p1Cell] = cellsOf(q);
    const p0 = readNumber(p0Cell);
    const p1 = readNumber(p1Cell);
    // The base counts as 100; add the percentage change to it.
    return shows(q, 100 + ((p1 - p0) / p0) * 100);
  },
};

// ---------------------------------------------------------------- c1: quantity relative

export const quantityRelativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('quantity-relative', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const it = rng.pick(ITEMS);
    const [y0, y1] = yearPair(rng);
    const p0 = basePrice(rng, it);
    const p1 = laterPrice(rng, it, p0, 1.05, 1.5);
    const q0 = rng.step(200, 1000, 20);
    const q1 = Math.round((q0 * (0.7 + 0.9 * rng.next())) / 10) * 10;
    if (Math.abs(q1 - q0) < 0.08 * q0) return null;
    const rel = roundSafe((100 * q1) / q0, 2);
    if (rel === null) return null;
    const town = rng.pick(TOWNS);
    const text = rng.pick([
      `A kirana store in ${town} sold the monthly quantities below. Find the quantity relative for ${y1} with ${y0} as the base year.`,
      `${person(rng)} compares a wholesaler’s sales of ${it.name.toLowerCase()} in two years. What is the quantity relative of ${y1} on base ${y0} = 100?`,
      `The table gives the price and the quantity sold of ${it.name.toLowerCase()} by a cooperative store in ${town}. Work out the quantity relative for ${y1}, base ${y0}.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(BASKET_HEAD(y0, y1), [[itemLabel(it), rupees(p0), String(q0), rupees(p1), String(q1)]])]),
      conventions: [BASE_100, INDEX_2DP],
      hints: ['A quantity relative compares quantities only; the prices play no part.', 'Quantity relative = current-year quantity ÷ base-year quantity × 100.'],
      working: [{ title: 'Quantity relative', text: `${q1} ÷ ${q0} × 100 = ${idx(rel)}` }],
      explanation: `The ${y1} quantity is ${idx(rel)}% of the ${y0} quantity, so the quantity relative is ${idx(rel)}.`,
      answer: rel,
      errors: [
        err((100 * q0) / q1, 'Put the base-year quantity on top.', 'A quantity relative divides the current-year quantity by the base-year quantity.', true),
        err((100 * p1) / p0, 'Worked out the price relative instead.', 'The question asks how the quantity changed, so use the quantities.'),
        err((100 * p1 * q1) / (p0 * q0), 'Worked out the value relative: price times quantity.', 'The value relative mixes the change in price with the change in quantity.'),
        err(100 + (100 * (q1 - q0)) / q1, 'Measured the change against the current-year quantity.', 'Changes in an index are measured against the base year.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const b = readBasket(q);
    const [q0 = NaN] = b.q0;
    const [q1 = NaN] = b.q1;
    return shows(q, 100 + ((q1 - q0) * 100) / q0);
  },
};

// ---------------------------------------------------------------- c1: simple aggregate

export const simpleAggregateTemplate: Template<McqQuestion> = {
  ...mcqMeta('simple-aggregate', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const items = pickItems(rng, 4);
    const [y0, y1] = yearPair(rng);
    const p0 = items.map((it) => basePrice(rng, it));
    const p1 = items.map((it, i) => laterPrice(rng, it, p0[i] as number, 0.95, 1.6));
    const s0 = sum(p0);
    const s1 = sum(p1);
    const index = roundSafe((100 * s1) / s0, 2);
    if (index === null) return null;
    const text = rng.pick([
      `${person(rng)} lists the prices of four items in ${rng.pick(TOWNS)}. Find the simple aggregative price index for ${y1} with ${y0} as the base year.`,
      `Using the simple aggregative method, work out the price index for ${y1} on base ${y0} = 100 from the prices below.`,
      `For ${rng.pick(KEEPERS)}, the prices of four household items were collected in ${y0} and ${y1}. What is the simple aggregative price index for ${y1}, base ${y0}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Item (unit)', `Price ${y0}`, `Price ${y1}`], items.map((it, i) => [itemLabel(it), rupees(p0[i] as number), rupees(p1[i] as number)]))]),
      conventions: [BASE_100, 'Use the simple aggregative method: no weights.', INDEX_2DP],
      hints: ['Add up the prices in each year.', 'Index = total of current-year prices ÷ total of base-year prices × 100.'],
      working: [
        { title: `Total ${y0}`, text: `${p0.map(rupees).join(' + ')} = ${rupees(s0)}` },
        { title: `Total ${y1}`, text: `${p1.map(rupees).join(' + ')} = ${rupees(s1)}` },
        { title: 'Index', text: `${rupees(s1)} ÷ ${rupees(s0)} × 100 = ${idx(index)}` },
      ],
      explanation: `The ${y1} prices add up to ${idx(index)}% of the ${y0} prices, so the simple aggregative index is ${idx(index)}.`,
      answer: index,
      errors: [
        err((100 * s0) / s1, 'Put the base-year total on top.', 'The index divides the current-year total by the base-year total.', true),
        err(meanOfRelatives(p0, p1), 'Averaged the price relatives instead of dividing the totals.', 'That is the simple average of relatives, a different method from the simple aggregate.'),
        err((100 * s1) / s0 - 100, 'Gave the percentage rise instead of the index.', 'The index counts the base year as 100, so it is 100 plus the percentage rise.'),
        err(100 + (s1 - s0), 'Added the rupee rise in the totals to 100.', 'A rise in rupees is not a rise in index points; divide by the base-year total first.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const { p0, p1 } = readBasket(q);
    let top = 0;
    let bottom = 0;
    p0.forEach((p, i) => {
      bottom += p;
      top += p1[i] ?? NaN;
    });
    return shows(q, (top / bottom) * 100);
  },
};

// ---------------------------------------------------------------- c3 / c1: weighted aggregates from a full basket

type Method = 'laspeyres' | 'paasche' | 'value';

const METHOD_NAME: Record<Method, string> = {
  laspeyres: 'Laspeyres’ price index',
  paasche: 'Paasche’s price index',
  value: 'value index',
};

function weightedAggregateTemplate(name: string, conceptId: string, method: Method): Template<McqQuestion> {
  return {
    ...mcqMeta(name, conceptId, 'easy'),
    generate: withRetries((rng): McqBody | null => {
      const n = rng.pick([3, 4]);
      const rows = basket(rng, n);
      const [y0, y1] = yearPair(rng);
      const a = aggregates(rows);
      const answer = roundSafe(a[method], 2);
      if (answer === null) return null;
      const town = rng.pick(TOWNS);
      const label = METHOD_NAME[method];
      // 'the value index', but 'Laspeyres’ price index' with no article.
      const named = method === 'value' ? `the ${label}` : label;
      const text = rng.pick([
        `${person(rng)} records a household’s monthly basket in ${town} for ${y0} and ${y1}. Find ${named} for ${y1} with ${y0} as the base year.`,
        `From the prices and quantities below, work out ${named} for ${y1} on base ${y0} = 100.`,
        `For ${rng.pick(KEEPERS)}, a household basket was priced in ${y0} and ${y1}. What is ${named} for ${y1}, base ${y0}?`,
      ]);
      const [num, den, numLabel, denLabel] =
        method === 'laspeyres'
          ? [a.p1q0, a.p0q0, 'Σp₁q₀', 'Σp₀q₀']
          : method === 'paasche'
            ? [a.p1q1, a.p0q1, 'Σp₁q₁', 'Σp₀q₁']
            : [a.p1q1, a.p0q0, 'Σp₁q₁', 'Σp₀q₀'];
      const errors =
        method === 'laspeyres'
          ? [
              err(a.paasche, 'Used current-year quantities as weights.', 'That is Paasche’s index; Laspeyres’ weights are the base-year quantities.', true),
              err((100 * a.p0q0) / a.p1q0, 'Put Σp₀q₀ on top.', 'The current-year prices go in the numerator.'),
              err(a.simple, 'Ignored the quantities.', 'That is the simple aggregate; Laspeyres’ index weights each price by its base-year quantity.'),
              err(a.value, 'Used each year’s own quantities.', 'That is the value index, which mixes the change in quantity with the change in price.'),
            ]
          : method === 'paasche'
            ? [
                err(a.laspeyres, 'Used base-year quantities as weights.', 'That is Laspeyres’ index; Paasche’s weights are the current-year quantities.', true),
                err((100 * a.p0q1) / a.p1q1, 'Put Σp₀q₁ on top.', 'The current-year prices go in the numerator.'),
                err(a.simple, 'Ignored the quantities.', 'That is the simple aggregate; Paasche’s index weights each price by its current-year quantity.'),
                err(a.value, 'Used each year’s own quantities.', 'That is the value index, which mixes the change in quantity with the change in price.'),
              ]
            : [
                err(a.laspeyres, 'Kept the base-year quantities in the current year.', 'That is Laspeyres’ price index; a value index lets both prices and quantities change.', true),
                err(a.paasche, 'Used the current-year quantities in both years.', 'That is Paasche’s price index; a value index uses each year’s own quantities.'),
                err((100 * a.p0q0) / a.p1q1, 'Put the base-year value on top.', 'The current-year value goes in the numerator.'),
                err(a.simple, 'Added the prices and ignored the quantities.', 'Value is price times quantity for each item.'),
              ];
      return numericMcq(rng, {
        prompt: rich(text, [table(BASKET_HEAD(y0, y1), basketRows(rows))]),
        conventions: [BASE_100, PRICES_PER_UNIT, BASKET_NOTE, INDEX_2DP],
        hints:
          method === 'value'
            ? ['Value = price × quantity, worked out for each year with that year’s own figures.', 'Value index = Σp₁q₁ ÷ Σp₀q₀ × 100.']
            : method === 'laspeyres'
              ? ['Laspeyres’ weights are the base-year quantities q₀.', 'Index = Σp₁q₀ ÷ Σp₀q₀ × 100.']
              : ['Paasche’s weights are the current-year quantities q₁.', 'Index = Σp₁q₁ ÷ Σp₀q₁ × 100.'],
        working: [
          { title: numLabel, text: `${rupees(num)}` },
          { title: denLabel, text: `${rupees(den)}` },
          { title: 'Index', text: `${rupees(num)} ÷ ${rupees(den)} × 100 = ${idx(answer)}` },
        ],
        explanation: `${named.charAt(0).toUpperCase()}${named.slice(1)} is ${numLabel} ÷ ${denLabel} × 100 = ${idx(answer)}.`,
        answer,
        errors,
        format: INDEX,
      });
    }),
    verify(q) {
      const { p0, q0, p1, q1 } = readBasket(q);
      if (method === 'laspeyres') return shows(q, (crossTotal(q0, p1) / crossTotal(q0, p0)) * 100);
      if (method === 'paasche') return shows(q, (crossTotal(q1, p1) / crossTotal(q1, p0)) * 100);
      return shows(q, (crossTotal(q1, p1) / crossTotal(q0, p0)) * 100);
    },
  };
}

export const laspeyresTemplate = weightedAggregateTemplate('laspeyres-price', 'c3', 'laspeyres');
export const paascheTemplate = weightedAggregateTemplate('paasche-price', 'c3', 'paasche');
export const valueIndexTemplate = weightedAggregateTemplate('value-index', 'c1', 'value');

// ---------------------------------------------------------------- c3: Laspeyres' quantity index

export const laspeyresQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('laspeyres-quantity', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const rows = basket(rng, rng.pick([3, 4]), { qtyLo: 0.7, qtyHi: 1.6 });
    const [y0, y1] = yearPair(rng);
    const a = aggregates(rows);
    const answer = roundSafe(a.qLaspeyres, 2);
    if (answer === null) return null;
    const q0s = sum(rows.map((r) => r.q0));
    const q1s = sum(rows.map((r) => r.q1));
    const text = rng.pick([
      `${person(rng)} wants to know how much more, or less, a household in ${rng.pick(TOWNS)} consumes. Find Laspeyres’ quantity index for ${y1} with ${y0} as the base year.`,
      `From the basket below, work out Laspeyres’ quantity index for ${y1} on base ${y0} = 100.`,
      `${rng.pick(KEEPERS).replace(/^a /, 'A ')} measures the change in the volume of a household’s purchases. What is Laspeyres’ quantity index for ${y1}, base ${y0}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(BASKET_HEAD(y0, y1), basketRows(rows))]),
      conventions: [BASE_100, PRICES_PER_UNIT, 'Laspeyres’ quantity index weights the quantities by base-year prices.', INDEX_2DP],
      hints: ['In a quantity index the quantities change and the prices are the weights.', 'Laspeyres’ quantity index = Σq₁p₀ ÷ Σq₀p₀ × 100.'],
      working: [
        { title: 'Σq₁p₀', text: rupees(a.p0q1) },
        { title: 'Σq₀p₀', text: rupees(a.p0q0) },
        { title: 'Index', text: `${rupees(a.p0q1)} ÷ ${rupees(a.p0q0)} × 100 = ${idx(answer)}` },
      ],
      explanation: `Valuing both years’ quantities at ${y0} prices, the ${y1} basket is ${idx(answer)}% of the ${y0} basket.`,
      answer,
      errors: [
        err(a.laspeyres, 'Worked out Laspeyres’ price index instead.', 'A quantity index keeps the prices fixed and lets the quantities change.', true),
        err(a.qPaasche, 'Used current-year prices as the weights.', 'That is Paasche’s quantity index; Laspeyres’ uses base-year prices.'),
        err((100 * a.p0q0) / a.p0q1, 'Put Σq₀p₀ on top.', 'The current-year quantities go in the numerator.'),
        err((100 * q1s) / q0s, 'Added the quantities and ignored the prices.', 'Kilograms, litres and bars cannot be added; the prices turn each quantity into rupees first.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const { p0, q0, q1 } = readBasket(q);
    return shows(q, (crossTotal(p0, q1) * 100) / crossTotal(p0, q0));
  },
};

// ---------------------------------------------------------------- c3: missing price from a Laspeyres' index

/** Base totals that make Σp₁q₀ ÷ Σp₀q₀ × 100 come out to at most two decimals. */
const EXACT_TOTALS = [1000, 1250, 2000, 2500];

export const missingPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('missing-price-laspeyres', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s0 = rng.pick(EXACT_TOTALS);
    const [a, b, c] = pickItems(rng, 3) as [Item, Item, Item];
    const pa = basePrice(rng, a);
    const pb = basePrice(rng, b);
    const qa = rng.int(a.qty[0], a.qty[1]);
    const qb = rng.int(b.qty[0], b.qty[1]);
    const rest = s0 - pa * qa - pb * qb;
    if (rest <= 0) return null;
    // The third item's base price and quantity must multiply to what is left of the total.
    const fits: [number, number][] = [];
    for (let q = c.qty[0]; q <= c.qty[1]; q++) {
      const p = rest / q;
      if (Number.isInteger(p) && p >= c.price[0] * 0.8 && p <= c.price[1] * 1.2) fits.push([p, q]);
    }
    if (fits.length === 0) return null;
    const [pc, qc] = rng.pick(fits);
    const [y0, y1] = yearPair(rng);
    const pa1 = laterPrice(rng, a, pa, 1.0, 1.5);
    const pb1 = laterPrice(rng, b, pb, 1.0, 1.5);
    const x = Math.round(pc * (1.05 + 0.5 * rng.next()));
    if (x === pc) return null;
    const s1 = pa1 * qa + pb1 * qb + x * qc;
    const L = (100 * s1) / s0;
    if (Math.abs(L * 100 - Math.round(L * 100)) > 1e-6) return null;
    const known = pa1 * qa + pb1 * qb;
    const order = rng.shuffle([0, 1, 2]);
    const lines = [
      [itemLabel(a), rupees(pa), String(qa), rupees(pa1)],
      [itemLabel(b), rupees(pb), String(qb), rupees(pb1)],
      [itemLabel(c), rupees(pc), String(qc), 'x'],
    ];
    const text = rng.pick([
      `Laspeyres’ price index for ${y1} on base ${y0} = 100 is ${idx(L)} for the basket below. One ${y1} price, marked x, is missing. Find x.`,
      `${person(rng)} has lost one current price from a basket whose Laspeyres’ index for ${y1} (base ${y0}) is ${idx(L)}. What was the price x of ${c.name.toLowerCase()} in ${y1}?`,
      `For the basket below, Laspeyres’ index for ${y1} is ${idx(L)}, base ${y0}. Work out the missing ${y1} price x.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Item (unit)', `Price ${y0}`, `Quantity ${y0}`, `Price ${y1}`], order.map((i) => lines[i] as string[]))]),
      conventions: [BASE_100, PRICES_PER_UNIT, 'Laspeyres’ index uses base-year quantities as weights.', NEAREST_RUPEE],
      hints: ['Laspeyres’ index = Σp₁q₀ ÷ Σp₀q₀ × 100, so Σp₁q₀ = index × Σp₀q₀ ÷ 100.', 'Take off the known items’ p₁q₀, then divide by the missing item’s quantity.'],
      working: [
        { title: 'Σp₀q₀', text: rupees(s0) },
        { title: 'Σp₁q₀ needed', text: `${idx(L)} × ${rupees(s0)} ÷ 100 = ${rupees(s1)}` },
        { title: 'Known items', text: `${rupees(pa1)} × ${qa} + ${rupees(pb1)} × ${qb} = ${rupees(known)}` },
        { title: 'x', text: `(${rupees(s1)} − ${rupees(known)}) ÷ ${qc} = ${rupees(x)}` },
      ],
      explanation: `The basket must cost ${rupees(s1)} at ${y1} prices; ${rupees(s1 - known)} of that is ${c.name.toLowerCase()}, so x = ${rupees(x)} a ${c.unit}.`,
      answer: x,
      errors: [
        err((pc * L) / 100, 'Assumed the missing item rose at the rate of the whole index.', 'Each item moves at its own rate; the index only fixes the total Σp₁q₀.', true),
        err(s1 - known, 'Did not divide by the item’s base-year quantity.', `${rupees(s1 - known)} is the cost of ${qtyText(qc, c.unit)}, not of one.`),
        err((L / 100) * (pa + pb + pc) - pa1 - pb1, 'Ignored the quantities and used the simple aggregate.', 'A Laspeyres’ index weights each price by its base-year quantity.'),
        err(((100 * s0) / L - known) / qc, 'Took Σp₁q₀ as Σp₀q₀ × 100 ÷ index.', 'Σp₁q₀ = index × Σp₀q₀ ÷ 100: the current total is the larger when the index is above 100.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const L = Number(/is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1]);
    const { p0, q0, p1 } = readBasket(q);
    let base = 0;
    let knownNow = 0;
    let missingQty = NaN;
    p0.forEach((p, i) => {
      base += p * (q0[i] ?? NaN);
      if (Number.isNaN(p1[i])) missingQty = q0[i] ?? NaN;
      else knownNow += (p1[i] ?? NaN) * (q0[i] ?? NaN);
    });
    const x = ((L / 100) * base - knownNow) / missingQty;
    // The answer, put back in the basket, must give the stated index.
    const back = Number(/\d[\d,]*/.exec(answerText(q))?.[0].replace(/,/g, ''));
    return shows(q, x) && Math.abs(((knownNow + back * missingQty) * 100) / base - L) < 1e-6;
  },
};
