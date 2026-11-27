/**
 * Q26 tests of adequacy worked with figures (c5): the time reversal test to turn an index round,
 * the factor reversal test to find Fisher's quantity index from the value ratio, and Fisher's
 * quantity index from a basket. Each verify takes the other route through the test.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  BASE_100,
  BASKET_HEAD,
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
  idx,
  idx2,
  mcqMeta,
  numericMcq,
  person,
  ratio4,
  readBasket,
  roundSafe,
  rupees,
  shows,
  withRetries,
  yearPair,
  type McqBody,
} from './Q26.shared';

// ---------------------------------------------------------------- c5: time reversal

export const timeReversalTemplate: Template<McqQuestion> = {
  ...mcqMeta('time-reversal-turn-round', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const x = rng.step(112, 190, 0.5);
    const answer = roundSafe(10000 / x, 2);
    if (answer === null) return null;
    const [y0, y1] = yearPair(rng);
    const method = rng.pick(['Fisher’s ideal index', 'Marshall-Edgeworth’s index']);
    const text = rng.pick([
      `${method} for ${y1} on base ${y0} = 100 is ${idx(x)}. What is the same index for ${y0} on base ${y1} = 100?`,
      `${person(rng)} finds ${method} for ${y1}, with ${y0} as the base year, to be ${idx(x)}. Find the index for ${y0} with ${y1} as the base year.`,
      `For a basket priced in ${rng.pick(TOWNS)}, ${method} for ${y1} (base ${y0}) is ${idx(x)}. Turn it round: what is the index for ${y0} on base ${y1}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [BASE_100, `${method} satisfies the time reversal test.`, INDEX_2DP],
      hints: ['Time reversal test: P₀₁ × P₁₀ = 1 when both are written as ratios.', `As index numbers: P₁₀ = 100 × 100 ÷ P₀₁.`],
      working: [
        { title: 'As a ratio', text: `P₀₁ = ${idx(x)} ÷ 100 = ${ratio4(x / 100)}` },
        { title: 'Turn round', text: `P₁₀ = 1 ÷ ${ratio4(x / 100)}, so the index is 100 × 100 ÷ ${idx(x)} = ${idx2(answer)}` },
      ],
      explanation: `Under the time reversal test the two indices, as ratios, multiply to 1: 10000 ÷ ${idx(x)} = ${idx2(answer)}.`,
      answer,
      errors: [
        err(200 - x, `Took the rise of ${idx(x - 100)} points off 100.`, 'Turning an index round divides into 100 × 100; it does not subtract the rise.', true),
        err(x - 100, 'Gave the rise in the index instead of the index.', 'The question asks for the index on the new base.'),
        err(x, 'Assumed the index is the same in both directions.', 'If prices rose from one year to the other, they fell going the other way.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const x = Number(/is (\d+(?:\.\d+)?)|be (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.slice(1).find((s) => s !== undefined));
    // Turn round as a ratio: one over the forward ratio, then back to an index.
    return shows(q, (1 / (x / 100)) * 100);
  },
};

// ---------------------------------------------------------------- c5: factor reversal with the totals

export const factorReversalTemplate: Template<McqQuestion> = {
  ...mcqMeta('factor-reversal-quantity', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const F = rng.int(110, 150);
    const Q = rng.step(95, 140, 5);
    if (Q === 100) return null;
    const V = (F * Q) / 100;
    const t0 = rng.step(20000, 90000, 2000);
    const t1 = (t0 * V) / 100;
    if (!Number.isInteger(t1)) return null;
    const [y0, y1] = yearPair(rng);
    const text = rng.pick([
      `A household in ${rng.pick(TOWNS)} spent ${rupees(t0)} on its basket in ${y0} and ${rupees(t1)} in ${y1}. Fisher’s ideal price index for ${y1} (base ${y0}) is ${F}. Using the factor reversal test, find Fisher’s quantity index.`,
      `For a basket, Σp₀q₀ = ${rupees(t0)} and Σp₁q₁ = ${rupees(t1)}. Fisher’s price index for ${y1} on base ${y0} is ${F}. What is Fisher’s quantity index?`,
      `${person(rng)} knows that Fisher’s price index for ${y1} is ${F} (base ${y0} = 100) and that spending on the basket went from ${rupees(t0)} to ${rupees(t1)}. Work out Fisher’s quantity index.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [BASE_100, 'Fisher’s ideal index satisfies the factor reversal test.', INDEX_2DP],
      hints: ['Factor reversal test: P₀₁ × Q₀₁ = Σp₁q₁ ÷ Σp₀q₀, with the indices as ratios.', 'Find the value ratio first, then divide by the price ratio.'],
      working: [
        { title: 'Value ratio', text: `${rupees(t1)} ÷ ${rupees(t0)} = ${ratio4(V / 100)}` },
        { title: 'Price ratio', text: `${F} ÷ 100 = ${ratio4(F / 100)}` },
        { title: 'Quantity index', text: `${ratio4(V / 100)} ÷ ${ratio4(F / 100)} × 100 = ${idx2(Q)}` },
      ],
      explanation: `The value ratio ${ratio4(V / 100)} is the price ratio times the quantity ratio, so Fisher’s quantity index is ${idx2(Q)}.`,
      answer: Q,
      errors: [
        err(
          V - F + 100,
          `Subtracted the ${F - 100}% rise in prices from the ${idx(V - 100)}% rise in spending.`,
          'The test multiplies the two ratios; percentage rises do not simply subtract.',
          true,
        ),
        err((100 * F) / V, 'Divided the price index by the value index.', 'Q₀₁ = value ratio ÷ price ratio.'),
        err((V * F) / 100, 'Multiplied the value index by the price index.', 'The value ratio is the product of the price and quantity ratios, so divide by the price ratio.'),
        err(V, 'Gave the value index.', 'The value index mixes price and quantity; the question asks for the quantity part only.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const [t0 = NaN, t1 = NaN] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const F = Number(/index for \d{4}(?: \(base \d{4}\)| on base \d{4})? is (\d+)/.exec(q.prompt.text)?.[1]);
    // The quantity ratio is the value ratio divided by the price ratio.
    return shows(q, (t1 / t0 / (F / 100)) * 100);
  },
};

// ---------------------------------------------------------------- c5: Fisher's quantity index from a basket

export const fisherQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('fisher-quantity-index', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const rows = basket(rng, 3, { qtyLo: 0.6, qtyHi: 1.7 });
    const [y0, y1] = yearPair(rng);
    const a = aggregates(rows);
    const fq = Math.sqrt(a.qLaspeyres * a.qPaasche);
    const answer = roundSafe(fq, 2);
    if (answer === null) return null;
    const text = rng.pick([
      `${person(rng)} wants the change in the volume of a household’s purchases in ${rng.pick(TOWNS)}. Find Fisher’s ideal quantity index for ${y1} with ${y0} as the base year.`,
      `From the basket below, work out Fisher’s quantity index for ${y1} on base ${y0} = 100.`,
      `For ${rng.pick(KEEPERS)}, what is Fisher’s ideal quantity index for ${y1}, base ${y0}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(BASKET_HEAD(y0, y1), basketRows(rows))]),
      conventions: [BASE_100, PRICES_PER_UNIT, INDEX_2DP],
      hints: [
        'In a quantity index the prices are the weights: Laspeyres’ uses p₀, Paasche’s uses p₁.',
        'Fisher’s quantity index = √(Σq₁p₀ ÷ Σq₀p₀ × Σq₁p₁ ÷ Σq₀p₁) × 100.',
        'Check: Fisher’s price index × quantity index = value ratio (factor reversal test).',
      ],
      working: [
        { title: 'Laspeyres’ quantity index', text: `${rupees(a.p0q1)} ÷ ${rupees(a.p0q0)} × 100 = ${idx(a.qLaspeyres)}` },
        { title: 'Paasche’s quantity index', text: `${rupees(a.p1q1)} ÷ ${rupees(a.p1q0)} × 100 = ${idx(a.qPaasche)}` },
        { title: 'Fisher’s quantity index', text: `√(${idx(a.qLaspeyres)} × ${idx(a.qPaasche)}) = ${idx(answer)}` },
      ],
      explanation: `Fisher’s quantity index is the geometric mean of Laspeyres’ and Paasche’s quantity indices: ${idx(answer)}.`,
      answer,
      errors: [
        err((100 * a.value) / a.laspeyres, 'Divided the value index by Laspeyres’ price index.', 'Only Fisher’s price index satisfies the factor reversal test; dividing by Laspeyres’ gives Paasche’s quantity index.', true),
        err(a.fisher, 'Worked out Fisher’s price index instead.', 'A quantity index lets the quantities change and keeps prices as weights.'),
        err(a.qLaspeyres, 'Stopped at Laspeyres’ quantity index.', 'Fisher’s index is the square root of Laspeyres’ times Paasche’s.'),
        err(a.value, 'Gave the value index.', 'The value index mixes the change in prices with the change in quantities.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const { p0, q0, p1, q1 } = readBasket(q);
    // Factor reversal route: value ratio ÷ Fisher's price ratio.
    const value = crossTotal(p1, q1) / crossTotal(p0, q0);
    const price = Math.sqrt((crossTotal(p1, q0) / crossTotal(p0, q0)) * (crossTotal(p1, q1) / crossTotal(p0, q1)));
    return shows(q, (value / price) * 100);
  },
};
