/**
 * A22 theory templates: true/false with reason and long answers on what a bonus issue does, where it
 * may come from, partly paid shares, the rights offer and the ex-right price. True/false verdicts are
 * re-decided from the prompt by independent rule lists.
 */
import type { Difficulty, LongQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { meta, pickCompany, sumOf, tfTemplate, type Scene, type TfItem } from './A22.shared';

const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string): TfItem => ({ statement, answer, reason, mistake, why });

// ---------------------------------------------------------------- tf: what a bonus issue does (c1)

const natureItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`A bonus issue by ${s.company} brings no new money into the company.`, true, 'Bonus shares are issued free of cost out of reserves, so no money comes in and the only change is from reserves to share capital.', 'Thought every issue of shares raises money.', 'Bonus shares are paid for by the company’s own reserves, not by the shareholders.'),
  (s) => item(`After a bonus issue by ${s.company}, ${s.holder} owns a larger percentage of the company than before.`, false, 'Bonus shares go to every shareholder in proportion to the existing holding, so each holder’s percentage stays the same.', 'Looked at the number of shares and not the percentage.', 'Everyone’s holding grows in the same proportion.'),
  (s) => item(`A bonus issue by ${s.company} is also called a capitalisation of profits.`, true, 'A bonus issue turns profits or reserves into paid-up capital, which is why it is called a capitalisation of profits, or a scrip issue.', 'Thought capitalisation means raising new capital.', 'Here it means converting reserves into share capital.'),
  (s) => item(`A bonus issue increases the net worth of ${s.company}.`, false, 'Share capital rises and reserves fall by the same amount, and both are part of net worth, so net worth does not change.', 'Saw share capital rise and forgot that reserves fall.', 'Money only moves from one part of shareholders’ funds to another.'),
  (s) => item(`Earnings per share of ${s.company} rise after a bonus issue, other things being equal.`, false, 'The same earnings are shared among more shares, so earnings per share fall.', 'Treated a bonus issue as extra profit.', 'A bonus issue adds shares, not earnings.'),
  (s) => item(`A bonus issue by ${s.company} increases its share capital and reduces its reserves by the same amount.`, true, 'The reserves used are debited and share capital is credited with the same face value of the bonus shares.', 'Thought share capital can rise with nothing falling elsewhere.', 'No money comes in, so the increase must come out of reserves.'),
];

export const tfNatureTemplate = tfTemplate({
  id: 'A22.tf-bonus-nature',
  conceptId: 'c1',
  difficulty: 'easy',
  items: natureItems,
  hints: ['Does any money come in or go out?', 'Which figures change, and which stay the same?'],
  judge: [
    [/brings no new money/, true],
    [/owns a larger percentage/, false],
    [/capitalisation of profits/, true],
    [/increases the net worth/, false],
    [/Earnings per share .* rise/, false],
    [/reduces its reserves by the same amount/, true],
  ],
});

// ---------------------------------------------------------------- tf: sources and conditions (c2)

const sourceItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`${s.company} may issue bonus shares by capitalising its Revaluation Reserve.`, false, 'Section 63 of the Companies Act, 2013 forbids a bonus issue made by capitalising reserves created by the revaluation of assets.', 'Thought every reserve can fund a bonus.', 'A revaluation gain is unrealised, so it cannot be turned into share capital this way.'),
  (s) => item(`${s.company} may use its Capital Redemption Reserve to issue fully paid bonus shares.`, true, 'Section 63 allows fully paid bonus shares out of free reserves, the securities premium account or the capital redemption reserve account.', 'Thought the Capital Redemption Reserve can never be used.', 'A fully paid bonus issue is the use the Act allows for it.'),
  (s) => item(`${s.company} may issue bonus shares to its members in place of the dividend it would otherwise pay.`, false, 'Section 63(3) says bonus shares shall not be issued in lieu of dividend.', 'Thought a bonus is a kind of dividend.', 'The Act keeps the two apart.'),
  (s) => item(`${s.company}, a listed company, may use only securities premium collected in cash to issue bonus shares.`, true, 'SEBI regulations require a listed company’s securities premium used for a bonus issue to have been realised in cash.', 'Thought the whole securities premium is always available.', 'Listed companies carry this extra condition; premium not collected in cash is left out.'),
  (s) => item(`Having announced the decision of its Board recommending a bonus issue, ${s.company} may later withdraw it.`, false, 'A company that has announced the decision of its Board recommending a bonus issue may not subsequently withdraw it.', 'Treated the announcement as a proposal that can be dropped.', 'The announcement binds the company.'),
  (s) => item(`${s.company} may not issue bonus shares while it is in default on the interest due on its fixed deposits.`, true, 'Section 63(2) bars a bonus issue if the company has defaulted in paying interest or principal on fixed deposits or debt securities.', 'Thought only a shortage of reserves can stop a bonus.', 'The Act lists defaults that block a bonus, whatever the reserves.'),
];

export const tfSourcesTemplate = tfTemplate({
  id: 'A22.tf-bonus-sources',
  conceptId: 'c2',
  difficulty: 'medium',
  items: sourceItems,
  hints: ['Name the three sources the Act allows.', 'What must be true of the company before it may capitalise reserves?'],
  judge: [
    [/capitalising its Revaluation Reserve/, false],
    [/Capital Redemption Reserve to issue fully paid/, true],
    [/in place of the dividend/, false],
    [/only securities premium collected in cash/, true],
    [/may later withdraw it/, false],
    [/in default on the interest/, true],
  ],
});

// ---------------------------------------------------------------- tf: partly paid shares (c4)

const partlyItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`${s.company} may apply its Securities Premium to pay up the amount unpaid on shares its members already hold.`, false, 'Securities premium may be applied only to unissued shares issued as fully paid bonus shares, not to amounts unpaid on existing shares.', 'Thought securities premium works like a free reserve.', 'The limit on its use is narrower than for free reserves.'),
  (s) => item(`${s.company} may use its General Reserve to pay up the amount unpaid on shares its members already hold.`, true, 'Free reserves may be applied in paying up amounts unpaid on shares held by existing shareholders.', 'Thought reserves can fund new shares only.', 'Free reserves can do both.'),
  (s) => item(`${s.company} may apply its Capital Redemption Reserve to pay up the amount unpaid on partly paid shares.`, false, 'The capital redemption reserve may be used only for unissued shares issued as fully paid bonus shares.', 'Thought any source of a bonus can pay up unpaid amounts.', 'Only free reserves may do that.'),
  (s) => item(`${s.company} has partly paid shares outstanding, so it must make them fully paid before allotting fully paid bonus shares.`, true, 'Section 63(2) requires partly paid-up shares outstanding on the date of allotment to be made fully paid-up.', 'Thought partly paid shares can simply carry on.', 'The Act makes this a condition of the bonus.'),
  (s) => item(`When ${s.company} uses a bonus to meet a final call, the Bank Account is debited with the call money.`, false, 'No cash is received: the Bonus to Shareholders Account is debited and the final call account credited.', 'Assumed every call brings cash in.', 'The reserve meets the call on the shareholders’ behalf.'),
  (s) => item(`When ${s.company} uses a bonus to meet a final call, share capital rises by the amount of the call.`, true, 'The final call is made due by crediting share capital, and the bonus then settles it, so paid-up capital rises by the call.', 'Thought share capital changes only with new shares.', 'Raising the paid-up value of existing shares raises share capital too.'),
];

export const tfPartlyPaidTemplate = tfTemplate({
  id: 'A22.tf-partly-paid',
  conceptId: 'c4',
  difficulty: 'medium',
  items: partlyItems,
  hints: ['Which reserves may pay up an amount unpaid on existing shares?', 'Does any cash move?'],
  judge: [
    [/apply its Securities Premium/, false],
    [/use its General Reserve/, true],
    [/apply its Capital Redemption Reserve/, false],
    [/must make them fully paid/, true],
    [/Bank Account is debited/, false],
    [/share capital rises by the amount of the call/, true],
  ],
});

// ---------------------------------------------------------------- tf: the rights offer (c6)
// Only the thirty-day limit is tested: the Act now lets rules prescribe less than fifteen days.

const offerItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`The notice of a rights offer by ${s.company} may not give shareholders more than thirty days to accept.`, true, 'Section 62(1)(a) limits the time for accepting a rights offer to not more than thirty days from the date of the offer.', 'Thought the company may fix any period.', 'The Act sets a limit on the period.'),
  (s) => item(`${s.holder} may renounce rights in ${s.company} only if its articles expressly say so.`, false, 'Unless the articles provide otherwise, a rights offer is deemed to include a right to renounce, so silence in the articles allows it.', 'Read the rule the wrong way round.', 'The right to renounce is the default; the articles can only take it away.'),
  (s) => item(`A rights offer by ${s.company} is made to its equity shareholders in proportion to their existing holdings.`, true, 'Section 62(1)(a) requires the new shares to be offered in proportion to the paid-up share capital already held.', 'Thought the board chooses who is offered shares.', 'The rule exists to protect each holder’s proportion.'),
  (s) => item(`${s.company} may issue further shares under an employees’ stock option scheme without any resolution of its members.`, false, 'Further shares may bypass existing shareholders under such a scheme only if the company has passed a special resolution.', 'Thought the exceptions to a rights offer need no approval.', 'The members give up their right by special resolution.'),
  (s) => item(`Shares ${s.holder} declines in a rights offer may be disposed of by the Board of ${s.company} in a way not disadvantageous to the shareholders and the company.`, true, 'Once the offer period ends or a holder declines, the Board may dispose of those shares in a manner not disadvantageous to the shareholders and the company.', 'Thought declined shares must be cancelled.', 'The Act lets the Board place them.'),
  (s) => item(`Rights shares of ${s.company} are given to shareholders free of cost.`, false, 'Rights shares are paid for at the issue price; shares given free of cost are bonus shares.', 'Confused rights shares with bonus shares.', 'A rights issue raises money; a bonus issue does not.'),
];

export const tfOfferTemplate = tfTemplate({
  id: 'A22.tf-rights-offer',
  conceptId: 'c6',
  difficulty: 'easy',
  version: 2,
  items: offerItems,
  hints: ['Who must be offered further shares first, and for how long?', 'What can a shareholder do with a right?'],
  conventions: ['The company is a public company.'],
  judge: [
    [/may not give shareholders more than thirty days/, true],
    [/only if its articles expressly say so/, false],
    [/in proportion to their existing holdings/, true],
    [/without any resolution of its members/, false],
    [/not disadvantageous/, true],
    [/free of cost/, false],
  ],
});

// ---------------------------------------------------------------- tf: ex-right price and value of a right (c7)

const exItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`If ${s.company} prices its rights shares below the cum-right market price, the ex-right price will be below the cum-right price.`, true, 'The ex-right price is a weighted average of the cum-right price and the lower issue price, so it must be below the cum-right price.', 'Thought the market price is unaffected by a rights issue.', 'Cheaper new shares pull the average down.'),
  (s) => item(`Rights shares of ${s.company} are normally offered at a price above the cum-right market price.`, false, 'Rights shares are normally offered at a discount to the market price, to draw a good response and reward existing holders.', 'Thought new shares must cost more than old ones.', 'At a higher price no one would subscribe: the market would be cheaper.'),
  (s) => item(`The value of a right in ${s.company} is the cum-right price of a share less its ex-right price.`, true, 'The value of a right is the difference between the cum-right and the ex-right value of the share.', 'Thought the right is worth the issue price.', 'A right is worth the fall in price it makes up for.'),
  (s) => item(`${s.holder} neither takes up nor renounces rights in ${s.company}, and is no worse off for it.`, false, 'Letting the rights lapse leaves the holding at the ex-right price with nothing to make up for the fall.', 'Thought doing nothing is always safe.', 'The value of the right is lost if it is neither used nor sold.'),
  (s) => item(`An outsider who pays a fair price for rights in ${s.company} and subscribes ends up with shares at an average cost equal to the ex-right price.`, true, 'What the outsider pays for the right plus the issue price works out to the ex-right price per share.', 'Thought the outsider pays less than market value.', 'A fair price for the right removes any bargain.'),
  (s) => item(`Because the share price falls after a rights issue, ${s.holder}, who takes up the rights, is left poorer.`, false, 'The fall in price is made up for by buying new shares below the cum-right price, so the holding plus the money paid keeps its value.', 'Looked at the price per share alone.', 'The gain on the cheap new shares balances the fall on the old ones.'),
];

export const tfExRightTemplate = tfTemplate({
  id: 'A22.tf-ex-right',
  conceptId: 'c7',
  difficulty: 'medium',
  items: exItems,
  hints: ['Think of the ex-right price as a weighted average.', 'What does each choice open to a shareholder leave that shareholder with?'],
  judge: [
    [/ex-right price will be below/, true],
    [/at a price above the cum-right/, false],
    [/less its ex-right price/, true],
    [/is no worse off/, false],
    [/average cost equal to the ex-right/, true],
    [/is left poorer/, false],
  ],
});

// ---------------------------------------------------------------- long answers

type LongBody = Omit<LongQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

function longTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; prompts: ((co: string) => string)[]; steps: string[]; checks: RegExp[]; hints: string[]; working: string; explanation: string }): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): LongBody {
      return {
        prompt: rich(rng.pick(p.prompts)(pickCompany(rng))),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return q.steps.length === p.checks.length && q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) && sumOf(q.steps.map((s) => s.marks)) === q.marks;
    },
  };
}

export const longBonusProvisionsTemplate = longTemplate({
  id: 'A22.long-bonus-provisions',
  conceptId: 'c2',
  difficulty: 'medium',
  prompts: [
    (co) => `The Board of ${co} is thinking of a bonus issue. Explain the provisions of the Companies Act, 2013 on where bonus shares may come from and what the company must satisfy first.`,
    (co) => `What is a bonus issue? State the sources from which ${co} may make one and the conditions it must meet.`,
    (co) => `A shareholder of ${co} asks what the law requires before bonus shares can be issued. Explain, in five points.`,
  ],
  steps: [
    'Sources: fully paid bonus shares may be issued out of free reserves, the securities premium account or the capital redemption reserve account.',
    'Exclusion: no bonus shares may be issued by capitalising reserves created by the revaluation of assets.',
    'Authority: the articles must allow it, and the general meeting must authorise it on the recommendation of the Board.',
    'Clean record: the company must not be in default on interest or principal of fixed deposits or debt securities, or on statutory dues of employees such as provident fund, gratuity and bonus.',
    'Other limits: partly paid shares must be made fully paid by the date of allotment, bonus shares may not be issued in lieu of dividend, and an announced bonus may not be withdrawn.',
  ],
  checks: [/^Sources: .*capital redemption reserve/, /^Exclusion: .*revaluation/, /^Authority: .*general meeting/, /^Clean record: .*fixed deposits.*statutory dues/, /^Other limits: .*in lieu of dividend.*withdrawn/],
  hints: ['Start with the three sources and the one exclusion.', 'Then list what the company must have done, or not done.'],
  working: 'One point each: sources, the exclusion, authority, no defaults, and the other limits.',
  explanation: 'A bonus issue draws on free reserves, the securities premium account or the capital redemption reserve account, never a revaluation reserve, and needs authority, a clean record on deposits and employees’ dues, and fully paid shares.',
});

export const longRightsMeritsTemplate = longTemplate({
  id: 'A22.long-rights-merits',
  conceptId: 'c6',
  difficulty: 'medium',
  prompts: [
    (co) => `${co} is deciding between a rights issue and a public issue. Explain the advantages and disadvantages of a rights issue.`,
    (co) => `State the advantages and disadvantages of a rights issue, taking ${co} as your example.`,
    (co) => `A shareholder of ${co} has received a rights offer. Set out the merits and drawbacks of a rights issue.`,
  ],
  steps: [
    'Control: existing shareholders keep their proportional holding and their financial and governance rights, which also stops management placing shares with friends.',
    'Fair to holders: the fall in share value is made up for by buying new shares at a discount, or by selling the right to someone else.',
    'Cost and ease: a rights issue avoids most of the expenses of a public issue, has a better chance of success and is easier to handle.',
    'Image: the public and shareholders usually view a rights issue well, which helps the company’s standing.',
    'Drawbacks: a rights issue dilutes the market value of the share, and an attractive-looking price must still be judged against the true worth of the share.',
  ],
  checks: [/^Control: .*proportional holding/, /^Fair to holders: .*discount/, /^Cost and ease: .*public issue/, /^Image: /, /^Drawbacks: .*dilutes/],
  hints: ['Think about control first, then cost, then image.', 'What happens to the market price?'],
  working: 'Four advantages (control, fairness, cost and ease, image) and the drawbacks.',
  explanation: 'A rights issue protects existing holders’ proportion, is cheaper and easier than a public issue and helps the company’s image, but it dilutes the market value of the share.',
});

export const theoryTemplates: Template[] = [tfNatureTemplate, tfSourcesTemplate, tfPartlyPaidTemplate, tfOfferTemplate, tfExRightTemplate, longBonusProvisionsTemplate, longRightsMeritsTemplate];
