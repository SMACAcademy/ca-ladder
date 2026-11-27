/**
 * A23 entry templates and the redemption set: fresh issue, amount due on redemption, the transfer to
 * Capital Redemption Reserve, the final call, forfeiture of preference shares and sale of investments.
 */
import type { EntryQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { entryBody } from '../shared/accountsBody';
import {
  AC,
  BY_BANK,
  CRR_ORDER,
  NO_APPLICATION,
  PREMIUM_PL,
  PROCEEDS,
  S133,
  WHOLE,
  atWords,
  buildParts,
  compact,
  cr,
  crrLines,
  details,
  dr,
  entryOk,
  err,
  factsTable,
  freshCapital,
  freshCash,
  freshWords,
  grouped,
  meta,
  nominalOf,
  payableOf,
  pickCompany,
  pickFresh,
  pickPref,
  prefRows,
  prefWords,
  premiumOf,
  readPref,
  rupees,
  shares,
  sumOf,
} from './A23.shared';

// ---------------------------------------------------------------- c3: fresh issue

export const entryFreshIssueTemplate: Template<EntryQuestion> = {
  ...meta('A23.entry-fresh-issue', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 10));
    const capital = freshCapital(f);
    const premium = f.n * f.premium;
    return entryBody(rng, {
      prompt: rich(`To redeem preference shares, ${company} issues the shares below, payable in full. Pass the entry for the issue.`, [
        factsTable([['Equity shares issued', grouped(f.n)], ['Face value per share', rupees(f.face)], ['Premium per share', rupees(f.premium)]]),
      ]),
      conventions: [BY_BANK, NO_APPLICATION, WHOLE],
      hints: ['The bank receives the whole issue price.', 'Share capital stands at face value.'],
      working: [
        { title: 'Cash', text: `${grouped(f.n)} × ${rupees(f.face + f.premium)} = ${rupees(capital + premium)}` },
        { title: 'Share capital', text: `${grouped(f.n)} × ${rupees(f.face)} = ${rupees(capital)}` },
        { title: 'Premium', text: `${grouped(f.n)} × ${rupees(f.premium)} = ${rupees(premium)}` },
      ],
      explanation: `The bank receives ${rupees(capital + premium)}; ${rupees(capital)} goes to share capital and the premium of ${rupees(premium)} to the Securities Premium Account.`,
      answer: [dr(AC.bank, capital + premium), cr(AC.equity, capital), cr(AC.secPrem, premium)],
      narration: `Being ${freshWords(f)} issued for the redemption of preference shares.`,
      distractors: [AC.pref, AC.crr, AC.holders],
      errors: [
        err([dr(AC.bank, capital + premium), cr(AC.equity, capital + premium)], 'Credited share capital with the premium as well.', 'Share capital is kept at face value; the premium has its own account.', true),
        err([dr(AC.bank, capital + premium), cr(AC.equity, capital), cr(AC.crr, premium)], 'Credited the premium to Capital Redemption Reserve.', 'A premium on issue goes to the Securities Premium Account.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const n = f('Equity shares issued');
    const face = f('Face value per share');
    const per = f('Premium per share');
    return entryOk(q, [dr(AC.bank, n * (face + per)), cr(AC.equity, n * face), cr(AC.secPrem, n * per)]);
  },
};

// ---------------------------------------------------------------- c6: amount due

export const entryRedeemPremiumTemplate: Template<EntryQuestion> = {
  ...meta('A23.entry-redeem-premium', 'c6', 'entry', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const nominal = nominalOf(p);
    const premium = premiumOf(p);
    return entryBody(rng, {
      prompt: rich(`${company} redeems its ${prefWords(p)}, ${atWords(p)}. Pass the entry that makes the amount due to the preference shareholders. Do not record the payment.`, [factsTable(prefRows(p))]),
      conventions: [S133, WHOLE],
      hints: ['Close the share capital at nominal value.', 'The premium has its own account until it is written off.', 'The holders are credited with the total due.'],
      working: [
        { title: 'Share capital', text: rupees(nominal) },
        { title: 'Premium', text: `${p.pct}% of ${rupees(nominal)} = ${rupees(premium)}` },
        { title: 'Due to holders', text: rupees(nominal + premium) },
      ],
      explanation: `Share capital of ${rupees(nominal)} is closed, the premium of ${rupees(premium)} is debited to its own account, and the holders are credited with ${rupees(nominal + premium)}.`,
      answer: [dr(AC.pref, nominal), dr(AC.redPrem, premium), cr(AC.holders, nominal + premium)],
      narration: 'Being the amount due on redemption transferred to the Preference Shareholders Account.',
      distractors: [AC.bank, AC.crr, AC.pl],
      errors: [
        err([dr(AC.pref, nominal + premium), cr(AC.holders, nominal + premium)], 'Debited share capital with the premium as well.', 'Only the nominal value stands in share capital.', true),
        err([dr(AC.pref, nominal), cr(AC.holders, nominal)], 'Left out the premium.', 'The holders are owed the premium too.'),
        err([dr(AC.pref, nominal), dr(AC.redPrem, premium), cr(AC.bank, nominal + premium)], 'Credited the bank at once.', 'This entry makes the amount due; payment is a separate entry.'),
      ],
    });
  },
  verify(q) {
    const { nominal, premium } = readPref(details(q));
    return entryOk(q, [dr(AC.pref, nominal), dr(AC.redPrem, premium), cr(AC.holders, nominal + premium)]);
  },
};

// ---------------------------------------------------------------- c4: transfer to CRR

export const entryCrrTransferTemplate: Template<EntryQuestion> = {
  ...meta('A23.entry-crr-transfer', 'c4', 'entry', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng, 'none');
    const f = pickFresh(rng, p, rng.int(2, 6), 'none');
    const nominal = nominalOf(p);
    const proceeds = freshCapital(f);
    const crr = nominal - proceeds;
    const gen = rng.step(10000, crr - 10000, 10000);
    const pl = crr - gen + proceeds + rng.step(10000, 60000, 10000);
    const sp = rng.step(20000, 90000, 10000);
    const cap = rng.step(10000, 50000, 5000);
    return entryBody(rng, {
      prompt: rich(`${company} redeems preference shares at par, partly by a fresh issue of equity shares at par and partly out of profits. Pass the entry for the transfer to Capital Redemption Reserve.`, [
        factsTable([
          ['Nominal value redeemed', rupees(nominal)],
          ['Proceeds of the fresh issue', rupees(proceeds)],
          ['General Reserve', rupees(gen)],
          ['Profit and Loss Account (credit)', rupees(pl)],
          ['Securities Premium Account', rupees(sp)],
          ['Capital Reserve', rupees(cap)],
        ]),
      ]),
      conventions: [PROCEEDS, CRR_ORDER, WHOLE],
      hints: ['Transfer = nominal value less proceeds.', 'Only divisible profits can be debited.', 'Use General Reserve up first, then Profit and Loss.'],
      working: [
        { title: 'Transfer', text: `${rupees(nominal)} - ${rupees(proceeds)} = ${rupees(crr)}` },
        { title: 'From General Reserve', text: rupees(gen) },
        { title: 'From Profit and Loss', text: `${rupees(crr)} - ${rupees(gen)} = ${rupees(crr - gen)}` },
      ],
      explanation: `The reserve must take ${rupees(crr)}: ${rupees(gen)} from General Reserve and ${rupees(crr - gen)} from the Profit and Loss Account. Securities premium and capital reserve are not divisible profits.`,
      answer: crrLines(crr, gen),
      narration: 'Being the amount transferred to Capital Redemption Reserve as required by the Act.',
      distractors: [AC.secPrem, AC.capRes, AC.pref],
      errors: [
        err(crrLines(nominal, gen), 'Transferred the whole nominal value.', 'The proceeds of the fresh issue reduce the transfer.', true),
        ...(sp < crr - gen ? [err([dr(AC.genRes, gen), dr(AC.secPrem, sp), dr(AC.pl, crr - gen - sp), cr(AC.crr, crr)], 'Used the Securities Premium Account.', 'Securities premium is not divisible profit.')] : []),
        ...(cap < crr - gen ? [err([dr(AC.genRes, gen), dr(AC.capRes, cap), dr(AC.pl, crr - gen - cap), cr(AC.crr, crr)], 'Used the Capital Reserve.', 'Capital reserve is not divisible profit.')] : []),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const crr = f('Nominal value redeemed') - f('Proceeds of the fresh issue');
    const gen = f('General Reserve');
    return gen < crr && crr - gen <= f('Profit and Loss') && entryOk(q, [dr(AC.genRes, gen), dr(AC.pl, crr - gen), cr(AC.crr, crr)]);
  },
};

// ---------------------------------------------------------------- c7: sale of investments

export const entrySaleInvestmentsTemplate: Template<EntryQuestion> = {
  ...meta('A23.entry-sale-investments', 'c7', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const book = rng.step(40000, 200000, 5000);
    const diff = rng.step(2000, 15000, 1000) * (rng.bool() ? 1 : -1);
    const sale = book + diff;
    const gain = Math.max(diff, 0);
    const loss = Math.max(-diff, 0);
    return entryBody(rng, {
      prompt: rich(`To find cash for redeeming preference shares, ${company} sells all its investments. Pass the entry for the sale.`, [
        factsTable([['Book value of investments', rupees(book)], ['Sale price', rupees(sale)]]),
      ]),
      conventions: [BY_BANK, 'Any gain or loss on sale goes to the Profit and Loss Account.', WHOLE],
      hints: ['The bank is debited with the cash actually received.', 'The Investments Account is closed at book value.', 'The difference goes to Profit and Loss.'],
      working: [
        { title: 'Compare', text: `Sale price ${rupees(sale)} against book value ${rupees(book)}` },
        { title: diff > 0 ? 'Gain' : 'Loss', text: rupees(Math.abs(diff)) },
      ],
      explanation: `The bank is debited with ${rupees(sale)}, investments are credited with ${rupees(book)}, and the ${diff > 0 ? 'gain' : 'loss'} of ${rupees(Math.abs(diff))} goes to the Profit and Loss Account.`,
      answer: compact([dr(AC.bank, sale), dr(AC.pl, loss), cr(AC.invest, book), cr(AC.pl, gain)]),
      narration: 'Being investments sold to provide funds for the redemption.',
      distractors: [AC.capRes, AC.crr, AC.secPrem],
      errors: [
        err([dr(AC.bank, sale), cr(AC.invest, sale)], 'Closed the Investments Account at the sale price.', 'The account stands at book value, so the difference must be taken out.', true),
        err([dr(AC.bank, book), cr(AC.invest, book)], 'Recorded the cash at book value.', 'The bank receives the sale price.'),
        err(compact([dr(AC.bank, sale), dr(AC.capRes, loss), cr(AC.invest, book), cr(AC.capRes, gain)]), 'Took the difference to Capital Reserve.', 'The convention sends the gain or loss to the Profit and Loss Account.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const book = f('Book value');
    const sale = f('Sale price');
    return entryOk(q, compact([dr(AC.bank, sale), dr(AC.pl, Math.max(book - sale, 0)), cr(AC.invest, book), cr(AC.pl, Math.max(sale - book, 0))]));
  },
};

// ---------------------------------------------------------------- c8: partly paid shares

export const entryFinalCallTemplate: Template<EntryQuestion> = {
  ...meta('A23.entry-final-call', 'c8', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const n = 1000 * rng.int(3, 12);
    const paid = rng.pick([60, 70, 75, 80, 90]);
    const call = 100 - paid;
    return entryBody(rng, {
      prompt: rich(`${company} has decided to redeem its redeemable preference shares, which are partly called up. Pass the entry for making the final call that brings them up to full face value. Do not record the receipt.`, [
        factsTable([['Preference shares', grouped(n)], ['Face value per share', rupees(100)], ['Called up and paid per share', rupees(paid)]]),
      ]),
      conventions: [WHOLE],
      hints: ['How much of each share is still uncalled?', 'A call that falls due increases share capital.'],
      working: [
        { title: 'Call per share', text: `${rupees(100)} - ${rupees(paid)} = ${rupees(call)}` },
        { title: 'Call due', text: `${grouped(n)} × ${rupees(call)} = ${rupees(n * call)}` },
      ],
      explanation: `The call of ${rupees(n * call)} is debited to the final call account and credited to share capital. Only then can the shares be redeemed, because they must be fully paid.`,
      answer: [dr(AC.finalCall, n * call), cr(AC.pref, n * call)],
      narration: 'Being the final call made to bring the preference shares to full face value.',
      distractors: [AC.bank, AC.holders, AC.crr],
      errors: [
        err([dr(AC.finalCall, n * paid), cr(AC.pref, n * paid)], 'Made the call for the amount already paid.', 'The call is for the part not yet called.', true),
        err([dr(AC.finalCall, n * call), cr(AC.holders, n * call)], 'Credited the Preference Shareholders Account.', 'A call adds to share capital; it is not a sum owed to holders.'),
        err([dr(AC.finalCall, n * 100), cr(AC.pref, n * 100)], 'Called the full face value.', 'Part of the face value has already been called and paid.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const due = f('Preference shares') * (f('Face value per share') - f('Called up and paid'));
    return entryOk(q, [dr(AC.finalCall, due), cr(AC.pref, due)]);
  },
};

export const entryForfeitPreferenceTemplate: Template<EntryQuestion> = {
  ...meta('A23.entry-forfeit-preference', 'c8', 'entry', 'complex', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const k = 100 * rng.int(2, 15);
    const paid = rng.pick([60, 70, 75, 80, 90]);
    const call = 100 - paid;
    return entryBody(rng, {
      prompt: rich(`${company} made the final call on its redeemable preference shares of ${rupees(100)} each before redeeming them. The holders of ${shares(k)} did not pay in spite of notice, and the unpaid call was moved to the Calls in Arrears Account. Pass the entry forfeiting those shares.`, [
        factsTable([['Shares forfeited', grouped(k)], ['Face value per share, fully called', rupees(100)], ['Amount paid per share', rupees(paid)]]),
      ]),
      conventions: ['The amount received on the forfeited shares is credited to the Share Forfeiture Account.', WHOLE],
      hints: ['Share capital is debited with the amount called up.', 'Cancel the unpaid call.', 'The amount received goes to the Share Forfeiture Account.'],
      working: [
        { title: 'Share capital', text: `${grouped(k)} × ${rupees(100)} = ${rupees(k * 100)}` },
        { title: 'Calls in arrears', text: `${grouped(k)} × ${rupees(call)} = ${rupees(k * call)}` },
        { title: 'Forfeited', text: `${grouped(k)} × ${rupees(paid)} = ${rupees(k * paid)}` },
      ],
      explanation: `The called-up value of ${rupees(k * 100)} leaves share capital, the arrears of ${rupees(k * call)} are cancelled, and the ${rupees(k * paid)} received is held in the Share Forfeiture Account until it goes to Capital Reserve.`,
      answer: [dr(AC.pref, k * 100), cr(AC.arrears, k * call), cr(AC.forfeit, k * paid)],
      narration: `Being ${shares(k)} forfeited for non-payment of the final call.`,
      distractors: [AC.crr, AC.holders, AC.bank],
      errors: [
        err([dr(AC.pref, k * paid), cr(AC.forfeit, k * paid)], 'Debited share capital with the amount received only.', 'The whole called-up value is cancelled, and so are the arrears.', true),
        err([dr(AC.pref, k * 100), cr(AC.arrears, k * call), cr(AC.crr, k * paid)], 'Credited Capital Redemption Reserve.', 'The money received on forfeited shares is not a transfer from divisible profits.'),
        err([dr(AC.pref, k * 100), cr(AC.forfeit, k * 100)], 'Credited the whole value to Share Forfeiture.', 'The call was never received, so it is cancelled through arrears.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const k = f('Shares forfeited');
    const face = f('Face value per share');
    const paid = f('Amount paid');
    return entryOk(q, [dr(AC.pref, k * face), cr(AC.arrears, k * (face - paid)), cr(AC.forfeit, k * paid)]);
  },
};

// ---------------------------------------------------------------- the 10-mark set

const SET_ID = 'A23.set-redemption-fresh-issue';

export const setRedemptionFreshIssueTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c5', 'set', 'complex', 10),
  generate(rng, ctx) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 6));
    const nominal = nominalOf(p);
    const premium = premiumOf(p);
    const pay = payableOf(p);
    const capital = freshCapital(f);
    const cash = freshCash(f);
    const received = cash - capital;
    const crr = nominal - capital;
    const gen = rng.step(10000, crr - 10000, 10000);
    const pl = crr - gen + premium + rng.step(10000, 80000, 10000);
    const items = buildParts(rng, SET_ID, 1, ctx.seed, 'c5', 'complex', [
      {
        text: '(a) Journalise the fresh issue of equity shares.',
        conventions: [BY_BANK, NO_APPLICATION, WHOLE],
        explanation: `The bank receives ${rupees(cash)}: ${rupees(capital)} is share capital and ${rupees(received)} is securities premium.`,
        answer: [dr(AC.bank, cash), cr(AC.equity, capital), cr(AC.secPrem, received)],
        narration: 'Being equity shares issued for the redemption of preference shares.',
        distractors: [AC.crr],
        errors: [err([dr(AC.bank, cash), cr(AC.equity, cash)], 'Credited share capital with the premium as well.', 'Share capital stands at face value.', true)],
        marks: 2,
      },
      {
        text: '(b) Journalise the transfer to Capital Redemption Reserve.',
        conventions: [PROCEEDS, CRR_ORDER, WHOLE],
        explanation: `${rupees(nominal)} - ${rupees(capital)} = ${rupees(crr)} is transferred, ${rupees(gen)} from General Reserve and ${rupees(crr - gen)} from the Profit and Loss Account.`,
        answer: crrLines(crr, gen),
        narration: 'Being the amount transferred to Capital Redemption Reserve as required by the Act.',
        distractors: [AC.secPrem],
        errors: [
          err(crrLines(crr - received, gen), 'Counted the securities premium received as proceeds.', 'Only the amount credited to share capital is proceeds.', true),
          err(crrLines(nominal, gen), 'Transferred the whole nominal value.', 'The proceeds of the fresh issue reduce the transfer.'),
        ],
        marks: 2,
      },
      {
        text: '(c) Journalise the amount due to the preference shareholders on redemption.',
        conventions: [S133, WHOLE],
        explanation: `Share capital of ${rupees(nominal)} is closed and the premium of ${rupees(premium)} is debited to its own account; the holders are owed ${rupees(pay)}.`,
        answer: [dr(AC.pref, nominal), dr(AC.redPrem, premium), cr(AC.holders, pay)],
        narration: 'Being the amount due on redemption transferred to the Preference Shareholders Account.',
        distractors: [AC.bank],
        errors: [err([dr(AC.pref, pay), cr(AC.holders, pay)], 'Debited share capital with the premium as well.', 'Only the nominal value stands in share capital.', true)],
        marks: 2,
      },
      {
        text: '(d) Journalise the payment to the preference shareholders.',
        conventions: [BY_BANK, WHOLE],
        explanation: `The ${rupees(pay)} due is paid, closing the Preference Shareholders Account.`,
        answer: [dr(AC.holders, pay), cr(AC.bank, pay)],
        narration: 'Being the amount paid to the preference shareholders.',
        distractors: [AC.pref],
        errors: [err([dr(AC.holders, nominal), cr(AC.bank, nominal)], 'Paid the nominal value only.', 'The premium is paid to the holders too.', true)],
        marks: 2,
      },
      {
        text: '(e) Journalise the writing off of the premium on redemption.',
        conventions: [S133, PREMIUM_PL, WHOLE],
        explanation: `The premium of ${rupees(premium)} is written off against the Profit and Loss Account.`,
        answer: [dr(AC.pl, premium), cr(AC.redPrem, premium)],
        narration: 'Being the premium on redemption written off.',
        distractors: [AC.secPrem],
        errors: [err([dr(AC.secPrem, premium), cr(AC.redPrem, premium)], 'Wrote the premium off against the Securities Premium Account.', 'This company must provide the premium out of profits.', true)],
        marks: 2,
      },
    ]);
    if (items === null) return null;
    return {
      prompt: rich(`${company} redeems its ${prefWords(p)}, ${atWords(p)}. For this purpose it issues ${freshWords(f)}, payable in full and fully subscribed. The rest of the nominal value is met out of divisible profits. Journalise each part below.`, [
        factsTable([
          ...prefRows(p),
          ['Equity shares issued', grouped(f.n)],
          ['Face value per equity share', rupees(f.face)],
          ['Premium per equity share', rupees(f.premium)],
          ['General Reserve', rupees(gen)],
          ['Profit and Loss Account (credit)', rupees(pl)],
        ]),
      ]),
      conventions: [S133, PROCEEDS, CRR_ORDER, PREMIUM_PL, BY_BANK, NO_APPLICATION, WHOLE],
      hints: ['Take the fresh issue first: it fixes the proceeds.', 'Transfer = nominal value less proceeds.', 'The premium on redemption is a separate charge on profits.'],
      working: [
        { title: 'Proceeds', text: `${grouped(f.n)} × ${rupees(f.face)} = ${rupees(capital)}` },
        { title: 'Transfer to reserve', text: `${rupees(nominal)} - ${rupees(capital)} = ${rupees(crr)}` },
        { title: 'Payable', text: `${rupees(nominal)} + ${rupees(premium)} = ${rupees(pay)}` },
      ],
      explanation: `New capital of ${rupees(capital)} and the reserve of ${rupees(crr)} together replace the ${rupees(nominal)} redeemed, so the capital base that protects outsiders is not reduced. The holders receive ${rupees(pay)}, and the premium of ${rupees(premium)} is charged to profits.`,
      items,
    };
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    const n = f('Equity shares issued');
    const face = f('Face value per equity');
    const per = f('Premium per equity');
    const crr = nominal - n * face;
    const gen = f('General Reserve');
    const want = [
      [dr(AC.bank, n * (face + per)), cr(AC.equity, n * face), cr(AC.secPrem, n * per)],
      [dr(AC.genRes, gen), dr(AC.pl, crr - gen), cr(AC.crr, crr)],
      [dr(AC.pref, nominal), dr(AC.redPrem, premium), cr(AC.holders, nominal + premium)],
      [dr(AC.holders, nominal + premium), cr(AC.bank, nominal + premium)],
      [dr(AC.pl, premium), cr(AC.redPrem, premium)],
    ];
    return q.items.length === 5 && gen < crr && crr - gen + premium <= f('Profit and Loss') && q.items.every((it, i) => it.kind === 'entry' && entryOk(it, want[i] ?? [])) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

export const entryTemplates: Template[] = [
  entryFreshIssueTemplate,
  entryRedeemPremiumTemplate,
  entryCrrTransferTemplate,
  entrySaleInvestmentsTemplate,
  entryFinalCallTemplate,
  entryForfeitPreferenceTemplate,
  setRedemptionFreshIssueTemplate,
];
