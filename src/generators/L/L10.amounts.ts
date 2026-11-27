/**
 * L10 amounts: the three multiple-choice templates that turn on a figure. What the agent must pay over
 * after the retainer (Sections 217, 218 and 220), the benefit of a secret dealing (Section 216) and
 * how much of an excess of authority binds the principal (Sections 227 and 228). Verify recomputes each
 * answer from the printed question.
 */
import type { McqQuestion } from '@/content/types';
import { table } from '@/content/rich';
import type { Template } from '../api';
import { ACT, amountOf, err, mcqBody, mcqShapeOk, meta, NIL, NO_TAX, optionText, pickVars, rupees, WHOLE, type Body } from './L10.shared';

const figure = (cell: string | undefined) => Number((cell ?? '').replace(/[^\d]/g, ''));
const after = (text: string, words: string) => figure(new RegExp(`${words} ₹ ([\\d,]+)`).exec(text)?.[1]);

// ---------------------------------------------------------------- c6: what the agent pays over

export const OWN_SALE_ROW = 'Sold within the principal’s instructions';
export const MISCONDUCT_ROW = 'Sold in breach of instructions';
const ROWS = ['Expenses properly incurred in the agency', 'Advance made to the principal'];

/** The sum due to the principal, by the retainer in Section 217 and Section 220 on the misconducted sale. */
export function payOver(good: number, bad: number, ratePct: number, expenses: number, advance: number): number {
  return good + bad - (good * ratePct) / 100 - expenses - advance;
}

export const payOverTemplate: Template<McqQuestion> = {
  ...meta('L10.mcq-pay-over', 'c6', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const rate = rng.pick([2, 3, 4, 5]);
    const good = rng.step(400000, 1200000, 50000);
    const bad = rng.pick([0, rng.step(100000, 300000, 25000)]);
    const expenses = rng.step(8000, 40000, 2000);
    const advance = rng.step(50000, 150000, 10000);
    const answer = payOver(good, bad, rate, expenses, advance);
    const commission = (good * rate) / 100;
    const fullCommission = ((good + bad) * rate) / 100;
    const wrong = [
      err(rupees(answer + advance), 'Left out the advance made to the principal.', 'Section 217 lets the agent retain advances as well as expenses and remuneration.', true),
      err(rupees(answer + expenses), 'Left out the expenses.', 'Expenses properly incurred may be retained under Section 217.'),
      bad > 0
        ? err(rupees(answer + commission - fullCommission), 'Took commission on the sale made in breach of instructions.', 'Section 220 gives no remuneration for the part of the business that was misconducted.')
        : err(rupees(answer + commission), 'Left out the commission.', 'Remuneration may be retained under Section 217.'),
    ];
    const breach = bad > 0 ? ` One lot was sold in breach of ${v.p}’s instructions; ${v.p} accepts that sale and claims no damages for it.` : '';
    const rows = [[OWN_SALE_ROW, rupees(good)], ...(bad > 0 ? [[MISCONDUCT_ROW, rupees(bad)]] : []), [ROWS[0] ?? '', rupees(expenses)], [ROWS[1] ?? '', rupees(advance)]];
    return mcqBody(rng, {
      prompt: {
        text: `${v.a} sold goods for ${v.p} and received the whole price. The agreed commission is ${rate}% of sales.${breach} The figures are below.\n\nHow much must ${v.a} pay over to ${v.p}?`,
        tables: [table(['Item', 'Amount'], rows)],
      },
      conventions: [ACT, WHOLE, 'Commission is earned on sales properly made and is due once the sale is complete.'],
      hints: ['Start from all the money received.', bad > 0 ? 'Section 220 removes commission on the misconducted part.' : 'Section 217 lists what may be retained.'],
      working: [
        { title: 'Commission', text: `${rate}% of ${rupees(good)} = ${rupees(commission)}` },
        { title: 'Pay over', text: `${rupees(good + bad)} - ${rupees(commission)} - ${rupees(expenses)} - ${rupees(advance)} = ${rupees(answer)}` },
      ],
      explanation: `Under Sections 217 and 218 ${v.a} retains the commission, expenses and advance and pays over ${rupees(answer)}.`,
      correct: rupees(answer),
      errors: wrong,
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const cell = (label: string) => figure(rows.find((r) => r[0] === label)?.[1]);
    const rate = Number(/commission is (\d+)% of sales/.exec(q.prompt.text)?.[1]);
    const received = cell(OWN_SALE_ROW) + cell(MISCONDUCT_ROW);
    const expected = received - (cell(OWN_SALE_ROW) * rate) / 100 - cell(ROWS[0] ?? '') - cell(ROWS[1] ?? '');
    return mcqShapeOk(q) && q.conventions.includes(ACT) && amountOf(optionText(q, q.answer)) === expected;
  },
};

// ---------------------------------------------------------------- c5: benefit of a secret dealing

export const CONSENT_WORDS = 'first telling';
const HIDDEN = 'without telling';

export const secretProfitTemplate: Template<McqQuestion> = {
  ...meta('L10.mcq-secret-profit', 'c5', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const cost = rng.step(1200000, 3000000, 50000);
    const gain = rng.step(100000, 500000, 25000);
    const price = cost + gain;
    const told = rng.bool();
    const lead = told
      ? `${first(v.a)} bought it from ${v.t} for ${rupees(cost)} in ${first(v.a)}’s own name, ${CONSENT_WORDS} ${v.p} every material fact and obtaining ${first(v.p)}’s consent, and then sold it to ${v.p} for ${rupees(price)}.`
      : `${first(v.a)} bought it from ${v.t} for ${rupees(cost)} in ${first(v.a)}’s own name, ${HIDDEN} ${v.p}, and then sold it to ${v.p} for ${rupees(price)}.`;
    const correct = told ? NIL : rupees(gain);
    const errors = told
      ? [
          err(rupees(gain), 'Applied Section 216 to a dealing made with consent.', 'Section 216 applies to a dealing without the principal’s knowledge.', true),
          err(rupees(price), 'Thought the whole price comes back.', 'The principal keeps the plot and consented to the deal.'),
          err(rupees(cost), 'Took the agent’s buying price.', 'That price was paid to the seller, not to the principal.'),
        ]
      : [
          err(NIL, 'Thought the agent keeps the profit if the principal keeps the plot.', 'Section 216 gives the principal any benefit from the secret dealing.', true),
          err(rupees(price), 'Claimed the whole price while keeping the plot.', 'The claim is for the benefit, not the price paid for what is kept.'),
          err(rupees(cost), 'Took the agent’s buying price.', 'The benefit is the difference between the two prices.'),
        ];
    return mcqBody(rng, {
      prompt: { text: `${v.p} asked ${v.a} to find and buy a plot of land for ${v.p}. ${lead} ${first(v.p)} keeps the plot.\n\nWhat amount can ${v.p} claim from ${v.a} as the benefit of the dealing?` },
      conventions: [ACT, WHOLE, NO_TAX],
      hints: ['Did the principal know of the dealing and agree to it?', 'The benefit is what the agent gained.'],
      working: [{ title: 'Benefit', text: told ? 'The dealing was made with consent after full disclosure, so Section 216 gives no claim.' : `${rupees(price)} - ${rupees(cost)} = ${rupees(gain)}` }],
      explanation: told ? 'Nil. Sections 215 and 216 protect a principal who did not know and consent; here the agent disclosed everything first.' : `Under Section 216 ${v.p} may claim the benefit of ${rupees(gain)}, the agent’s gain on the secret dealing.`,
      correct,
      errors,
    });
  },
  verify(q) {
    const cost = after(q.prompt.text, 'for');
    const price = after(q.prompt.text, 'sold it to .+? for');
    const expected = q.prompt.text.includes(CONSENT_WORDS) ? 0 : price - cost;
    return mcqShapeOk(q) && q.conventions.includes(ACT) && cost > 0 && price > cost && amountOf(optionText(q, q.answer)) === expected;
  },
};

function first(name: string): string {
  return name.split(' ')[0] ?? name;
}

// ---------------------------------------------------------------- c7: excess of authority

export const SEPARATE_WORDS = 'each at its own stated price';
export const LUMP_WORDS = 'for one lump sum';

export const excessTemplate: Template<McqQuestion> = {
  ...meta('L10.mcq-excess-amount', 'c7', 'mcq', 'complex', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const unit = rng.step(300, 900, 50);
    const allowed = rng.step(300, 600, 100);
    const extra = rng.step(100, 200, 50);
    if (rng.bool()) {
      const within = allowed * unit;
      const extraPrice = extra * unit;
      return mcqBody(rng, {
        prompt: { text: `${v.p} authorised ${v.a} to buy ${allowed} bags of cement. ${v.a} bought from ${v.t} ${allowed} bags of cement for ${rupees(within)} and also ${extra} bags of lime for ${rupees(extraPrice)}, ${SEPARATE_WORDS}.\n\nFor what amount is ${v.p} bound, as between ${v.p} and ${v.a}?` },
        conventions: [ACT, WHOLE],
        hints: ['Can the part within authority be separated from the rest?'],
        working: [{ title: 'Separate the parts', text: `The cement at ${rupees(within)} is within authority; the lime at ${rupees(extraPrice)} is not, and each has its own price.` }],
        explanation: `Under Section 227 only the part within authority binds, as between agent and principal: ${rupees(within)}.`,
        correct: rupees(within),
        errors: [
          err(rupees(within + extraPrice), 'Treated the whole deal as binding.', 'Section 227 cuts off the separable excess.', true),
          err(NIL, 'Applied Section 228 to a separable excess.', 'The two purchases are priced apart.'),
          err(rupees(extraPrice), 'Took the part beyond authority.', 'The lime is the excess.'),
        ],
      });
    }
    const total = allowed + extra;
    const lump = total * unit;
    const within = allowed * unit;
    const excess = extra * unit;
    return mcqBody(rng, {
      prompt: { text: `${v.p} authorised ${v.a} to buy ${allowed} bags of cement. ${v.a} bought from ${v.t} ${allowed} bags of cement and ${extra} bags of lime ${LUMP_WORDS} of ${rupees(lump)}, with no separate price for either.\n\nFor what amount is ${v.p} bound, as between ${v.p} and ${v.a}?` },
      conventions: [ACT, WHOLE],
      hints: ['Can the part within authority be separated from the rest?'],
      working: [{ title: 'Separate the parts', text: 'One lump sum for the cement and the lime: the excess cannot be separated, so Section 228 applies.' }],
      explanation: `Nil. Under Section 228 the excess cannot be separated, so ${v.p} need not recognise the transaction.`,
      correct: NIL,
      errors: [
        err(rupees(within), 'Worked out a share of the lump sum by the number of bags.', 'Section 227 applies only if the parts can be separated; the contract fixes no such price.', true),
        err(rupees(lump), 'Treated the whole deal as binding.', 'Section 228 lets the principal refuse an inseparable excess.'),
        err(rupees(excess), 'Took a share of the lump sum for the lime.', 'The lime is what the principal did not authorise.'),
      ],
    });
  },
  verify(q) {
    const text = q.prompt.text;
    let expected = NaN;
    if (text.includes(LUMP_WORDS)) expected = 0;
    if (text.includes(SEPARATE_WORDS)) expected = after(text, 'bags of cement for');
    return mcqShapeOk(q) && q.conventions.includes(ACT) && amountOf(optionText(q, q.answer)) === expected;
  },
};

export const amountTemplates: Template[] = [payOverTemplate, secretProfitTemplate, excessTemplate];
