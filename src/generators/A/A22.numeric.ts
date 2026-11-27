/**
 * A22 numeric templates: bonus shares and their value, the least free reserves a bonus takes, the
 * securities premium test for listed companies, partly paid shares, the rise in authorised capital,
 * ex-right price, value of a right, renunciation, dilution, and the capital after a bonus and a rights
 * issue. Each `verify` reads the figures back from the prompt and recomputes by another route.
 */
import type { NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ALL_TAKEN,
  ORDER,
  RESOLVED,
  RIGHT_VALUE,
  ROUND_2,
  WHOLE_ANSWER,
  bonusTable,
  bonusWords,
  err,
  factOf,
  factsTable,
  grouped,
  meta,
  near,
  numberAfter,
  numericBody,
  pickBonus,
  pickBonusRatio,
  pickCompany,
  pickHolders,
  pickRights,
  readBonusRatio,
  readBonusTable,
  readRights,
  rightsTable,
  rightsWords,
  rupees,
  shares,
  reservesUsed,
} from './A22.shared';

const tableAt = (q: NumericQuestion, i = 0) => q.prompt.tables?.[i];

// ---------------------------------------------------------------- c1: bonus shares and what they do

export const bonusSharesTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-bonus-shares', 'c1', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [holder] = pickHolders(rng);
    const [a, b] = pickBonusRatio(rng);
    const h = b * rng.pick([20, 30, 40, 50, 60, 80, 100, 150]);
    const answer = (h / b) * a;
    return numericBody({
      unit: 'count',
      prompt: rich(
        rng.pick([
          `${company} has announced a bonus issue of ${bonusWords(a, b)}. ${holder} holds ${shares(h)}. How many bonus shares will ${holder} receive?`,
          `${holder} owns ${shares(h)} in ${company}, which is making a bonus issue of ${bonusWords(a, b)}. Find the number of bonus shares ${holder} gets.`,
        ]),
      ),
      conventions: ['Give the answer as a number of shares.'],
      hints: ['Read the ratio as new shares for every block of old shares.', `How many blocks of ${b} shares are there in the holding?`],
      working: [
        { title: 'Blocks held', text: `${grouped(h)} ÷ ${b} = ${grouped(h / b)}` },
        { title: 'Bonus shares', text: `${grouped(h / b)} × ${a} = ${grouped(answer)}` },
      ],
      explanation: `${holder} holds ${grouped(h / b)} blocks of ${b} shares and gets ${a} for each, so ${grouped(answer)} bonus shares, free of cost.`,
      answer,
      errors: [
        err(h + answer, 'Gave the total holding after the issue.', `The question asks for the bonus shares alone; the ${grouped(h)} shares already held are not new.`, true),
        err((h / a) * b, 'Turned the ratio upside down.', `The offer is ${a} new for every ${b} held, not ${b} new for every ${a} held.`),
        err(h * a, 'Multiplied by the first figure of the ratio and ignored the second.', `The new shares come for every ${b} shares held, so the holding is divided by ${b} first.`),
        err(h / b, 'Divided by the second figure of the ratio and ignored the first.', `Each block of ${b} shares carries ${a} new shares.`),
      ],
    });
  },
  verify(q) {
    const r = readBonusRatio(q.prompt.text);
    const h = numberAfter(q.prompt.text, /(?:holds|owns) ([\d,]+) shares/);
    return r !== null && near(q.answer, (h * r[0]) / r[1]);
  },
};

/** A book value after the bonus that keeps every slip below an exact rupee figure. */
const BOOK_RATIOS: [number, number][] = [[1, 4], [2, 3], [1, 9], [3, 7]];

export const bookValueTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-book-value-after-bonus', 'c1', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const [a, b] = rng.pick(BOOK_RATIOS);
    const face = 10;
    const u = 1000 * rng.int(2, 20);
    const n = b * u;
    const bs = a * u;
    const after = a * b * rng.int(a * b > 10 ? 1 : 4, a * b > 10 ? 4 : 12);
    const worth = after * (n + bs);
    const before = worth / n;
    const bonusValue = bs * face;
    return numericBody({
      prompt: rich(`${company} makes a bonus issue of ${bonusWords(a, b)}, fully paid, out of its General Reserve. Find the book value of one share immediately after the issue.`, [
        factsTable([
          ['Equity shares in issue before the bonus, fully paid', grouped(n)],
          ['Face value per share', rupees(face)],
          ['Net worth before the bonus', rupees(worth)],
        ]),
      ]),
      conventions: ['Book value of a share is net worth divided by the number of shares.', WHOLE_ANSWER],
      hints: ['Does a bonus issue bring any money in?', 'Net worth stays the same; only the number of shares changes.'],
      working: [
        { title: 'Bonus shares', text: `${grouped(n)} ÷ ${b} × ${a} = ${grouped(bs)}` },
        { title: 'Shares after the bonus', text: `${grouped(n)} + ${grouped(bs)} = ${grouped(n + bs)}` },
        { title: 'Book value', text: `${rupees(worth)} ÷ ${grouped(n + bs)} = ${rupees(after)}` },
      ],
      explanation: `The bonus moves ${rupees(bonusValue)} from reserves to share capital, so net worth stays at ${rupees(worth)}. Spread over ${grouped(n + bs)} shares, the book value falls from ${rupees(before)} to ${rupees(after)}.`,
      answer: after,
      errors: [
        err(before, 'Left the book value unchanged.', 'Net worth is unchanged, but it is now shared among more shares.', true),
        err((worth + bonusValue) / (n + bs), 'Added the bonus to net worth.', 'Reserves and share capital are both part of net worth, so moving money between them adds nothing.'),
        err((worth - bonusValue) / (n + bs), 'Took the bonus out of net worth.', 'Nothing leaves the company on a bonus issue; the reserve simply becomes share capital.'),
        err(worth / bs, 'Divided by the bonus shares alone.', 'Net worth belongs to all the shares after the issue, old and new.'),
      ],
    });
  },
  verify(q) {
    const tb = tableAt(q);
    const r = readBonusRatio(q.prompt.text);
    if (r === null) return false;
    const n = factOf(tb, 'Equity shares in issue');
    return near(q.answer * (n + (n * r[0]) / r[1]), factOf(tb, 'Net worth'));
  },
};

// ---------------------------------------------------------------- c3: value and the reserves used

export const bonusValueTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-bonus-value', 'c3', 'numeric', 'easy', 2),
  generate(rng) {
    const s = pickBonus(rng);
    const market = s.face * rng.int(2, 6) + (s.face === 10 ? 5 : 50);
    return numericBody({
      prompt: rich(`${s.company} has ${grouped(s.n)} fully paid equity shares of ${rupees(s.face)} each, quoted at ${rupees(market)}. It resolves to issue ${bonusWords(s.a, s.b)}, as fully paid. How much must be capitalised out of its reserves?`),
      conventions: [RESOLVED, WHOLE_ANSWER],
      hints: ['First find the number of bonus shares.', 'Reserves are capitalised at the face value of those shares.'],
      working: [
        { title: 'Bonus shares', text: `${grouped(s.n)} ÷ ${s.b} × ${s.a} = ${grouped(s.bs)}` },
        { title: 'Amount capitalised', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
      ],
      explanation: `The ${grouped(s.bs)} bonus shares enter share capital at face value, so ${rupees(s.value)} is capitalised. The market price plays no part.`,
      answer: s.value,
      errors: [
        err(s.bs * market, 'Valued the bonus shares at the market price.', 'Share capital records face value; the market price does not enter the books.', true),
        err((s.n + s.bs) * s.face, 'Gave the share capital after the issue.', 'Only the new shares are paid for out of reserves.'),
        err((s.n / s.a) * s.b * s.face, 'Turned the ratio upside down.', `The offer is ${s.a} new for every ${s.b} held.`),
        err(s.n * s.face, 'Gave the share capital before the issue.', 'The amount capitalised is the face value of the bonus shares only.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const r = readBonusRatio(t);
    const n = numberAfter(t, /has ([\d,]+) fully paid/);
    const face = numberAfter(t, /shares of ₹ ([\d,]+) each/);
    return r !== null && near(q.answer, (n * face * r[0]) / r[1]);
  },
};

export const minFreeReservesTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-min-free-reserves', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const s = pickBonus(rng);
    const free = s.value - s.crr - s.sp;
    return numericBody({
      prompt: rich(`${s.company} resolves to issue ${bonusWords(s.a, s.b)}, as fully paid, with the minimum reduction in its free reserves. How much of its free reserves must it use?`, [bonusTable(s, { reval: true })]),
      conventions: [RESOLVED, 'Free reserves here are the General Reserve and the Profit and Loss Account.', WHOLE_ANSWER],
      hints: ['Value the bonus at face value.', 'Which balances can be capitalised without touching free reserves, and which cannot be capitalised at all?'],
      working: [
        { title: 'Bonus at face value', text: `${grouped(s.n)} ÷ ${s.b} × ${s.a} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Other sources first', text: `Capital Redemption Reserve ${rupees(s.crr)} + Securities Premium ${rupees(s.sp)} = ${rupees(s.crr + s.sp)}` },
        { title: 'Free reserves needed', text: `${rupees(s.value)} - ${rupees(s.crr + s.sp)} = ${rupees(free)}` },
      ],
      explanation: `The Capital Redemption Reserve and the Securities Premium cannot pay a dividend, so they are spent first. The Revaluation Reserve cannot be capitalised. That leaves ${rupees(free)} to come from free reserves.`,
      answer: free,
      errors: [
        err(s.value, 'Charged the whole bonus to free reserves.', 'Using the Capital Redemption Reserve and the Securities Premium first keeps more free reserves.', true),
        err(free - s.reval, 'Used the Revaluation Reserve as well.', 'Reserves created by revaluation of assets cannot fund a bonus issue.'),
        err(s.value - s.sp, 'Left out the Capital Redemption Reserve.', 'It may be used for fully paid bonus shares.'),
        err(s.value - s.crr, 'Left out the Securities Premium.', 'Securities premium collected in cash may be used for fully paid bonus shares.'),
      ],
    });
  },
  verify(q) {
    const f = readBonusTable(tableAt(q));
    const r = readBonusRatio(q.prompt.text);
    return r !== null && near(q.answer + f.crr + f.sp, (f.n * f.face * r[0]) / r[1]);
  },
};

export const plLeftTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-pl-left', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const s = pickBonus(rng, { plUsed: true });
    const u = reservesUsed(s.value, s);
    const answer = s.pl - u.pl;
    return numericBody({
      prompt: rich(`${s.company} issues ${bonusWords(s.a, s.b)}, as fully paid. What balance is left in the Profit and Loss Account after the bonus issue?`, [bonusTable(s)]),
      conventions: [RESOLVED, ORDER, WHOLE_ANSWER],
      hints: ['Work down the reserves in the stated order until the bonus is covered.', 'The Profit and Loss Account takes only what is still uncovered.'],
      working: [
        { title: 'Bonus at face value', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Covered before the Profit and Loss Account', text: `${rupees(s.crr)} + ${rupees(s.sp)} + ${rupees(s.gr)} = ${rupees(s.crr + s.sp + s.gr)}` },
        { title: 'Taken from the Profit and Loss Account', text: `${rupees(s.value)} - ${rupees(s.crr + s.sp + s.gr)} = ${rupees(u.pl)}` },
        { title: 'Balance left', text: `${rupees(s.pl)} - ${rupees(u.pl)} = ${rupees(answer)}` },
      ],
      explanation: `The three reserves cover ${rupees(s.crr + s.sp + s.gr)} of the ${rupees(s.value)}, so ${rupees(u.pl)} comes from the Profit and Loss Account, leaving ${rupees(answer)}.`,
      answer,
      errors: [
        err(s.pl, 'Left the Profit and Loss Account untouched.', `The other reserves cover only ${rupees(s.crr + s.sp + s.gr)} of the bonus.`, true),
        err(s.pl - s.value, 'Charged the whole bonus to the Profit and Loss Account.', 'It is the last source used, for the shortfall only.'),
        err(s.pl - (s.value - s.gr), 'Used only the General Reserve before the Profit and Loss Account.', 'The Capital Redemption Reserve and the Securities Premium come first.'),
        err(s.pl - (s.value - s.crr - s.sp), 'Skipped the General Reserve.', 'The stated order takes the General Reserve before the Profit and Loss Account.'),
      ],
    });
  },
  verify(q) {
    const f = readBonusTable(tableAt(q));
    const r = readBonusRatio(q.prompt.text);
    if (r === null) return false;
    const value = (f.n * f.face * r[0]) / r[1];
    return near(q.answer, f.crr + f.sp + f.gr + f.pl - value) && q.answer < f.pl;
  },
};

// ---------------------------------------------------------------- c2: the securities premium test

export const premiumCashTestTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-premium-cash-test', 'c2', 'numeric', 'complex', 4),
  generate(rng) {
    const s = pickBonus(rng);
    const listed = rng.bool();
    const other = Math.round((s.value * rng.int(8, 20)) / 100 / 1000) * 1000;
    const usable = listed ? s.sp : s.sp + other;
    const answer = s.value - s.crr - usable;
    const wrongClass = listed ? s.value - s.crr - s.sp - other : s.value - s.crr - s.sp;
    return numericBody({
      prompt: rich(`${s.company}, ${listed ? 'a listed company' : 'an unlisted company'}, issues ${bonusWords(s.a, s.b)}, as fully paid, with the minimum reduction in its free reserves. How much of its free reserves must it use?`, [
        factsTable(
          [
            ['Equity shares in issue, fully paid', grouped(s.n)],
            ['Face value per share', rupees(s.face)],
            ['Capital Redemption Reserve', rupees(s.crr)],
            ['Securities Premium collected in cash', rupees(s.sp)],
            ['Securities Premium not collected in cash', rupees(other)],
            ['General Reserve', rupees(s.gr + other)],
            ['Profit and Loss Account (credit balance)', rupees(s.pl)],
          ],
          'Before the bonus issue',
        ),
      ]),
      conventions: [RESOLVED, 'Free reserves here are the General Reserve and the Profit and Loss Account.', WHOLE_ANSWER],
      hints: ['Value the bonus at face value.', 'Is the company listed? That decides how much of the premium can be used.'],
      working: [
        { title: 'Bonus at face value', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Securities premium usable', text: listed ? `Only the part collected in cash: ${rupees(s.sp)}` : `All of it, since the company is unlisted: ${rupees(s.sp)} + ${rupees(other)} = ${rupees(s.sp + other)}` },
        { title: 'Free reserves needed', text: `${rupees(s.value)} - ${rupees(s.crr)} - ${rupees(usable)} = ${rupees(answer)}` },
      ],
      explanation: listed
        ? `A listed company may use only securities premium collected in cash, so ${rupees(usable)} is usable and free reserves must find ${rupees(answer)}.`
        : `The Act does not ask that securities premium be collected in cash; that test binds listed companies. So all ${rupees(usable)} is usable and free reserves must find ${rupees(answer)}.`,
      answer,
      errors: [
        err(wrongClass, listed ? 'Used the premium not collected in cash.' : 'Applied the cash test to an unlisted company.', listed ? 'For a listed company, only premium collected in cash may fund a bonus issue.' : 'The cash test binds listed companies; for an unlisted company the whole premium may be used.', true),
        err(s.value, 'Charged the whole bonus to free reserves.', 'The Capital Redemption Reserve and the usable premium come first.'),
        err(s.value - usable, 'Left out the Capital Redemption Reserve.', 'It may be used for fully paid bonus shares.'),
        err(s.value - s.crr, 'Left out the Securities Premium altogether.', 'At least the part collected in cash may be used.'),
      ],
    });
  },
  verify(q) {
    const tb = tableAt(q);
    const t = q.prompt.text;
    const r = readBonusRatio(t);
    const listed = /a listed company/.test(t);
    if (r === null || (!listed && !/an unlisted company/.test(t))) return false;
    const value = (factOf(tb, 'Equity shares in issue') * factOf(tb, 'Face value') * r[0]) / r[1];
    const premium = factOf(tb, 'Securities Premium collected') + (listed ? 0 : factOf(tb, 'Securities Premium not'));
    return near(q.answer, value - factOf(tb, 'Capital Redemption') - premium);
  },
};

// ---------------------------------------------------------------- c4: partly paid shares

/** Paid per share, by face value. */
export const pickPaid = (rng: Rng, face: number) => (face === 10 ? rng.pick([5, 6, 7, 8]) : rng.pick([60, 70, 75, 80]));

export const partlyPaidTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-partly-paid-bonus', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const face = rng.bool(0.75) ? 10 : 100;
    const n = (face === 10 ? 5000 : 500) * rng.int(4, 40);
    const paid = pickPaid(rng, face);
    const unpaid = face - paid;
    const answer = n * unpaid;
    const part = (lo: number, hi: number) => (answer * rng.int(lo, hi)) / 100;
    const crr = Math.round(part(10, 30) / 1000) * 1000;
    const sp = Math.round(part(10, 30) / 1000) * 1000;
    const gr = answer + Math.round(part(20, 90) / 1000) * 1000;
    return numericBody({
      prompt: rich(`${company} resolves to make its partly paid equity shares fully paid by applying a bonus to the amount unpaid on them. How much must it take from its General Reserve?`, [
        factsTable(
          [
            ['Equity shares in issue', grouped(n)],
            ['Face value per share', rupees(face)],
            ['Called up and paid per share', rupees(paid)],
            ['Capital Redemption Reserve', rupees(crr)],
            ['Securities Premium (collected in cash)', rupees(sp)],
            ['General Reserve', rupees(gr)],
          ],
          'Before the bonus',
        ),
      ]),
      conventions: ['The articles allow the bonus and the general meeting has authorised it.', WHOLE_ANSWER],
      hints: ['How much is unpaid on each share?', 'Which reserves may pay up an amount unpaid on shares already held?'],
      working: [
        { title: 'Unpaid per share', text: `${rupees(face)} - ${rupees(paid)} = ${rupees(unpaid)}` },
        { title: 'Bonus needed', text: `${grouped(n)} × ${rupees(unpaid)} = ${rupees(answer)}` },
      ],
      explanation: `The Capital Redemption Reserve and the Securities Premium may be used only for unissued shares issued as fully paid bonus shares, so the whole ${rupees(answer)} comes from free reserves.`,
      answer,
      errors: [
        err(answer - crr - sp, 'Used the Capital Redemption Reserve and the Securities Premium first.', 'Those two cannot pay up an amount unpaid on existing shares; only free reserves can.', true),
        err(n * paid, 'Charged the amount already paid.', 'The bonus covers what is unpaid, not what has been paid.'),
        err(n * face, 'Charged the full face value.', `Each share needs only ${rupees(unpaid)} more.`),
        err(answer - sp, 'Used the Securities Premium first.', 'Securities premium cannot pay up an amount unpaid on existing shares.'),
      ],
    });
  },
  verify(q) {
    const tb = tableAt(q);
    return near(q.answer, factOf(tb, 'Equity shares in issue') * (factOf(tb, 'Face value') - factOf(tb, 'Called up')));
  },
};

// ---------------------------------------------------------------- c5: authorised capital

export const authorisedIncreaseTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-authorised-increase', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const s = pickBonus(rng);
    const unused = Math.floor((s.bs * rng.int(20, 80)) / 100 / 100) * 100;
    const auth = s.n + unused;
    const answer = (s.n + s.bs - auth) * s.face;
    if (unused <= 0) return null;
    return numericBody({
      prompt: rich(`${s.company} has authorised capital of ${grouped(auth)} equity shares of ${rupees(s.face)} each and has issued ${grouped(s.n)} of them, fully paid. It now plans to issue ${bonusWords(s.a, s.b)}. Find the smallest increase in authorised capital, in rupees, that the issue needs.`),
      conventions: ['The company has equity shares only.', 'The articles allow the issue and the general meeting has authorised it.', WHOLE_ANSWER],
      hints: ['Find the issued capital after the bonus.', 'Part of the bonus fits inside the authorised capital not yet used.'],
      working: [
        { title: 'Issued capital after the bonus', text: `(${grouped(s.n)} + ${grouped(s.bs)}) × ${rupees(s.face)} = ${rupees((s.n + s.bs) * s.face)}` },
        { title: 'Authorised capital now', text: `${grouped(auth)} × ${rupees(s.face)} = ${rupees(auth * s.face)}` },
        { title: 'Smallest increase', text: `${rupees((s.n + s.bs) * s.face)} - ${rupees(auth * s.face)} = ${rupees(answer)}` },
      ],
      explanation: `Issued capital may not exceed authorised capital. After the bonus it will be ${rupees((s.n + s.bs) * s.face)}, so authorised capital of ${rupees(auth * s.face)} must rise by at least ${rupees(answer)}.`,
      answer,
      errors: [
        err(s.value, 'Raised it by the whole bonus.', `That is more than needed: ${rupees(unused * s.face)} of authorised capital is still unused.`, true),
        err((s.n + s.bs) * s.face, 'Gave the issued capital after the bonus.', 'The question asks how much authorised capital must rise, not its new level.'),
        err(unused * s.face, 'Gave the authorised capital still unused.', 'That is the part of the bonus that needs no increase.'),
        err(s.bs - unused, 'Gave the number of shares instead of the rupee amount.', `Multiply the extra shares by the face value of ${rupees(s.face)}.`),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const r = readBonusRatio(t);
    const auth = numberAfter(t, /capital of ([\d,]+) equity/);
    const n = numberAfter(t, /has issued ([\d,]+) of them/);
    const face = numberAfter(t, /shares of ₹ ([\d,]+) each/);
    return r !== null && near(q.answer / face, n + (n * r[0]) / r[1] - auth);
  },
};

// ---------------------------------------------------------------- c6: what renouncing does to a holding

const EX_COUNT = 'Give the percentage of the enlarged capital.';

export const dilutionTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-dilution-percent', 'c6', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const [holder] = pickHolders(rng);
    const r = pickRights(rng);
    const n = r.o * 5000 * rng.int(2, 10);
    const h = r.o * 100 * rng.int(4, 15);
    const newShares = (n / r.o) * r.n;
    const taken = (h / r.o) * r.n;
    const answer = (h / (n + newShares)) * 100;
    return numericBody({
      unit: 'percent',
      prompt: rich(`${company} has ${grouped(n)} equity shares in issue and makes a rights issue of ${rightsWords(r.n, r.o)}. ${holder} holds ${shares(h)} and renounces every right in favour of an outsider. What percentage of the company’s equity will ${holder} hold after the issue?`),
      conventions: ['All the rights shares are subscribed, by the holders or by those to whom rights are renounced.', EX_COUNT, ROUND_2],
      hints: ['Find the total shares after the issue.', `${holder} keeps the old shares only.`],
      working: [
        { title: 'New shares', text: `${grouped(n)} ÷ ${r.o} × ${r.n} = ${grouped(newShares)}` },
        { title: 'Shares after the issue', text: `${grouped(n)} + ${grouped(newShares)} = ${grouped(n + newShares)}` },
        { title: 'Holding', text: `${grouped(h)} ÷ ${grouped(n + newShares)} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `${holder} still owns ${grouped(h)} shares, but the total has grown to ${grouped(n + newShares)}, so the holding falls from ${((h / n) * 100).toFixed(2)}% to ${answer.toFixed(2)}%. Subscribing would have kept the old percentage.`,
      answer,
      errors: [
        err((h / n) * 100, 'Kept the old percentage.', 'That holds only for a shareholder who takes up the rights; renouncing dilutes the holding.', true),
        err(((h + taken) / n) * 100, 'Added the rights shares to the holding and kept the old total.', `${holder} gave those shares up, and the total has grown.`),
        err((taken / (n + newShares)) * 100, 'Counted only the rights shares.', `The rights shares went to someone else; ${holder} keeps the old shares.`),
        err((h / newShares) * 100, 'Divided by the new shares alone.', 'The percentage is of all the shares after the issue.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /(\d+) new shares? for every (\d+) shares held/.exec(t);
    const n = numberAfter(t, /has ([\d,]+) equity shares/);
    const h = numberAfter(t, /holds ([\d,]+) shares/);
    if (m === null) return false;
    const total = n * (1 + Number(m[1]) / Number(m[2]));
    return Math.abs(q.answer - (100 * h) / total) < 0.0051;
  },
};

// ---------------------------------------------------------------- c7: ex-right price and value of a right

export const exRightTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-ex-right-price', 'c7', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const r = pickRights(rng);
    const total = r.o * r.cum + r.n * r.issue;
    return numericBody({
      prompt: rich(rng.pick([`${company} makes the rights offer below. Find the theoretical ex-right price of a share.`, `Work out the ex-right market price of a share of ${company} after the rights offer below.`]), [rightsTable(r)]),
      conventions: ['The ex-right price is theoretical: it is worked from the cum-right price and the issue price.', WHOLE_ANSWER],
      hints: [`Take a block of ${r.o} old shares and the ${r.n} new ${r.n === 1 ? 'share' : 'shares'} it brings.`, 'Add their value, then divide by the shares in the block.'],
      working: [
        { title: 'Old shares', text: `${r.o} × ${rupees(r.cum)} = ${rupees(r.o * r.cum)}` },
        { title: 'New shares', text: `${r.n} × ${rupees(r.issue)} = ${rupees(r.n * r.issue)}` },
        { title: 'Ex-right price', text: `${rupees(total)} ÷ ${r.o + r.n} = ${rupees(r.ex)}` },
      ],
      explanation: `A block of ${r.o + r.n} shares is worth ${rupees(total)} after the issue, so each is worth ${rupees(r.ex)}.`,
      answer: r.ex,
      errors: [
        err((r.cum + r.issue) / 2, 'Took the plain average of the two prices.', `The average must be weighted by the ${r.o} old and ${r.n} new shares.`, true),
        err((r.n * r.cum + r.o * r.issue) / (r.o + r.n), 'Swapped the weights.', `The cum-right price applies to the ${r.o} old shares, the issue price to the ${r.n} new.`),
        err((r.o * r.cum + r.n * r.face) / (r.o + r.n), 'Used face value in place of the issue price.', 'New shares bring in the issue price.'),
        err(r.cum - r.issue, 'Took the difference between the two prices.', 'The ex-right price is an average of the two, not their gap.'),
      ],
    });
  },
  verify(q) {
    const r = readRights(tableAt(q));
    return r !== null && r.cum > q.answer && q.answer > r.issue && near(q.answer * (r.o + r.n), r.o * r.cum + r.n * r.issue);
  },
};

export const valueOfRightTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-value-of-right', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const r = pickRights(rng);
    const answer = r.cum - r.ex;
    return numericBody({
      prompt: rich(`${company} makes the rights offer below. Find the value of a right, per existing share held.`, [rightsTable(r)]),
      conventions: [RIGHT_VALUE, WHOLE_ANSWER],
      hints: ['Find the ex-right price first.', 'The right is worth the fall in price that it makes up for.'],
      working: [
        { title: 'Ex-right price', text: `(${r.o} × ${rupees(r.cum)} + ${r.n} × ${rupees(r.issue)}) ÷ ${r.o + r.n} = ${rupees(r.ex)}` },
        { title: 'Value of a right', text: `${rupees(r.cum)} - ${rupees(r.ex)} = ${rupees(answer)}` },
      ],
      explanation: `Each old share falls from ${rupees(r.cum)} to ${rupees(r.ex)}, and the right attached to it is worth that ${rupees(answer)}.`,
      answer,
      errors: [
        err(r.ex - r.issue, 'Gave the value per new share.', `${rupees(r.ex - r.issue)} is the value of the right to one new share; the question asks per existing share.`, true),
        err(r.cum - r.issue, 'Took the cum-right price less the issue price.', 'The comparison is with the ex-right price, not the issue price.'),
        err(r.ex, 'Gave the ex-right price.', 'That is one step of the working; the value of a right is the fall in price.'),
        err(r.issue - r.face, 'Gave the premium on the issue.', 'The premium is the excess of the issue price over face value; it does not measure the right.'),
      ],
    });
  },
  verify(q) {
    const r = readRights(tableAt(q));
    return r !== null && near(q.answer, ((r.cum - r.issue) * r.n) / (r.o + r.n));
  },
};

export const renunciationTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-renunciation-receipt', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const [holder, buyer] = pickHolders(rng);
    const r = pickRights(rng);
    const h = r.o * 100 * rng.int(2, 20);
    const taken = (h / r.o) * r.n;
    const v = r.cum - r.ex;
    const answer = h * v;
    return numericBody({
      prompt: rich(`${holder} holds ${shares(h)} in ${company} and renounces all the rights on them in favour of ${buyer}. Assuming a fair market, how much should ${holder} receive from ${buyer}?`, [rightsTable(r)]),
      conventions: [RIGHT_VALUE, 'A fair price for the rights is the fall in the value of the holding caused by the issue.', WHOLE_ANSWER],
      hints: ['Find the value of a right per share held.', `It applies to each of the ${grouped(h)} shares held.`],
      working: [
        { title: 'Ex-right price', text: `(${r.o} × ${rupees(r.cum)} + ${r.n} × ${rupees(r.issue)}) ÷ ${r.o + r.n} = ${rupees(r.ex)}` },
        { title: 'Value of a right', text: `${rupees(r.cum)} - ${rupees(r.ex)} = ${rupees(v)}` },
        { title: 'Amount receivable', text: `${grouped(h)} × ${rupees(v)} = ${rupees(answer)}` },
      ],
      explanation: `The holding falls in value by ${rupees(v)} a share, ${rupees(answer)} in all. ${buyer} pays that for the right to ${shares(taken)}, then ${rupees(r.issue)} each to the company, and so holds them at an average cost of ${rupees(r.ex)}, the ex-right price.`,
      answer,
      errors: [
        err(taken * v, 'Applied the value per existing share to the new shares.', `The ${rupees(v)} is per existing share, so it is multiplied by the ${grouped(h)} shares held.`, true),
        err(taken * (r.cum - r.issue), 'Charged the full gap between the cum-right and issue prices on each new share.', 'The buyer ends up with shares worth the ex-right price, not the cum-right price.'),
        err(h * (r.ex - r.issue), 'Applied the value per new share to the existing shares.', 'The value per new share goes with the number of new shares.'),
        err(taken * r.issue, 'Gave what the new shares cost at the issue price.', 'That is paid to the company, not to the holder who renounces.'),
      ],
    });
  },
  verify(q) {
    const r = readRights(tableAt(q));
    const h = numberAfter(q.prompt.text, /holds ([\d,]+) shares/);
    if (r === null) return false;
    const taken = (h / r.o) * r.n;
    // The buyer's average cost per new share must come to the ex-right price.
    return near((q.answer + taken * r.issue) / taken, r.ex);
  },
};

// ---------------------------------------------------------------- c8: money raised and capital after both issues

export const rightsProceedsTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-rights-proceeds', 'c8', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const r = pickRights(rng, { premium: true });
    const n = r.o * (r.face === 10 ? 2000 : 200) * rng.int(2, 30);
    const k = (n / r.o) * r.n;
    return numericBody({
      prompt: rich(`${company} has ${grouped(n)} equity shares in issue and makes the rights offer below. How much cash will it raise?`, [rightsTable(r)]),
      conventions: [ALL_TAKEN, WHOLE_ANSWER],
      hints: ['Find the number of new shares.', 'Each one brings in the issue price.'],
      working: [
        { title: 'New shares', text: `${grouped(n)} ÷ ${r.o} × ${r.n} = ${grouped(k)}` },
        { title: 'Cash raised', text: `${grouped(k)} × ${rupees(r.issue)} = ${rupees(k * r.issue)}` },
      ],
      explanation: `${grouped(k)} new shares at ${rupees(r.issue)} bring in ${rupees(k * r.issue)}, of which ${rupees(k * r.face)} is share capital and ${rupees(k * (r.issue - r.face))} is securities premium.`,
      answer: k * r.issue,
      errors: [
        err(k * r.face, 'Used face value.', 'Face value gives the credit to share capital; the cash raised is at the issue price.', true),
        err(k * r.cum, 'Used the cum-right market price.', 'New shares are sold at the issue price.'),
        err(n * r.issue, 'Charged every existing share.', `Only ${r.n} new for every ${r.o} held are issued.`),
        err(k * (r.issue - r.face), 'Gave the premium alone.', 'The premium is only part of what comes in.'),
      ],
    });
  },
  verify(q) {
    const r = readRights(tableAt(q));
    const n = numberAfter(q.prompt.text, /has ([\d,]+) equity shares/);
    return r !== null && near(q.answer / r.issue, (n * r.n) / r.o);
  },
};

export const capitalAfterBothTemplate: Template<NumericQuestion> = {
  ...meta('A22.num-capital-after-bonus-rights', 'c8', 'numeric', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const [a, b] = pickBonusRatio(rng);
    const r = pickRights(rng, { premium: true });
    const n = b * r.o * (r.face === 10 ? 1000 : 100) * rng.int(1, 6);
    const bs = (n / b) * a;
    const k = ((n + bs) / r.o) * r.n;
    const answer = (n + bs + k) * r.face;
    const onOld = (n / r.o) * r.n;
    return numericBody({
      prompt: rich(`${company} has ${grouped(n)} fully paid equity shares of ${rupees(r.face)} each. It first issues ${bonusWords(a, b)}, as fully paid. It then makes a rights issue of ${rightsWords(r.n, r.o)} on the date of the offer, at ${rupees(r.issue)} a share. Find the equity share capital after both issues.`),
      conventions: [ALL_TAKEN, 'The bonus shares carry rights like the other shares.', RESOLVED, WHOLE_ANSWER],
      hints: ['Take the issues in order: the bonus shares count when the rights are offered.', 'Share capital records face value, whatever the issue price.'],
      working: [
        { title: 'Bonus shares', text: `${grouped(n)} ÷ ${b} × ${a} = ${grouped(bs)}` },
        { title: 'Rights shares', text: `${grouped(n + bs)} ÷ ${r.o} × ${r.n} = ${grouped(k)}` },
        { title: 'Share capital', text: `${grouped(n + bs + k)} × ${rupees(r.face)} = ${rupees(answer)}` },
      ],
      explanation: `The ${grouped(k)} rights shares are worked on the ${grouped(n + bs)} shares held on the date of the offer, and all shares enter capital at ${rupees(r.face)}: ${rupees(answer)}. The premium goes to the Securities Premium Account.`,
      answer,
      errors: [
        err((n + bs + onOld) * r.face, 'Worked the rights on the shares held before the bonus.', 'The rights go with the shares held on the date of the offer, bonus shares included.', true),
        err((n + bs) * r.face + k * r.issue, 'Credited share capital with the issue price of the rights shares.', 'The premium goes to the Securities Premium Account.'),
        err((n + bs) * r.face, 'Left out the rights issue.', 'Rights shares add to share capital too.'),
        err((n + k) * r.face, 'Left out the bonus shares.', 'Bonus shares add to share capital at face value.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const br = readBonusRatio(t);
    const m = /(\d+) new shares? for every (\d+) shares held/.exec(t);
    const n = numberAfter(t, /has ([\d,]+) fully paid/);
    const face = numberAfter(t, /shares of ₹ ([\d,]+) each/);
    if (br === null || m === null) return false;
    return near(q.answer, n * (1 + br[0] / br[1]) * (1 + Number(m[1]) / Number(m[2])) * face);
  },
};

export const numericTemplates: Template[] = [
  bonusSharesTemplate,
  bookValueTemplate,
  bonusValueTemplate,
  minFreeReservesTemplate,
  plLeftTemplate,
  premiumCashTestTemplate,
  partlyPaidTemplate,
  authorisedIncreaseTemplate,
  dilutionTemplate,
  exRightTemplate,
  valueOfRightTemplate,
  renunciationTemplate,
  rightsProceedsTemplate,
  capitalAfterBothTemplate,
];
