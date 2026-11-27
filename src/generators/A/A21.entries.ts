/**
 * A21 journal-entry templates and journal sets: the allotment entry under each of the six terms of issue
 * and redemption, allotment money payable in instalments, collateral debentures, debentures issued to a
 * vendor, writing off, and interest with tax deducted at source. Each `verify` rebuilds the expected lines
 * from the figures printed in the prompt.
 */
import type { CommonError, Difficulty, EntryLine, EntryQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { entryBody, entryOk, err, near, readAmount, sumOf } from '../shared/accountsBody';
import {
  AC,
  BY_BANK,
  COMBINED_RULE,
  DISCOUNT_RULE,
  FULL_ON_APPLICATION,
  GROSS_RULE,
  LOSS_RULE,
  METHOD_TWO,
  ON_FACE,
  PAR,
  SUBSCRIBED,
  TDS_PCT,
  TDS_RULE,
  WHOLE,
  allotLines,
  atDiscount,
  atPremium,
  compact,
  cr,
  debentures,
  debenturesAc,
  dr,
  factOf,
  factRows,
  factText,
  factsTable,
  gap,
  grouped,
  meta,
  pickAsset,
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
  type Price,
} from './A21.shared';

const tableAt = (q: { prompt: { tables?: EntryQuestion['prompt']['tables'] } }, i: number) => q.prompt.tables?.[i];

// ---------------------------------------------------------------- c5: the six cases

type CaseId = 1 | 2 | 3 | 4 | 5 | 6;

function drawCase(rng: Rng, c: CaseId): { issue: Price; redeem: Price } {
  const low = rng.bool(0.3) ? atDiscount(rng, 5) : PAR;
  switch (c) {
    case 1:
      return { issue: PAR, redeem: low };
    case 2:
      return { issue: atDiscount(rng), redeem: low };
    case 3:
      return { issue: atPremium(rng), redeem: low };
    case 4:
      return { issue: PAR, redeem: atPremium(rng) };
    case 5:
      return { issue: atDiscount(rng), redeem: atPremium(rng) };
    case 6:
      return { issue: atPremium(rng), redeem: atPremium(rng) };
  }
}

const caseOf = (i: Issue): CaseId => {
  const high = i.redeem.kind === 'premium';
  if (i.issue.kind === 'par') return high ? 4 : 1;
  if (i.issue.kind === 'discount') return high ? 5 : 2;
  return high ? 6 : 3;
};

const CONVENTIONS: Record<CaseId, string[]> = {
  1: [],
  2: [DISCOUNT_RULE],
  3: ['A premium on issue is credited to the Securities Premium Account.'],
  4: [LOSS_RULE],
  5: [DISCOUNT_RULE, LOSS_RULE],
  6: ['A premium on issue is credited to the Securities Premium Account.', LOSS_RULE],
};

const HOW: Record<CaseId, string> = {
  1: 'Debentures issued at par: the application money equals the face value, and a redemption at or below par needs nothing more at issue.',
  2: 'The Debentures Account always takes face value; the shortfall in cash is the discount.',
  3: 'The Debentures Account takes face value and the extra received goes to the Securities Premium Account.',
  4: 'The cash equals face value, and the premium to be paid later is provided for now.',
  5: 'The discount and the premium payable on redemption are both recorded at allotment, in their own accounts.',
  6: 'The premium received and the premium payable are two separate things: one is credited to the Securities Premium Account and the other is provided for as a loss.',
};

function caseErrors(i: Issue): CommonError<EntryLine[]>[] {
  const { n, face, rate, issue, redeem } = i;
  const deb = debenturesAc(rate);
  const cash = n * priceOf(face, issue);
  const g = n * gap(face, issue);
  const rp = redeem.kind === 'premium' ? n * gap(face, redeem) : 0;
  const c = caseOf(i);
  const gain = redeem.kind === 'discount' ? n * gap(face, redeem) : 0;
  const gainError =
    gain > 0 && c === 1
      ? [err([dr(AC.app, cash), cr(deb, cash - gain), cr(AC.capRes, gain)], 'Recorded the gain on redemption at issue.', 'A gain from redeeming below par is not recognised at the time of issue.')]
      : [];
  const shares = err(compact([dr(AC.app, cash), cr(AC.capital, cash)]), 'Credited share capital.', 'Debentures are a loan; they are credited to their own Debentures Account.');
  switch (c) {
    case 1:
      return [err([dr(AC.app, cash), cr(AC.capital, cash)], 'Credited share capital.', 'Debentures are a loan; they are credited to their own Debentures Account.', true), err([dr(AC.bank, cash), cr(AC.app, cash)], 'Recorded the receipt again.', 'The money is already in the Application Account; allotment transfers it.'), ...gainError];
    case 2:
      return [err([dr(AC.app, cash), cr(deb, cash)], 'Credited the debentures with the cash received.', 'The Debentures Account is credited with face value, and the discount is debited.', true), shares, err([dr(AC.app, cash), dr(AC.loss, g), cr(deb, n * face)], 'Used the Loss on Issue Account.', 'The question sends the discount to the Discount on Issue of Debentures Account.')];
    case 3:
      return [err([dr(AC.app, cash), cr(deb, cash)], 'Credited the debentures with the whole price.', 'The Debentures Account takes face value only; the premium goes to the Securities Premium Account.', true), shares, err([dr(AC.app, cash), cr(deb, n * face), cr(AC.capRes, g)], 'Credited the premium to Capital Reserve.', 'A premium on an issue of securities goes to the Securities Premium Account.')];
    case 4:
      return [err([dr(AC.app, cash), cr(deb, cash)], 'Left out the provision for the redemption premium.', 'The premium payable is recognised at issue, on the ground of prudence.', true), err([dr(AC.app, cash), dr(AC.loss, rp), cr(deb, cash + rp)], 'Credited the debentures with the redemption value.', 'The Debentures Account stays at face value; the extra goes to the Premium on Redemption of Debentures Account.'), err([dr(AC.app, cash), dr(AC.loss, rp), cr(deb, cash), cr(AC.premium, rp)], 'Credited Securities Premium with the redemption premium.', 'The Securities Premium Account takes premium received; a premium payable is a liability.')];
    case 5:
      return [err([dr(AC.app, cash), dr(AC.discount, g), cr(deb, n * face)], 'Left out the provision for the redemption premium.', 'The premium payable is recognised at issue as well as the discount.', true), err([dr(AC.app, cash), dr(AC.loss, g + rp), cr(deb, n * face), cr(AC.redeem, rp)], 'Put the discount in the Loss on Issue Account.', 'The question keeps the discount in its own account.'), err([dr(AC.app, cash), dr(AC.discount, g), dr(AC.loss, rp), cr(deb, n * face + rp)], 'Credited the debentures with the redemption value.', 'The Debentures Account stays at face value.')];
    case 6:
      return [err([dr(AC.app, cash), cr(deb, n * face), cr(AC.premium, g)], 'Left out the provision for the redemption premium.', 'The premium payable is recognised at issue even though a premium was received.', true), ...(g > rp ? [err([dr(AC.app, cash), cr(deb, n * face), cr(AC.premium, g - rp), cr(AC.redeem, rp)], 'Set the redemption premium off against the issue premium.', 'The two are recorded separately, so nothing is netted.')] : []), err([dr(AC.app, cash), dr(AC.loss, rp), cr(deb, cash), cr(AC.redeem, rp)], 'Credited the issue premium to the debentures.', 'The Debentures Account takes face value only.')];
  }
}

function caseEntryTemplate(id: string, c: CaseId, difficulty: Difficulty): Template<EntryQuestion> {
  return {
    ...meta(id, 'c5', 'entry', difficulty, c >= 4 ? 3 : 2),
    generate(rng) {
      const face = pickFace(rng);
      const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), ...drawCase(rng, c) };
      return entryBody(rng, {
        prompt: rich(`${pickCompany(rng)} issued debentures on the terms below. Pass the single journal entry on allotment, closing the Debenture Application Account.`, [factsTable(factRows(i))]),
        conventions: [SUBSCRIBED, FULL_ON_APPLICATION, ...CONVENTIONS[c], WHOLE],
        hints: ['The Debentures Account is always credited with face value.', 'Compare the issue price with face value, then the redemption price with face value.'],
        working: allotLines(i).map((l) => ({ title: `${l.side === 'dr' ? 'Debit' : 'Credit'} ${l.account}`, text: rupees(l.amount) })),
        explanation: HOW[c],
        answer: allotLines(i),
        narration: `Being allotment of ${debentures(i.n)}.`,
        distractors: [AC.bank, AC.capital, AC.premium, AC.discount, AC.loss, AC.redeem, ...(c === 1 || c === 3 ? [AC.capRes] : [])],
        errors: caseErrors(i),
      });
    },
    verify(q) {
      const i = readIssue(tableAt(q, 0));
      return i !== null && caseOf(i) === c && entryOk(q, allotLines(i));
    },
  };
}

export const entryCaseTemplates = [
  caseEntryTemplate('A21.entry-case-par-par', 1, 'easy'),
  caseEntryTemplate('A21.entry-case-discount-par', 2, 'easy'),
  caseEntryTemplate('A21.entry-case-premium-par', 3, 'easy'),
  caseEntryTemplate('A21.entry-case-par-premium', 4, 'medium'),
  caseEntryTemplate('A21.entry-case-discount-premium', 5, 'complex'),
  caseEntryTemplate('A21.entry-case-premium-premium', 6, 'medium'),
];

// ---------------------------------------------------------------- c4: allotment money in instalments

export const entryInstalmentTemplate: Template<EntryQuestion> = {
  ...meta('A21.entry-instalment-allotment', 'c4', 'entry', 'medium', 3),
  generate(rng) {
    const face = pickFace(rng);
    const issue = rng.bool() ? atDiscount(rng) : atPremium(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue, redeem: PAR };
    const app = (face * rng.pick([30, 40, 50])) / 100;
    const allot = priceOf(face, issue) - app;
    const deb = debenturesAc(i.rate);
    const g = i.n * gap(face, issue);
    const cap = i.n * (face - app);
    const due = i.n * allot;
    const discounted = issue.kind === 'discount';
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} issued debentures on the terms below, payable ${rupees(app)} on application and ${rupees(allot)} on allotment. The application money has been transferred to the Debentures Account. Pass the journal entry for the allotment money falling due.`, [factsTable(factRows(i))]),
      conventions: [SUBSCRIBED, discounted ? DISCOUNT_RULE : 'The premium on issue is payable with the allotment money and is credited to the Securities Premium Account.', WHOLE],
      hints: ['Debit the Allotment Account with what is now due.', 'By now the Debentures Account must reach full face value.'],
      working: [
        { title: 'Due on allotment', text: `${grouped(i.n)} × ${rupees(allot)} = ${rupees(due)}` },
        { title: 'Still to credit to debentures', text: `${grouped(i.n)} × (${rupees(face)} - ${rupees(app)}) = ${rupees(cap)}` },
        { title: discounted ? 'Discount' : 'Premium', text: `${grouped(i.n)} × ${rupees(gap(face, issue))} = ${rupees(g)}` },
      ],
      explanation: discounted
        ? `The holders owe ${rupees(due)}, but the debentures must be credited up to face value, so the gap of ${rupees(g)} is debited as discount.`
        : `The ${rupees(due)} due is split between the debentures, ${rupees(cap)}, and the premium, ${rupees(g)}.`,
      answer: discounted ? [dr(AC.allot, due), dr(AC.discount, g), cr(deb, cap)] : [dr(AC.allot, due), cr(deb, cap), cr(AC.premium, g)],
      narration: 'Being allotment money due.',
      distractors: [AC.bank, AC.app, AC.discount, AC.premium, AC.loss],
      errors: [
        err([dr(AC.allot, due), cr(deb, due)], discounted ? 'Left out the discount.' : 'Credited the premium to the debentures.', 'The Debentures Account ends at face value, no more and no less.', true),
        err([dr(AC.bank, due), cr(AC.allot, due)], 'Recorded the receipt instead of the amount falling due.', 'The question asks for the money falling due; the receipt is a separate entry.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(tableAt(q, 0));
    const m = /payable (₹ [\d,]+) on application and (₹ [\d,]+) on allotment/.exec(q.prompt.text);
    if (i === null || i.issue.kind === 'par' || !m) return false;
    const app = readAmount(m[1]);
    const allot = readAmount(m[2]);
    const g = i.n * ((i.face * i.issue.pct) / 100);
    const deb = debenturesAc(i.rate);
    if (!near(app + allot, priceOf(i.face, i.issue))) return false;
    return entryOk(q, i.issue.kind === 'discount' ? [dr(AC.allot, i.n * allot), dr(AC.discount, g), cr(deb, i.n * (i.face - app))] : [dr(AC.allot, i.n * allot), cr(deb, i.n * (i.face - app)), cr(AC.premium, g)]);
  },
};

// ---------------------------------------------------------------- c6: collateral security

export const entryCollateralTemplate: Template<EntryQuestion> = {
  ...meta('A21.entry-collateral', 'c6', 'entry', 'medium', 2),
  generate(rng) {
    const rate = pickRate(rng);
    const loan = 100000 * rng.int(5, 40);
    const nominal = loan + 100000 * rng.int(1, 10);
    const deb = debenturesAc(rate);
    const repaid = rng.bool();
    const answer = repaid ? [dr(deb, nominal), cr(AC.suspense, nominal)] : [dr(AC.suspense, nominal), cr(deb, nominal)];
    const reversed = repaid ? [dr(AC.suspense, nominal), cr(deb, nominal)] : [dr(deb, nominal), cr(AC.suspense, nominal)];
    return entryBody(rng, {
      prompt: rich(
        repaid
          ? `${pickCompany(rng)} had taken a bank loan of ${rupees(loan)} and lodged ${rate}% debentures of nominal value ${rupees(nominal)} with the bank as collateral security. The loan is now repaid and the debentures come back. Pass the entry to cancel them.`
          : `${pickCompany(rng)} takes a bank loan of ${rupees(loan)} and lodges ${rate}% debentures of nominal value ${rupees(nominal)} with the bank as collateral security. Pass the entry for the issue of these debentures.`,
      ),
      conventions: [METHOD_TWO, WHOLE],
      hints: ['No money comes in for collateral debentures.', repaid ? 'Cancelling simply reverses the entry made at issue.' : 'Debit a suspense account with the nominal value.'],
      working: [{ title: 'Amount', text: `The nominal value of the debentures, ${rupees(nominal)}, not the loan.` }],
      explanation: repaid
        ? 'When the loan is repaid the debentures are released, so the entry made at issue is reversed.'
        : 'The debentures bring in no cash of their own: the Debentures Suspense Account shows them on the assets side against the liability.',
      answer,
      narration: repaid ? 'Being collateral debentures cancelled on repayment of the loan.' : 'Being debentures issued as collateral security.',
      distractors: [AC.bank, AC.loan, AC.discount],
      errors: [
        err(reversed, repaid ? 'Repeated the entry made at issue.' : 'Reversed the debit and the credit.', repaid ? 'Cancelling reverses that entry.' : 'The debentures are the credit, and the suspense account the debit.', true),
        err(repaid ? [dr(deb, loan), cr(AC.suspense, loan)] : [dr(AC.suspense, loan), cr(deb, loan)], 'Used the amount of the loan.', 'The entry is for the nominal value of the debentures.'),
        err(repaid ? [dr(AC.loan, loan), cr(AC.bank, loan)] : [dr(AC.bank, nominal), cr(deb, nominal)], repaid ? 'Recorded the repayment of the loan instead.' : 'Debited the bank.', repaid ? 'The question asks for the cancellation of the debentures.' : 'Collateral debentures bring in no cash.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const rate = Number(/(\d+)% debentures/.exec(t)?.[1]);
    const nominal = readAmount(/nominal value (₹ [\d,]+)/.exec(t)?.[1]);
    const loan = readAmount(/loan of (₹ [\d,]+)/.exec(t)?.[1]);
    if (!(nominal > loan)) return false;
    const deb = debenturesAc(rate);
    return entryOk(q, /cancel them/.test(t) ? [dr(deb, nominal), cr(AC.suspense, nominal)] : [dr(AC.suspense, nominal), cr(deb, nominal)]);
  },
};

// ---------------------------------------------------------------- c7: vendors

export const entryVendorTemplate: Template<EntryQuestion> = {
  ...meta('A21.entry-vendor', 'c7', 'entry', 'medium', 3),
  generate(rng) {
    const face = rng.pick([100, 100, 1000]);
    const issue = rng.pick<Price>([PAR, atPremium(rng), atDiscount(rng)]);
    const n = (face === 100 ? 500 : 100) * rng.int(2, 30);
    const rate = pickRate(rng);
    const pc = n * priceOf(face, issue);
    const vendor = pickVendor(rng);
    const asset = pickAsset(rng);
    const vendorAc = `${vendor} A/c`;
    const deb = debenturesAc(rate);
    const g = n * gap(face, issue);
    const answer = compact([dr(vendorAc, pc), dr(AC.discount, issue.kind === 'discount' ? g : 0), cr(deb, n * face), cr(AC.premium, issue.kind === 'premium' ? g : 0)]);
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} bought assets from ${vendor} for ${rupees(pc)}, debiting ${asset} and crediting ${vendorAc}. It settles the whole amount by issuing ${rate}% debentures of ${rupees(face)} each on the terms below. Pass the journal entry for the issue of the debentures.`, [
        factsTable([
          ['Purchase consideration', rupees(pc)],
          ['Face value of each debenture', rupees(face)],
          ['Issued', priceCell(issue)],
        ]),
      ]),
      conventions: [DISCOUNT_RULE, 'A premium on issue is credited to the Securities Premium Account.', WHOLE],
      hints: ['Number of debentures = amount owed ÷ issue price.', 'The vendor’s account is debited with the amount settled.'],
      working: [
        { title: 'Debentures issued', text: `${rupees(pc)} ÷ ${rupees(priceOf(face, issue))} = ${grouped(n)}` },
        { title: 'Nominal value', text: `${grouped(n)} × ${rupees(face)} = ${rupees(n * face)}` },
      ],
      explanation: `${grouped(n)} debentures settle the debt of ${rupees(pc)}: the vendor’s account is closed and the Debentures Account takes face value, ${rupees(n * face)}. No cash passes.`,
      answer,
      narration: `Being ${debentures(n)} issued to the vendor.`,
      distractors: [AC.bank, asset, AC.discount, AC.premium],
      errors: [
        err(issue.kind === 'par' ? [dr(asset, pc), cr(deb, pc)] : [dr(vendorAc, pc), cr(deb, pc)], issue.kind === 'par' ? 'Debited the asset again.' : 'Credited the debentures with the amount owed.', issue.kind === 'par' ? 'The asset was recorded on purchase; this entry settles the vendor.' : 'The Debentures Account takes face value only.', true),
        err([dr(AC.bank, pc), cr(deb, pc)], 'Debited the bank.', 'No cash comes in; the debentures settle a debt.'),
      ],
    });
  },
  verify(q) {
    const f = tableAt(q, 0);
    const pc = factOf(f, 'Purchase consideration');
    const face = factOf(f, 'Face value');
    const issue = readPrice(factText(f, 'Issued'));
    const rate = Number(/(\d+)% debentures/.exec(q.prompt.text)?.[1]);
    const vendorAc = /crediting (.+? A\/c)\./.exec(q.prompt.text)?.[1] ?? '';
    if (issue === null) return false;
    const sign = issue.kind === 'premium' ? 1 : issue.kind === 'discount' ? -1 : 0;
    const n = (pc * 100) / (face * (100 + sign * issue.pct));
    const diff = pc - n * face;
    return entryOk(q, compact([dr(vendorAc, pc), dr(AC.discount, diff < 0 ? -diff : 0), cr(debenturesAc(rate), n * face), cr(AC.premium, diff > 0 ? diff : 0)]));
  },
};

// ---------------------------------------------------------------- c8: writing off

export const entryWriteOffTemplate: Template<EntryQuestion> = {
  ...meta('A21.entry-writeoff', 'c8', 'entry', 'easy', 2),
  generate(rng) {
    const face = pickFace(rng);
    const life = rng.pick([3, 4, 5]);
    const n = pickCount(rng, face, 12, 8);
    const issue = atDiscount(rng);
    const total = n * gap(face, issue);
    const yearly = total / life;
    return entryBody(rng, {
      prompt: rich(`${pickCompany(rng)} issued ${debentures(n)} of ${rupees(face)} each at a discount of ${issue.pct}%, all redeemable together after ${life} years. Pass the journal entry for the discount written off at the end of the first year.`),
      conventions: ['The discount is written off in equal amounts over the life of the debentures, by charging the Profit and Loss Account.', WHOLE],
      hints: ['Work the total discount, then one year’s share.', 'The write-off is a charge against profit.'],
      working: [
        { title: 'Total discount', text: `${grouped(n)} × ${rupees(gap(face, issue))} = ${rupees(total)}` },
        { title: 'One year', text: `${rupees(total)} ÷ ${life} = ${rupees(yearly)}` },
      ],
      explanation: `${rupees(yearly)} of the discount is charged to the Profit and Loss Account and the rest stays in the discount account for later years.`,
      answer: [dr(AC.pl, yearly), cr(AC.discount, yearly)],
      narration: 'Being discount on issue of debentures written off.',
      distractors: [AC.bank, AC.interest, AC.loss],
      errors: [
        err([dr(AC.pl, total), cr(AC.discount, total)], 'Wrote the whole discount off in the first year.', 'It is spread over the life of the debentures.', true),
        err([dr(AC.discount, yearly), cr(AC.pl, yearly)], 'Reversed the entry.', 'The discount account has a debit balance, so writing it off credits it.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const n = readAmount(/issued ([\d,]+) debentures/.exec(t)?.[1]);
    const face = readAmount(/of (₹ [\d,]+) each/.exec(t)?.[1]);
    const pct = Number(/discount of (\d+)%/.exec(t)?.[1]);
    const life = Number(/after (\d) years/.exec(t)?.[1]);
    const yearly = (n * face * pct) / (100 * life);
    return entryOk(q, [dr(AC.pl, yearly), cr(AC.discount, yearly)]);
  },
};

// ---------------------------------------------------------------- c9: interest

export const entryInterestPaidTemplate: Template<EntryQuestion> = {
  ...meta('A21.entry-interest-paid', 'c9', 'entry', 'medium', 3),
  generate(rng) {
    const face = pickFace(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue: PAR, redeem: PAR };
    const gross = (i.n * face * i.rate) / 100;
    const tds = (gross * TDS_PCT) / 100;
    return entryBody(rng, {
      prompt: rich(`The Debenture Holders Account of ${pickCompany(rng)} has been credited with a full year’s interest on the debentures below. Pass the journal entry for paying the holders and deducting the tax.`, [factsTable(factRows(i))]),
      conventions: [ON_FACE, TDS_RULE, BY_BANK, WHOLE],
      hints: ['Close the Debenture Holders Account with the full interest.', 'Part of it goes to the bank and part is owed to the tax authorities.'],
      working: [
        { title: 'Interest', text: `${rupees(i.n * face)} × ${i.rate}% = ${rupees(gross)}` },
        { title: 'Tax deducted', text: `${TDS_PCT}% of ${rupees(gross)} = ${rupees(tds)}` },
        { title: 'Paid to holders', text: `${rupees(gross)} - ${rupees(tds)} = ${rupees(gross - tds)}` },
      ],
      explanation: `The holders’ account is cleared with ${rupees(gross)}: ${rupees(gross - tds)} goes to them and ${rupees(tds)} stays in TDS Payable until it is remitted.`,
      answer: [dr(AC.holders, gross), cr(AC.tds, tds), cr(AC.bank, gross - tds)],
      narration: 'Being interest paid after deducting tax at source.',
      distractors: [AC.interest, AC.pl],
      errors: [
        err([dr(AC.holders, gross), cr(AC.bank, gross)], 'Paid the holders in full.', 'The company must deduct the tax and pay holders the net amount.', true),
        err([dr(AC.interest, gross), cr(AC.tds, tds), cr(AC.bank, gross - tds)], 'Debited the interest account again.', 'The interest has already been debited; this entry clears the holders’ account.'),
        err([dr(AC.holders, gross - tds), cr(AC.bank, gross - tds)], 'Left the tax in the holders’ account.', 'The tax deducted moves to TDS Payable.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(tableAt(q, 0));
    if (i === null) return false;
    const gross = (i.n * i.face * i.rate) / 100;
    const net = (gross * (100 - TDS_PCT)) / 100;
    return entryOk(q, [dr(AC.holders, gross), cr(AC.tds, gross - net), cr(AC.bank, net)]);
  },
};

// ---------------------------------------------------------------- sets

function setItems(id: string, seed: number, conceptId: string, difficulty: Difficulty, rng: Rng, parts: { text: string; conventions: string[]; explanation: string; answer: EntryLine[]; narration: string; distractors: string[]; errors: CommonError<EntryLine[]>[]; marks: number }[]): EntryQuestion[] | null {
  const out: EntryQuestion[] = [];
  for (const [k, p] of parts.entries()) {
    const { text, marks, ...rest } = p;
    const body = entryBody(rng, { ...rest, prompt: rich(text), hints: [], working: [] });
    if (body === null) return null;
    out.push({ id: `gen:${id}:1:${seed}#${k + 1}`, templateId: id, topicId: 'A21', conceptId, kind: 'entry', difficulty, marks, ...body });
  }
  return out;
}

const SET_CASES_ID = 'A21.set-six-cases';
const SERIES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const CASES: CaseId[] = [1, 2, 3, 4, 5, 6];

export const setSixCasesTemplate: Template<SetQuestion> = {
  ...meta(SET_CASES_ID, 'c5', 'set', 'complex', 15),
  generate(rng, ctx) {
    const company = pickCompany(rng);
    const face = 100;
    const rate = pickRate(rng);
    const drawn = rng.shuffle(CASES);
    const issues: Issue[] = drawn.map((c) => ({ n: pickCount(rng, face, 1, 20), face, rate, ...drawCase(rng, c) }));
    const items = setItems(
      SET_CASES_ID,
      ctx.seed,
      'c5',
      'complex',
      rng,
      issues.map((i, k) => ({
        text: `(${String.fromCharCode(97 + k)}) Series ${SERIES[k]}: pass the entry on allotment.`,
        conventions: [WHOLE],
        explanation: HOW[caseOf(i)],
        answer: allotLines(i),
        narration: `Being allotment of Series ${SERIES[k]}.`,
        distractors: [AC.bank, AC.capital, AC.capRes, AC.premium, AC.discount, AC.loss, AC.redeem],
        errors: caseErrors(i),
        marks: caseOf(i) >= 4 ? 3 : 2,
      })),
    );
    if (items === null) return null;
    return {
      prompt: rich(`${company} issued six series of ${rate}% debentures of ${rupees(face)} each on the terms below, the whole price being payable on application. Each series was fully subscribed. Pass the entry on allotment for each series, closing the Debenture Application Account.`, [
        table(['Series', 'Debentures', 'Issued', 'Redeemable'], issues.map((i, k) => [SERIES[k] ?? '', grouped(i.n), priceCell(i.issue), priceCell(i.redeem)]), 'Six series'),
      ]),
      conventions: [SUBSCRIBED, FULL_ON_APPLICATION, DISCOUNT_RULE, LOSS_RULE, 'A premium on issue is credited to the Securities Premium Account.', WHOLE],
      hints: ['Credit debentures at face value in every series.', 'Look at the issue terms and the redemption terms one at a time.', 'A discount on redemption needs no entry at issue.'],
      working: issues.map((i, k) => ({ title: `Series ${SERIES[k]}`, text: allotLines(i).map((l) => `${l.side === 'dr' ? 'Dr' : 'Cr'} ${l.account} ${rupees(l.amount)}`).join('; ') })),
      explanation: 'Every series credits the debentures at face value. Issue terms decide the discount or the Securities Premium credit; a premium payable on redemption is provided for at once as a loss; a discount on redemption is not recorded at issue.',
      items,
    };
  },
  verify(q) {
    const rate = Number(/six series of (\d+)% debentures/.exec(q.prompt.text)?.[1]);
    const face = readAmount(/of (₹ [\d,]+) each/.exec(q.prompt.text)?.[1]);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (rows.length !== 6 || q.items.length !== 6) return false;
    const seen = new Set<CaseId>();
    const ok = rows.every((r, k) => {
      const issue = readPrice(r[2]);
      const redeem = readPrice(r[3]);
      const item = q.items[k];
      if (issue === null || redeem === null || item?.kind !== 'entry') return false;
      const i: Issue = { n: readAmount(r[1]), face, rate, issue, redeem };
      seen.add(caseOf(i));
      return entryOk(item, allotLines(i));
    });
    return ok && seen.size === 6 && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

const SET_YEAR_ID = 'A21.set-first-year';

export const setFirstYearTemplate: Template<SetQuestion> = {
  ...meta(SET_YEAR_ID, 'c9', 'set', 'complex', 12),
  generate(rng, ctx) {
    const company = pickCompany(rng);
    const face = pickFace(rng);
    const y = pickYear(rng);
    const life = rng.pick([3, 4, 5]);
    const i: Issue = { n: pickCount(rng, face, 12, 8), face, rate: pickRate(rng), issue: atDiscount(rng), redeem: atPremium(rng) };
    const deb = debenturesAc(i.rate);
    const cash = i.n * priceOf(face, i.issue);
    const rp = i.n * gap(face, i.redeem);
    const loss = i.n * gap(face, i.issue) + rp;
    const half = (i.n * face * i.rate) / 200;
    const tds = (half * TDS_PCT) / 100;
    const share = loss / life;
    const items = setItems(SET_YEAR_ID, ctx.seed, 'c9', 'complex', rng, [
      {
        text: `(a) 1 April ${y}: record the issue in one entry, from the bank.`,
        conventions: [COMBINED_RULE],
        explanation: `The bank gets ${rupees(cash)}, the debentures take ${rupees(i.n * face)} and ${rupees(rp)} is owed on redemption; the difference of ${rupees(loss)} is the loss on issue.`,
        answer: [dr(AC.bank, cash), dr(AC.loss, loss), cr(deb, i.n * face), cr(AC.redeem, rp)],
        narration: 'Being debentures issued at a discount, redeemable at a premium.',
        distractors: [AC.discount, AC.premium],
        errors: [err([dr(AC.bank, cash), dr(AC.loss, i.n * face - cash), cr(deb, i.n * face)], 'Left out the redemption premium.', 'The premium payable is provided for at issue.', true)],
        marks: 3,
      },
      {
        text: `(b) 30 September ${y}: record the half-year’s interest falling due.`,
        conventions: [GROSS_RULE, ON_FACE],
        explanation: `${rupees(i.n * face)} × ${i.rate}% × 6/12 = ${rupees(half)}, in full, before any tax.`,
        answer: [dr(AC.interest, half), cr(AC.holders, half)],
        narration: 'Being interest due for the half-year.',
        distractors: [AC.bank],
        errors: [err([dr(AC.interest, half * 2), cr(AC.holders, half * 2)], 'Took a full year’s interest.', 'The interest date covers six months.', true)],
        marks: 2,
      },
      {
        text: `(c) 30 September ${y}: record the payment to the holders.`,
        conventions: [TDS_RULE],
        explanation: `${rupees(tds)} is held back as tax and ${rupees(half - tds)} is paid.`,
        answer: [dr(AC.holders, half), cr(AC.tds, tds), cr(AC.bank, half - tds)],
        narration: 'Being interest paid after deducting tax.',
        distractors: [AC.interest],
        errors: [err([dr(AC.holders, half), cr(AC.bank, half)], 'Paid the holders in full.', 'The tax must be deducted and held for the authorities.', true)],
        marks: 2,
      },
      {
        text: '(d) Record the remittance of that tax to the authorities.',
        conventions: [BY_BANK],
        explanation: `The ${rupees(tds)} held in TDS Payable is paid over.`,
        answer: [dr(AC.tds, tds), cr(AC.bank, tds)],
        narration: 'Being tax deducted at source remitted.',
        distractors: [AC.holders],
        errors: [err([dr(AC.holders, tds), cr(AC.bank, tds)], 'Debited the holders’ account.', 'That account was cleared when the holders were paid.', true)],
        marks: 1,
      },
      {
        text: `(e) 31 March ${y + 1}: transfer the year’s interest of two half-years to the Profit and Loss Account.`,
        conventions: [WHOLE],
        explanation: `Two half-years come to ${rupees(half * 2)}.`,
        answer: [dr(AC.pl, half * 2), cr(AC.interest, half * 2)],
        narration: 'Being interest for the year transferred.',
        distractors: [AC.holders],
        errors: [err([dr(AC.pl, 2 * (half - tds)), cr(AC.interest, 2 * (half - tds))], 'Transferred only the net interest.', 'The expense is the full interest; the tax deducted is part of what is paid for the loan.', true)],
        marks: 2,
      },
      {
        text: `(f) 31 March ${y + 1}: write off the year’s share of the loss on issue.`,
        conventions: ['The loss is written off in equal amounts over the life of the debentures.'],
        explanation: `${rupees(loss)} ÷ ${life} = ${rupees(share)}.`,
        answer: [dr(AC.pl, share), cr(AC.loss, share)],
        narration: 'Being loss on issue written off.',
        distractors: [AC.redeem],
        errors: [err([dr(AC.pl, loss), cr(AC.loss, loss)], 'Wrote off the whole loss.', 'It is spread over the life of the debentures.', true)],
        marks: 2,
      },
    ]);
    if (items === null) return null;
    return {
      prompt: rich(`On 1 April ${y}, ${company} issued debentures on the terms below for cash, all redeemable together after ${life} years. Interest is payable on 30 September and 31 March. Journalise each part below; the 31 March interest follows the same pattern as the first half-year.`, [factsTable(factRows(i))]),
      conventions: [COMBINED_RULE, ON_FACE, GROSS_RULE, TDS_RULE, 'The loss is written off in equal amounts over the life of the debentures.', BY_BANK, WHOLE],
      hints: ['Start with what the bank receives and what will be repaid.', 'Interest falls due in full, then is split between the holders and the tax authorities.', 'Two amounts reach the Profit and Loss Account at the year-end.'],
      working: [
        { title: 'Loss on issue', text: `${rupees(i.n * face - cash)} discount + ${rupees(rp)} redemption premium = ${rupees(loss)}` },
        { title: 'Half-year interest', text: `${rupees(half)}, tax ${rupees(tds)}` },
        { title: 'Yearly write-off', text: `${rupees(loss)} ÷ ${life} = ${rupees(share)}` },
      ],
      explanation: `The first year bears ${rupees(half * 2)} of interest and ${rupees(share)} of the loss on issue; the balance of the loss, ${rupees(loss - share)}, is carried forward.`,
      items,
    };
  },
  verify(q) {
    const i = readIssue(tableAt(q, 0));
    const life = Number(/after (\d) years/.exec(q.prompt.text)?.[1]);
    if (i === null || q.items.length !== 6) return false;
    const base = i.n * i.face;
    const deb = debenturesAc(i.rate);
    const rp = (base * i.redeem.pct) / 100;
    const cash = base - (base * i.issue.pct) / 100;
    const loss = base + rp - cash;
    const half = (base * i.rate) / 200;
    const tds = half / 10;
    const want = [
      [dr(AC.bank, cash), dr(AC.loss, loss), cr(deb, base), cr(AC.redeem, rp)],
      [dr(AC.interest, half), cr(AC.holders, half)],
      [dr(AC.holders, half), cr(AC.tds, tds), cr(AC.bank, half - tds)],
      [dr(AC.tds, tds), cr(AC.bank, tds)],
      [dr(AC.pl, 2 * half), cr(AC.interest, 2 * half)],
      [dr(AC.pl, loss / life), cr(AC.loss, loss / life)],
    ];
    return q.items.every((it, k) => it.kind === 'entry' && entryOk(it, want[k] ?? [])) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

export const entryTemplates: Template[] = [
  ...entryCaseTemplates,
  entryInstalmentTemplate,
  entryCollateralTemplate,
  entryVendorTemplate,
  entryWriteOffTemplate,
  entryInterestPaidTemplate,
  setSixCasesTemplate,
  setFirstYearTemplate,
];
