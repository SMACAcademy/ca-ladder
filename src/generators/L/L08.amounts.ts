/**
 * L08 amount templates: multiple choice where the options are rupee amounts, each wrong amount the
 * exact result of a named slip in applying the Act (indemnity holder's recovery, extent of the surety's
 * liability, revocation of a continuing guarantee, loss of a security, the surety's recovery from the
 * principal debtor, and contribution between co-sureties). Verify rereads the printed figures.
 */
import type { CommonError, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { ACT, NIL, WHOLE, amountOf, err, mcqBody, mcqOk, meta, pickParties, rupees, rupeesIn, type Body } from './L08.shared';

/** Option text for an amount: 'Nil' for zero. */
export const amountText = (n: number) => (n === 0 ? NIL : rupees(n));

const amountErr = (n: number, mistake: string, why: string, key?: true): CommonError<string> => err(amountText(n), mistake, why, key);

/** Figures from the first prompt table's first row, in order. */
const rowAmounts = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => rupeesIn(c)[0] ?? NaN);

const AMOUNT_ASK = 'Choose the amount.';

// ---------------------------------------------------------------- c2: what can the indemnity holder recover?

export const INDEMNITY_OBEYED = 'defended it sensibly and without going against any instruction of';
export const INDEMNITY_DEFIED = 'defended it against the written instruction, not to defend but to settle, given by';

export const indemnityRecoveryTemplate: Template<McqQuestion> = {
  ...meta('L08.mcq-indemnity-recovery', 'c2', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const p = pickParties(rng);
    const damages = rng.step(60000, 400000, 5000);
    const costs = rng.step(12000, 60000, 2000);
    const unrelated = rng.step(15000, 90000, 5000);
    if (costs === unrelated) return null;
    const obeyed = rng.bool();
    const answer = damages + (obeyed ? costs : 0);
    const errors = obeyed
      ? [
          amountErr(damages + costs + unrelated, 'Added the payment on the unrelated matter.', 'Section 125 covers only suits in respect of a matter to which the promise of indemnity applies.', true),
          amountErr(damages, 'Left out the costs of the defence.', 'Section 125 allows costs where the indemnity holder did not contravene the indemnifier’s orders and acted prudently.'),
          amountErr(damages + unrelated, 'Left out the costs and added the unrelated payment.', 'The costs of a prudent defence are recoverable; the unrelated payment is not.'),
        ]
      : [
          amountErr(damages + costs, 'Allowed the costs of a defence made against the indemnifier’s orders.', 'Section 125 allows costs only where the indemnity holder did not contravene the indemnifier’s orders.', true),
          amountErr(0, 'Thought disobeying the indemnifier forfeits the whole indemnity.', 'Damages awarded in a suit on a covered matter are recoverable outright; only the costs depend on obeying orders.'),
          amountErr(damages + costs + unrelated, 'Allowed the costs and added the unrelated payment.', 'Neither the costs of a defence against orders nor a payment outside the promise is recoverable.'),
        ];
    const facts = `${p.surety} promised in writing to indemnify ${p.debtor} against any claim by ${p.other} arising from the sale of a plot of land. ${p.other} sued ${p.debtor} on that sale, and ${p.debtor} ${obeyed ? INDEMNITY_OBEYED : INDEMNITY_DEFIED} ${p.surety}. ${p.debtor} lost the suit. Separately, ${p.debtor} paid ${p.fourth} on an unrelated claim about a delivery van.`;
    return mcqBody(rng, {
      prompt: rich(`${facts}\n\nHow much can ${p.debtor} recover from ${p.surety}? ${AMOUNT_ASK}`, [
        table(['Damages awarded to the claimant in the suit', 'Costs of defending the suit', 'Paid on the unrelated claim'], [[rupees(damages), rupees(costs), rupees(unrelated)]]),
      ]),
      conventions: [ACT, WHOLE],
      hints: ['Section 125 lists damages, costs and compromise sums, each on its own terms.', 'Costs depend on whether the defence went against the indemnifier’s orders.'],
      working: [
        { title: 'Damages', text: `${rupees(damages)}: recoverable, because the suit concerns the matter covered by the promise.` },
        { title: 'Costs', text: obeyed ? `${rupees(costs)}: recoverable, because the defence was prudent and not against orders.` : 'Not recoverable, because the defence went against the indemnifier’s orders.' },
        { title: 'Unrelated claim', text: 'Not recoverable: it falls outside the promise of indemnity.' },
        { title: 'Total', text: `${rupees(answer)}.` },
      ],
      explanation: `Under Section 125 the indemnity holder recovers the damages${obeyed ? ' and the costs of a prudent defence made without contravening orders' : ' but not the costs of a defence made against the indemnifier’s orders'}: ${rupees(answer)}. The unrelated payment is outside the promise.`,
      correct: amountText(answer),
      errors,
    });
  },
  verify(q) {
    const [damages, costs] = rowAmounts(q);
    if (damages === undefined || costs === undefined || !Number.isFinite(damages + costs)) return false;
    const obeyed = q.prompt.text.includes(INDEMNITY_OBEYED);
    const defied = q.prompt.text.includes(INDEMNITY_DEFIED);
    if (obeyed === defied) return false;
    // Recoverable = everything the suit cost the indemnity holder, less the costs when orders were defied.
    const expected = damages + costs - (defied ? costs : 0);
    return amountOf(q.options.find((o) => o.id === q.answer)?.text ?? '') === expected && mcqOk(q, amountText(expected));
  },
};

// ---------------------------------------------------------------- c3: extent of the surety's liability

export const UNLIMITED = 'guaranteed repayment of the loan together with interest, with no limit';
export const LIMITED = 'guaranteed repayment of the loan up to a limit of';

export const suretyAmountTemplate: Template<McqQuestion> = {
  ...meta('L08.mcq-surety-liability-amount', 'c3', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const p = pickParties(rng);
    const loan = rng.step(200000, 900000, 50000);
    const repaid = rng.step(50000, loan - 100000, 10000);
    const interest = rng.step(8000, 60000, 2000);
    const owed = loan - repaid + interest;
    const limited = rng.bool();
    const limit = limited ? rng.step(50000, owed - 10000, 10000) : 0;
    if (limited && (limit >= owed || limit === loan || limit === loan - repaid)) return null;
    const answer = limited ? limit : owed;
    const errors = limited
      ? [
          amountErr(owed, 'Ignored the limit in the guarantee.', 'Section 128 applies unless the contract provides otherwise; the agreed limit caps the surety’s liability.', true),
          amountErr(loan, 'Took the amount originally lent.', 'The surety answers for what is owed on default, within the limit, not for the original loan.'),
          amountErr(0, 'Thought the creditor must first sue the principal debtor.', 'The surety’s liability arises on the debtor’s default; the creditor need not first exhaust remedies against the debtor.'),
        ]
      : [
          amountErr(loan - repaid, 'Left out the interest the debtor owes.', 'Section 128 makes the surety’s liability co-extensive with the debtor’s, which includes the unpaid interest.', true),
          amountErr(loan + interest, 'Ignored the repayments already made.', 'The surety answers only for what the debtor still owes.'),
          amountErr(0, 'Thought the creditor must first sue the principal debtor.', 'The surety’s liability arises on the debtor’s default; the creditor need not first exhaust remedies against the debtor.'),
        ];
    const head = ['Loan given', 'Repaid by the debtor', 'Interest due and unpaid'];
    const row = [rupees(loan), rupees(repaid), rupees(interest)];
    return mcqBody(rng, {
      prompt: rich(
        `${p.creditor} lent money to ${p.debtor}, and ${p.surety} ${limited ? `${LIMITED} ${rupees(limit)}` : UNLIMITED}. ${p.debtor} has now defaulted, and ${p.creditor} claims from ${p.surety} without first suing ${p.debtor}.\n\nFor how much is ${p.surety} liable? ${AMOUNT_ASK}`,
        [table(head, [row])],
      ),
      conventions: [ACT, WHOLE, 'The interest shown is interest the debtor owes under the loan agreement.'],
      hints: ['Work out what the debtor owes now.', 'Then apply any limit in the guarantee (Section 128).'],
      working: [
        { title: 'Owed by the debtor', text: `${rupees(loan)} - ${rupees(repaid)} + ${rupees(interest)} = ${rupees(owed)}` },
        { title: 'Surety’s liability', text: limited ? `Capped by the guarantee at ${rupees(limit)}.` : `Co-extensive with the debtor’s: ${rupees(owed)}.` },
      ],
      explanation: limited
        ? `The debtor owes ${rupees(owed)}, but the contract limits the surety’s liability to ${rupees(limit)}; the creditor may claim it without first suing the debtor.`
        : `Under Section 128 the surety is liable for all the debtor owes, ${rupees(owed)}, including interest; the creditor may claim it without first suing the debtor.`,
      correct: amountText(answer),
      errors,
    });
  },
  verify(q) {
    const [loan, repaid, interest] = rowAmounts(q);
    if (loan === undefined || repaid === undefined || interest === undefined) return false;
    const limitMatch = new RegExp(`${LIMITED} ₹ ([\\d,]+)`).exec(q.prompt.text);
    const unlimited = q.prompt.text.includes(UNLIMITED);
    if ((limitMatch === null) === !unlimited) return false;
    const owed = interest + (loan - repaid);
    const expected = limitMatch ? Math.min(owed, Number((limitMatch[1] ?? '').replace(/,/g, ''))) : owed;
    return mcqOk(q, amountText(expected));
  },
};

// ---------------------------------------------------------------- c3: the surety's liability, typed as an amount

export const SHARES_RETURNED = 'When the guarantee was given, the lender also held shares belonging to the debtor as security for the loan, and later returned them to the debtor without informing the surety.';
export const NUM_ASK = 'Enter the amount in rupees.';
const NUM_HEAD = ['Loan given', 'Repaid by the debtor', 'Interest due and unpaid'];
const SHARES_HEAD = 'Value of the shares returned';

/**
 * Typed answer: what the surety owes on default. Three cases: no limit (Section 128, interest
 * included), a limit below the debt (the limit), or no limit with a security given up without consent
 * (the debt less the value of the security, Section 141).
 */
export const suretyAmountNumericTemplate: Template<NumericQuestion> = {
  ...meta('L08.num-surety-liability', 'c3', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const p = pickParties(rng);
    const loan = rng.step(200000, 900000, 50000);
    const repaid = rng.step(50000, loan - 100000, 10000);
    const interest = rng.step(8000, 60000, 2000);
    const owed = loan - repaid + interest;
    const variant = rng.pick(['unlimited', 'limited', 'security'] as const);
    const limit = variant === 'limited' ? rng.step(50000, owed - 10000, 10000) : 0;
    const security = variant === 'security' ? rng.step(30000, owed - 50000, 10000) : 0;
    if (variant === 'limited' && (limit >= owed || limit === loan || limit === loan - repaid || loan === owed)) return null;
    if (variant === 'security' && (security <= 0 || security >= owed)) return null;
    const answer = variant === 'limited' ? limit : owed - security;
    const errors: CommonError<number>[] =
      variant === 'limited'
        ? [
            err(owed, 'Ignored the limit in the guarantee.', 'Section 128 applies unless the contract provides otherwise; the agreed limit caps the surety’s liability.', true),
            err(loan, 'Took the amount originally lent.', 'The surety answers for what is owed on default, within the limit, not for the original loan.'),
          ]
        : variant === 'security'
          ? [
              err(owed, 'Ignored the security given up.', 'Section 141 discharges the surety to the extent of the value of a security parted with without consent.', true),
              err(loan - repaid - security, 'Left out the interest the debtor owes.', 'Section 128 makes the surety’s liability co-extensive with the debtor’s, which includes the unpaid interest.'),
            ]
          : [
              err(loan - repaid, 'Left out the interest the debtor owes.', 'Section 128 makes the surety’s liability co-extensive with the debtor’s, which includes the unpaid interest.', true),
              err(loan + interest, 'Ignored the repayments already made.', 'The surety answers only for what the debtor still owes.'),
            ];
    const guarantee = variant === 'limited' ? `${LIMITED} ${rupees(limit)}` : UNLIMITED;
    const extra = variant === 'security' ? ` ${SHARES_RETURNED}` : '';
    const head = variant === 'security' ? [...NUM_HEAD, SHARES_HEAD] : NUM_HEAD;
    const row = [rupees(loan), rupees(repaid), rupees(interest), ...(variant === 'security' ? [rupees(security)] : [])];
    const working = [{ title: 'Owed by the debtor', text: `${rupees(loan)} - ${rupees(repaid)} + ${rupees(interest)} = ${rupees(owed)}` }];
    if (variant === 'limited') working.push({ title: 'Apply the limit', text: `The guarantee caps the liability at ${rupees(limit)}, which is less than ${rupees(owed)}.` });
    if (variant === 'security') working.push({ title: 'Less the security given up', text: `${rupees(owed)} - ${rupees(security)} = ${rupees(answer)}` });
    return {
      prompt: rich(
        `${p.creditor} lent money to ${p.debtor}, and ${p.surety} ${guarantee}.${extra} ${p.debtor} has now defaulted, and ${p.creditor} claims from ${p.surety} without first suing ${p.debtor}.\n\nFor how much is ${p.surety} liable? ${NUM_ASK}`,
        [table(head, [row])],
      ),
      conventions: [
        ACT,
        WHOLE,
        'The interest shown is interest the debtor owes under the loan agreement.',
        ...(variant === 'security' ? ['The shares were worth the value shown when they were returned.'] : []),
      ],
      hints: [
        'Work out what the debtor owes now, interest included (Section 128).',
        'Then apply any limit in the guarantee, or take off the value of any security given up without consent (Section 141).',
      ],
      working,
      explanation:
        variant === 'limited'
          ? `The debtor owes ${rupees(owed)}, but the contract limits the surety’s liability to ${rupees(limit)}; the creditor may claim it without first suing the debtor.`
          : variant === 'security'
            ? `Under Section 128 the surety would answer for the ${rupees(owed)} owed, but under Section 141 the surety is discharged to the extent of the ${rupees(security)} security given up without consent: ${rupees(answer)}.`
            : `Under Section 128 the surety is liable for all the debtor owes, ${rupees(owed)}, including interest; the creditor may claim it without first suing the debtor.`,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: rupees(answer),
      errors,
    };
  },
  verify(q) {
    const t = q.prompt.tables?.[0];
    const cell = (h: string) => {
      const i = t?.head.indexOf(h) ?? -1;
      return i < 0 ? undefined : rupeesIn(t?.rows[0]?.[i] ?? '')[0];
    };
    const [loan, repaid, interest] = NUM_HEAD.map(cell);
    if (loan === undefined || repaid === undefined || interest === undefined) return false;
    const value = cell(SHARES_HEAD);
    const limitMatch = new RegExp(`${LIMITED} ₹ ([\\d,]+)`).exec(q.prompt.text);
    const released = q.prompt.text.includes(SHARES_RETURNED);
    if (released !== (value !== undefined)) return false;
    if ((limitMatch !== null) === q.prompt.text.includes(UNLIMITED)) return false;
    // What is still owed, interest included; less any security given up without consent; within any limit.
    let liability = interest + loan - repaid - (value ?? 0);
    if (limitMatch) liability = Math.min(liability, Number((limitMatch[1] ?? '').replace(/,/g, '')));
    return (
      q.answer === liability &&
      q.display === rupees(liability) &&
      q.tolerance === 0 &&
      q.errors.some((e) => e.key === true) &&
      q.errors.every((e) => e.value !== q.answer)
    );
  },
};

// ---------------------------------------------------------------- c4: revocation of a continuing guarantee

export const BY_NOTICE = 'gave written notice to';
export const BY_DEATH = 'died; nothing in the guarantee deals with the death of the surety. The death was promptly made known to';

export const revocationAmountTemplate: Template<McqQuestion> = {
  ...meta('L08.mcq-revocation-amount', 'c4', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const p = pickParties(rng);
    const limit = rng.step(300000, 800000, 50000);
    const before = rng.step(60000, limit - 80000, 5000);
    const after = rng.step(20000, limit - before - 10000, 5000);
    if (before + after >= limit || after <= 0) return null;
    const death = rng.bool();
    const event = death ? `${p.surety} ${BY_DEATH} ${p.supplier}` : `${p.surety} ${BY_NOTICE} ${p.supplier} revoking the guarantee`;
    const errors = [
      amountErr(before + after, 'Counted the supplies made after the revocation.', `Under ${death ? 'Section 131' : 'Section 130'} the guarantee is revoked as to future transactions, so later supplies are not covered.`, true),
      amountErr(limit, 'Took the whole limit of the guarantee.', 'The limit only caps the liability; the surety answers for the unpaid supplies actually covered.'),
      amountErr(0, 'Thought the revocation cancels liability for past supplies too.', 'Revocation acts only on transactions after it; supplies already made remain covered.'),
    ];
    return mcqBody(rng, {
      prompt: rich(
        `${p.surety} gave ${p.supplier} a continuing guarantee for goods supplied to ${p.debtor} from time to time, up to a limit of ${rupees(limit)}. Later ${event}. ${p.supplier} went on supplying goods to ${p.debtor}, who has paid for none of them.\n\nFor how much ${death ? `is the estate of ${p.surety}` : `is ${p.surety}`} liable? ${AMOUNT_ASK}`,
        [table(['Unpaid supplies before the revocation', 'Unpaid supplies after the revocation'], [[rupees(before), rupees(after)]])],
      ),
      conventions: [ACT, WHOLE],
      hints: ['Sections 130 and 131 revoke a continuing guarantee as to future transactions only.', 'Compare the covered supplies with the limit.'],
      working: [
        { title: 'Covered supplies', text: `Only supplies before the revocation: ${rupees(before)}.` },
        { title: 'Limit', text: `${rupees(before)} is within the limit of ${rupees(limit)}, so the liability is ${rupees(before)}.` },
      ],
      explanation: `${death ? 'Under Section 131 the surety’s death' : 'Under Section 130 the notice'} revokes the continuing guarantee as to future transactions only, so the liability is for the supplies made before it: ${rupees(before)}.`,
      correct: amountText(before),
      errors,
    });
  },
  verify(q) {
    const [before, after] = rowAmounts(q);
    const limit = rupeesIn(q.prompt.text)[0];
    if (before === undefined || after === undefined || limit === undefined) return false;
    if (!q.prompt.text.includes(BY_NOTICE) && !q.prompt.text.includes(BY_DEATH)) return false;
    // Liability is the smaller of the limit and the supplies not yet revoked (after-revocation supplies count for nothing).
    const expected = [limit, before].reduce((a, b) => (a < b ? a : b));
    return after > 0 && mcqOk(q, amountText(expected));
  },
};

// ---------------------------------------------------------------- c6: loss of the creditor's security

export const WITHOUT_CONSENT = 'without informing';
export const WITH_CONSENT = 'with the written consent of';

export const securityAmountTemplate: Template<McqQuestion> = {
  ...meta('L08.mcq-security-released', 'c6', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const p = pickParties(rng);
    const guarantee = rng.step(400000, 1000000, 50000);
    const owed = rng.step(150000, guarantee - 50000, 10000);
    const security = rng.step(40000, owed - 40000, 10000);
    const consent = rng.bool(0.4);
    const answer = consent ? owed : owed - security;
    const errors = consent
      ? [
          amountErr(owed - security, 'Deducted the security although the surety consented.', 'Section 141 discharges the surety only where the creditor parts with the security without the surety’s consent.', true),
          amountErr(guarantee, 'Took the limit of the guarantee.', 'The surety answers for what the debtor owes, within the limit.'),
          amountErr(0, 'Thought any release of a security discharges the surety entirely.', 'With the surety’s consent there is no discharge at all.'),
        ]
      : [
          amountErr(owed, 'Ignored the security given up.', 'Section 141 discharges the surety to the extent of the value of a security parted with without consent.', true),
          amountErr(guarantee - security, 'Deducted the security from the limit instead of from the debt.', 'The surety is liable for the debt owed, less the value of the security.'),
          amountErr(0, 'Treated the release as discharging the surety entirely.', 'Section 141 discharges the surety only to the extent of the value of the security.'),
        ];
    return mcqBody(rng, {
      prompt: rich(
        `${p.surety} guaranteed a loan by ${p.creditor} to ${p.debtor} up to ${rupees(guarantee)}. When the guarantee was given, ${p.creditor} also held shares belonging to ${p.debtor} as security for the loan. Later ${p.creditor} returned the shares to ${p.debtor} ${consent ? WITH_CONSENT : WITHOUT_CONSENT} ${p.surety}. ${p.debtor} has now defaulted.\n\nFor how much is ${p.surety} liable? ${AMOUNT_ASK}`,
        [table(['Owed by the debtor on default', 'Value of the shares returned'], [[rupees(owed), rupees(security)]])],
      ),
      conventions: [ACT, WHOLE, 'The shares were worth the value shown when they were returned.'],
      hints: ['Section 141 gives the surety the benefit of the creditor’s securities.', 'Did the surety consent to the release?'],
      working: consent
        ? [{ title: 'Consent', text: `The surety consented, so there is no discharge: liability ${rupees(owed)}.` }]
        : [{ title: 'Discharge to the value of the security', text: `${rupees(owed)} - ${rupees(security)} = ${rupees(answer)}` }],
      explanation: consent
        ? `The shares were returned with the surety’s consent, so Section 141 does not apply and the surety is liable for the whole ${rupees(owed)} owed.`
        : `Under Section 141 the surety is discharged to the extent of the value of the security parted with without consent: ${rupees(owed)} - ${rupees(security)} = ${rupees(answer)}.`,
      correct: amountText(answer),
      errors,
    });
  },
  verify(q) {
    const [owed, security] = rowAmounts(q);
    if (owed === undefined || security === undefined) return false;
    const consent = q.prompt.text.includes(WITH_CONSENT);
    if (consent === q.prompt.text.includes(WITHOUT_CONSENT)) return false;
    const expected = consent ? owed : owed - Math.min(security, owed);
    return mcqOk(q, amountText(expected));
  },
};

// ---------------------------------------------------------------- c6: what can the surety recover from the debtor?

export const AT_REQUEST = 'at the written request of';
export const NO_GROUND = 'although there was no reasonable ground to dispute the claim, and without consulting';

export const suretyRecoveryTemplate: Template<McqQuestion> = {
  ...meta('L08.mcq-surety-recovery', 'c6', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const p = pickParties(rng);
    const paid = rng.step(100000, 600000, 10000);
    const costs = rng.step(10000, 50000, 2000);
    const requested = rng.bool();
    const answer = paid + (requested ? costs : 0);
    const errors = requested
      ? [
          amountErr(paid, 'Left out the costs of a defence made at the debtor’s request.', 'Sums paid in a defence the principal debtor asked for are rightfully paid and recoverable under Section 145.', true),
          amountErr(0, 'Thought the surety needs an express promise from the debtor.', 'Section 145 implies the principal debtor’s promise to indemnify the surety.'),
          amountErr((paid + costs) / 2, 'Shared the payment equally with the principal debtor.', 'Equal sharing applies between co-sureties; the principal debtor must indemnify the surety in full.'),
        ]
      : [
          amountErr(paid + costs, 'Added the costs of a defence without reasonable ground.', 'Section 145 lets the surety recover only sums rightfully paid; costs of a groundless defence are not.', true),
          amountErr(0, 'Thought the surety needs an express promise from the debtor.', 'Section 145 implies the principal debtor’s promise to indemnify the surety.'),
          amountErr(paid / 2, 'Shared the debt equally with the principal debtor.', 'Equal sharing applies between co-sureties; the principal debtor must indemnify the surety in full.'),
        ];
    return mcqBody(rng, {
      prompt: rich(
        `${p.surety} guaranteed a debt that ${p.debtor} owed ${p.supplier}. ${p.debtor} defaulted and ${p.supplier} sued ${p.surety}, who defended the suit ${requested ? AT_REQUEST : NO_GROUND} ${p.debtor}. ${p.surety} lost, paid the debt and also bore the costs of the defence. There is no express agreement between ${p.surety} and ${p.debtor} about repayment.\n\nHow much can ${p.surety} recover from ${p.debtor}? ${AMOUNT_ASK}`,
        [table(['Debt paid to the creditor', 'Costs of defending the suit'], [[rupees(paid), rupees(costs)]])],
      ),
      conventions: [ACT, WHOLE],
      hints: ['Section 145 implies a promise by the principal debtor to indemnify the surety.', 'Only sums rightfully paid are recoverable.'],
      working: [
        { title: 'Debt paid', text: `${rupees(paid)}: rightfully paid under the guarantee.` },
        { title: 'Costs', text: requested ? `${rupees(costs)}: incurred at the debtor’s request, so rightfully paid.` : 'Not recoverable: the defence had no reasonable ground.' },
      ],
      explanation: `Under Section 145 the surety recovers all sums rightfully paid: ${rupees(answer)}${requested ? ', including the costs of the defence the debtor asked for' : '; the costs of a defence without reasonable ground are not rightfully paid'}.`,
      correct: amountText(answer),
      errors,
    });
  },
  verify(q) {
    const [paid, costs] = rowAmounts(q);
    if (paid === undefined || costs === undefined) return false;
    const requested = q.prompt.text.includes(AT_REQUEST);
    if (requested === q.prompt.text.includes(NO_GROUND)) return false;
    return mcqOk(q, amountText(requested ? paid + costs : paid));
  },
};

// ---------------------------------------------------------------- c7: contribution between co-sureties

/** Shares under Section 147: equal shares, each capped at its limit, the excess spread over the rest. */
export function coSuretyShares(limits: number[], loss: number): number[] {
  const order = limits.map((l, i) => ({ l, i })).sort((a, b) => a.l - b.l);
  const shares = limits.map(() => 0);
  let left = loss;
  order.forEach(({ l, i }, k) => {
    const equal = left / (order.length - k);
    const share = Math.min(l, equal);
    shares[i] = share;
    left -= share;
  });
  return shares;
}

/** Draw three co-surety limits and a loss whose shares are all whole rupees; null on an awkward draw. */
function coSuretyDraw(rng: Rng): { limits: number[]; loss: number; shares: number[] } | null {
  const limits = rng.shuffle([rng.step(50000, 150000, 10000), rng.step(160000, 300000, 10000), rng.step(310000, 500000, 10000)]);
  const total = limits.reduce((a, b) => a + b, 0);
  const smallest = Math.min(...limits);
  // A loss above three times the smallest limit, so Section 147 bites, and below the total of the limits.
  const loss = rng.step(3 * smallest + 30000, total - 30000, 30000);
  if (loss <= 3 * smallest || loss >= total) return null;
  const shares = coSuretyShares(limits, loss);
  if (!shares.every((s) => isWhole(s) && s > 0)) return null;
  return { limits, loss, shares };
}

/** Wrong shares for co-surety `i`, each a named slip. */
export function coSuretySlips(limits: number[], loss: number, i: number): CommonError<string>[] {
  const total = limits.reduce((a, b) => a + b, 0);
  const limit = limits[i] ?? NaN;
  return [
    amountErr(Math.round((loss * limit) / total), 'Shared the loss in the ratio of the limits.', 'Section 147 shares equally, using each limit only as a ceiling.', true),
    amountErr(loss / limits.length, 'Shared the loss equally and ignored the limits.', 'Under Section 147 no co-surety pays beyond that co-surety’s limit; the excess falls on the others.'),
    amountErr(limit, 'Took the whole limit of that co-surety.', 'The limit is a ceiling, not the share.'),
    amountErr(loss, 'Put the whole loss on one co-surety.', 'Section 146 and Section 147 share the loss between the co-sureties.'),
  ];
}

export const ROUND_SHARE = 'Round any share that is not a whole rupee to the nearest rupee.';
export const CO_ASK = 'As between the co-sureties, how much must';

/** A co-surety slip that is a whole positive rupee amount different from the answer. */
const usable = (answer: number) => (e: CommonError<string>) => {
  const n = amountOf(e.value);
  return Number.isFinite(n) && n > 0 && isWhole(n) && n !== answer;
};

export const coSuretyShareTemplate: Template<McqQuestion> = {
  ...meta('L08.mcq-co-surety-share', 'c7', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const p = pickParties(rng);
    const draw = coSuretyDraw(rng);
    if (draw === null) return null;
    const { limits, loss, shares } = draw;
    const names = [p.surety, p.other, p.fourth];
    const i = rng.int(0, 2);
    const answer = shares[i] ?? NaN;
    const slips = coSuretySlips(limits, loss, i).filter(usable(answer));
    if (!slips.some((e) => e.key === true)) return null;
    return mcqBody(rng, {
      prompt: rich(
        `${names[0]}, ${names[1]} and ${names[2]} are co-sureties for a loan by ${p.creditor} to ${p.debtor}, each by a separate guarantee limited to the sum shown. ${p.debtor} defaulted, leaving ${rupees(loss)} unpaid, which the co-sureties have paid to ${p.creditor}. There is no agreement between the co-sureties about sharing.\n\n${CO_ASK} ${names[i]} finally bear? ${AMOUNT_ASK}`,
        [table(['Co-surety', 'Limit of guarantee'], names.map((n, k) => [n ?? '', rupees(limits[k] ?? 0)]))],
      ),
      conventions: [ACT, WHOLE, ROUND_SHARE],
      hints: ['Start from equal shares (Section 146).', 'No one pays beyond that person’s limit; the excess is shared equally by the rest (Section 147).'],
      working: [
        { title: 'Equal share', text: `${rupees(loss)} / 3 = ${rupees(loss / 3)}, more than the smallest limit, so that co-surety pays only up to the limit and the other two share the rest equally.` },
        { title: 'Apply the limits', text: names.map((n, k) => `${n}: ${rupees(shares[k] ?? 0)}`).join('; ') },
      ],
      explanation: `Under Section 147 co-sureties bound in different sums pay equally as far as their limits permit, so ${names[i]} bears ${rupees(answer)}.`,
      correct: amountText(answer),
      errors: slips.slice(0, 3),
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const limits = rows.map((r) => rupeesIn(r[1] ?? '')[0] ?? NaN);
    const loss = rupeesIn(q.prompt.text)[0];
    const who = new RegExp(`${CO_ASK} (.+) finally bear\\?`).exec(q.prompt.text)?.[1];
    const i = rows.findIndex((r) => r[0] === who);
    if (loss === undefined || i < 0 || limits.some((l) => !Number.isFinite(l))) return false;
    return mcqOk(q, amountText(levelShare(limits, loss, i)));
  },
};

/**
 * The share of co-surety `i` found a second way: the level t at which the capped shares min(limit, t)
 * add up to the loss, by bisection, then min(limit_i, t).
 */
export function levelShare(limits: number[], loss: number, i: number): number {
  let lo = 0;
  let hi = Math.max(...limits, loss);
  for (let k = 0; k < 100; k++) {
    const mid = (lo + hi) / 2;
    const paid = limits.reduce((s, l) => s + Math.min(l, mid), 0);
    if (paid < loss) lo = mid;
    else hi = mid;
  }
  return Math.round(Math.min(limits[i] ?? NaN, hi));
}

export const amountTemplates: Template[] = [
  indemnityRecoveryTemplate,
  suretyAmountTemplate,
  suretyAmountNumericTemplate,
  revocationAmountTemplate,
  securityAmountTemplate,
  suretyRecoveryTemplate,
  coSuretyShareTemplate,
];
