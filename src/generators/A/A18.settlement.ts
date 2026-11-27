/**
 * A18 templates (part 2): the amount due to an outgoing partner and how it is settled, the share of profit
 * up to the date of death, joint and separate life policies, and the executor's account. Each `verify`
 * reads the printed figures back and recomputes the answer by a different route.
 */
import type { CommonError, EntryQuestion, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import { interestForMonths, lcm } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  BY_CHEQUE,
  KEEP_OLD_RATIO,
  NO_GOODWILL_AC,
  NO_RATE_AGREED,
  PL_SUSPENSE,
  PREMIUM_EXPENSE,
  SIGNED_CASH,
  SIMPLE_INTEREST,
  amount,
  capAc,
  entryBody,
  entryOk,
  err,
  executorAc,
  fact,
  factAmount,
  factsTable,
  firm,
  firmSentence,
  keyFirst,
  leaver,
  line,
  loanAc,
  meta,
  numericBody,
  others,
  outgoingFrom,
  rateConvention,
  ratioSum,
  share,
  signedRupees,
  stayers,
  tfItem,
  tfTemplate,
  type Firm,
  type TfItem,
} from './A18.shared';
import {
  FY_END,
  WHOLE,
  WHOLE_RUPEES,
  endOf,
  months,
  monthsAfterEndOf,
  monthsToEndOf,
  near,
  ratioText,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  yearEnd,
} from './partnership.shared';
import { shareLines } from './A18.reconstitution';

const NUM_MARKS = { easy: 2, medium: 3, complex: 4 } as const;

/** The date in "<name> dies on <date>" or "retires on <date>". */
const eventDate = (text: string) => /(?:dies|died|death|retires|retired|retirement) on (\d{1,2} \p{L}+ \d{4})/u.exec(text)?.[1];

// ---------------------------------------------------------------- c5: amount due to a retiring partner

export const amountDueTemplate: Template<NumericQuestion> = {
  ...meta('A18.amount-due', 'c5', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const grain = lcm(1000, ratioSum(f));
    const cap = amount(rng, 150000, 900000, 10000);
    const reserve = amount(rng, 30000, 300000, grain);
    const reval = amount(rng, grain, 150000, grain);
    const goodwill = amount(rng, 60000, 600000, grain);
    const drawings = amount(rng, 10000, 90000, 1000);
    if (cap === null || reserve === null || reval === null || goodwill === null || drawings === null) return null;
    const loss = rng.bool(0.35);
    const v = loss ? -reval : reval;
    const L = leaver(f);
    const so = share(f, f.out).toNumber();
    const due = cap + so * (reserve + v + goodwill) - drawings;
    const shareText = share(f, f.out).toString();
    return numericBody({
      prompt: rich(`${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. Using the figures below, find the amount due to ${L}.`, [
        factsTable([
          [`Balance of ${L}’s capital account`, rupees(cap)],
          ['General Reserve', rupees(reserve)],
          ['Result of revaluation', `${loss ? 'Loss' : 'Profit'} of ${rupees(reval)}`],
          ['Goodwill of the firm', rupees(goodwill)],
          [`${L}’s drawings for the year, not yet closed to the capital account`, rupees(drawings)],
        ]),
      ]),
      conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, 'The profit for the year has already been credited to the capital accounts.', WHOLE_RUPEES],
      hints: [`${L}’s share of each firm-level figure is ${shareText}.`, 'Add the shares of reserve, revaluation profit and goodwill; deduct drawings and any revaluation loss.'],
      working: [
        { title: 'Shares', text: `Reserve ${rupees(reserve * so)}; revaluation ${signedRupees(v * so)}; goodwill ${rupees(goodwill * so)}` },
        { title: 'Amount due', text: `${rupees(cap)} + ${rupees(reserve * so)} ${loss ? '−' : '+'} ${rupees(reval * so)} + ${rupees(goodwill * so)} − ${rupees(drawings)} = ${rupees(due)}` },
      ],
      explanation: `${L}’s capital account collects ${L}’s ${shareText} share of the reserve, the revaluation ${loss ? 'loss' : 'profit'} and the goodwill, less the drawings, closing at ${rupees(due)}.`,
      answer: due,
      errors: keyFirst(due, [
        err(cap + so * (reserve + v) + goodwill - drawings, 'Credited the whole goodwill of the firm.', `${L} is paid only for ${L}’s ${shareText} share of the goodwill.`),
        err(due + drawings, 'Did not deduct the drawings.', 'Drawings reduce what the firm owes the partner.'),
        err(due - 2 * v * so, `Treated the revaluation ${loss ? 'loss as a profit' : 'profit as a loss'}.`, `A revaluation ${loss ? 'loss reduces' : 'profit adds to'} what is due.`),
        err(due - goodwill * so, 'Left out goodwill.', `${L} gives up a share of the firm’s goodwill and is paid for it by the continuing partners.`),
      ]),
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const L = f.partners[f.out] ?? '';
    const revalCell = fact(q, 'Result of revaluation') ?? '';
    const v = readAmount(revalCell) * (/^Loss/.test(revalCell) ? -1 : 1);
    const firmLevel = factAmount(q, 'General Reserve') + v + factAmount(q, 'Goodwill of the firm');
    const due = factAmount(q, `Balance of ${L}’s capital account`) + (firmLevel * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio) - factAmount(q, `${L}’s drawings`);
    return near(q.answer, due) && isWhole(due);
  },
};

export const loanInterestDefaultTemplate: Template<NumericQuestion> = {
  ...meta('A18.loan-interest-default', 'c5', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const i = rng.int(0, 8);
    const m = 11 - i;
    const due = amount(rng, 100000, 1200000, 10000);
    if (due === null) return null;
    const L = leaver(f);
    const date = endOf(f.startYear, i);
    const interest = interestForMonths(due, 6, m);
    return numericBody({
      prompt: rich(
        rng.pick([
          `${firmSentence(f)} ${L} retires on ${date}. The amount due to ${L}, ${rupees(due)}, is transferred to ${L}’s loan account and is still unpaid on ${yearEnd(f.startYear)}. Find the interest to be credited to the loan account for the year ending on that date.`,
          `${firmSentence(f)} On ${L}’s retirement on ${date}, ${rupees(due)} due to ${L} is left in the firm as a loan, unpaid at ${yearEnd(f.startYear)}. What interest does the firm credit to ${L}’s loan account up to ${yearEnd(f.startYear)}?`,
        ]),
      ),
      conventions: [NO_RATE_AGREED, SIMPLE_INTEREST, FY_END, WHOLE_RUPEES],
      hints: ['With no rate agreed, the Indian Partnership Act allows interest at 6% a year on the amount due.', `Count the months from ${date} to ${yearEnd(f.startYear)}.`],
      working: [
        { title: 'Months outstanding', text: `${date} to ${yearEnd(f.startYear)} is ${months(m)}.` },
        { title: 'Interest', text: `${rupees(due)} × 6% × ${m}/12 = ${rupees(interest)}` },
      ],
      explanation: `With no rate agreed, the outgoing partner is entitled to interest at 6% a year on the unpaid amount: ${rupees(due)} × 6% × ${m}/12 = ${rupees(interest)}.`,
      answer: interest,
      errors: [
        err((due * 6) / 100, 'Charged interest for a full year.', `The loan was outstanding for only ${months(m)} of the year.`, true),
        err(0, 'Allowed no interest because no rate was agreed.', 'When nothing is agreed, the law gives the outgoing partner interest at 6% a year (or, at the partner’s option, a share of profits).'),
        err(due + interest, 'Gave the loan balance with interest instead of the interest.', 'The question asks for the interest only.'),
        err((due * 6 * (12 - m)) / 1200, 'Counted the months before the retirement.', `Interest runs from the date of retirement, ${date}, to the year end.`),
      ],
    });
  },
  verify(q) {
    const date = eventDate(q.prompt.text);
    const due = rupeesIn(q.prompt.text)[0];
    if (date === undefined || due === undefined || !q.conventions.includes(NO_RATE_AGREED)) return false;
    // Simple interest month by month at half a per cent a month.
    let interest = 0;
    for (let k = 0; k < monthsAfterEndOf(date); k++) interest += due * 0.005;
    return near(q.answer, interest);
  },
};

export const entrySettlementTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-settlement', 'c5', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const due = amount(rng, 150000, 1200000, 1000);
    if (due === null) return null;
    const paid = amount(rng, Math.round(due * 0.2), Math.round(due * 0.6), 10000);
    if (paid === null || paid >= due) return null;
    const L = leaver(f);
    const answer = [line(capAc(L), 'dr', due), line('Bank A/c', 'cr', paid), line(loanAc(L), 'cr', due - paid)];
    return entryBody(rng, {
      prompt: rich(
        rng.pick([
          `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, when ${rupees(due)} is due to ${L}. ${L} is paid ${rupees(paid)} by cheque, and the balance is to be paid later. Pass the journal entry.`,
          `${firmSentence(f)} On ${L}’s retirement on ${yearEnd(f.startYear)}, the amount due to ${L} is ${rupees(due)}. The firm pays ${rupees(paid)} by cheque and keeps the rest as a loan. Journalise the settlement.`,
        ]),
      ),
      conventions: [BY_CHEQUE, WHOLE],
      hints: ['The retiring partner’s capital account must be closed.', 'What is not paid now is owed to the former partner as a loan.'],
      working: [
        { title: 'Unpaid balance', text: `${rupees(due)} − ${rupees(paid)} = ${rupees(due - paid)}` },
        { title: 'Entry', text: `Debit ${capAc(L)} ${rupees(due)}; credit Bank A/c ${rupees(paid)} and ${loanAc(L)} ${rupees(due - paid)}.` },
      ],
      explanation: `${L} is no longer a partner, so ${L}’s capital account is closed with ${rupees(due)}: ${rupees(paid)} is paid and ${rupees(due - paid)} becomes a loan, shown as a liability.`,
      answer,
      narration: `Being the amount due to ${L} settled partly by cheque and the balance transferred to ${L}’s loan account.`,
      distractors: [executorAc(L), 'Cash A/c'],
      errors: [
        err([line(capAc(L), 'dr', paid), line('Bank A/c', 'cr', paid)], 'Recorded only the cash paid.', `${L}’s capital account must be closed; the unpaid ${rupees(due - paid)} is moved to a loan account.`, true),
        err([line(capAc(L), 'dr', due), line(loanAc(L), 'cr', due)], 'Transferred the whole amount to the loan account.', `${rupees(paid)} was paid at once by cheque.`),
        err([line(capAc(L), 'dr', due), line('Bank A/c', 'cr', paid), line(executorAc(L), 'cr', due - paid)], 'Credited an executor’s account.', 'An executor’s account is opened only when a partner dies; a retiring partner’s unpaid balance is a loan.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const [due, paid] = rupeesIn(q.prompt.text);
    if (f === null || due === undefined || paid === undefined) return false;
    const L = f.partners[f.out] ?? '';
    return entryOk(q, [line(capAc(L), 'dr', due), line('Bank A/c', 'cr', paid), line(loanAc(L), 'cr', due - paid)]);
  },
};

const NEW_PAIRS: [number, number][] = [[1, 1], [2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [1, 3], [5, 3], [3, 5]];

export const capitalAdjustmentTemplate: Template<NumericQuestion> = {
  ...meta('A18.capital-adjustment', 'c5', 'numeric', 'complex', NUM_MARKS.complex),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const [p, q] = rng.pick(NEW_PAIRS);
    const total = amount(rng, 400000, 2000000, lcm(10000, 1000 * (p + q), 1000 * (ra + rb), 2000));
    if (total === null) return null;
    const ka = amount(rng, Math.round(total * 0.2), Math.round(total * 0.75), 1000);
    const kb = amount(rng, Math.round(total * 0.15), Math.round(total * 0.7), 1000);
    if (ka === null || kb === null) return null;
    const who = rng.bool() ? 0 : 1;
    const [P, k, term] = who === 0 ? [A, ka, p] : [B, kb, q];
    const required = (total * term) / (p + q);
    const adj = required - k;
    if (adj === 0) return null;
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} After ${L} retires on ${yearEnd(f.startYear)}, ${A} and ${B} agree to share future profits in the ratio ${p}:${q} and to fix the total capital of the firm at ${rupees(total)}, divided in that ratio. A partner whose capital falls short brings in the shortfall, and a partner with a surplus withdraws it. Find the amount ${P} brings in or withdraws.`,
        [factsTable([[`${A}’s capital after all adjustments`, rupees(ka)], [`${B}’s capital after all adjustments`, rupees(kb)]])],
      ),
      conventions: [SIGNED_CASH, BY_CHEQUE, WHOLE_RUPEES],
      hints: [`${P}’s required capital = total capital × ${term}/${p + q}.`, 'Compare it with the adjusted capital: a shortfall is brought in, a surplus is withdrawn.'],
      working: [
        { title: `${P}’s required capital`, text: `${rupees(total)} × ${term}/${p + q} = ${rupees(required)}` },
        { title: 'Adjustment', text: `${rupees(required)} − ${rupees(k)} = ${signedRupees(adj)} (${adj > 0 ? 'brought in' : 'withdrawn'})` },
      ],
      explanation: `${P} should have ${rupees(required)} in the new firm and has ${rupees(k)}, so ${P} ${adj > 0 ? 'brings in' : 'withdraws'} ${rupees(Math.abs(adj))}.`,
      answer: adj,
      errors: keyFirst(adj, [
        err(-adj, 'Got the direction the wrong way round.', `A capital below the required figure is made up by bringing in cash; ${P}’s capital is ${adj > 0 ? 'short' : 'in surplus'}.`),
        err((total * (who === 0 ? ra : rb)) / (ra + rb) - k, 'Divided the total capital in the old ratio.', `The capitals are to follow the new ratio ${p}:${q}.`),
        err(required, 'Gave the required capital instead of the cash to settle.', 'The cash is the difference between the required capital and the adjusted capital.'),
        err(total / 2 - k, 'Divided the total capital equally.', `The capitals are to follow the new ratio ${p}:${q}.`),
      ]),
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const m = /share future profits in the ratio (\d+):(\d+) and to fix the total capital of the firm at (₹ [\d,]+)/.exec(q.prompt.text);
    const who = /Find the amount (\p{L}+) brings in/u.exec(q.prompt.text)?.[1];
    if (f === null || !m || who === undefined) return false;
    const [a, b] = others(f.out);
    const total = readAmount(m[3]);
    const [p, r] = [Number(m[1]), Number(m[2])];
    const i = f.partners.indexOf(who);
    const k = factAmount(q, `${who}’s capital after all adjustments`);
    const term = i === a ? p : i === b ? r : NaN;
    // Required capital from the partner's fraction of the total, then the shortfall.
    return near(q.answer + k, total * (term / (p + r)));
  },
};

// ---------------------------------------------------------------- c5: where the unpaid balance goes (mcq)

interface Unpaid {
  text: (f: Firm) => string;
  correct: (n: string) => string;
  wrong: (n: string) => [string, string, string, boolean?][];
}

const UNPAID: Unpaid[] = [
  {
    text: (f) => `${leaver(f)} retires on ${yearEnd(f.startYear)}, and the amount due to ${leaver(f)} is not paid at once. To which account is the unpaid balance transferred from ${leaver(f)}’s capital account?`,
    correct: (n) => loanAc(n),
    wrong: (n) => [
      [`${n}’s Current A/c`, `Kept ${n} as if still a partner.`, `${n} has left the firm; the amount owed is a liability to an outsider, recorded in a loan account.`, true],
      [executorAc(n), 'Used an executor’s account.', 'An executor’s account is opened only when a partner dies.'],
      ['Profit and Loss Suspense A/c', 'Used the suspense account for the profit share on death.', 'That account carries a deceased partner’s profit share for part of a year; it does not hold amounts owed.'],
    ],
  },
  {
    text: (f) => `${leaver(f)} dies on ${endOf(f.startYear, 5)}, and the amount due is to be paid to the person who represents ${leaver(f)}’s estate. To which account is the balance of ${leaver(f)}’s capital account transferred?`,
    correct: (n) => executorAc(n),
    wrong: (n) => [
      [`${n}’s Current A/c`, `Kept ${n}’s account open as if ${n} were still a partner.`, 'The capital account of a deceased partner is closed and the balance is owed to the estate, represented by the executor.', true],
      ['Profit and Loss Suspense A/c', 'Used the suspense account for the profit share.', 'That account carries the share of profit up to the date of death; the balance owed goes to the executor’s account.'],
      ['Revaluation A/c', 'Used the Revaluation Account.', 'The Revaluation Account records changes in the values of assets and liabilities, not amounts owed to a partner.'],
    ],
  },
];

export const mcqUnpaidBalanceTemplate: Template<McqQuestion> = {
  ...meta('A18.mcq-unpaid-balance', 'c5', 'mcq', 'medium', 1),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const u = rng.pick(UNPAID);
    const n = leaver(f);
    const errors: CommonError<string>[] = u.wrong(n).map(([value, mistake, why, key]) => err(value, mistake, why, key ? true : undefined));
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, u.correct(n), errors);
    const death = u.correct(n) === executorAc(n);
    return {
      prompt: rich(`${firmSentence(f)} ${u.text(f)}`),
      conventions: [],
      hints: ['Is the person still a partner after this date?', death ? 'On a death, the estate is represented by the executor.' : 'An amount owed to a former partner is a liability.'],
      working: [{ title: 'Close the capital account', text: `${capAc(n)} is debited and ${u.correct(n)} is credited with the balance.` }],
      explanation: death
        ? `${n}’s capital account is closed and the balance is owed to the estate, so it is credited to ${executorAc(n)}.`
        : `${n} is no longer a partner, so the unpaid balance is a loan to the firm, credited to ${loanAc(n)} and shown as a liability.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const n = f.partners[f.out] ?? '';
    const want = / dies on /.test(q.prompt.text) ? executorAc(n) : / retires on /.test(q.prompt.text) ? loanAc(n) : undefined;
    return want !== undefined && q.options.find((o) => o.id === q.answer)?.text === want;
  },
};

// ---------------------------------------------------------------- c6: share of profit up to the date of death

/** A death on the last day of a month from April to February, with the months from 1 April. */
function deathDate(rng: Rng, f: Firm) {
  const i = rng.int(0, 10);
  return { date: endOf(f.startYear, i), m: i + 1 };
}

export const deathProfitTimeTemplate: Template<NumericQuestion> = {
  ...meta('A18.death-profit-time', 'c6', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const { date, m } = deathDate(rng, f);
    const profit = amount(rng, 120000, 1500000, lcm(1000, 12 * ratioSum(f)));
    if (profit === null) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const part = (profit * m * so.toNumber()) / 12;
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}. The partnership deed provides that a deceased partner’s share of profit up to the date of death is based on the profit of the previous year. Find ${L}’s share.`,
        [factsTable([[`Profit for the year ended ${yearEnd(f.startYear - 1)}`, rupees(profit)]])],
      ),
      conventions: ['The share is worked on the basis of time.', FY_END, WHOLE_RUPEES],
      hints: [`Count the months from 1 April to ${date}.`, `Take ${L}’s ${so.toString()} share of that part of the year’s profit.`],
      working: [
        { title: 'Months to the date of death', text: `1 April to ${date} is ${months(m)}.` },
        { title: `${L}’s share`, text: `${rupees(profit)} × ${m}/12 × ${so.toString()} = ${rupees(part)}` },
      ],
      explanation: `The profit for the ${months(m)} of the year is estimated from last year’s profit, and ${L} takes ${so.toString()} of it: ${rupees(part)}.`,
      answer: part,
      errors: [
        err(profit * so.toNumber(), 'Gave a full year’s share.', `${L} was a partner for only ${months(m)} of the current year.`, true),
        err((profit * (12 - m) * so.toNumber()) / 12, 'Counted the months after the death.', 'The share covers the months from the start of the year up to the date of death.'),
        err((profit * m) / 12, `Gave the firm’s profit for the period instead of ${L}’s share.`, `${L} takes ${so.toString()} of the profit for the period.`),
        err((profit * m) / 36, 'Took an equal one-third share.', `The old ratio ${ratioText(f.ratio)} applies.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const date = eventDate(q.prompt.text);
    const profit = rupeesIn(q.prompt.tables?.[0]?.rows[0]?.[1] ?? '')[0];
    if (f === null || date === undefined || profit === undefined) return false;
    // Monthly profit, months elapsed, then the share.
    const monthly = profit / 12;
    return near(q.answer, (monthly * monthsToEndOf(date) * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio));
  },
};

const PROFIT_RATES = [5, 8, 10, 12, 15, 20] as const;

export const deathProfitTurnoverTemplate: Template<NumericQuestion> = {
  ...meta('A18.death-profit-turnover', 'c6', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const { date, m } = deathDate(rng, f);
    const rate = rng.pick(PROFIT_RATES);
    const lastSales = amount(rng, 2000000, 12000000, 100000);
    if (lastSales === null) return null;
    const lastProfit = (lastSales * rate) / 100;
    const sales = amount(rng, Math.round((lastSales * m * 0.7) / 12), Math.round((lastSales * m * 1.2) / 12), lcm(10000, 100 * ratioSum(f)));
    if (sales === null) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const part = (sales * rate * so.toNumber()) / 100;
    if (!isWhole(part)) return null;
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}. The partnership deed provides that a deceased partner’s share of profit up to the date of death is worked out on the basis of sales, at last year’s rate of profit on sales. Find ${L}’s share.`,
        [
          factsTable([
            [`Sales for the year ended ${yearEnd(f.startYear - 1)}`, rupees(lastSales)],
            [`Profit for the year ended ${yearEnd(f.startYear - 1)}`, rupees(lastProfit)],
            [`Sales from 1 April ${f.startYear} to ${date}`, rupees(sales)],
          ]),
        ],
      ),
      conventions: ['The share is worked on the basis of sales (turnover).', FY_END, WHOLE_RUPEES],
      hints: ['Rate of profit on sales = last year’s profit ÷ last year’s sales.', `Apply it to the sales up to the date of death, then take ${L}’s share.`],
      working: [
        { title: 'Rate of profit on sales', text: `${rupees(lastProfit)} / ${rupees(lastSales)} × 100 = ${rate}%` },
        { title: 'Profit up to the date of death', text: `${rupees(sales)} × ${rate}% = ${rupees((sales * rate) / 100)}` },
        { title: `${L}’s share`, text: `${rupees((sales * rate) / 100)} × ${so.toString()} = ${rupees(part)}` },
      ],
      explanation: `On the sales basis, the profit to the date of death is the sales of the period at last year’s rate of ${rate}%; ${L}’s ${so.toString()} share is ${rupees(part)}.`,
      answer: part,
      errors: [
        err((lastProfit * m * so.toNumber()) / 12, 'Worked the share on the basis of time.', 'The deed asks for the sales basis, so the sales of the period decide the profit, not the months.', true),
        err(lastProfit * so.toNumber(), 'Gave a full year’s share of last year’s profit.', 'Only the profit on the sales up to the date of death is shared.'),
        err((sales * rate) / 100, `Gave the firm’s profit for the period instead of ${L}’s share.`, `${L} takes ${so.toString()} of it.`),
        err(sales * so.toNumber(), 'Shared the sales instead of the profit on them.', `Only ${rate}% of the sales is profit.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [lastSales, lastProfit, sales] = rows.map((r) => readAmount(r[1]));
    if (lastSales === undefined || lastProfit === undefined || sales === undefined) return false;
    // Profit per rupee of sales, applied to the period's sales.
    return near(q.answer * lastSales * sumOf(f.ratio), sales * lastProfit * (f.ratio[f.out] ?? 0));
  },
};

export const deathProfitAverageTemplate: Template<NumericQuestion> = {
  ...meta('A18.death-profit-average', 'c6', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const { date, m } = deathDate(rng, f);
    const avg = amount(rng, 120000, 1200000, lcm(1000, 12 * ratioSum(f)));
    if (avg === null) return null;
    const p1 = Math.round((avg * rng.int(70, 110)) / 100 / 1000) * 1000;
    const p2 = Math.round((avg * rng.int(85, 115)) / 100 / 1000) * 1000;
    const p3 = 3 * avg - p1 - p2;
    if (p3 <= 0 || p3 === avg) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const part = (avg * m * so.toNumber()) / 12;
    const y = f.startYear;
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}. The partnership deed provides that a deceased partner’s share of profit up to the date of death is based on the average profit of the last three years, shown below. Find ${L}’s share.`,
        [table(['Year ended', 'Profit'], [[yearEnd(y - 3), rupees(p1)], [yearEnd(y - 2), rupees(p2)], [yearEnd(y - 1), rupees(p3)]])],
      ),
      conventions: ['The share is worked on the basis of time.', FY_END, WHOLE_RUPEES],
      hints: ['Average the three profits first.', `Take the part of the year up to ${date}, then ${L}’s share.`],
      working: [
        { title: 'Average profit', text: `(${rupees(p1)} + ${rupees(p2)} + ${rupees(p3)}) / 3 = ${rupees(avg)}` },
        { title: `${L}’s share`, text: `${rupees(avg)} × ${m}/12 × ${so.toString()} = ${rupees(part)}` },
      ],
      explanation: `The average profit of ${rupees(avg)} is taken for ${months(m)} and ${L}’s ${so.toString()} share of it is ${rupees(part)}.`,
      answer: part,
      errors: [
        err((p3 * m * so.toNumber()) / 12, 'Used only the last year’s profit.', 'The deed bases the share on the average of three years.', true),
        err((3 * avg * m * so.toNumber()) / 12, 'Used the total of the three profits instead of their average.', 'Divide the total by three to get one year’s average profit.'),
        err(avg * so.toNumber(), 'Gave a full year’s share of the average profit.', `${L} was a partner for only ${months(m)} of the year.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const date = eventDate(q.prompt.text);
    const profits = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (f === null || date === undefined || profits.length !== 3) return false;
    return near(q.answer * 36 * sumOf(f.ratio), sumOf(profits) * monthsToEndOf(date) * (f.ratio[f.out] ?? 0));
  },
};

const PLS = 'Profit and Loss Suspense A/c';

export const entryProfitSuspenseTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-profit-suspense', 'c6', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const { date, m } = deathDate(rng, f);
    const profit = amount(rng, 120000, 1500000, lcm(1000, 12 * ratioSum(f)));
    if (profit === null) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const part = (profit * m * so.toNumber()) / 12;
    const full = profit * so.toNumber();
    return entryBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}. ${L}’s share of profit up to the date of death is to be worked on the basis of time, from the profit of ${rupees(profit)} for the year ended ${yearEnd(f.startYear - 1)}. Pass the journal entry for the share.`,
      ),
      conventions: [PL_SUSPENSE, FY_END, WHOLE],
      hints: [`Count the months from 1 April to ${date}.`, 'The suspense account is debited; the deceased partner’s capital account is credited.'],
      working: [{ title: 'Share of profit', text: `${rupees(profit)} × ${m}/12 × ${so.toString()} = ${rupees(part)}` }],
      explanation: `${L}’s share for ${months(m)} is ${rupees(part)}. The year’s accounts are not yet closed, so the share is debited to the ${PLS} and credited to ${capAc(L)}.`,
      answer: [line(PLS, 'dr', part), line(capAc(L), 'cr', part)],
      narration: `Being ${L}’s share of profit up to the date of death credited.`,
      distractors: ['Profit and Loss A/c', executorAc(L)],
      errors: [
        err([line(PLS, 'dr', full), line(capAc(L), 'cr', full)], 'Credited a full year’s share.', `${L} was a partner for only ${months(m)} of the year.`, true),
        err([line(capAc(L), 'dr', part), line(PLS, 'cr', part)], 'Reversed the debit and the credit.', `The share is owed to ${L}, so ${L}’s capital account is credited.`),
        err([line(PLS, 'dr', part), line(executorAc(L), 'cr', part)], 'Credited the executor’s account directly.', 'The share is first credited to the deceased partner’s capital account, which is then closed to the executor’s account.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const date = eventDate(q.prompt.text);
    const profit = rupeesIn(q.prompt.text)[0];
    if (f === null || date === undefined || profit === undefined) return false;
    const part = (profit / 12) * monthsToEndOf(date) * ((f.ratio[f.out] ?? 0) / sumOf(f.ratio));
    return isWhole(part) && entryOk(q, [line(PLS, 'dr', Math.round(part)), line(capAc(f.partners[f.out] ?? ''), 'cr', Math.round(part))]);
  },
};

const deathProfitItems: ((f: Firm, rng: Rng) => TfItem | null)[] = [
  (f, rng) => {
    const { date, m } = deathDate(rng, f);
    const profit = amount(rng, 120000, 1200000, lcm(1000, 12 * ratioSum(f)));
    if (profit === null) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    // A death on 30 September gives six months either way, the very figure the slip named gives.
    if (m === 6) return null;
    const right = (profit * m * so.toNumber()) / 12;
    const wrong = (profit * (12 - m) * so.toNumber()) / 12;
    const truth = rng.bool();
    return tfItem(
      `${firmSentence(f)} ${L} dies on ${date}, and the share of profit up to the date of death is based on last year’s profit of ${rupees(profit)}, on the basis of time. ${L}’s share is ${rupees(truth ? right : wrong)}.`,
      truth,
      `From 1 April to ${date} is ${months(m)}, so the share is ${rupees(profit)} × ${m}/12 × ${so.toString()} = ${rupees(right)}.`,
      truth ? 'Counted the months after the death.' : 'Counted the months after the death instead of the months before it.',
      'The share covers the part of the year during which the partner was alive, from 1 April to the date of death.',
    );
  },
  (f) =>
    tfItem(
      `When the share of profit of ${leaver(f)}, who has died, is worked out on the basis of sales, the number of months from the start of the year to the date of death decides the amount.`,
      false,
      'On the basis of sales, the profit is the sales up to the date of death at last year’s rate of profit on sales; the number of months does not enter the calculation.',
      'Mixed up the sales basis with the time basis.',
      'The time basis uses months; the sales basis uses the sales made up to the date of death.',
    ),
  (f) =>
    tfItem(
      `When ${leaver(f)}’s share of profit up to the date of death is credited through a Profit and Loss Suspense Account, that account is debited and ${leaver(f)}’s capital account is credited.`,
      true,
      'The share is owed to the deceased partner, so the capital account is credited; the suspense account carries the debit until the year’s profit is known.',
      'Expected the suspense account to be credited.',
      'A share of profit owed to a partner is a credit to that partner; the matching debit goes to the suspense account.',
    ),
];

function judgeDeathProfit(text: string): boolean | undefined {
  if (/worked out on the basis of sales, the number of months .* decides the amount/.test(text)) return false;
  if (/credited through a Profit and Loss Suspense Account, that account is debited/.test(text)) return true;
  const f = outgoingFrom(text);
  const date = eventDate(text);
  const amts = rupeesIn(text);
  if (f === null || date === undefined || amts.length !== 2) return undefined;
  const [profit = 0, claim = 0] = amts;
  return near((profit / 12) * monthsToEndOf(date) * ((f.ratio[f.out] ?? 0) / sumOf(f.ratio)), claim);
}

export const tfDeathProfitTemplate = tfTemplate({
  id: 'A18.tf-death-profit',
  conceptId: 'c6',
  difficulty: 'easy',
  items: deathProfitItems,
  hints: ['Which part of the year was the partner alive?', 'The time basis uses months; the sales basis uses the sales of the period.'],
  judge: judgeDeathProfit,
  version: 2,
});

// ---------------------------------------------------------------- c7: joint life and separate life policies

const JLP = 'Joint Life Policy A/c';
const JLP_RECEIVED = 'The amount received from the insurer has been debited to the Bank Account and credited to the Joint Life Policy Account.';

export const entryJlpDistributionTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-jlp-distribution', 'c7', 'entry', 'medium', 3),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const policy = amount(rng, 200000, 2000000, lcm(10000, 1000 * ratioSum(f), 1000 * (ra + rb)));
    if (policy === null) return null;
    const L = leaver(f);
    const { date } = deathDate(rng, f);
    const names = [...f.partners];
    const dr = line(JLP, 'dr', policy);
    return entryBody(rng, {
      prompt: rich(
        rng.pick([
          `${firmSentence(f)} The firm holds a joint life policy of ${rupees(policy)} on the lives of the partners. ${L} dies on ${date}, and the insurer pays the policy amount. Pass the journal entry to distribute the policy amount.`,
          `${firmSentence(f)} On ${L}’s death on ${date}, the firm receives ${rupees(policy)} under its joint life policy. Journalise the distribution of the policy amount among the partners.`,
        ]),
      ),
      conventions: [PREMIUM_EXPENSE, JLP_RECEIVED, WHOLE],
      hints: ['The premiums were an expense of the firm, borne by all the partners.', 'So the policy amount is shared by all the partners, the deceased included, in the old ratio.'],
      working: [{ title: 'Shares in the old ratio', text: names.map((n, i) => `${n} ${rupees((policy * (f.ratio[i] ?? 0)) / ratioSum(f))}`).join('; ') }],
      explanation: `The joint life policy is an asset of the firm paid for by all the partners, so its amount of ${rupees(policy)} is credited to all three capital accounts in the old ratio ${ratioText(f.ratio)}.`,
      answer: [dr, ...shareLines(names, f.ratio, policy, 'cr')],
      narration: 'Being the joint life policy amount credited to the partners in the old ratio.',
      distractors: ['Bank A/c', 'Profit and Loss A/c'],
      errors: [
        err([dr, line(capAc(L), 'cr', policy)], `Credited the whole policy amount to ${L}.`, 'The policy belongs to the firm and its premiums were borne by all the partners, so all of them share the amount.', true),
        err([dr, ...shareLines([f.partners[a] ?? '', f.partners[b] ?? ''], [ra, rb], policy, 'cr')], 'Credited only the surviving partners.', `${L} shared the cost of the premiums, so ${L}’s estate shares the policy amount.`),
        err([dr, ...shareLines(names, [1, 1, 1], policy, 'cr')], 'Shared the policy amount equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const policy = rupeesIn(q.prompt.text)[0];
    if (f === null || policy === undefined) return false;
    const s = sumOf(f.ratio);
    return entryOk(q, [line(JLP, 'dr', policy), ...f.partners.map((n, i) => line(capAc(n), 'cr', (policy * (f.ratio[i] ?? 0)) / s))]);
  },
};

const SEPARATE_RULE =
  'On a death, the firm’s claim on the policies (the sum assured on the deceased partner’s policy and the surrender value of each other policy) is credited to all the partners in the old ratio.';

export const separatePoliciesTemplate: Template<NumericQuestion> = {
  ...meta('A18.separate-policies-share', 'c7', 'numeric', 'complex', NUM_MARKS.complex),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const grain = lcm(1000, ratioSum(f));
    const sums = [0, 1, 2].map(() => amount(rng, 200000, 1000000, lcm(10000, 1000 * ratioSum(f))));
    const surr = [0, 1, 2].map((i) => {
      const s = sums[i];
      return s === null || s === undefined ? null : amount(rng, Math.round(s * 0.1), Math.round(s * 0.35), grain);
    });
    if (sums.some((s) => s === null) || surr.some((s) => s === null)) return null;
    const L = leaver(f);
    const [a, b] = stayers(f);
    const sd = sums[f.out] as number;
    const claim = sd + (surr[a] as number) + (surr[b] as number);
    const so = share(f, f.out);
    const part = claim * so.toNumber();
    if (!isWhole(part)) return null;
    const { date } = deathDate(rng, f);
    const allSums = sumOf(sums as number[]);
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} The firm has taken a separate life policy on each partner. ${L} dies on ${date}. Find the amount credited to ${L}’s capital account in respect of the policies.`,
        [table(['Policy on', 'Sum assured', 'Surrender value'], f.partners.map((n, i) => [n, rupees(sums[i] as number), rupees(surr[i] as number)]))],
      ),
      conventions: [PREMIUM_EXPENSE, SEPARATE_RULE, WHOLE_RUPEES],
      hints: [`The firm collects the sum assured on ${L}’s policy; the other two policies are worth their surrender values.`, `${L}’s share of the total claim is ${so.toString()}.`],
      working: [
        { title: 'Firm’s claim', text: `${rupees(sd)} + ${rupees(surr[a] as number)} + ${rupees(surr[b] as number)} = ${rupees(claim)}` },
        { title: `${L}’s share`, text: `${rupees(claim)} × ${so.toString()} = ${rupees(part)}` },
      ],
      explanation: `The firm’s claim is the sum assured on ${L}’s policy plus the surrender values of the other two, ${rupees(claim)}, and ${L} is credited with ${so.toString()} of it, ${rupees(part)}.`,
      answer: part,
      errors: [
        err(sd, `Credited the whole sum assured on ${L}’s own policy to ${L}.`, 'The policies belong to the firm and their premiums were borne by all the partners, so the claim is shared in the old ratio.', true),
        err(sd * so.toNumber(), 'Left out the surrender values of the other policies.', 'The other policies are assets of the firm worth their surrender values, so they are part of the claim.'),
        err(allSums * so.toNumber(), 'Used the sum assured on every policy.', 'Only the deceased partner’s policy pays its sum assured; the others are worth their surrender values.'),
        err(claim, `Took the whole claim to ${L}’s account.`, `${L} takes only ${so.toString()} of it.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (f === null || rows.length !== 3) return false;
    const L = f.partners[f.out] ?? '';
    const claim = sumOf(rows.map((r) => readAmount(r[r[0] === L ? 1 : 2])));
    return near(q.answer * sumOf(f.ratio), claim * (f.ratio[f.out] ?? 0));
  },
};

const policyItems: ((f: Firm, rng: Rng) => TfItem | null)[] = [
  (f) =>
    tfItem(
      `${f.name} charges its joint life policy premiums to the Profit and Loss Account. When ${leaver(f)} dies, the policy amount received is credited only to ${leaver(f)}’s capital account.`,
      false,
      'The premiums were borne by all the partners as an expense, so the policy amount is credited to all of them, the deceased included, in the old ratio.',
      'Thought the policy amount belongs only to the partner who died.',
      'A joint life policy is an asset of the firm, not of the partner whose death makes it payable.',
    ),
  (f) =>
    tfItem(
      `A joint life policy taken by ${f.name} on the lives of all its partners becomes payable on the first death among them or on maturity, whichever comes first.`,
      true,
      'A joint life policy covers all the partners together, so it is payable when the first of them dies, or on maturity if earlier.',
      'Confused a joint life policy with separate policies on each partner.',
      'Separate policies pay only on the death of the partner each covers; a joint policy pays on the first death.',
    ),
  (f) =>
    tfItem(
      `When ${f.name} charges the premium on its joint life policy to the Profit and Loss Account, the premium is treated as an expense of the firm for the year.`,
      true,
      'Under this method the premium is a business expense debited to the Profit and Loss Account, and the policy does not appear in the books until it is realised.',
      'Expected the premium to be shown as an asset.',
      'An asset is kept only under the methods that record the policy at its surrender value; here the premium is an expense.',
    ),
  (f, rng) => {
    const policy = amount(rng, 300000, 1500000, lcm(10000, 1000 * ratioSum(f)));
    if (policy === null) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const right = policy * so.toNumber();
    // A one-third share is also the equal share, the figure the slip named gives.
    if ((f.ratio[f.out] ?? 0) * 3 === ratioSum(f)) return null;
    const truth = rng.bool();
    const claim = truth ? right : policy / 3;
    if (!isWhole(claim)) return null;
    return tfItem(
      `${firmSentence(f)} The firm charges its joint life policy premiums to the Profit and Loss Account. On ${L}’s death the policy pays ${rupees(policy)}, and ${L}’s capital account is credited with ${rupees(claim)}.`,
      truth,
      `The policy amount is shared by all the partners in the old ratio, so ${L} is credited with ${so.toString()} of ${rupees(policy)}, ${rupees(right)}.`,
      truth ? 'Expected an equal share for each partner.' : 'Shared the policy amount equally.',
      `The old ratio ${ratioText(f.ratio)} applies to the policy amount.`,
    );
  },
];

function judgePolicies(text: string): boolean | undefined {
  if (/the policy amount received is credited only to/.test(text)) return false;
  if (/becomes payable on the first death among them or on maturity/.test(text)) return true;
  if (/the premium is treated as an expense of the firm/.test(text)) return true;
  const f = outgoingFrom(text);
  const amts = rupeesIn(text);
  if (f === null || amts.length !== 2) return undefined;
  const [policy = 0, claim = 0] = amts;
  return near(policy * (f.ratio[f.out] ?? 0), claim * sumOf(f.ratio));
}

export const tfPoliciesTemplate = tfTemplate({
  id: 'A18.tf-life-policies',
  conceptId: 'c7',
  difficulty: 'medium',
  items: policyItems,
  hints: ['Who paid for the policy?', 'A joint policy is payable on the first death; a separate policy on the death of the partner it covers.'],
  judge: judgePolicies,
  version: 2,
});

// ---------------------------------------------------------------- c8: the executor's account

export const entryExecutorTransferTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-executor-transfer', 'c8', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const { date } = deathDate(rng, f);
    const cap = amount(rng, 150000, 900000, 10000);
    const profit = amount(rng, 5000, 90000, 1000);
    const goodwill = amount(rng, 20000, 200000, 1000);
    const drawings = amount(rng, 5000, 60000, 1000);
    if (cap === null || profit === null || goodwill === null || drawings === null) return null;
    const L = leaver(f);
    const due = cap + profit + goodwill - drawings;
    return entryBody(rng, {
      prompt: rich(`${firmSentence(f)} ${L} dies on ${date}. Using the figures below, pass the journal entry that closes ${L}’s capital account. Nothing has yet been paid to the estate.`, [
        factsTable([
          [`Balance of ${L}’s capital account on 1 April ${f.startYear}`, rupees(cap)],
          [`${L}’s share of profit up to the date of death, credited`, rupees(profit)],
          [`${L}’s share of goodwill, credited`, rupees(goodwill)],
          [`${L}’s drawings up to the date of death, debited`, rupees(drawings)],
        ]),
      ]),
      conventions: ['The balance owed to a deceased partner is transferred to an account in the name of the executor.', WHOLE],
      hints: ['Work out the closing balance of the capital account: credits less debits.', 'The amount is owed to the estate, represented by the executor.'],
      working: [
        { title: 'Balance of the capital account', text: `${rupees(cap)} + ${rupees(profit)} + ${rupees(goodwill)} − ${rupees(drawings)} = ${rupees(due)}` },
        { title: 'Entry', text: `Debit ${capAc(L)} and credit ${executorAc(L)} with ${rupees(due)}.` },
      ],
      explanation: `${L}’s capital account closes at ${rupees(due)}, which is now owed to the estate, so it is transferred to ${executorAc(L)}.`,
      answer: [line(capAc(L), 'dr', due), line(executorAc(L), 'cr', due)],
      narration: `Being the balance of ${L}’s capital account transferred to the executor’s account.`,
      distractors: ['Bank A/c', loanAc(L)],
      errors: [
        err([line(capAc(L), 'dr', due + drawings), line(executorAc(L), 'cr', due + drawings)], 'Did not deduct the drawings.', 'Drawings reduce what the firm owes the partner’s estate.', true),
        err([line(executorAc(L), 'dr', due), line(capAc(L), 'cr', due)], 'Reversed the debit and the credit.', 'The capital account has a credit balance, so it is debited to close it; the executor’s account is credited because the amount is owed.'),
        err([line(capAc(L), 'dr', due), line('Bank A/c', 'cr', due)], 'Recorded a payment to the estate.', 'Nothing has been paid yet; the balance is transferred to the executor’s account.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const L = f.partners[f.out] ?? '';
    const v = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (v.length !== 4) return false;
    const [cap = 0, profit = 0, goodwill = 0, drawings = 0] = v;
    return entryOk(q, [line(capAc(L), 'dr', cap + profit + goodwill - drawings), line(executorAc(L), 'cr', cap + profit + goodwill - drawings)]);
  },
};

export const executorInterestTemplate: Template<NumericQuestion> = {
  ...meta('A18.executor-interest', 'c8', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const i = rng.int(0, 8);
    const m = 11 - i;
    const date = endOf(f.startYear, i);
    const agreed = rng.bool();
    const rate = agreed ? rng.pick([8, 9, 10, 12]) : 6;
    const due = amount(rng, 200000, 1500000, 10000);
    if (due === null) return null;
    const paid = amount(rng, Math.round(due * 0.2), Math.round(due * 0.5), 10000);
    if (paid === null) return null;
    const left = due - paid;
    const L = leaver(f);
    const interest = interestForMonths(left, rate, m);
    if (!isWhole(interest)) return null;
    const ye = yearEnd(f.startYear);
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}, and ${rupees(due)} is credited to ${L}’s executor’s account. The executor is paid ${rupees(paid)} by cheque the same day; the rest is still unpaid on ${ye}. Find the interest credited to the executor’s account for the year ended ${ye}.`,
      ),
      conventions: [agreed ? rateConvention(rate) : NO_RATE_AGREED, SIMPLE_INTEREST, FY_END, WHOLE_RUPEES],
      hints: [agreed ? `Interest is at ${rate}% a year.` : 'With no rate agreed, the law allows interest at 6% a year on the unpaid amount.', 'Interest runs only on the amount still unpaid, for the months it is unpaid.'],
      working: [
        { title: 'Unpaid amount', text: `${rupees(due)} − ${rupees(paid)} = ${rupees(left)}` },
        { title: 'Interest', text: `${rupees(left)} × ${rate}% × ${m}/12 = ${rupees(interest)}` },
      ],
      explanation: `Interest at ${rate}% a year runs on the ${rupees(left)} left unpaid, for the ${months(m)} from ${date} to ${ye}: ${rupees(interest)}.`,
      answer: interest,
      errors: [
        err((due * rate * m) / 1200, 'Charged interest on the whole amount due.', `${rupees(paid)} was paid on the day of death, so interest runs only on ${rupees(left)}.`, true),
        err((left * rate) / 100, 'Charged interest for a full year.', `The amount was unpaid for only ${months(m)} of the year.`),
        err(left + interest, 'Gave the balance with interest instead of the interest.', 'The question asks for the interest only.'),
        ...(agreed ? [err((left * 6 * m) / 1200, 'Used 6% instead of the agreed rate.', 'The 6% rate applies only when no rate is agreed.')] : [err(0, 'Allowed no interest because no rate was agreed.', 'When nothing is agreed, the law allows interest at 6% a year on the unpaid amount.')]),
      ],
    });
  },
  verify(q) {
    const date = eventDate(q.prompt.text);
    const [due, paid] = rupeesIn(q.prompt.text);
    if (date === undefined || due === undefined || paid === undefined) return false;
    const agreed = q.conventions.map((c) => /^Interest at (\d+)% a year is agreed/.exec(c)?.[1]).find((x) => x !== undefined);
    const rate = agreed !== undefined ? Number(agreed) : q.conventions.includes(NO_RATE_AGREED) ? 6 : NaN;
    let interest = 0;
    for (let k = 0; k < monthsAfterEndOf(date); k++) interest += ((due - paid) * rate) / 1200;
    return near(q.answer, interest);
  },
};

// ---------------------------------------------------------------- export

export const settlementTemplates: Template[] = [
  amountDueTemplate,
  loanInterestDefaultTemplate,
  entrySettlementTemplate,
  capitalAdjustmentTemplate,
  mcqUnpaidBalanceTemplate,
  deathProfitTimeTemplate,
  deathProfitTurnoverTemplate,
  deathProfitAverageTemplate,
  entryProfitSuspenseTemplate,
  tfDeathProfitTemplate,
  entryJlpDistributionTemplate,
  separatePoliciesTemplate,
  tfPoliciesTemplate,
  entryExecutorTransferTemplate,
  executorInterestTemplate,
];
