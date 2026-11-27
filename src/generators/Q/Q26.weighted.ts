/**
 * Q26 averages of relatives (c2) and the crossed formulas (c4): the simple and weighted averages of
 * price relatives, the family budget method, a missing weight, Fisher's ideal index (from a basket
 * or from the two indices it combines), Marshall-Edgeworth's index and Paasche's index worked back
 * from Fisher's. Each verify reads the printed figures back and works by a different route.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  BASE_100,
  BASKET_HEAD,
  COUNT,
  INDEX,
  INDEX_2DP,
  PRICES_PER_UNIT,
  TOWNS,
  KEEPERS,
  aggregates,
  basket,
  basketRows,
  crossTotal,
  err,
  geoMeanOfRelatives,
  idx,
  itemLabel,
  mcqMeta,
  meanOfRelatives,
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
import type { Rng } from '../rng';

/** Relatives that give a whole-rupee current price from a base price that is a multiple of ₹ 20. */
const RELATIVES = [90, 95, 105, 110, 115, 120, 125, 130, 135, 140, 150, 160, 175, 180];

/** A base price that is a multiple of ₹ 20 within the item's range. */
function roundBasePrice(rng: Rng, it: Item): number {
  const lo = Math.max(20, Math.ceil(it.price[0] / 20) * 20);
  const hi = Math.floor(it.price[1] / 20) * 20;
  return lo > hi ? 20 * Math.max(1, Math.round(it.price[0] / 20)) : rng.step(lo, hi, 20);
}

/** Items with base prices on a ₹ 20 grid and current prices that make whole-number relatives. */
function relativeBasket(rng: Rng, n: number) {
  const items = pickItems(rng, n);
  const p0 = items.map((it) => roundBasePrice(rng, it));
  const rel = items.map(() => rng.pick(RELATIVES));
  const p1 = p0.map((p, i) => (p * (rel[i] as number)) / 100);
  return { items, p0, p1, rel };
}

// ---------------------------------------------------------------- c2: simple average of relatives

export const meanOfRelativesTemplate: Template<McqQuestion> = {
  ...mcqMeta('simple-mean-of-relatives', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const { items, p0, p1, rel } = relativeBasket(rng, 4);
    if (new Set(rel).size < 3) return null;
    const [y0, y1] = yearPair(rng);
    const answer = sum(rel) / 4;
    const text = rng.pick([
      `${person(rng)} collects the prices of four items in ${rng.pick(TOWNS)}. Find the price index for ${y1} on base ${y0} = 100 by the simple arithmetic mean of price relatives.`,
      `Using the simple average of price relatives (arithmetic mean), work out the index for ${y1} with ${y0} as the base year.`,
      `For ${rng.pick(KEEPERS)}, find the simple arithmetic mean of price relatives for ${y1}, base ${y0}, from the prices below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Item (unit)', `Price ${y0}`, `Price ${y1}`], items.map((it, i) => [itemLabel(it), rupees(p0[i] as number), rupees(p1[i] as number)]))]),
      conventions: [BASE_100, 'Use the simple arithmetic mean of the price relatives: no weights.', INDEX_2DP],
      hints: ['Price relative of each item = p₁ ÷ p₀ × 100.', 'Add the four relatives and divide by 4.'],
      working: [
        { title: 'Relatives', text: rel.map((r) => idx(r)).join(', ') },
        { title: 'Mean', text: `(${rel.join(' + ')}) ÷ 4 = ${idx(answer)}` },
      ],
      explanation: `Each item’s own change counts equally: the mean of the four price relatives is ${idx(answer)}.`,
      answer,
      errors: [
        err((100 * sum(p1)) / sum(p0), 'Divided the total of current prices by the total of base prices.', 'That is the simple aggregate, in which dearer items count for more; the question asks for the mean of the relatives.', true),
        err(meanOfRelatives(p1, p0), 'Put the base-year price on top in each relative.', 'Each relative is the current-year price over the base-year price.'),
        err(sum(rel) / 3, 'Divided by one item fewer than there are.', 'There are four relatives, so divide their total by 4.'),
        err(geoMeanOfRelatives(p0, p1), 'Took the geometric mean of the relatives.', 'The question asks for the arithmetic mean.'),
        err(answer - 100, 'Gave the average rise instead of the index.', 'The index counts the base year as 100, so it is 100 plus the average rise.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const { p0, p1 } = readBasket(q);
    // Average the percentage changes, then add the base of 100.
    const changes = p0.map((p, i) => (((p1[i] ?? NaN) - p) / p) * 100);
    return shows(q, 100 + sum(changes) / changes.length);
  },
};

// ---------------------------------------------------------------- c2: weighted average of relatives

export const weightedRelativesTemplate: Template<McqQuestion> = {
  ...mcqMeta('weighted-mean-of-relatives', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const { items, p0, p1, rel } = relativeBasket(rng, 4);
    const w = items.map(() => rng.int(1, 12));
    if (new Set(rel).size < 3 || new Set(w).size < 3) return null;
    const [y0, y1] = yearPair(rng);
    const W = sum(w);
    const rw = rel.map((r, i) => r * (w[i] as number));
    const answer = roundSafe(sum(rw) / W, 2);
    if (answer === null) return null;
    const text = rng.pick([
      `${person(rng)} gives each item a weight for its importance in a household budget in ${rng.pick(TOWNS)}. Find the weighted arithmetic mean of price relatives for ${y1}, base ${y0}.`,
      `Work out the index for ${y1} on base ${y0} = 100 as the weighted average of price relatives, with the weights shown.`,
      `For ${rng.pick(KEEPERS)}, find the weighted mean of price relatives for ${y1} (base ${y0} = 100) from the table below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [
        table(
          ['Item (unit)', `Price ${y0}`, `Price ${y1}`, 'Weight'],
          items.map((it, i) => [itemLabel(it), rupees(p0[i] as number), rupees(p1[i] as number), String(w[i])]),
        ),
      ]),
      conventions: [BASE_100, 'Use the weighted arithmetic mean of the price relatives, with the weights given.', INDEX_2DP],
      hints: ['Find each price relative R = p₁ ÷ p₀ × 100.', 'Index = ΣRW ÷ ΣW.'],
      working: [
        { title: 'Relatives', text: rel.map((r) => idx(r)).join(', ') },
        { title: 'ΣRW', text: `${rel.map((r, i) => `${r} × ${w[i]}`).join(' + ')} = ${sum(rw)}` },
        { title: 'Index', text: `${sum(rw)} ÷ ${W} = ${idx(answer)}` },
      ],
      explanation: `Each relative counts in proportion to its weight: ΣRW ÷ ΣW = ${sum(rw)} ÷ ${W} = ${idx(answer)}.`,
      answer,
      errors: [
        err(sum(rel) / 4, 'Ignored the weights.', 'That is the simple mean of relatives; the weights make the more important items count for more.', true),
        err(sum(rw) / 100, 'Divided ΣRW by 100 instead of by the total of the weights.', `The weights add up to ${W}, not 100.`),
        err((100 * crossTotal(p1, w)) / crossTotal(p0, w), 'Weighted the prices instead of the price relatives.', 'The weights apply to each item’s relative, so a cheap item’s change counts as much as a dear one’s of the same weight.'),
        err(sum(rw) / W - 100, 'Gave the weighted average rise instead of the index.', 'The index counts the base year as 100.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    let top = 0;
    let bottom = 0;
    for (const r of rows) {
      const [p0, p1, w] = r.slice(1).map(readNumber) as [number, number, number];
      top += (p1 / p0) * 100 * w;
      bottom += w;
    }
    return shows(q, top / bottom);
  },
};

// ---------------------------------------------------------------- c2: family budget method

export const familyBudgetTemplate: Template<McqQuestion> = {
  ...mcqMeta('family-budget-method', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const { items, p0, p1, rel } = relativeBasket(rng, 4);
    if (new Set(rel).size < 3) return null;
    const q0 = items.map((it) => rng.int(it.qty[0], it.qty[1]));
    const [y0, y1] = yearPair(rng);
    const v = p0.map((p, i) => p * (q0[i] as number));
    const rv = rel.map((r, i) => r * (v[i] as number));
    const answer = roundSafe(sum(rv) / sum(v), 2);
    if (answer === null) return null;
    const currentValue = p1.map((p, i) => p * (q0[i] as number));
    const town = rng.pick(TOWNS);
    const text = rng.pick([
      `A survey of households in ${town} gives the base-year quantities and the prices below. Find the cost of living index for ${y1} (base ${y0} = 100) by the family budget method.`,
      `${person(rng)} prepares a consumer price index for ${y1} on base ${y0} = 100 by the family budget method. What is the index?`,
      `For ${rng.pick(KEEPERS)}, work out the cost of living index for ${y1}, base ${y0}, by the family budget method from the data below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [
        table(
          ['Item (unit)', `Quantity ${y0}`, `Price ${y0}`, `Price ${y1}`],
          items.map((it, i) => [itemLabel(it), String(q0[i]), rupees(p0[i] as number), rupees(p1[i] as number)]),
        ),
      ]),
      conventions: [BASE_100, PRICES_PER_UNIT, 'In the family budget method the weights are the base-year values p₀q₀.', INDEX_2DP],
      hints: ['Weight of each item V = p₀q₀; relative R = p₁ ÷ p₀ × 100.', 'Index = ΣRV ÷ ΣV.'],
      working: [
        { title: 'Weights V = p₀q₀', text: v.map(rupees).join(', ') },
        { title: 'Relatives R', text: rel.map((r) => idx(r)).join(', ') },
        { title: 'Index', text: `ΣRV ÷ ΣV = ${sum(rv)} ÷ ${sum(v)} = ${idx(answer)}` },
      ],
      explanation: `Weighting each relative by what the household spent on the item in ${y0} gives ${idx(answer)}.`,
      answer,
      errors: [
        err(crossTotal(rel, q0) / sum(q0), 'Used the quantities as weights instead of the base-year values.', 'The family budget method weights each relative by the money spent on the item, p₀q₀.', true),
        err(sum(rel) / 4, 'Ignored the weights.', 'That is the simple mean of relatives; the family budget method weights each item by its share of spending.'),
        err(crossTotal(rel, currentValue) / sum(currentValue), 'Weighted by spending at current-year prices.', 'The weights are the base-year values p₀q₀.'),
        err((100 * sum(p1)) / sum(p0), 'Added the prices and ignored the quantities.', 'That is the simple aggregate; each item must be weighted by its base-year value.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const { p0, q0, p1 } = readBasket(q);
    // Weighted by base values, the mean of relatives equals Σp₁q₀ ÷ Σp₀q₀ × 100.
    return shows(q, (crossTotal(p1, q0) / crossTotal(p0, q0)) * 100);
  },
};

// ---------------------------------------------------------------- c2: missing weight

const GROUPS = ['Food', 'Clothing', 'Fuel and lighting', 'House rent', 'Miscellaneous'] as const;

export const missingWeightTemplate: Template<McqQuestion> = {
  ...mcqMeta('missing-weight', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = 4;
    const groups = rng.shuffle(GROUPS).slice(0, n);
    const total = rng.pick([50, 100]);
    const w: number[] = [];
    for (let i = 0; i < n - 1; i++) w.push(rng.int(Math.round(total * 0.08), Math.round(total * 0.4)));
    const last = total - sum(w);
    if (last < total * 0.08 || last > total * 0.5) return null;
    w.push(last);
    const rel = groups.map(() => rng.step(95, 220, 5));
    const I = sum(rel.map((r, i) => r * (w[i] as number))) / total;
    const k = rng.int(0, n - 1);
    const rk = rel[k] as number;
    const wk = w[k] as number;
    if (rk - I < 8) return null;
    const known = w.filter((_, i) => i !== k);
    const knownRW = sum(rel.map((r, i) => (i === k ? 0 : r * (w[i] as number))));
    const [y0, y1] = yearPair(rng);
    const text = rng.pick([
      `The consumer price index for ${y1} (base ${y0} = 100) is ${idx(I)}, worked out as the weighted mean of the group indices below. One weight, w, is missing. Find w.`,
      `${person(rng)} knows that the weighted average of the group indices below is ${idx(I)} for ${y1}, base ${y0}. What is the missing weight w?`,
      `For ${rng.pick(KEEPERS)}, the weighted mean of the group indices below comes to ${idx(I)}. Work out the missing weight w.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Group', `Index ${y1}`, 'Weight'], groups.map((g, i) => [g, idx(rel[i] as number), i === k ? 'w' : String(w[i])]))]),
      conventions: [BASE_100, 'The index is the weighted arithmetic mean of the group indices.'],
      hints: ['ΣIW ÷ ΣW = overall index, and both totals include the missing weight w.', 'Collect the terms in w on one side.'],
      working: [
        { title: 'Equation', text: `(${knownRW} + ${rk}w) ÷ (${sum(known)} + w) = ${idx(I)}` },
        { title: 'Rearrange', text: `${rk}w − ${idx(I)}w = ${idx(I)} × ${sum(known)} − ${knownRW}` },
        { title: 'w', text: `${idx(I * sum(known) - knownRW)} ÷ ${idx(rk - I)} = ${wk}` },
      ],
      explanation: `A weight of ${wk} on the group at ${rk} lifts the weighted mean of the others to exactly ${idx(I)}.`,
      answer: wk,
      errors: [
        err((I * sum(known) - knownRW) / rk, 'Left w out of the total of the weights.', 'The overall index divides by all the weights, the missing one included.', true),
        err((I * sum(known) - knownRW) / (rk - 100), 'Measured the group’s index from 100 instead of from the overall index.', `Rearranging gives w × (${rk} − ${idx(I)}), not w × (${rk} − 100).`),
        err(total, 'Gave the total of all the weights.', 'The question asks for the one missing weight.'),
        err(sum(known) / (n - 1), 'Took the average of the other weights.', 'The weight must be worked out from the index, not guessed from the others.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const I = Number(/is (\d+(?:\.\d+)?)|to (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.slice(1).find((s) => s !== undefined));
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const w = Number(/\d+/.exec(q.options.find((o) => o.id === q.answer)?.text ?? '')?.[0]);
    // Put the answer back in and recompute the weighted mean.
    let top = 0;
    let bottom = 0;
    for (const r of rows) {
      const g = readNumber(r[1]);
      const weight = r[2] === 'w' ? w : readNumber(r[2]);
      top += g * weight;
      bottom += weight;
    }
    return Math.abs(top / bottom - I) < 1e-6;
  },
};

// ---------------------------------------------------------------- c4: Fisher's index from Laspeyres' and Paasche's

export const fisherFromIndicesTemplate: Template<McqQuestion> = {
  ...mcqMeta('fisher-from-two-indices', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const L = rng.int(110, 190);
    const P = L + (rng.bool(0.2) ? 1 : -1) * rng.int(30, 60);
    if (P < 100 || P > 220) return null;
    const F = roundSafe(Math.sqrt(L * P), 2);
    if (F === null) return null;
    const [y0, y1] = yearPair(rng);
    const text = rng.pick([
      `For a basket of goods in ${rng.pick(TOWNS)}, Laspeyres’ price index for ${y1} is ${L} and Paasche’s is ${P}, both on base ${y0} = 100. What is Fisher’s ideal index?`,
      `${person(rng)} has worked out Laspeyres’ index (${L}) and Paasche’s index (${P}) for ${y1}, base ${y0}. Find Fisher’s ideal price index.`,
      `Laspeyres’ and Paasche’s price indices for ${y1} on base ${y0} are ${L} and ${P}. Work out Fisher’s ideal index.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [BASE_100, INDEX_2DP],
      hints: ['Fisher’s ideal index is the geometric mean of Laspeyres’ and Paasche’s indices.', 'F = √(L × P).'],
      working: [
        { title: 'Product', text: `${L} × ${P} = ${L * P}` },
        { title: 'Square root', text: `√${L * P} = ${idx(F)}` },
      ],
      explanation: `Fisher’s ideal index is √(L × P) = √(${L} × ${P}) = ${idx(F)}.`,
      answer: F,
      errors: [
        err((L + P) / 2, 'Took the arithmetic mean of the two indices.', 'Fisher’s index is their geometric mean, the square root of the product.', true),
        err((2 * L * P) / (L + P), 'Took the harmonic mean of the two indices.', 'Fisher’s index is the geometric mean.'),
        err((L * P) / 100, 'Multiplied the indices but did not take the square root.', 'The geometric mean of two figures is the square root of their product.'),
        err(Math.max(L, P), 'Took the larger of the two indices.', 'Fisher’s index lies between the two; it combines both.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    // The two indices are the only three-digit numbers in the prompt (years have four digits).
    const [L = NaN, P = NaN] = [...q.prompt.text.matchAll(/\b(\d{3})\b/g)].map((m) => Number(m[1]));
    // The geometric mean by logarithms: half the sum of the logs.
    return shows(q, Math.exp((Math.log(L) + Math.log(P)) / 2));
  },
};

// ---------------------------------------------------------------- c4: Fisher's and Marshall-Edgeworth's indices from a basket

function crossedTemplate(name: string, method: 'fisher' | 'marshall'): Template<McqQuestion> {
  const label = method === 'fisher' ? 'Fisher’s ideal price index' : 'Marshall-Edgeworth’s price index';
  return {
    ...mcqMeta(name, 'c4', 'medium'),
    generate: withRetries((rng): McqBody | null => {
      const rows = basket(rng, 3, { qtyLo: 0.5, qtyHi: 1.8 });
      const [y0, y1] = yearPair(rng);
      const a = aggregates(rows);
      const answer = roundSafe(a[method], 2);
      if (answer === null) return null;
      const text = rng.pick([
        `${person(rng)} prices a household basket in ${rng.pick(TOWNS)} in ${y0} and ${y1}. Find ${label} for ${y1} with ${y0} as the base year.`,
        `From the basket below, work out ${label} for ${y1} on base ${y0} = 100.`,
        `For ${rng.pick(KEEPERS)}, what is ${label} for ${y1}, base ${y0}, from the data below?`,
      ]);
      const working =
        method === 'fisher'
          ? [
              { title: 'Laspeyres', text: `Σp₁q₀ ÷ Σp₀q₀ × 100 = ${rupees(a.p1q0)} ÷ ${rupees(a.p0q0)} × 100 = ${idx(a.laspeyres)}` },
              { title: 'Paasche', text: `Σp₁q₁ ÷ Σp₀q₁ × 100 = ${rupees(a.p1q1)} ÷ ${rupees(a.p0q1)} × 100 = ${idx(a.paasche)}` },
              { title: 'Fisher', text: `√(${idx(a.laspeyres)} × ${idx(a.paasche)}) = ${idx(answer)}` },
            ]
          : [
              { title: 'Numerator', text: `Σp₁q₀ + Σp₁q₁ = ${rupees(a.p1q0)} + ${rupees(a.p1q1)} = ${rupees(a.p1q0 + a.p1q1)}` },
              { title: 'Denominator', text: `Σp₀q₀ + Σp₀q₁ = ${rupees(a.p0q0)} + ${rupees(a.p0q1)} = ${rupees(a.p0q0 + a.p0q1)}` },
              { title: 'Index', text: `${rupees(a.p1q0 + a.p1q1)} ÷ ${rupees(a.p0q0 + a.p0q1)} × 100 = ${idx(answer)}` },
            ];
      const errors =
        method === 'fisher'
          ? [
              err(a.laspeyres, 'Stopped at Laspeyres’ index.', 'Fisher’s index combines Laspeyres’ and Paasche’s: the square root of their product.', true),
              err(a.paasche, 'Stopped at Paasche’s index.', 'Fisher’s index combines Laspeyres’ and Paasche’s: the square root of their product.'),
              err((a.laspeyres + a.paasche) / 2, 'Took the arithmetic mean of Laspeyres’ and Paasche’s indices.', 'Fisher’s index is their geometric mean.'),
              err((a.laspeyres * a.paasche) / 100, 'Multiplied the two indices but did not take the square root.', 'The geometric mean of two figures is the square root of their product.'),
              err(10000 / a.fisher, 'Put the base-year prices on top in both ratios.', 'The current-year prices go in the numerators.'),
            ]
          : [
              err(a.laspeyres, 'Used only the base-year quantities as weights.', 'That is Laspeyres’ index; Marshall-Edgeworth weights each price by q₀ + q₁.', true),
              err(a.paasche, 'Used only the current-year quantities as weights.', 'That is Paasche’s index; Marshall-Edgeworth weights each price by q₀ + q₁.'),
              err(10000 / a.marshall, 'Put the base-year prices on top.', 'The current-year prices go in the numerator.'),
              err((a.laspeyres + a.paasche) / 2, 'Averaged Laspeyres’ and Paasche’s indices.', 'Marshall-Edgeworth adds the quantities before weighting; it is not the mean of the two indices.'),
              err(a.value, 'Used each year’s own quantities.', 'That is the value index, which mixes the change in quantity with the change in price.'),
            ];
      return numericMcq(rng, {
        prompt: rich(text, [table(BASKET_HEAD(y0, y1), basketRows(rows))]),
        conventions: [BASE_100, PRICES_PER_UNIT, INDEX_2DP],
        hints:
          method === 'fisher'
            ? ['Work out Laspeyres’ index (base-year quantities) and Paasche’s (current-year quantities).', 'Fisher’s index = √(L × P).']
            : ['Marshall-Edgeworth weights each price by q₀ + q₁.', 'Index = (Σp₁q₀ + Σp₁q₁) ÷ (Σp₀q₀ + Σp₀q₁) × 100.'],
        working,
        explanation:
          method === 'fisher'
            ? `Fisher’s ideal index is the geometric mean of Laspeyres’ ${idx(a.laspeyres)} and Paasche’s ${idx(a.paasche)}: ${idx(answer)}.`
            : `Weighting each price by the quantities of both years together gives ${idx(answer)}.`,
        answer,
        errors,
        format: INDEX,
      });
    }),
    verify(q) {
      const { p0, q0, p1, q1 } = readBasket(q);
      if (method === 'fisher') {
        // Product of the four totals under one square root.
        return shows(q, 100 * Math.sqrt((crossTotal(p1, q0) * crossTotal(p1, q1)) / (crossTotal(p0, q0) * crossTotal(p0, q1))));
      }
      const both = q0.map((x, i) => x + (q1[i] ?? NaN));
      return shows(q, (crossTotal(p1, both) / crossTotal(p0, both)) * 100);
    },
  };
}

export const fisherTableTemplate = crossedTemplate('fisher-from-basket', 'fisher');
export const marshallTemplate = crossedTemplate('marshall-edgeworth', 'marshall');

// ---------------------------------------------------------------- c4: Paasche's index worked back from Fisher's

export const paascheFromFisherTemplate: Template<McqQuestion> = {
  ...mcqMeta('paasche-from-fisher', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const F = rng.int(110, 170);
    const L = F + (rng.bool() ? 1 : -1) * rng.int(12, 30);
    if (L < 100) return null;
    const P = roundSafe((F * F) / L, 2);
    if (P === null || P < 90) return null;
    const [y0, y1] = yearPair(rng);
    const text = rng.pick([
      `For a basket priced in ${rng.pick(TOWNS)}, Fisher’s ideal index for ${y1} is ${F} and Laspeyres’ index is ${L}, both on base ${y0} = 100. Find Paasche’s index.`,
      `${person(rng)} knows Fisher’s ideal index (${F}) and Laspeyres’ index (${L}) for ${y1}, base ${y0}. What is Paasche’s price index?`,
      `Fisher’s ideal price index for ${y1} on base ${y0} is ${F}; Laspeyres’ is ${L}. Work out Paasche’s index.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [BASE_100, INDEX_2DP],
      hints: ['F = √(L × P), so F² = L × P.', 'P = F² ÷ L.'],
      working: [
        { title: 'Square Fisher’s index', text: `${F}² = ${F * F}` },
        { title: 'Paasche', text: `${F * F} ÷ ${L} = ${idx(P)}` },
      ],
      explanation: `Since Fisher’s index is √(L × P), Paasche’s index is F² ÷ L = ${F * F} ÷ ${L} = ${idx(P)}.`,
      answer: P,
      errors: [
        err(2 * F - L, 'Treated Fisher’s index as the arithmetic mean of Laspeyres’ and Paasche’s.', 'Fisher’s index is their geometric mean, so P = F² ÷ L.', true),
        err((L * L) / F, 'Squared Laspeyres’ index instead of Fisher’s.', 'F² = L × P, so it is Fisher’s index that is squared.'),
        err((100 * F) / L, 'Divided Fisher’s index by Laspeyres’.', 'Square Fisher’s index first: P = F² ÷ L.'),
        err(Math.sqrt(F * L), 'Took the square root of Fisher’s × Laspeyres’.', 'Fisher’s index is already the square root; undo it by squaring.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const nums = [...q.prompt.text.matchAll(/(?:is |\()(\d{3})\b/g)].map((m) => Number(m[1]));
    const [F = NaN, L = NaN] = nums;
    // Put Paasche's back: √(L × P) must give Fisher's index again.
    const P = Number(/\d+(\.\d+)?/.exec(q.options.find((o) => o.id === q.answer)?.text ?? '')?.[0]);
    return shows(q, (F / L) * F) && Math.abs(Math.sqrt(L * P) - F) < 0.01;
  },
};

