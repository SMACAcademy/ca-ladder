/**
 * A24 numeric templates: the reserve by class of company, top-ups, the investment, redemption in a
 * lump sum and by instalments, and conversion into shares. Each `verify` works the answer again from
 * the figures printed in the prompt.
 */
import type { NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AT_BOOK,
  DRR_TO_GR,
  EXEMPT_ALL,
  FACE,
  FY_END,
  LISTED,
  NIL_OK,
  RULE,
  SIMPLE_MONTHS,
  TOPPED_UP,
  UNLISTED_OTHER,
  WHOLE_ANSWER,
  amt,
  cell,
  count,
  debWords,
  detailsTable,
  drrPct,
  err,
  investPct,
  meta,
  near,
  numericBody,
  otherNumericBody,
  pct,
  pickCompany,
  pickCount,
  pickFor,
  pickPremium,
  pickRate,
  pickYear,
  roundToUnit,
  ruleFor,
  rupees,
  yearIn,
  yearRow,
  type Cls,
} from './A24.shared';

const anyClass = (rng: Rng): Cls => (rng.bool() ? UNLISTED_OTHER : rng.pick([...EXEMPT_ALL, ...LISTED]));
const heldIn = (text: string) => Number(/ has ([\d,]+) /.exec(text)?.[1]?.replace(/,/g, ''));

// ---------------------------------------------------------------- c3: amount of the reserve

export const drrRequiredTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-drr-required', 'c3', 'numeric', 'easy', 2),
  generate(rng) {
    const y = pickYear(rng);
    const n = pickCount(rng);
    const rate = pickRate(rng);
    const p = pickPremium(rng);
    const a = n * FACE;
    const d = drrPct(y);
    const answer = (a * d) / 100;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} has ${debWords(n, rate)} outstanding, redeemable at a premium of ${p}%. Find the Debenture Redemption Reserve it must hold.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words]]),
      ]),
      conventions: [RULE(y), WHOLE_ANSWER],
      hints: ['Start from the nominal value of the debentures outstanding.', 'The premium is not part of the value outstanding.'],
      working: [
        { title: 'Value outstanding', text: `${count(n)} × ${rupees(FACE)} = ${rupees(a)}` },
        { title: 'Reserve', text: `${d}% of ${rupees(a)} = ${rupees(answer)}` },
      ],
      explanation: `This class of company needs a reserve of ${d}% of the debentures outstanding, ${rupees(answer)}.`,
      answer,
      errors: [
        err((a * investPct(y)) / 100, 'Used the investment percentage.', `${investPct(y)}% is the sum invested against debentures maturing; the reserve is ${d}%.`, true),
        err((a * (100 + p) * d) / 10000, 'Took the reserve on the redemption amount.', 'The reserve is measured on the debentures outstanding, without the premium.'),
        err((a * rate) / 100, 'Used the interest rate on the debentures.', `${rate}% is the coupon; it has nothing to do with the reserve.`),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (heldIn(q.prompt.text) * FACE * drrPct(yearIn(q))) / 100);
  },
};

// ---------------------------------------------------------------- c2: does the class need one?

export const drrClassTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-drr-class', 'c2', 'numeric', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const n = pickCount(rng);
    const rate = pickRate(rng);
    const p = pickPremium(rng);
    const c = anyClass(rng);
    const a = n * FACE;
    const ten = (a * drrPct(y)) / 100;
    const fifteen = (a * investPct(y)) / 100;
    const onPremium = (a * (100 + p) * drrPct(y)) / 10000;
    return numericBody({
      prompt: rich(`${pickFor(rng, c)} has ${debWords(n, rate)} outstanding, redeemable at a premium of ${p}%. Find the Debenture Redemption Reserve required for its class.`, [
        detailsTable([yearRow(y), ['Class of company', c.words]]),
      ]),
      conventions: [RULE(y), NIL_OK, WHOLE_ANSWER],
      hints: ['First decide from the class whether a reserve is needed at all.', 'If one is needed, measure it on the debentures outstanding.'],
      working: [
        { title: 'Class', text: c.drr ? 'This class must keep the reserve.' : 'This class is not required to keep the reserve.' },
        { title: 'Reserve', text: c.drr ? `${drrPct(y)}% of ${rupees(a)} = ${rupees(ten)}` : 'None is required.' },
      ],
      explanation: c.drr ? `Only unlisted companies outside the financial classes keep this reserve, here ${rupees(ten)}.` : 'No reserve is required for this class of company.',
      answer: c.drr ? ten : 0,
      signed: true,
      errors: c.drr
        ? [
            err(0, 'Treated the company as exempt.', 'An unlisted company outside the financial classes is the one class that must keep the reserve.', true),
            err(fifteen, 'Used the investment percentage.', `The reserve is ${drrPct(y)}%; ${investPct(y)}% is the investment.`),
            err(onPremium, 'Took the reserve on the redemption amount.', 'The reserve is measured on the debentures outstanding, without the premium.'),
          ]
        : [
            err(ten, 'Required a reserve from an exempt class.', `The ${drrPct(y)}% reserve applies only to unlisted companies outside the financial classes.`, true),
            err(fifteen, 'Took the investment percentage for the reserve.', 'The investment is a separate requirement, and this question asks about the reserve.'),
            err(onPremium, 'Required a reserve, and on the redemption amount.', 'This class needs no reserve at all.'),
          ],
    });
  },
  verify(q) {
    const rule = ruleFor(cell(q, 'Class of company'));
    if (rule === null) return false;
    return near(q.answer, rule.drr ? (heldIn(q.prompt.text) * FACE * drrPct(yearIn(q))) / 100 : 0);
  },
};

// ---------------------------------------------------------------- c3: top-up

export const drrTopupTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-drr-topup', 'c3', 'numeric', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const n = pickCount(rng);
    const a = n * FACE;
    const need = (a * drrPct(y)) / 100;
    const bal = roundToUnit((need * rng.int(2, 8)) / 10, 1000);
    if (bal <= 0 || bal >= need) return null;
    const answer = need - bal;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} will redeem its debentures this year and has not yet brought its reserve up to the required level. Find the amount to transfer from the Profit and Loss Account to the Debenture Redemption Reserve.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures outstanding', rupees(a)], ['Debenture Redemption Reserve balance', rupees(bal)]]),
      ]),
      conventions: [RULE(y), WHOLE_ANSWER],
      hints: ['Work out the reserve required first.', 'Only the shortfall is transferred.'],
      working: [
        { title: 'Required', text: `${drrPct(y)}% of ${rupees(a)} = ${rupees(need)}` },
        { title: 'Shortfall', text: `${rupees(need)} − ${rupees(bal)} = ${rupees(answer)}` },
      ],
      explanation: `The reserve must reach ${rupees(need)}; ${rupees(bal)} is already there, so ${rupees(answer)} is transferred.`,
      answer,
      errors: [
        err(need, 'Transferred the whole reserve required.', 'The existing balance counts towards the requirement.', true),
        err((a * investPct(y)) / 100 - bal, 'Used the investment percentage for the requirement.', `The reserve required is ${drrPct(y)}% of the debentures outstanding.`),
        err(need + bal, 'Added the balance to the requirement.', 'The balance reduces the amount still to be set aside.'),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (amt(q, 'Debentures outstanding') * drrPct(yearIn(q))) / 100 - amt(q, 'Debenture Redemption Reserve balance'));
  },
};

export const drrPartlyConvertibleTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-drr-partly-convertible', 'c3', 'numeric', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const n = pickCount(rng);
    const c = rng.pick([20, 25, 30, 40]);
    const a = n * FACE;
    const non = (a * (100 - c)) / 100;
    const d = drrPct(y);
    const answer = (non * d) / 100;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} has issued partly convertible debentures: ${c}% of the issue will be converted into equity shares and the rest redeemed in cash. Find the Debenture Redemption Reserve required.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures outstanding', rupees(a)], ['Convertible portion', pct(c)]]),
      ]),
      conventions: [RULE(y), WHOLE_ANSWER],
      hints: ['Which part of the issue will need cash at redemption?', 'The reserve is created on that part alone.'],
      working: [
        { title: 'Non-convertible portion', text: `${100 - c}% of ${rupees(a)} = ${rupees(non)}` },
        { title: 'Reserve', text: `${d}% of ${rupees(non)} = ${rupees(answer)}` },
      ],
      explanation: `For partly convertible debentures the reserve is created on the non-convertible portion, ${rupees(non)}, giving ${rupees(answer)}.`,
      answer,
      errors: [
        err((a * d) / 100, 'Took the reserve on the whole issue.', 'The portion that converts into shares needs no cash, so it carries no reserve.', true),
        err(((a - non) * d) / 100, 'Took the reserve on the convertible portion.', 'The reserve belongs to the portion that will be repaid.'),
        err((non * investPct(y)) / 100, 'Used the investment percentage.', `The reserve is ${d}%.`),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (amt(q, 'Debentures outstanding') * (1 - amt(q, 'Convertible portion') / 100) * drrPct(yearIn(q))) / 100);
  },
};

// ---------------------------------------------------------------- c4: the investment

export const investmentTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-investment', 'c4', 'numeric', 'easy', 2),
  generate(rng) {
    const y = pickYear(rng);
    const total = pickCount(rng) * FACE;
    const maturing = (total * rng.pick([1, 2, 3])) / 4;
    const c = rng.bool() ? UNLISTED_OTHER : rng.pick(LISTED);
    const i = investPct(y);
    const d = drrPct(y);
    const answer = (maturing * i) / 100;
    return numericBody({
      prompt: rich(`Find the least sum ${pickFor(rng, c)} must invest or deposit on or before 30 April ${y} in respect of its debentures.`, [
        detailsTable([yearRow(y), ['Class of company', c.words], ['Debentures outstanding', rupees(total)], [`Debentures maturing in the year ending 31 March ${y + 1}`, rupees(maturing)]]),
      ]),
      conventions: [RULE(y), WHOLE_ANSWER],
      hints: ['The base is not the whole issue.', 'Which debentures fall due in the coming year?'],
      working: [{ title: 'Investment', text: `${i}% of ${rupees(maturing)} = ${rupees(answer)}` }],
      explanation: `The sum is ${i}% of the debentures maturing in the coming year, not of everything outstanding: ${rupees(answer)}.`,
      answer,
      errors: [
        err((total * i) / 100, 'Took the percentage on all debentures outstanding.', 'The investment is measured on the debentures maturing in the coming year only.', true),
        err((maturing * d) / 100, 'Used the reserve percentage.', `The investment is ${i}%; ${d}% is the reserve.`),
        err((total * d) / 100, 'Worked out the reserve instead.', 'The question asks for the investment, on debentures maturing.'),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (amt(q, 'Debentures maturing') * investPct(yearIn(q))) / 100);
  },
};

// ---------------------------------------------------------------- c5: lump sum

const MONTH_ENDS: [number, string][] = [[3, '30 June'], [6, '30 September'], [9, '31 December']];

export const cashLumpSumTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-cash-lump-sum', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const y = pickYear(rng);
    const n = pickCount(rng);
    const a = n * FACE;
    const rate = pickRate(rng);
    const p = pickPremium(rng);
    const [m, end] = rng.pick(MONTH_ENDS);
    const prem = (a * p) / 100;
    const int = (a * rate * m) / 1200;
    const answer = a + prem + int;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} redeems all its ${rate}% debentures on ${end} ${y}, with interest to that date. Interest was last paid on 31 March ${y}. Find the total paid to the debentureholders.`, [
        detailsTable([['Debentures redeemed', rupees(a)], ['Debenture rate', pct(rate)], ['Premium on redemption', pct(p)], ['Months of accrued interest', `${m} months`]]),
      ]),
      conventions: [SIMPLE_MONTHS, 'Tax deducted at source on the interest is ignored.', WHOLE_ANSWER],
      hints: ['Three amounts are paid: nominal value, premium and accrued interest.', 'Interest runs only from the last interest date.'],
      working: [
        { title: 'Premium', text: `${p}% of ${rupees(a)} = ${rupees(prem)}` },
        { title: 'Accrued interest', text: `${rupees(a)} × ${rate}% × ${m}/12 = ${rupees(int)}` },
        { title: 'Total', text: `${rupees(a)} + ${rupees(prem)} + ${rupees(int)} = ${rupees(answer)}` },
      ],
      explanation: `The holders receive the nominal value, the premium and the interest accrued since 31 March: ${rupees(answer)}.`,
      answer,
      errors: [
        err(a + prem, 'Left out the accrued interest.', 'The redemption is with interest to the date of payment.', true),
        err(a + int, 'Left out the premium.', 'The debentures are redeemed above their nominal value.'),
        err(a + prem + (a * rate) / 100, 'Charged a full year’s interest.', `Only ${m} months have passed since interest was last paid.`),
      ],
    });
  },
  verify(q) {
    const a = amt(q, 'Debentures redeemed');
    return near(q.answer, a * (1 + amt(q, 'Premium') / 100 + (amt(q, 'Debenture rate') * amt(q, 'Months')) / 1200));
  },
};

export const bankAfterTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-bank-after-redemption', 'c5', 'numeric', 'complex', 4),
  generate(rng) {
    const y = pickYear(rng);
    const a = pickCount(rng) * FACE;
    const p = pickPremium(rng);
    const iRate = rng.pick([6, 7, 8]);
    const inv = (a * investPct(y)) / 100;
    const int = (inv * iRate) / 100;
    const pay = a + (a * p) / 100;
    const open = pay - inv + rng.step(50000, 400000, 10000);
    const answer = open + inv + int - pay;
    return numericBody({
      prompt: rich(`On 31 March ${y + 1} ${pickCompany(rng)} realises its investment, receives the year’s interest on it and redeems all its debentures. Find the bank balance after these transactions.`, [
        detailsTable([
          ['Bank balance before these transactions', rupees(open)],
          ['Debentures redeemed', rupees(a)],
          ['Premium on redemption', pct(p)],
          ['Investment held', rupees(inv)],
          ['Interest rate on the investment', pct(iRate)],
        ]),
      ]),
      conventions: [AT_BOOK, 'The investment was held for the whole year.', 'Debenture interest for the year has already been paid.', WHOLE_ANSWER],
      hints: ['Two receipts and one payment.', 'The payment includes the premium.'],
      working: [
        { title: 'Receipts', text: `${rupees(inv)} + ${rupees(int)} = ${rupees(inv + int)}` },
        { title: 'Payment', text: `${rupees(a)} + ${p}% = ${rupees(pay)}` },
        { title: 'Balance', text: `${rupees(open)} + ${rupees(inv + int)} − ${rupees(pay)} = ${rupees(answer)}` },
      ],
      explanation: `The investment and its interest come in, and the holders are paid ${rupees(pay)}, leaving ${rupees(answer)}.`,
      answer,
      errors: [
        err(open + inv + int - a, 'Left out the premium.', 'The holders are paid the premium as well as the nominal value.', true),
        err(open + inv - pay, 'Left out the interest on the investment.', 'The year’s interest is received with the investment.'),
        err(open + int - pay + 2 * inv, 'Counted the investment twice.', 'The investment is realised once, at book value.'),
      ],
    });
  },
  verify(q) {
    const a = amt(q, 'Debentures redeemed');
    const inv = amt(q, 'Investment held');
    return near(q.answer, amt(q, 'Bank balance') + inv * (1 + amt(q, 'Interest rate') / 100) - a * (1 + amt(q, 'Premium') / 100));
  },
};

export const generalReserveTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-general-reserve', 'c5', 'numeric', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const a = pickCount(rng) * FACE;
    const need = (a * drrPct(y)) / 100;
    const bal = roundToUnit((need * rng.int(2, 8)) / 10, 1000);
    if (bal <= 0 || bal >= need) return null;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} redeems all its debentures during the year. Find the amount transferred to General Reserve after redemption.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures redeemed', rupees(a)], ['Debenture Redemption Reserve balance before the top-up', rupees(bal)]]),
      ]),
      conventions: [RULE(y), TOPPED_UP, DRR_TO_GR, WHOLE_ANSWER],
      hints: ['What does the reserve stand at just before redemption?', 'The whole of that balance moves.'],
      working: [
        { title: 'Top-up', text: `${rupees(need)} − ${rupees(bal)} = ${rupees(need - bal)}` },
        { title: 'Transfer', text: `${rupees(bal)} + ${rupees(need - bal)} = ${rupees(need)}` },
      ],
      explanation: `The reserve is first brought to ${rupees(need)}, and that whole balance goes to General Reserve once the debentures are redeemed.`,
      answer: need,
      errors: [
        err(bal, 'Transferred only the balance before the top-up.', 'The shortfall is made good first, so the balance transferred is the full requirement.', true),
        err(need - bal, 'Transferred only the top-up.', 'The whole reserve is released.'),
        err((a * investPct(y)) / 100, 'Used the investment percentage.', `The reserve stands at ${drrPct(y)}% of the debentures.`),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (amt(q, 'Debentures redeemed') * drrPct(yearIn(q))) / 100);
  },
};

// ---------------------------------------------------------------- c6: instalments

export const instalmentDrrTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-instalment-drr', 'c6', 'numeric', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const k = rng.int(4, 5);
    const inst = 100000 * rng.int(2, 12);
    const j = rng.int(1, k - 2);
    const total = k * inst;
    const out = total - j * inst;
    const d = drrPct(y);
    const answer = (out * d) / 100;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} repays its debentures in ${k} equal yearly instalments. ${j === 1 ? 'One instalment has' : `${j} instalments have`} been paid. Find the Debenture Redemption Reserve required on what is still outstanding.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures issued', rupees(total)], ['Number of equal instalments', String(k)], ['Instalments paid', String(j)]]),
      ]),
      conventions: [RULE(y), WHOLE_ANSWER],
      hints: ['The reserve follows the debentures outstanding.', 'Take off the instalments already paid.'],
      working: [
        { title: 'Instalment', text: `${rupees(total)} / ${k} = ${rupees(inst)}` },
        { title: 'Outstanding', text: `${rupees(total)} − ${j} × ${rupees(inst)} = ${rupees(out)}` },
        { title: 'Reserve', text: `${d}% of ${rupees(out)} = ${rupees(answer)}` },
      ],
      explanation: `Only ${rupees(out)} is still outstanding, so the reserve required is ${rupees(answer)}.`,
      answer,
      errors: [
        err((total * d) / 100, 'Took the reserve on the original issue.', 'The reserve is measured on debentures outstanding, and some have been repaid.', true),
        err((inst * d) / 100, 'Took the reserve on one instalment.', 'Every debenture still outstanding carries the reserve.'),
        err((out * investPct(y)) / 100, 'Used the investment percentage.', `The reserve is ${d}%.`),
      ],
    });
  },
  verify(q) {
    const total = amt(q, 'Debentures issued');
    return near(q.answer, (total * (1 - amt(q, 'Instalments paid') / amt(q, 'Number of equal')) * drrPct(yearIn(q))) / 100);
  },
};

export const instalmentInterestTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-instalment-interest', 'c6', 'numeric', 'complex', 3),
  generate(rng) {
    const y = pickYear(rng);
    const k = rng.int(2, 4);
    const inst = 100000 * rng.int(2, 10);
    const open = k * inst;
    const rate = pickRate(rng);
    const [m, end] = rng.pick(MONTH_ENDS);
    const before = (open * rate * m) / 1200;
    const after = ((open - inst) * rate * (12 - m)) / 1200;
    const answer = before + after;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} had ${rate}% debentures outstanding on 1 April ${y} and repaid an instalment at par on ${end} ${y}. Find the debenture interest for the year ended 31 March ${y + 1}.`, [
        detailsTable([['Debentures on 1 April', rupees(open)], ['Instalment repaid', rupees(inst)], ['Debenture rate', pct(rate)], ['Months before the instalment', `${m} months`]]),
      ]),
      conventions: [FY_END, SIMPLE_MONTHS, WHOLE_ANSWER],
      hints: ['Split the year at the date of the instalment.', 'Interest falls with the balance outstanding.'],
      working: [
        { title: 'Before the instalment', text: `${rupees(open)} × ${rate}% × ${m}/12 = ${rupees(before)}` },
        { title: 'After the instalment', text: `${rupees(open - inst)} × ${rate}% × ${12 - m}/12 = ${rupees(after)}` },
        { title: 'Total', text: `${rupees(before)} + ${rupees(after)} = ${rupees(answer)}` },
      ],
      explanation: `Interest runs on the full balance up to the instalment and on the reduced balance after it: ${rupees(answer)}.`,
      answer,
      errors: [
        err((open * rate) / 100, 'Charged a full year on the opening balance.', 'The balance fell when the instalment was repaid.', true),
        err(((open - inst) * rate) / 100, 'Charged a full year on the closing balance.', 'The instalment was outstanding until it was repaid.'),
        err(before, 'Stopped interest at the instalment date.', 'The debentures not repaid go on earning interest.'),
      ],
    });
  },
  verify(q) {
    const open = amt(q, 'Debentures on');
    const inst = amt(q, 'Instalment repaid');
    const r = amt(q, 'Debenture rate');
    const m = amt(q, 'Months before');
    return near(q.answer, (open * r * 12 - inst * r * (12 - m)) / 1200);
  },
};

// ---------------------------------------------------------------- c7: conversion

const convertAt = (rng: Rng) => rng.pick([20, 25, 40, 50]);

export const conversionSharesTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-conversion-shares', 'c7', 'numeric', 'medium', 2),
  generate(rng) {
    const d = 1000 * rng.int(2, 20);
    const p = rng.pick([5, 10, 20]);
    const s = convertAt(rng);
    const value = d * (FACE + p);
    const answer = value / s;
    return otherNumericBody({
      prompt: rich(`Holders of ${count(d)} debentures of ${pickCompany(rng)} convert them into equity shares at the redemption value. Find the number of shares issued.`, [
        detailsTable([['Debentures converted', count(d)], ['Nominal value of a debenture', rupees(FACE)], ['Premium on redemption', pct(p)], ['Face value of a share', rupees(10)], ['Issue price of a share on conversion', rupees(s)]]),
      ]),
      conventions: ['The debentures are converted at their redemption value, premium included.', 'Give the answer as a whole number of shares.'],
      hints: ['What is each debenture worth at redemption?', 'Divide by the issue price, not the face value.'],
      working: [
        { title: 'Redemption value', text: `${count(d)} × ${rupees(FACE + p)} = ${rupees(value)}` },
        { title: 'Shares', text: `${rupees(value)} / ${rupees(s)} = ${count(answer)}` },
      ],
      explanation: `The holders are owed ${rupees(value)}, which buys ${count(answer)} shares at ${rupees(s)}.`,
      unit: 'count',
      answer,
      display: `${count(answer)} shares`,
      errors: [
        err((d * FACE) / s, 'Ignored the premium on redemption.', 'The conversion is at the redemption value.', true),
        err(value / 10, 'Divided by the face value of a share.', 'Shares are issued at the conversion price.'),
        err((d * FACE) / 10, 'Ignored both the premium and the conversion price.', 'Use the redemption value and the issue price.'),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (amt(q, 'Debentures converted') * amt(q, 'Nominal value') * (1 + amt(q, 'Premium') / 100)) / amt(q, 'Issue price'));
  },
};

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export const conversionRatioTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-conversion-ratio', 'c7', 'numeric', 'easy', 2),
  generate(rng) {
    const p = rng.pick([5, 10, 20]);
    const s = rng.pick([15, 20, 30, 40]);
    const value = FACE + p;
    const g = gcd(value, s);
    const a = value / g;
    const b = s / g;
    return otherNumericBody({
      prompt: rich(`Debentures of ${pickCompany(rng)} are redeemable at a premium of ${p}%, and the holders may take equity shares for the redemption value. Find the conversion ratio of shares to debentures.`, [
        detailsTable([['Nominal value of a debenture', rupees(FACE)], ['Premium on redemption', pct(p)], ['Face value of a share', rupees(10)], ['Issue price of a share on conversion', rupees(s)]]),
      ]),
      conventions: ['The debentures are converted at their redemption value, premium included.', 'Give the ratio as shares : debentures in lowest terms, for example 5:2.'],
      hints: ['Value of one debenture at redemption ÷ price of one share.', 'Reduce the result to lowest terms.'],
      working: [{ title: 'Ratio', text: `${rupees(value)} : ${rupees(s)} = ${a}:${b}` }],
      explanation: `Each debenture is worth ${rupees(value)} and each share costs ${rupees(s)}, so the ratio is ${a}:${b}.`,
      unit: 'ratio',
      answer: a / b,
      display: `${a}:${b}`,
      errors: [
        err(FACE / s, 'Ignored the premium on redemption.', 'The redemption value is what is converted.', true),
        err(value / 10, 'Divided by the face value of a share.', 'A share is issued at the conversion price.'),
        err(s / value, 'Turned the ratio upside down.', 'The ratio is shares to debentures.'),
      ],
    });
  },
  verify(q) {
    return near(q.answer, (FACE * (1 + amt(q, 'Premium') / 100)) / amt(q, 'Issue price'));
  },
};

export const conversionPremiumTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-conversion-premium', 'c7', 'numeric', 'medium', 2),
  generate(rng) {
    const d = 1000 * rng.int(2, 20);
    const s = convertAt(rng);
    const value = d * FACE;
    const n = value / s;
    const answer = n * (s - 10);
    return numericBody({
      prompt: rich(`${pickCompany(rng)} converts debentures at par into equity shares of ${rupees(10)} each. Find the amount credited to the Securities Premium Account.`, [
        detailsTable([['Debentures converted', count(d)], ['Nominal value of a debenture', rupees(FACE)], ['Face value of a share', rupees(10)], ['Issue price of a share on conversion', rupees(s)]]),
      ]),
      conventions: ['The debentures are converted at par, with no premium on redemption.', WHOLE_ANSWER],
      hints: ['Find the number of shares first.', 'Only the excess over face value is premium.'],
      working: [
        { title: 'Shares', text: `${rupees(value)} / ${rupees(s)} = ${count(n)}` },
        { title: 'Premium', text: `${count(n)} × ${rupees(s - 10)} = ${rupees(answer)}` },
      ],
      explanation: `${count(n)} shares are issued at ${rupees(s - 10)} above face value, so ${rupees(answer)} goes to the Securities Premium Account.`,
      answer,
      errors: [
        err(n * 10, 'Gave the share capital credit.', 'Face value goes to share capital; the premium is the excess.', true),
        err(value, 'Credited the whole amount converted.', 'Share capital takes the face value out of this amount.'),
        err(d * (s - 10), 'Multiplied by the number of debentures.', 'The premium arises per share issued.'),
      ],
    });
  },
  verify(q) {
    const s = amt(q, 'Issue price');
    return near(q.answer, amt(q, 'Debentures converted') * amt(q, 'Nominal value') * (1 - 10 / s));
  },
};

export const conversionCashTemplate: Template<NumericQuestion> = {
  ...meta('A24.num-conversion-cash', 'c7', 'numeric', 'complex', 3),
  generate(rng) {
    const total = 1000 * rng.step(10, 40, 5);
    const opted = (total * rng.pick([40, 60, 80])) / 100;
    const c = rng.pick([20, 25, 50]);
    const p = rng.pick([5, 10]);
    const conv = (opted * c) / 100;
    const rv = FACE + p;
    const answer = (total - conv) * rv;
    return numericBody({
      prompt: rich(`Holders of debentures of ${pickCompany(rng)} may convert part of their holding into equity shares, the rest being redeemed in cash. Find the total cash paid to all the debentureholders on redemption.`, [
        detailsTable([['Debentures outstanding', count(total)], ['Debentures held by those taking the option', count(opted)], ['Share of a holding that may be converted', pct(c)], ['Nominal value of a debenture', rupees(FACE)], ['Premium on redemption', pct(p)]]),
      ]),
      conventions: ['Those taking the option convert the most they may.', 'Every debenture not converted is redeemed in cash at the premium.', WHOLE_ANSWER],
      hints: ['Only part of the holding of those taking the option is converted.', 'Those not taking the option are paid in full.'],
      working: [
        { title: 'Converted', text: `${c}% of ${count(opted)} = ${count(conv)}` },
        { title: 'Redeemed in cash', text: `${count(total)} − ${count(conv)} = ${count(total - conv)}` },
        { title: 'Cash', text: `${count(total - conv)} × ${rupees(rv)} = ${rupees(answer)}` },
      ],
      explanation: `${count(total - conv)} debentures are redeemed in cash at ${rupees(rv)}: ${rupees(answer)}.`,
      answer,
      errors: [
        err((total - conv) * FACE, 'Left out the premium.', 'Debentures redeemed in cash carry the premium.', true),
        err((total - opted) * rv, 'Treated the whole holding of those taking the option as converted.', `Only ${c}% of those holdings may convert.`),
        err(total * rv, 'Paid cash on every debenture.', 'Debentures converted are settled in shares.'),
        err((opted - conv) * rv, 'Counted only those taking the option.', 'The question asks for the cash paid to all the holders, and those not taking the option are paid in full.'),
      ],
    });
  },
  verify(q) {
    const conv = (amt(q, 'Debentures held') * amt(q, 'Share of a holding')) / 100;
    return near(q.answer, ((amt(q, 'Debentures outstanding') - conv) * amt(q, 'Nominal value') * (100 + amt(q, 'Premium'))) / 100);
  },
};

export const numericTemplates = [
  drrRequiredTemplate,
  drrClassTemplate,
  drrTopupTemplate,
  drrPartlyConvertibleTemplate,
  investmentTemplate,
  cashLumpSumTemplate,
  bankAfterTemplate,
  generalReserveTemplate,
  instalmentDrrTemplate,
  instalmentInterestTemplate,
  conversionSharesTemplate,
  conversionRatioTemplate,
  conversionPremiumTemplate,
  conversionCashTemplate,
] as Template[];
