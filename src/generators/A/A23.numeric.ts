/**
 * A23 numeric templates: the Capital Redemption Reserve, the amount payable, the minimum fresh issue
 * (the Section 55 test and the funds test), and partly paid or forfeited preference shares. Each
 * `verify` rebuilds the answer from the printed details table.
 */
import type { NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { numericBody } from '../shared/accountsBody';
import {
  COUNT_ANSWER,
  PROCEEDS,
  PROFITS_OK,
  ROUND_UP,
  S133,
  WHOLE_ANSWER,
  atWords,
  countBody,
  details,
  err,
  factsTable,
  freshCapital,
  grouped,
  meta,
  near,
  nominalOf,
  payableOf,
  perShare,
  pickCompany,
  pickFresh,
  pickPref,
  prefRows,
  prefWords,
  premiumOf,
  readPref,
  rupees,
  shares,
} from './A23.shared';

const upTo = (x: number, m: number) => Math.ceil(x / m - 1e-9) * m;
const downTo = (x: number, m: number) => Math.floor(x / m + 1e-9) * m;

// ---------------------------------------------------------------- c4: out of profits only

export const numCrrProfitsTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-crr-profits', 'c4', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const nominal = nominalOf(p);
    const sp = rng.step(20000, Math.min(150000, nominal - 20000), 10000);
    return numericBody({
      prompt: rich(`${company} redeems its ${prefWords(p)}, ${atWords(p)}, wholly out of its divisible profits. No fresh issue is made. How much must be transferred to Capital Redemption Reserve?`, [
        factsTable([...prefRows(p), ['Balance of Securities Premium Account', rupees(sp)]]),
      ]),
      conventions: [S133, WHOLE_ANSWER],
      hints: ['The reserve replaces the capital that leaves the company.', 'Capital is measured at nominal value, whatever is paid on redemption.'],
      working: [{ title: 'Transfer', text: `${grouped(p.n)} × ${rupees(p.face)} = ${rupees(nominal)}` }],
      explanation: `With no fresh issue, the whole nominal value of ${rupees(nominal)} must be replaced by a transfer from divisible profits. The premium of ${rupees(premiumOf(p))} is a separate charge on profits and does not enter the reserve.`,
      answer: nominal,
      errors: [
        err(payableOf(p), 'Added the premium on redemption to the transfer.', 'The reserve equals the nominal value of the shares redeemed; the premium is written off separately.', true),
        err(premiumOf(p), 'Gave only the premium on redemption.', 'The transfer replaces the capital redeemed, not the premium.'),
        err(nominal - sp, 'Reduced the transfer by the securities premium balance.', 'Securities premium is not divisible profit and is not the proceeds of a fresh issue.'),
      ],
    });
  },
  verify(q) {
    const { nominal } = readPref(details(q));
    return near(q.answer, nominal) && q.unit === 'rupees';
  },
};

// ---------------------------------------------------------------- c5: fresh issue and profits

export const numCrrFreshParTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-crr-fresh-par', 'c5', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 8), 'none');
    const nominal = nominalOf(p);
    const proceeds = freshCapital(f);
    return numericBody({
      prompt: rich(`${company} redeems its ${prefWords(p)}, ${atWords(p)}. To help fund this it issues ${grouped(f.n)} equity shares of ${rupees(f.face)} each at par, and the rest of the redemption comes out of divisible profits. How much must be transferred to Capital Redemption Reserve?`, [
        factsTable([...prefRows(p), ['Equity shares issued at par', grouped(f.n)], ['Face value per equity share', rupees(f.face)]]),
      ]),
      conventions: [S133, PROCEEDS, WHOLE_ANSWER],
      hints: ['Start from the nominal value redeemed.', 'Only the part not replaced by new capital needs the reserve.'],
      working: [
        { title: 'Nominal value redeemed', text: `${grouped(p.n)} × ${rupees(p.face)} = ${rupees(nominal)}` },
        { title: 'Proceeds of the fresh issue', text: `${grouped(f.n)} × ${rupees(f.face)} = ${rupees(proceeds)}` },
        { title: 'Transfer', text: `${rupees(nominal)} - ${rupees(proceeds)} = ${rupees(nominal - proceeds)}` },
      ],
      explanation: `The new capital of ${rupees(proceeds)} fills part of the gap; the remaining ${rupees(nominal - proceeds)} of the nominal value is replaced by the reserve.`,
      answer: nominal - proceeds,
      errors: [
        err(nominal, 'Ignored the fresh issue.', 'The part of the nominal value met by the proceeds of a fresh issue needs no reserve.', true),
        err(proceeds, 'Gave the proceeds of the fresh issue.', 'The reserve covers what the proceeds do not.'),
        err(payableOf(p) - proceeds, 'Started from the amount payable, premium included.', 'The reserve is worked from nominal value; the premium stays out of it.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal } = readPref(f);
    return near(q.answer, nominal - f('Equity shares issued') * f('Face value per equity share'));
  },
};

export const numCrrFreshPremiumTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-crr-fresh-premium', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 6));
    const nominal = nominalOf(p);
    const proceeds = freshCapital(f);
    const received = f.n * f.premium;
    const debentures = (nominal / 10) * rng.int(1, 2);
    const answer = nominal - proceeds;
    return numericBody({
      prompt: rich(`To redeem its ${prefWords(p)}, ${atWords(p)}, ${company} issues equity shares at a premium and also debentures, all for cash. It has enough divisible profits for the rest. How much must be transferred to Capital Redemption Reserve?`, [
        factsTable([
          ...prefRows(p),
          ['Equity shares issued', grouped(f.n)],
          ['Face value per equity share', rupees(f.face)],
          ['Securities premium per equity share', rupees(f.premium)],
          ['Debentures issued for cash', rupees(debentures)],
        ]),
      ]),
      conventions: [S133, PROCEEDS, WHOLE_ANSWER],
      hints: ['What counts as proceeds of a fresh issue of shares?', 'Debentures are not shares.'],
      working: [
        { title: 'Nominal value redeemed', text: rupees(nominal) },
        { title: 'Proceeds of the fresh issue', text: `${grouped(f.n)} × ${rupees(f.face)} = ${rupees(proceeds)}` },
        { title: 'Transfer', text: `${rupees(nominal)} - ${rupees(proceeds)} = ${rupees(answer)}` },
      ],
      explanation: `Only the ${rupees(proceeds)} credited to share capital counts. The premium received of ${rupees(received)} and the debentures of ${rupees(debentures)} bring in cash but do not replace share capital, so ${rupees(answer)} goes to the reserve.`,
      answer,
      errors: [
        err(nominal - proceeds - received, 'Counted the securities premium received as proceeds.', 'Only the amount credited to share capital is proceeds of the fresh issue.', true),
        err(answer - debentures, 'Deducted the debentures as well.', 'Debentures are a liability, so they cannot replace share capital.'),
        err(payableOf(p) - proceeds, 'Started from the amount payable, premium included.', 'The reserve is worked from nominal value.'),
        err(nominal, 'Ignored the fresh issue.', 'The share capital raised reduces the transfer.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal } = readPref(f);
    return near(q.answer, nominal - f('Equity shares issued') * f('Face value per equity share')) && f('Debentures issued') > 0;
  },
};

// ---------------------------------------------------------------- c6: amount payable

export const numAmountPayableTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-amount-payable', 'c6', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const nominal = nominalOf(p);
    const premium = premiumOf(p);
    return numericBody({
      prompt: rich(`${company} redeems its ${prefWords(p)}, ${atWords(p)}. How much is payable to the preference shareholders?`, [factsTable(prefRows(p))]),
      conventions: [S133, WHOLE_ANSWER],
      hints: ['The holders receive the nominal value and the premium.', 'The premium is a percentage of nominal value.'],
      working: [
        { title: 'Nominal value', text: `${grouped(p.n)} × ${rupees(p.face)} = ${rupees(nominal)}` },
        { title: 'Premium', text: `${p.pct}% of ${rupees(nominal)} = ${rupees(premium)}` },
        { title: 'Payable', text: `${rupees(nominal)} + ${rupees(premium)} = ${rupees(nominal + premium)}` },
      ],
      explanation: `The holders are repaid ${rupees(nominal)} of capital and a premium of ${rupees(premium)}, ${rupees(nominal + premium)} in all.`,
      answer: nominal + premium,
      errors: [
        err(nominal, 'Left out the premium.', 'Shares redeemed at a premium are repaid at more than nominal value.', true),
        err(premium, 'Gave only the premium.', 'The nominal value is repaid as well.'),
        err(nominal - premium, 'Deducted the premium.', 'A premium on redemption is paid to the holders, not held back from them.'),
      ],
    });
  },
  verify(q) {
    const { nominal, premium } = readPref(details(q));
    return near(q.answer, nominal + premium);
  },
};

// ---------------------------------------------------------------- c7: minimum fresh issue

export const numMinProceedsTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-min-proceeds', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const nominal = nominalOf(p);
    const premium = premiumOf(p);
    const avail = (nominal / 10) * rng.int(3, 8);
    const plNet = rng.step(10000, avail - 10000, 10000);
    const keep = rng.step(10000, 60000, 10000);
    const pl = plNet + premium;
    const gen = keep + (avail - plNet);
    const sp = rng.step(20000, 90000, 10000);
    const cap = rng.step(10000, 50000, 5000);
    const answer = nominal - avail;
    return numericBody({
      prompt: rich(`${company} will redeem its ${prefWords(p)}, ${atWords(p)}. The board has decided that General Reserve must not fall below ${rupees(keep)}. What is the smallest amount of proceeds of a fresh issue of shares needed to comply with Section 55?`, [
        factsTable([...prefRows(p), ['General Reserve', rupees(gen)], ['Profit and Loss Account (credit)', rupees(pl)], ['Securities Premium Account', rupees(sp)], ['Capital Reserve', rupees(cap)], ['General Reserve to be kept', rupees(keep)]]),
      ]),
      conventions: [S133, PROCEEDS, 'All of the General Reserve and Profit and Loss Account balances are divisible profits.', WHOLE_ANSWER],
      hints: ['Find the divisible profits the board allows you to use.', 'Set aside the premium on redemption out of those profits first.', 'The fresh issue fills whatever nominal value is left.'],
      working: [
        { title: 'Profits usable', text: `(${rupees(gen)} - ${rupees(keep)}) + ${rupees(pl)} = ${rupees(avail + premium)}` },
        { title: 'Less premium on redemption', text: `${rupees(avail + premium)} - ${rupees(premium)} = ${rupees(avail)}` },
        { title: 'Minimum proceeds', text: `${rupees(nominal)} - ${rupees(avail)} = ${rupees(answer)}` },
      ],
      explanation: `After the premium of ${rupees(premium)}, ${rupees(avail)} of profits can back the redemption. The other ${rupees(answer)} of the ${rupees(nominal)} nominal value must come from a fresh issue. Securities premium and capital reserve are not divisible profits.`,
      answer,
      errors: [
        err(nominal - (avail + premium), 'Did not set aside the premium on redemption.', 'The premium also comes out of profits, so less is left to back the nominal value.', true),
        err(nominal - (avail + keep), 'Used the whole General Reserve.', 'The balance the board has fixed cannot be used.'),
        err(nominal - avail - sp, 'Counted the Securities Premium Account as available.', 'Securities premium is not divisible profit.'),
        err(nominal - avail - cap, 'Counted the Capital Reserve as available.', 'Capital reserve is not divisible profit.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    return near(q.answer, nominal + premium + f('General Reserve to be kept') - f('General Reserve') - f('Profit and Loss'));
  },
};

export const numMinSharesTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-min-shares', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const nominal = nominalOf(p);
    const avail = (nominal / 10) * rng.int(3, 8);
    const face = rng.pick([7, 9, 11]);
    const prem = rng.pick([2, 3]);
    const m = rng.pick([1, 50, 100]);
    const need = nominal - avail;
    const exact = need / face;
    if (Number.isInteger(exact)) return null;
    const answer = upTo(exact, m);
    return countBody({
      prompt: rich(`${company} will redeem preference shares of nominal value ${rupees(nominal)} and issue the fewest equity shares that comply with Section 55. ${m > 1 ? `Shares may be issued only in multiples of ${m}. ` : ''}How many equity shares must it issue?`, [
        factsTable([
          ['Nominal value to be redeemed', rupees(nominal)],
          ['Divisible profits available, after meeting any premium on redemption', rupees(avail)],
          ['Face value per equity share', rupees(face)],
          ['Securities premium per equity share', rupees(prem)],
          ...(m > 1 ? ([['Issue in multiples of', String(m)]] as [string, string][]) : []),
        ]),
      ]),
      conventions: [S133, PROCEEDS, ROUND_UP, ...(m > 1 ? ['A figure that is not a multiple is taken up to the next higher multiple.'] : []), COUNT_ANSWER],
      hints: ['Minimum proceeds = nominal value less profits available.', 'Each share brings in its face value as proceeds, whatever its premium.', 'Going down would break Section 55, so always go up.'],
      working: [
        { title: 'Minimum proceeds', text: `${rupees(nominal)} - ${rupees(avail)} = ${rupees(need)}` },
        { title: 'Shares', text: `${rupees(need)} ÷ ${rupees(face)} = ${grouped(Math.floor(exact))}${exact.toFixed(2).slice(-3)} shares, not a whole number` },
        { title: 'Round up', text: m > 1 ? `Next multiple of ${m}: ${grouped(answer)}` : `Next whole share: ${grouped(answer)}` },
      ],
      explanation: `The issue must supply ${rupees(need)} of share capital at ${rupees(face)} a share. Rounding up gives ${grouped(answer)} shares; any fewer would leave the nominal value uncovered.`,
      answer,
      errors: [
        err(upTo(need / (face + prem), m), 'Divided by the issue price, premium included.', 'The premium is not proceeds; each share counts at its face value.', true),
        err(downTo(exact, m), 'Rounded down.', 'Rounding down leaves part of the nominal value uncovered and breaks Section 55.'),
        err(upTo(nominal / face, m), 'Did not deduct the profits available.', 'Only the part profits cannot cover needs a fresh issue.'),
        err(Math.ceil(exact - 1e-9), 'Ignored the rule on multiples.', `Shares here may be issued only in multiples of ${m}.`),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const need = f('Nominal value to be redeemed') - f('Divisible profits');
    const face = f('Face value per equity share');
    const printed = f('Issue in multiples');
    const m = Number.isNaN(printed) ? 1 : printed;
    let k = 0;
    while (k * m * face < need - 1e-6) k++;
    return q.unit === 'count' && near(q.answer, k * m);
  },
};

function fundsScene(rng: Rng) {
  const p = pickPref(rng);
  const face = rng.pick([10, 100]);
  const prem = face === 10 ? rng.pick([2, 3, 5]) : rng.pick([10, 20, 25]);
  return { p, face, prem, price: face + prem };
}

export const numMinSharesFundsTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-min-shares-funds', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const { p, face, prem, price } = fundsScene(rng);
    const pay = payableOf(p);
    const n = (face === 10 ? 1000 : 100) * rng.int(2, 25);
    const need = n * price;
    const sale = rng.step(20000, 120000, 5000);
    const book = sale + rng.pick([-5000, 5000, 10000]);
    const keep = rng.step(20000, 80000, 10000);
    const bank = pay - need - sale + keep;
    if (need >= pay || bank <= keep + 10000) return null;
    return countBody({
      prompt: rich(`${company} will redeem its ${prefWords(p)}, ${atWords(p)}. All its investments will be sold, and it must keep the bank balance shown. It will issue the fewest equity shares needed to raise the rest of the money. How many shares must it issue?`, [
        factsTable([
          ...prefRows(p),
          ['Bank balance before these transactions', rupees(bank)],
          ['Bank balance to be kept', rupees(keep)],
          ['Book value of investments', rupees(book)],
          ['Sale price of investments', rupees(sale)],
          ['Face value per equity share', rupees(face)],
          ['Securities premium per equity share', rupees(prem)],
        ]),
      ]),
      conventions: [S133, 'The issue is received in full, premium included, before the redemption.', 'Section 55 is already met, because the company has enough divisible profits.', ROUND_UP, COUNT_ANSWER],
      hints: ['Work out the cash the redemption needs.', 'Take off the cash the company can supply itself.', 'Every new share brings in its full issue price in cash.'],
      working: [
        { title: 'Payable on redemption', text: rupees(pay) },
        { title: 'Own funds', text: `(${rupees(bank)} - ${rupees(keep)}) + ${rupees(sale)} = ${rupees(bank - keep + sale)}` },
        { title: 'To be raised', text: `${rupees(pay)} - ${rupees(bank - keep + sale)} = ${rupees(need)}` },
        { title: 'Shares', text: `${rupees(need)} ÷ ${rupees(price)} = ${grouped(n)}` },
      ],
      explanation: `The company must find ${rupees(pay)} and can supply ${rupees(bank - keep + sale)} itself. The remaining ${rupees(need)} is raised at the issue price of ${rupees(price)}, so premium counts for the funds test even though it does not count as proceeds under Section 55.`,
      answer: n,
      errors: [
        err(Math.ceil(need / face - 1e-9), 'Divided by the face value.', 'For cash, each share brings in its whole issue price, premium included.', true),
        err(Math.ceil((nominalOf(p) - (bank - keep + sale)) / price - 1e-9), 'Left the premium on redemption out of the cash needed.', 'The holders are paid the premium too.'),
        err(Math.ceil((pay - (bank + sale)) / price - 1e-9), 'Used the whole bank balance.', 'The balance to be kept cannot be spent.'),
        err(Math.ceil((pay - (bank - keep + book)) / price - 1e-9), 'Took the investments at book value.', 'The cash raised is the sale price.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    const gap = nominal + premium - (f('Bank balance before') - f('Bank balance to be kept') + f('Sale price'));
    return q.unit === 'count' && near(q.answer, Math.ceil(gap / (f('Face value per equity') + f('Securities premium per')) - 1e-9));
  },
};

export const numMinSharesBothTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-min-shares-both', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const { p, face, prem, price } = fundsScene(rng);
    const nominal = nominalOf(p);
    const pay = payableOf(p);
    const avail = (nominal / 10) * rng.int(3, 8);
    const usable = 5000 * rng.int(Math.ceil(pay / 25000), Math.floor((pay - 20000) / 5000));
    const legal = Math.ceil((nominal - avail) / face - 1e-9);
    const funds = Math.ceil((pay - usable) / price - 1e-9);
    if (legal === funds) return null;
    const answer = Math.max(legal, funds);
    return countBody({
      prompt: rich(`${company} will redeem its ${prefWords(p)}, ${atWords(p)}. It wants to issue the fewest equity shares that both comply with Section 55 and provide the cash it lacks. How many shares must it issue?`, [
        factsTable([
          ...prefRows(p),
          ['Divisible profits available, after meeting the premium on redemption', rupees(avail)],
          ['Cash available for the redemption, before the issue', rupees(usable)],
          ['Face value per equity share', rupees(face)],
          ['Securities premium per equity share', rupees(prem)],
        ]),
      ]),
      conventions: [S133, PROCEEDS, 'The issue is received in full, premium included, before the redemption.', ROUND_UP, COUNT_ANSWER],
      hints: ['Run two tests: one on share capital, one on cash.', 'Section 55 counts face value; the cash test counts the issue price.', 'The issue must pass both, so take the larger.'],
      working: [
        { title: 'Section 55 test', text: `(${rupees(nominal)} - ${rupees(avail)}) ÷ ${rupees(face)} = ${grouped(legal)} shares` },
        { title: 'Cash test', text: `(${rupees(pay)} - ${rupees(usable)}) ÷ ${rupees(price)} = ${grouped(funds)} shares` },
        { title: 'Minimum issue', text: `The larger figure: ${grouped(answer)} shares` },
      ],
      explanation: `Section 55 needs ${grouped(legal)} shares and the cash shortfall needs ${grouped(funds)}. Only the larger number satisfies both, so ${grouped(answer)} shares are issued.`,
      answer,
      errors: [
        err(Math.min(legal, funds), 'Took the smaller of the two tests.', 'The issue must pass both tests, so the larger figure governs.', true),
        err(Math.max(Math.ceil((nominal - avail) / price - 1e-9), funds), 'Ran the Section 55 test at the issue price.', 'Premium is not proceeds, so that test uses face value.'),
        err(Math.max(legal, Math.ceil((pay - usable) / face - 1e-9)), 'Ran the cash test at face value.', 'The premium is real cash, so that test uses the issue price.'),
        err(Math.max(Math.ceil(nominal / face - 1e-9), funds), 'Did not deduct the profits available in the Section 55 test.', 'Only the part profits cannot cover needs a fresh issue.'),
        err(Math.max(legal, Math.ceil((nominal - usable) / price - 1e-9)), 'Left the premium on redemption out of the cash test.', 'The holders are paid the premium too.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    const face = f('Face value per equity');
    const price = face + f('Securities premium per');
    const n = q.answer;
    const passes = (k: number) => k * face >= nominal - f('Divisible profits') - 1e-6 && k * price >= nominal + premium - f('Cash available') - 1e-6;
    return q.unit === 'count' && passes(n) && !passes(n - 1);
  },
};

// ---------------------------------------------------------------- c8: partly paid preference shares

/** [face, on application, capital part on allotment, premium on allotment, call after redemption] */
const INSTALMENTS: [number, number, number, number, number][] = [
  [10, 3, 3, 2, 4],
  [10, 2, 4, 1, 4],
  [10, 4, 2, 3, 4],
  [100, 25, 25, 10, 50],
  [100, 20, 30, 20, 50],
  [100, 30, 40, 10, 30],
];

export const numPartlyCalledCrrTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-partly-called-crr', 'c8', 'numeric', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const p = { ...pickPref(rng), face: 100 };
    p.n = 1000 * rng.int(4, 12);
    const paid = rng.pick([60, 70, 80, 90]);
    const [face, app, cap, prem, later] = rng.pick(INSTALMENTS);
    const nominal = nominalOf(p);
    const n = (nominal * rng.pick([2, 3, 4])) / 10 / face;
    const proceeds = n * (app + cap);
    const answer = nominal - proceeds;
    return numericBody({
      prompt: rich(`${company} has ${grouped(p.n)} ${p.rate}% redeemable preference shares of ${rupees(100)} each, ${rupees(paid)} called up and paid. It makes the final call, which is received in full, and then redeems all of them ${atWords(p)}. Before redemption it allots ${grouped(n)} equity shares on the terms below; application and allotment money are received, but the call on these shares falls due only after the redemption. How much must be transferred to Capital Redemption Reserve?`, [
        factsTable([
          ...prefRows(p),
          ['Amount paid per preference share before the final call', rupees(paid)],
          ['Equity shares allotted', grouped(n)],
          ['Face value per equity share', rupees(face)],
          ['Received on application per equity share', rupees(app)],
          ['Received on allotment towards capital, per equity share', rupees(cap)],
          ['Received on allotment as premium, per equity share', rupees(prem)],
          ['Call due after the redemption, per equity share', rupees(later)],
        ]),
      ]),
      conventions: [S133, PROCEEDS, 'Only capital money received by the date of redemption counts as proceeds.', PROFITS_OK, WHOLE_ANSWER],
      hints: ['After the final call, the preference shares are fully paid: use their full nominal value.', 'Count only the share capital money in hand at redemption.', 'Leave out the premium and the later call.'],
      working: [
        { title: 'Nominal value redeemed', text: `${grouped(p.n)} × ${rupees(100)} = ${rupees(nominal)}` },
        { title: 'Proceeds received', text: `${grouped(n)} × (${rupees(app)} + ${rupees(cap)}) = ${rupees(proceeds)}` },
        { title: 'Transfer', text: `${rupees(nominal)} - ${rupees(proceeds)} = ${rupees(answer)}` },
      ],
      explanation: `The final call makes the shares fully paid, so ${rupees(nominal)} is redeemed. At that date the fresh issue has brought in ${rupees(proceeds)} of capital; the premium and the later call do not count, so the reserve takes ${rupees(answer)}.`,
      answer,
      errors: [
        err(nominal - n * face, 'Counted the full face value of the new shares.', 'The later call has not been received at redemption, so it is not yet proceeds.', true),
        err(nominal - n * (app + cap + prem), 'Counted the premium received as proceeds.', 'Premium is credited to the Securities Premium Account, not share capital.'),
        err(p.n * paid - proceeds, 'Used the amount paid before the final call.', 'The final call makes the shares fully paid before redemption.'),
        err(payableOf(p) - proceeds, 'Started from the amount payable, premium included.', 'The reserve is worked from nominal value.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal } = readPref(f);
    return near(q.answer, nominal - f('Equity shares allotted') * (f('Received on application') + f('Received on allotment towards')));
  },
};

export const numForfeitedCrrTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-forfeited-crr', 'c8', 'numeric', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const n = 1000 * rng.int(4, 12);
    const k = 100 * rng.int(2, 9);
    const paid = rng.pick([60, 70, 80, 90]);
    const pct = rng.pick([5, 10]);
    const redeemed = (n - k) * 100;
    const f = pickFresh(rng, { n, face: 100, pct, rate: 10 }, rng.int(2, 5), 'none');
    const proceeds = freshCapital(f);
    const answer = redeemed - proceeds;
    return numericBody({
      prompt: rich(`${company} has ${grouped(n)} redeemable preference shares of ${rupees(100)} each, ${rupees(paid)} called up and paid. It makes the final call. Holders of ${shares(k)} fail to pay in spite of notice, and those shares are forfeited and will not be re-issued. The remaining shares are redeemed at a premium of ${pct}%. The company issues ${grouped(f.n)} equity shares of ${rupees(f.face)} each at par, and the rest comes out of divisible profits. How much must be transferred to Capital Redemption Reserve?`, [
        factsTable([
          ['Preference shares before forfeiture', grouped(n)],
          ['Preference shares forfeited', grouped(k)],
          ['Face value per preference share', rupees(100)],
          ['Amount paid per share before the final call', rupees(paid)],
          ['Premium on redemption', `${pct}%`],
          ['Equity shares issued at par', grouped(f.n)],
          ['Face value per equity share', rupees(f.face)],
        ]),
      ]),
      conventions: [S133, PROCEEDS, 'The balance on forfeited shares is transferred to Capital Reserve.', WHOLE_ANSWER],
      hints: ['Forfeited shares are not redeemed.', 'The rest are fully paid after the final call.', 'The forfeiture balance is not proceeds of a fresh issue.'],
      working: [
        { title: 'Shares redeemed', text: `${grouped(n)} - ${grouped(k)} = ${grouped(n - k)}` },
        { title: 'Nominal value redeemed', text: `${grouped(n - k)} × ${rupees(100)} = ${rupees(redeemed)}` },
        { title: 'Transfer', text: `${rupees(redeemed)} - ${rupees(proceeds)} = ${rupees(answer)}` },
      ],
      explanation: `The ${shares(k)} forfeited drop out, so ${rupees(redeemed)} is redeemed. The fresh issue covers ${rupees(proceeds)}, leaving ${rupees(answer)} for the reserve. The forfeited ${rupees(k * paid)} goes to Capital Reserve and does not reduce the transfer.`,
      answer,
      errors: [
        err(n * 100 - proceeds, 'Included the forfeited shares in the shares redeemed.', 'Forfeited shares are cancelled, so the number redeemed falls.', true),
        err(answer - k * paid, 'Deducted the forfeited amount.', 'The forfeiture balance goes to Capital Reserve; it is neither proceeds nor divisible profit.'),
        err((n - k) * paid - proceeds, 'Used the amount paid before the final call.', 'The shares redeemed are fully paid.'),
        err(redeemed, 'Ignored the fresh issue.', 'The proceeds reduce the transfer.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const redeemed = (f('Preference shares before forfeiture') - f('Preference shares forfeited')) * f('Face value per preference share');
    return near(q.answer, redeemed - f('Equity shares issued') * f('Face value per equity share'));
  },
};

// ---------------------------------------------------------------- c9: after the redemption

export const numCashUntracedTemplate: Template<NumericQuestion> = {
  ...meta('A23.num-cash-untraced', 'c9', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const u = p.face === 100 ? 100 * rng.int(1, 9) : 1000 * rng.int(1, 9);
    const each = (p.face * (100 + p.pct)) / 100;
    const answer = (p.n - u) * each;
    return numericBody({
      prompt: rich(`${company} redeems all its ${prefWords(p)}, ${atWords(p)}. The holders of ${shares(u)} cannot be traced, so they are not paid yet. How much does the company pay out now?`, [
        factsTable([...prefRows(p), ['Shares whose holders cannot be traced', grouped(u)]]),
      ]),
      conventions: [S133, WHOLE_ANSWER],
      hints: ['Work out the amount payable per share.', 'Pay only the holders who can be traced.'],
      working: [
        { title: 'Payable per share', text: `${rupees(p.face)} + ${p.pct}% = ${perShare(each)}` },
        { title: 'Holders paid', text: `${grouped(p.n)} - ${grouped(u)} = ${grouped(p.n - u)} shares` },
        { title: 'Cash paid', text: `${grouped(p.n - u)} × ${perShare(each)} = ${rupees(answer)}` },
      ],
      explanation: `${grouped(p.n - u)} shares are paid ${perShare(each)} each. The ${rupees(u * each)} still owed stays in the Preference Shareholders Account as a liability.`,
      answer,
      errors: [
        err(p.n * each, 'Paid all the holders.', 'The money owed to holders who cannot be traced stays unpaid.', true),
        err((p.n - u) * p.face, 'Left out the premium.', 'Holders are paid the premium as well.'),
        err(u * each, 'Gave the amount left unpaid.', 'That is the liability that remains, not the cash paid.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { premium } = readPref(f);
    const shares_ = f('Preference shares redeemed');
    const each = f('Face value per preference share') + premium / shares_;
    return near(q.answer, (shares_ - f('Shares whose holders')) * each);
  },
};

export const numericTemplates: Template[] = [
  numCrrProfitsTemplate,
  numCrrFreshParTemplate,
  numCrrFreshPremiumTemplate,
  numAmountPayableTemplate,
  numMinProceedsTemplate,
  numMinSharesTemplate,
  numMinSharesFundsTemplate,
  numMinSharesBothTemplate,
  numPartlyCalledCrrTemplate,
  numForfeitedCrrTemplate,
  numCashUntracedTemplate,
];
