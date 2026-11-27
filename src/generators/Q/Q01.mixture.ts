/**
 * Q01 mixture templates (c8): the cost of a mixture, the ratio that gives a target cost
 * (alligation), repeated draw-and-replace, and two mixtures poured together. Each verify works
 * from the printed question by another route: checking the offered ratio against the target cost,
 * simulating every draw, or adding up the litres of each liquid as exact fractions.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { Fraction } from '@/engine/math/fraction';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  AT_COST,
  FIRMS,
  LITRES,
  LOWEST,
  RUPEES,
  WELL_MIXED,
  answerRatio,
  answerText,
  cellsOf,
  coprime,
  err,
  mcqMeta,
  numericMcq,
  person,
  ratio,
  ratioMcq,
  ratioOrNone,
  ratiosIn,
  readNumber,
  rupees,
  shows,
  whole,
  withRetries,
  type McqBody,
} from './Q01.shared';

interface Good {
  name: string;
  /** Lowest and highest cost per kg, and the step. */
  cost: [number, number, number];
}

const GOODS: Good[] = [
  { name: 'tea', cost: [200, 600, 10] },
  { name: 'rice', cost: [40, 120, 2] },
  { name: 'toor dal', cost: [80, 180, 2] },
  { name: 'coffee powder', cost: [400, 900, 10] },
  { name: 'groundnuts', cost: [80, 160, 2] },
  { name: 'cashew pieces', cost: [500, 1000, 10] },
];

// ---------------------------------------------------------------- c8: the cost of a mixture per kg

export const mixturePriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('mixture-cost-per-kg', 'c8', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(GOODS);
    const p1 = rng.step(...g.cost);
    const p2 = rng.step(...g.cost);
    const q1 = rng.step(5, 60, 5);
    const q2 = rng.step(5, 60, 5);
    if (p1 === p2 || q1 === q2) return null;
    const totalCost = q1 * p1 + q2 * p2;
    const answer = totalCost / (q1 + q2);
    if (!Number.isInteger(answer)) return null;
    const firm = rng.pick(FIRMS);
    /** A mixture always costs between its two costs, so a slip outside that range is dropped. */
    const between = (v: number) => (v > Math.min(p1, p2) && v < Math.max(p1, p2) ? v : NaN);
    const text = rng.pick([
      `${firm} mixes the two lots of ${g.name} below. What does the mixture cost per kg?`,
      `To make a blend, ${firm} mixes the two lots of ${g.name} below. Find the cost of the blend per kg.`,
      `${person(rng)} mixes the two lots of ${g.name} below for a stall. What is the cost of the mixture per kg?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Lot', 'Quantity', 'Cost per kg'], [['First', `${q1} kg`, rupees(p1)], ['Second', `${q2} kg`, rupees(p2)]])]),
      conventions: [AT_COST],
      hints: ['Cost of the mixture per kg = total cost ÷ total quantity.', 'Each lot’s cost is its quantity × its cost per kg.'],
      working: [
        { title: 'Total cost', text: `${q1} × ${rupees(p1)} + ${q2} × ${rupees(p2)} = ${rupees(totalCost)}` },
        { title: 'Per kg', text: `${rupees(totalCost)} ÷ ${q1 + q2} kg = ${rupees(answer)}` },
      ],
      explanation: `The ${q1 + q2} kg cost ${rupees(totalCost)} in all, which is ${rupees(answer)} a kg.`,
      answer,
      errors: [
        err(whole((p1 + p2) / 2), 'Averaged the two costs without weighting them by quantity.', `There is more of one lot than the other, so its cost counts for more.`, true),
        err((q2 * p1 + q1 * p2) / (q1 + q2), 'Weighted each cost by the other lot’s quantity.', `${q1} kg go with ${rupees(p1)} and ${q2} kg with ${rupees(p2)}.`),
        err(between(whole(p1 + ((p2 - p1) * q2) / q1)), 'Used the ratio of the two quantities as the share of the second lot.', `The second lot is ${q2} of the ${q1 + q2} kg, not ${q2}/${q1} of the mixture.`),
        err(q1 > q2 ? p1 : p2, 'Took the cost of the larger lot as the cost of the whole mixture.', `The smaller lot, ${Math.min(q1, q2)} kg at ${rupees(q1 > q2 ? p2 : p1)}, also goes into the mixture and pulls its cost towards ${rupees(q1 > q2 ? p2 : p1)}.`),
        err(between(whole(totalCost / Math.max(q1, q2))), 'Divided the total cost by one lot’s quantity only.', `The mixture weighs ${q1 + q2} kg.`),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const [, q1, p1] = cellsOf(q, 0).map(readNumber);
    const [, q2, p2] = cellsOf(q, 1).map(readNumber);
    if (q1 === undefined || q2 === undefined || p1 === undefined || p2 === undefined) return false;
    // Price kilogram by kilogram.
    let cost = 0;
    for (let k = 0; k < q1; k++) cost += p1;
    for (let k = 0; k < q2; k++) cost += p2;
    return shows(q, cost / (q1 + q2));
  },
};

// ---------------------------------------------------------------- c8: alligation, the ratio for a target cost

export const alligationTemplate: Template<McqQuestion> = {
  ...mcqMeta('alligation-ratio', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(GOODS);
    const lo = rng.step(...g.cost);
    const hi = rng.step(...g.cost);
    const mean = rng.step(...g.cost);
    if (!(lo < mean && mean < hi)) return null;
    const correct = ratio(hi - mean, mean - lo);
    const terms = correct.split(':').map(Number);
    if (correct === '1:1' || terms.some((t) => t > 30)) return null;
    const who = person(rng);
    const text = rng.pick([
      `In what ratio must ${g.name} costing ${rupees(lo)} a kg be mixed with ${g.name} costing ${rupees(hi)} a kg so that the mixture costs ${rupees(mean)} a kg?`,
      `${who} wants a mixture of ${g.name} that costs ${rupees(mean)} a kg, using one kind at ${rupees(lo)} a kg and another at ${rupees(hi)} a kg. In what ratio should the cheaper and the dearer kinds be mixed?`,
    ]);
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [AT_COST, 'The ratio is cheaper kind : dearer kind, by weight.', LOWEST],
      hints: ['Alligation: cheaper : dearer = (dearer cost − mean cost) : (mean cost − cheaper cost).', 'Each kind is paired with the difference on the other side of the mean.'],
      working: [
        { title: 'Differences from the mean', text: `${rupees(hi)} − ${rupees(mean)} = ${rupees(hi - mean)}; ${rupees(mean)} − ${rupees(lo)} = ${rupees(mean - lo)}` },
        { title: 'Ratio', text: `cheaper : dearer = ${hi - mean}:${mean - lo} = ${correct}` },
      ],
      explanation: `Mixing in the ratio ${correct}, the saving on the cheaper kind exactly balances the extra on the dearer kind, so the mixture costs ${rupees(mean)} a kg.`,
      correct,
      errors: [
        err(ratio(mean - lo, hi - mean), 'Paired each kind with its own difference from the mean.', 'The cheaper kind takes the dearer kind’s difference, and the other way round.', true),
        err(ratio(lo, hi), 'Took the ratio of the two costs.', 'The ratio comes from the differences between each cost and the mean cost.'),
        err(ratio(hi - mean, hi - lo), 'Compared one difference with the whole gap between the costs.', 'Compare the two differences from the mean with each other.'),
        err(ratio(mean, hi), 'Compared the mean cost with the dearer cost.', 'Alligation uses the differences from the mean, not the costs themselves.'),
      ],
    });
  }, 40),
  verify(q) {
    const amounts = [...q.prompt.text.matchAll(/₹ ([\d,]+) a kg/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const ans = answerRatio(answerText(q));
    if (amounts.length !== 3 || ans.length !== 2) return false;
    // Prompts give the costs as (cheaper, dearer, mean) or (mean, cheaper, dearer).
    const sorted = [...amounts].sort((a, b) => a - b) as [number, number, number];
    const [lo, mean, hi] = sorted;
    const [c, d] = ans as [number, number];
    return c * lo + d * hi === mean * (c + d) && ans.join(':') === ratio(c, d);
  },
};

// ---------------------------------------------------------------- c8: drawing off and replacing

const LIQUIDS = [
  { pure: 'milk', added: 'water', box: 'can' },
  { pure: 'fruit juice', added: 'water', box: 'jar' },
  { pure: 'phenyl', added: 'water', box: 'drum' },
] as const;

export const replacementTemplate: Template<McqQuestion> = {
  ...mcqMeta('draw-and-replace', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const liq = rng.pick(LIQUIDS);
    const V = rng.step(20, 100, 10);
    const x = rng.int(2, Math.floor(V / 4));
    const n = rng.pick([2, 3]);
    const left = (V - x) ** n / V ** (n - 1);
    if (Math.abs(left * 100 - Math.round(left * 100)) > 1e-6) return null;
    const askPure = rng.bool(0.7);
    const answer = askPure ? left : V - left;
    const times = n === 2 ? 'twice' : 'three times';
    const who = person(rng);
    const text = `A ${liq.box} holds ${V} litres of pure ${liq.pure}. ${who} draws off ${x} litres and replaces them with ${liq.added}, and does this ${times} in all. How many litres of ${askPure ? liq.pure : liq.added} are in the ${liq.box} at the end?`;
    const steps = Array.from({ length: n }, (_, k) => roundTo((V - x) ** (k + 1) / V ** k, 6));
    const pureAfter = (draws: number) => (V - x) ** draws / V ** (draws - 1);
    /** A slip is shown only when it is exact to two decimals, as the answer is. */
    const exact2 = (v: number) => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 ? v : NaN);
    const pick = (pure: number) => exact2(askPure ? pure : V - pure);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WELL_MIXED, 'The volume stays the same after each replacement.', 'Volumes in the options are given to two decimal places.'],
      hints: [`Each draw keeps ${V - x}/${V} of the ${liq.pure} that is in the ${liq.box}.`, `${liq.pure[0]?.toUpperCase() ?? ''}${liq.pure.slice(1)} left = ${V} × (1 − ${x}/${V})^${n}.`],
      working: [
        { title: `${liq.pure[0]?.toUpperCase() ?? ''}${liq.pure.slice(1)} after each draw`, text: steps.map((s) => `${s} litres`).join(', ') },
        { title: 'At the end', text: askPure ? `${roundTo(left, 2)} litres of ${liq.pure}` : `${V} − ${roundTo(left, 2)} = ${roundTo(V - left, 2)} litres of ${liq.added}` },
      ],
      explanation: `After the first draw, each later draw takes out some ${liq.added} as well as ${liq.pure}, so the ${liq.pure} falls by the same fraction ${x}/${V} each time, not by ${x} litres.`,
      answer,
      errors: [
        err(pick(V - n * x), `Took ${x} litres of ${liq.pure} off at every draw.`, `After the first replacement each ${x} litres drawn is partly ${liq.added}.`, true),
        err(pick(pureAfter(n - 1)), 'Counted one draw too few.', `The draw is made ${times} in all.`),
        err(pick(pureAfter(n + 1)), 'Counted one draw too many.', `The draw is made ${times} in all.`),
        err(askPure ? V - left : left, `Gave the ${askPure ? liq.added : liq.pure} instead of the ${askPure ? liq.pure : liq.added}.`, `The question asks for the ${askPure ? liq.pure : liq.added}.`),
      ],
      format: LITRES,
    });
  }, 40),
  verify(q) {
    const m = /holds (\d+) litres of pure (.+?)\. .+ draws off (\d+) litres and replaces them with (.+?), and does this (twice|three times) in all\. How many litres of (.+?) are/.exec(q.prompt.text);
    if (!m) return false;
    const V = Number(m[1]);
    const x = Number(m[3]);
    const n = m[5] === 'twice' ? 2 : 3;
    // Simulate each draw with exact fractions.
    let pure = new Fraction(V, 1);
    for (let k = 0; k < n; k++) pure = pure.sub(pure.mul(new Fraction(x, V)));
    const want = m[6] === m[2] ? pure : new Fraction(V, 1).sub(pure);
    return shows(q, want.toNumber());
  },
};

// ---------------------------------------------------------------- c8: two mixtures poured together

const L = (n: number) => `${n} ${n === 1 ? 'litre' : 'litres'}`;

export const twoMixturesTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-mixtures-combined', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c, d] = [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
    if (!coprime(a, b) || !coprime(c, d) || a * d === b * c) return null;
    const V1 = (a + b) * rng.int(1, 6);
    const V2 = (c + d) * rng.int(1, 6);
    if (V1 === V2 || V1 > 60 || V2 > 60) return null;
    const milk = (V1 * a) / (a + b) + (V2 * c) / (c + d);
    const water = V1 + V2 - milk;
    const correct = ratio(milk, water);
    if (correct.split(':').some((t) => Number(t) > 99)) return null;
    const eqMilk = new Fraction(a, a + b).add(new Fraction(c, c + d));
    const eqWater = new Fraction(2, 1).sub(eqMilk);
    const eq = eqMilk.div(eqWater);
    const swapMilk = (V2 * a) / (a + b) + (V1 * c) / (c + d);
    const swapWater = V1 + V2 - swapMilk;
    const text = rng.pick([
      `Can A holds milk and water in the ratio ${a}:${b}, and can B holds milk and water in the ratio ${c}:${d}. ${V1} litres from can A and ${V2} litres from can B are poured into an empty can. What is the ratio of milk to water in it?`,
      `A dairy has two cans. In can A milk and water are in the ratio ${a}:${b}; in can B they are in the ratio ${c}:${d}. ${person(rng)} pours ${V1} litres from can A and ${V2} litres from can B into an empty can. What is the ratio of milk to water in it?`,
    ]);
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST, 'Each can is well mixed.'],
      hints: [`Milk from can A = ${V1} × ${a}/${a + b} litres; milk from can B = ${V2} × ${c}/${c + d} litres.`, 'Add the milk, add the water, then compare.'],
      working: [
        { title: 'From can A', text: `${L((V1 * a) / (a + b))} of milk, ${L((V1 * b) / (a + b))} of water` },
        { title: 'From can B', text: `${L((V2 * c) / (c + d))} of milk, ${L((V2 * d) / (c + d))} of water` },
        { title: 'Together', text: `${L(milk)} of milk : ${L(water)} of water = ${correct}` },
      ],
      explanation: `The new can has ${L(milk)} of milk and ${L(water)} of water, so milk : water = ${correct}.`,
      correct,
      errors: [
        err(ratio(a + c, b + d), 'Added the terms of the two ratios.', 'The ratios describe different amounts of liquid, so add the litres, not the ratio terms.', true),
        err(ratio(eq.numerator, eq.denominator), 'Mixed as if equal amounts were taken from each can.', `${V1} litres come from can A and ${V2} litres from can B.`),
        err(Number.isInteger(swapMilk) && Number.isInteger(swapWater) ? ratioOrNone(swapMilk, swapWater) : '', 'Took the litres from the wrong cans.', `${V1} litres are from can A, whose ratio is ${a}:${b}.`),
        err(ratio(a * c, b * d), 'Compounded the two ratios.', 'Pouring two mixtures together adds the quantities; it does not multiply the ratios.'),
      ],
    });
  }, 40),
  verify(q) {
    const [r1, r2] = ratiosIn(q.prompt.text);
    const m = /(\d+) litres from can A and (\d+) litres from can B/.exec(q.prompt.text);
    const ans = answerRatio(answerText(q));
    if (r1?.length !== 2 || r2?.length !== 2 || !m || ans.length !== 2) return false;
    const v1 = Number(m[1]);
    const v2 = Number(m[2]);
    const share = (r: number[], i: number) => new Fraction(r[i] ?? 0, (r[0] ?? 0) + (r[1] ?? 0));
    const milk = share(r1, 0).mul(new Fraction(v1, 1)).add(share(r2, 0).mul(new Fraction(v2, 1)));
    const water = share(r1, 1).mul(new Fraction(v1, 1)).add(share(r2, 1).mul(new Fraction(v2, 1)));
    const r = milk.div(water);
    return ans[0] === r.numerator && ans[1] === r.denominator;
  },
};
