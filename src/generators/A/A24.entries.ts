/**
 * A24 journal entries, ledger accounts and the two sets. Each `verify` rebuilds the expected lines or
 * rows from the figures printed in the prompt.
 */
import type { EntryLine, EntryQuestion, FormatQuestion, FormatRow, NumericQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  AC,
  AT_BOOK,
  DRR_TO_GR,
  FACE,
  INT_PL,
  PREMIUM_PL,
  RULE,
  SIMPLE_MONTHS,
  TOPPED_UP,
  UNLISTED_OTHER,
  WHOLE,
  amt,
  count,
  debAc,
  detailsTable,
  drrPct,
  entryBody,
  entryOk,
  err,
  formatBody,
  formatOk,
  investPct,
  line,
  meta,
  near,
  pct,
  pickCompany,
  pickCount,
  pickPremium,
  pickRate,
  pickYear,
  roundToUnit,
  rupees,
  sumOf,
  yearIn,
  yearRow,
} from './A24.shared';

const dr = (a: string, n: number) => line(a, 'dr', n);
const cr = (a: string, n: number) => line(a, 'cr', n);

export const entryDrrCreateTemplate: Template<EntryQuestion> = {
  ...meta('A24.entry-drr-create', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const y = pickYear(rng);
    const a = pickCount(rng) * FACE;
    const need = (a * drrPct(y)) / 100;
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} sets aside the Debenture Redemption Reserve required on its debentures. Pass the journal entry.`, [detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures outstanding', rupees(a)]])]),
      conventions: [RULE(y), WHOLE],
      hints: ['The reserve comes out of profits available for dividend.', 'A reserve grows on the credit side.'],
      working: [{ title: 'Reserve', text: `${drrPct(y)}% of ${rupees(a)} = ${rupees(need)}` }],
      explanation: 'Profits are set aside by debiting the Profit and Loss Account and crediting the reserve.',
      answer: [dr(AC.pl, need), cr(AC.drr, need)],
      narration: 'Being the amount set aside for redemption of debentures.',
      distractors: [AC.bank, AC.dri, AC.gr],
      errors: [
        err([dr(AC.drr, need), cr(AC.pl, need)], 'Reversed the entry.', 'Setting profit aside reduces the Profit and Loss Account and builds the reserve.', true),
        err([dr(AC.dri, need), cr(AC.bank, need)], 'Passed the investment entry.', 'Creating the reserve moves no cash.'),
        err([dr(AC.pl, (a * investPct(y)) / 100), cr(AC.drr, (a * investPct(y)) / 100)], 'Used the investment percentage.', `The reserve is ${drrPct(y)}%.`),
      ],
    });
  },
  verify(q) {
    const need = (amt(q, 'Debentures outstanding') * drrPct(yearIn(q))) / 100;
    return entryOk(q, [dr(AC.pl, need), cr(AC.drr, need)]);
  },
};

export const entryInvestmentTemplate: Template<EntryQuestion> = {
  ...meta('A24.entry-investment', 'c4', 'entry', 'easy', 2),
  generate(rng) {
    const y = pickYear(rng);
    const m = pickCount(rng) * FACE;
    const inv = (m * investPct(y)) / 100;
    return entryBody(rng, {
      prompt: rich(`On or before 30 April ${y} ${pickCompany(rng)} invests the sum required in respect of its debentures. Pass the journal entry.`, [detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], [`Debentures maturing in the year ending 31 March ${y + 1}`, rupees(m)]])]),
      conventions: [RULE(y), WHOLE],
      hints: ['Cash leaves the bank.', 'The asset has its own account.'],
      working: [{ title: 'Investment', text: `${investPct(y)}% of ${rupees(m)} = ${rupees(inv)}` }],
      explanation: 'The investment is an asset bought with cash, so it is debited and the bank is credited.',
      answer: [dr(AC.dri, inv), cr(AC.bank, inv)],
      narration: 'Being the sum invested for redemption of debentures.',
      distractors: [AC.drr, AC.pl, AC.gr],
      errors: [
        err([dr(AC.pl, inv), cr(AC.drr, inv)], 'Passed the reserve entry instead.', 'The reserve is an appropriation of profit; the investment is a payment.', true),
        err([dr(AC.bank, inv), cr(AC.dri, inv)], 'Reversed the entry.', 'That is the entry for realising the investment.'),
        err([dr(AC.dri, (m * drrPct(y)) / 100), cr(AC.bank, (m * drrPct(y)) / 100)], 'Used the reserve percentage.', `The investment is ${investPct(y)}%.`),
      ],
    });
  },
  verify(q) {
    const inv = (amt(q, 'Debentures maturing') * investPct(yearIn(q))) / 100;
    return entryOk(q, [dr(AC.dri, inv), cr(AC.bank, inv)]);
  },
};

export const entryAmountDueTemplate: Template<EntryQuestion> = {
  ...meta('A24.entry-amount-due', 'c5', 'entry', 'medium', 3),
  generate(rng) {
    const a = pickCount(rng) * FACE;
    const rate = pickRate(rng);
    const p = pickPremium(rng);
    const prem = (a * p) / 100;
    const D = debAc(rate);
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} redeems its ${rate}% debentures at a premium. Pass the journal entry for the amount becoming due to the debentureholders.`, [detailsTable([['Debentures redeemed', rupees(a)], ['Premium on redemption', pct(p)]])]),
      conventions: [PREMIUM_PL, WHOLE],
      hints: ['Close the debentures at nominal value.', 'The premium is a separate debit.'],
      working: [{ title: 'Amount due', text: `${rupees(a)} + ${rupees(prem)} = ${rupees(a + prem)}` }],
      explanation: 'The liability is cancelled at nominal value, the premium is debited to its own account and the holders are credited with the total.',
      answer: [dr(D, a), dr(AC.premium, prem), cr(AC.holders, a + prem)],
      narration: 'Being the amount due to debentureholders on redemption.',
      distractors: [AC.bank, AC.drr, AC.gr],
      errors: [
        err([dr(D, a), cr(AC.holders, a)], 'Left out the premium.', 'The holders are owed the premium as well.', true),
        err([dr(D, a + prem), cr(AC.holders, a + prem)], 'Debited the debentures with the premium.', 'The debentures stand in the books at nominal value only.'),
        err([dr(D, a), dr(AC.premium, prem), cr(AC.bank, a + prem)], 'Paid at once instead of crediting the holders.', 'This entry records the amount due; payment follows.'),
      ],
    });
  },
  verify(q) {
    const a = amt(q, 'Debentures redeemed');
    const prem = (a * amt(q, 'Premium')) / 100;
    const rate = /its (\d+)% debentures/.exec(q.prompt.text)?.[1] ?? '';
    return entryOk(q, [dr(`${rate}% Debentures A/c`, a), dr(AC.premium, prem), cr(AC.holders, a + prem)]);
  },
};

export const entryDrrReleaseTemplate: Template<EntryQuestion> = {
  ...meta('A24.entry-drr-release', 'c5', 'entry', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const a = pickCount(rng) * FACE;
    const bal = (a * drrPct(y)) / 100;
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} has redeemed all its debentures. Pass the journal entry for the Debenture Redemption Reserve.`, [detailsTable([['Debentures redeemed', rupees(a)], ['Debenture Redemption Reserve balance', rupees(bal)]])]),
      conventions: [DRR_TO_GR, WHOLE],
      hints: ['The reserve has done its work.', 'Where do free reserves sit?'],
      working: [{ title: 'Transfer', text: `The whole balance of ${rupees(bal)} moves.` }],
      explanation: 'Once the debentures are gone the reserve is free, so it is transferred to General Reserve.',
      answer: [dr(AC.drr, bal), cr(AC.gr, bal)],
      narration: 'Being the reserve transferred to General Reserve after redemption.',
      distractors: [AC.pl, AC.capRes, AC.bank],
      errors: [
        err([dr(AC.drr, bal), cr(AC.pl, bal)], 'Took the reserve back to the Profit and Loss Account.', 'The release goes to General Reserve.', true),
        err([dr(AC.drr, bal), cr(AC.capRes, bal)], 'Used Capital Redemption Reserve.', 'That reserve belongs to the redemption of preference shares.'),
        err([dr(AC.gr, bal), cr(AC.drr, bal)], 'Reversed the entry.', 'The reserve is closed by a debit.'),
      ],
    });
  },
  verify(q) {
    const bal = amt(q, 'Debenture Redemption Reserve balance');
    return entryOk(q, [dr(AC.drr, bal), cr(AC.gr, bal)]);
  },
};

export const entryInterestTemplate: Template<EntryQuestion> = {
  ...meta('A24.entry-investment-interest', 'c4', 'entry', 'medium', 2),
  generate(rng) {
    const y = pickYear(rng);
    const inv = (pickCount(rng) * FACE * investPct(y)) / 100;
    const r = rng.pick([6, 7, 8]);
    const int = (inv * r) / 100;
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} has received a year’s interest on its investment. Pass the journal entry that closes the interest account at the year end.`, [detailsTable([['Investment held', rupees(inv)], ['Interest rate on the investment', pct(r)]])]),
      conventions: [INT_PL, WHOLE],
      hints: ['The interest account holds a credit balance.', 'Interest not reinvested is ordinary income.'],
      working: [{ title: 'Interest', text: `${r}% of ${rupees(inv)} = ${rupees(int)}` }],
      explanation: 'The interest was received in cash and not reinvested, so it is income in the Profit and Loss Account.',
      answer: [dr(AC.intDri, int), cr(AC.pl, int)],
      narration: 'Being interest on the investment transferred to the Profit and Loss Account.',
      distractors: [AC.drr, AC.bank, AC.dri],
      errors: [
        err([dr(AC.intDri, int), cr(AC.drr, int)], 'Credited the interest to the reserve.', 'The question says the interest goes to the Profit and Loss Account.', true),
        err([dr(AC.bank, int), cr(AC.intDri, int)], 'Passed the receipt.', 'The receipt is already recorded.'),
        err([dr(AC.pl, int), cr(AC.intDri, int)], 'Reversed the entry.', 'Income is credited to the Profit and Loss Account.'),
      ],
    });
  },
  verify(q) {
    const int = (amt(q, 'Investment held') * amt(q, 'Interest rate')) / 100;
    return entryOk(q, [dr(AC.intDri, int), cr(AC.pl, int)]);
  },
};

export const entryConversionTemplate: Template<EntryQuestion> = {
  ...meta('A24.entry-conversion', 'c7', 'entry', 'medium', 3),
  generate(rng) {
    const d = 1000 * rng.int(2, 20);
    const p = rng.pick([5, 10, 20]);
    const s = rng.pick([20, 25, 40, 50]);
    const value = d * (FACE + p);
    const n = value / s;
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} settles the amount due to holders of ${count(d)} debentures by issuing equity shares. Pass the journal entry for the issue of the shares.`, [detailsTable([['Debentures converted', count(d)], ['Nominal value of a debenture', rupees(FACE)], ['Premium on redemption', pct(p)], ['Face value of a share', rupees(10)], ['Issue price of a share on conversion', rupees(s)]])]),
      conventions: ['The amount due, premium included, has already been credited to the Debentureholders Account.', WHOLE],
      hints: ['Find the amount due and the number of shares.', 'Split the credit between capital and premium.'],
      working: [
        { title: 'Amount due', text: `${count(d)} × ${rupees(FACE + p)} = ${rupees(value)}` },
        { title: 'Shares', text: `${rupees(value)} / ${rupees(s)} = ${count(n)}` },
        { title: 'Credit', text: `Capital ${rupees(n * 10)}; premium ${rupees(n * (s - 10))}` },
      ],
      explanation: 'The holders’ account is cleared, share capital takes the face value and the excess goes to the Securities Premium Account.',
      answer: [dr(AC.holders, value), cr(AC.capital, n * 10), cr(AC.sp, n * (s - 10))],
      narration: 'Being equity shares issued on conversion of debentures.',
      distractors: [AC.bank, AC.gr, AC.premium],
      errors: [
        err([dr(AC.holders, value), cr(AC.capital, value)], 'Credited all of it to share capital.', 'Share capital takes face value only.', true),
        err([dr(AC.holders, d * FACE), cr(AC.capital, (d * FACE * 10) / s), cr(AC.sp, (d * FACE * (s - 10)) / s)], 'Ignored the premium on redemption.', 'The amount due includes the premium.'),
        err([dr(AC.holders, value), cr(AC.capital, n * (s - 10)), cr(AC.sp, n * 10)], 'Swapped capital and premium.', 'Capital takes the face value.'),
      ],
    });
  },
  verify(q) {
    const value = amt(q, 'Debentures converted') * amt(q, 'Nominal value') * (1 + amt(q, 'Premium') / 100);
    const s = amt(q, 'Issue price');
    return entryOk(q, [dr(AC.holders, value), cr(AC.capital, (value * 10) / s), cr(AC.sp, value - (value * 10) / s)]);
  },
};

// ---------------------------------------------------------------- ledger accounts

const row = (label: string, cells: (number | null)[], extra: { given?: boolean; subtotal?: boolean } = {}): FormatRow => ({ label, cells, ...extra });
const COLS = ['Dr (₹)', 'Cr (₹)'];

function drrRows(bal: number, need: number): FormatRow[] {
  return [
    row('To General Reserve A/c', [need, null]),
    row('By Balance b/d', [null, bal], { given: true }),
    row('By Profit and Loss A/c', [null, need - bal]),
    row('Total', [need, need], { subtotal: true }),
  ];
}

export const formatDrrAccountTemplate: Template<FormatQuestion> = {
  ...meta('A24.format-drr-account', 'c5', 'format', 'complex', 4),
  generate(rng) {
    const y = pickYear(rng);
    const a = pickCount(rng) * FACE;
    const need = (a * drrPct(y)) / 100;
    const bal = roundToUnit((need * rng.int(2, 8)) / 10, 1000);
    if (bal <= 0 || bal >= need) return null;
    return formatBody(rng, {
      prompt: rich(`${pickCompany(rng)} redeems all its debentures during the year. Prepare the Debenture Redemption Reserve Account.`, [detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures redeemed', rupees(a)], ['Debenture Redemption Reserve balance', rupees(bal)]])]),
      conventions: [RULE(y), TOPPED_UP, DRR_TO_GR, WHOLE],
      hints: ['What must the reserve stand at before redemption?', 'What is left in the account after redemption?'],
      working: [
        { title: 'Required', text: `${drrPct(y)}% of ${rupees(a)} = ${rupees(need)}` },
        { title: 'Top-up', text: `${rupees(need)} − ${rupees(bal)} = ${rupees(need - bal)}` },
      ],
      explanation: 'The account is topped up from profits and then closed to General Reserve.',
      title: 'Debenture Redemption Reserve Account',
      columns: COLS,
      answer: drrRows(bal, need),
      distractors: ['To Bank A/c', 'By Debentureholders A/c', 'To Profit and Loss A/c'],
      errors: [err('To Profit and Loss A/c', 'Closed the reserve to the Profit and Loss Account.', 'After redemption it goes to General Reserve.', true)],
    });
  },
  verify(q) {
    return formatOk(q, drrRows(amt(q, 'Debenture Redemption Reserve balance'), (amt(q, 'Debentures redeemed') * drrPct(yearIn(q))) / 100));
  },
};

function holderRows(a: number, prem: number, rate: number): FormatRow[] {
  return [
    row('To Bank A/c', [a + prem, null]),
    row(`By ${debAc(rate)}`, [null, a]),
    row(`By ${AC.premium}`, [null, prem]),
    row('Total', [a + prem, a + prem], { subtotal: true }),
  ];
}

export const formatHoldersAccountTemplate: Template<FormatQuestion> = {
  ...meta('A24.format-holders-account', 'c5', 'format', 'medium', 4),
  generate(rng) {
    const a = pickCount(rng) * FACE;
    const rate = pickRate(rng);
    const p = pickPremium(rng);
    const prem = (a * p) / 100;
    return formatBody(rng, {
      prompt: rich(`${pickCompany(rng)} redeems its ${rate}% debentures at a premium and pays the holders in full. Prepare the Debentureholders Account.`, [detailsTable([['Debentures redeemed', rupees(a)], ['Premium on redemption', pct(p)]])]),
      conventions: ['Interest on the debentures is ignored.', WHOLE],
      hints: ['The holders are credited with what they are owed.', 'Payment clears the account.'],
      working: [{ title: 'Amount due', text: `${rupees(a)} + ${rupees(prem)} = ${rupees(a + prem)}` }],
      explanation: 'The holders’ account takes credits for the debentures and the premium, and is cleared by the bank payment.',
      title: 'Debentureholders Account',
      columns: COLS,
      answer: holderRows(a, prem, rate),
      distractors: ['By Bank A/c', 'To General Reserve A/c', `To ${AC.drr}`],
      errors: [err('By Bank A/c', 'Put the payment on the credit side.', 'Paying the holders reduces a liability, so it is a debit.', true)],
    });
  },
  verify(q) {
    const a = amt(q, 'Debentures redeemed');
    const rate = Number(/its (\d+)% debentures/.exec(q.prompt.text)?.[1]);
    return formatOk(q, holderRows(a, (a * amt(q, 'Premium')) / 100, rate));
  },
};

// ---------------------------------------------------------------- sets

const base = (id: string, seed: number, n: number, conceptId: string) => ({ id: `gen:${id}:1:${seed}#${n}`, templateId: id, topicId: 'A24', conceptId, difficulty: 'complex' as const });

const SCHEDULE_ID = 'A24.set-redemption-schedule';

export const setRedemptionScheduleTemplate: Template<SetQuestion> = {
  ...meta(SCHEDULE_ID, 'c6', 'set', 'complex', 10),
  generate(rng, ctx) {
    const y = pickYear(rng);
    const k = rng.int(3, 5);
    const inst = 100000 * rng.int(2, 12);
    const total = k * inst;
    const rate = pickRate(rng);
    const d = drrPct(y);
    const i = investPct(y);
    const invest = (inst * i) / 100;
    const reserve = (total * d) / 100;
    const interest2 = ((total - inst) * rate) / 100;
    const outstanding2 = total - 2 * inst;
    const released2 = (2 * inst * d) / 100;
    const part = (n: number, text: string, answer: number, conceptId: string): NumericQuestion => ({
      ...base(SCHEDULE_ID, ctx.seed, n, conceptId),
      kind: 'numeric',
      marks: 2,
      prompt: rich(text),
      conventions: [WHOLE],
      hints: [],
      working: [],
      explanation: `The answer is ${rupees(answer)}.`,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: rupees(answer),
      errors: [],
    });
    return {
      prompt: rich(`${pickCompany(rng)} repays its ${rate}% debentures at par in ${k} equal instalments on 31 March each year, the first on 31 March ${y + 1}. Answer every part.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures on 1 April', rupees(total)], ['Debenture rate', pct(rate)], ['Number of equal instalments', String(k)]]),
      ]),
      conventions: [RULE(y), 'On each instalment, the reserve on the debentures repaid is transferred to General Reserve.', SIMPLE_MONTHS, WHOLE],
      hints: ['Work out one instalment first.', 'The investment looks at the coming year; the reserve looks at what is outstanding.'],
      working: [
        { title: 'Instalment', text: `${rupees(total)} / ${k} = ${rupees(inst)}` },
        { title: 'Part (a)', text: `${i}% of ${rupees(inst)} = ${rupees(invest)}` },
        { title: 'Part (b)', text: `${d}% of ${rupees(total)} = ${rupees(reserve)}` },
        { title: 'Part (c)', text: `${rupees(total - inst)} × ${rate}% = ${rupees(interest2)}` },
        { title: 'Part (d)', text: `${rupees(total)} − 2 × ${rupees(inst)} = ${rupees(outstanding2)}` },
        { title: 'Part (e)', text: `${d}% of 2 × ${rupees(inst)} = ${rupees(released2)}` },
      ],
      explanation: 'Each instalment lowers the debentures, the interest and the reserve needed; the reserve on what is repaid moves to General Reserve.',
      items: [
        part(1, `(a) Find the least sum to invest or deposit on or before 30 April ${y}.`, invest, 'c4'),
        part(2, `(b) Find the reserve required on 1 April ${y}.`, reserve, 'c3'),
        part(3, `(c) Find the debenture interest for the year ended 31 March ${y + 2}.`, interest2, 'c6'),
        part(4, `(d) Find the debentures outstanding after the instalment of 31 March ${y + 2}.`, outstanding2, 'c6'),
        part(5, `(e) Find the total transferred to General Reserve up to and including 31 March ${y + 2}.`, released2, 'c5'),
      ],
    };
  },
  verify(q) {
    const y = yearIn(q);
    const total = amt(q, 'Debentures on');
    const k = amt(q, 'Number of equal');
    const r = amt(q, 'Debenture rate');
    const d = drrPct(y) / 100;
    const i = investPct(y) / 100;
    const nums = q.items.map((it) => (it.kind === 'numeric' ? it.answer : NaN));
    const want = [(total / k) * i, total * d, ((total * (k - 1)) / k) * (r / 100), (total * (k - 2)) / k, ((2 * total) / k) * d];
    return nums.length === 5 && want.every((v, n) => near(v, nums[n] ?? NaN)) && sumOf(q.items.map((it) => it.marks)) === q.marks;
  },
};

const JOURNAL_ID = 'A24.set-lump-sum-journal';

function journalLines(a: number, prem: number, topup: number, inv: number, need: number, rate: number): EntryLine[][] {
  return [
    [dr(AC.pl, topup), cr(AC.drr, topup)],
    [dr(AC.bank, inv), cr(AC.dri, inv)],
    [dr(debAc(rate), a), dr(AC.premium, prem), cr(AC.holders, a + prem)],
    [dr(AC.holders, a + prem), cr(AC.bank, a + prem)],
    [dr(AC.drr, need), cr(AC.gr, need)],
  ];
}

const ASKS = ['(a) Make good the shortfall in the reserve.', '(b) Realise the investment.', '(c) Record the amount due to the debentureholders.', '(d) Pay the debentureholders.', '(e) Deal with the reserve after redemption.'];
const JOURNAL_CONCEPTS = ['c3', 'c4', 'c5', 'c5', 'c5'];

export const setLumpSumJournalTemplate: Template<SetQuestion> = {
  ...meta(JOURNAL_ID, 'c5', 'set', 'complex', 10),
  generate(rng, ctx) {
    const y = pickYear(rng);
    const a = pickCount(rng) * FACE;
    const rate = pickRate(rng);
    const p = pickPremium(rng);
    const prem = (a * p) / 100;
    const need = (a * drrPct(y)) / 100;
    const inv = (a * investPct(y)) / 100;
    const bal = roundToUnit((need * rng.int(2, 8)) / 10, 1000);
    if (bal <= 0 || bal >= need) return null;
    const lines = journalLines(a, prem, need - bal, inv, need, rate);
    const accounts = rng.shuffle([AC.pl, AC.drr, AC.bank, AC.dri, debAc(rate), AC.premium, AC.holders, AC.gr, AC.capRes]);
    return {
      prompt: rich(`${pickCompany(rng)} redeems all its ${rate}% debentures at a premium on 31 March ${y + 1}. Pass the journal entry for each step.`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures redeemed', rupees(a)], ['Premium on redemption', pct(p)], ['Debenture Redemption Reserve balance', rupees(bal)], ['Investment held', rupees(inv)]]),
      ]),
      conventions: [RULE(y), TOPPED_UP, AT_BOOK, PREMIUM_PL, DRR_TO_GR, WHOLE],
      hints: ['Follow the order: reserve, cash in, amount due, cash out, release.'],
      working: [
        { title: 'Reserve required', text: `${drrPct(y)}% of ${rupees(a)} = ${rupees(need)}, so the top-up is ${rupees(need - bal)}` },
        { title: 'Amount due', text: `${rupees(a)} + ${rupees(prem)} = ${rupees(a + prem)}` },
      ],
      explanation: 'The reserve is topped up, the investment is cashed, the holders are paid, and the reserve is released to General Reserve.',
      items: lines.map(
        (answer, i): EntryQuestion => ({
          ...base(JOURNAL_ID, ctx.seed, i + 1, JOURNAL_CONCEPTS[i] ?? 'c5'),
          kind: 'entry',
          marks: 2,
          prompt: rich(ASKS[i] ?? ''),
          conventions: [WHOLE],
          hints: [],
          working: [],
          explanation: 'See the working of the whole question.',
          accounts,
          answer,
          narration: ASKS[i] ?? '',
          errors: [],
        }),
      ),
    };
  },
  verify(q) {
    const a = amt(q, 'Debentures redeemed');
    const need = (a * drrPct(yearIn(q))) / 100;
    const rate = Number(/all its (\d+)% debentures/.exec(q.prompt.text)?.[1]);
    const want = journalLines(a, (a * amt(q, 'Premium')) / 100, need - amt(q, 'Debenture Redemption Reserve balance'), amt(q, 'Investment held'), need, rate);
    const key = (l: EntryLine) => `${l.account}|${l.side}|${l.amount}`;
    return (
      q.items.length === 5 &&
      q.items.every((it, i) => it.kind === 'entry' && it.answer.map(key).sort().join() === (want[i] ?? []).map(key).sort().join()) &&
      sumOf(q.items.map((it) => it.marks)) === q.marks
    );
  },
};

export const entryTemplates = [
  entryDrrCreateTemplate,
  entryInvestmentTemplate,
  entryAmountDueTemplate,
  entryDrrReleaseTemplate,
  entryInterestTemplate,
  entryConversionTemplate,
  formatDrrAccountTemplate,
  formatHoldersAccountTemplate,
  setRedemptionScheduleTemplate,
  setLumpSumJournalTemplate,
] as Template[];
