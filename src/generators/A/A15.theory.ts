/**
 * A15 theory templates: true/false with reason, multiple choice and long answers on the nature of a
 * partnership and an LLP, the rules that apply when the deed is silent, charges and appropriations,
 * fixed and fluctuating capitals, interest on drawings, guarantees and past adjustments.
 * Each `verify` decides the answer from the printed text by its own rule list or recalculation.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { interestForMonths, splitFloat } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { PATTERNS, outstanding } from './A15.numeric';
import {
  type Firm,
  type TfItem,
  err,
  firmScenario,
  meta,
  ratioIn,
  tfTemplate,
} from './A15.shared';
import { andList, near, ratioText, rupees, rupeesIn, sumOf, yearEnd } from './partnership.shared';

type McqBody = Omit<McqQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** Every option is distinct and the errors cover exactly the wrong options. */
const mcqShapeOk = (q: McqQuestion) =>
  q.options.length === 4 &&
  q.errors.length === 3 &&
  q.errors.every((e) => e.value !== q.answer && q.options.some((o) => o.id === e.value)) &&
  q.errors.some((e) => e.key === true);

// ================================================================ true/false

const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string, working: string): TfItem => ({
  statement,
  answer,
  reason,
  mistake,
  why,
  working,
});

/** Lookup judge: the first rule whose pattern matches the statement decides the verdict. */
const judgeBy = (rules: [RegExp, boolean][]) => (s: string) => rules.find(([re]) => re.test(s))?.[1];

export const tfDeedSilentTemplate = tfTemplate({
  id: 'A15.tf-deed-silent',
  conceptId: 'c2',
  difficulty: 'easy',
  items: [
    (f, rng) => {
      const [x = '', y = ''] = f.partners;
      const cx = rng.step(200000, 600000, 50000);
      const cy = cx + rng.step(100000, 400000, 50000);
      return item(
        `${x} brought in ${rupees(cx)} and ${y} ${rupees(cy)} as capital when they set up ${f.name}. As their deed says nothing on profit sharing, the profit of the year is to be divided between them in the ratio of their capitals.`,
        false,
        'When partners have not agreed on a ratio, the Indian Partnership Act requires profits and losses to be shared equally, whatever capital each has contributed.',
        'Thought profits follow capital.',
        'Capital decides profit shares only when the partners agree to it; the default rule is equal sharing.',
        'Deed silent on the ratio, so profits are shared equally.',
      );
    },
    (f) => {
      const [x = '', y = ''] = f.partners;
      return item(
        `${x} works full time in ${f.name} while ${y} only provides capital. The partnership deed does not mention remuneration, so ${x} is entitled to a salary for running the business.`,
        false,
        'Without an agreement, no partner is entitled to a salary or other remuneration for taking part in the business.',
        'Assumed a working partner earns a salary.',
        'A partner is paid for work only when the partners agree to it; silence in the deed means no salary.',
        'Deed silent on remuneration, so no salary is allowed.',
      );
    },
    (f, rng) => {
      const [x = ''] = f.partners;
      return item(
        `${x} lent ${rupees(rng.step(50000, 500000, 10000))} to ${f.name} over and above capital. The deed is silent on interest on such loans, so ${x} is entitled to interest at 6% a year on it.`,
        true,
        'Where there is no agreement, a partner who advances money to the firm beyond capital is entitled to interest at 6% a year on it.',
        'Thought no interest is due without an agreement.',
        'The Indian Partnership Act itself gives 6% a year on a partner’s loan when the partners have not agreed a rate.',
        'Loan beyond capital, deed silent: interest at 6% a year.',
      );
    },
    (f) => {
      const [x = '', y = ''] = f.partners;
      return item(
        `The deed of ${f.name} is silent on interest on capital. ${x}, whose capital is larger than ${y}’s, is still entitled to interest on capital at 6% a year.`,
        false,
        'Interest on capital is allowed only if the partners agree to it; the 6% rule applies to partners’ loans, not to capital.',
        'Applied the 6% loan rule to capital.',
        'The Act gives 6% on a loan by a partner; it gives no interest on capital unless the partners agree.',
        'Deed silent on interest on capital, so none is allowed.',
      );
    },
    (f) =>
      item(
        `${f.name} has no partnership deed. Interest must still be charged on each partner’s drawings at 6% a year.`,
        false,
        'No interest is charged on drawings unless the partners have agreed to charge it.',
        'Thought interest on drawings is charged by law.',
        'Interest on drawings is a matter of agreement; the Act does not impose it.',
        'No agreement, so no interest on drawings.',
      ),
    (f, rng) => {
      const [x = '', y = ''] = f.partners;
      const cy = rng.step(200000, 500000, 50000);
      return item(
        `${x} put in twice as much capital as ${y} when they formed ${f.name}, but they never agreed a profit-sharing ratio. The year’s profit is therefore shared equally between them.`,
        true,
        'When partners have not agreed on a ratio, the Indian Partnership Act requires profits and losses to be shared equally, whatever capital each has contributed.',
        'Thought the larger capital earns a larger share.',
        `Capital decides profit shares only by agreement; without one, ${x} and ${y} share equally even though capitals were ${rupees(2 * cy)} and ${rupees(cy)}.`,
        'Deed silent on the ratio, so profits are shared equally.',
      );
    },
    (f) => {
      const [x = '', y = ''] = f.partners;
      return item(
        `${x} manages ${f.name} every day while ${y} rarely visits. As their deed is silent on remuneration, ${x} gets no salary for this work.`,
        true,
        'Without an agreement, no partner is entitled to a salary or other remuneration for taking part in the business.',
        'Assumed a working partner earns a salary.',
        'Remuneration needs an agreement among the partners; the default is none.',
        'Deed silent on remuneration, so no salary is allowed.',
      );
    },
    (f) =>
      item(
        `The partners of ${f.name} have made no agreement about drawings, so no interest is charged on the amounts they withdraw.`,
        true,
        'No interest is charged on drawings unless the partners have agreed to charge it.',
        'Thought interest on drawings is charged by law.',
        'Interest on drawings is a matter of agreement; the Act does not impose it.',
        'No agreement, so no interest on drawings.',
      ),
  ],
  hints: ['Ask whether the partners have agreed on the point.', 'If they have not, recall what the Indian Partnership Act provides by default.'],
  judge: judgeBy([
    [/in the ratio of their capitals/, false],
    [/entitled to a salary/, false],
    [/interest at 6% a year on it\.$/, true],
    [/interest on capital at 6% a year/, false],
    [/charged on each partner’s drawings/, false],
    [/is therefore shared equally/, true],
    [/gets no salary for this work/, true],
    [/no interest is charged on the amounts they withdraw/, true],
  ]),
});

export const tfChargeOrAppropriationTemplate = tfTemplate({
  id: 'A15.tf-charge-or-appropriation',
  conceptId: 'c6',
  difficulty: 'medium',
  items: [
    (f) => {
      const [x = ''] = f.partners;
      return item(
        `${f.name} made a loss in the year ended ${yearEnd(f.startYear)}. Interest on ${x}’s loan to the firm must still be paid for that year.`,
        true,
        'Interest on a partner’s loan is a charge against profit, so it is payable whether the firm makes a profit or a loss.',
        'Treated interest on a loan like interest on capital.',
        'Only appropriations depend on there being a profit; interest on a loan is an expense of the firm.',
        'Interest on a partner’s loan is debited to the Profit and Loss Account, profit or loss.',
      );
    },
    (f, rng) => {
      const [, y = ''] = f.partners;
      return item(
        `${f.name} pays ${y} a salary of ${rupees(rng.step(5000, 30000, 1000))} a month under the deed. This salary is debited to the Profit and Loss Account as an expense of the firm.`,
        false,
        'A partner’s salary is an appropriation of profit and is debited to the Profit and Loss Appropriation Account, not the Profit and Loss Account.',
        'Treated a partner’s salary like an employee’s salary.',
        'Amounts paid to partners as partners share out the profit; they are not expenses of earning it.',
        'Partner’s salary: Profit and Loss Appropriation Account.',
      );
    },
    (f, rng) => {
      const [x = ''] = f.partners;
      return item(
        `${f.name} uses a godown owned by ${x} and pays ${x} a rent of ${rupees(rng.step(5000, 40000, 1000))} a month. The rent is debited to the Profit and Loss Appropriation Account.`,
        false,
        'Rent paid to a partner for the firm’s use of the partner’s property is an expense of the firm, a charge debited to the Profit and Loss Account.',
        'Treated every payment to a partner as an appropriation.',
        'The firm would pay rent to anyone who owned the godown, so it is a business expense.',
        'Rent to a partner is a charge: Profit and Loss Account.',
      );
    },
    (f) =>
      item(
        `Interest charged on the drawings of ${andList(f.partners)} is credited to the Profit and Loss Appropriation Account of ${f.name}.`,
        true,
        'Interest on drawings is recovered from the partners and is credited to the Profit and Loss Appropriation Account, adding to the profit to be shared.',
        'Thought interest on drawings is a debit in the appropriation account.',
        'Partners pay this interest to the firm, so it increases the profit available.',
        'Interest on drawings: credit side of the appropriation account.',
      ),
    (f) =>
      item(
        `In a year when ${f.name} makes a loss, interest on capital, which its deed treats as an appropriation of profit, is still credited to each partner.`,
        false,
        'Interest on capital treated as an appropriation is allowed only out of profits; in a year of loss none is allowed.',
        'Treated interest on capital as a charge.',
        'An appropriation is a share-out of profit, so with no profit there is nothing to share out.',
        'Appropriation and no profit: no interest on capital.',
      ),
    (f, rng) => {
      const [, y = ''] = f.partners;
      return item(
        `Under its deed, ${f.name} allows ${y} a salary of ${rupees(rng.step(5000, 30000, 1000))} a month. The salary is debited to the Profit and Loss Appropriation Account.`,
        true,
        'A partner’s salary is an appropriation of profit, so it is debited to the Profit and Loss Appropriation Account.',
        'Treated a partner’s salary like an employee’s salary.',
        'Amounts paid to partners as partners share out the profit; they are not expenses of earning it.',
        'Partner’s salary: Profit and Loss Appropriation Account.',
      );
    },
  ],
  hints: ['Is the item paid to the partner as an owner, or as someone who lends money or property to the firm?', 'Charges go to the Profit and Loss Account; appropriations to the Profit and Loss Appropriation Account.'],
  judge: judgeBy([
    [/loan to the firm must still be paid/, true],
    [/salary .* debited to the Profit and Loss Account as an expense/, false],
    [/rent .* debited to the Profit and Loss Appropriation Account/, false],
    [/drawings .* credited to the Profit and Loss Appropriation Account/, true],
    [/makes a loss, interest on capital/, false],
    [/salary .* debited to the Profit and Loss Appropriation Account/, true],
  ]),
});

export const tfFixedFluctuatingTemplate = tfTemplate({
  id: 'A15.tf-fixed-fluctuating',
  conceptId: 'c3',
  difficulty: 'easy',
  items: [
    (f) => {
      const [x = ''] = f.partners;
      return item(
        `${f.name} keeps its partners’ capitals fixed. ${x}’s drawings for the year are therefore debited to ${x}’s capital account.`,
        false,
        'Under the fixed capital method, drawings are debited to the partner’s current account; the capital account changes only for capital introduced or permanently withdrawn.',
        'Debited drawings to the fixed capital account.',
        'Keeping capital fixed means routine items such as drawings go to the current account.',
        'Fixed capitals: drawings go to the current account.',
      );
    },
    (f) =>
      item(
        `${f.name} keeps fixed capitals. At the year end, a partner’s current account may show a debit balance.`,
        true,
        'When a partner’s drawings and interest on drawings exceed the credits for interest, salary and profit, the current account ends with a debit balance.',
        'Thought a partner’s account can never be in debit.',
        'The current account absorbs every routine item, so heavy drawings can turn it into a debit.',
        'A current account can be in debit when drawings exceed the credits.',
      ),
    (f) =>
      item(
        `Under the fluctuating capital method, each partner of ${f.name} has a capital account and a separate current account.`,
        false,
        'Under the fluctuating capital method only one account, the capital account, is kept for each partner, and every adjustment goes through it.',
        'Mixed up the two methods.',
        'Two accounts per partner is the mark of the fixed capital method.',
        'Fluctuating capitals: one capital account per partner.',
      ),
    (f, rng) => {
      const [x = ''] = f.partners;
      return item(
        `${f.name} keeps fixed capitals. When ${x} brings in additional capital of ${rupees(rng.step(50000, 300000, 10000))}, it is credited to ${x}’s capital account.`,
        true,
        'Additional capital introduced, and capital permanently withdrawn, are recorded in the fixed capital account itself.',
        'Sent the additional capital to the current account.',
        'Only routine items go to the current account; a change in capital belongs in the capital account.',
        'Capital introduced: capital account, even under fixed capitals.',
      );
    },
    (f) =>
      item(
        `${f.name} keeps fluctuating capitals, so the balance of each partner’s capital account changes every year with interest, salary, profit and drawings.`,
        true,
        'Under the fluctuating method every credit and debit to a partner is made in the capital account, so its balance moves every year.',
        'Thought the capital stays the same unless capital is introduced.',
        'That describes fixed capitals; fluctuating capitals take every adjustment.',
        'Fluctuating capitals move with every adjustment.',
      ),
  ],
  hints: ['Recall how many accounts each partner has under each method.', 'Under fixed capitals, which account takes the routine items?'],
  judge: judgeBy([
    [/drawings for the year are therefore debited to \w+’s capital account/, false],
    [/current account may show a debit balance/, true],
    [/fluctuating capital method, each partner .* separate current account/, false],
    [/additional capital .* credited to \w+’s capital account/, true],
    [/fluctuating capitals, so the balance .* changes every year/, true],
  ]),
});

export const tfLlpTemplate = tfTemplate({
  id: 'A15.tf-llp-and-firm',
  conceptId: 'c1',
  difficulty: 'easy',
  items: [
    (f) =>
      item(
        `${f.name} LLP is a separate legal entity, so it can own property and enter into contracts in its own name.`,
        true,
        'An LLP is a body corporate with a legal existence separate from its partners, so it holds property and contracts in its own name.',
        'Thought an LLP is just a firm with a new name.',
        'Unlike a partnership firm, an LLP is a separate legal person.',
        'LLP: body corporate, separate legal entity.',
      ),
    (f) =>
      item(
        `A partner of ${f.name} LLP is personally liable, without limit, for all the debts of the LLP.`,
        false,
        'A partner’s liability in an LLP is limited to the agreed contribution, except in cases such as fraud.',
        'Applied the unlimited liability of a firm to an LLP.',
        'Limited liability is the main feature that sets an LLP apart from a partnership firm.',
        'LLP partner: liability limited to the agreed contribution.',
      ),
    (f) =>
      item(
        `${f.name} LLP must have at least two designated partners, and at least one of them must be resident in India.`,
        true,
        'The LLP law requires at least two designated partners, who are individuals, with at least one resident in India.',
        'Thought any two partners will do without designated partners.',
        'Designated partners are responsible for the LLP’s compliance and at least two are required.',
        'At least two designated partners, one resident in India.',
      ),
    (f) =>
      item(
        `The partnership firm ${f.name} comes into existence only when it is registered with the Registrar of Firms.`,
        false,
        'Registration of a partnership firm is optional under the Indian Partnership Act; the firm exists from the agreement between the partners.',
        'Thought a firm, like an LLP, must be registered to exist.',
        'An unregistered firm still exists, although it cannot sue third parties to enforce its contracts.',
        'Firm: registration optional; LLP: incorporation required.',
      ),
    (f) =>
      item(
        `${f.name} LLP comes to an end if one of its partners dies.`,
        false,
        'An LLP has perpetual succession: the death, retirement or insolvency of a partner does not affect its existence.',
        'Applied the rule for a partnership firm to an LLP.',
        'As a body corporate, an LLP continues whatever happens to its partners.',
        'LLP: perpetual succession.',
      ),
    (f) =>
      item(
        `Each partner of the partnership firm ${f.name} has unlimited liability for the debts of the firm.`,
        true,
        'Partners of a firm are jointly and severally liable for its debts without limit, so their private assets can be used to pay them.',
        'Applied the limited liability of an LLP to a firm.',
        'Only an LLP limits a partner’s liability; a partnership firm does not.',
        'Firm: unlimited liability.',
      ),
  ],
  hints: ['Is the statement about a partnership firm or about an LLP?', 'Think of legal status, liability and what happens when partners change.'],
  judge: judgeBy([
    [/LLP is a separate legal entity/, true],
    [/LLP is personally liable, without limit/, false],
    [/two designated partners/, true],
    [/only when it is registered/, false],
    [/LLP comes to an end if one of its partners dies/, false],
    [/partnership firm .* has unlimited liability/, true],
  ]),
});

/** Interest on equal drawings on a stated pattern, by the product of each instalment's months. */
function patternInterest(statement: string): number | null {
  const p = PATTERNS.find((x) => statement.includes(x.phrase));
  const a = rupeesIn(statement)[0];
  const r = Number(/at (\d+)% a year/.exec(statement)?.[1] ?? NaN);
  if (p === undefined || a === undefined) return null;
  return sumOf(outstanding(p.key).map((m) => interestForMonths(a, r, m)));
}

export const tfIodAverageTemplate = tfTemplate({
  id: 'A15.tf-iod-average-period',
  conceptId: 'c5',
  difficulty: 'medium',
  items: [
    (f, rng) => {
      const [x = ''] = f.partners;
      const p = rng.pick(PATTERNS);
      const r = rng.pick([6, 8, 9, 10, 12]);
      const a = p.count === 12 ? rng.step(5000, 30000, 1000) : rng.step(15000, 75000, 1000);
      const total = a * p.count;
      const right = interestForMonths(total, r, p.period);
      const wrongPeriods = [6, 6.5, 5.5, 7.5, 4.5, 12].filter((m) => m !== p.period && (p.count === 12 ? m !== 7.5 && m !== 4.5 : m !== 5.5));
      const truthful = rng.bool();
      const used = truthful ? p.period : rng.pick(wrongPeriods);
      const stated = interestForMonths(total, r, used);
      if (!truthful && near(stated, right)) return null;
      const phrase = p.phrase.replace(/ \(.*\)$/, '');
      return item(
        `${x}, a partner in ${f.name}, withdrew ${rupees(a)} ${p.phrase} during the year ended ${yearEnd(f.startYear)}. With interest on drawings at ${r}% a year, counted from each drawing to 31 March, the interest on these drawings is ${rupees(stated)}.`,
        truthful,
        truthful
          ? `Equal drawings ${phrase} are out for ${p.period} months on average: ${rupees(total)} × ${r}% × ${p.period}/12 = ${rupees(right)}.`
          : `Equal drawings ${phrase} are out for ${p.period} months on average, so the interest is ${rupees(total)} × ${r}% × ${p.period}/12 = ${rupees(right)}, not ${rupees(stated)}.`,
        truthful ? 'Used a different average period and rejected a correct figure.' : 'Accepted the figure without checking the average period.',
        `The average period follows the timing of the drawings: ${phrase}, it is ${p.period} months.`,
        `Total ${rupees(total)}; average period ${p.period} months; interest ${rupees(right)}.`,
      );
    },
  ],
  hints: ['Add up the year’s drawings.', 'Find the average period from the timing of the drawings, then compare with the figure stated.'],
  judge: (s) => {
    const right = patternInterest(s);
    const stated = rupeesIn(s)[1];
    return right === null || stated === undefined ? undefined : near(right, stated);
  },
});

export const tfGuaranteeTemplate = tfTemplate({
  id: 'A15.tf-guarantee',
  conceptId: 'c7',
  difficulty: 'medium',
  partners: 3,
  items: [
    (f) => {
      const [x = '', y = '', z = ''] = f.partners;
      return item(
        `${x}, ${y} and ${z} are partners in ${f.name}. ${x} alone has guaranteed ${z} a minimum share of profit. Any shortfall in ${z}’s share is borne by ${x} and ${y} in their profit-sharing ratio.`,
        false,
        `Only the partner who gives the guarantee bears the deficiency, so ${x} alone makes good the shortfall.`,
        'Spread the deficiency over the partners who did not guarantee it.',
        `${y} gave no guarantee, so ${y}’s share is untouched.`,
        `Guarantor ${x} bears the whole deficiency.`,
      );
    },
    (f) => {
      const [x = '', y = '', z = ''] = f.partners;
      return item(
        `${x} and ${y} have guaranteed ${z}, their partner in ${f.name}, a minimum profit each year. In a year when ${z}’s share of profit is more than the guaranteed amount, ${z} receives the actual share.`,
        true,
        'A guarantee only sets a floor: when the actual share exceeds the minimum, the partner takes the actual share and the guarantee has no effect.',
        'Thought the guaranteed amount is always what the partner receives.',
        'The guarantee protects against a low share; it does not cap a higher one.',
        'Actual share above the minimum: the guarantee does not apply.',
      );
    },
    (f, rng) => {
      const [x = '', y = '', z = ''] = f.partners;
      const sum = sumOf(f.ratio);
      const P = rng.step(sum * 20000, sum * 150000, sum * 1000);
      const base = splitFloat(P, f.ratio);
      const zs = base[2] ?? 0;
      const G = rng.step(Math.ceil((zs * 1.05) / 1000) * 1000, Math.floor((zs * 1.6) / 1000) * 1000, 1000);
      const def = G - zs;
      const right = (base[0] ?? 0) - def;
      const [a = 0, b = 0] = f.ratio;
      const truthful = rng.bool();
      const stated = truthful ? right : (base[0] ?? 0) - (def * a) / (a + b);
      if (def <= 0 || !Number.isInteger(stated) || (!truthful && stated === right)) return null;
      return item(
        `${x}, ${y} and ${z} share the profits of ${f.name} in the ratio ${ratioText(f.ratio)}. ${x} alone has guaranteed that ${z}’s share will be at least ${rupees(G)}. The profit for the year is ${rupees(P)}, so ${x}’s final share is ${rupees(stated)}.`,
        truthful,
        truthful
          ? `${z}’s share is ${rupees(zs)}, short by ${rupees(def)}, which ${x} alone bears: ${rupees(base[0] ?? 0)} - ${rupees(def)} = ${rupees(right)}.`
          : `${z}’s share is ${rupees(zs)}, short by ${rupees(def)}, which ${x} alone bears, so ${x} gets ${rupees(right)}, not ${rupees(stated)}.`,
        truthful ? 'Expected the deficiency to be shared and rejected a correct figure.' : 'Accepted a figure that splits the deficiency between two partners.',
        `${x} gave the guarantee alone, so the whole shortfall of ${rupees(def)} comes out of ${x}’s share.`,
        `Shares ${rupees(base[0] ?? 0)}, ${rupees(base[1] ?? 0)}, ${rupees(zs)}; deficiency ${rupees(def)}; ${x} ends with ${rupees(right)}.`,
      );
    },
  ],
  hints: ['Who gave the guarantee? Only that partner bears any shortfall.', 'A guarantee sets a minimum, not a fixed amount.'],
  judge: (s) => {
    if (/borne by \w+ and \w+ in their profit-sharing ratio/.test(s)) return false;
    if (/more than the guaranteed amount, \w+ receives the actual share/.test(s)) return true;
    const ratio = ratioIn(s);
    const [G, P, stated] = rupeesIn(s);
    if (ratio === null || G === undefined || P === undefined || stated === undefined) return undefined;
    const base = splitFloat(P, ratio);
    return near((base[0] ?? 0) - Math.max(0, G - (base[2] ?? 0)), stated);
  },
});

export const tfPastAdjustmentTemplate = tfTemplate({
  id: 'A15.tf-past-adjustment',
  conceptId: 'c8',
  difficulty: 'medium',
  version: 2,
  items: [
    (f) =>
      item(
        `After closing its accounts for the year, ${f.name}, whose partners’ capitals are fluctuating, finds that interest on capital was left out. The omission can be put right by one adjustment entry through the partners’ capital accounts, without redrawing the closed accounts.`,
        true,
        'A past omission among partners is corrected by working out its net effect on each partner and passing a single adjustment entry through their capital accounts (their current accounts if capitals are fixed).',
        'Thought the closed accounts must be reopened and redrawn.',
        'Only the partners’ shares are wrong, so moving the net amounts between their accounts is enough.',
        'Past adjustment: one entry for the net effect.',
      ),
    (f) =>
      item(
        `The entry that corrects omitted interest on capital in ${f.name} changes the total of the partners’ capitals.`,
        false,
        'The interest credited and the profit taken back are equal in total, so the entry only moves amounts between the partners and their total capital is unchanged.',
        'Counted only the interest credited.',
        'Every rupee of interest now allowed was earlier given out as profit, and that profit is taken back.',
        'Interest credited = profit taken back, in total.',
      ),
    (f) =>
      item(
        `When omitted interest on capital is put right in ${f.name}, each partner is credited with the full interest on that partner’s capital and nothing else.`,
        false,
        'Each partner is credited with the interest but also debited with that partner’s share of the same total, which was wrongly shared out as profit; only the net amount is passed.',
        'Forgot to take back the profit already shared.',
        'The total of the omitted interest went to the partners as profit, so each partner’s part of it must come back.',
        'Net effect = interest due - share of the same total in the profit ratio.',
      ),
    (f) => {
      const [x = '', y = ''] = f.partners;
      return item(
        `${x} and ${y} share profits equally and have equal capitals in ${f.name}. Interest on capital was omitted last year, so no adjustment entry is needed.`,
        true,
        'With equal capitals and equal shares, each partner’s interest equals that partner’s share of the profit to be taken back, so the net effect is nil.',
        'Thought an omission always needs an entry.',
        'An adjustment entry records only net effects; here every net effect is zero.',
        'Equal capitals and equal shares: net effect nil.',
      );
    },
  ],
  hints: ['Think about what each partner should have received and what each did receive.', 'Only the difference between the two is adjusted.'],
  judge: judgeBy([
    [/one adjustment entry through the partners’ capital accounts/, true],
    [/changes the total of the partners’ capitals/, false],
    [/full interest on that partner’s capital and nothing else/, false],
    [/share profits equally and have equal capitals/, true],
  ]),
});

// ================================================================ multiple choice

function mcqMeta(id: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return meta(id, conceptId, 'mcq', difficulty, 1, version);
}

/** Charges are what the firm would pay anyone; appropriations are what partners get as owners. */
const isCharge = (text: string) => /loan to the firm|Rent paid to|manager/.test(text);

export const mcqChargeOrAppropriationTemplate: Template<McqQuestion> = {
  ...mcqMeta('A15.mcq-charge-or-appropriation', 'c6', 'easy'),
  generate(rng): McqBody {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const loan = `Interest on ${x}’s loan to the firm`;
    const rent = `Rent paid to ${x} for the firm’s use of ${x}’s shop`;
    const manager = 'Salary of the firm’s manager, who is not a partner';
    const ioc = `Interest on ${x}’s capital`;
    const salary = `Salary to ${y} under the deed`;
    const commission = `Commission to ${y} under the deed`;
    const askCharge = rng.bool();
    const correct = askCharge ? rng.pick([loan, rent]) : rng.pick([ioc, salary, commission]);
    const errors: CommonError<string>[] = askCharge
      ? [
          err(ioc, 'Treated interest on capital like interest on a loan.', 'Interest on capital is paid to partners as owners, so it is an appropriation.', true),
          err(salary, 'Treated a partner’s salary like an employee’s.', 'A partner’s salary is a share-out of profit agreed in the deed.'),
          err(commission, 'Treated a partner’s commission as an expense.', 'A partner’s commission is an appropriation of profit.'),
        ]
      : [
          err(loan, 'Treated interest on a partner’s loan as an appropriation.', 'A loan is not capital; its interest is a charge, payable even in a loss.', true),
          err(rent, 'Treated every payment to a partner as an appropriation.', 'The firm would pay rent to any owner of the shop, so it is an expense.'),
          err(manager, 'Mixed up an employee with a partner.', 'The manager is an employee, so the salary is an expense of the firm.'),
        ];
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    const text = askCharge
      ? `${x} and ${y} are partners in ${f.name}. Which of these items is a charge against profit, debited to the Profit and Loss Account?`
      : `${x} and ${y} are partners in ${f.name}. Which of these items is an appropriation of profit, debited to the Profit and Loss Appropriation Account?`;
    return {
      prompt: rich(text),
      conventions: [],
      hints: ['Would the firm pay this amount to someone who was not a partner?', 'Amounts partners get as owners are appropriations.'],
      working: [{ title: 'Classify', text: `${correct}: ${askCharge ? 'a charge, paid whether or not there is a profit' : 'an appropriation, paid to a partner as an owner out of profit'}.` }],
      explanation: askCharge
        ? `${correct} is an expense of the firm, so it is a charge. Interest on capital, salary and commission to partners are appropriations.`
        : `${correct} is paid to a partner as an owner, so it is an appropriation. Interest on loans, rent to a partner and employees’ salaries are charges.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const wantCharge = /charge against profit/.test(q.prompt.text);
    const answerIsCharge = isCharge(answerText(q));
    const othersOpposite = q.options.filter((o) => o.id !== q.answer).every((o) => isCharge(o.text) !== wantCharge);
    return mcqShapeOk(q) && answerIsCharge === wantCharge && othersOpposite;
  },
};

const AVERAGE_CASES = [
  ...PATTERNS.map((p) => ({ phrase: p.phrase, months: p.period })),
  { phrase: 'on dates that were not recorded', months: 6 },
];
const monthsText = (m: number) => `${m} months`;

export const mcqAveragePeriodTemplate: Template<McqQuestion> = {
  ...mcqMeta('A15.mcq-average-period', 'c5', 'easy'),
  generate(rng): McqBody {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const c = rng.pick(AVERAGE_CASES);
    const amount = /quarter/.test(c.phrase) ? rng.step(15000, 75000, 1000) : rng.step(5000, 30000, 1000);
    const quarterly = /quarter/.test(c.phrase);
    const why: Record<string, [string, string]> = {
      '6': ['Used the six-month rule for drawings with unknown dates.', 'The timing of these drawings is known, so the average follows from it.'],
      '6.5': ['Took the drawings as made at the start of each month.', 'Six and a half months fits equal drawings at the beginning of every month.'],
      '5.5': ['Took the drawings as made at the end of each month.', 'Five and a half months fits equal drawings at the end of every month.'],
      '7.5': ['Took the drawings as made at the start of each quarter.', 'Seven and a half months fits equal drawings at the beginning of every quarter.'],
      '4.5': ['Took the drawings as made at the end of each quarter.', 'Four and a half months fits equal drawings at the end of every quarter.'],
      '12': ['Charged a full year on every drawing.', 'Each drawing is out of the business only from its own date to the year end.'],
    };
    // Candidates of the same family (monthly or quarterly timing), plus a full year; the key slip is the
    // neighbouring rule: six months for known dates, a full year for unknown dates, six and a half for mid-month.
    const family = quarterly ? [7.5, 4.5, 6, 12] : [6.5, 6, 5.5, 12];
    const keyMonths = /not recorded/.test(c.phrase) ? 12 : c.months !== 6 ? 6 : 6.5;
    const errors = family
      .filter((m) => m !== c.months)
      .map((m) => {
        const [mistake, reason] = why[String(m)] ?? ['', ''];
        return err(monthsText(m), mistake, reason, m === keyMonths ? true : undefined);
      });
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, monthsText(c.months), errors);
    const drew = /not recorded/.test(c.phrase) ? `withdrew ${rupees(amount * 10)} in all, ${c.phrase}` : `withdrew ${rupees(amount)} ${c.phrase}`;
    return {
      prompt: rich(`${x} and ${y} are partners in ${f.name}. During the year ended ${yearEnd(f.startYear)}, ${x} ${drew}. For how many months, on average, is interest on these drawings charged?`),
      conventions: ['Interest on drawings is charged from the date of each drawing to 31 March.'],
      hints: ['Find the months the first and the last drawing are out, and take their average.', 'If the dates are not known, the drawings are taken as spread evenly over the year.'],
      working: [{ title: 'Average period', text: `Drawings ${c.phrase.replace(/ \(.*\)$/, '')}: ${monthsText(c.months)} on average.` }],
      explanation: `For drawings ${c.phrase.replace(/ \(.*\)$/, '')}, the average period is ${monthsText(c.months)}.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const p = PATTERNS.find((x) => t.includes(x.phrase));
    let want: number;
    if (p !== undefined) {
      const ms = outstanding(p.key);
      want = sumOf(ms) / ms.length;
    } else if (/not recorded/.test(t)) want = 6;
    else return false;
    return mcqShapeOk(q) && answerText(q) === monthsText(want);
  },
};

const LLP_ONLY = [
  'It is a separate legal entity with perpetual succession',
  'Each partner’s liability is limited to the agreed contribution',
  'It must have at least two designated partners',
  'It exists only after it is incorporated with the Registrar',
];
const FIRM_ONLY = [
  'Each partner has unlimited liability for its debts',
  'It is governed by the Indian Partnership Act, 1932',
  'It need not be registered to come into existence',
  'It has no legal existence separate from its partners',
];
const BOTH = ['It needs at least two partners', 'Its partners share profits as they agree among themselves'];

export const mcqLlpFeatureTemplate: Template<McqQuestion> = {
  ...mcqMeta('A15.mcq-llp-or-firm', 'c1', 'easy'),
  generate(rng): McqBody {
    const f = firmScenario(rng, 2);
    const llp = rng.bool();
    const [own, other] = llp ? [LLP_ONLY, FIRM_ONLY] : [FIRM_ONLY, LLP_ONLY];
    const correct = rng.pick(own);
    const [o1 = '', o2 = ''] = rng.shuffle(other);
    const errors: CommonError<string>[] = [
      err(o1, llp ? 'Picked a feature of a partnership firm.' : 'Picked a feature of an LLP.', llp ? 'That describes a firm under the Indian Partnership Act, not an LLP.' : 'That describes an LLP, not a partnership firm.', true),
      err(o2, llp ? 'Picked a feature of a partnership firm.' : 'Picked a feature of an LLP.', llp ? 'That is true of a firm only.' : 'That is true of an LLP only.'),
      err(rng.pick(BOTH), 'Picked a feature both forms share.', 'The question asks for a point of difference; both forms have this feature.'),
    ];
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    const text = llp
      ? `The partners of ${f.name} are thinking of converting the firm into a limited liability partnership. Which of these is true of an LLP but not of a partnership firm?`
      : `The partners of ${f.name} are comparing their partnership firm with a limited liability partnership. Which of these is true of a partnership firm but not of an LLP?`;
    return {
      prompt: rich(text),
      conventions: [],
      hints: ['Think of legal status, liability, registration and succession.', 'Rule out any feature that both forms share.'],
      working: [{ title: 'Compare', text: `${correct}: true of ${llp ? 'an LLP' : 'a partnership firm'} only.` }],
      explanation: llp
        ? `An LLP is a body corporate with limited liability and perpetual succession; "${correct}" is true of an LLP only.`
        : `A partnership firm has no separate legal existence and its partners’ liability is unlimited; "${correct}" is true of a firm only.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const llp = /true of an LLP but not/.test(q.prompt.text);
    const own = llp ? LLP_ONLY : FIRM_ONLY;
    return mcqShapeOk(q) && own.includes(answerText(q)) && q.options.filter((o) => own.includes(o.text)).length === 1;
  },
};

interface Placement {
  item: (x: string) => string;
  account: 'capital' | 'current';
  side: 'Debit' | 'Credit';
}

const PLACEMENTS: Placement[] = [
  { item: (x) => `the salary allowed to ${x} under the deed`, account: 'current', side: 'Credit' },
  { item: (x) => `interest on ${x}’s capital`, account: 'current', side: 'Credit' },
  { item: (x) => `${x}’s share of the year’s profit`, account: 'current', side: 'Credit' },
  { item: (x) => `${x}’s drawings during the year`, account: 'current', side: 'Debit' },
  { item: (x) => `interest charged on ${x}’s drawings`, account: 'current', side: 'Debit' },
  { item: (x) => `${x}’s share of the year’s loss`, account: 'current', side: 'Debit' },
  { item: (x) => `additional capital brought in by ${x}`, account: 'capital', side: 'Credit' },
  { item: (x) => `capital permanently withdrawn by ${x}`, account: 'capital', side: 'Debit' },
];

const placeText = (x: string, account: Placement['account'], side: Placement['side']) => `${side} side of ${x}’s ${account} account`;

export const mcqFixedCapitalPlacementTemplate: Template<McqQuestion> = {
  ...mcqMeta('A15.mcq-fixed-capital-placement', 'c3', 'medium', 2),
  generate(rng): McqBody {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const p = rng.pick(PLACEMENTS);
    const otherAccount = p.account === 'current' ? 'capital' : 'current';
    const otherSide = p.side === 'Debit' ? 'Credit' : 'Debit';
    const errors = [
      err(placeText(x, otherAccount, p.side), `Used the ${otherAccount} account.`, p.account === 'current' ? 'With fixed capitals, every routine item goes to the current account.' : 'A change in the capital itself is recorded in the fixed capital account.', true),
      err(placeText(x, p.account, otherSide), `Put it on the ${otherSide.toLowerCase()} side.`, p.side === 'Credit' ? 'It is due to the partner, so the partner’s account is credited.' : 'It reduces what the firm owes the partner, so the partner’s account is debited.'),
      err(placeText(x, otherAccount, otherSide), 'Chose both the wrong account and the wrong side.', `It belongs on the ${p.side.toLowerCase()} side of the ${p.account} account.`),
    ];
    const correct = placeText(x, p.account, p.side);
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    return {
      prompt: rich(`${x} and ${y} are partners in ${f.name}, which keeps fixed capitals with a current account for each partner. Where should ${p.item(x)} be recorded?`),
      conventions: [],
      hints: ['Does the item change the agreed capital, or is it a routine item of the year?', 'Is it due to the partner (credit) or charged to the partner (debit)?'],
      working: [{ title: 'Place the item', text: `${correct}.` }],
      explanation: `With fixed capitals, ${p.account === 'current' ? 'routine items go to the current account' : 'only changes in capital go to the capital account'}, so the place for ${p.item(x)} is the ${p.side.toLowerCase()} side of the ${p.account} account.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const x = /be recorded\?$/.test(t) ? (/^(\w+) and/.exec(t)?.[1] ?? '') : '';
    const p = PLACEMENTS.find((pl) => t.includes(`Where should ${pl.item(x)} be recorded?`));
    if (p === undefined) return false;
    // Independent rule: capital changes go to the capital account; amounts due to the partner are credits.
    const isCapitalChange = /additional capital|capital permanently withdrawn/.test(t);
    const isCredit = /salary|interest on \w+’s capital|share of the year’s profit|additional capital/.test(t);
    return mcqShapeOk(q) && answerText(q) === placeText(x, isCapitalChange ? 'capital' : 'current', isCredit ? 'Credit' : 'Debit');
  },
};

export const mcqGuaranteeBorneTemplate: Template<McqQuestion> = {
  ...mcqMeta('A15.mcq-guarantee-borne', 'c7', 'medium'),
  generate(rng): McqBody | null {
    const f = firmScenario(rng, 3);
    const [x = '', y = '', z = ''] = f.partners;
    const [a = 0, b = 0, c = 0] = f.ratio;
    const sum = a + b + c;
    const split = rng.pick([[2, 1], [3, 2], [1, 1], [3, 1], [1, 2]].filter(([p = 0, q = 0]) => p * b !== q * a));
    const P = rng.step(sum * 20000, sum * 150000, sum * 1000);
    const zs = (P * c) / sum;
    const unit = sumOf(split) * 1000 * (a + b);
    const def = rng.step(unit, Math.max(unit, Math.floor(zs / 2 / unit) * unit), unit);
    const G = zs + def;
    const ans = (def * (split[1] ?? 0)) / sumOf(split);
    const errors: CommonError<string>[] = [
      err(rupees((def * b) / (a + b)), `Split the deficiency ${a}:${b}, the profit-sharing ratio.`, `The deed fixes the guarantors’ ratio as ${ratioText(split)}.`, true),
      err(rupees(def / 2), 'Split the deficiency equally.', `The deed fixes the ratio ${ratioText(split)}.`),
      err(rupees(def), `Charged the whole deficiency to ${y}.`, `${x} and ${y} share it ${ratioText(split)}.`),
      err(rupees((def * b) / sum), 'Spread the deficiency over all three partners.', `${z} is the guaranteed partner and bears none of it.`),
      err(rupees((def * (split[0] ?? 0)) / sumOf(split)), `Gave ${y} ${x}’s part.`, `${y}’s part is ${split[1]} of every ${sumOf(split)} rupees of the deficiency.`),
    ];
    if (!Number.isInteger(ans) || def <= 0 || new Set(errors.map((e) => e.value).filter((v) => v !== rupees(ans))).size < 3) return null;
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, rupees(ans), errors);
    return {
      prompt: rich(
        `${x}, ${y} and ${z} share the profits of ${f.name} in the ratio ${ratioText(f.ratio)}. ${x} and ${y} have guaranteed ${z} a minimum profit of ${rupees(G)} a year and bear any deficiency in the ratio ${ratioText(split)}. The profit for the year ended ${yearEnd(f.startYear)} is ${rupees(P)}. How much of the deficiency does ${y} bear?`,
      ),
      conventions: [],
      hints: [`Find ${z}’s share of the profit and the shortfall from the guarantee.`, `Split the shortfall ${ratioText(split)} between ${x} and ${y}.`],
      working: [
        { title: `${z}’s share`, text: `${rupees(P)} × ${c}/${sum} = ${rupees(zs)}` },
        { title: 'Deficiency', text: `${rupees(G)} - ${rupees(zs)} = ${rupees(def)}` },
        { title: `${y}’s part`, text: `${rupees(def)} × ${split[1]}/${sumOf(split)} = ${rupees(ans)}` },
      ],
      explanation: `${z} falls short by ${rupees(def)}; ${y} bears ${split[1]}/${sumOf(split)} of it, ${rupees(ans)}.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const split = /deficiency in the ratio (\d+):(\d+)/.exec(t);
    const [G, P] = rupeesIn(t);
    if (ratio === null || split === null || G === undefined || P === undefined) return false;
    const zs = (P * (ratio[2] ?? 0)) / sumOf(ratio);
    const s1 = Number(split[1]);
    const s2 = Number(split[2]);
    return mcqShapeOk(q) && answerText(q) === rupees(((G - zs) * s2) / (s1 + s2));
  },
};

interface Dispute {
  id: string;
  text: (f: Firm, rng: Rng) => string;
  correct: string;
  wrong: [string, string, string][];
}

const DISPUTES: Dispute[] = [
  {
    id: 'capital-interest',
    text: (f, rng) => `${f.partners[0]} has contributed the larger capital to ${f.name} and asks for interest on capital at ${rng.pick([8, 9, 10, 12])}% a year. The partnership deed is silent on the point. What is ${f.partners[0]} entitled to?`,
    correct: 'No interest on capital',
    wrong: [
      ['Interest on capital at 6% a year', 'Applied the 6% rule for loans to capital.', 'The 6% rule covers a partner’s loan, not capital; interest on capital needs an agreement.'],
      ['Interest at the rate asked for', 'Allowed the rate one partner asked for.', 'One partner’s request does not bind the firm; with no agreement there is no interest on capital.'],
      ['Interest at 6% a year, but only out of profits', 'Mixed the loan rate with the profits-only rule for capital.', 'Without an agreement, no interest on capital is allowed at all.'],
    ],
  },
  {
    id: 'profit-ratio',
    text: (f) => `${f.partners[0]} brought in twice the capital of ${f.partners[1]} when they formed ${f.name}, but they never agreed how to share profits. How is the profit shared?`,
    correct: 'Equally',
    wrong: [
      ['In the ratio of capitals, 2:1', 'Shared profits in the ratio of capitals.', 'Capital decides shares only by agreement; the default rule is equal sharing.'],
      ['In the ratio of the time each spends in the business', 'Shared profits by work done.', 'The default rule ignores work done and capital: profits are shared equally.'],
      ['In the ratio of capitals after 6% interest on capital', 'Allowed interest on capital and then shared by capital.', 'Neither interest on capital nor sharing by capital applies without an agreement.'],
    ],
  },
  {
    id: 'loan-interest',
    text: (f, rng) => `${f.partners[0]} lent ${f.name} ${rupees(rng.step(100000, 500000, 50000))} in addition to capital. The partnership deed says nothing about interest on such loans. What interest is ${f.partners[0]} entitled to?`,
    correct: '6% a year, whether or not the firm makes a profit',
    wrong: [
      ['No interest, because the deed is silent', 'Thought no interest is due without an agreement.', 'The Act itself gives 6% a year on a partner’s loan.'],
      ['6% a year, but only if the firm makes a profit', 'Treated loan interest like interest on capital.', 'Interest on a loan is a charge, payable even in a year of loss.'],
      ['Interest at the bank’s lending rate', 'Used a market rate.', 'With no agreement, the Act fixes the rate at 6% a year.'],
    ],
  },
  {
    id: 'salary',
    text: (f) => `${f.partners[0]} runs the day-to-day business of ${f.name}, while ${f.partners[1]} rarely visits. There is no agreement on remuneration. What is ${f.partners[0]} entitled to for this work?`,
    correct: 'No salary or other remuneration',
    wrong: [
      ['A salary at the rate a manager would be paid', 'Assumed a working partner earns a salary.', 'Remuneration needs an agreement; the default is none.'],
      ['A commission on the profit', 'Assumed commission is allowed by default.', 'Commission, like salary, needs an agreement among the partners.'],
      ['A larger share of profit than the other partner', 'Rewarded the work with a bigger share.', 'Without an agreement profits are shared equally, whoever does the work.'],
    ],
  },
];

export const mcqDeedSilentTemplate: Template<McqQuestion> = {
  ...mcqMeta('A15.mcq-deed-silent', 'c2', 'easy'),
  generate(rng): McqBody {
    const f = firmScenario(rng, 2);
    const d = rng.pick(DISPUTES);
    const errors = d.wrong.map(([v, m, w], i) => err(v, m, w, i === 0 ? true : undefined));
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, d.correct, errors);
    return {
      prompt: rich(d.text(f, rng)),
      conventions: ['The Indian Partnership Act applies wherever the partners have not agreed.'],
      hints: ['There is no agreement on the point, so the default rule of the Act applies.'],
      working: [{ title: 'Default rule', text: `${d.correct}.` }],
      explanation: `When the deed is silent, the Indian Partnership Act gives: equal shares of profit, no interest on capital or drawings, no salary, and 6% a year on a partner’s loan. Here: ${d.correct.toLowerCase()}.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const want = /interest on capital at/.test(t)
      ? 'No interest on capital'
      : /never agreed how to share profits/.test(t)
        ? 'Equally'
        : /interest on such loans/.test(t)
          ? '6% a year, whether or not the firm makes a profit'
          : /no agreement on remuneration/.test(t)
            ? 'No salary or other remuneration'
            : '';
    return mcqShapeOk(q) && answerText(q) === want;
  },
};

// ================================================================ long answers

type LongBody = Omit<LongQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((f: Firm) => string)[];
  steps: string[];
  /** One pattern per step, in order: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
  version?: number;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length, p.version ?? 1),
    generate(rng): LongBody {
      const f = firmScenario(rng, 2);
      return {
        prompt: rich(rng.pick(p.prompts)(f)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}

export const longFirmVsLlpTemplate = longTemplate({
  id: 'A15.long-firm-vs-llp',
  conceptId: 'c1',
  difficulty: 'medium',
  prompts: [
    (f) => `The partners of ${f.name}, ${andList(f.partners)}, are considering converting their firm into a limited liability partnership. Distinguish between a partnership firm and an LLP on five points.`,
    (f) => `${andList(f.partners)} want to know how their partnership firm, ${f.name}, would differ if it were run as an LLP. Explain five points of difference.`,
  ],
  steps: [
    'Legal status: a partnership firm has no legal existence separate from its partners, while an LLP is a body corporate, a separate legal entity that can own property and contract in its own name.',
    'Liability: partners of a firm have unlimited, joint and several liability for its debts; a partner of an LLP is liable only up to the agreed contribution, except in cases such as fraud.',
    'Law and formation: a firm is governed by the Indian Partnership Act, 1932 and its registration is optional; an LLP is formed under the Limited Liability Partnership Act, 2008 and exists only once incorporated.',
    'Partners and management: both need at least two partners, but a firm may have no more than 50 while an LLP has no upper limit and must have at least two designated partners, one resident in India.',
    'Continuity: a firm may be dissolved by the death or insolvency of a partner unless the partners have agreed otherwise; an LLP has perpetual succession, so changes among partners do not affect it.',
  ],
  checks: [/^Legal status: .*body corporate/, /^Liability: .*unlimited.*agreed contribution/, /^Law and formation: .*optional.*incorporated/, /^Partners and management: .*designated partners/, /^Continuity: .*perpetual succession/],
  hints: ['Take five heads: legal status, liability, governing law, number of partners, continuity.', 'Under each head say what applies to the firm and what applies to the LLP.'],
  working: 'Give one point under each head, contrasting the firm with the LLP.',
  explanation: 'An LLP combines the flexibility of a partnership with a separate legal identity, limited liability and perpetual succession; a firm has none of these.',
});

export const longFixedVsFluctuatingTemplate = longTemplate({
  id: 'A15.long-fixed-vs-fluctuating',
  conceptId: 'c3',
  difficulty: 'easy',
  prompts: [
    (f) => `${andList(f.partners)} are setting up ${f.name} and must decide how to keep their capital accounts. Distinguish between the fixed capital method and the fluctuating capital method.`,
    (f) => `The accountant of ${f.name} explains two ways of maintaining partners’ capital accounts. Bring out four differences between fixed and fluctuating capitals.`,
  ],
  steps: [
    'Number of accounts: under the fixed capital method each partner has a capital account and a current account; under the fluctuating method each partner has only a capital account.',
    'Change in balance: a fixed capital changes only when capital is introduced or permanently withdrawn; a fluctuating capital changes every year with interest, salary, profit, drawings and interest on drawings.',
    'Where adjustments go: under the fixed method interest, salary, commission, profit and drawings go to the current account; under the fluctuating method they all go to the capital account.',
    'Kind of balance: a fixed capital account normally shows a credit balance, while a current account or a fluctuating capital account can show a debit balance.',
  ],
  checks: [/^Number of accounts: .*current account/, /^Change in balance: .*introduced or permanently withdrawn/, /^Where adjustments go: /, /^Kind of balance: .*debit balance/],
  hints: ['Count the accounts kept for each partner under each method.', 'Ask what makes the capital balance change, and where routine items are recorded.'],
  working: 'Give four contrasts: number of accounts, what changes the capital, where adjustments are recorded, and the kind of balance.',
  explanation: 'Fixed capitals separate the agreed capital from the year’s routine items by using current accounts; fluctuating capitals record everything in one account per partner.',
});

export const longDeedSilentTemplate = longTemplate({
  id: 'A15.long-deed-silent-rules',
  conceptId: 'c2',
  difficulty: 'easy',
  prompts: [
    (f) => `${andList(f.partners)} started ${f.name} on an oral understanding, without a written deed. Explain the rules that apply to their accounts on profit sharing, interest and remuneration.`,
    (f) => `The partnership deed of ${f.name} is silent on how the partners are to be rewarded. State the provisions of the Indian Partnership Act that then apply in the partners’ accounts.`,
  ],
  steps: [
    'Profit sharing: profits and losses are shared equally among the partners, whatever their capitals.',
    'Interest on capital: no interest is allowed on capital; where the partners do agree to it, it is payable only out of profits.',
    'Interest on drawings: no interest is charged on the partners’ drawings.',
    'Remuneration: no partner is entitled to a salary, commission or other remuneration for taking part in the business.',
    'Interest on loans: a partner who advances money to the firm beyond capital gets interest at 6% a year, a charge payable even if there is a loss.',
  ],
  checks: [/^Profit sharing: .*equally/, /^Interest on capital: .*no interest/, /^Interest on drawings: .*no interest/, /^Remuneration: .*salary/, /^Interest on loans: .*6% a year/],
  hints: ['Go through profit sharing, capital, drawings, remuneration and loans in turn.', 'Only one of these carries a fixed rate.'],
  working: 'State one rule for each of the five items, with the 6% rate for loans.',
  explanation: 'When the partners have not agreed, the Act gives equal shares, no interest on capital or drawings, no salary, and 6% a year on partners’ loans.',
});

export const longDeedContentsTemplate = longTemplate({
  id: 'A15.long-deed-contents',
  conceptId: 'c1',
  difficulty: 'medium',
  prompts: [
    (f) => `${andList(f.partners)} are about to sign a partnership deed for ${f.name}. Explain four matters relating to the partners’ accounts that the deed should settle.`,
    (f) => `What should the partnership deed of ${f.name} say about the partners’ money matters? Explain four clauses that affect the accounts.`,
  ],
  steps: [
    'Capital: the amount each partner brings in, and whether capitals are to be kept fixed or fluctuating.',
    'Profit-sharing ratio: the ratio in which profits and losses are shared, since equal sharing applies otherwise.',
    'Interest: whether interest is allowed on capital and charged on drawings, at what rates, and the rate on partners’ loans if not 6% a year.',
    'Remuneration: any salary or commission to partners, and how it is worked out, since none is allowed otherwise.',
  ],
  checks: [/^Capital: .*fixed or fluctuating/, /^Profit-sharing ratio: /, /^Interest: .*drawings/, /^Remuneration: .*salary or commission/],
  hints: ['Think of what the accountant needs to know to prepare the appropriation and capital accounts.', 'For each clause, note what applies if the deed is silent.'],
  working: 'Name four clauses and say in a line what each settles and what applies without it.',
  explanation: 'A deed that settles capital, the profit ratio, interest and remuneration replaces the default rules of the Act with the partners’ own agreement.',
});

export const theoryTemplates: Template[] = [
  tfDeedSilentTemplate,
  tfChargeOrAppropriationTemplate,
  tfFixedFluctuatingTemplate,
  tfLlpTemplate,
  tfIodAverageTemplate,
  tfGuaranteeTemplate,
  tfPastAdjustmentTemplate,
  mcqChargeOrAppropriationTemplate,
  mcqAveragePeriodTemplate,
  mcqLlpFeatureTemplate,
  mcqFixedCapitalPlacementTemplate,
  mcqGuaranteeBorneTemplate,
  mcqDeedSilentTemplate,
  longFirmVsLlpTemplate,
  longFixedVsFluctuatingTemplate,
  longDeedSilentTemplate,
  longDeedContentsTemplate,
] as Template[];
