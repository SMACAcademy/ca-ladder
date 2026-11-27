/**
 * Q07 bond templates: the words (c1), yearly interest (c1), price against face value (c1), a change
 * in the required rate (c1) and the price from coupons and face (c2). Prices use the factors a
 * question prints; each verify also values the bond payment by payment, one period at a time.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { discountBySteps } from './Q06.math';
import {
  BOND_TERMS,
  BOND_TERMS_HALF,
  BOND_VALUE,
  FACTORS_GIVEN,
  FINAL_ROUND,
  FIRMS,
  NEAREST_RUPEE,
  RUPEES,
  annuityFactor,
  answerText,
  discountFactor,
  err,
  f4,
  mcqMeta,
  numericMcq,
  person,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  termsTemplate,
  textMcq,
  withRetries,
  yearRate,
  years,
  type McqBody,
  type Term,
} from './Q07.shared';
import type { Rng } from '../rng';

const FACES = [1000, 5000, 10000, 50000, 100000];
const COUPONS = [6, 7, 8, 9, 10, 11, 12];
const REQUIRED = [6, 8, 9, 10, 12, 14, 15];

/** A nominal rate and a required rate at least one point apart. */
function ratePair(rng: Rng): [number, number] {
  const c = rng.pick(COUPONS);
  return [c, rng.pick(REQUIRED.filter((y) => Math.abs(y - c) >= 1))];
}

const bondTable = (face: number, c: number, y: number, n: number) =>
  table(['Face value', 'Nominal rate', 'Required rate', 'Term'], [[rupees(face), yearRate(c), yearRate(y), years(n)]]);

/** The bond valued payment by payment at the required rate; `per` payments a year. */
function valueBySteps(face: number, cPct: number, yPct: number, n: number, per = 1): number {
  const coupon = (face * cPct) / 100 / per;
  let total = 0;
  for (let k = 1; k <= n * per; k++) total += discountBySteps(coupon, yPct / per, k);
  return total + discountBySteps(face, yPct / per, n * per);
}

/** A bond with a published worked example's rates and term, in any denomination: never reused. */
const isPublishedBond = (face: number, c: number, y: number, n: number) => c === 10 && y === 14 && n === 3 && face >= 1000;

const within = (shown: number, exact: number, face: number) => Math.abs(shown - exact) <= face * 0.0003 + 1;

// ---------------------------------------------------------------- c1: words

const BOND_WORDS: Term[] = [
  { term: 'Bond', definition: 'A debt paper: the issuer borrows from the holder and promises interest and the return of the principal.', confused: 'Face value' },
  { term: 'Face value', definition: 'The amount written on a bond, on which its interest is worked out; also called par value.', confused: 'Premium' },
  { term: 'Nominal rate of a bond', definition: 'The stated yearly rate of interest on a bond, applied to its face value; also called the coupon rate.', confused: 'Required rate of return' },
  { term: 'Required rate of return', definition: 'The yearly return an investor wants from a bond, used to discount its payments.', confused: 'Nominal rate of a bond' },
  { term: 'Maturity', definition: 'The date on which the term of a bond ends and its principal is repaid.', confused: 'Bond' },
  { term: 'Premium', definition: 'The amount by which the price of a bond is above its face value.', confused: 'Discount on a bond' },
  { term: 'Discount on a bond', definition: 'The amount by which the price of a bond is below its face value.', confused: 'Premium' },
];

export const bondTermsTemplate = termsTemplate('bond-terms', 'c1', BOND_WORDS);

// ---------------------------------------------------------------- c1: yearly interest

export const couponAmountTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-yearly-interest', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const count = rng.pick([10, 20, 40, 50, 100, 200]);
    const face = rng.pick([1000, 5000, 10000]);
    const c = rng.pick(COUPONS);
    const price = face * rng.pick([0.92, 0.95, 0.97, 1.03, 1.05, 1.08]);
    const interest = (count * face * c) / 100;
    const text = rng.pick([
      `${who} buys ${count} bonds at the price shown. How much interest does ${who} receive in a full year?`,
      `A fund run by ${who} holds ${count} of the bonds below, bought at the price shown. What is the fund’s interest income for a full year?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Face value of a bond', 'Nominal rate', 'Price paid for a bond'], [[rupees(face), yearRate(c), rupees(price)]])]),
      conventions: ['Interest is paid on the face value, whatever price was paid for the bond.'],
      hints: ['Interest on a bond is worked out on its face value.', 'Multiply one bond’s interest by the number of bonds.'],
      working: [
        { title: 'One bond', text: `${rupees(face)} × ${c}% = ${rupees((face * c) / 100)}` },
        { title: `${count} bonds`, text: `${count} × ${rupees((face * c) / 100)} = ${rupees(interest)}` },
      ],
      explanation: `The nominal rate applies to the face value, not to the price paid, so ${count} bonds earn ${rupees(interest)} a year.`,
      answer: interest,
      errors: [
        err((count * price * c) / 100, 'Worked the interest on the price paid.', 'The nominal rate applies to the face value, whatever the bond cost.', true),
        err((count * face * c) / 200, 'Took half a year’s interest.', 'The question asks for a full year.'),
        err((face * c) / 100, 'Gave the interest on one bond.', `There are ${count} bonds.`),
        err(count * ((face * c) / 100 + face - price), 'Counted the gain or loss on repayment as interest.', 'The gap between face value and price arises when the bond is repaid, not as interest each year.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [face, c, price] = rowNumbers(q);
    const n = readNumber(/(\d+)(?= (?:of the )?bonds)/.exec(q.prompt.text)?.[1]);
    if (face === undefined || c === undefined || price === undefined) return false;
    let total = 0;
    for (let k = 0; k < n; k++) total += (face * c) / 100;
    return shows(q, total);
  },
};

// ---------------------------------------------------------------- c1: above, at or below face value

const ABOVE_RIGHT = 'Above the face value: the coupons pay more than the required rate';
const BELOW_RIGHT = 'Below the face value: the coupons pay less than the required rate';
const EQUAL_RIGHT = 'Equal to the face value: the coupons pay exactly the required rate';
const EQUAL_PAR = 'Equal to the face value: a bond is always repaid at par';
const BELOW_LATER = 'Below the face value: later payments are always worth less today';
const ABOVE_TOP = 'Above the face value: the coupons come on top of the face value';

export const premiumOrDiscountTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-premium-or-discount', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const kind = rng.pick(['above', 'above', 'below', 'below', 'equal'] as const);
    const c = rng.pick(COUPONS.filter((x) => kind !== 'above' || x > 6));
    const y = kind === 'equal' ? c : rng.pick(REQUIRED.filter((x) => (kind === 'above' ? x < c : x > c)));
    const face = rng.pick(FACES);
    const n = rng.int(3, 10);
    if (isPublishedBond(face, c, y, n)) return null;
    const text = `${who} is valuing the bond below. Without working out the price, where will the value of the bond lie, and why?`;
    const reversed = (v: string) => err(v, 'Compared the two rates the wrong way round.', 'A coupon rate above the required rate gives more than the investor needs, so the bond is worth more than its face value; a coupon rate below it, less.', true);
    const parErr = err(EQUAL_PAR, 'Took the repayment at par as the value today.', 'Value today depends on the coupons and on the required rate, not only on the repayment.');
    const laterErr = (key?: true) => err(BELOW_LATER, 'Discounted without counting the coupons.', 'The coupons also count; when they pay exactly or more than the required rate, the value does not fall below the face value.', key);
    const topErr = err(ABOVE_TOP, 'Added the coupons to the face value without discounting.', 'Every payment is discounted; the coupons do not simply add to the face value.');
    const [correct, errors]: [string, CommonError<string>[]] =
      kind === 'above'
        ? [ABOVE_RIGHT, [reversed(BELOW_RIGHT), parErr, laterErr()]]
        : kind === 'below'
          ? [BELOW_RIGHT, [reversed(ABOVE_RIGHT), parErr, topErr]]
          : [EQUAL_RIGHT, [laterErr(true), topErr, err(ABOVE_RIGHT, 'Treated equal rates as a coupon advantage.', 'The nominal rate and the required rate are the same here, so the coupons give no advantage.')]];
    return textMcq(rng, {
      prompt: rich(text, [bondTable(face, c, y, n)]),
      conventions: [BOND_TERMS, BOND_VALUE],
      hints: ['Compare the nominal rate with the required rate.', 'What would an investor pay for coupons richer or poorer than the return wanted?'],
      working: [
        { title: 'Compare', text: `Nominal rate ${c}% against required rate ${y}%.` },
        { title: 'Conclusion', text: correct },
      ],
      explanation: `With a nominal rate of ${c}% and a required rate of ${y}%, the value is ${kind === 'above' ? 'above' : kind === 'below' ? 'below' : 'equal to'} the face value.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const [face, c, y, n] = rowNumbers(q);
    if (face === undefined || c === undefined || y === undefined || n === undefined) return false;
    const gap = valueBySteps(face, c, y, n) - face;
    const a = answerText(q);
    if (Math.abs(gap) < 1e-6) return a === EQUAL_RIGHT;
    return a === (gap > 0 ? ABOVE_RIGHT : BELOW_RIGHT);
  },
};

// ---------------------------------------------------------------- c1: the required rate changes

const CHANGE_RE = /^(Rises|Falls) by/;

export const rateChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-price-when-rate-changes', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const c = rng.pick(COUPONS);
    const y1 = rng.pick([8, 9, 10, 12, 14]);
    const y2 = rng.pick([8, 9, 10, 12, 14].filter((x) => x !== y1));
    const n = rng.int(4, 8);
    const face = rng.pick([10000, 50000, 100000]);
    const C = (face * c) / 100;
    const [A1, D1, A2, D2] = [annuityFactor(y1, n), discountFactor(y1, n), annuityFactor(y2, n), discountFactor(y2, n)];
    const p1 = C * A1 + face * D1;
    const p2 = C * A2 + face * D2;
    const move = roundSafe(Math.abs(p2 - p1), 0);
    if (move === null) return null;
    const verb = p2 < p1 ? 'Falls' : 'Rises';
    const other = p2 < p1 ? 'Rises' : 'Falls';
    const say = (v: string, x: number) => `${v} by ${rupees(roundTo(x, 0))}`;
    const fits = (x: number) => Math.abs(roundTo(x, 0) - move) >= Math.max(2, 0.005 * move);
    // On some seeds the true figure is not repeated with the direction reversed, so it cannot be spotted by its twin.
    const reversed = rng.bool();
    const partials = [
      err(say(verb, Math.abs(C * (A1 - A2))), 'Revalued the coupons and left out the face value.', 'The repayment of the face value is discounted at the new rate too.', reversed ? undefined : true),
      err(say(verb, Math.abs(face * (D1 - D2))), 'Revalued the face value and left out the coupons.', 'Every coupon is discounted at the new rate too.'),
      err(say(verb, (face * Math.abs(y1 - y2)) / 100), 'Took the change in rate on the face value as the change in price.', 'The price is a present value, so it must be worked out afresh at each rate.'),
      err(say(verb, Math.abs((C * n + face) * (D1 - D2))), 'Discounted every coupon from the last year.', 'Each coupon is discounted from its own year, which the annuity factor does.'),
    ].filter((e) => fits(Number(e.value.replace(/[^\d]/g, ''))));
    if (!reversed && !partials.some((e) => e.key === true)) return null;
    const errors: CommonError<string>[] = [
      ...(reversed ? [err(say(other, move), 'Moved the price the same way as the rate.', 'A higher required rate discounts every payment harder, so the price falls; a lower rate raises it.', true)] : []),
      ...partials,
    ];
    const text = `${firm} holds a bond with the terms below, valued at a required rate of ${y1}%. The required rate moves to ${y2}%. By how much, and which way, does the value of the bond change?`;
    return textMcq(rng, {
      prompt: rich(text, [
        table(['Face value', 'Nominal rate', 'Term'], [[rupees(face), yearRate(c), years(n)]]),
        table(['Required rate', 'Annuity factor', `Discount factor for year ${n}`], [[`${y1}%`, f4(A1), f4(D1)], [`${y2}%`, f4(A2), f4(D2)]]),
      ]),
      conventions: [BOND_TERMS, BOND_VALUE, FACTORS_GIVEN, FINAL_ROUND],
      hints: ['Value = yearly interest × annuity factor + face value × discount factor.', 'Value the bond at each rate, then compare.'],
      working: [
        { title: `Value at ${y1}%`, text: `${rupees(C)} × ${f4(A1)} + ${rupees(face)} × ${f4(D1)} = ${rupees(p1)} (to the nearest rupee)` },
        { title: `Value at ${y2}%`, text: `${rupees(C)} × ${f4(A2)} + ${rupees(face)} × ${f4(D2)} = ${rupees(p2)} (to the nearest rupee)` },
        { title: 'Change', text: `${verb} by ${rupees(move)}, worked before rounding` },
      ],
      explanation: `The price of a bond moves opposite to the required rate: here it ${verb.toLowerCase()} by ${rupees(move)}.`,
      correct: say(verb, move),
      errors,
    });
  }),
  verify(q) {
    const [face, c, n] = rowNumbers(q, 0, 0);
    const [y1, A1, D1] = rowNumbers(q, 0, 1);
    const [y2, A2, D2] = rowNumbers(q, 1, 1);
    if ([face, c, n, y1, y2, A1, D1, A2, D2].some((x) => x === undefined)) return false;
    const m = CHANGE_RE.exec(answerText(q));
    if (m === null) return false;
    const before = valueBySteps(face as number, c as number, y1 as number, n as number);
    const after = valueBySteps(face as number, c as number, y2 as number, n as number);
    const priced = (A: number, D: number) => (((face as number) * (c as number)) / 100) * A + (face as number) * D;
    const printed = Math.abs(priced(A2 as number, D2 as number) - priced(A1 as number, D1 as number));
    return (m[1] === 'Falls') === (after < before) && shows(q, printed) && within(readNumber(answerText(q)), Math.abs(after - before), face as number);
  },
};

// ---------------------------------------------------------------- c2: the price, two years to run

export const priceTwoYearsTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-price-two-year', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [c, y] = ratePair(rng);
    const face = rng.pick(FACES);
    const C = (face * c) / 100;
    const d1 = discountFactor(y, 1);
    const d2 = discountFactor(y, 2);
    const price = roundSafe(C * d1 + (C + face) * d2, 0);
    if (price === null) return null;
    const text = rng.pick([
      `${who} wants to buy a bond with 2 years left to run, on the terms below. What is the most ${who} should pay for it?`,
      `What is the value today of the bond below, which has 2 years to run, for an investor such as ${who}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [bondTable(face, c, y, 2), table(['Year', `Discount factor at ${y}%`], [['1', f4(d1)], ['2', f4(d2)]])]),
      conventions: [BOND_TERMS, BOND_VALUE, FACTORS_GIVEN, NEAREST_RUPEE],
      hints: [`The yearly interest is ${rupees(face)} × ${c}%.`, 'Year 2 brings the interest and the face value together.'],
      working: [
        { title: 'Yearly interest', text: `${rupees(face)} × ${c}% = ${rupees(C)}` },
        { title: 'Year 1', text: `${rupees(C)} × ${f4(d1)} = ${rupees(C * d1)} (to the nearest rupee)` },
        { title: 'Year 2', text: `${rupees(C + face)} × ${f4(d2)} = ${rupees((C + face) * d2)} (to the nearest rupee)` },
        { title: 'Value', text: `Sum, worked before rounding: ${rupees(price)}` },
      ],
      explanation: `At a required rate of ${y}%, the two years’ interest and the repayment are worth ${rupees(price)} today.`,
      answer: price,
      errors: [
        err(face, 'Took the face value as the value today.', 'That holds only when the nominal rate equals the required rate.', true),
        err(C * d1 + C * d2 + face, 'Left the face value undiscounted.', 'The face value comes in 2 years, so it is discounted too.'),
        err(C * d1 + C * d2, 'Left out the repayment of the face value.', 'The holder also gets the face value at the end of the term.'),
        err((2 * C + face) * d2, 'Discounted every payment for 2 years.', 'The first year’s interest arrives after 1 year.'),
        err(2 * C + face, 'Added the payments without discounting.', 'Later payments are worth less today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [face, c, y, n] = rowNumbers(q);
    const d1 = rowNumbers(q, 0, 1)[1];
    const d2 = rowNumbers(q, 1, 1)[1];
    if (face === undefined || c === undefined || y === undefined || n === undefined || d1 === undefined || d2 === undefined) return false;
    const C = (face * c) / 100;
    return shows(q, C * d1 + (C + face) * d2) && within(readNumber(answerText(q)), valueBySteps(face, c, y, n), face);
  },
};

// ---------------------------------------------------------------- c2: the price, by factors

const factorLine = (y: number, n: number, A: number, D: number, unit = 'years') =>
  `Take the annuity factor at ${y}% for ${n} ${unit} as ${f4(A)} and the discount factor for ${unit === 'years' ? 'year' : 'half-year'} ${n} as ${f4(D)}.`;
const FACTOR_RE = /annuity factor at [\d.]+% for \d+ [a-z-]+ as (\d+\.\d+) and the discount factor for [a-z-]+ \d+ as (\d+\.\d+)/;

export const priceFactorsTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-price-from-factors', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const [c, y] = ratePair(rng);
    const face = rng.pick(FACES);
    const n = rng.int(3, 10);
    if (isPublishedBond(face, c, y, n)) return null;
    const C = (face * c) / 100;
    const A = annuityFactor(y, n);
    const D = discountFactor(y, n);
    const price = roundSafe(C * A + face * D, 0);
    if (price === null) return null;
    const text = rng.pick([
      `${firm} may invest in a bond on the terms below, repayable at par. What is the highest price it can pay and still earn the required rate?`,
      `A bond issued by ${firm} carries the terms below and matures at par. What is it worth today to an investor who wants the required rate?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} ${factorLine(y, n, A, D)}`, [bondTable(face, c, y, n)]),
      conventions: [BOND_TERMS, BOND_VALUE, FACTORS_GIVEN, NEAREST_RUPEE],
      hints: ['The coupons are an ordinary annuity; the face value is a single sum.', 'Discount both at the required rate, not at the nominal rate.'],
      working: [
        { title: 'Yearly interest', text: `${rupees(face)} × ${c}% = ${rupees(C)}` },
        { title: 'Present value of the interest', text: `${rupees(C)} × ${f4(A)} = ${rupees(C * A)} (to the nearest rupee)` },
        { title: 'Present value of the face value', text: `${rupees(face)} × ${f4(D)} = ${rupees(face * D)} (to the nearest rupee)` },
        { title: 'Value', text: `Sum, worked before rounding: ${rupees(price)}` },
      ],
      explanation: `The coupons are worth ${rupees(C * A)} and the repayment ${rupees(face * D)} today, so the bond is worth ${rupees(price)}.`,
      answer: price,
      errors: [
        err(face, 'Took the face value as the value today.', 'That holds only when the nominal rate equals the required rate.', true),
        err(C * A + face, 'Left the face value undiscounted.', `The face value is repaid after ${years(n)}, so it is discounted too.`),
        err(C * A, 'Left out the repayment of the face value.', 'The holder also gets the face value at the end of the term.'),
        err((n * C + face) * D, 'Discounted every coupon for the whole term.', 'Each coupon is discounted from its own year.'),
        err(n * C + face, 'Added the payments without discounting.', 'Later payments are worth less today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [face, c, y, n] = rowNumbers(q);
    const m = FACTOR_RE.exec(q.prompt.text);
    if (face === undefined || c === undefined || y === undefined || n === undefined || m === null) return false;
    return shows(q, ((face * c) / 100) * Number(m[1]) + face * Number(m[2])) && within(readNumber(answerText(q)), valueBySteps(face, c, y, n), face);
  },
};

// ---------------------------------------------------------------- c2: half-yearly coupons

export const priceHalfYearlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-price-half-yearly', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const c = rng.pick([6, 8, 10, 12]);
    const y = rng.pick([6, 8, 10, 12, 14].filter((x) => x !== c));
    const face = rng.pick([10000, 50000, 100000]);
    const n = rng.int(2, 6);
    const half = (face * c) / 200;
    const N = 2 * n;
    const A = annuityFactor(y / 2, N);
    const D = discountFactor(y / 2, N);
    const price = roundSafe(half * A + face * D, 0);
    if (price === null) return null;
    const text = `${who} is offered a bond on the terms below, with interest paid half-yearly. The required rate is compounded half-yearly. What is the bond worth today?`;
    return numericMcq(rng, {
      prompt: rich(`${text} ${factorLine(y / 2, N, A, D, 'half-years')}`, [bondTable(face, c, y, n)]),
      conventions: [BOND_TERMS_HALF, BOND_VALUE, FACTORS_GIVEN, NEAREST_RUPEE],
      hints: [`There are ${N} half-years, and the rate per half-year is ${y / 2}%.`, 'Each payment of interest is half of the yearly interest.'],
      working: [
        { title: 'Half-yearly interest', text: `${rupees(face)} × ${c}% ÷ 2 = ${rupees(half)}` },
        { title: 'Present value of the interest', text: `${rupees(half)} × ${f4(A)} = ${rupees(half * A)} (to the nearest rupee)` },
        { title: 'Present value of the face value', text: `${rupees(face)} × ${f4(D)} = ${rupees(face * D)} (to the nearest rupee)` },
        { title: 'Value', text: `Sum, worked before rounding: ${rupees(price)}` },
      ],
      explanation: `With ${N} half-yearly payments of ${rupees(half)} and ${y / 2}% a half-year, the bond is worth ${rupees(price)}.`,
      answer: price,
      errors: [
        err(2 * half * A + face * D, 'Paid the full yearly interest every half-year.', 'Each half-year pays half of the yearly interest.', true),
        err(2 * half * annuityFactor(y, n) + face * discountFactor(y, n), 'Valued the bond as if everything fell yearly.', 'Interest is paid and compounded half-yearly, so use half-years.'),
        err(half * annuityFactor(y, N) + face * discountFactor(y, N), `Used the yearly rate of ${y}% for each half-year.`, `The rate per half-year is ${y / 2}%.`),
        err(half * annuityFactor(y / 2, n) + face * discountFactor(y / 2, n), `Counted ${n} periods instead of ${N}.`, `${years(n)} make ${N} half-years.`),
        err(half * A + face, 'Left the face value undiscounted.', 'The face value is repaid at the end of the term, so it is discounted too.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [face, c, y, n] = rowNumbers(q);
    const m = FACTOR_RE.exec(q.prompt.text);
    if (face === undefined || c === undefined || y === undefined || n === undefined || m === null) return false;
    return shows(q, ((face * c) / 200) * Number(m[1]) + face * Number(m[2])) && within(readNumber(answerText(q)), valueBySteps(face, c, y, n, 2), face);
  },
};

// ---------------------------------------------------------------- c2: buy at the market price?

const buyWord = (value: number, market: number) => (value > market ? 'Buy' : 'Do not buy');
const buySay = (value: number, market: number) => `${buyWord(value, market)}: value ${rupees(value)}`;

export const buyOrNotTemplate: Template<McqQuestion> = {
  ...mcqMeta('bond-buy-at-market-price', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [c, y] = ratePair(rng);
    const face = rng.pick([10000, 50000, 100000]);
    const n = rng.int(3, 8);
    if (isPublishedBond(face, c, y, n)) return null;
    const C = (face * c) / 100;
    const A = annuityFactor(y, n);
    const D = discountFactor(y, n);
    const exact = C * A + face * D;
    const value = roundSafe(exact, 0);
    if (value === null) return null;
    const market = roundTo((value * rng.pick([0.94, 0.96, 0.975, 1.025, 1.04, 1.06])) / 100, 0) * 100;
    if (Math.abs(market - value) < 0.015 * value) return null;
    const flip = (v: number) => `${v > market ? 'Do not buy' : 'Buy'}: value ${rupees(v)}`;
    // On some seeds the true value is not repeated with the decision reversed, so it cannot be spotted by its twin.
    const reversed = rng.bool();
    const errors: CommonError<string>[] = [
      ...(reversed ? [err(flip(value), 'Reversed the rule.', 'A bond is worth buying when its value is more than its market price.', true)] : []),
      err(buySay(roundTo(C * A + face, 0), market), 'Left the face value undiscounted.', 'The face value is repaid at the end of the term, so it is discounted too.', reversed ? undefined : true),
      err(buySay(roundTo(n * C + face, 0), market), 'Added the payments without discounting.', 'Later payments are worth less today, so compare the present value with the price.'),
      err(buySay(roundTo((n * C + face) * D, 0), market), 'Discounted every coupon for the whole term.', 'Each coupon is discounted from its own year.'),
      err(buySay(face, market), 'Took the face value as the value of the bond.', 'That holds only when the nominal rate equals the required rate.'),
    ];
    const text = `${who} can buy the bond below at the market price shown. What is the bond worth at the required rate, and should ${who} buy it? ${factorLine(y, n, A, D)}`;
    return textMcq(rng, {
      prompt: rich(text, [
        table(['Face value', 'Nominal rate', 'Required rate', 'Term', 'Market price'], [[rupees(face), yearRate(c), yearRate(y), years(n), rupees(market)]]),
      ]),
      conventions: [BOND_TERMS, BOND_VALUE, 'Buy when the value of the bond is more than its market price; do not buy when it is less.', FACTORS_GIVEN, NEAREST_RUPEE],
      hints: ['Value = yearly interest × annuity factor + face value × discount factor.', 'Compare the value with the market price, not with the face value.'],
      working: [
        { title: 'Value', text: `${rupees(C)} × ${f4(A)} + ${rupees(face)} × ${f4(D)} = ${rupees(value)} (to the nearest rupee)` },
        { title: 'Decision', text: `Market price ${rupees(market)} is ${market < value ? 'below' : 'above'} the value, so ${value > market ? 'buy' : 'do not buy'}.` },
      ],
      explanation: `The bond is worth ${rupees(value)} and costs ${rupees(market)}, so ${value > market ? 'buying earns more than the required rate' : 'buying earns less than the required rate'}.`,
      correct: buySay(value, market),
      errors,
    });
  }),
  verify(q) {
    const [face, c, y, n, market] = rowNumbers(q);
    const m = FACTOR_RE.exec(q.prompt.text);
    if (face === undefined || c === undefined || y === undefined || n === undefined || market === undefined || m === null) return false;
    const printed = ((face * c) / 100) * Number(m[1]) + face * Number(m[2]);
    const shown = rupeesIn(answerText(q))[0] ?? NaN;
    const exact = valueBySteps(face, c, y, n);
    const expected = exact > market ? 'Buy' : 'Do not buy';
    return answerText(q).startsWith(expected) && Math.abs(shown - roundTo(printed, 0)) < 1e-9 && within(shown, exact, face);
  },
};
