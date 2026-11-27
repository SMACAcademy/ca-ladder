/**
 * A21 numeric templates: discount and refund on an issue, the true rate of interest, loss on issue under
 * the terms of redemption, debentures issued to a vendor, writing off discount or loss, and interest net
 * of tax deducted at source. Each `verify` recomputes the answer from the figures printed in the prompt.
 */
import type { NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { err, near, numericBody, type Body } from '../shared/accountsBody';
import {
  COMBINED_RULE,
  ON_FACE,
  PAR,
  TDS_PCT,
  TDS_RULE,
  WHOLE_ANSWER,
  atDiscount,
  atPremium,
  debentures,
  factOf,
  factRows,
  factText,
  factsTable,
  gap,
  grouped,
  meta,
  pickCompany,
  pickCount,
  pickFace,
  pickRate,
  pickVendor,
  pickYear,
  priceCell,
  priceOf,
  readIssue,
  readPrice,
  rupees,
  type Issue,
} from './A21.shared';

const details = (q: { prompt: NumericQuestion['prompt'] }, i = 0) => q.prompt.tables?.[i];
const keyOk = (q: NumericQuestion) => q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));
const whole = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));

// ---------------------------------------------------------------- c4: issue price

export const numDiscountTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-discount-on-issue', 'c4', 'numeric', 'easy', 2),
  generate(rng) {
    const face = pickFace(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue: atDiscount(rng), redeem: PAR };
    const d = gap(face, i.issue);
    const total = i.n * d;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} issued debentures on the terms below. How much is debited to the Discount on Issue of Debentures Account?`, [factsTable(factRows(i))]),
      conventions: [WHOLE_ANSWER],
      hints: ['Work the discount on one debenture from its face value.', 'Multiply by the number of debentures.'],
      working: [
        { title: 'Discount per debenture', text: `${i.issue.pct}% of ${rupees(face)} = ${rupees(d)}` },
        { title: 'Total discount', text: `${grouped(i.n)} × ${rupees(d)} = ${rupees(total)}` },
      ],
      explanation: `The Debentures Account is credited with face value and the bank receives less, so the gap of ${rupees(total)} is debited to the Discount on Issue of Debentures Account.`,
      answer: total,
      errors: [
        err(i.n * priceOf(face, i.issue), 'Gave the cash received.', 'That is what the bank receives; the discount is the shortfall below face value.', true),
        err(d, 'Gave the discount on one debenture.', 'The account takes the discount on every debenture issued.'),
        err((i.n * face * i.rate) / 100, 'Used the coupon rate.', 'The coupon rate fixes the interest; the discount has its own percentage.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    if (i === null || i.issue.kind !== 'discount') return false;
    return near(q.answer, (i.n * i.face * i.issue.pct) / 100) && keyOk(q);
  },
};

export const numExcessRefundTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-excess-refund', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const face = pickFace(rng);
    const issue = rng.bool() ? atDiscount(rng) : atPremium(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue, redeem: PAR };
    const m = i.n + (face === 100 ? 500 : 100) * rng.int(1, 12);
    const p = priceOf(face, issue);
    const refund = (m - i.n) * p;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} offered debentures on the terms below, the whole price being payable on application. Applications came in for ${debentures(m)} with the full price. Only the number offered was allotted and the other applications were rejected. How much is refunded?`, [factsTable(factRows(i))]),
      conventions: ['The refund is the application money on the rejected applications.', WHOLE_ANSWER],
      hints: ['Find how many debentures were not allotted.', 'What did each applicant actually pay per debenture?'],
      working: [
        { title: 'Price paid per debenture', text: `${rupees(face)} ${issue.kind === 'discount' ? '-' : '+'} ${rupees(gap(face, issue))} = ${rupees(p)}` },
        { title: 'Rejected', text: `${grouped(m)} - ${grouped(i.n)} = ${grouped(m - i.n)}` },
        { title: 'Refund', text: `${grouped(m - i.n)} × ${rupees(p)} = ${rupees(refund)}` },
      ],
      explanation: `Rejected applicants get back what they paid, ${rupees(p)} a debenture, so ${rupees(refund)} is refunded by debiting the Debenture Application Account.`,
      answer: refund,
      errors: [
        err((m - i.n) * face, 'Refunded at face value.', `Applicants paid the issue price of ${rupees(p)}, not the face value.`, true),
        err(i.n * p, 'Gave the money kept on the debentures allotted.', 'That money stays with the company; the refund is on the rejected applications.'),
        err(m * p, 'Gave all the money received.', 'Only the money on the rejected applications goes back.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    const m = whole(/for ([\d,]+) debentures/.exec(q.prompt.text)?.[1]);
    if (i === null || i.issue.kind === 'par' || !(m > i.n)) return false;
    const sign = i.issue.kind === 'premium' ? 1 : -1;
    return near(q.answer, ((m - i.n) * i.face * (100 + sign * i.issue.pct)) / 100) && keyOk(q);
  },
};

export const numTrueRateTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-true-rate', 'c4', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const face = pickFace(rng);
    const issue = rng.bool() ? atDiscount(rng) : atPremium(rng, 5);
    const rate = pickRate(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate, issue, redeem: PAR };
    const p = priceOf(face, issue);
    const yearly = (face * rate) / 100;
    const answer = roundTo((yearly / p) * 100, 2);
    const signed = issue.kind === 'discount' ? rate + issue.pct : rate - issue.pct;
    const errors = [
      err(rate, 'Gave the coupon rate.', 'The coupon rate is on face value; the true rate is on the cash the company actually got.', true),
      err(signed, 'Added or took off the percentage of the issue price.', 'The true rate is a division by the price, not an addition to the rate.'),
      err(roundTo((rate * p) / face, 2), 'Multiplied by the price instead of dividing.', 'The yearly interest is divided by the issue price.'),
    ];
    if (errors.some((e) => Math.abs(e.value - answer) < 0.05)) return null;
    return {
      prompt: rich(`${pickCompany(rng)} issued debentures on the terms below. Find the true rate of interest the company bears on the cash it received.`, [factsTable(factRows(i))]),
      conventions: ['True rate = yearly interest per debenture ÷ issue price per debenture × 100.', ON_FACE, 'Give the answer as a percentage to two decimal places.'],
      hints: ['Yearly interest is on face value.', 'Divide by what the company received per debenture.'],
      working: [
        { title: 'Yearly interest', text: `${rate}% of ${rupees(face)} = ${rupees(yearly)}` },
        { title: 'Issue price', text: rupees(p) },
        { title: 'True rate', text: `${rupees(yearly)} ÷ ${rupees(p)} × 100 = ${answer}%` },
      ],
      explanation: `Interest stays at ${rupees(yearly)} a debenture on the ${rupees(p)} actually received, so the true rate is ${answer}%, ${issue.kind === 'discount' ? 'above' : 'below'} the coupon rate.`,
      unit: 'percent',
      answer,
      tolerance: 0.01,
      display: `${answer}%`,
      errors,
    };
  },
  verify(q) {
    const i = readIssue(details(q));
    if (i === null || i.issue.kind === 'par') return false;
    const sign = i.issue.kind === 'premium' ? 1 : -1;
    return near(q.answer, roundTo((i.rate * 100) / (100 + sign * i.issue.pct), 2)) && keyOk(q);
  },
};

// ---------------------------------------------------------------- c5: loss on issue

export const numLossParTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-loss-par-premium', 'c5', 'numeric', 'easy', 2),
  generate(rng) {
    const face = pickFace(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue: PAR, redeem: atPremium(rng) };
    const rp = gap(face, i.redeem);
    const loss = i.n * rp;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} issued debentures on the terms below. How much is debited to the Loss on Issue of Debentures Account on allotment?`, [factsTable(factRows(i))]),
      conventions: ['The premium payable on redemption is provided for on allotment.', WHOLE_ANSWER],
      hints: ['What will the company pay on redemption above the face value?', 'The whole of that extra is provided for now.'],
      working: [
        { title: 'Redemption premium per debenture', text: `${i.redeem.pct}% of ${rupees(face)} = ${rupees(rp)}` },
        { title: 'Loss on issue', text: `${grouped(i.n)} × ${rupees(rp)} = ${rupees(loss)}` },
      ],
      explanation: `The company will repay more than it borrowed, so ${rupees(loss)} is debited to the Loss on Issue of Debentures Account and credited to the Premium on Redemption of Debentures Account.`,
      answer: loss,
      errors: [
        err(i.n * (face + rp), 'Took the whole redemption price as the loss.', 'Only the part above the amount received is a loss.', true),
        err(rp, 'Gave the premium on one debenture.', 'The provision covers every debenture issued.'),
        err((i.n * face * i.rate) / 100, 'Used the coupon rate.', 'The coupon rate fixes the interest, not the redemption premium.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    if (i === null || i.issue.kind !== 'par' || i.redeem.kind !== 'premium') return false;
    return near(q.answer, (i.n * i.face * i.redeem.pct) / 100) && keyOk(q);
  },
};

export const numLossCombinedTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-loss-combined', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const face = pickFace(rng);
    const discounted = rng.bool(0.6);
    const issue = discounted ? atDiscount(rng) : atPremium(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue, redeem: atPremium(rng) };
    const g = gap(face, issue);
    const rp = gap(face, i.redeem);
    const loss = discounted ? i.n * (g + rp) : i.n * rp;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} issued debentures on the terms below. How much is debited to the Loss on Issue of Debentures Account on allotment?`, [factsTable(factRows(i))]),
      conventions: [COMBINED_RULE, 'Any premium on issue is credited to the Securities Premium Account.', WHOLE_ANSWER],
      hints: ['Treat what happens at issue and what happens at redemption one at a time.', 'A premium received on issue is not set against the loss.'],
      working: discounted
        ? [
            { title: 'Discount per debenture', text: `${issue.pct}% of ${rupees(face)} = ${rupees(g)}` },
            { title: 'Redemption premium per debenture', text: `${i.redeem.pct}% of ${rupees(face)} = ${rupees(rp)}` },
            { title: 'Loss on issue', text: `${grouped(i.n)} × (${rupees(g)} + ${rupees(rp)}) = ${rupees(loss)}` },
          ]
        : [
            { title: 'Issue premium', text: `${issue.pct}% of ${rupees(face)} = ${rupees(g)}, credited to the Securities Premium Account` },
            { title: 'Loss on issue', text: `${grouped(i.n)} × ${rupees(rp)} = ${rupees(loss)}` },
          ],
      explanation: discounted
        ? `Both the discount and the redemption premium are costs of this borrowing, so the account takes ${rupees(loss)}.`
        : `The premium on issue goes to the Securities Premium Account and is kept apart; the account takes only the redemption premium, ${rupees(loss)}.`,
      answer: loss,
      errors: discounted
        ? [
            err(i.n * rp, 'Left out the discount.', 'Under the stated rule the discount goes to the same account as the redemption premium.', true),
            err(i.n * g, 'Left out the redemption premium.', 'The premium payable on redemption is provided for on allotment.'),
            err(i.n * Math.abs(g - rp), 'Took the difference between the two.', 'Both are costs, so they add up.'),
            err(i.n * (face + rp), 'Gave the amount repayable.', 'Only the discount and the premium payable are the loss.'),
          ]
        : [
            err(i.n * (g + rp), 'Added the issue premium to the loss.', 'An issue premium is money received, credited to the Securities Premium Account.', true),
            ...(rp > g ? [err(i.n * (rp - g), 'Set the issue premium off against the redemption premium.', 'The two are recorded separately, so nothing is netted.')] : []),
            err(i.n * g, 'Gave the issue premium.', 'That is the credit to the Securities Premium Account.'),
            err(i.n * (face + rp), 'Gave the amount repayable.', 'Only the premium payable on redemption is the loss.'),
          ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    if (i === null || i.redeem.kind !== 'premium' || i.issue.kind === 'par') return false;
    const pct = i.redeem.pct + (i.issue.kind === 'discount' ? i.issue.pct : 0);
    return near(q.answer, (i.n * i.face * pct) / 100) && keyOk(q);
  },
};

// ---------------------------------------------------------------- c7: vendors

export const numVendorCountTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-vendor-count', 'c7', 'numeric', 'easy', 2),
  generate(rng): Body<NumericQuestion> | null {
    const face = rng.pick([100, 100, 1000]);
    const issue = rng.bool() ? atDiscount(rng) : atPremium(rng);
    const n = (face === 100 ? 500 : 100) * rng.int(2, 30);
    const p = priceOf(face, issue);
    const pc = n * p;
    const vendor = pickVendor(rng);
    const body = numericBody({
      prompt: rich(`${pickCompany(rng)} owes ${vendor} ${rupees(pc)} for assets bought and settles the whole amount by issuing debentures on the terms below. How many debentures are issued?`, [
        factsTable([
          ['Purchase consideration', rupees(pc)],
          ['Face value of each debenture', rupees(face)],
          ['Issued', priceCell(issue)],
        ]),
      ]),
      conventions: ['Give the answer as a number of debentures.'],
      hints: ['Divide what is owed by the price at which each debenture is issued, not by its face value.'],
      working: [
        { title: 'Issue price', text: rupees(p) },
        { title: 'Debentures issued', text: `${rupees(pc)} ÷ ${rupees(p)} = ${grouped(n)}` },
      ],
      explanation: `Each debenture settles ${rupees(p)} of the debt, so ${grouped(n)} are needed.`,
      answer: n,
      errors: [
        err(pc / face, 'Divided by face value.', 'Each debenture settles its issue price, not its face value.', true),
        err(n * face, 'Gave the nominal value of the debentures.', 'The question asks how many debentures, not their value.'),
        err(pc, 'Gave the purchase consideration.', 'That is the amount to be settled, not the number of debentures.'),
      ],
    });
    return body === null ? null : { ...body, unit: 'count', display: debentures(n) };
  },
  verify(q) {
    const f = details(q);
    const pc = factOf(f, 'Purchase consideration');
    const face = factOf(f, 'Face value');
    const issue = readPrice(factText(f, 'Issued'));
    if (issue === null) return false;
    const sign = issue.kind === 'premium' ? 1 : -1;
    return q.unit === 'count' && near((q.answer * face * (100 + sign * issue.pct)) / 100, pc) && keyOk(q);
  },
};

// ---------------------------------------------------------------- c8: writing off

export const numWriteOffSlmTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-writeoff-slm', 'c8', 'numeric', 'easy', 2),
  generate(rng) {
    const face = pickFace(rng);
    const withPremium = rng.bool();
    const life = rng.pick([3, 4, 5]);
    const i: Issue = { n: pickCount(rng, face, 12, 8), face, rate: pickRate(rng), issue: atDiscount(rng), redeem: withPremium ? atPremium(rng) : PAR };
    const total = i.n * (gap(face, i.issue) + (withPremium ? gap(face, i.redeem) : 0));
    const yearly = total / life;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} issued debentures on the terms below, all redeemable together at the end of ${life} years. How much is written off to the Profit and Loss Account each year?`, [factsTable(factRows(i))]),
      conventions: [...(withPremium ? [COMBINED_RULE] : []), 'The whole balance is written off in equal amounts over the life of the debentures.', WHOLE_ANSWER],
      hints: ['Find the whole amount to be written off first.', 'All the debentures stay out for the full term, so each year bears an equal share.'],
      working: [
        { title: 'Amount to write off', text: rupees(total) },
        { title: 'Each year', text: `${rupees(total)} ÷ ${life} = ${rupees(yearly)}` },
      ],
      explanation: `Debentures repaid in one sum benefit each year equally, so ${rupees(yearly)} is written off a year.`,
      answer: yearly,
      errors: [
        err(total, 'Wrote the whole amount off in one year.', 'The cost is spread over the years that benefit from the borrowing.', true),
        err(total / (life - 1), 'Spread it over one year too few.', `The debentures run for ${life} full years.`),
        err((i.n * face) / life, 'Spread the nominal value.', 'Only the discount or loss is written off; the debentures themselves are repaid.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    const life = Number(/end of (\d) years/.exec(q.prompt.text)?.[1]);
    if (i === null || i.issue.kind !== 'discount') return false;
    return near(q.answer * life, (i.n * i.face * (i.issue.pct + i.redeem.pct)) / 100) && keyOk(q);
  },
};

const PATTERNS: number[][] = [[3, 2, 1], [4, 3, 2, 1], [5, 4, 3, 2, 1], [10, 6, 4], [10, 7, 3], [10, 8, 4, 2]];

export const numWriteOffOutstandingTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-writeoff-outstanding', 'c8', 'numeric', 'complex', 4),
  generate(rng) {
    const face = rng.pick([100, 1000]);
    const pattern = rng.pick(PATTERNS);
    const top = pattern[0] ?? 1;
    const sum = pattern.reduce((a, b) => a + b, 0);
    const n = (face === 100 ? 1000 : 100) * 60 * rng.int(1, 6);
    const issue = atDiscount(rng);
    const d = gap(face, issue);
    const total = n * d;
    const k = rng.int(1, pattern.length);
    const x = pattern[k - 1] ?? 0;
    const flipped = pattern[pattern.length - k] ?? 0;
    const answer = (total * x) / sum;
    const outstanding = pattern.map((v, y) => [`Year ${y + 1}`, rupees((n * face * v) / top)]);
    return numericBody({
      prompt: rich(`${pickCompany(rng)} issued ${grouped(n)} debentures of ${rupees(face)} each at a discount of ${issue.pct}%, to be redeemed in parts at the year-ends. The nominal value outstanding during each year is below. How much of the discount is written off in Year ${k}?`, [table(['Year', 'Nominal value outstanding'], outstanding, 'Debentures outstanding')]),
      conventions: ['The debentures are redeemed at different dates, so the discount is written off in the ratio of the debentures outstanding in each year.', WHOLE_ANSWER],
      hints: ['Write the outstanding amounts as a ratio and add its terms.', `Year ${k} bears its own term over that total.`],
      working: [
        { title: 'Total discount', text: `${grouped(n)} × ${rupees(d)} = ${rupees(total)}` },
        { title: 'Ratio of outstanding amounts', text: pattern.join(' : ') },
        { title: `Year ${k}`, text: `${rupees(total)} × ${x} ÷ ${sum} = ${rupees(answer)}` },
      ],
      explanation: `A year with more debentures outstanding gets more benefit from the loan, so Year ${k} bears ${x}/${sum} of the discount: ${rupees(answer)}.`,
      answer,
      errors: [
        err(total / pattern.length, 'Wrote the discount off in equal amounts.', 'Equal amounts suit debentures repaid in one sum; these are repaid in parts.', true),
        err((total * flipped) / sum, 'Reversed the ratio.', 'The earliest years have the most outstanding, so they bear the most.'),
        err((n * face * x) / sum, 'Applied the ratio to the nominal value.', 'Only the discount is written off.'),
        err(total, 'Wrote off the whole discount.', 'It is spread over all the years of the debentures.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const n = whole(/issued ([\d,]+) debentures/.exec(t)?.[1]);
    const face = whole(/of ₹ ([\d,]+) each/.exec(t)?.[1]);
    const pct = Number(/discount of (\d+)%/.exec(t)?.[1]);
    const k = Number(/written off in Year (\d)/.exec(t)?.[1]);
    const rows = (details(q)?.rows ?? []).map((r) => whole(r[1]));
    const total = rows.reduce((a, b) => a + b, 0);
    const share = rows[k - 1] ?? NaN;
    return near(q.answer, ((n * face * pct) / 100) * (share / total)) && keyOk(q);
  },
};

// ---------------------------------------------------------------- c9: interest

export const numInterestNetTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-interest-net', 'c9', 'numeric', 'medium', 3),
  generate(rng) {
    const face = 100;
    const half = rng.bool();
    const i: Issue = { n: 4000 * rng.int(1, 15), face, rate: pickRate(rng), issue: { kind: 'discount', pct: rng.pick([5, 10]) }, redeem: PAR };
    const factor = half ? 200 : 100;
    const gross = (i.n * face * i.rate) / factor;
    const tds = (gross * TDS_PCT) / 100;
    const net = gross - tds;
    const onPrice = (i.n * priceOf(face, i.issue) * i.rate) / factor;
    return numericBody({
      prompt: rich(`${pickCompany(rng)} has the debentures below outstanding and pays interest ${half ? 'half-yearly' : 'once a year'}. How much is paid to the debenture holders on one interest date?`, [factsTable(factRows(i))]),
      conventions: [ON_FACE, TDS_RULE, WHOLE_ANSWER],
      hints: ['Interest runs on face value whatever the issue price was.', half ? 'One interest date covers half a year.' : 'One interest date covers the whole year.', 'Holders are paid the interest less the tax deducted.'],
      working: [
        { title: 'Interest due', text: `${rupees(i.n * face)} × ${i.rate}%${half ? ' × 6/12' : ''} = ${rupees(gross)}` },
        { title: 'Tax deducted', text: `${TDS_PCT}% of ${rupees(gross)} = ${rupees(tds)}` },
        { title: 'Paid to holders', text: `${rupees(gross)} - ${rupees(tds)} = ${rupees(net)}` },
      ],
      explanation: `${rupees(gross)} of interest falls due; ${rupees(tds)} is held back for the tax authorities and ${rupees(net)} reaches the holders.`,
      answer: net,
      errors: [
        err(gross, 'Did not deduct the tax.', 'The company pays holders the net amount and remits the tax itself.', true),
        err(tds, 'Gave the tax deducted.', 'That goes to the tax authorities, not to the holders.'),
        err((onPrice * (100 - TDS_PCT)) / 100, 'Worked the interest on the issue price.', 'Interest runs on face value, whatever the debentures were issued at.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    if (i === null) return false;
    const half = /half-yearly/.test(q.prompt.text);
    return near(q.answer, i.n * i.face * (i.rate / 100) * (half ? 0.5 : 1) * (1 - TDS_PCT / 100)) && keyOk(q);
  },
};

export const numChargeForYearTemplate: Template<NumericQuestion> = {
  ...meta('A21.num-charge-for-year', 'c9', 'numeric', 'complex', 4),
  generate(rng) {
    const face = pickFace(rng);
    const life = rng.pick([3, 4, 5]);
    const y = pickYear(rng);
    const i: Issue = { n: pickCount(rng, face, 12, 8), face, rate: pickRate(rng), issue: atDiscount(rng), redeem: atPremium(rng) };
    const interest = (i.n * face * i.rate) / 100;
    const loss = i.n * (gap(face, i.issue) + gap(face, i.redeem));
    const share = loss / life;
    const answer = interest + share;
    return numericBody({
      prompt: rich(`On 1 April ${y}, ${pickCompany(rng)} issued debentures on the terms below, all redeemable together after ${life} years. What is the total cost of this borrowing charged to the Profit and Loss Account for the year ended 31 March ${y + 1}?`, [factsTable(factRows(i))]),
      conventions: [COMBINED_RULE, 'The loss is written off in equal amounts over the life of the debentures.', ON_FACE, 'Tax deducted at source does not change the interest expense.', WHOLE_ANSWER],
      hints: ['The cost has two parts: interest and a share of the loss on issue.', 'Interest runs on face value for the whole year.'],
      working: [
        { title: 'Interest for the year', text: `${rupees(i.n * face)} × ${i.rate}% = ${rupees(interest)}` },
        { title: 'Loss on issue', text: `${grouped(i.n)} × (${rupees(gap(face, i.issue))} + ${rupees(gap(face, i.redeem))}) = ${rupees(loss)}` },
        { title: 'Share for the year', text: `${rupees(loss)} ÷ ${life} = ${rupees(share)}` },
        { title: 'Total charge', text: `${rupees(interest)} + ${rupees(share)} = ${rupees(answer)}` },
      ],
      explanation: `The true cost of the borrowing for a year is the interest of ${rupees(interest)} plus the ${rupees(share)} of loss on issue that the year bears.`,
      answer,
      errors: [
        err(interest, 'Charged the interest alone.', 'The discount and redemption premium are costs of the borrowing too, spread over its life.', true),
        err(interest + (i.n * gap(face, i.issue)) / life, 'Left out the redemption premium.', 'The loss includes the premium payable on redemption.'),
        err(interest + loss, 'Charged the whole loss in the first year.', 'The loss is spread over the life of the debentures.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(details(q));
    const life = Number(/after (\d) years/.exec(q.prompt.text)?.[1]);
    if (i === null) return false;
    const base = i.n * i.face;
    return near(q.answer, base * (i.rate / 100 + (i.issue.pct + i.redeem.pct) / (100 * life))) && keyOk(q);
  },
};

export const numericTemplates: Template[] = [
  numDiscountTemplate,
  numExcessRefundTemplate,
  numTrueRateTemplate,
  numLossParTemplate,
  numLossCombinedTemplate,
  numVendorCountTemplate,
  numWriteOffSlmTemplate,
  numWriteOffOutstandingTemplate,
  numInterestNetTemplate,
  numChargeForYearTemplate,
];
