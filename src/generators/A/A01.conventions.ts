/**
 * A01 templates on the conventions: consistency, conservatism (prudence), materiality and full
 * disclosure (c7); the fundamental accounting assumptions under AS 1 (c8); and the qualitative
 * characteristics of financial statements (c9).
 */
import type { NumericQuestion } from '@/content/types';
import { table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AS1,
  LOWER_OF,
  WHOLE_RUPEES,
  byRules,
  caseMcqTemplate,
  err,
  meta,
  numericBody,
  pickCast,
  rupees,
  rupeesIn,
  tf,
  tfTemplate,
  type Body,
  type Cast,
  type McqCase,
} from './A01.shared';

const CONSISTENCY = 'Consistency';
const CONSERVATISM = 'Conservatism (prudence)';
const MATERIALITY = 'Materiality';
const DISCLOSURE = 'Full disclosure';
const ENTITY = 'Business entity concept';
const MATCHING = 'Matching concept';
const GOING = 'Going concern concept';
const PERIOD = 'Periodicity concept';
const MONEY = 'Money measurement concept';

const labelCase = (ask: string) => (text: string, correct: string, errors: McqCase['errors'], working: string): McqCase => ({
  text: `${text}\n\n${ask}`,
  correct,
  errors,
  working,
  explanation: `${correct}. ${working}`,
});

// ---------------------------------------------------------------- c7: which convention

const conventionCase = labelCase('Which accounting convention does this follow?');

const conventionCases = [
  (c: Cast) =>
    conventionCase(
      `${c.firm} has valued its inventory on the first-in, first-out basis for years and does so again this year, so that this year’s profit can be compared with last year’s.`,
      CONSISTENCY,
      [
        err(DISCLOSURE, 'Thought the point is telling readers which method is used.', 'Disclosure says which method is used; using the same method year after year is consistency.', true),
        err(CONSERVATISM, 'Thought the choice of method is about caution.', 'Nothing here is about providing for losses; the point is keeping the same method.'),
        err(MATERIALITY, 'Thought the point is the size of the inventory.', 'The treatment is about using the same method each year, not about whether the amount is significant.'),
      ],
      'Applying the same accounting policy from one year to the next keeps the results comparable.',
    ),
  (c: Cast) =>
    conventionCase(
      `${c.company} provides in its accounts for the loss it expects on a lawsuit it is likely to lose, but does not record the gain it hopes for from another case it expects to win.`,
      CONSERVATISM,
      [
        err(DISCLOSURE, 'Thought the treatment is about informing readers.', 'Disclosure informs; recognising the likely loss while leaving out the hoped-for gain is prudence.', true),
        err(MATERIALITY, 'Thought the gain is left out because it is small.', 'The gain is left out because it is uncertain, not because of its size.'),
        err(CONSISTENCY, 'Thought the treatment is about following last year’s method.', 'Nothing is said about earlier years; the point is caution about losses and gains.'),
      ],
      'Prudence requires a likely loss to be provided for but does not allow an uncertain gain to be recognised.',
    ),
  (c: Cast, rng: Rng) => {
    const price = rng.step(150, 450, 10);
    return conventionCase(
      `${c.firm} buys a stapler for ${rupees(price)} that will last several years, and writes the whole amount off as an expense at once instead of depreciating it.`,
      MATERIALITY,
      [
        err(CONSERVATISM, 'Thought writing it off is done out of caution.', 'Writing it off does lower profit, but the reason is that the amount is too small to affect anyone’s decisions.', true),
        err(CONSISTENCY, 'Thought the reason is following an earlier method.', 'The treatment rests on the small size of the amount, not on past practice.'),
        err(DISCLOSURE, 'Thought the point is how the item is shown to readers.', 'The question is whether the amount is significant enough to account for separately, which is materiality.'),
      ],
      'An amount too small to influence the decisions of users can be treated in the simplest way.',
    );
  },
  (c: Cast) =>
    conventionCase(
      `${c.company} gives notes to its accounts setting out the accounting policies it follows and a guarantee it has given for a supplier’s bank loan.`,
      DISCLOSURE,
      [
        err(CONSISTENCY, 'Thought listing the policies points to consistency.', 'Consistency is keeping the same policies; setting out the policies and the guarantee for readers is full disclosure.', true),
        err(CONSERVATISM, 'Thought mentioning the guarantee is done out of caution.', 'The guarantee is not provided for as a loss; it is disclosed so that readers know of it.'),
        err(MATERIALITY, 'Thought the notes exist because the amounts are small.', 'The notes give readers significant information; materiality only decides what is significant enough to include.'),
      ],
      'All information that matters to users, including policies and commitments such as guarantees, should be disclosed.',
    ),
  (c: Cast, rng: Rng) => {
    const nrv = rng.step(60000, 200000, 5000);
    const cost = nrv + rng.step(10000, 60000, 5000);
    return conventionCase(
      `The closing inventory of ${c.firm} cost ${rupees(cost)}, but it can now be sold for only ${rupees(nrv)} after selling expenses. The firm shows it at ${rupees(nrv)}.`,
      CONSERVATISM,
      [
        err('Historical cost concept', 'Thought the historical cost concept explains the figure.', 'The historical cost concept would keep the inventory at cost; writing it down to the lower realisable value is prudence.', true),
        err(CONSISTENCY, 'Thought the write-down is about following last year’s method.', 'Nothing is said about earlier years; the write-down provides for an expected loss.'),
        err(DISCLOSURE, 'Thought the figure is chosen to inform readers.', 'The amount itself is reduced; that is recognising a loss, not just disclosing it.'),
      ],
      'Valuing inventory at the lower of cost and net realisable value provides for the expected loss, which is prudence.',
    );
  },
  (c: Cast, rng: Rng) => {
    const postage = rng.int(20, 95);
    return conventionCase(
      `Small items such as ${rupees(postage)} spent on postage are shown by ${c.firm} together under sundry expenses rather than as separate items.`,
      MATERIALITY,
      [
        err(DISCLOSURE, 'Thought full disclosure needs every item shown separately.', 'Full disclosure covers information that matters; amounts this small need not be shown separately, which is materiality.', true),
        err(CONSISTENCY, 'Thought grouping is about following last year’s format.', 'The reason for grouping is the small size of the amounts.'),
        err(CONSERVATISM, 'Thought grouping small items is a cautious practice.', 'Grouping does not change profit at all; it is about what is significant enough to show.'),
      ],
      'Items too small to influence users’ decisions can be grouped together.',
    );
  },
];

const judgeConvention = byRules<string>([
  [/first-in, first-out basis for years and does so again/, CONSISTENCY],
  [/loss it expects on a lawsuit it is likely to lose/, CONSERVATISM],
  [/buys a stapler for/, MATERIALITY],
  [/gives notes to its accounts setting out the accounting policies/, DISCLOSURE],
  [/can now be sold for only .* after selling expenses/, CONSERVATISM],
  [/spent on postage are shown/, MATERIALITY],
]);

export const mcqWhichConventionTemplate = caseMcqTemplate({
  id: 'A01.mcq-which-convention',
  conceptId: 'c7',
  difficulty: 'medium',
  cases: conventionCases,
  hints: ['Same method every year, caution about losses, size of the amount, or telling readers everything that matters?'],
  judge: judgeConvention,
});

// ---------------------------------------------------------------- c7: which concept or convention is violated

const violatedCase = labelCase('Which accounting concept or convention has been violated?');

const violatedCases = [
  (c: Cast, rng: Rng) => {
    const rent = rng.step(12000, 40000, 500);
    return violatedCase(
      `${c.owner} pays the monthly rent of ${rupees(rent)} for the family flat out of the bank account of ${c.firm} and records it as rent expense of the firm.`,
      ENTITY,
      [
        err(MATCHING, 'Thought the error is about charging the rent to the wrong period.', 'Matching sets a period’s expenses against its revenue; the flaw here is that the rent is not an expense of the firm at all.', true),
        err(MATERIALITY, 'Thought the problem is the size of the amount.', 'A personal expense is never the firm’s expense, however small.'),
        err(PERIOD, 'Thought the rent has been put in the wrong year.', 'The rent is for the current month; the problem is whose expense it is.'),
      ],
      'The owner and the business are separate, so the rent of the owner’s home is drawings, not an expense of the firm.',
    );
  },
  (c: Cast) =>
    violatedCase(
      `${c.firm} switches its inventory valuation between first-in, first-out and weighted average each year, choosing whichever shows a steadier profit.`,
      CONSISTENCY,
      [
        err(CONSERVATISM, 'Thought the switching is a matter of caution.', 'Switching to smooth profit is not caution; it destroys comparison between years, which consistency protects.', true),
        err(MATERIALITY, 'Thought the problem is the size of the inventory.', 'The flaw is changing the method without a proper reason, whatever the amount.'),
        err(DISCLOSURE, 'Thought the only problem is a lack of disclosure.', 'Even if disclosed, changing policy each year just to steady the profit breaks consistency.'),
      ],
      'A policy may be changed only for a proper reason, such as a law, an accounting standard or a more appropriate presentation, not to manage profit.',
    ),
  (c: Cast, rng: Rng) => {
    const premium = rng.step(60000, 240000, 12000);
    return violatedCase(
      `On 1 January 2027 ${c.firm} pays ${rupees(premium)} for fire insurance covering the twelve months to 31 December 2027, and charges the whole amount to its profit for the year ended 31 March 2027.`,
      MATCHING,
      [
        err(CONSERVATISM, 'Thought charging more is acceptable prudence.', 'Prudence does not allow next year’s cost to be charged this year; each cost goes to the period it benefits.', true),
        err(GOING, 'Thought the problem is the continuity of the business.', 'The business is continuing; the flaw is the period to which the cost is charged.'),
        err(MATERIALITY, 'Thought the amount is too small to matter.', 'Nine months of a large premium belong to next year; that is significant.'),
      ],
      'Only three months of the cover fall in this year; the other nine months are a prepaid expense, to be matched with next year’s revenue.',
    );
  },
  (c: Cast, rng: Rng) => {
    const loan = rng.step(2000000, 9000000, 500000);
    return violatedCase(
      `${c.company} has guaranteed a bank loan of ${rupees(loan)} taken by another company, but mentions the guarantee nowhere in its financial statements or notes.`,
      DISCLOSURE,
      [
        err(MATERIALITY, 'Named the test of significance instead of the rule that was broken.', 'The guarantee is large, so it is material; it is the failure to disclose a material fact that breaks full disclosure.', true),
        err(CONSERVATISM, 'Thought the guarantee should have been charged as a loss.', 'No loss is expected yet; the flaw is that readers are not told about the guarantee.'),
        err(CONSISTENCY, 'Thought the problem is a change of method.', 'No method has changed; information that matters has been left out.'),
      ],
      'A significant commitment such as a guarantee must be disclosed so that users are not misled.',
    );
  },
  (c: Cast, rng: Rng) => {
    const debt = rng.step(40000, 200000, 5000);
    return violatedCase(
      `A customer who owes ${c.firm} ${rupees(debt)} has gone into serious financial difficulty and is unlikely to pay, but the firm makes no provision for the likely loss, hoping the customer will recover.`,
      CONSERVATISM,
      [
        err(DISCLOSURE, 'Thought a note about the debt would be enough.', 'Telling readers is not enough; prudence requires the likely loss to be provided for in the accounts.', true),
        err(CONSISTENCY, 'Thought the problem is a change of method.', 'Nothing is said about a change; the flaw is ignoring a likely loss.'),
        err(MONEY, 'Thought the doubtful debt cannot be measured in money.', 'The amount owed is known in rupees; the problem is that the likely loss is ignored.'),
      ],
      'A loss that is likely must be provided for, even before it is certain.',
    );
  },
];

const judgeViolated = byRules<string>([
  [/for the family flat out of the bank account/, ENTITY],
  [/switches its inventory valuation between/, CONSISTENCY],
  [/fire insurance covering the twelve months to 31 December 2027/, MATCHING],
  [/mentions the guarantee nowhere/, DISCLOSURE],
  [/is unlikely to pay, but the firm makes no provision/, CONSERVATISM],
]);

export const mcqConceptViolatedTemplate = caseMcqTemplate({
  id: 'A01.mcq-concept-violated',
  conceptId: 'c7',
  difficulty: 'complex',
  cases: violatedCases,
  hints: ['Say what the right treatment would be, then name the idea that requires it.', 'Several ideas may sound close; pick the one whose rule is broken.'],
  conventions: ['The financial year runs from 1 April to 31 March.'],
  judge: judgeViolated,
});

// ---------------------------------------------------------------- c7: closing inventory at the lower of cost and net realisable value

const GOODS = ['Cotton shirts', 'Steel almirahs', 'Ceiling fans', 'Pressure cookers', 'School bags', 'LED bulbs', 'Wall clocks', 'Water filters'] as const;

export const numericInventoryLowerTemplate: Template<NumericQuestion> = {
  ...meta('A01.numeric-inventory-lower', 'c7', 'numeric', 'medium', 2),
  kind: 'numeric',
  generate(rng): Body<NumericQuestion> | null {
    const c = pickCast(rng);
    const names = rng.shuffle(GOODS).slice(0, 3);
    const costs = names.map(() => rng.step(40000, 250000, 5000));
    // Item 1 has fallen below cost, item 2 is above cost, item 3 either way.
    const nrvs = costs.map((cost, i) => {
      const down = i === 0 || (i === 2 && rng.bool());
      return down ? cost - rng.step(5000, Math.min(40000, cost - 20000), 5000) : cost + rng.step(5000, 60000, 5000);
    });
    const order = rng.shuffle([0, 1, 2]);
    const rows = order.map((i) => [names[i] ?? '', costs[i] ?? 0, nrvs[i] ?? 0] as const);
    const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
    const lower = sum(rows.map(([, cost, nrv]) => Math.min(cost, nrv)));
    const totalCost = sum(costs);
    const totalNrv = sum(nrvs);
    const higher = sum(rows.map(([, cost, nrv]) => Math.max(cost, nrv)));
    return numericBody({
      prompt: {
        text: `${c.owner} is valuing the closing inventory of ${c.firm} on 31 March 2027. Find the amount at which the closing inventory should be shown.`,
        tables: [table(['Item', 'Cost', 'Net realisable value'], rows.map(([name, cost, nrv]) => [name, rupees(cost), rupees(nrv)]))],
      },
      conventions: [LOWER_OF, 'Cost and net realisable value are compared item by item.', WHOLE_RUPEES],
      hints: ['For each item, take the lower of cost and net realisable value.', 'Add the lower figures.'],
      working: [
        ...rows.map(([name, cost, nrv]) => ({ title: name, text: `Lower of ${rupees(cost)} and ${rupees(nrv)} = ${rupees(Math.min(cost, nrv))}` })),
        { title: 'Total', text: `${rows.map(([, cost, nrv]) => rupees(Math.min(cost, nrv))).join(' + ')} = ${rupees(lower)}` },
      ],
      explanation: `Prudence requires an expected loss to be recognised but an expected gain to wait until it is realised, so each item is taken at the lower of cost and net realisable value: ${rupees(lower)}.`,
      answer: lower,
      errors: [
        err(totalCost, 'Valued every item at cost.', 'An item whose net realisable value has fallen below cost must be written down; prudence does not let the expected loss wait.', true),
        err(totalNrv, 'Valued every item at net realisable value.', 'Items worth more than cost stay at cost; showing them higher would anticipate a profit not yet realised.'),
        err(higher, 'Took the higher of cost and net realisable value for each item.', 'Prudence takes the lower figure, never the higher.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (rows.length !== 3) return false;
    // A second route: total cost less the shortfall of each item that has fallen below cost.
    let total = 0;
    let shortfall = 0;
    for (const r of rows) {
      const [cost, nrv] = [rupeesIn(r[1] ?? '')[0], rupeesIn(r[2] ?? '')[0]];
      if (cost === undefined || nrv === undefined) return false;
      total += cost;
      if (nrv < cost) shortfall += cost - nrv;
    }
    return total - shortfall === q.answer && q.display === rupees(q.answer);
  },
};

// ---------------------------------------------------------------- c7: true/false on the conventions

const conventionItems = [
  (c: Cast) =>
    tf(
      `Under the convention of conservatism, ${c.firm} provides for all known and likely losses but does not recognise a profit until it is realised.`,
      true,
      'Prudence means recognising expected losses at once while recognising gains only when they are realised.',
      'Thought prudence treats expected gains and losses alike.',
      'The convention is lopsided on purpose: losses are anticipated, gains are not.',
    ),
  (c: Cast) =>
    tf(
      `Conservatism allows ${c.company} to build secret reserves by deliberately understating its assets and profits.`,
      false,
      'Prudence is caution in the face of uncertainty; it does not permit deliberate understatement or secret reserves, which would make the statements unreliable.',
      'Treated prudence as a licence to understate.',
      'Deliberately understating profit misleads users as much as overstating it.',
    ),
  (c: Cast) =>
    tf(
      `${c.company} may change an accounting policy if a law or an accounting standard requires it, or if the change gives a more appropriate presentation, and should disclose the change and its effect.`,
      true,
      'Consistency does not forbid change: a policy may be changed for one of these reasons, and the change and its effect are disclosed.',
      'Thought consistency forbids any change of policy.',
      'A change for a proper reason, disclosed, still lets users compare the years.',
    ),
  (c: Cast) =>
    tf(
      `Under the consistency convention, once ${c.firm} has chosen an accounting policy it can never change it.`,
      false,
      'A policy can be changed when a law or an accounting standard requires it or when the change gives a more appropriate presentation; consistency only rules out changes without good reason.',
      'Read consistency as an absolute ban on change.',
      'Consistency protects comparability, which a justified and disclosed change does not destroy.',
    ),
  (c: Cast) =>
    tf(
      `Whether an item in the accounts of ${c.company} is material depends on its nature as well as its amount, so even a small amount can be material.`,
      true,
      'An item is material if leaving it out or misstating it could influence users’ decisions; some items matter because of their nature, whatever their size.',
      'Judged materiality by amount alone.',
      'A small payment of an unusual or sensitive kind can still matter to users.',
    ),
  (c: Cast) =>
    tf(
      `Under the full disclosure convention, ${c.company} must show every transaction, however small, as a separate line in its financial statements.`,
      false,
      'Full disclosure requires all information that matters to be disclosed; under materiality, small items can be grouped together.',
      'Thought full disclosure means showing everything separately.',
      'Too much detail hides what matters; disclosure is about significant information.',
    ),
  (c: Cast, rng: Rng) => {
    const cost = rng.step(80000, 300000, 5000);
    const fallen = rng.bool();
    const nrv = fallen ? cost - rng.step(10000, 50000, 5000) : cost + rng.step(10000, 50000, 5000);
    const truth = rng.bool();
    const lower = Math.min(cost, nrv);
    const claimed = truth ? lower : Math.max(cost, nrv);
    return tf(
      `The closing inventory of ${c.firm} cost ${rupees(cost)} and its net realisable value is ${rupees(nrv)}. Under conservatism it is shown at ${rupees(claimed)}.`,
      truth,
      truth
        ? `Inventory is shown at the lower of cost and net realisable value, ${rupees(lower)}.`
        : `Inventory is shown at the lower of cost and net realisable value, which is ${rupees(lower)}, not ${rupees(claimed)}.`,
      truth ? 'Expected inventory always to be shown at cost, or always at net realisable value.' : 'Took the higher of cost and net realisable value.',
      'Prudence takes the lower of cost and net realisable value: a loss is recognised, a gain is not anticipated.',
    );
  },
];

const judgeConventions = byRules<boolean>([
  [/provides for all known and likely losses but does not recognise a profit/, true],
  [/build secret reserves/, false],
  [/may change an accounting policy if a law or an accounting standard requires it/, true],
  [/it can never change it/, false],
  [/depends on its nature as well as its amount/, true],
  [/must show every transaction, however small, as a separate line/, false],
  [
    /closing inventory of .* cost .* and its net realisable value is/,
    (t) => {
      const [cost, nrv, claimed] = rupeesIn(t);
      return cost !== undefined && nrv !== undefined && claimed !== undefined ? claimed === Math.min(cost, nrv) : undefined;
    },
  ],
]);

export const tfConventionsTemplate = tfTemplate({
  id: 'A01.tf-conventions',
  conceptId: 'c7',
  difficulty: 'complex',
  items: conventionItems,
  hints: ['Prudence: anticipate losses, not gains, and never understate on purpose.', 'Consistency allows a change for a proper reason, disclosed.'],
  judge: judgeConventions,
});

// ---------------------------------------------------------------- c8: the fundamental accounting assumptions

const FUNDAMENTAL = ['Going concern', 'Consistency', 'Accrual'] as const;
const NOT_FUNDAMENTAL = ['Prudence', 'Materiality', 'Substance over form', 'Business entity', 'Money measurement'] as const;

const NO_DISCLOSURE = 'No specific disclosure is needed';
const DISCLOSE_FACT = 'The fact that the assumption has not been followed must be disclosed';
const THREE = 'Going concern, consistency and accrual';

const fundamentalCases = [
  (c: Cast, rng: Rng) => {
    const answer = rng.pick(NOT_FUNDAMENTAL);
    return {
      text: `${c.other} is checking the accounts of ${c.company}. Which of the following is not one of the fundamental accounting assumptions under AS 1?`,
      correct: answer,
      errors: [
        err('Consistency', 'Thought consistency is only a convention.', 'AS 1 names consistency as a fundamental accounting assumption, together with going concern and accrual.', true),
        err('Going concern', 'Forgot that going concern is a fundamental assumption.', 'AS 1 assumes the enterprise will continue in operation for the foreseeable future.'),
        err('Accrual', 'Forgot that accrual is a fundamental assumption.', 'AS 1 assumes revenues and costs are recognised as earned or incurred, not as cash moves.'),
      ],
      working: `The three fundamental accounting assumptions under AS 1 are going concern, consistency and accrual. ${answer} is not one of them.`,
      explanation: `${answer}. The fundamental accounting assumptions are going concern, consistency and accrual.`,
    };
  },
  (c: Cast) => ({
    text: `${c.company} follows all three fundamental accounting assumptions in preparing its accounts. What does AS 1 require it to disclose about them?`,
    correct: NO_DISCLOSURE,
    errors: [
      err('A statement that each assumption has been followed', 'Thought following the assumptions must be stated.', 'AS 1 presumes the assumptions are followed; a disclosure is needed only when one is not.', true),
      err('A statement about going concern only', 'Thought going concern alone must always be stated.', 'None of the three needs a statement while it is being followed.'),
      err('The reasons for following each assumption', 'Thought the reasons must be explained.', 'Following the assumptions is the normal case and needs no explanation.'),
    ],
    working: 'The fundamental accounting assumptions are presumed to be followed, so no disclosure is required when they are.',
    explanation: `${NO_DISCLOSURE}. AS 1 requires disclosure only if a fundamental accounting assumption is not followed.`,
  }),
  (c: Cast) => ({
    text: `In preparing its accounts, ${c.company} has not followed the accrual assumption for one item of income. What does AS 1 require?`,
    correct: DISCLOSE_FACT,
    errors: [
      err('Nothing, because the fundamental assumptions are never disclosed', 'Thought the assumptions never need disclosure.', 'They need none while they are followed; a departure must be disclosed.', true),
      err('A statement that all three assumptions have been followed', 'Thought the usual wording can still be given.', 'That would be untrue: one assumption has not been followed for this item.'),
      err('Only the accounting policy for the item, without mentioning the departure', 'Thought describing the policy is enough.', 'AS 1 requires the fact of not following the assumption itself to be disclosed.'),
    ],
    working: 'When a fundamental accounting assumption is not followed, AS 1 requires that fact to be disclosed.',
    explanation: `${DISCLOSE_FACT}. Users presume the assumptions are followed, so a departure must be stated.`,
  }),
  (c: Cast) => ({
    text: `${c.other} is studying the accounting policies of ${c.company}. Which three are the fundamental accounting assumptions under AS 1?`,
    correct: THREE,
    errors: [
      err('Prudence, substance over form and materiality', 'Mixed up the assumptions with the considerations for choosing policies.', 'AS 1 lists prudence, substance over form and materiality as considerations in selecting and applying accounting policies, not as fundamental assumptions.', true),
      err('Going concern, conservatism and accrual', 'Put conservatism in place of consistency.', 'Conservatism (prudence) guides the choice of policies; consistency is the fundamental assumption.'),
      err('Business entity, money measurement and periodicity', 'Gave three basic concepts instead.', 'These are basic accounting concepts, but AS 1 names going concern, consistency and accrual as its fundamental assumptions.'),
    ],
    working: 'AS 1 names going concern, consistency and accrual as the fundamental accounting assumptions.',
    explanation: `${THREE}. They are presumed to be followed unless the accounts say otherwise.`,
  }),
];

export const mcqFundamentalAssumptionTemplate = caseMcqTemplate({
  id: 'A01.mcq-fundamental-assumption',
  conceptId: 'c8',
  difficulty: 'medium',
  cases: fundamentalCases,
  hints: ['AS 1 has three fundamental accounting assumptions: going concern, consistency and accrual.', 'Disclosure is needed only when one of them is not followed.'],
  conventions: [AS1],
  judge: (prompt, q) => {
    if (/is not one of the fundamental accounting assumptions/.test(prompt)) {
      const outside = q.options.filter((o) => !(FUNDAMENTAL as readonly string[]).includes(o.text));
      return outside.length === 1 && (NOT_FUNDAMENTAL as readonly string[]).includes(outside[0]?.text ?? '') ? outside[0]?.text : undefined;
    }
    if (/follows all three fundamental accounting assumptions/.test(prompt)) return NO_DISCLOSURE;
    if (/has not followed the accrual assumption/.test(prompt)) return DISCLOSE_FACT;
    if (/Which three are the fundamental accounting assumptions/.test(prompt)) return THREE;
    return undefined;
  },
});

// ---------------------------------------------------------------- c8: true/false on the fundamental assumptions

const fundamentalItems = [
  (c: Cast) =>
    tf(
      `${c.other}, who prepares the accounts of ${c.company}, says that under AS 1 the fundamental accounting assumptions are going concern, consistency and accrual.`,
      true,
      'AS 1 names going concern, consistency and accrual as the fundamental accounting assumptions.',
      'Did not recognise the three assumptions named in AS 1.',
      'These three are presumed to underlie every set of financial statements.',
    ),
  (c: Cast) =>
    tf(
      `${c.other}, who prepares the accounts of ${c.company}, says that under AS 1 the fundamental accounting assumptions are prudence, substance over form and materiality.`,
      false,
      'Prudence, substance over form and materiality are the considerations for selecting and applying accounting policies; the fundamental assumptions are going concern, consistency and accrual.',
      'Mixed up the considerations for choosing policies with the fundamental assumptions.',
      'AS 1 keeps the two lists separate.',
    ),
  (c: Cast) =>
    tf(
      `Since ${c.company} has followed all the fundamental accounting assumptions, AS 1 does not require it to disclose that it has followed them.`,
      true,
      'The fundamental accounting assumptions are presumed to be followed, so no disclosure is required when they are.',
      'Thought following the assumptions must be stated.',
      'Disclosure is needed only for a departure.',
    ),
  (c: Cast) =>
    tf(
      `AS 1 requires ${c.company} to state in its accounts that it has followed the going concern, consistency and accrual assumptions.`,
      false,
      'No such statement is required: the assumptions are presumed to be followed, and only a departure must be disclosed.',
      'Thought the assumptions must always be stated.',
      'Users already presume the assumptions are followed.',
    ),
  (c: Cast) =>
    tf(
      `If ${c.company} does not follow one of the fundamental accounting assumptions, AS 1 requires it to disclose that fact.`,
      true,
      'Because users presume the assumptions are followed, a departure from any of them must be disclosed.',
      'Thought a departure can pass without mention.',
      'Without disclosure, users would wrongly presume the assumption was followed.',
    ),
  (c: Cast) =>
    tf(
      `${c.owner} says that conservatism is one of the three fundamental accounting assumptions under AS 1.`,
      false,
      'Conservatism (prudence) is a consideration in selecting accounting policies; the three fundamental assumptions are going concern, consistency and accrual.',
      'Put conservatism among the fundamental assumptions.',
      'Consistency, not conservatism, is the third assumption alongside going concern and accrual.',
    ),
  (c: Cast) =>
    tf(
      `When ${c.company} selects and applies its accounting policies, AS 1 asks it to consider prudence, substance over form and materiality.`,
      true,
      'AS 1 names prudence, substance over form and materiality as the major considerations governing the selection and application of accounting policies.',
      'Did not recognise the considerations for choosing policies.',
      'These guide the choice among acceptable policies so that the statements give a true and fair view.',
    ),
  (c: Cast) =>
    tf(
      `${c.owner} says that consistency is only a convention, so AS 1 does not count it among the fundamental accounting assumptions.`,
      false,
      'AS 1 counts consistency as a fundamental accounting assumption, together with going concern and accrual.',
      'Left consistency out of the fundamental assumptions.',
      'Consistency is both discussed as a convention and named in AS 1 as a fundamental assumption.',
    ),
];

const judgeFundamental = byRules<boolean>([
  [/the fundamental accounting assumptions are going concern, consistency and accrual/, true],
  [/the fundamental accounting assumptions are prudence, substance over form/, false],
  [/AS 1 does not require it to disclose that it has followed them/, true],
  [/AS 1 requires .* to state in its accounts that it has followed/, false],
  [/does not follow one of the fundamental accounting assumptions/, true],
  [/conservatism is one of the three fundamental accounting assumptions/, false],
  [/AS 1 asks it to consider prudence, substance over form and materiality/, true],
  [/consistency is only a convention/, false],
]);

export const tfFundamentalTemplate = tfTemplate({
  id: 'A01.tf-fundamental',
  conceptId: 'c8',
  difficulty: 'complex',
  items: fundamentalItems,
  hints: ['Fundamental assumptions: going concern, consistency, accrual.', 'Considerations for choosing policies: prudence, substance over form, materiality.'],
  conventions: [AS1],
  judge: judgeFundamental,
});

// ---------------------------------------------------------------- c9: qualitative characteristics

const UNDERSTAND = 'Understandability';
const RELEVANCE = 'Relevance';
const RELIABILITY = 'Reliability';
const COMPARABILITY = 'Comparability';

const qualityCase = labelCase('Which qualitative characteristic of financial statements does this describe?');

const qualityCases = [
  (c: Cast) =>
    qualityCase(
      `${c.company} uses the same format and accounting policies each year, discloses those policies, and shows last year’s figures beside this year’s so that readers can follow trends.`,
      COMPARABILITY,
      [
        err(RELEVANCE, 'Thought any useful feature is relevance.', 'Relevance is about influencing decisions; the feature here is that figures can be compared over time and with other businesses.', true),
        err(UNDERSTAND, 'Thought a familiar layout is about understandability.', 'The point is comparing years, which needs the same policies and figures side by side.'),
        err(RELIABILITY, 'Thought the same format makes the figures reliable.', 'Reliability is freedom from error and bias; this is about comparison.'),
      ],
      'Using and disclosing the same policies and showing last year’s figures lets users compare, which is comparability.',
    ),
  (c: Cast) =>
    qualityCase(
      `The information in the statements of ${c.company} is free from material error and bias and faithfully represents the transactions it claims to show.`,
      RELIABILITY,
      [
        err(RELEVANCE, 'Mixed up being correct with being useful for decisions.', 'Relevance is the power to influence decisions; freedom from error and bias, with faithful representation, is reliability.', true),
        err(COMPARABILITY, 'Thought accuracy is about comparability.', 'Comparability lets figures be compared; this is about whether they can be trusted.'),
        err(UNDERSTAND, 'Thought clear and correct means understandable.', 'Understandability is about how easily users can follow the information.'),
      ],
      'Information users can depend on, free from material error and bias and faithfully represented, is reliable.',
    ),
  (c: Cast) =>
    qualityCase(
      `${c.company} publishes its results soon after the year-end, while they can still influence decisions on lending and investing.`,
      RELEVANCE,
      [
        err(RELIABILITY, 'Thought early publication is about reliability.', 'Publishing early does not make the figures more accurate; it keeps them relevant, because information delayed too long loses its power to influence decisions.', true),
        err(COMPARABILITY, 'Thought timing is about comparing years.', 'The point is usefulness for current decisions.'),
        err(UNDERSTAND, 'Thought speed makes information easier to understand.', 'Publishing early does not make the statements clearer; it keeps them useful.'),
      ],
      'Information that arrives in time to influence decisions keeps its relevance; undue delay can make it lose that relevance.',
    ),
  (c: Cast) =>
    qualityCase(
      `${c.company} groups and labels the items in its statements clearly, so that a reader with reasonable knowledge of business and accounting can follow them.`,
      UNDERSTAND,
      [
        err(RELEVANCE, 'Thought clear presentation is relevance.', 'Relevance concerns the power to influence decisions; clear grouping and labelling for a reasonably informed reader is understandability.', true),
        err(COMPARABILITY, 'Thought clear labels are about comparability.', 'Comparability needs the same policies over time; this is about being easy to follow.'),
        err(RELIABILITY, 'Thought clear labels make figures reliable.', 'Clarity does not remove errors or bias; it helps the reader follow.'),
      ],
      'Information presented so that a reasonably informed reader can follow it is understandable.',
    ),
  (c: Cast) =>
    qualityCase(
      `${c.company} records its transactions according to their substance and economic reality, not merely their legal form, and stays neutral rather than leaning towards a result it wants.`,
      RELIABILITY,
      [
        err(COMPARABILITY, 'Thought neutral treatment is about comparability.', 'Substance over form and neutrality make information faithful and free from bias, which is reliability.', true),
        err(RELEVANCE, 'Thought showing economic reality is relevance.', 'The point is faithful, unbiased representation, which is reliability.'),
        err(UNDERSTAND, 'Thought substance over form makes the statements easier to read.', 'It makes them more faithful, not necessarily simpler.'),
      ],
      'Substance over form and neutrality are parts of reliability.',
    ),
  (c: Cast) =>
    qualityCase(
      `The information in the statements of ${c.company} helps users to judge past events and to predict future results.`,
      RELEVANCE,
      [
        err(RELIABILITY, 'Mixed up usefulness for decisions with freedom from error.', 'Helping users evaluate the past and predict the future is relevance; reliability is freedom from error and bias.', true),
        err(COMPARABILITY, 'Thought judging the past is about comparing years.', 'The point is the power of the information to influence decisions.'),
        err(UNDERSTAND, 'Thought usefulness means easy to understand.', 'Understandability is about how easily users can follow it.'),
      ],
      'Information that helps users evaluate past events and predict future ones has predictive and confirmatory value: it is relevant.',
    ),
];

const judgeQuality = byRules<string>([
  [/uses the same format and accounting policies each year/, COMPARABILITY],
  [/free from material error and bias and faithfully represents/, RELIABILITY],
  [/publishes its results soon after the year-end/, RELEVANCE],
  [/groups and labels the items in its statements clearly/, UNDERSTAND],
  [/according to their substance and economic reality/, RELIABILITY],
  [/helps users to judge past events and to predict future results/, RELEVANCE],
]);

export const mcqQualitativeTemplate = caseMcqTemplate({
  id: 'A01.mcq-qualitative',
  conceptId: 'c9',
  difficulty: 'medium',
  cases: qualityCases,
  hints: ['Understandable, relevant, reliable, comparable: which one does the description show?'],
  judge: judgeQuality,
  version: 2,
});

// ---------------------------------------------------------------- c9: true/false on qualitative characteristics

const qualityItems = [
  (c: Cast) =>
    tf(
      `Information in the statements of ${c.company} is relevant when it can influence the economic decisions of users by helping them evaluate past, present or future events.`,
      true,
      'Relevance is the capacity of information to influence decisions, through its predictive and confirmatory value.',
      'Did not recognise the meaning of relevance.',
      'Information that cannot affect any decision is not relevant, however accurate.',
    ),
  (c: Cast) =>
    tf(
      `${c.owner} says that information which is reliable is automatically relevant, so ${c.firm} need only make sure its figures are free from error.`,
      false,
      'Reliability and relevance are separate characteristics: accurate information can still be useless for the decision at hand, or come too late.',
      'Treated reliability and relevance as the same thing.',
      'Information must both bear on decisions and be dependable.',
    ),
  (c: Cast) =>
    tf(
      `To be reliable, the information of ${c.company} should be free from material error and bias, represent faithfully what it claims to, and show the substance of transactions, not only their legal form.`,
      true,
      'Faithful representation, substance over form, neutrality, prudence and completeness together make information reliable.',
      'Did not see substance over form as part of reliability.',
      'Showing only legal form can misrepresent what has really happened.',
    ),
  (c: Cast) =>
    tf(
      `Comparability means ${c.company} must use exactly the same accounting policies as every other company in its industry.`,
      false,
      'Comparability means users can compare a business over time and with others; it needs consistent policies and their disclosure, not identical policies across all businesses.',
      'Thought comparability demands identical policies across businesses.',
      'Different acceptable policies can still be compared when they are disclosed and applied consistently.',
    ),
  (c: Cast) =>
    tf(
      `For understandability, the statements of ${c.company} may assume that users have a reasonable knowledge of business and accounting and study the information with reasonable care.`,
      true,
      'Understandability is judged against users with reasonable knowledge who study the information with reasonable diligence.',
      'Thought statements must be understandable to someone with no knowledge at all.',
      'Statements are not written down to the level of an uninformed reader.',
    ),
  (c: Cast) =>
    tf(
      `${c.company} should leave information about complex matters out of its statements if some users may find it hard to understand.`,
      false,
      'Relevant information should not be left out merely because it is complex or hard for some users to understand.',
      'Put understandability above relevance.',
      'Leaving out relevant information would mislead users.',
    ),
  (c: Cast) =>
    tf(
      `Information in the statements of ${c.company} is material if leaving it out or misstating it could influence the decisions of users.`,
      true,
      'Materiality is the threshold for relevance: an item matters if its omission or misstatement could influence users’ decisions.',
      'Judged materiality by size alone.',
      'The test is the effect on users’ decisions.',
    ),
  (c: Cast) =>
    tf(
      `Financial statements that ${c.company} releases long after the year-end are just as relevant as statements released promptly.`,
      false,
      'Information can lose its relevance if its reporting is unduly delayed, so statements released long after the year-end are less relevant.',
      'Ignored the effect of delay on relevance.',
      'Decisions do not wait; late information may no longer influence them.',
    ),
];

const judgeQualityTf = byRules<boolean>([
  [/is relevant when it can influence the economic decisions/, true],
  [/reliable is automatically relevant/, false],
  [/To be reliable, the information .* should be free from material error/, true],
  [/must use exactly the same accounting policies as every other company/, false],
  [/may assume that users have a reasonable knowledge/, true],
  [/should leave information about complex matters out/, false],
  [/is material if leaving it out or misstating it could influence/, true],
  [/releases long after the year-end are just as relevant/, false],
]);

export const tfQualitativeTemplate = tfTemplate({
  id: 'A01.tf-qualitative',
  conceptId: 'c9',
  difficulty: 'complex',
  items: qualityItems,
  hints: ['The four main characteristics: understandability, relevance, reliability, comparability.', 'Materiality is a threshold for relevance, and undue delay can destroy relevance; substance over form is part of reliability.'],
  judge: judgeQualityTf,
  version: 2,
});

export const conventionsTemplates: Template[] = [
  mcqWhichConventionTemplate,
  mcqConceptViolatedTemplate,
  numericInventoryLowerTemplate,
  tfConventionsTemplate,
  mcqFundamentalAssumptionTemplate,
  tfFundamentalTemplate,
  mcqQualitativeTemplate,
  tfQualitativeTemplate,
] as Template[];

