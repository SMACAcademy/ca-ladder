/**
 * A22 journal-entry templates and sets: charging reserves with a bonus, issuing the bonus shares, using
 * a bonus to make partly paid shares fully paid, rights shares at par and at a premium, and three linked
 * sets. Each `verify` rebuilds the expected lines from the figures printed in the prompt.
 */
import type { EntryLine, EntryQuestion, NumericQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { entryBody } from '../shared/accountsBody';
import { pickPaid } from './A22.numeric';
import {
  AC,
  ALL_TAKEN,
  BY_BANK,
  ORDER,
  ORDER_USABLE,
  RESOLVED,
  WHOLE,
  WHOLE_ANSWER,
  allEntriesOk,
  bonusLines,
  bonusTable,
  bonusWords,
  buildParts,
  cr,
  dr,
  entryOk,
  err,
  factOf,
  factsTable,
  grouped,
  meta,
  near,
  numberAfter,
  numericBody,
  pickBonus,
  pickCompany,
  pickRights,
  readBonusRatio,
  readBonusTable,
  readRights,
  rightsTable,
  rightsWords,
  rupees,
  rupeesIn,
  shares,
  sumOf,
  reservesUsed,
} from './A22.shared';

const tableAt = (q: { prompt: { tables?: EntryQuestion['prompt']['tables'] } }, i = 0) => q.prompt.tables?.[i];

/** The bonus value and expected lines from a printed reserves table and ratio. */
function bonusFrom(q: { prompt: EntryQuestion['prompt'] }, text = q.prompt.text) {
  const f = readBonusTable(tableAt(q));
  const r = readBonusRatio(text);
  if (r === null) return null;
  const value = (f.n * f.face * r[0]) / r[1];
  return { f, value, lines: bonusLines(reservesUsed(value, f), value) };
}

// ---------------------------------------------------------------- c3: entries for a fully paid bonus

export const entryBonusProvisionTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-bonus-provision', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const s = pickBonus(rng);
    const gr = s.value + 1000 * rng.int(10, 60);
    return entryBody(rng, {
      prompt: rich(`${s.company} has ${grouped(s.n)} fully paid equity shares of ${rupees(s.face)} each and a General Reserve of ${rupees(gr)}. It sanctions a bonus issue of ${bonusWords(s.a, s.b)}, out of the General Reserve. Pass the journal entry for the sanction of the bonus.`),
      conventions: [RESOLVED, 'The bonus shares are issued as fully paid.', WHOLE],
      hints: ['Value the bonus at face value.', 'The bonus is first set aside in a Bonus to Shareholders Account.'],
      working: [
        { title: 'Bonus shares', text: `${grouped(s.n)} ÷ ${s.b} × ${s.a} = ${grouped(s.bs)}` },
        { title: 'Amount', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
      ],
      explanation: `The General Reserve is reduced by ${rupees(s.value)}, which now stands in the Bonus to Shareholders Account until the shares are issued.`,
      answer: [dr(AC.genRes, s.value), cr(AC.bonus, s.value)],
      narration: `Being a bonus of ${bonusWords(s.a, s.b)} sanctioned out of the General Reserve.`,
      distractors: [AC.capital, AC.bank, AC.dividend],
      errors: [
        err([dr(AC.genRes, gr), cr(AC.bonus, gr)], 'Transferred the whole General Reserve.', `Only the face value of the bonus shares, ${rupees(s.value)}, is needed.`, true),
        err([dr(AC.bonus, s.value), cr(AC.genRes, s.value)], 'Reversed the debit and the credit.', 'The reserve goes down, so it is debited.'),
        err([dr(AC.bank, s.value), cr(AC.bonus, s.value)], 'Debited the bank.', 'A bonus issue is free of cost; no money comes in.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const r = readBonusRatio(t);
    const n = numberAfter(t, /has ([\d,]+) fully paid/);
    const face = numberAfter(t, /shares of ₹ ([\d,]+) each/);
    if (r === null) return false;
    const v = (n * face * r[0]) / r[1];
    return entryOk(q, [dr(AC.genRes, v), cr(AC.bonus, v)]);
  },
};

export const entryBonusIssueTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-bonus-issue', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const s = pickBonus(rng);
    const market = s.face * rng.int(2, 5);
    return entryBody(rng, {
      prompt: rich(`${s.company}, whose shares are quoted at ${rupees(market)}, has transferred the amount needed to its Bonus to Shareholders Account. It now allots ${grouped(s.bs)} fully paid bonus equity shares of ${rupees(s.face)} each. Pass the journal entry for the issue of the bonus shares.`),
      conventions: [WHOLE],
      hints: ['Close the Bonus to Shareholders Account.', 'Share capital is credited at face value.'],
      working: [{ title: 'Amount', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` }],
      explanation: `The Bonus to Shareholders Account is closed by crediting Equity Share Capital with ${rupees(s.value)}. Reserves have now become share capital.`,
      answer: [dr(AC.bonus, s.value), cr(AC.capital, s.value)],
      narration: `Being the issue of ${shares(s.bs)} as fully paid bonus shares.`,
      distractors: [AC.premium, AC.bank, AC.genRes],
      errors: [
        err([dr(AC.bonus, s.bs * market), cr(AC.capital, s.bs * market)], 'Valued the bonus shares at the market price.', 'Share capital records face value.', true),
        err([dr(AC.capital, s.value), cr(AC.bonus, s.value)], 'Reversed the debit and the credit.', 'Share capital rises, so it is credited.'),
        err([dr(AC.bonus, s.value), cr(AC.bank, s.value)], 'Treated the bonus as paid in cash.', 'Bonus shares are issued, not paid out; no cash leaves the company.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const k = numberAfter(t, /allots ([\d,]+) fully paid/) * numberAfter(t, /shares of ₹ ([\d,]+) each/);
    return entryOk(q, [dr(AC.bonus, k), cr(AC.capital, k)]);
  },
};

export const entryBonusSequenceTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-bonus-sequence', 'c3', 'entry', 'medium', 3, 2),
  generate(rng) {
    const s = pickBonus(rng);
    const u = reservesUsed(s.value, s);
    return entryBody(rng, {
      prompt: rich(`${s.company} sanctions a bonus issue of ${bonusWords(s.a, s.b)}, as fully paid. Pass the journal entry for the sanction of the bonus.`, [bonusTable(s)]),
      conventions: [RESOLVED, ORDER, WHOLE],
      hints: ['Value the bonus at face value.', 'Take the reserves in the stated order, each until it is used up or the bonus is covered.'],
      working: [
        { title: 'Bonus at face value', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Reserves used', text: `Capital Redemption Reserve ${rupees(u.crr)}; Securities Premium ${rupees(u.sp)}; General Reserve ${rupees(u.gr)}; Profit and Loss Account ${rupees(u.pl)}` },
      ],
      explanation: `The Capital Redemption Reserve and the Securities Premium are used up first, because they cannot pay a dividend. The remaining ${rupees(u.gr + u.pl)} comes from free reserves, the General Reserve first.`,
      answer: bonusLines(u, s.value),
      narration: `Being a bonus of ${bonusWords(s.a, s.b)} sanctioned, using reserves in the order resolved.`,
      distractors: [AC.pl, AC.capital, AC.reval, AC.bank],
      errors: [
        err([...(Math.min(s.value, s.gr) > 0 ? [dr(AC.genRes, Math.min(s.value, s.gr))] : []), ...(s.value > s.gr ? [dr(AC.pl, s.value - s.gr)] : []), cr(AC.bonus, s.value)], 'Used free reserves only.', 'The aim is the least reduction in free reserves, so the other two reserves go first.', true),
        err(bonusLines(u, s.value).map((l) => (l.side === 'cr' ? { ...l, account: AC.capital } : l)), 'Credited share capital at once.', 'The question asks for the sanction: the amount stands in the Bonus to Shareholders Account until the shares are issued.'),
        err([dr(AC.crr, u.crr), dr(AC.premium, u.sp), dr(AC.pl, u.gr + u.pl), cr(AC.bonus, s.value)], 'Used the Profit and Loss Account before the General Reserve.', 'The stated order takes the General Reserve first.'),
      ],
    });
  },
  verify(q) {
    const b = bonusFrom(q);
    return b !== null && entryOk(q, b.lines);
  },
};

// ---------------------------------------------------------------- c2: what may not be used

export const entryBonusExclusionsTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-bonus-exclusions', 'c2', 'entry', 'complex', 4, 2),
  generate(rng) {
    const s = pickBonus(rng);
    const u = reservesUsed(s.value, s);
    const other = 1000 * rng.int(5, 25);
    const spAll = s.sp + other;
    const w = reservesUsed(s.value, { ...s, sp: spAll });
    // The slip that spends the Revaluation Reserve before the free reserves.
    const v = reservesUsed(s.value, { crr: s.crr, sp: s.sp, gr: s.reval, pl: s.gr + s.pl });
    const fromGr = Math.min(v.pl, s.gr);
    const revalLines = [dr(AC.crr, v.crr), dr(AC.premium, v.sp), dr(AC.reval, v.gr), ...(fromGr > 0 ? [dr(AC.genRes, fromGr)] : []), ...(v.pl > fromGr ? [dr(AC.pl, v.pl - fromGr)] : []), cr(AC.bonus, s.value)];
    return entryBody(rng, {
      prompt: rich(`${s.company}, a listed company, sanctions a bonus issue of ${bonusWords(s.a, s.b)}, as fully paid. Pass the journal entry for the sanction of the bonus.`, [
        factsTable(
          [
            ['Equity shares in issue, fully paid', grouped(s.n)],
            ['Face value per share', rupees(s.face)],
            ['Capital Redemption Reserve', rupees(s.crr)],
            ['Securities Premium collected in cash', rupees(s.sp)],
            ['Securities Premium not collected in cash', rupees(other)],
            ['Revaluation Reserve', rupees(s.reval)],
            ['General Reserve', rupees(s.gr)],
            ['Profit and Loss Account (credit balance)', rupees(s.pl)],
          ],
          'Before the bonus issue',
        ),
      ]),
      conventions: [RESOLVED, ORDER_USABLE, WHOLE],
      hints: ['Two balances in the table cannot be capitalised here. Which, and why?', 'Then take the rest in the stated order.'],
      working: [
        { title: 'Bonus at face value', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Left out', text: `Revaluation Reserve ${rupees(s.reval)}, and securities premium not collected in cash ${rupees(other)}` },
        { title: 'Reserves used', text: `Capital Redemption Reserve ${rupees(u.crr)}; Securities Premium ${rupees(u.sp)}; General Reserve ${rupees(u.gr)}; Profit and Loss Account ${rupees(u.pl)}` },
      ],
      explanation: `A bonus issue may not capitalise a revaluation reserve, and a listed company may use only securities premium collected in cash. So the Securities Premium Account is debited with ${rupees(u.sp)}, and free reserves find ${rupees(u.gr + u.pl)}.`,
      answer: bonusLines(u, s.value),
      narration: `Being a bonus of ${bonusWords(s.a, s.b)} sanctioned out of the reserves available for it.`,
      distractors: [AC.pl, AC.reval, AC.capital, AC.bank],
      errors: [
        err(bonusLines(w, s.value), 'Used the premium not collected in cash.', 'A listed company may use only securities premium collected in cash.', true),
        err(revalLines, 'Used the Revaluation Reserve.', 'No bonus shares may be issued by capitalising reserves created by revaluation of assets.'),
      ],
    });
  },
  verify(q) {
    const tb = tableAt(q);
    const r = readBonusRatio(q.prompt.text);
    if (r === null) return false;
    const value = (factOf(tb, 'Equity shares in issue') * factOf(tb, 'Face value') * r[0]) / r[1];
    const res = { crr: factOf(tb, 'Capital Redemption'), sp: factOf(tb, 'Securities Premium collected'), gr: factOf(tb, 'General Reserve'), pl: factOf(tb, 'Profit and Loss') };
    return entryOk(q, bonusLines(reservesUsed(value, res), value));
  },
};

// ---------------------------------------------------------------- c4: making partly paid shares fully paid

const STAGES = [
  { key: 'sanction', ask: 'Pass the journal entry for the sanction of the bonus.' },
  { key: 'call', ask: 'Pass the journal entry for making the final call due.' },
  { key: 'adjust', ask: 'Pass the journal entry that applies the bonus to the final call.' },
] as const;

export const entryPartlyPaidTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-partly-paid-bonus', 'c4', 'entry', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const face = rng.bool(0.75) ? 10 : 100;
    const n = (face === 10 ? 5000 : 500) * rng.int(4, 40);
    const paid = pickPaid(rng, face);
    const unpaid = face - paid;
    const amt = n * unpaid;
    const stage = rng.pick(STAGES);
    const lead = `${company} has ${grouped(n)} equity shares of ${rupees(face)} each, ${rupees(paid)} called up and paid. It resolves to make them fully paid with a bonus of ${rupees(amt)} out of its General Reserve, applied to a final call of ${rupees(unpaid)} a share. ${stage.ask}`;
    const common = {
      prompt: rich(lead),
      conventions: ['The articles allow the bonus and the general meeting has authorised it.', 'No cash is received from shareholders.', WHOLE],
      hints: ['Three entries are needed: sanction the bonus, make the call due, apply the bonus to the call.', 'Which of the three does the question ask for?'],
      working: [{ title: 'Amount', text: `${grouped(n)} × ${rupees(unpaid)} = ${rupees(amt)}` }],
    };
    if (stage.key === 'sanction') {
      return entryBody(rng, {
        ...common,
        explanation: `The General Reserve is reduced by ${rupees(amt)}, which stands in the Bonus to Shareholders Account until it is applied to the final call.`,
        answer: [dr(AC.genRes, amt), cr(AC.bonus, amt)],
        narration: 'Being a bonus sanctioned out of the General Reserve to make the shares fully paid.',
        distractors: [AC.finalCall, AC.capital, AC.premium],
        errors: [
          err([dr(AC.genRes, amt), cr(AC.capital, amt)], 'Credited share capital at once.', 'The sanction goes to the Bonus to Shareholders Account; capital is credited when the call falls due.', true),
          err([dr(AC.premium, amt), cr(AC.bonus, amt)], 'Used the Securities Premium.', 'Securities premium cannot pay up an amount unpaid on existing shares.'),
          err([dr(AC.genRes, n * paid), cr(AC.bonus, n * paid)], 'Used the amount already paid.', `The bonus covers the ${rupees(unpaid)} a share still unpaid.`),
        ],
      });
    }
    if (stage.key === 'call') {
      return entryBody(rng, {
        ...common,
        explanation: `The final call of ${rupees(amt)} falls due, so share capital rises to the full face value. No cash comes in: the bonus will meet the call.`,
        answer: [dr(AC.finalCall, amt), cr(AC.capital, amt)],
        narration: `Being the final call of ${rupees(unpaid)} a share made due on ${shares(n)}.`,
        distractors: [AC.bonus, AC.bank, AC.genRes],
        errors: [
          err([dr(AC.bank, amt), cr(AC.finalCall, amt)], 'Recorded cash from shareholders.', 'The bonus meets the call, so no cash is received.', true),
          err([dr(AC.bonus, amt), cr(AC.capital, amt)], 'Skipped the final call account.', 'The call is made due first, and the bonus is then applied to it.'),
          err([dr(AC.finalCall, n * face), cr(AC.capital, n * face)], 'Called up the full face value.', `${rupees(paid)} a share is already in share capital.`),
        ],
      });
    }
    return entryBody(rng, {
      ...common,
      explanation: `The ${rupees(amt)} held in the Bonus to Shareholders Account settles the final call for the shareholders, and both accounts are closed.`,
      answer: [dr(AC.bonus, amt), cr(AC.finalCall, amt)],
      narration: 'Being the bonus applied to the final call.',
      distractors: [AC.bank, AC.capital, AC.genRes],
      errors: [
        err([dr(AC.bonus, amt), cr(AC.bank, amt)], 'Paid the bonus out in cash.', 'A bonus is never paid in cash; here it settles the call.', true),
        err([dr(AC.finalCall, amt), cr(AC.bonus, amt)], 'Reversed the debit and the credit.', 'The final call account has a debit balance, so it is credited to close it.'),
        err([dr(AC.bank, amt), cr(AC.finalCall, amt)], 'Recorded the call as paid by the shareholders.', 'The shareholders pay nothing; the bonus meets the call.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const n = numberAfter(t, /has ([\d,]+) equity shares/);
    const [face, paid, bonus, unpaid] = rupeesIn(t);
    if (face === undefined || paid === undefined || bonus === undefined || unpaid === undefined) return false;
    const amt = n * (face - paid);
    if (!near(amt, bonus) || !near(face - paid, unpaid)) return false;
    if (/sanction of the bonus/.test(t)) return entryOk(q, [dr(AC.genRes, amt), cr(AC.bonus, amt)]);
    if (/making the final call due/.test(t)) return entryOk(q, [dr(AC.finalCall, amt), cr(AC.capital, amt)]);
    return /applies the bonus/.test(t) && entryOk(q, [dr(AC.bonus, amt), cr(AC.finalCall, amt)]);
  },
};

// ---------------------------------------------------------------- c8: rights shares

export const entryRightsParTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-rights-par', 'c8', 'entry', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const r = pickRights(rng, { premium: false });
    const n = r.o * (r.face === 10 ? 2000 : 200) * rng.int(2, 30);
    const k = (n / r.o) * r.n;
    const amt = k * r.issue;
    return entryBody(rng, {
      prompt: rich(`${company} has ${grouped(n)} fully paid equity shares of ${rupees(r.face)} each, quoted at ${rupees(r.cum)}. It makes a rights issue of ${rightsWords(r.n, r.o)} at par. Pass the journal entry for the money received.`),
      conventions: [ALL_TAKEN, BY_BANK, WHOLE],
      hints: ['Find the number of new shares.', 'A rights issue is recorded like any other issue of shares.'],
      working: [
        { title: 'New shares', text: `${grouped(n)} ÷ ${r.o} × ${r.n} = ${grouped(k)}` },
        { title: 'Money received', text: `${grouped(k)} × ${rupees(r.issue)} = ${rupees(amt)}` },
      ],
      explanation: `${grouped(k)} new shares at par bring in ${rupees(amt)}, all of it share capital. The market price does not enter the entry.`,
      answer: [dr(AC.bank, amt), cr(AC.capital, amt)],
      narration: `Being the issue of ${shares(k)} on a rights basis at par.`,
      distractors: [AC.premium, AC.bonus, AC.genRes],
      errors: [
        err([dr(AC.bank, k * r.cum), cr(AC.capital, k * r.cum)], 'Used the market price.', 'The money received is at the issue price.', true),
        err([dr(AC.bank, n * r.issue), cr(AC.capital, n * r.issue)], 'Charged every existing share.', `Only ${r.n} new for every ${r.o} held are issued.`),
        err([dr(AC.bonus, amt), cr(AC.capital, amt)], 'Treated the issue as a bonus.', 'Rights shares are paid for; the money comes through the bank.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const n = numberAfter(t, /has ([\d,]+) fully paid/);
    const m = /(\d+) new shares? for every (\d+) shares held/.exec(t);
    const face = numberAfter(t, /shares of ₹ ([\d,]+) each/);
    if (m === null) return false;
    const amt = ((n * Number(m[1])) / Number(m[2])) * face;
    return entryOk(q, [dr(AC.bank, amt), cr(AC.capital, amt)]);
  },
};

function rightsLines(r: { face: number; issue: number }, k: number): EntryLine[] {
  return [dr(AC.bank, k * r.issue), cr(AC.capital, k * r.face), cr(AC.premium, k * (r.issue - r.face))];
}

export const entryRightsPremiumTemplate: Template<EntryQuestion> = {
  ...meta('A22.entry-rights-premium', 'c8', 'entry', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const r = pickRights(rng, { premium: true });
    const n = r.o * (r.face === 10 ? 2000 : 200) * rng.int(2, 30);
    const k = (n / r.o) * r.n;
    return entryBody(rng, {
      prompt: rich(`${company} has ${grouped(n)} fully paid equity shares and makes the rights offer below. Pass the journal entry for the money received.`, [rightsTable(r)]),
      conventions: [ALL_TAKEN, BY_BANK, WHOLE],
      hints: ['Find the number of new shares.', 'Share capital takes face value; the rest of the issue price is premium.'],
      working: [
        { title: 'New shares', text: `${grouped(n)} ÷ ${r.o} × ${r.n} = ${grouped(k)}` },
        { title: 'Money received', text: `${grouped(k)} × ${rupees(r.issue)} = ${rupees(k * r.issue)}` },
        { title: 'Share capital', text: `${grouped(k)} × ${rupees(r.face)} = ${rupees(k * r.face)}` },
        { title: 'Premium', text: `${grouped(k)} × ${rupees(r.issue - r.face)} = ${rupees(k * (r.issue - r.face))}` },
      ],
      explanation: `The bank receives the issue price on ${grouped(k)} shares. Share capital takes ${rupees(k * r.face)} and the Securities Premium Account ${rupees(k * (r.issue - r.face))}.`,
      answer: rightsLines(r, k),
      narration: `Being the issue of ${shares(k)} on a rights basis at ${rupees(r.issue)} each.`,
      distractors: [AC.genRes, AC.bonus, AC.capRes],
      errors: [
        err([dr(AC.bank, k * r.issue), cr(AC.capital, k * r.issue)], 'Credited the whole issue price to share capital.', 'The part above face value goes to the Securities Premium Account.', true),
        err(rightsLines({ face: r.face, issue: r.cum }, k), 'Used the market price as the issue price.', 'The premium is the issue price less face value; the market price does not enter the books.'),
        err([dr(AC.bank, k * r.issue), cr(AC.capital, k * r.face), cr(AC.genRes, k * (r.issue - r.face))], 'Credited the premium to General Reserve.', 'Premium on an issue of shares goes to the Securities Premium Account.'),
      ],
    });
  },
  verify(q) {
    const r = readRights(tableAt(q));
    const n = numberAfter(q.prompt.text, /has ([\d,]+) fully paid/);
    return r !== null && entryOk(q, rightsLines(r, (n / r.o) * r.n));
  },
};

// ---------------------------------------------------------------- sets

const SET_CALL_ID = 'A22.set-call-then-bonus';

export const setCallThenBonusTemplate: Template<SetQuestion> = {
  ...meta(SET_CALL_ID, 'c3', 'set', 'complex', 8, 2),
  generate(rng, ctx) {
    const s = pickBonus(rng);
    const paid = pickPaid(rng, s.face);
    const unpaid = s.face - paid;
    const call = s.n * unpaid;
    const u = reservesUsed(s.value, s);
    const items = buildParts(rng, SET_CALL_ID, 2, ctx.seed, 'c3', 'complex', [
      {
        text: '(a) Journalise the final call falling due.',
        conventions: [WHOLE],
        explanation: `${grouped(s.n)} × ${rupees(unpaid)} = ${rupees(call)} falls due and becomes share capital.`,
        answer: [dr(AC.finalCall, call), cr(AC.capital, call)],
        narration: `Being the final call of ${rupees(unpaid)} a share made due.`,
        distractors: [AC.bank, AC.bonus],
        errors: [err([dr(AC.bank, call), cr(AC.capital, call)], 'Skipped the final call account.', 'The call is first recorded as due, then as received.', true)],
        marks: 2,
      },
      {
        text: '(b) Journalise the receipt of the final call money.',
        conventions: [BY_BANK],
        explanation: `The shareholders pay ${rupees(call)} in full, which closes the final call account.`,
        answer: [dr(AC.bank, call), cr(AC.finalCall, call)],
        narration: 'Being the final call money received.',
        distractors: [AC.capital, AC.bonus],
        errors: [err([dr(AC.finalCall, call), cr(AC.bank, call)], 'Reversed the debit and the credit.', 'Cash came in, so the bank is debited.', true)],
        marks: 2,
      },
      {
        text: '(c) Journalise the sanction of the bonus.',
        conventions: [ORDER],
        explanation: `The bonus of ${rupees(s.value)} is charged to the reserves in the stated order.`,
        answer: bonusLines(u, s.value),
        narration: `Being a bonus of ${bonusWords(s.a, s.b)} sanctioned.`,
        distractors: [AC.pl, AC.reval, AC.capital],
        errors: [err([dr(AC.pl, s.value), cr(AC.bonus, s.value)], 'Charged the whole bonus to the Profit and Loss Account.', 'The stated order leaves the Profit and Loss Account until last.', true)],
        marks: 3,
      },
      {
        text: '(d) Journalise the issue of the bonus shares.',
        conventions: [WHOLE],
        explanation: `${rupees(s.value)} moves from the Bonus to Shareholders Account to share capital.`,
        answer: [dr(AC.bonus, s.value), cr(AC.capital, s.value)],
        narration: `Being the issue of ${shares(s.bs)} as fully paid bonus shares.`,
        distractors: [AC.bank, AC.premium],
        errors: [err([dr(AC.bonus, s.value), cr(AC.bank, s.value)], 'Treated the bonus as paid in cash.', 'Bonus shares are issued, not paid out.', true)],
        marks: 1,
      },
    ]);
    if (items === null) return null;
    return {
      prompt: rich(`${s.company} has ${grouped(s.n)} equity shares, ${rupees(paid)} paid, with the balances below. It makes a final call of ${rupees(unpaid)} a share, which is paid in full. It then issues ${bonusWords(s.a, s.b)}, as fully paid. Journalise each part below.`, [
        factsTable(
          [
            ['Equity shares in issue, partly paid', grouped(s.n)],
            ['Face value per share', rupees(s.face)],
            ['Capital Redemption Reserve', rupees(s.crr)],
            ['Securities Premium (collected in cash)', rupees(s.sp)],
            ['Revaluation Reserve', rupees(s.reval)],
            ['General Reserve', rupees(s.gr)],
            ['Profit and Loss Account (credit balance)', rupees(s.pl)],
          ],
          'Before the final call',
        ),
      ]),
      conventions: [RESOLVED, ORDER, BY_BANK, WHOLE],
      hints: ['No bonus can be issued while partly paid shares are outstanding, so the call comes first.', 'The bonus is valued at face value, on the shares held.', 'The Revaluation Reserve cannot be capitalised.'],
      working: [
        { title: 'Final call', text: `${grouped(s.n)} × ${rupees(unpaid)} = ${rupees(call)}` },
        { title: 'Bonus', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Reserves used', text: `Capital Redemption Reserve ${rupees(u.crr)}; Securities Premium ${rupees(u.sp)}; General Reserve ${rupees(u.gr)}; Profit and Loss Account ${rupees(u.pl)}` },
      ],
      explanation: `The call makes the ${grouped(s.n)} shares fully paid, which clears the way for the bonus. Share capital then rises by ${rupees(s.value)} with no further cash.`,
      items,
    };
  },
  verify(q) {
    const tb = tableAt(q);
    const f = readBonusTable(tb);
    const n = factOf(tb, 'Equity shares in issue');
    const r = readBonusRatio(q.prompt.text);
    const unpaid = numberAfter(q.prompt.text, /final call of ₹ ([\d,]+) a share/);
    if (r === null || !(q.items.length === 4)) return false;
    const call = n * unpaid;
    const value = (n * f.face * r[0]) / r[1];
    return allEntriesOk(q, [[dr(AC.finalCall, call), cr(AC.capital, call)], [dr(AC.bank, call), cr(AC.finalCall, call)], bonusLines(reservesUsed(value, f), value), [dr(AC.bonus, value), cr(AC.capital, value)]], entryOk);
  },
};

const SET_PARTLY_ID = 'A22.set-partly-paid-bonus';

export const setPartlyPaidTemplate: Template<SetQuestion> = {
  ...meta(SET_PARTLY_ID, 'c4', 'set', 'medium', 6),
  generate(rng, ctx) {
    const company = pickCompany(rng);
    const face = rng.bool(0.75) ? 10 : 100;
    const n = (face === 10 ? 5000 : 500) * rng.int(4, 40);
    const paid = pickPaid(rng, face);
    const unpaid = face - paid;
    const amt = n * unpaid;
    const gr = Math.round((amt * rng.int(40, 80)) / 100 / 1000) * 1000;
    const pl = amt - gr;
    const sp = 1000 * rng.int(20, 80);
    const pls = pl + 1000 * rng.int(50, 200);
    const slip = Math.min(sp, pl - 1000);
    if (slip <= 0) return null;
    const items = buildParts(rng, SET_PARTLY_ID, 1, ctx.seed, 'c4', 'medium', [
      {
        text: '(a) Journalise the sanction of the bonus.',
        conventions: ['The General Reserve is used in full before the Profit and Loss Account.'],
        explanation: `Only free reserves can pay up an amount unpaid, so ${rupees(gr)} comes from the General Reserve and ${rupees(pl)} from the Profit and Loss Account.`,
        answer: [dr(AC.genRes, gr), dr(AC.pl, pl), cr(AC.bonus, amt)],
        narration: 'Being a bonus sanctioned to make the shares fully paid.',
        distractors: [AC.premium, AC.capital],
        errors: [err([dr(AC.premium, slip), dr(AC.genRes, gr), dr(AC.pl, pl - slip), cr(AC.bonus, amt)], 'Used the Securities Premium as well.', 'Securities premium cannot pay up an amount unpaid on existing shares.', true)],
        marks: 2,
      },
      {
        text: '(b) Journalise the final call falling due.',
        conventions: [WHOLE],
        explanation: `${rupees(amt)} falls due and share capital reaches full face value.`,
        answer: [dr(AC.finalCall, amt), cr(AC.capital, amt)],
        narration: `Being the final call of ${rupees(unpaid)} a share made due.`,
        distractors: [AC.bank, AC.bonus],
        errors: [err([dr(AC.bank, amt), cr(AC.finalCall, amt)], 'Recorded cash from shareholders.', 'The bonus meets the call, so no cash is received.', true)],
        marks: 2,
      },
      {
        text: '(c) Journalise the application of the bonus to the final call.',
        conventions: [WHOLE],
        explanation: `The Bonus to Shareholders Account settles the call and both accounts close.`,
        answer: [dr(AC.bonus, amt), cr(AC.finalCall, amt)],
        narration: 'Being the bonus applied to the final call.',
        distractors: [AC.bank, AC.capital],
        errors: [err([dr(AC.bonus, amt), cr(AC.bank, amt)], 'Paid the bonus out in cash.', 'A bonus is never paid in cash; here it settles the call.', true)],
        marks: 2,
      },
    ]);
    if (items === null) return null;
    return {
      prompt: rich(`${company} has ${grouped(n)} equity shares of ${rupees(face)} each, ${rupees(paid)} called up and paid. It resolves to make them fully paid by a bonus applied to a final call of ${rupees(unpaid)} a share. Journalise each part below.`, [
        factsTable(
          [
            ['Securities Premium (collected in cash)', rupees(sp)],
            ['General Reserve', rupees(gr)],
            ['Profit and Loss Account (credit balance)', rupees(pls)],
          ],
          'Balances before the bonus',
        ),
      ]),
      conventions: ['The articles allow the bonus and the general meeting has authorised it.', 'No cash is received from shareholders.', WHOLE],
      hints: ['Three entries: sanction, call due, bonus applied to the call.', 'Which reserves may pay up an amount unpaid on existing shares?'],
      working: [{ title: 'Bonus needed', text: `${grouped(n)} × ${rupees(unpaid)} = ${rupees(amt)}` }],
      explanation: `${rupees(amt)} of free reserves becomes share capital, and the shares are now fully paid without any cash changing hands.`,
      items,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const tb = tableAt(q);
    const n = numberAfter(t, /has ([\d,]+) equity shares/);
    const unpaid = numberAfter(t, /final call of ₹ ([\d,]+) a share/);
    const gr = factOf(tb, 'General Reserve');
    const amt = n * unpaid;
    if (q.items.length !== 3 || !(gr < amt)) return false;
    return allEntriesOk(q, [[dr(AC.genRes, gr), dr(AC.pl, amt - gr), cr(AC.bonus, amt)], [dr(AC.finalCall, amt), cr(AC.capital, amt)], [dr(AC.bonus, amt), cr(AC.finalCall, amt)]], entryOk);
  },
};

const SET_BOTH_ID = 'A22.set-bonus-and-rights';

export const setBonusAndRightsTemplate: Template<SetQuestion> = {
  ...meta(SET_BOTH_ID, 'c8', 'set', 'complex', 10),
  generate(rng, ctx) {
    const s0 = pickBonus(rng);
    const r = pickRights(rng, { face: s0.face, premium: true });
    const n = s0.b * r.o * (s0.face === 10 ? 1000 : 100) * rng.int(1, 6);
    const bs = (n / s0.b) * s0.a;
    const value = bs * s0.face;
    const scale = value / s0.value;
    const th = (x: number) => Math.round((x * scale) / 1000) * 1000;
    const crr = th(s0.crr);
    const sp = th(s0.sp);
    const free = value - crr - sp;
    if (crr <= 0 || sp <= 0 || free <= 0) return null;
    const s = { ...s0, n, bs, value, crr, sp, gr: Math.round((free * 0.7) / 1000) * 1000, pl: value * 2, reval: th(s0.reval) };
    const u = reservesUsed(value, s);
    const held = n + bs;
    const k = (held / r.o) * r.n;
    const onOld = (n / r.o) * r.n;
    const entries = buildParts(rng, SET_BOTH_ID, 1, ctx.seed, 'c8', 'complex', [
      {
        text: '(a) Journalise the sanction of the bonus.',
        conventions: [ORDER],
        explanation: `The bonus of ${rupees(value)} is charged to the reserves in the stated order.`,
        answer: bonusLines(u, value),
        narration: `Being a bonus of ${bonusWords(s.a, s.b)} sanctioned.`,
        distractors: [AC.reval, AC.capital],
        errors: [err([dr(AC.genRes, Math.min(value, s.gr)), dr(AC.pl, value - Math.min(value, s.gr)), cr(AC.bonus, value)], 'Used free reserves only.', 'The aim is the least reduction in free reserves, so the other two reserves go first.', true)],
        marks: 3,
      },
      {
        text: '(b) Journalise the issue of the bonus shares.',
        conventions: [WHOLE],
        explanation: `${rupees(value)} moves to share capital.`,
        answer: [dr(AC.bonus, value), cr(AC.capital, value)],
        narration: `Being the issue of ${shares(bs)} as fully paid bonus shares.`,
        distractors: [AC.bank, AC.premium],
        errors: [err([dr(AC.bonus, value), cr(AC.bank, value)], 'Treated the bonus as paid in cash.', 'Bonus shares are issued, not paid out.', true)],
        marks: 1,
      },
      {
        text: '(c) Journalise the money received on the rights issue.',
        conventions: [ALL_TAKEN, BY_BANK],
        explanation: `The ${grouped(held)} shares now held carry ${grouped(k)} rights shares, which bring in ${rupees(k * r.issue)}.`,
        answer: rightsLines(r, k),
        narration: `Being the issue of ${shares(k)} on a rights basis at ${rupees(r.issue)} each.`,
        distractors: [AC.bonus, AC.genRes],
        errors: [err(rightsLines(r, onOld), 'Worked the rights on the shares held before the bonus.', 'The rights go with the shares held on the date of the offer, bonus shares included.', true)],
        marks: 3,
      },
    ]);
    if (entries === null) return null;
    const exTotal = r.o * r.cum + r.n * r.issue;
    const exBody = numericBody({
      prompt: rich('(d) Find the theoretical ex-right price of a share.'),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `(${r.o} × ${rupees(r.cum)} + ${r.n} × ${rupees(r.issue)}) ÷ ${r.o + r.n} = ${rupees(r.ex)}.`,
      answer: exTotal / (r.o + r.n),
      errors: [
        err((r.cum + r.issue) / 2, 'Took the plain average of the two prices.', `The average must be weighted by the ${r.o} old and ${r.n} new shares.`, true),
        err((r.n * r.cum + r.o * r.issue) / (r.o + r.n), 'Swapped the weights.', `The cum-right price applies to the ${r.o} old shares, the issue price to the ${r.n} new.`),
        err((r.o * r.cum + r.n * r.face) / (r.o + r.n), 'Used face value in place of the issue price.', 'New shares bring in the issue price.'),
        err(r.cum - r.issue, 'Took the difference between the two prices.', 'The ex-right price is an average of the two, not their gap.'),
      ],
    });
    if (exBody === null) return null;
    const exItem: NumericQuestion = { id: `gen:${SET_BOTH_ID}:1:${ctx.seed}#4`, templateId: SET_BOTH_ID, topicId: 'A22', conceptId: 'c8', kind: 'numeric', difficulty: 'complex', marks: 3, ...exBody };
    return {
      prompt: rich(`${s.company} first issues ${bonusWords(s.a, s.b)}, as fully paid. It then offers the rights below on the shares held after the bonus. The cum-right price shown is the market price after the bonus. Answer each part below.`, [bonusTable(s), rightsTable(r)]),
      conventions: [RESOLVED, ORDER, ALL_TAKEN, BY_BANK, WHOLE],
      hints: ['Take the two issues in order.', 'The bonus shares count when the rights are offered.', 'Rights shares are recorded like any other issue of shares.'],
      working: [
        { title: 'Bonus', text: `${grouped(n)} ÷ ${s.b} × ${s.a} = ${grouped(bs)} shares; ${rupees(value)} at face value` },
        { title: 'Rights shares', text: `${grouped(held)} ÷ ${r.o} × ${r.n} = ${grouped(k)}` },
        { title: 'Money received', text: `${grouped(k)} × ${rupees(r.issue)} = ${rupees(k * r.issue)}` },
      ],
      explanation: `Reserves of ${rupees(value)} become share capital with no cash, and the rights issue then brings in ${rupees(k * r.issue)}, adding ${rupees(k * r.face)} to share capital and ${rupees(k * (r.issue - r.face))} to securities premium.`,
      items: [...entries, exItem],
    };
  },
  verify(q) {
    const f = readBonusTable(tableAt(q, 0));
    const br = readBonusRatio(q.prompt.text);
    const r = readRights(tableAt(q, 1));
    if (br === null || r === null || q.items.length !== 4) return false;
    const value = (f.n * f.face * br[0]) / br[1];
    const k = ((f.n + (f.n * br[0]) / br[1]) / r.o) * r.n;
    const num = q.items[3];
    if (num === undefined || num.kind !== 'numeric' || !near(num.answer, r.ex)) return false;
    const entries = { ...q, items: q.items.slice(0, 3) };
    return sumOf(q.items.map((x) => x.marks)) === q.marks && allEntriesOk({ ...entries, marks: q.marks - num.marks }, [bonusLines(reservesUsed(value, f), value), [dr(AC.bonus, value), cr(AC.capital, value)], rightsLines(r, k)], entryOk);
  },
};

export const entryTemplates: Template[] = [
  entryBonusProvisionTemplate,
  entryBonusIssueTemplate,
  entryBonusSequenceTemplate,
  entryBonusExclusionsTemplate,
  entryPartlyPaidTemplate,
  entryRightsParTemplate,
  entryRightsPremiumTemplate,
  setCallThenBonusTemplate,
  setPartlyPaidTemplate,
  setBonusAndRightsTemplate,
];
