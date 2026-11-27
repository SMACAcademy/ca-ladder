/**
 * A11 entry templates: adjusting entries for outstanding, prepaid, accrued and advance items, goods withdrawn
 * and samples, abnormal loss, interest on capital and drawings, the provision for doubtful debts, closing
 * entries, and a set of closing entries. Each `verify` reads the figures back from the prompt and rebuilds
 * the entry from the rule, independent of how `generate` built it.
 */
import type { CommonError, EntryLine, EntryQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  FY_END,
  TOPIC,
  WHOLE,
  entryBody,
  entryOk,
  err,
  firstOf,
  line,
  meta,
  monthIndex,
  monthsText,
  near,
  pickTrader,
  pickYear,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  yearEnd,
} from './A11.shared';

const PL = 'Profit and Loss A/c';
const TRADING = 'Trading A/c';
const CAPITAL = 'Capital A/c';
const DRAWINGS = 'Drawings A/c';
const PURCHASES = 'Purchases A/c';
const SALES = 'Sales A/c';
const CASH = 'Cash A/c';

/** 'Salaries' → 'Salaries A/c' */
const ac = (name: string) => `${name} A/c`;

// ---------------------------------------------------------------- c4: outstanding expense

const OUT_HEADS = [
  { head: 'Salaries', what: 'salaries of the sales staff for March' },
  { head: 'Wages', what: 'wages of the godown workers for March' },
  { head: 'Rent', what: 'rent of the shop for March' },
  { head: 'Electricity Charges', what: 'the electricity bill for March' },
] as const;

export const entryOutstandingTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-outstanding-expense', 'c4', 'entry', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const h = rng.pick(OUT_HEADS);
    const x = rng.step(2000, 30000, 500);
    const text = rng.pick([
      `On ${yearEnd(y)}, ${t.firm} has not yet paid ${h.what}, ${rupees(x)}. Pass the adjusting entry.`,
      `${t.owner} finds that ${h.what} (${rupees(x)}) is still unpaid when the books of ${t.firm} are closed on ${yearEnd(y)}. Journalise the adjustment.`,
      `Pass the adjusting entry in the books of ${t.firm} on ${yearEnd(y)} for ${h.what}, ${rupees(x)}, which remains unpaid.`,
    ]);
    const expense = ac(h.head);
    const liability = ac(`Outstanding ${h.head}`);
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [FY_END, WHOLE],
      hints: ['The expense belongs to this year even though it is unpaid.', 'What does the business owe on 31 March?'],
      working: [{ title: 'Entry', text: `${expense} Dr ${rupees(x)}; ${liability} Cr ${rupees(x)}` }],
      explanation: `The unpaid amount is an expense of this year, so ${expense} is debited; it is owed on 31 March, so ${liability} (a current liability) is credited.`,
      answer: [line(expense, 'dr', x), line(liability, 'cr', x)],
      narration: `Being ${h.what} outstanding.`,
      distractors: [CASH, ac(`Prepaid ${h.head}`), PL],
      errors: [
        err([line(liability, 'dr', x), line(expense, 'cr', x)], 'Reversed the entry.', 'The expense increases, so its account is debited; the amount owed is a liability, which is credited.', true),
        err([line(expense, 'dr', x), line(CASH, 'cr', x)], 'Credited Cash A/c as if the amount had been paid.', 'Nothing has been paid; the business owes the amount.'),
        err([line(ac(`Prepaid ${h.head}`), 'dr', x), line(expense, 'cr', x)], 'Treated the unpaid expense as paid in advance.', 'An amount still owed is outstanding, not prepaid.'),
      ],
    });
  },
  verify(q) {
    const h = OUT_HEADS.find((x) => q.prompt.text.includes(x.what));
    const [x] = rupeesIn(q.prompt.text);
    if (h === undefined || x === undefined) return false;
    return entryOk(q, [line(ac(h.head), 'dr', x), line(ac(`Outstanding ${h.head}`), 'cr', x)]);
  },
};

// ---------------------------------------------------------------- c4: prepaid expense

export const entryPrepaidTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-prepaid-expense', 'c4', 'entry', 'easy', 2, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    // Never six months each side, where the months used and the months prepaid would give the same figure.
    const month = rng.pick([3, 4, 5, 7, 8, 9, 10, 11]);
    const premium = rng.step(6000, 48000, 1200);
    const x = (premium * month) / 12;
    const head = rng.pick(['Insurance', 'Rent'] as const);
    const what = head === 'Insurance' ? `a fire insurance premium of ${rupees(premium)} for one year` : `rent of ${rupees(premium)} for the twelve months`;
    const text = `On ${firstOf(y, month)}, ${t.firm} paid ${what} from that date. Pass the adjusting entry on ${yearEnd(y)} for the part that relates to the next year.`;
    const expense = ac(head);
    const asset = ac(`Prepaid ${head}`);
    const used = (premium * (12 - month)) / 12;
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [FY_END, WHOLE, 'The payment was debited in full to the expense account when it was made.'],
      hints: ['Count the months from the date of payment to 31 March: those are used up.', 'The rest of the year paid for is prepaid.'],
      working: [
        { title: 'Months used and prepaid', text: `Used ${monthsText(12 - month)}; prepaid ${monthsText(month)}` },
        { title: 'Prepaid amount', text: `${rupees(premium)} × ${month}/12 = ${rupees(x)}` },
      ],
      explanation: `${month} of the 12 months paid for fall after 31 March, so ${rupees(x)} is a prepaid asset: ${asset} is debited and ${expense} is credited.`,
      answer: [line(asset, 'dr', x), line(expense, 'cr', x)],
      narration: `Being ${head.toLowerCase()} paid in advance for ${month} months.`,
      distractors: [ac(`Outstanding ${head}`), PL, CASH],
      errors: [
        err([line(asset, 'dr', used), line(expense, 'cr', used)], 'Took the months already used as the prepaid part.', `The ${monthsText(12 - month)} from the date of payment to 31 March ${12 - month === 1 ? 'is' : 'are'} this year’s expense; only the ${month} months after 31 March are prepaid.`, true),
        err([line(expense, 'dr', x), line(asset, 'cr', x)], 'Reversed the entry.', 'The prepaid part is an asset, which is debited; the expense is reduced by a credit.'),
        err([line(asset, 'dr', premium), line(expense, 'cr', premium)], 'Treated the whole payment as prepaid.', 'Part of the period paid for falls in this year.'),
      ],
    });
  },
  verify(q) {
    const m = /^On 1 (\w+) \d{4}, .+ paid (?:a fire insurance premium|rent) of ₹ ([\d,]+)/.exec(q.prompt.text);
    const head = q.prompt.text.includes('insurance premium') ? 'Insurance' : 'Rent';
    if (m === null) return false;
    const month = monthIndex(m[1] ?? '');
    const premium = Number((m[2] ?? '').replace(/,/g, ''));
    // Months of the twelve that fall after 31 March: the payment month counted from April.
    const after = 12 - (12 - month);
    const x = Math.round((premium * after) / 12);
    return month >= 0 && near((premium * after) / 12, x) && entryOk(q, [line(ac(`Prepaid ${head}`), 'dr', x), line(ac(head), 'cr', x)]);
  },
};

// ---------------------------------------------------------------- c4: accrued income or income received in advance

export const entryIncomeTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-accrued-or-advance-income', 'c4', 'entry', 'medium', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const accrued = rng.bool();
    const x = rng.step(1500, 24000, 500);
    if (accrued) {
      const what = rng.pick(['Commission', 'Interest on Investments'] as const);
      const income = ac(what === 'Commission' ? 'Commission Received' : 'Interest on Investments');
      const asset = ac(what === 'Commission' ? 'Accrued Commission' : 'Accrued Interest');
      return entryBody(rng, {
        prompt: rich(`${what} of ${rupees(x)} earned by ${t.firm} during the year ended ${yearEnd(y)} has not yet been received. Pass the adjusting entry.`),
        conventions: [FY_END, WHOLE],
        hints: ['Income earned this year counts even if the cash has not come in.', 'Money due to the business is an asset.'],
        working: [{ title: 'Entry', text: `${asset} Dr ${rupees(x)}; ${income} Cr ${rupees(x)}` }],
        explanation: `The income was earned this year, so ${income} is credited; it is due to the business on 31 March, so ${asset} (a current asset) is debited.`,
        answer: [line(asset, 'dr', x), line(income, 'cr', x)],
        narration: `Being ${what.toLowerCase()} earned but not received.`,
        distractors: [CASH, PL, ac(`${what === 'Commission' ? 'Commission' : 'Interest'} Received in Advance`)],
        errors: [
          err([line(income, 'dr', x), line(asset, 'cr', x)], 'Reversed the entry.', 'The income increases, so it is credited; the amount due is an asset, which is debited.', true),
          err([line(CASH, 'dr', x), line(income, 'cr', x)], 'Debited Cash A/c as if the income had been received.', 'No cash has come in yet; the amount is due.'),
          err([line(asset, 'dr', x), line(PL, 'cr', x)], 'Credited Profit and Loss A/c directly.', 'The adjusting entry is made in the income account, which is then closed to the Profit and Loss Account.'),
        ],
      });
    }
    const what = rng.pick(['Rent', 'Commission'] as const);
    const income = ac(`${what} Received`);
    const liability = ac(`${what} Received in Advance`);
    return entryBody(rng, {
      prompt: rich(`${what} received by ${t.firm} during the year ended ${yearEnd(y)} includes ${rupees(x)} that relates to the next year. Pass the adjusting entry.`),
      conventions: [FY_END, WHOLE],
      hints: ['Only income of this year belongs in this year’s accounts.', 'Until it is earned, the business owes the service.'],
      working: [{ title: 'Entry', text: `${income} Dr ${rupees(x)}; ${liability} Cr ${rupees(x)}` }],
      explanation: `The ${rupees(x)} is not income of this year, so ${income} is debited; until it is earned it is a liability, so ${liability} is credited.`,
      answer: [line(income, 'dr', x), line(liability, 'cr', x)],
      narration: `Being ${what.toLowerCase()} received in advance.`,
      distractors: [CASH, PL, ac(`Accrued ${what}`)],
      errors: [
        err([line(liability, 'dr', x), line(income, 'cr', x)], 'Reversed the entry.', 'The income of this year is reduced (a debit), and the amount received in advance is a liability (a credit).', true),
        err([line(ac(`Accrued ${what}`), 'dr', x), line(income, 'cr', x)], 'Treated the advance as income still to be received.', 'The cash has come in already; the income has not yet been earned.'),
        err([line(income, 'dr', x), line(CASH, 'cr', x)], 'Credited Cash A/c as if the money had been refunded.', 'The money stays with the business; it now owes the service.'),
      ],
    });
  },
  verify(q) {
    const [x] = rupeesIn(q.prompt.text);
    if (x === undefined) return false;
    let m = /^(Commission|Interest on Investments) of ₹ [\d,]+ earned by .+ has not yet been received\./.exec(q.prompt.text);
    if (m) {
      const isCommission = m[1] === 'Commission';
      return entryOk(q, [line(isCommission ? 'Accrued Commission A/c' : 'Accrued Interest A/c', 'dr', x), line(isCommission ? 'Commission Received A/c' : 'Interest on Investments A/c', 'cr', x)]);
    }
    m = /^(Rent|Commission) received by .+ includes ₹ [\d,]+ that relates to the next year\./.exec(q.prompt.text);
    if (m) return entryOk(q, [line(`${m[1]} Received A/c`, 'dr', x), line(`${m[1]} Received in Advance A/c`, 'cr', x)]);
    return false;
  },
};

// ---------------------------------------------------------------- c6: goods withdrawn or given away as samples

export const entryGoodsTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-goods-withdrawn-or-samples', 'c6', 'entry', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const cost = rng.step(2000, 20000, 500);
    const price = Math.round((cost * rng.int(115, 140)) / 100 / 100) * 100;
    if (price <= cost) return null;
    const samples = rng.bool();
    const debit = samples ? 'Advertisement A/c' : DRAWINGS;
    const text = samples
      ? `${t.firm} distributed ${t.goods} costing ${rupees(cost)} (selling price ${rupees(price)}) as free samples during the year ended ${yearEnd(y)}. No entry has been made. Pass the entry.`
      : `${t.owner}, the proprietor of ${t.firm}, took ${t.goods} costing ${rupees(cost)} (selling price ${rupees(price)}) from the shop for personal use. No entry has been made. Pass the entry.`;
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [FY_END, WHOLE, 'Goods taken out of the business without a sale are recorded at cost.'],
      hints: ['Were the goods sold? Then Sales A/c is not touched.', 'The goods leave the stock bought for sale at what they cost.'],
      working: [{ title: 'Entry', text: `${debit} Dr ${rupees(cost)}; ${PURCHASES} Cr ${rupees(cost)}` }],
      explanation: samples
        ? `Free samples are an advertising expense: Advertisement A/c is debited and Purchases A/c credited at cost, ${rupees(cost)}.`
        : `Goods taken for personal use are drawings: Drawings A/c is debited and Purchases A/c credited at cost, ${rupees(cost)}.`,
      answer: [line(debit, 'dr', cost), line(PURCHASES, 'cr', cost)],
      narration: samples ? 'Being goods distributed as free samples.' : 'Being goods withdrawn by the proprietor for personal use.',
      distractors: [SALES, samples ? DRAWINGS : 'Advertisement A/c', CAPITAL],
      errors: [
        err([line(debit, 'dr', price), line(SALES, 'cr', price)], 'Credited Sales A/c at the selling price.', 'Nothing was sold; the goods leave purchases at cost.', true),
        err([line(debit, 'dr', price), line(PURCHASES, 'cr', price)], 'Recorded the goods at the selling price.', 'Goods withdrawn or given away are taken out at cost.'),
        err([line(PURCHASES, 'dr', cost), line(debit, 'cr', cost)], 'Reversed the entry.', 'Purchases fall, so Purchases A/c is credited.'),
        ...(samples ? [err([line(DRAWINGS, 'dr', cost), line(PURCHASES, 'cr', cost)], 'Debited Drawings A/c.', 'Samples are given away to promote sales; they are a business expense, not the proprietor’s drawings.')] : []),
      ],
    });
  },
  verify(q) {
    const [cost] = rupeesIn(q.prompt.text);
    if (cost === undefined) return false;
    const debit = /as free samples/.test(q.prompt.text) ? 'Advertisement A/c' : /for personal use/.test(q.prompt.text) ? DRAWINGS : '';
    return debit !== '' && entryOk(q, [line(debit, 'dr', cost), line(PURCHASES, 'cr', cost)]);
  },
};

// ---------------------------------------------------------------- c7: abnormal loss and the insurance claim

const CLAIM = 'Insurance Claim Receivable A/c';
const LOSS = 'Loss by Fire A/c';
const RECORDED = 'The cost of the goods destroyed has already been recorded by debiting Loss by Fire A/c and crediting Trading A/c.';

export const entryAbnormalLossTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-abnormal-loss-claim', 'c7', 'entry', 'medium', 2, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const cost = rng.step(20000, 120000, 1000);
    const claim = Math.round((cost * rng.int(40, 90)) / 100 / 1000) * 1000;
    if (claim <= 0 || claim >= cost) return null;
    const loss = cost - claim;
    const text = rng.pick([
      `A fire in the godown of ${t.firm} destroyed ${t.goods} costing ${rupees(cost)}. The insurer admitted a claim of ${rupees(claim)}, to be paid next month. Pass the entry for the claim and the loss on ${yearEnd(y)}.`,
      `A stock of ${t.goods} costing ${rupees(cost)} was destroyed by fire at ${t.firm}. The insurance company accepted a claim for ${rupees(claim)}, not yet received. Journalise the claim and the write-off of the loss on ${yearEnd(y)}.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [FY_END, WHOLE, RECORDED],
      hints: ['The insurer will pay part of the cost: that part is an asset.', 'The rest is a loss charged to the Profit and Loss Account.'],
      working: [{ title: 'Loss not covered', text: `${rupees(cost)} - ${rupees(claim)} = ${rupees(loss)}` }],
      explanation: `The claim of ${rupees(claim)} is due from the insurer (debit ${CLAIM}); the ${rupees(loss)} not covered is a loss (debit ${PL}); ${LOSS} is closed with a credit of ${rupees(cost)}.`,
      answer: [line(CLAIM, 'dr', claim), line(PL, 'dr', loss), line(LOSS, 'cr', cost)],
      narration: 'Being the insurance claim admitted and the loss not covered written off.',
      distractors: [TRADING, PURCHASES, CASH],
      errors: [
        err([line(PL, 'dr', cost), line(LOSS, 'cr', cost)], 'Wrote off the whole cost and ignored the claim.', 'The insurer will pay the claim, so only the part not covered is a loss.', true),
        err([line(CASH, 'dr', claim), line(PL, 'dr', loss), line(LOSS, 'cr', cost)], 'Debited Cash A/c for the claim.', 'The claim has been admitted but not yet received; it is a receivable.'),
        err([line(CLAIM, 'dr', claim), line(TRADING, 'dr', loss), line(LOSS, 'cr', cost)], 'Charged the loss to the Trading Account.', 'An abnormal loss is not part of the cost of goods sold; it is charged to the Profit and Loss Account.'),
      ],
    });
  },
  verify(q) {
    const [cost, claim] = rupeesIn(q.prompt.text);
    if (cost === undefined || claim === undefined || !(claim < cost)) return false;
    return entryOk(q, [line(CLAIM, 'dr', claim), line(PL, 'dr', cost - claim), line(LOSS, 'cr', cost)]);
  },
};

// ---------------------------------------------------------------- c6: interest on capital or on drawings

export const entryInterestTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-interest-on-capital-or-drawings', 'c6', 'entry', 'medium', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    if (rng.bool()) {
      const capital = rng.step(200000, 1500000, 10000);
      const rate = rng.pick([5, 6, 8, 10]);
      const i = (capital * rate) / 100;
      return entryBody(rng, {
        prompt: rich(`${t.owner} started the year with a capital of ${rupees(capital)} in ${t.firm}. Interest on capital is to be allowed at ${rate}% a year. Pass the entry on ${yearEnd(y)}.`, [
          table(['Opening capital', 'Rate'], [[rupees(capital), `${rate}%`]]),
        ]),
        conventions: [FY_END, WHOLE, 'No capital was introduced or withdrawn during the year, apart from drawings.'],
        hints: ['Interest on capital is a cost of using the proprietor’s money.', 'It is owed to the proprietor, so it goes to the capital.'],
        working: [{ title: 'Interest', text: `${rupees(capital)} × ${rate}% = ${rupees(i)}` }],
        explanation: `Interest on capital is an expense of the business (debit Interest on Capital A/c) and is added to the proprietor’s capital (credit Capital A/c): ${rupees(i)}.`,
        answer: [line('Interest on Capital A/c', 'dr', i), line(CAPITAL, 'cr', i)],
        narration: `Being interest on capital allowed at ${rate}%.`,
        distractors: [CASH, DRAWINGS, PL],
        errors: [
          err([line(CAPITAL, 'dr', i), line('Interest on Capital A/c', 'cr', i)], 'Reversed the entry.', 'The interest increases the capital, so Capital A/c is credited.', true),
          err([line('Interest on Capital A/c', 'dr', i), line(CASH, 'cr', i)], 'Credited Cash A/c.', 'The interest is not paid out; it is added to the capital.'),
          err([line('Interest on Capital A/c', 'dr', i), line(DRAWINGS, 'cr', i)], 'Credited Drawings A/c.', 'Interest on capital is owed to the proprietor and goes to the Capital A/c.'),
        ],
      });
    }
    const i = rng.step(500, 6000, 100);
    return entryBody(rng, {
      prompt: rich(`Interest on the drawings of ${t.owner} from ${t.firm} for the year ended ${yearEnd(y)} works out to ${rupees(i)}. Pass the entry.`),
      conventions: [FY_END, WHOLE],
      hints: ['The proprietor pays the business for money taken out early.', 'Who gains, and whose account is charged?'],
      working: [{ title: 'Entry', text: `${DRAWINGS} Dr ${rupees(i)}; Interest on Drawings A/c Cr ${rupees(i)}` }],
      explanation: `Interest on drawings is charged to the proprietor (debit Drawings A/c) and is an income of the business (credit Interest on Drawings A/c): ${rupees(i)}.`,
      answer: [line(DRAWINGS, 'dr', i), line('Interest on Drawings A/c', 'cr', i)],
      narration: 'Being interest charged on drawings.',
      distractors: [CASH, CAPITAL, 'Interest on Capital A/c'],
      errors: [
        err([line('Interest on Drawings A/c', 'dr', i), line(DRAWINGS, 'cr', i)], 'Reversed the entry.', 'The interest is an income, which is credited; the proprietor is charged with a debit.', true),
        err([line(CASH, 'dr', i), line('Interest on Drawings A/c', 'cr', i)], 'Debited Cash A/c.', 'The interest is not received in cash; it is added to the drawings.'),
        err([line(DRAWINGS, 'dr', i), line(CAPITAL, 'cr', i)], 'Credited Capital A/c.', 'Interest on drawings is an income of the business, credited to Interest on Drawings A/c.'),
      ],
    });
  },
  verify(q) {
    if (/Interest on capital is to be allowed/.test(q.prompt.text)) {
      const row = q.prompt.tables?.[0]?.rows[0] ?? [];
      const capital = readAmount(row[0]);
      const rate = readAmount(row[1]);
      const i = (capital * rate) / 100;
      return near(i, Math.round(i)) && entryOk(q, [line('Interest on Capital A/c', 'dr', i), line(CAPITAL, 'cr', i)]);
    }
    const [i] = rupeesIn(q.prompt.text);
    return i !== undefined && /^Interest on the drawings/.test(q.prompt.text) && entryOk(q, [line(DRAWINGS, 'dr', i), line('Interest on Drawings A/c', 'cr', i)]);
  },
};

// ---------------------------------------------------------------- c5: provision for doubtful debts

const PDD = 'Provision for Doubtful Debts A/c';
const PDD_ENTRY = 'The provision is created or adjusted through the Profit and Loss Account; bad debts are written off separately.';

export const entryProvisionTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-provision-for-doubtful-debts', 'c5', 'entry', 'medium', 2, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const further = rng.step(1000, 8000, 500);
    const remaining = rng.step(100000, 600000, 1000);
    const debtors = remaining + further;
    const rate = rng.pick([2, 5, 10]);
    const wanted = (remaining * rate) / 100;
    const old = roundTo100(wanted * (rng.int(40, 160) / 100));
    if (old === wanted || old <= 0) return null;
    const change = Math.abs(wanted - old);
    const raise = wanted > old;
    const text = `On ${yearEnd(y)}, sundry debtors of ${t.firm} stand at ${rupees(debtors)} before writing off a further ${rupees(further)} as bad debts. The provision for doubtful debts in the books is ${rupees(old)}; it is to be kept at ${rate}% of the remaining debtors. Pass the entry to adjust the provision.`;
    const answer = raise ? [line(PL, 'dr', change), line(PDD, 'cr', change)] : [line(PDD, 'dr', change), line(PL, 'cr', change)];
    const onAll = Math.abs((debtors * rate) / 100 - old);
    const allRaise = (debtors * rate) / 100 > old;
    return entryBody(rng, {
      prompt: rich(text, [table(['Sundry debtors', 'Further bad debts', 'Old provision', 'Rate'], [[rupees(debtors), rupees(further), rupees(old), `${rate}%`]])]),
      conventions: [FY_END, WHOLE, PDD_ENTRY],
      hints: ['Work out the provision needed on the debtors left after the bad debts.', 'Compare it with the provision already in the books.'],
      working: [
        { title: 'Provision needed', text: `(${rupees(debtors)} - ${rupees(further)}) × ${rate}% = ${rupees(wanted)}` },
        { title: raise ? 'Increase' : 'Decrease', text: raise ? `${rupees(wanted)} - ${rupees(old)} = ${rupees(change)}` : `${rupees(old)} - ${rupees(wanted)} = ${rupees(change)}` },
      ],
      explanation: raise
        ? `The provision must rise from ${rupees(old)} to ${rupees(wanted)}; the increase of ${rupees(change)} is charged to the Profit and Loss Account.`
        : `The provision must fall from ${rupees(old)} to ${rupees(wanted)}; the excess of ${rupees(change)} is written back to the Profit and Loss Account.`,
      answer,
      narration: raise ? 'Being the provision for doubtful debts raised.' : 'Being the excess provision for doubtful debts written back.',
      distractors: ['Bad Debts A/c', 'Sundry Debtors A/c'],
      errors: [
        err(raise ? [line(PL, 'dr', wanted), line(PDD, 'cr', wanted)] : [line(PDD, 'dr', old), line(PL, 'cr', old)], raise ? 'Charged the whole new provision, ignoring the old one.' : 'Wrote back the whole old provision.', 'The old provision is still in the books; only the difference is adjusted.', true),
        err(allRaise ? [line(PL, 'dr', onAll), line(PDD, 'cr', onAll)] : [line(PDD, 'dr', onAll), line(PL, 'cr', onAll)], 'Worked out the provision on the debtors before the further bad debts.', 'Bad debts will not be collected at all, so the provision is made on the debtors that remain.'),
        err(raise ? [line(PL, 'dr', change), line('Sundry Debtors A/c', 'cr', change)] : [line('Sundry Debtors A/c', 'dr', change), line(PL, 'cr', change)], 'Adjusted the debtors account instead of the provision.', 'A provision is kept in its own account and deducted from debtors only in the Balance Sheet.'),
      ],
    });
  },
  verify(q) {
    const [debtors, further, old, rate] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(readAmount);
    if ([debtors, further, old, rate].some((x) => x === undefined || !Number.isFinite(x))) return false;
    const wanted = (((debtors as number) - (further as number)) * (rate as number)) / 100;
    const d = wanted - (old as number);
    if (near(d, 0)) return false;
    return entryOk(q, d > 0 ? [line(PL, 'dr', d), line(PDD, 'cr', d)] : [line(PDD, 'dr', -d), line(PL, 'cr', -d)]);
  },
};

function roundTo100(n: number): number {
  return Math.round(n / 100) * 100;
}

// ---------------------------------------------------------------- c8: closing entries

/** Closing stock can also be brought in by reducing purchases; the question says which method this business uses. */
const STOCK_VIA_TRADING = 'Closing stock is brought into the books through the Trading Account; purchases are not adjusted for it.';

export const entryClosingTemplate: Template<EntryQuestion> = {
  ...meta('A11.entry-closing', 'c8', 'entry', 'easy', 1, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const end = yearEnd(y);
    const kind = rng.pick(['stock', 'profit', 'loss', 'drawings'] as const);
    const x = kind === 'stock' ? rng.step(50000, 500000, 1000) : kind === 'drawings' ? rng.step(30000, 200000, 1000) : rng.step(20000, 400000, 500);
    const spec = {
      stock: {
        text: `Closing stock of ${t.firm} on ${end} is valued at ${rupees(x)}. Pass the closing entry to bring it into the books.`,
        answer: [line('Closing Stock A/c', 'dr', x), line(TRADING, 'cr', x)],
        explain: `Closing stock is brought into the books by debiting Closing Stock A/c (an asset) and crediting the Trading Account, ${rupees(x)}.`,
        narration: 'Being closing stock brought into the books.',
        wrong: [line(TRADING, 'dr', x), line('Closing Stock A/c', 'cr', x)],
        other: [line('Closing Stock A/c', 'dr', x), line(PURCHASES, 'cr', x)],
        otherWhy: ['Credited Purchases A/c.', 'This business does not adjust purchases for closing stock, so the stock is credited to the Trading Account.'],
      },
      profit: {
        text: `The Profit and Loss Account of ${t.firm} for the year ended ${end} shows a net profit of ${rupees(x)}. Pass the closing entry to transfer it.`,
        answer: [line(PL, 'dr', x), line(CAPITAL, 'cr', x)],
        explain: `The net profit belongs to the proprietor: Profit and Loss A/c is debited and Capital A/c credited with ${rupees(x)}.`,
        narration: 'Being net profit transferred to the capital account.',
        wrong: [line(CAPITAL, 'dr', x), line(PL, 'cr', x)],
        other: [line(PL, 'dr', x), line(DRAWINGS, 'cr', x)],
        otherWhy: ['Credited Drawings A/c.', 'Profit increases what the business owes the proprietor, so it goes to Capital A/c.'],
      },
      loss: {
        text: `The Profit and Loss Account of ${t.firm} for the year ended ${end} shows a net loss of ${rupees(x)}. Pass the closing entry to transfer it.`,
        answer: [line(CAPITAL, 'dr', x), line(PL, 'cr', x)],
        explain: `A net loss reduces the proprietor’s capital: Capital A/c is debited and Profit and Loss A/c credited with ${rupees(x)}.`,
        narration: 'Being net loss transferred to the capital account.',
        wrong: [line(PL, 'dr', x), line(CAPITAL, 'cr', x)],
        other: [line(DRAWINGS, 'dr', x), line(PL, 'cr', x)],
        otherWhy: ['Debited Drawings A/c.', 'A loss is borne by the capital itself; drawings are only amounts the proprietor takes out.'],
      },
      drawings: {
        text: `Drawings of ${t.owner} from ${t.firm} for the year ended ${end} total ${rupees(x)}. Pass the closing entry to transfer them.`,
        answer: [line(CAPITAL, 'dr', x), line(DRAWINGS, 'cr', x)],
        explain: `Drawings reduce the capital: Capital A/c is debited and Drawings A/c credited (closed) with ${rupees(x)}.`,
        narration: 'Being drawings transferred to the capital account.',
        wrong: [line(DRAWINGS, 'dr', x), line(CAPITAL, 'cr', x)],
        other: [line(PL, 'dr', x), line(DRAWINGS, 'cr', x)],
        otherWhy: ['Debited Profit and Loss A/c.', 'Drawings are not an expense of the business; they are closed to the capital.'],
      },
    }[kind];
    return entryBody(rng, {
      prompt: rich(spec.text),
      conventions: kind === 'stock' ? [FY_END, WHOLE, STOCK_VIA_TRADING] : [FY_END, WHOLE],
      hints: ['Which account is being closed? It goes on the side that empties it.'],
      working: [{ title: 'Entry', text: spec.answer.map((l) => `${l.account} ${l.side === 'dr' ? 'Dr' : 'Cr'} ${rupees(l.amount)}`).join('; ') }],
      explanation: spec.explain,
      answer: spec.answer,
      narration: spec.narration,
      distractors: [PL, CAPITAL, DRAWINGS, TRADING].filter((a) => !spec.answer.some((l) => l.account === a)).slice(0, 2),
      errors: [err(spec.wrong, 'Reversed the entry.', 'The account being closed goes on the side opposite its balance.', true), err(spec.other, spec.otherWhy[0] ?? '', spec.otherWhy[1] ?? '')],
    });
  },
  verify(q) {
    const [x] = rupeesIn(q.prompt.text);
    if (x === undefined) return false;
    const s = q.prompt.text;
    const want: EntryLine[] | null = /^Closing stock of/.test(s)
      ? [line('Closing Stock A/c', 'dr', x), line(TRADING, 'cr', x)]
      : /net profit of/.test(s)
        ? [line(PL, 'dr', x), line(CAPITAL, 'cr', x)]
        : /net loss of/.test(s)
          ? [line(CAPITAL, 'dr', x), line(PL, 'cr', x)]
          : /^Drawings of/.test(s)
            ? [line(CAPITAL, 'dr', x), line(DRAWINGS, 'cr', x)]
            : null;
    return want !== null && entryOk(q, want);
  },
};

// ---------------------------------------------------------------- c8: a set of closing entries

const SET_ID = 'A11.set-closing-entries';
const SET_VERSION = 1;

interface ClosingFacts {
  os: number;
  purchases: number;
  wages: number;
  carriage: number;
  sales: number;
  cs: number;
  salaries: number;
  rent: number;
  commission: number;
  drawings: number;
}

/** The eight closing entries for the balances, in order, from the facts alone. */
function closingEntries(f: ClosingFacts): EntryLine[][] {
  const debits = f.os + f.purchases + f.wages + f.carriage;
  const gp = f.sales + f.cs - debits;
  const np = gp + f.commission - f.salaries - f.rent;
  return [
    [line(TRADING, 'dr', debits), line('Opening Stock A/c', 'cr', f.os), line(PURCHASES, 'cr', f.purchases), line('Wages A/c', 'cr', f.wages), line('Carriage Inwards A/c', 'cr', f.carriage)],
    [line(SALES, 'dr', f.sales), line(TRADING, 'cr', f.sales)],
    [line('Closing Stock A/c', 'dr', f.cs), line(TRADING, 'cr', f.cs)],
    [line(TRADING, 'dr', gp), line(PL, 'cr', gp)],
    [line(PL, 'dr', f.salaries + f.rent), line('Salaries A/c', 'cr', f.salaries), line('Rent A/c', 'cr', f.rent)],
    [line('Commission Received A/c', 'dr', f.commission), line(PL, 'cr', f.commission)],
    [line(PL, 'dr', np), line(CAPITAL, 'cr', np)],
    [line(CAPITAL, 'dr', f.drawings), line(DRAWINGS, 'cr', f.drawings)],
  ];
}

const FACT_ROWS: [keyof ClosingFacts, string][] = [
  ['os', 'Opening Stock'],
  ['purchases', 'Purchases'],
  ['wages', 'Wages'],
  ['carriage', 'Carriage Inwards'],
  ['sales', 'Sales'],
  ['cs', 'Closing Stock (valued on the last day)'],
  ['salaries', 'Salaries'],
  ['rent', 'Rent'],
  ['commission', 'Commission Received'],
  ['drawings', 'Drawings'],
];

export const setClosingEntriesTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c8', 'set', 'medium', 8, SET_VERSION),
  generate(rng, ctx) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const sales = rng.step(800000, 3000000, 10000);
    const purchases = Math.round((sales * rng.int(60, 72)) / 100 / 1000) * 1000;
    const f: ClosingFacts = {
      os: Math.round((sales * rng.int(8, 14)) / 100 / 1000) * 1000,
      purchases,
      wages: Math.round((sales * rng.int(2, 5)) / 100 / 1000) * 1000,
      carriage: rng.step(5000, 25000, 500),
      sales,
      cs: Math.round((sales * rng.int(8, 15)) / 100 / 1000) * 1000,
      salaries: Math.round((sales * rng.int(5, 9)) / 100 / 1000) * 1000,
      rent: rng.step(36000, 120000, 3000),
      commission: rng.step(5000, 30000, 500),
      drawings: Math.round((sales * rng.int(2, 4)) / 100 / 1000) * 1000,
    };
    const want = closingEntries(f);
    const gp = want[3]?.[0]?.amount ?? 0;
    const np = want[6]?.[0]?.amount ?? 0;
    if (!(gp > 0 && np > 0)) return null;
    const asks = [
      'Transfer opening stock, purchases, wages and carriage inwards to the Trading Account.',
      'Transfer sales to the Trading Account.',
      'Bring the closing stock into the books.',
      'Transfer the gross profit to the Profit and Loss Account.',
      'Transfer salaries and rent to the Profit and Loss Account.',
      'Transfer commission received to the Profit and Loss Account.',
      'Transfer the net profit to the capital account.',
      'Close the drawings account.',
    ];
    const narrations = [
      'Being the debit balances of the trading items transferred to the Trading Account.',
      'Being sales transferred to the Trading Account.',
      'Being closing stock brought into the books.',
      'Being gross profit transferred to the Profit and Loss Account.',
      'Being indirect expenses transferred to the Profit and Loss Account.',
      'Being commission received transferred to the Profit and Loss Account.',
      'Being net profit transferred to the capital account.',
      'Being drawings transferred to the capital account.',
    ];
    const reversed = (lines: EntryLine[]) => lines.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
    const items: EntryQuestion[] = [];
    for (let i = 0; i < want.length; i++) {
      const answer = want[i] ?? [];
      const extra: CommonError<EntryLine[]>[] = [];
      if (i === 0) extra.push(err([line(TRADING, 'dr', f.os + f.purchases + f.wages), line('Opening Stock A/c', 'cr', f.os), line(PURCHASES, 'cr', f.purchases), line('Wages A/c', 'cr', f.wages)], 'Left carriage inwards out of the Trading Account.', 'Carriage inwards is a direct expense of bringing goods in, so it goes to the Trading Account.'));
      if (i === 4) extra.push(err([line(TRADING, 'dr', f.salaries + f.rent), line('Salaries A/c', 'cr', f.salaries), line('Rent A/c', 'cr', f.rent)], 'Transferred salaries and rent to the Trading Account.', 'They are costs of running the business, so they go to the Profit and Loss Account.'));
      if (i === 6) extra.push(err([line(PL, 'dr', np), line(DRAWINGS, 'cr', np)], 'Transferred the net profit to Drawings A/c.', 'The profit belongs to the proprietor and is added to the capital.'));
      const body = entryBody(rng, {
        prompt: rich(`(${String.fromCharCode(97 + i)}) ${asks[i]}`),
        conventions: [FY_END, WHOLE],
        hints: [],
        working: [],
        explanation: answer.map((l) => `${l.account} ${l.side === 'dr' ? 'Dr' : 'Cr'} ${rupees(l.amount)}`).join('; '),
        answer,
        narration: narrations[i] ?? '',
        distractors: [PL, TRADING, CAPITAL].filter((a) => !answer.some((l) => l.account === a)),
        errors: [err(reversed(answer), 'Reversed the entry.', 'A closing entry puts each account on the side opposite its balance, so the balance becomes nil.', true), ...extra],
      });
      if (body === null) return null;
      items.push({ ...body, id: `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${i + 1}`, templateId: SET_ID, topicId: TOPIC, conceptId: 'c8', kind: 'entry', difficulty: 'medium', marks: 1 });
    }
    const end = yearEnd(y);
    return {
      prompt: rich(`The balances below are taken from the books of ${t.firm} on ${end}, after all adjustments. Pass the closing entries asked for in each part.`, [
        table(['Account', 'Balance'], FACT_ROWS.map(([k, label]) => [label, rupees(f[k])]), `Balances of ${t.firm} on ${end}`),
      ]),
      conventions: [FY_END, WHOLE],
      hints: ['Close the trading items first, then find the gross profit.', 'Gross profit and the other P&L items give the net profit, which goes to capital.', 'Drawings are closed to the capital account last.'],
      working: [
        { title: 'Gross profit', text: `${rupees(f.sales)} + ${rupees(f.cs)} - (${rupees(f.os)} + ${rupees(f.purchases)} + ${rupees(f.wages)} + ${rupees(f.carriage)}) = ${rupees(gp)}` },
        { title: 'Net profit', text: `${rupees(gp)} + ${rupees(f.commission)} - ${rupees(f.salaries)} - ${rupees(f.rent)} = ${rupees(np)}` },
      ],
      explanation: `The closing entries empty every nominal account into the Trading Account (gross profit ${rupees(gp)}) and the Profit and Loss Account (net profit ${rupees(np)}), then carry the profit and the drawings to the capital.`,
      items,
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const f = Object.fromEntries(FACT_ROWS.map(([k, label]) => [k, readAmount(rows.find((r) => r[0] === label)?.[1])])) as unknown as ClosingFacts;
    if (Object.values(f).some((v) => !Number.isFinite(v))) return false;
    // Gross and net profit the long way: total credits less total debits of each account.
    const want = closingEntries(f);
    const gp = sumOf([f.sales, f.cs]) - sumOf([f.os, f.purchases, f.wages, f.carriage]);
    return (
      near(want[3]?.[0]?.amount ?? NaN, gp) &&
      q.items.length === 8 &&
      q.items.every((item, i) => item.kind === 'entry' && entryOk(item, want[i] ?? [])) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

export const entryTemplates: Template[] = [
  entryOutstandingTemplate,
  entryPrepaidTemplate,
  entryIncomeTemplate,
  entryGoodsTemplate,
  entryAbnormalLossTemplate,
  entryInterestTemplate,
  entryProvisionTemplate,
  entryClosingTemplate,
  setClosingEntriesTemplate,
];

