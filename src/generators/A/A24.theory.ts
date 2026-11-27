/**
 * A24 theory templates: true/false, multiple choice and a long answer on redemption, Section 71, the
 * reserve and the investment by class of company.
 */
import type { CommonError, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import {
  EXEMPT_ALL,
  FACE,
  LISTED,
  RULE,
  UNLISTED_OTHER,
  amt,
  cell,
  detailsTable,
  drrPct,
  err,
  investPct,
  meta,
  near,
  pickCompany,
  pickCount,
  pickFor,
  pickYear,
  readAmount,
  ruleFor,
  rupees,
  tfTemplate,
  yearIn,
  yearRow,
  type Cls,
  type TfItem,
} from './A24.shared';

const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string): TfItem => ({ statement, answer, reason, mistake, why });

export const tfBasicsTemplate = tfTemplate({
  id: 'A24.tf-section-71',
  conceptId: 'c1',
  difficulty: 'easy',
  hints: ['What does Section 71 of the Companies Act, 2013 say on this?'],
  items: [
    (c) => item(`${c} may issue debentures carrying voting rights if its articles allow it.`, false, 'Section 71 bars any company from issuing debentures that carry voting rights.', 'Treated debentureholders like members.', 'Debentureholders are lenders, and Section 71 gives no room for voting rights.'),
    (c) => item(`${c} needs a special resolution to issue debentures with an option to convert them into shares.`, true, 'Section 71 requires a special resolution for an issue of debentures with an option to convert them, wholly or partly, into shares.', 'Thought a board decision is enough.', 'A conversion option can alter the share capital, so the members must approve it.'),
    (c) => item(`If ${c} fails to redeem debentures on maturity, the Tribunal may order it to redeem them on the application of a debentureholder or the debenture trustee.`, true, 'Section 71 lets the Tribunal, on such an application and after hearing the parties, direct the company to redeem at once with principal and interest due.', 'Thought holders can only wait for winding up.', 'Section 71 gives holders a remedy against a default.'),
    (c) => item(`${c} may redeem its debentures on whatever terms suit it at the time, whatever the terms of issue say.`, false, 'Debentures must be redeemed according to the terms of their issue, and a departure from them is a default.', 'Thought the company can change the terms alone.', 'The terms of issue bind the company.'),
  ],
  rules: [
    [/carrying voting rights/, false],
    [/needs a special resolution/, true],
    [/the Tribunal may order/, true],
    [/whatever terms suit it/, false],
  ],
});

export const tfReserveTemplate = tfTemplate({
  id: 'A24.tf-reserve-rules',
  conceptId: 'c2',
  difficulty: 'medium',
  hints: ['Where does the reserve come from, and what may it be used for?', 'Does the class of company need the reserve, the investment, or both?'],
  items: [
    (c) => item(`${c} creates its Debenture Redemption Reserve out of profits available for payment of dividend.`, true, 'The reserve is an appropriation of profits available for payment of dividend.', 'Thought the reserve can come from capital.', 'Section 71 names the profits available for dividend.'),
    (c) => item(`${c} may use its Debenture Redemption Reserve to pay a dividend in a poor year.`, false, 'Amounts credited to the reserve may be used only for the redemption of debentures.', 'Treated the reserve as a free reserve.', 'It becomes free only after the debentures are redeemed.'),
    (c) => item(`${c}, a listed company that needs no Debenture Redemption Reserve on its public issue, is also free of the requirement to invest or deposit a sum for debentures maturing.`, false, 'The reserve and the investment are separate tests: a listed company on a public issue needs no reserve but must still invest or deposit.', 'Assumed no reserve means no investment.', 'The rule sets the two requirements separately.'),
    () => item('Konkan Bank Ltd., a banking company, needs no Debenture Redemption Reserve on either publicly issued or privately placed debentures.', true, 'Banking companies and RBI-regulated All India Financial Institutions need no reserve on either kind of issue.', 'Thought only private placements are exempt.', 'This exemption covers both kinds of issue.'),
    (c) => item(`${c}, an unlisted company that is not a bank, NBFC, housing finance company or AIFI, creates its reserve on the whole of a partly convertible issue.`, false, 'For partly convertible debentures the reserve is created on the non-convertible portion only.', 'Counted the convertible portion.', 'The convertible part needs no cash.'),
    () => item('Another financial institution within Section 2(72) of the Companies Act, 2013 follows the Debenture Redemption Reserve treatment of an NBFC registered with the RBI.', true, 'Other financial institutions within Section 2(72) take the same reserve treatment as NBFCs registered with the RBI.', 'Grouped them with unlisted companies generally.', 'The rule points them to the NBFC treatment.'),
  ],
  rules: [
    [/out of profits available for payment of dividend/, true],
    [/to pay a dividend in a poor year/, false],
    [/also free of the requirement/, false],
    [/a banking company, needs no/, true],
    [/on the whole of a partly convertible issue/, false],
    [/Section 2\(72\)/, true],
  ],
});

export const tfMethodsTemplate = tfTemplate({
  id: 'A24.tf-methods',
  conceptId: 'c6',
  difficulty: 'easy',
  hints: ['How much is repaid each time under the method named?'],
  items: [
    (c) => item(`Under redemption by instalments, ${c} repays all its debentures in one payment.`, false, 'Under instalments a specified portion is repaid at set intervals; one payment of the whole is the lump sum method.', 'Mixed up the two methods.', 'The instalment method spreads the repayment.'),
    (c) => item(`Under the lump sum method, ${c} may repay the whole issue at maturity or, if the terms allow, before the period expires.`, true, 'The lump sum method repays the entire amount in one lot, at maturity or earlier.', 'Thought a lump sum can be paid only on the maturity date.', 'One lot is the mark of this method, not the date.'),
    (c) => item(`${c} may select the debentures to redeem each year by annual drawing.`, true, 'Annual drawing is one recognised way of redeeming debentures.', 'Thought redemption is always of the whole issue.', 'A drawing selects part of the issue.'),
    (c) => item(`After the debentures of ${c} are redeemed, the Debenture Redemption Reserve must be kept in the books for good.`, false, 'After redemption the reserve is transferred to General Reserve.', 'Thought the reserve is permanent.', 'Its purpose ends with the redemption.'),
  ],
  rules: [
    [/Under redemption by instalments/, false],
    [/Under the lump sum method/, true],
    [/by annual drawing/, true],
    [/must be kept in the books for good/, false],
  ],
});

// ---------------------------------------------------------------- mcq

const BOTH = 'Debenture Redemption Reserve required; investment or deposit required';
const INVEST_ONLY = 'No Debenture Redemption Reserve; investment or deposit required';
const NEITHER = 'No Debenture Redemption Reserve; no investment or deposit';
const RESERVE_ONLY = 'Debenture Redemption Reserve required; no investment or deposit';

const correctFor = (r: { drr: boolean; invest: boolean }) => (r.drr ? BOTH : r.invest ? INVEST_ONLY : NEITHER);

/** The three wrong treatments for a class, each failing on a named part; exactly one is the key mistake. */
function wrongTreatments(correct: string): CommonError<string>[] {
  const reserveOnly = err(RESERVE_ONLY, 'Paired the reserve with no investment.', 'Under rule 18(7) the class that keeps the reserve also invests or deposits.');
  if (correct === BOTH) {
    return [
      err(NEITHER, 'Treated the company as wholly exempt.', 'An unlisted company outside the financial classes needs both.', true),
      err(INVEST_ONLY, 'Applied the listed company rule.', 'Investing without a reserve is the position of a listed company on a public issue.'),
      reserveOnly,
    ];
  }
  if (correct === INVEST_ONLY) {
    return [
      err(NEITHER, 'Assumed no reserve means no investment.', 'A listed company on a public issue needs no reserve but must still invest or deposit.', true),
      err(BOTH, 'Applied the unlisted company rule.', 'A listed company on a public issue needs no reserve.'),
      reserveOnly,
    ];
  }
  return [
    err(BOTH, 'Applied the unlisted company rule to an exempt class.', 'Only an unlisted company outside the financial classes needs both.', true),
    err(INVEST_ONLY, 'Applied the listed company rule.', 'Investing without a reserve is the position of a listed company on a public issue.'),
    reserveOnly,
  ];
}

export const mcqClassTemplate: Template<McqQuestion> = {
  ...meta('A24.mcq-class-treatment', 'c2', 'mcq', 'medium', 1),
  generate(rng) {
    const c: Cls = rng.pick([UNLISTED_OTHER, UNLISTED_OTHER, ...LISTED, ...EXEMPT_ALL]);
    const correct = correctFor(c);
    return {
      prompt: rich(`Which treatment applies to the debentures of ${pickFor(rng, c)}?`, [detailsTable([['Class of company', c.words]])]),
      conventions: ['Answer under rule 18(7) of the Companies (Share Capital and Debentures) Rules, 2014.'],
      hints: ['Listed or unlisted?', 'Is it one of the financial classes?'],
      working: [{ title: 'Apply the rule', text: correct }],
      explanation: `For this class: ${correct}.`,
      ...mcqFromErrors(rng, correct, wrongTreatments(correct)),
    };
  },
  verify(q) {
    const rule = ruleFor(cell(q, 'Class of company'));
    return rule !== null && q.options.find((o) => o.id === q.answer)?.text === correctFor(rule);
  },
};

export const mcqAfterRedemptionTemplate: Template<McqQuestion> = {
  ...meta('A24.mcq-reserve-after', 'c5', 'mcq', 'easy', 1),
  generate(rng) {
    const correct = 'General Reserve';
    return {
      prompt: rich(`${pickCompany(rng)} has redeemed all its debentures. To which account is the balance of its Debenture Redemption Reserve transferred?`),
      conventions: [],
      hints: ['The reserve is free once the debentures have gone.'],
      working: [{ title: 'Transfer', text: 'Debit the reserve and credit General Reserve.' }],
      explanation: 'After redemption the reserve has served its purpose and moves to General Reserve.',
      ...mcqFromErrors(rng, correct, [
        err('Capital Redemption Reserve', 'Confused it with redemption of preference shares.', 'That reserve is created when preference shares are redeemed.', true),
        err('Profit and Loss Account', 'Reversed the appropriation.', 'The balance goes to General Reserve.'),
        err('Securities Premium Account', 'Treated it as a premium.', 'That account holds premium received on issues.'),
      ]),
    };
  },
  verify(q) {
    return /has redeemed all its debentures/.test(q.prompt.text) && q.options.find((o) => o.id === q.answer)?.text === 'General Reserve';
  },
};

export const mcqInstalmentReleaseTemplate: Template<McqQuestion> = {
  ...meta('A24.mcq-instalment-release', 'c6', 'mcq', 'medium', 1, 2),
  generate(rng) {
    const y = pickYear(rng);
    const issued = pickCount(rng) * FACE;
    const inst = issued / 4;
    // The first instalment, or the second (after one quarter has already been repaid).
    const which = rng.pick(['first', 'second', 'second'] as const);
    const total = which === 'first' ? issued : issued - inst;
    const d = drrPct(y);
    const correct = rupees((inst * d) / 100);
    return {
      prompt: rich(`${pickCompany(rng)} repays the ${which} of four equal instalments of its debentures. How much of the reserve is transferred to General Reserve on this instalment?`, [
        detailsTable([yearRow(y), ['Class of company', UNLISTED_OTHER.words], ['Debentures before the instalment', rupees(total)]]),
      ]),
      conventions: [RULE(y), 'On each instalment, the reserve on the debentures repaid is transferred to General Reserve.'],
      hints: ['Which debentures no longer need a reserve?'],
      working: [
        {
          title: 'The instalment',
          text: which === 'first' ? `${rupees(total)} ÷ 4 = ${rupees(inst)}` : `One of the four instalments is already repaid, so three are left: ${rupees(total)} ÷ 3 = ${rupees(inst)}`,
        },
        { title: 'Release', text: `${d}% of ${rupees(inst)} = ${correct}` },
      ],
      explanation: `The reserve on the ${rupees(inst)} repaid is no longer needed: ${correct}.`,
      ...mcqFromErrors(rng, correct, [
        err(rupees(((total - inst) * d) / 100), 'Gave the reserve still required.', 'That is what stays in the reserve.', true),
        err(rupees((total * d) / 100), 'Released the whole reserve.', 'Debentures are still outstanding.'),
        err(rupees((inst * investPct(y)) / 100), 'Used the investment percentage.', `The reserve is ${d}%.`),
        // On the second instalment a quarter of the debentures still outstanding is less than one instalment.
        ...(which === 'second'
          ? [err(rupees((total / 4) * d / 100), 'Took a quarter of the debentures still outstanding as the instalment.', 'One quarter of the original issue has already been repaid, so each instalment is a third of what is left.')]
          : []),
      ]),
    };
  },
  verify(q) {
    const shown = readAmount(q.options.find((o) => o.id === q.answer)?.text);
    const left = /repays the second of four/.test(q.prompt.text) ? 3 : 4;
    return near(shown, ((amt(q, 'Debentures before') / left) * drrPct(yearIn(q))) / 100);
  },
};

// ---------------------------------------------------------------- long

export const longReserveNoteTemplate: Template<LongQuestion> = {
  ...meta('A24.long-reserve-note', 'c2', 'long', 'medium', 5),
  generate(rng) {
    const y = pickYear(rng);
    const steps = [
      'Purpose: the reserve sets profits aside so that the company is in a position to repay its debentures when they fall due.',
      'Source and use: it is created out of profits available for payment of dividend and may be used only for redeeming debentures.',
      `Class of company: an unlisted company outside the financial classes keeps ${drrPct(y)}% of the debentures outstanding; banks, AIFIs and listed companies keep none, nor does an unlisted NBFC or housing finance company on a private placement.`,
      `Investment: by 30 April a sum of ${investPct(y)}% of the debentures maturing in the year ending on the next 31 March is invested or deposited, by a listed company on a public issue and an unlisted company outside the financial classes.`,
      'After redemption: the reserve is transferred to General Reserve, and for partly convertible debentures it is created only on the non-convertible portion.',
    ];
    return {
      prompt: rich(`Write a short note on the Debenture Redemption Reserve for the board of ${pickCompany(rng)}.`),
      conventions: [RULE(y)],
      hints: ['Cover why, from what, who, how much, and what happens afterwards.'],
      working: [{ title: 'Plan the answer', text: 'Purpose, source and use, class of company, investment, after redemption.' }],
      explanation: 'A full note covers the purpose, source, class of company, investment and what follows redemption.',
      steps: steps.map((text) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return q.steps.length === 5 && q.steps.every((s) => s.marks === 1) && /General Reserve/.test(q.steps[4]?.text ?? '') && /available for payment of dividend/.test(q.steps[1]?.text ?? '');
  },
};

export const theoryTemplates = [
  tfBasicsTemplate,
  tfReserveTemplate,
  tfMethodsTemplate,
  mcqClassTemplate,
  mcqAfterRedemptionTemplate,
  mcqInstalmentReleaseTemplate,
  longReserveNoteTemplate,
] as Template[];
