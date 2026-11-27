/**
 * A16 true/false and long-answer templates. Each true/false `judge` decides from the printed statement by
 * its own rules; the statements with figures are reworked from those figures.
 */
import type { Template } from '../api';
import { near, rupees, rupeesIn } from './partnership.shared';
import { longTemplate, tfTemplate, type Cast, type TfItem } from './A16.shared';
import type { Rng } from '../rng';

const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string, working: string): TfItem => ({ statement, answer, reason, mistake, why, working });

// ---------------------------------------------------------------- c1

export const tfNatureTemplate = tfTemplate({
  id: 'A16.tf-nature',
  conceptId: 'c1',
  difficulty: 'easy',
  items: [
    (c) => item(`The goodwill of ${c.firm} cannot be seen or touched, so it cannot be given a money value.`, false, 'Goodwill is an intangible asset, but it can be valued in money from the profits the firm is expected to earn.', 'Thought only physical assets can be valued.', 'A buyer will pay for expected extra profits.', 'Intangible does not mean without value.'),
    (c) => item(`The goodwill of ${c.firm} is the value of its reputation for earning more than the normal profit of similar firms.`, true, 'Goodwill is what a firm’s good name is worth because it is expected to go on earning more than similar firms.', 'Took goodwill to be any asset of the firm.', 'Goodwill rests on expected profit above normal.', 'Above-normal future profit is the test.'),
    (c) => item(`The partners of ${c.firm} change their profit-sharing ratio without admitting anyone. Goodwill does not need to be valued.`, false, 'A change in the ratio moves future profit between partners, so goodwill is valued to compensate the partners who give up a share.', 'Thought goodwill is valued only when the partners change.', 'A share of future profit still moves between partners.', 'Some gain and some give up: value goodwill.'),
    (c) => item(`A good location and a well-known trademark both add to the value of the goodwill of ${c.firm}.`, true, 'The value of goodwill depends on factors such as the quality of the goods, the owners’ reputation, the location, near-monopoly rights, trademarks and patents, managerial skill, research and special supply contracts.', 'Thought only the past profit figures matter.', 'Whatever helps a firm earn above normal adds to its goodwill.', 'Location and trademarks support above-normal profit.'),
    (c) => item(`${c.firm} is being sold as a going concern. The sale is one of the occasions on which goodwill is valued.`, true, 'Goodwill is valued on a change in ratio, an admission, a retirement or death, and when the business is sold or dissolved.', 'Thought goodwill matters only between partners.', 'A buyer pays for the firm’s earning power.', 'Sale of the business: value goodwill.'),
  ],
  hints: ['What does goodwill rest on?', 'Who gains or gives up future profit on this occasion?'],
  judge(p) {
    if (/cannot be given a money value/.test(p)) return false;
    if (/value of its reputation for earning more than the normal/.test(p)) return true;
    if (/does not need to be valued/.test(p)) return false;
    if (/one of the occasions on which goodwill is valued/.test(p)) return true;
    if (/good location and a well-known trademark/.test(p)) return true;
    return undefined;
  },
});

export const tfRecordingTemplate = tfTemplate({
  id: 'A16.tf-recording',
  conceptId: 'c1',
  difficulty: 'medium',
  items: [
    (c) => item(`${c.firm} paid for goodwill when it bought another trader’s business. That goodwill may be shown in its books.`, true, 'Goodwill bought for money or money’s worth has a reliable cost, so purchased goodwill is recorded.', 'Thought goodwill can never be recorded.', 'Only goodwill not paid for is kept out of the books.', 'Paid for: recorded.'),
    (c) => item(`When ${c.names[0]} joins ${c.firm}, a Goodwill Account should be opened in the books at the value the partners agree.`, false, 'No money or money’s worth has been paid for the firm’s own goodwill, so it is not raised in the books; it is adjusted through the capital accounts.', 'Recorded goodwill the firm built up itself.', 'Self-generated goodwill has no reliable cost.', 'Not paid for: adjust through capitals.'),
    (c) => item(`Goodwill stands in the balance sheet of ${c.firm} when ${c.names[1]} retires. It should be written off at once, whether it was bought or not.`, true, 'Goodwill already in the books at a reconstitution is written off immediately, whatever its origin.', 'Kept the old goodwill in the books.', 'The value of goodwill has just been settled between the partners.', 'Existing goodwill: write off.'),
    (c) => item(`The partners of ${c.firm} change their ratio and agree a value for goodwill. No entry is needed because no cash passes through the firm.`, false, 'The gaining partners must compensate those who give up a share, and that is recorded through the capital accounts.', 'Thought an entry needs cash.', 'Capital accounts can be adjusted with no cash.', 'Adjust through the capital accounts.'),
  ],
  hints: ['Has money or money’s worth been paid for this goodwill?', 'Does anyone need compensating?'],
  judge(p) {
    if (/paid for goodwill when it bought/.test(p)) return true;
    if (/a Goodwill Account should be opened/.test(p)) return false;
    if (/written off at once/.test(p)) return true;
    if (/No entry is needed because no cash/.test(p)) return false;
    return undefined;
  },
});

// ---------------------------------------------------------------- c2 and c3

export const tfAverageTemplate = tfTemplate({
  id: 'A16.tf-average',
  conceptId: 'c2',
  difficulty: 'easy',
  items: [
    (c) => item(`The profits of ${c.firm} have risen steadily for five years. A weighted average, with the most weight on the latest year, suits these profits better than a simple average.`, true, 'When profits show a clear trend, a weighted average reflects the likely future better, so recent years take the highest weights.', 'Thought a simple average always applies.', 'A trend makes recent years more telling.', 'Clear trend: weighted average.'),
    (c) => item(`The profits of ${c.firm} go up and down with no pattern. The oldest year should carry the highest weight.`, false, 'With no clear trend a simple average is used, and in a weighted average the highest weight goes to the latest year.', 'Gave the oldest year the most weight.', 'The latest year says most about the future.', 'No trend: simple average.'),
    (c) => item(`The profits of ${c.firm} are falling year after year. A weighted average is only for rising profits.`, false, 'A weighted average suits any clear trend, rising or falling.', 'Took a trend to mean a rising trend.', 'A falling trend is a trend too.', 'Rising or falling: weighted average.'),
    (c) => item(`${c.firm} made a profit on selling land last year. Before goodwill is valued, that profit is taken out of the year’s figure.`, true, 'Goodwill rests on profit the trade can keep earning, so an abnormal gain is removed.', 'Left an abnormal gain in the profit.', 'A one-off gain will not recur.', 'Abnormal gain: deduct.'),
    (c) => item(`${c.firm} charged a large fire loss against last year’s profit. The loss stays charged when goodwill is valued.`, false, 'An abnormal loss is added back, because it does not reflect what the trade can keep earning.', 'Left an abnormal loss in the profit.', 'A one-off loss will not recur.', 'Abnormal loss: add back.'),
  ],
  hints: ['Is there a clear trend?', 'Will the item come up again in a normal year?'],
  judge(p) {
    if (/have risen steadily/.test(p)) return true;
    if (/oldest year should carry the highest weight/.test(p)) return false;
    if (/only for rising profits/.test(p)) return false;
    if (/profit on selling land/.test(p)) return true;
    if (/loss stays charged/.test(p)) return false;
    return undefined;
  },
});

// ---------------------------------------------------------------- c4 and c5

function capitalisedSame(c: Cast, rng: Rng): TfItem {
  const ce = rng.step(400000, 1000000, 100000);
  const r = rng.pick([10, 20]);
  const g = rng.step(100000, 300000, 50000);
  const avg = ((ce + g) * r) / 100;
  const right = rng.bool();
  const claimed = right ? g : ce + g;
  return item(
    `${c.firm} has capital employed of ${rupees(ce)}, an average profit of ${rupees(avg)} and a normal rate of return of ${r}%. Goodwill by capitalising the super profit is ${rupees(claimed)}.`,
    right,
    `Super profit is ${rupees(avg)} less ${rupees((ce * r) / 100)}, which is ${rupees(avg - (ce * r) / 100)}, and dividing by ${r}% gives ${rupees(g)}.`,
    right ? 'Stopped at the wrong step of the capitalisation.' : 'Capitalised the whole average profit.',
    'Only the super profit is capitalised.',
    `${rupees(avg - (ce * r) / 100)} ÷ ${r}% = ${rupees(g)}`,
  );
}

export const tfSuperMethodsTemplate = tfTemplate({
  id: 'A16.tf-super-methods',
  conceptId: 'c4',
  difficulty: 'medium',
  items: [
    (c) => item(`The normal profit of ${c.firm} depends on its own past profits.`, false, 'Normal profit is capital employed multiplied by the normal rate of return; the firm’s own past profits do not enter it.', 'Mixed up normal profit and average profit.', 'Normal profit is what similar firms would earn on that capital.', 'Normal profit = capital employed × normal rate.'),
    (c) => item(`${c.firm} earns exactly the normal profit on its capital. On the super profit basis it has no goodwill.`, true, 'With no profit above normal there is no super profit, so this basis gives no goodwill.', 'Thought every firm has goodwill.', 'Goodwill on this basis needs a profit above normal.', 'Super profit nil: goodwill nil.'),
    (c) => item(`Under the annuity method, the goodwill of ${c.firm} comes out above the figure given by the same years’ purchase of the super profit.`, false, 'The annuity method discounts each future super profit, so its value is lower than the plain multiple.', 'Thought discounting raises a value.', 'Money received later is worth less today.', 'Annuity factor is below the number of years.'),
    (c) => item(`For ${c.firm}, capitalising the average profit and deducting capital employed gives the same goodwill as capitalising the super profit.`, true, 'Average profit ÷ rate less capital employed equals (average profit less capital employed × rate) ÷ rate, so the two routes agree.', 'Thought the two capitalisation routes differ.', 'One is the other rearranged.', 'The same algebra, in a different order.'),
    capitalisedSame,
  ],
  hints: ['Which figures does each method start from?', 'Does the method allow for the time value of money?'],
  judge(p) {
    if (/depends on its own past profits/.test(p)) return false;
    if (/earns exactly the normal profit/.test(p)) return true;
    if (/comes out above the figure/.test(p)) return false;
    if (/gives the same goodwill/.test(p)) return true;
    const m = /normal rate of return of (\d+)%\. Goodwill by capitalising/.exec(p);
    if (m) {
      const [ce = NaN, avg = NaN, claimed = NaN] = rupeesIn(p);
      const r = Number(m[1]);
      return near(((avg - (ce * r) / 100) * 100) / r, claimed);
    }
    return undefined;
  },
});

// ---------------------------------------------------------------- c6

export const tfHiddenTemplate = tfTemplate({
  id: 'A16.tf-hidden',
  conceptId: 'c6',
  difficulty: 'easy',
  items: [
    (c) => item(`${c.names[0]} joins ${c.firm} for a stated share and brings capital, and no value of goodwill is given. A value can still be inferred from the arrangement of capital and profit share.`, true, 'When goodwill is not stated, the new partner’s capital ÷ share gives the capital of the whole firm, and any excess over the partners’ actual capital is hidden goodwill.', 'Thought goodwill must always be stated.', 'The capital and the share together imply a value.', 'Not stated: infer it from capital and share.'),
    (c) => item(`Hidden goodwill of ${c.firm} is the capital implied by the new partner’s share less the old partners’ capitals only.`, false, 'The actual capital deducted includes the new partner’s own capital as well as the old partners’.', 'Left the new partner’s capital out.', 'The actual capital is that of all the partners.', 'Implied capital - all actual capitals.'),
    (c) => item(`${c.firm} works out hidden goodwill on admission. It still does not open a Goodwill Account.`, true, 'Hidden goodwill is the firm’s own goodwill, so it is adjusted through the capital accounts and not raised in the books.', 'Thought a hidden value goes in the books.', 'No money has been paid for it.', 'Adjust through capitals.'),
  ],
  hints: ['Is a value of goodwill given?', 'Whose capitals make up the actual capital?'],
  judge(p) {
    if (/can still be inferred from the arrangement/.test(p)) return true;
    if (/old partners’ capitals only/.test(p)) return false;
    if (/does not open a Goodwill Account/.test(p)) return true;
    return undefined;
  },
});

// ---------------------------------------------------------------- c8

export const tfTreatmentTemplate = tfTemplate({
  id: 'A16.tf-treatment',
  conceptId: 'c8',
  difficulty: 'medium',
  items: [
    (c) => item(`${c.names[0]} brings a premium for goodwill on joining ${c.firm}. The old partners always share it equally.`, false, 'The premium compensates each old partner for what that partner gives up, so it follows the sacrificing ratio.', 'Shared the premium equally.', 'The sacrifices need not be equal.', 'Premium: sacrificing ratio.'),
    (c) => item(`${c.names[0]} joins ${c.firm}, and the new ratio leaves ${c.names[1]}’s share unchanged. ${c.names[1]} takes no part of the premium.`, true, 'Only the partners who give up a share are entitled to the premium.', 'Paid a partner who gave up nothing.', 'The premium pays for a sacrifice.', 'No sacrifice: no credit.'),
    (c) => item(`${c.names[0]} pays the premium for goodwill privately to the old partners of ${c.firm}. The firm records it through the capital accounts.`, false, 'A premium paid outside the business never reaches the firm, so no entry is passed in its books.', 'Recorded a payment made outside the firm.', 'The books record only what passes through the firm.', 'Paid privately: no entry.'),
    (c) => item(`${c.names[0]} retires from ${c.firm}. The continuing partners bear ${c.names[0]}’s share of goodwill in their gaining ratio.`, true, 'The continuing partners take over the outgoing share, so each pays for what that partner gains.', 'Used the old ratio for the continuing partners.', 'The gaining ratio measures what each takes over.', 'Retirement: gaining ratio.'),
    (c) => item(`${c.names[0]} dies while a partner of ${c.firm}. Goodwill is left out of the settlement with the deceased partner’s estate.`, false, 'Goodwill is valued on the date of death, and the deceased partner’s share is adjusted through the capital accounts as on a retirement.', 'Left the estate without its share of goodwill.', 'A deceased partner’s rights pass to the estate.', 'Death: same treatment as retirement.'),
  ],
  hints: ['Who gives up a share, and who gains one?', 'Does the money pass through the firm?'],
  judge(p) {
    if (/always share it equally/.test(p)) return false;
    if (/takes no part of the premium/.test(p)) return true;
    if (/privately to the old partners/.test(p)) return false;
    if (/bear .* share of goodwill in their gaining ratio/.test(p)) return true;
    if (/left out of the settlement/.test(p)) return false;
    return undefined;
  },
});

// ---------------------------------------------------------------- long answers

export const longNotRecordedTemplate = longTemplate({
  id: 'A16.long-not-recorded',
  conceptId: 'c1',
  difficulty: 'medium',
  prompts: [
    (c) => `The partners of ${c.firm} ask why a Goodwill Account cannot be opened when ${c.names[0]} joins, though it could be if they bought a business. Explain.`,
    (c) => `Explain when goodwill may be recorded in the books of ${c.firm} and when it may not.`,
    (c) => `Explain why the goodwill ${c.firm} has built up itself is kept out of its books, and how the partners are compensated for it instead.`,
  ],
  steps: [
    'Asset tests: an intangible asset is recognised only if it is identifiable, future benefits will probably flow to the business, and its cost can be measured reliably.',
    'Self-generated goodwill: it fails these tests, because it cannot be separated from the business and nothing has been paid to fix its cost.',
    'Purchased goodwill: it is recorded, because money or money’s worth has been paid for it, as when the price of a business exceeds its net assets.',
    'Reconstitution: the agreed value is adjusted through the partners’ capital accounts, the gaining partners paying those who give up a share.',
  ],
  checks: [/^Asset tests: /, /^Self-generated goodwill: /, /^Purchased goodwill: .*money/, /^Reconstitution: .*capital accounts/],
  hints: ['Has anyone paid for the goodwill?', 'What are the tests for recording an intangible asset?'],
  working: 'One point each: the tests, why self-generated goodwill fails, why purchased goodwill passes, and what happens instead.',
  explanation: 'Only goodwill paid for passes the tests for an asset. A firm’s own goodwill stays out of the books, and its value is settled through the capital accounts.',
});

export const longTreatmentsTemplate = longTemplate({
  id: 'A16.long-treatments',
  conceptId: 'c8',
  difficulty: 'medium',
  prompts: [
    (c) => `Explain how goodwill is treated in the books of ${c.firm} on an admission, on a change in the ratio, and on a retirement or death.`,
    (c) => `The partners of ${c.firm} want to know which ratio is used for goodwill on each kind of reconstitution. Explain, with the entry in each case.`,
    (c) => `Write a note for the partners of ${c.firm} on adjusting goodwill through capital accounts.`,
  ],
  steps: [
    'Admission: the new partner’s share of goodwill, in cash or charged to capital, is credited to the old partners in their sacrificing ratio; a premium paid privately needs no entry.',
    'Change in ratio: the partners who gain are debited and those who give up a share are credited, each with goodwill × the change in share.',
    'Retirement or death: the outgoing partner’s capital is credited with that partner’s share, and the continuing partners are debited in their gaining ratio.',
    'Goodwill in the books: any goodwill already in the balance sheet is written off in the old ratio, and no new Goodwill Account is raised.',
  ],
  checks: [/^Admission: .*sacrificing ratio/, /^Change in ratio: /, /^Retirement or death: .*gaining ratio/, /^Goodwill in the books: .*old ratio/],
  hints: ['Who gains and who gives up in each case?', 'Remember goodwill already in the books.'],
  working: 'One point for each occasion, naming the ratio and the entry, and one for goodwill already in the books.',
  explanation: 'In each case those who gain pay those who give up a share, through the capital accounts, and goodwill is not raised in the books.',
});

export const theoryTemplates: Template[] = [
  tfNatureTemplate,
  tfRecordingTemplate,
  tfAverageTemplate,
  tfSuperMethodsTemplate,
  tfHiddenTemplate,
  tfTreatmentTemplate,
  longNotRecordedTemplate,
  longTreatmentsTemplate,
] as Template[];
