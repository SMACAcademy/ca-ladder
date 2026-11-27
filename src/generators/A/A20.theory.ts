/**
 * A20 theory templates: true/false with reason, multiple choice and long answers on the features and
 * kinds of companies, share capital, issue at a premium, calls in arrears and in advance, pro-rata
 * allotment, forfeiture and balance-sheet presentation. True/false verdicts are re-decided from the
 * prompt by independent rule lists; MCQ answers are recomputed from the printed figures or facts.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  SCHEDULE_III,
  answerText,
  byRules,
  err,
  factOf,
  factsTable,
  grouped,
  mcqBody,
  meta,
  pickCompany,
  pickHolders,
  pickTerms,
  readAmount,
  rupees,
  shares,
  sumOf,
  tfTemplate,
  type Scene,
  type TfItem,
} from './A20.shared';

const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string, working = reason): TfItem => ({ statement, answer, reason, mistake, why, working });

// ---------------------------------------------------------------- tf: calls in arrears and in advance (c4)

const callItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`${s.company} shows the money ${s.holder} paid in advance on calls as part of its share capital until the call is made.`, false, 'Calls received in advance are not share capital until the call is made; until then they are a liability, shown under Other Current Liabilities.', 'Treated money received from a shareholder as share capital at once.', 'Share capital arises only when an amount is called; early money is owed back to the shareholder until then.'),
  (s) => item(`Interest that ${s.company} pays on calls in advance is an expense of the company, even though the money came from its own shareholders.`, true, 'Interest on calls in advance is a cost of using the shareholders’ money early, so it is debited to the Statement of Profit and Loss as an expense.', 'Thought payments to shareholders are never expenses.', 'Interest on calls in advance is paid for the use of money before it was due; it is a finance cost, not a distribution of profit.'),
  (s) => item(`${s.company} treats the interest received from ${s.holder} on calls in arrears as income.`, true, 'Interest on calls in arrears compensates the company for money paid late, so it is credited to the Statement of Profit and Loss as income.', 'Thought the interest becomes share capital.', 'Only called-up amounts are share capital; interest for late payment is income.'),
  (s) => item(`When ${s.holder} fails to pay a call, the unpaid amount is added to the subscribed capital of ${s.company} in its balance sheet.`, false, 'Calls unpaid are deducted from subscribed and called-up capital in the share capital note, because that money has not been received.', 'Added calls in arrears instead of deducting them.', 'Paid-up capital is called-up capital less what members have not paid.'),
  (s) => item(`Once the call is made, the amount ${s.holder} had paid in advance is transferred from Calls in Advance to the call account.`, true, 'When the call falls due, the advance is set against it by debiting Calls in Advance and crediting the call account.', 'Thought the advance stays in Calls in Advance after the call is made.', 'Once the call is due, the advance has done its job and is applied to the call.'),
  (s) => item(`${s.holder}, who is in arrears on a call, earns interest from ${s.company} on the unpaid amount.`, false, 'A shareholder in arrears pays interest to the company on the unpaid amount; it is the shareholder who paid early that earns interest.', 'Confused calls in arrears with calls in advance.', 'Interest runs against whoever holds the other party’s money: the defaulter owes it.'),
];

export const tfCallsTemplate = tfTemplate({
  id: 'A20.tf-calls-arrears-advance',
  conceptId: 'c4',
  difficulty: 'medium',
  version: 2,
  items: callItems,
  hints: ['Has the call been made yet?', 'Who is holding whose money: the company or the shareholder?'],
  judge: byRules([
    [/paid in advance on calls as part of its share capital/, false],
    [/pays on calls in advance is an expense/, true],
    [/on calls in arrears as income/, true],
    [/unpaid amount is added to the subscribed capital/, false],
    [/transferred from Calls in Advance to the call account/, true],
    [/earns interest from .* on the unpaid amount/, false],
  ]),
});

// ---------------------------------------------------------------- tf: forfeiture (c6)

const forfeitItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`When ${s.company} forfeits shares on which the premium had already been received, the Securities Premium Account is debited with that premium.`, false, 'Premium already received stays in the Securities Premium Account; only a premium that was due but unpaid is reversed on forfeiture.', 'Thought every forfeiture reverses the premium.', 'The Securities Premium Account is debited only for premium that never came in.'),
  (s) => item(`On forfeiting ${s.holder}’s shares, ${s.company} debits share capital with the amount called up on those shares, not with the amount ${s.holder} paid.`, true, 'Forfeiture cancels the shares, so share capital is debited with everything called up on them; the unpaid part is cancelled and the paid part goes to the Share Forfeiture Account.', 'Thought share capital is debited with the amount received only.', 'The shares carried their called-up value in share capital, and that whole value is cancelled.'),
  (s) => item(`The amount forfeited on ${s.holder}’s shares is credited to the Profit and Loss Account as income of the year.`, false, 'The forfeited amount is credited to the Share Forfeiture Account; any gain left after re-issue is a capital profit transferred to Capital Reserve, never revenue income.', 'Treated money kept from a defaulting shareholder as trading income.', 'It arises from dealings in share capital, so it is capital in nature.'),
  (s) => item(`If the premium on ${s.holder}’s shares was due but never received, ${s.company} debits the Securities Premium Account with it when the shares are forfeited.`, true, 'The unpaid premium was credited to the Securities Premium Account when allotment fell due; since it will never be received, it is reversed on forfeiture.', 'Thought the Securities Premium Account is never touched on forfeiture.', 'Premium credited but never received must be reversed, or the account would hold money the company never got.'),
  (s) => item(`Until ${s.company} re-issues forfeited shares, the balance of the Share Forfeiture Account on them is added to paid-up capital in the share capital note.`, true, 'The amount received on forfeited shares not yet re-issued is shown in the share capital note, added to paid-up capital.', 'Thought the forfeiture balance is shown as a reserve.', 'It becomes capital reserve only after the shares are re-issued.'),
  (s) => item(`After forfeiture, ${s.company} must refund the money ${s.holder} had already paid on the shares.`, false, 'Forfeiture is a penalty for non-payment: the member loses the shares and the money already paid on them.', 'Thought forfeiture works like a cancelled application.', 'A rejected application is refunded; forfeited money is kept.'),
];

export const tfForfeitureTemplate = tfTemplate({
  id: 'A20.tf-forfeiture',
  conceptId: 'c6',
  difficulty: 'medium',
  items: forfeitItems,
  hints: ['What was called up, what was received, and what was not?', 'Was the premium ever received?'],
  judge: byRules([
    [/premium had already been received, the Securities Premium Account is debited/, false],
    [/debits share capital with the amount called up/, true],
    [/credited to the Profit and Loss Account as income/, false],
    [/was due but never received/, true],
    [/balance of the Share Forfeiture Account on them is added to paid-up capital/, true],
    [/must refund the money/, false],
  ]),
});

// ---------------------------------------------------------------- tf: features of a company (c1)

const featureItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`${s.company} can sue and be sued in its own name, separately from its members.`, true, 'A company is a separate legal entity, distinct from its members, so it can own property, make contracts and sue or be sued in its own name.', 'Thought legal action must name the members.', 'The company itself is the legal person.'),
  (s) => item(`If ${s.holder}, a member of ${s.company}, dies, the company comes to an end.`, false, 'A company has perpetual succession: members may change or die, but the company continues until it is wound up.', 'Treated the company like a partnership firm.', 'The company’s existence does not depend on any member.'),
  (s) => item(`${s.company} is a company limited by shares, so ${s.holder} can be made to contribute to its debts only up to any amount unpaid on the shares held.`, true, 'In a company limited by shares, a member’s liability is limited to the amount, if any, unpaid on the shares held.', 'Thought members are personally liable for all the company’s debts.', 'Limited liability caps what a member can lose at the unpaid amount on the shares.'),
  () => item('A private company may invite the public to subscribe for its shares.', false, 'A private company’s articles prohibit any invitation to the public to subscribe for its securities; a public company may make such an invitation.', 'Confused a private company with a public company.', 'Inviting the public to subscribe is what a private company may not do.'),
  () => item('A one person company has a single member.', true, 'A one person company is a company with only one person as its member.', 'Thought every company needs several members.', 'The law allows a company with a single member: the one person company.'),
  (s) => item(`${s.holder} owns shares in ${s.company}, so ${s.holder} owns part of the company’s factory and may use it personally.`, false, 'The company, as a separate legal entity, owns its property; a shareholder owns shares, not the company’s assets.', 'Confused owning shares with owning the company’s assets.', 'The property belongs to the company, not to its members.'),
];

export const tfFeaturesTemplate = tfTemplate({
  id: 'A20.tf-company-features',
  conceptId: 'c1',
  difficulty: 'easy',
  items: featureItems,
  hints: ['Is the company a person separate from its members?', 'What does limited liability limit?'],
  judge: byRules([
    [/sue and be sued in its own name/, true],
    [/dies, the company comes to an end/, false],
    [/only up to any amount unpaid on the shares held/, true],
    [/private company may invite the public/, false],
    [/one person company has a single member/, true],
    [/owns part of the company’s factory/, false],
  ]),
});

// ---------------------------------------------------------------- tf: share capital (c2)

const capitalItems: ((s: Scene) => TfItem)[] = [
  () => item('Authorised capital is the maximum share capital a company may issue under its memorandum of association.', true, 'Authorised (nominal) capital is the ceiling on share capital fixed by the memorandum; the company cannot issue more without raising it.', 'Confused authorised capital with issued capital.', 'Issued capital is the part of the authorised capital actually offered.'),
  (s) => item(`The authorised capital of ${s.company} is added in the total of its balance sheet.`, false, 'Authorised capital is shown in the share capital note for information only; the balance-sheet total includes only paid-up capital.', 'Thought every capital figure in the note is added up.', 'Shares not issued bring no money in, so they are not a source of funds.'),
  () => item('Subscribed capital can be more than issued capital.', false, 'Subscribed capital is the part of issued capital taken up by the public, so it can equal issued capital but never exceed it.', 'Confused applications received with shares subscribed.', 'Extra applications are refunded or adjusted; no more shares are subscribed than were issued.'),
  () => item('Reserve capital is the part of uncalled capital that a company has resolved, by special resolution, to call up only on its winding up.', true, 'Reserve capital cannot be called up while the company is a going concern; it is available only on winding up.', 'Confused reserve capital with a capital reserve.', 'A capital reserve is a reserve of capital profits; reserve capital is uncalled share capital.'),
  () => item('Preference shareholders have a preferential right, over equity shareholders, to dividend and to repayment of capital on winding up.', true, 'Preference shares carry a preferential right to a dividend and to the return of capital on winding up, before equity shareholders are paid.', 'Thought preference shares have priority only for dividend.', 'Both rights, dividend and return of capital, are preferential.'),
  () => item('Paid-up capital can never be less than called-up capital.', false, 'Paid-up capital is called-up capital less calls unpaid, so it is less than called-up capital whenever any call is in arrears.', 'Assumed every call is always paid.', 'Calls in arrears make paid-up capital smaller than called-up capital.'),
];

export const tfShareCapitalTemplate = tfTemplate({
  id: 'A20.tf-share-capital',
  conceptId: 'c2',
  difficulty: 'easy',
  items: capitalItems,
  hints: ['Order the kinds of capital from the largest to the smallest.', 'Which figures bring money into the business?'],
  judge: byRules([
    [/maximum share capital a company may issue/, true],
    [/authorised capital of .* is added in the total/, false],
    [/Subscribed capital can be more than issued capital/, false],
    [/Reserve capital is the part of uncalled capital/, true],
    [/Preference shareholders have a preferential right/, true],
    [/Paid-up capital can never be less/, false],
  ]),
});

// ---------------------------------------------------------------- tf: presentation (c9)

const presentationItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`${s.company} shows calls received in advance under Other Current Liabilities in its balance sheet.`, true, 'Calls in advance are owed to shareholders until the call is made, so they are shown under Other Current Liabilities, not in share capital.', 'Thought calls in advance are part of share capital.', 'Money becomes share capital only when it is called.'),
  (s) => item(`${s.company} shows its Securities Premium Account as part of share capital.`, false, 'The Securities Premium Account is shown under Reserves and Surplus; share capital shows face value only.', 'Added the premium to share capital.', 'Share capital is always at face value.'),
  (s) => item(`The capital reserve ${s.company} made on the re-issue of forfeited shares is shown under Reserves and Surplus.`, true, 'Capital reserve is a reserve of capital profit and appears under Reserves and Surplus.', 'Thought it stays in the share capital note.', 'Only the forfeiture balance on shares not yet re-issued is shown in the share capital note.'),
  (s) => item(`${s.company} shows calls in arrears as a current asset, under trade receivables, in its balance sheet.`, false, 'Calls in arrears are deducted from called-up capital in the share capital note; they are not trade receivables.', 'Treated an unpaid call like money owed by a customer.', 'Trade receivables arise from sales; calls in arrears reduce paid-up capital.'),
  (s) => item(`In the share capital note of ${s.company}, calls unpaid are deducted from subscribed and called-up capital.`, true, 'Paid-up capital is shown as subscribed and called-up capital less calls unpaid.', 'Thought calls unpaid are added.', 'Money not received cannot be part of paid-up capital.'),
  (s) => item(`Shares ${s.company} issued to a vendor in payment for an asset are shown in the share capital note simply as shares issued for cash.`, false, 'Schedule III requires shares allotted as fully paid without payment being received in cash to be disclosed separately in the share capital note.', 'Thought the way shares are paid for need not be disclosed.', 'Readers are told how many shares were issued for a consideration other than cash.'),
];

export const tfPresentationTemplate = tfTemplate({
  id: 'A20.tf-presentation',
  conceptId: 'c9',
  difficulty: 'medium',
  items: presentationItems,
  conventions: [SCHEDULE_III],
  hints: ['Is the item share capital, a reserve, or an amount owed?', 'Which figures go in the share capital note?'],
  judge: byRules([
    [/calls received in advance under Other Current Liabilities/, true],
    [/Securities Premium Account as part of share capital/, false],
    [/re-issue of forfeited shares is shown under Reserves and Surplus/, true],
    [/calls in arrears as a current asset/, false],
    [/calls unpaid are deducted/, true],
    [/simply as shares issued for cash/, false],
  ]),
});

// ---------------------------------------------------------------- tf: issue at par and at a premium (c3)

const premiumItems: ((s: Scene) => TfItem)[] = [
  (s) => item(`When ${s.company} issues shares at a premium, the premium is credited to the Securities Premium Account, not to share capital.`, true, 'Share capital is credited with face value only; the premium is credited to the Securities Premium Account.', 'Thought share capital records the issue price.', 'Share capital always stands at face value.'),
  (s) => item(`${s.company} may use its Securities Premium Account to pay a dividend to its shareholders.`, false, 'Section 52 of the Companies Act, 2013 lists the only purposes for which securities premium may be used, and paying a dividend is not one of them.', 'Treated securities premium as a free reserve.', 'Securities premium is capital in nature and its uses are restricted by law.'),
  () => item('A company may issue its ordinary equity shares to the public at a price below their face value.', false, 'Section 53 of the Companies Act, 2013 forbids a company to issue shares at a discount and makes such an issue void; its narrow exceptions, sweat equity shares and shares issued to creditors when debt is converted under a statutory resolution plan, do not cover an issue to the public.', 'Thought shares can be priced freely, below face value too.', 'An issue of shares to the public below face value is void under the Act.'),
  (s) => item(`Share capital of ${s.company} is credited only with the face value of the shares issued, whatever the issue price.`, true, 'Whatever the issue price, share capital is credited with face value and any excess goes to the Securities Premium Account.', 'Thought a higher issue price raises share capital.', 'Share capital is a count of shares at face value.'),
  () => item('Securities premium is a revenue profit that may be credited to the Profit and Loss Account.', false, 'Securities premium is a capital receipt, kept in the Securities Premium Account and used only for the purposes the Act allows.', 'Treated premium as income from trading.', 'It comes from shareholders paying more than face value, not from the business’s operations.'),
  (s) => item(`${s.company} may use its Securities Premium Account to issue unissued shares to its members as fully paid bonus shares.`, true, 'Issuing fully paid bonus shares is one of the purposes Section 52 allows for securities premium.', 'Thought securities premium can never be used.', 'Its uses are restricted, not forbidden; fully paid bonus shares are a permitted use.'),
];

export const tfIssuePremiumTemplate = tfTemplate({
  id: 'A20.tf-issue-premium',
  conceptId: 'c3',
  difficulty: 'easy',
  version: 2,
  items: premiumItems,
  conventions: ['The company prepares its accounts under the Accounting Standards, not Ind AS.'],
  hints: ['What does share capital record: face value or issue price?', 'Is securities premium a free reserve?'],
  judge: byRules([
    [/premium is credited to the Securities Premium Account, not to share capital/, true],
    [/Securities Premium Account to pay a dividend/, false],
    [/at a price below their face value/, false],
    [/credited only with the face value/, true],
    [/revenue profit that may be credited/, false],
    [/as fully paid bonus shares/, true],
  ]),
});

// ---------------------------------------------------------------- mcq helpers

function mcqMeta(id: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return meta(id, conceptId, 'mcq', difficulty, 1, version);
}

// ---------------------------------------------------------------- mcq: pro-rata allotment (c5)

/** Applied : allotted; 2:1 is left out because its shares allotted and not allotted are equal. */
const RATIOS: [number, number][] = [[3, 2], [4, 3], [5, 4], [5, 3], [3, 1], [5, 2]];

export const mcqProrataSharesTemplate: Template<McqQuestion> = {
  ...mcqMeta('A20.mcq-prorata-shares', 'c5', 'easy'),
  generate(rng) {
    const company = pickCompany(rng);
    const [x] = pickHolders(rng);
    const [num, den] = rng.pick(RATIOS);
    const w = rng.int(10, 60) * 1000;
    const n = den * w;
    const m = num * w;
    const v = rng.int(1, 20) * 10;
    const applied = num * den * v;
    const allotted = den * den * v;
    const correct = shares(allotted);
    return mcqBody(rng, {
      prompt: rich(`${company} offered ${grouped(n)} equity shares and received applications for ${grouped(m)} shares. It allotted shares pro rata to every applicant. ${x} applied for ${shares(applied)}. How many shares was ${x} allotted?`),
      conventions: ['No application was rejected.'],
      hints: ['Pro rata means in the ratio of shares offered to shares applied for.', `Shares allotted = shares applied for × ${grouped(n)} ÷ ${grouped(m)}.`],
      working: [{ title: 'Shares allotted', text: `${grouped(applied)} × ${grouped(n)} ÷ ${grouped(m)} = ${grouped(allotted)}` }],
      explanation: `Every applicant gets ${den} shares for every ${num} applied for, so ${x} gets ${shares(allotted)}.`,
      correct,
      errors: [
        err(shares((applied * num) / den), 'Inverted the ratio.', 'Shares were over-subscribed, so each applicant gets fewer shares than applied for, not more.', true),
        err(shares(applied), 'Allotted every share applied for.', 'The issue was over-subscribed, so applicants get only part of what they applied for.'),
        err(shares(applied - allotted), 'Gave the shares not allotted.', `Those ${grouped(applied - allotted)} shares are the ones ${x} does not get.`),
      ],
    });
  },
  verify(q) {
    const text = q.prompt.text;
    const n = readAmount(/offered ([\d,]+) equity/.exec(text)?.[1]);
    const m = readAmount(/applications for ([\d,]+) shares/.exec(text)?.[1]);
    const applied = readAmount(/applied for ([\d,]+) shares/.exec(text)?.[1]);
    return answerText(q) === shares((applied * n) / m);
  },
};

// ---------------------------------------------------------------- mcq: kinds of company (c1)

interface Kind {
  name: string;
  /** What the term means, for the why of a wrong pick. */
  means: string;
  describe: (co: string) => string;
  /** The look-alike most often chosen instead. */
  key: string;
  keyWhy: string;
  /** Other wrong picks that the description clearly rules out. */
  others: string[];
}

const MEANS: Record<string, string> = {
  'One person company': 'a company with only one person as its member',
  'Private company': 'a company whose articles restrict the transfer of its shares and prohibit any invitation to the public to subscribe for its securities',
  'Public company': 'a company that is not a private company',
  'Company limited by shares': 'a company whose members are liable only for any amount unpaid on their shares',
  'Company limited by guarantee': 'a company whose members undertake to contribute a fixed amount to its assets if it is wound up',
  'Unlimited company': 'a company whose members have no limit on their liability',
  'Holding company': 'a company that controls another company, for example by controlling the composition of its board',
  'Subsidiary company': 'a company controlled by another company',
};

const KINDS: Kind[] = [
  { name: 'One person company', means: MEANS['One person company'] as string, describe: (co) => `${co} has only one person as its member.`, key: 'Private company', keyWhy: 'A one person company is a special kind of company with a single member; the description names exactly that feature.', others: ['Public company', 'Holding company', 'Unlimited company'] },
  { name: 'Private company', means: MEANS['Private company'] as string, describe: (co) => `${co} has several members. Its articles restrict the transfer of its shares and prohibit any invitation to the public to subscribe for its securities.`, key: 'Public company', keyWhy: 'A public company may invite the public to subscribe and its shares are freely transferable; these articles forbid both.', others: ['One person company', 'Subsidiary company', 'Company limited by guarantee'] },
  { name: 'Public company', means: MEANS['Public company'] as string, describe: (co) => `${co} is not a private company: it may invite the public to subscribe for its securities, and its shares are freely transferable.`, key: 'Private company', keyWhy: 'A private company restricts share transfers and may not invite the public to subscribe.', others: ['One person company', 'Subsidiary company', 'Unlimited company'] },
  { name: 'Company limited by guarantee', means: MEANS['Company limited by guarantee'] as string, describe: (co) => `Each member of ${co} has undertaken to contribute a fixed amount to its assets if it is wound up, and is liable for no more than that amount.`, key: 'Company limited by shares', keyWhy: 'In a company limited by shares, liability is the amount unpaid on shares; here it is a sum promised for winding up.', others: ['Unlimited company', 'One person company', 'Holding company'] },
  { name: 'Unlimited company', means: MEANS['Unlimited company'] as string, describe: (co) => `The members of ${co} have no limit on their liability for its debts.`, key: 'Company limited by guarantee', keyWhy: 'A guarantee company limits each member’s liability to the amount guaranteed; here there is no limit at all.', others: ['Company limited by shares', 'One person company', 'Holding company'] },
  { name: 'Company limited by shares', means: MEANS['Company limited by shares'] as string, describe: (co) => `The liability of each member of ${co} is limited to the amount, if any, unpaid on the shares the member holds.`, key: 'Company limited by guarantee', keyWhy: 'A guarantee company limits liability to a sum promised for winding up, not to the amount unpaid on shares.', others: ['Unlimited company', 'One person company', 'Subsidiary company'] },
  { name: 'Holding company', means: MEANS['Holding company'] as string, describe: (co) => `${co} controls the composition of the board of directors of another company.`, key: 'Subsidiary company', keyWhy: 'The subsidiary is the company that is controlled; the company doing the controlling is the holding company.', others: ['One person company', 'Unlimited company', 'Company limited by guarantee'] },
];

/** 'A' or 'An' (capitalised when `cap`) before a kind of company. */
const article = (name: string, cap: boolean) => (/^(?!one )[aeiou]/i.test(name) ? (cap ? 'An' : 'an') : cap ? 'A' : 'a');

export const mcqCompanyTypeTemplate: Template<McqQuestion> = {
  ...mcqMeta('A20.mcq-company-type', 'c1', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const k = rng.pick(KINDS);
    const errors: CommonError<string>[] = [
      err(k.key, `Chose ${k.key.toLowerCase()}.`, k.keyWhy, true),
      ...k.others.map((o) => err(o, `Chose ${o.toLowerCase()}.`, `${article(o, true)} ${o.toLowerCase()} is ${MEANS[o] ?? ''}; the description does not say that.`)),
    ];
    return mcqBody(rng, {
      prompt: rich(`${k.describe(company)} Which kind of company does this description define?`),
      conventions: [],
      hints: ['Find the one feature the description is built around.', 'Is it about membership, about liability, or about control of another company?'],
      working: [{ title: 'Match the feature', text: `${article(k.name, true)} ${k.name.toLowerCase()} is ${k.means}.` }],
      explanation: `${k.name}: ${k.means}.`,
      correct: k.name,
      errors,
    });
  },
  verify(q) {
    const text = q.prompt.text;
    const fits = KINDS.filter((x) => {
      const [pre = '', post = ''] = x.describe('\u0001').split('\u0001');
      return text.startsWith(pre) && text.includes(post);
    });
    return fits.length === 1 && answerText(q) === fits[0]?.name;
  },
};

// ---------------------------------------------------------------- mcq: kinds of share capital (c2)

type Target = 'subscribed' | 'called-up' | 'paid-up';

export const mcqCapitalAmountTemplate: Template<McqQuestion> = {
  ...mcqMeta('A20.mcq-capital-amount', 'c2', 'easy'),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng, { premium: 'none', calls: 2 });
    const face = t.face;
    const unit = face === 10 ? 10000 : 1000;
    const a = unit * rng.int(30, 60);
    const i = unit * rng.int(15, 29);
    const s = i - unit * rng.int(1, 5);
    const called = face - (t.calls[1] ?? 0);
    const k = (face === 10 ? 100 : 20) * rng.int(1, 30);
    const u = t.calls[0] ?? 0;
    const target: Target = rng.pick(['subscribed', 'called-up', 'paid-up'] as const);
    const value = { subscribed: s * face, 'called-up': s * called, 'paid-up': s * called - k * u }[target];
    const pool: CommonError<string>[] = [];
    const add = (v: number, mistake: string, why: string, key?: true) => pool.push(err(rupees(v), mistake, why, key));
    if (target === 'subscribed') {
      add(i * face, 'Gave the issued capital.', 'Subscribed capital is the part of the issued capital that the public took up.', true);
      add(a * face, 'Gave the authorised capital.', 'Authorised capital is only the ceiling on what may be issued.');
      add(s * called, 'Gave the called-up capital.', 'Subscribed capital counts subscribed shares at full face value.');
    } else if (target === 'called-up') {
      add(s * face, 'Took the full face value as called up.', `Only ${rupees(called)} a share has been called so far.`, true);
      add(s * called - k * u, 'Deducted the calls unpaid.', 'Calls unpaid reduce paid-up capital, not called-up capital.');
      add(i * called, 'Used the issued shares instead of the subscribed shares.', 'Only subscribed shares can be called.');
    } else {
      add(s * called, 'Did not deduct calls unpaid.', 'Paid-up capital is called-up capital less what members have not paid.', true);
      add(s * face - k * u, 'Used the full face value instead of the amount called up.', `Only ${rupees(called)} a share has been called so far.`);
      add(i * called - k * u, 'Used the issued shares instead of the subscribed shares.', 'Only subscribed shares are called up and paid.');
    }
    add(a * face, 'Gave the authorised capital.', 'Authorised capital is only the ceiling on what may be issued.');
    return mcqBody(rng, {
      prompt: rich(`From the details below, what is the ${target} capital of ${company}?`, [
        factsTable([
          ['Authorised equity shares', grouped(a)],
          ['Equity shares issued', grouped(i)],
          ['Equity shares subscribed', grouped(s)],
          ['Face value per share', rupees(face)],
          ['Amount called up per share', rupees(called)],
          ['Shares on which the latest call is unpaid', grouped(k)],
          ['Unpaid call per share on those shares', rupees(u)],
        ]),
      ]),
      conventions: ['No shares have been forfeited.'],
      hints: ['Authorised, issued, subscribed, called-up and paid-up capital each narrow the one before.', 'Paid-up capital is called-up capital less calls unpaid.'],
      working: [
        {
          title: `${target.charAt(0).toUpperCase()}${target.slice(1)} capital`,
          text:
            target === 'subscribed'
              ? `${grouped(s)} × ${rupees(face)} = ${rupees(value)}`
              : target === 'called-up'
                ? `${grouped(s)} × ${rupees(called)} = ${rupees(value)}`
                : `${grouped(s)} × ${rupees(called)} - ${grouped(k)} × ${rupees(u)} = ${rupees(value)}`,
        },
      ],
      explanation: `The ${target} capital is ${rupees(value)}.`,
      correct: rupees(value),
      errors: pool,
    });
  },
  verify(q) {
    const f = q.prompt.tables?.[0];
    const target = /what is the (subscribed|called-up|paid-up) capital/.exec(q.prompt.text)?.[1];
    const s = factOf(f, 'Equity shares subscribed');
    const face = factOf(f, 'Face value');
    const called = factOf(f, 'Amount called up');
    const unpaid = factOf(f, 'Shares on which') * factOf(f, 'Unpaid call');
    const want = target === 'subscribed' ? s * face : target === 'called-up' ? s * called : target === 'paid-up' ? s * called - unpaid : NaN;
    return answerText(q) === rupees(want);
  },
};

// ---------------------------------------------------------------- mcq: where an item is shown (c9)

const PLACES = {
  ocl: 'Under Other Current Liabilities',
  rs: 'Under Reserves and Surplus',
  less: 'Deducted from called-up capital in the share capital note',
  add: 'Added to paid-up capital in the share capital note',
  tr: 'Under Trade Receivables in current assets',
  inc: 'As other income in the Statement of Profit and Loss',
} as const;

const ITEMS: { label: string; place: keyof typeof PLACES; key: keyof typeof PLACES; keyWhy: string }[] = [
  { label: 'Calls received in advance', place: 'ocl', key: 'add', keyWhy: 'Money received for a call not yet made is not share capital; it is owed to the shareholder until the call.' },
  { label: 'Securities premium', place: 'rs', key: 'add', keyWhy: 'Share capital is shown at face value; premium is a reserve.' },
  { label: 'Capital reserve on the re-issue of forfeited shares', place: 'rs', key: 'inc', keyWhy: 'The gain on re-issue is a capital profit, so it never passes through the Statement of Profit and Loss.' },
  { label: 'Calls in arrears', place: 'less', key: 'tr', keyWhy: 'Trade receivables arise from sales; unpaid calls reduce paid-up capital.' },
  { label: 'Share Forfeiture Account balance on shares not yet re-issued', place: 'add', key: 'rs', keyWhy: 'It becomes a reserve only after the shares are re-issued; until then it is shown with share capital.' },
];

const PLACE_WHY: Record<keyof typeof PLACES, string> = {
  ocl: 'Other Current Liabilities holds amounts owed, such as calls in advance.',
  rs: 'Reserves and Surplus holds reserves such as securities premium and capital reserve.',
  less: 'Only calls unpaid are deducted from called-up capital.',
  add: 'Only the forfeited amount on shares not yet re-issued is added to paid-up capital.',
  tr: 'Trade receivables are amounts owed by customers for sales.',
  inc: 'Other income is revenue income; none of these share-capital items is revenue.',
};

export const mcqWhereShownTemplate: Template<McqQuestion> = {
  ...mcqMeta('A20.mcq-where-shown', 'c9', 'medium'),
  generate(rng) {
    const company = pickCompany(rng);
    const it = rng.pick(ITEMS);
    const amount = 1000 * rng.int(20, 900);
    const errors = (Object.keys(PLACES) as (keyof typeof PLACES)[])
      .filter((p) => p !== it.place)
      .map((p) => (p === it.key ? err(PLACES[p], `Chose: ${PLACES[p].toLowerCase()}.`, it.keyWhy, true) : err(PLACES[p], `Chose: ${PLACES[p].toLowerCase()}.`, PLACE_WHY[p])));
    return mcqBody(rng, {
      prompt: rich(`Where does ${company} show the following item in its financial statements?\n\n${it.label}: ${rupees(amount)}`),
      conventions: [SCHEDULE_III],
      hints: ['Is the item share capital, a reserve, an amount owed, or a reduction of capital?', 'Has the money been earned, received early, or not received at all?'],
      working: [{ title: 'Classify the item', text: `${it.label}: ${PLACES[it.place].toLowerCase()}.` }],
      explanation: `${it.label} is shown ${PLACES[it.place].charAt(0).toLowerCase()}${PLACES[it.place].slice(1)}.`,
      correct: PLACES[it.place],
      errors,
    });
  },
  verify(q) {
    const label = /\n\n(.+): ₹/.exec(q.prompt.text)?.[1];
    const it = ITEMS.find((x) => x.label === label);
    return it !== undefined && answerText(q) === PLACES[it.place];
  },
};

// ---------------------------------------------------------------- mcq: uses of securities premium (c3)

const PERMITTED: { text: string; why: string }[] = [
  { text: 'Issuing unissued shares to members as fully paid bonus shares', why: 'Section 52 allows securities premium to be used to issue fully paid bonus shares.' },
  { text: 'Writing off the preliminary expenses of the company', why: 'Section 52 allows securities premium to be used to write off preliminary expenses.' },
  { text: 'Writing off the expenses of, or commission paid on, an issue of shares', why: 'Section 52 allows securities premium to be used to write off the expenses of an issue of securities.' },
  { text: 'Providing for the premium payable on redemption of preference shares or debentures', why: 'Section 52 allows securities premium to provide for premium payable on redemption.' },
  { text: 'Buying back its own shares', why: 'Section 52 allows securities premium to be used for a buy-back of the company’s own shares.' },
];

const NOT_PERMITTED: { text: string; why: string }[] = [
  { text: 'Paying a dividend to equity shareholders', why: 'Dividend is paid out of profits; securities premium is not a profit and may not be distributed as dividend.' },
  { text: 'Writing off a trading loss shown in the Statement of Profit and Loss', why: 'Section 52 does not allow securities premium to absorb trading losses.' },
  { text: 'Paying salaries and other running expenses', why: 'Running expenses are charged to the Statement of Profit and Loss; securities premium may not meet them.' },
  { text: 'Transferring an amount to General Reserve', why: 'Securities premium may be applied only for the purposes listed in Section 52; a transfer to a free reserve is not one of them.' },
];

export const mcqPremiumUseTemplate: Template<McqQuestion> = {
  ...mcqMeta('A20.mcq-premium-use', 'c3', 'medium'),
  generate(rng) {
    const company = pickCompany(rng);
    const askPermitted = rng.bool();
    const right = rng.pick(askPermitted ? PERMITTED : NOT_PERMITTED);
    const wrongPool = askPermitted ? NOT_PERMITTED : PERMITTED.filter((x) => x !== right);
    const keyText = askPermitted ? 'Paying a dividend to equity shareholders' : 'Writing off the preliminary expenses of the company';
    const errors = wrongPool.map((w) =>
      w.text === keyText
        ? err(w.text, askPermitted ? 'Treated securities premium as a profit that can be paid out.' : 'Thought preliminary expenses must always go through the Statement of Profit and Loss.', w.why, true)
        : err(w.text, askPermitted ? 'Chose a use the Act does not allow.' : 'Chose a use the Act allows.', w.why),
    );
    return mcqBody(rng, {
      prompt: rich(
        askPermitted
          ? `${company} has a credit balance in its Securities Premium Account. For which of these purposes may it use that balance?`
          : `${company} has a credit balance in its Securities Premium Account. For which of these purposes may it NOT use that balance?`,
      ),
      conventions: ['The company prepares its accounts under the Accounting Standards, not Ind AS.'],
      hints: ['Section 52 of the Companies Act, 2013 lists the only permitted uses.', 'Securities premium is capital in nature: it cannot be paid out as profit or meet running costs.'],
      working: [{ title: 'Check against Section 52', text: `${right.text}: ${right.why}` }],
      explanation: right.why,
      correct: right.text,
      errors,
    });
  },
  verify(q) {
    const notAsked = /may it NOT use/.test(q.prompt.text);
    const ans = answerText(q);
    const allowed = PERMITTED.some((x) => x.text === ans);
    const barred = NOT_PERMITTED.some((x) => x.text === ans);
    const others = q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
    return notAsked
      ? barred && others.every((o) => PERMITTED.some((x) => x.text === o))
      : allowed && others.every((o) => NOT_PERMITTED.some((x) => x.text === o));
  },
};

// ---------------------------------------------------------------- long answers

type LongBody = Omit<LongQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

function longTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; version?: number; prompts: ((co: string) => string)[]; steps: string[]; checks: RegExp[]; hints: string[]; working: string; explanation: string }): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length, p.version ?? 1),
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

export const longFeaturesTemplate = longTemplate({
  id: 'A20.long-company-features',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (co) => `The promoters of ${co} are deciding whether to run their business as a partnership or as a company. Explain five features of a company that set it apart.`,
    (co) => `Explain five main features of a company, using ${co} as your example.`,
    (co) => `A new investor in ${co} asks what makes a company different from a sole trader or a firm. Explain five features of a company.`,
  ],
  steps: [
    'Separate legal entity: the company is a person in law, distinct from its members; it owns its property, makes contracts and can sue and be sued in its own name.',
    'Perpetual succession: the company continues whatever happens to its members, through death, insolvency or transfer of shares, until it is wound up under the law.',
    'Limited liability: in a company limited by shares, a member is liable only for any amount unpaid on the shares held, not for the company’s debts beyond that.',
    'Transferability of shares: shares are movable property; in a public company they are freely transferable, while a private company restricts transfer through its articles.',
    'Separation of ownership and management: the members own the company, but it is managed by a board of directors elected by them.',
  ],
  checks: [/^Separate legal entity: .*sue and be sued/, /^Perpetual succession: .*wound up/, /^Limited liability: .*unpaid/, /^Transferability of shares: .*private company restricts/, /^Separation of ownership and management: .*board of directors/],
  hints: ['Think about who owns the property, what happens when a member dies, and how much a member can lose.', 'Then think about selling shares and who runs the company.'],
  working: 'Name each feature, then say in a line what it means in practice.',
  explanation: 'A company is a separate legal person with perpetual succession and limited liability, its shares can be transferred, and it is run by directors on behalf of its members.',
});

export const longEquityPreferenceTemplate = longTemplate({
  id: 'A20.long-equity-vs-preference',
  conceptId: 'c2',
  difficulty: 'easy',
  version: 2,
  prompts: [
    (co) => `${co} plans to raise capital by issuing both equity and preference shares. Distinguish between equity shares and preference shares.`,
    (co) => `${co} has issued both equity shares and preference shares. Explain four differences between them.`,
    (co) => `An investor in ${co} is choosing between its equity shares and its preference shares. Distinguish between the two.`,
  ],
  steps: [
    'Dividend: preference shareholders are paid their dividend before any dividend is paid to equity shareholders.',
    'Return of capital: on winding up, preference capital is repaid before equity capital; equity shareholders take whatever is left after everyone else.',
    'Rate of dividend: preference shares carry a fixed rate of dividend, while the equity dividend varies with profits and the board’s decision.',
    'Voting rights: equity shareholders vote on every resolution, while preference shareholders normally vote only on resolutions that directly affect their rights, unless their dividend has remained unpaid for the period the Act lays down.',
  ],
  checks: [/^Dividend: .*before/, /^Return of capital: .*winding up/, /^Rate of dividend: .*fixed rate/, /^Voting rights: .*directly affect/],
  hints: ['Compare the two kinds of share on dividend, on winding up, and on voting.', 'Which one carries a fixed rate?'],
  working: 'Give one difference under each head: dividend, return of capital, rate of dividend and voting rights.',
  explanation: 'Preference shares come first for dividend and for return of capital and carry a fixed dividend, but have limited voting rights; equity shares carry the residual risk and full voting rights.',
});

export const theoryTemplates: Template[] = [
  tfCallsTemplate,
  tfForfeitureTemplate,
  tfFeaturesTemplate,
  tfShareCapitalTemplate,
  tfPresentationTemplate,
  tfIssuePremiumTemplate,
  mcqProrataSharesTemplate,
  mcqCompanyTypeTemplate,
  mcqCapitalAmountTemplate,
  mcqWhereShownTemplate,
  mcqPremiumUseTemplate,
  longFeaturesTemplate,
  longEquityPreferenceTemplate,
];
