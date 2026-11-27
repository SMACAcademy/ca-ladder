/**
 * Q06 perpetuity templates (c7): level and growing perpetuities, the payment a fund supports, the
 * rate a price implies, and a perpetuity that starts later. Each verify adds up the discounted
 * payments one by one over thousands of periods (the tail beyond is negligible) instead of using
 * the A ÷ i rule.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { discount, growth } from '@/engine/finance/annuity';
import { isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  ADVERB,
  EVERY,
  FACTOR_GIVEN,
  FIRMS,
  NEAREST_RUPEE,
  PERCENT,
  RUPEES,
  YEARLY,
  answerText,
  compoundedWithPayments,
  err,
  f4,
  mcqMeta,
  numericMcq,
  person,
  power,
  powerValue,
  r4,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  shows,
  withRetries,
  yearRate,
  years,
  type Freq,
  type McqBody,
} from './Q06.shared';

const dec = (x: number) => String(roundTo(x, 6));

/** Present value of `first` growing by g% a period for ever, first payment after `wait` periods: summed term by term. */
function seriesValue(first: number, ratePct: number, growthPct: number, wait = 1): number {
  let total = 0;
  let pay = first;
  let factor = discount(ratePct, wait);
  for (let t = 0; t < 20000; t++) {
    const term = pay * factor;
    total += term;
    if (term < 1e-7) break;
    pay *= 1 + growthPct / 100;
    factor /= 1 + ratePct / 100;
  }
  return total;
}

function freqIn(q: McqQuestion): Freq | null {
  const said = q.conventions.join(' ');
  for (const m of [12, 4, 2, 1] as Freq[]) if (said.includes(`compounded ${ADVERB[m]}`)) return m;
  return null;
}

// ---------------------------------------------------------------- c7: present value of a perpetuity

export const perpetuityTemplate: Template<McqQuestion> = {
  ...mcqMeta('perpetuity-pv', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<Freq>([1, 1, 2, 4]);
    const rates: Record<Freq, number[]> = { 1: [8, 10, 12, 15], 2: [6, 8, 10, 12], 4: [8, 10, 12], 12: [12] };
    const r = rng.pick(rates[m]);
    const ip = r / m;
    const a = m === 1 ? rng.step(5000, 200000, 1000) : rng.step(2000, 100000, 500);
    const pv = (a * 100) / ip;
    if (!isWhole(pv)) return null;
    const every = EVERY[m];
    const text = rng.pick([
      `A trust wants to award ${rupees(a)} at the end of every ${every} for ever. How much must it invest now at the rate below?`,
      `${who} wants to endow a prize of ${rupees(a)} to be paid every ${every}, without end, the first one ${every === 'year' ? 'a year' : `one ${every}`} from now. What sum is needed today?`,
      `${rng.pick(FIRMS)} will receive ${rupees(a)} every ${every} for ever under a ground-rent agreement. What is the agreement worth today?`,
    ]);
    const i = ip / 100;
    return numericMcq(rng, {
      prompt: rich(text, [table([`Payment each ${every}`, 'Rate'], [[rupees(a), yearRate(r)]])]),
      conventions: [
        m === 1 ? YEARLY : compoundedWithPayments(m),
        `The first payment is made one ${every} from now, and the payments go on for ever.`,
      ],
      hints: ['Present value of a perpetuity = payment ÷ rate per period (as a decimal).', m === 1 ? 'The interest on the sum invested pays each award, so the sum itself never runs down.' : `The rate per ${every} is ${r}% ÷ ${m} = ${ip}%.`],
      working: [
        { title: 'Rate per period', text: m === 1 ? `i = ${dec(i)}` : `${r}% ÷ ${m} = ${ip}% a ${every}, i = ${dec(i)}` },
        { title: 'Present value', text: `${rupees(a)} ÷ ${dec(i)} = ${rupees(pv)}` },
      ],
      explanation: `At ${ip}% a ${every}, ${rupees(pv)} earns exactly ${rupees(a)} each ${every}, which pays every award for ever.`,
      answer: pv,
      errors:
        m === 1
          ? [
              err(pv + a, 'Counted a payment today as well.', 'The first payment is a year from now, so the value is payment ÷ i with nothing added.', true),
              err(pv - a, 'Took the first payment off.', 'Payment ÷ i already values every payment from the end of the first year.'),
              err(pv / (1 + i), 'Discounted the perpetuity value one more year.', 'Payment ÷ i is already the value today when the first payment is a year away.'),
            ]
          : [
              err((a * 100) / r, `Used the yearly rate with a payment made every ${every}.`, `The payment is made every ${every}, so it is divided by the rate for a ${every}: ${ip}%.`, true),
              err(pv + a, 'Counted a payment today as well.', `The first payment is one ${every} from now.`),
              err(pv * m, `Multiplied the payment by ${m} and divided by the rate for a ${every}.`, `Use the payment for one ${every} with the rate for one ${every}.`),
              err(pv - a, 'Took the first payment off.', 'Payment ÷ i already starts from the end of the first period.'),
            ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r] = rowNumbers(q);
    const m = freqIn(q);
    if (a === undefined || r === undefined || m === null) return false;
    return shows(q, seriesValue(a, r / m, 0));
  },
};

// ---------------------------------------------------------------- c7: growing perpetuity

export const growingPerpetuityTemplate: Template<McqQuestion> = {
  ...mcqMeta('growing-perpetuity-pv', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([8, 9, 10, 12, 14, 15]);
    const g = rng.pick([2, 3, 4, 5].filter((x) => r - x >= 4));
    const a1 = rng.step(2000, 200000, 1000);
    const pv = (a1 * 100) / (r - g);
    if (!isWhole(pv)) return null;
    const text = rng.pick([
      `${rng.pick(FIRMS)} expects a licence fee of the amount below one year from now, rising by the stated growth every year after that, for ever. What is the stream worth today at the rate below?`,
      `${who} owns a shop whose rent, due one year from now, is shown below. The rent will grow at the stated rate every year for ever. At the rate below, what is the rent stream worth today?`,
    ]);
    const i = r / 100;
    const gr = g / 100;
    return numericMcq(rng, {
      prompt: rich(text, [table(['Payment at the end of year 1', 'Growth each year', 'Rate'], [[rupees(a1), `${g}%`, yearRate(r)]])]),
      conventions: [YEARLY, 'The first payment is made one year from now; each later payment is larger than the one before by the stated growth, for ever.'],
      hints: ['Present value of a growing perpetuity = first payment ÷ (i − g).', 'Use the payment at the end of year 1, and both rates as decimals.'],
      working: [
        { title: 'Rate less growth', text: `${dec(i)} − ${dec(gr)} = ${dec(i - gr)}` },
        { title: 'Present value', text: `${rupees(a1)} ÷ ${dec(i - gr)} = ${rupees(pv)}` },
      ],
      explanation: `Growth of ${g}% a year eats into the ${r}% rate, so the first payment is divided by ${dec(i - gr)}, giving ${rupees(pv)}.`,
      answer: pv,
      errors: [
        err((a1 * 100) / r, 'Left out the growth.', 'The payments rise every year, so they are worth more than a level perpetuity: divide by i − g.', true),
        err((a1 * 100) / (r + g), 'Added the growth rate to the rate.', 'Growth makes later payments larger, which raises the value, so g is taken off i.'),
        err((a1 * (1 + gr) * 100) / (r - g), 'Grew the first payment once more before dividing.', 'The amount shown is already the payment at the end of year 1.'),
        err(pv + a1, 'Counted a payment today as well.', 'The first payment is one year from now.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a1, g, r] = rowNumbers(q);
    if (a1 === undefined || g === undefined || r === undefined) return false;
    return Math.abs(readNumber(answerText(q)) - seriesValue(a1, r, g)) <= 1 && shows(q, seriesValue(a1, r, g));
  },
};

// ---------------------------------------------------------------- c7: the payment a fund can support for ever

export const perpetuityPaymentTemplate: Template<McqQuestion> = {
  ...mcqMeta('perpetuity-payment', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<Freq>([2, 4]);
    const r = rng.pick(m === 2 ? [6, 8, 9, 10, 12] : [6, 8, 10, 12]);
    const ip = r / m;
    const fund = rng.step(500000, 5000000, 50000);
    const pay = (fund * ip) / 100;
    if (!isWhole(pay)) return null;
    const every = EVERY[m];
    const text = rng.pick([
      `A charitable trust set up by ${who} has ${rupees(fund)} invested at ${yearRate(r)}, compounded ${ADVERB[m]}. It will pay a scholarship at the end of every ${every}, for ever, without touching the fund. How much can each payment be?`,
      `${rng.pick(FIRMS)} places ${rupees(fund)} in an endowment earning ${yearRate(r)}, compounded ${ADVERB[m]}, to pay a staff welfare grant at the end of each ${every} for ever. What is the largest equal grant it can pay?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [compoundedWithPayments(m), `The first payment is made at the end of the first ${every}, and the payments go on for ever.`],
      hints: ['The fund is the present value of the payments: fund = payment ÷ rate per period.', `So payment = fund × rate per ${every}.`],
      working: [
        { title: 'Rate per period', text: `${r}% ÷ ${m} = ${ip}% a ${every}` },
        { title: 'Payment', text: `${rupees(fund)} × ${ip}% = ${rupees(pay)}` },
      ],
      explanation: `Each ${every} the fund earns ${rupees(pay)} of interest, which is paid out, so the fund stays whole for ever.`,
      answer: pay,
      errors: [
        err((fund * r) / 100, `Gave a whole year’s interest for each ${every}.`, `A payment is made every ${every}, so it uses the rate for one ${every}: ${r}% ÷ ${m}.`, true),
        err((fund * ip) / 100 / (1 + ip / 100), 'Treated the first payment as made today.', `The first payment is at the end of the first ${every}.`),
        err((fund * (growth(ip, m) - 1)) / m, `Turned the rate into an effective yearly rate and divided by ${m}.`, `The interest is compounded ${ADVERB[m]}, so the fund earns exactly ${ip}% each ${every}.`),
        err(fund * ((1 + r / 100) ** (1 / m) - 1), `Treated ${r}% as an effective yearly rate and took its ${ADVERB[m]} equivalent.`, `${r}% a year compounded ${ADVERB[m]} is a nominal rate: the fund earns exactly ${r}% ÷ ${m} = ${ip}% each ${every}.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const fund = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const m = freqIn(q);
    if (m === null) return false;
    const pay = readNumber(answerText(q));
    // The shown payment, paid for ever, has a present value equal to the fund.
    return Math.abs(seriesValue(pay, r / m, 0) - fund) <= 1 && pay > 0;
  },
};

// ---------------------------------------------------------------- c7: rate of return implied by a price

export const impliedRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('growing-perpetuity-rate', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([9, 10, 11, 12, 13, 14, 15, 16]);
    const g = rng.pick([2, 3, 4, 5, 6].filter((x) => r - x >= 4));
    const a0 = rng.step(5000, 200000, 100);
    const a1 = (a0 * (100 + g)) / 100;
    const price = (a1 * 100) / (r - g);
    if (!isWhole(a1) || !isWhole(price)) return null;
    const text = rng.pick([
      `${who} is offered farmland for ${rupees(price)}. Its lease rent of ${rupees(a0)} has just been received for this year; the rent rises by ${g}% every year and is expected to continue for ever, the next rent being due one year from now. What yearly rate of return does the price give?`,
      `${rng.pick(FIRMS)} can buy the rights to a royalty for ${rupees(price)}. The royalty just paid was ${rupees(a0)}; it grows by ${g}% each year for ever, with the next payment one year from now. At what rate of return is the price equal to the present value of the royalties?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [YEARLY, 'The price is the present value of the future payments, starting with the next one.', 'Give the rate correct to two decimal places.'],
      hints: [`The next payment is ${rupees(a0)} × (1 + ${dec(g / 100)}).`, 'From price = next payment ÷ (i − g): i = next payment ÷ price + g.'],
      working: [
        { title: 'Next payment', text: `${rupees(a0)} × ${dec(1 + g / 100)} = ${rupees(a1)}` },
        { title: 'Income return', text: `${rupees(a1)} ÷ ${rupees(price)} = ${dec((a1 / price) * 100)}%` },
        { title: 'Rate of return', text: `${dec((a1 / price) * 100)}% + ${g}% = ${r}%` },
      ],
      explanation: `The next payment of ${rupees(a1)} is ${dec((a1 / price) * 100)}% of the price, and growth adds ${g}%, so the rate of return is ${r}% a year.`,
      answer: r,
      errors: [
        err((a0 / price) * 100 + g, 'Used the payment just received instead of the next one.', 'The price buys future payments only; the next one is the current payment grown by g.', true),
        err((a1 / price) * 100, 'Left out the growth.', 'The payments grow, so the return is the income return plus the growth rate.'),
        err((a1 / price) * 100 * (1 + g / 100) + g, 'Grew the next payment once more.', `${rupees(a1)} is already the payment one year from now.`),
        err(Math.abs((a1 / price) * 100 - g), 'Took the growth rate off instead of adding it.', 'Growth adds to the return: i = next payment ÷ price + g.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [price, a0] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const g = Number(/by ([\d.]+)% (?:every|each) year/.exec(t)?.[1]);
    const rate = readNumber(answerText(q));
    if (price === undefined || a0 === undefined) return false;
    // At the shown rate, the growing payments discounted one by one add up to the price.
    return Math.abs(seriesValue(a0 * (1 + g / 100), rate, g) - price) <= price * 0.0005;
  },
};

// ---------------------------------------------------------------- c7: a perpetuity that starts later

export const deferredPerpetuityTemplate: Template<McqQuestion> = {
  ...mcqMeta('deferred-perpetuity', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const i = r / 100;
    const d = rng.int(2, 5);
    const a = rng.step(5000, 200000, 1000);
    const level = (a * 100) / r;
    if (!isWhole(level)) return null;
    const D = r4(discount(r, d));
    const pv = roundSafe(level * D, 0);
    if (pv === null) return null;
    const text = rng.pick([
      `${who} wants to fund a yearly award of ${rupees(a)} for ever, the first award to be made at the end of year ${d + 1}. At ${yearRate(r)}, what must be invested today?`,
      `${rng.pick(FIRMS)} will start receiving ${rupees(a)} a year for ever under a land deal, the first receipt at the end of year ${d + 1}. At ${yearRate(r)}, what is the deal worth today?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${power(r, -d)} = ${f4(D)}.`),
      conventions: [YEARLY, 'Payments are made once a year, at the end of the year, and go on for ever once they start.', FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`Payment ÷ i values the perpetuity one year before its first payment: at the end of year ${d}.`, `Discount that value for ${years(d)}.`],
      working: [
        { title: `Value at the end of year ${d}`, text: `${rupees(a)} ÷ ${dec(i)} = ${rupees(level)}` },
        { title: 'Value today', text: `${rupees(level)} × ${f4(D)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `The perpetuity is worth ${rupees(level)} at the end of year ${d}, one year before its first payment, and ${rupees(pv)} today.`,
      answer: pv,
      errors: [
        err(level, 'Did not discount for the years before the payments start.', `Payment ÷ i is the value at the end of year ${d}, not today.`, true),
        // Each slip is worked from the printed figures and rounded once, as the answer is.
        err((level * D) / (1 + i), `Discounted for ${years(d + 1)}.`, `Payment ÷ i already sits one year before the first payment, at the end of year ${d}.`),
        err(level / growth(r, d - 1), `Discounted for ${years(d - 1)} only.`, `The first payment is at the end of year ${d + 1}, so the value at the end of year ${d} is discounted ${years(d)}.`),
        err(level - d * a, `Took the ${d} missing payments off the value.`, 'Missing payments are not worth their face value today; the whole perpetuity value must be discounted.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const first = Number(/end of year (\d+)/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const D = powerValue(t, r, -(first - 1));
    const exact = seriesValue(a, r, 0, first);
    return shows(q, ((a * 100) / r) * D) && Math.abs(readNumber(answerText(q)) - exact) <= ((a * 100) / r) * 0.00006 + 1;
  },
};
