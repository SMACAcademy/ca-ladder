/**
 * L19 nature of a company: the features of a company (c1) and the lifting of the corporate veil (c2).
 * Multiple-choice and true/false templates drawn from banks; see L19.shared.ts for how verify works.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { bankMcq, bankTf, err, lowerFirst, type McqScenario, type TfEntry } from './L19.shared';

// ---------------------------------------------------------------- c1: features of a company

const SLE = 'Separate legal entity';
const PERPETUAL = 'Perpetual succession';
const LIMITED = 'Limited liability';
const PROPERTY = 'Separate property';
const TRANSFER = 'Transferability of shares';
const SUE = 'Capacity to sue and be sued in its own name';

/** Why a feature that was chosen does not fit, said once per feature. */
const NOT_THIS: Record<string, string> = {
  [SLE]: 'Nothing here turns on the company being a person apart from a member; the point is narrower.',
  [PERPETUAL]: 'Perpetual succession is about the company outliving changes in its members; no member has died or left here.',
  [LIMITED]: 'Limited liability is about how much a member must pay towards the company’s debts; no debt of the company is being claimed from a member.',
  [PROPERTY]: 'Separate property is about who owns the company’s assets; no asset is in question here.',
  [TRANSFER]: 'Transferability is about a member selling shares; no one is selling shares here.',
  [SUE]: 'Capacity to sue is about legal proceedings in the company’s name; no suit is involved here.',
};

const slip = (feature: string, key?: true) => err(feature, `Chose ${feature.toLowerCase()}.`, NOT_THIS[feature] ?? '', key);

const FEATURE_SCENARIOS: McqScenario[] = [
  {
    id: 'perpetual',
    text: 'All the members of {co} Limited died together in an accident. The company did not come to an end; it carries on its business and will exist until it is wound up under the law.',
    answer: PERPETUAL,
    wrong: [slip(LIMITED), slip(PROPERTY, true), slip(TRANSFER)],
    rule: 'A company is created by law and comes to an end only through the process of law, so the death or change of its members does not affect its existence.',
  },
  {
    id: 'limited',
    text: '{co} Limited, a company limited by shares, is being wound up and cannot pay all its creditors. {p} holds fully paid shares in it. The creditors cannot ask {p} to pay anything towards the company’s debts.',
    answer: LIMITED,
    wrong: [slip(PERPETUAL), slip(PROPERTY, true), slip(SUE)],
    rule: 'In a company limited by shares, a member’s liability is limited to the amount, if any, unpaid on the shares held; on fully paid shares nothing more is due.',
  },
  {
    id: 'property',
    text: '{p} holds almost all the shares of {co} Private Limited. When the company’s warehouse burnt down, {p} claimed that the warehouse was {p}’s own property. The claim fails, because the warehouse belongs to the company.',
    answer: PROPERTY,
    wrong: [slip(LIMITED, true), slip(PERPETUAL), slip(TRANSFER)],
    rule: 'The property of a company belongs to the company itself; no member, however large the holding, owns it or has an insurable interest in it.',
  },
  {
    id: 'transfer',
    text: '{p}, a member of {co} Limited, a listed public company, sold all of {p}’s shares through a recognised stock exchange without asking the other members or the directors.',
    answer: TRANSFER,
    wrong: [slip(PROPERTY, true), slip(SUE), slip(LIMITED)],
    rule: 'The shares of a public company are freely transferable, subject to the Act; a member can leave by selling the shares while the company continues unaffected.',
  },
  {
    id: 'sue',
    text: 'A supplier failed to deliver goods ordered by {co} Private Limited. The company filed a suit in its own name against the supplier; its members were not made parties to the suit.',
    answer: SUE,
    wrong: [slip(PROPERTY, true), slip(PERPETUAL), slip(LIMITED)],
    rule: 'A company is a legal person, so it can sue and be sued in its own name; its members neither sue nor are sued for its rights and obligations.',
  },
  {
    id: 'sle',
    text: '{p} holds most of the shares of {co} Private Limited and is also employed by the company as its manager on a salary. The contract of employment between {p} and the company is valid.',
    answer: SLE,
    wrong: [slip(LIMITED), slip(PERPETUAL, true), slip(TRANSFER)],
    rule: 'On incorporation a company becomes a person separate from its members, so a member can contract with the company, even as its employee.',
  },
];

/** Correct feature of each scenario, kept apart from the bank. */
const FEATURE_KEY: Record<string, string> = {
  perpetual: PERPETUAL,
  limited: LIMITED,
  property: PROPERTY,
  transfer: TRANSFER,
  sue: SUE,
  sle: SLE,
};

export const mcqFeatureTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-feature',
  version: 2,
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Which feature of a company does this situation show most directly?',
  scenarios: FEATURE_SCENARIOS,
  key: FEATURE_KEY,
  hints: ['Ask what the situation turns on: a member’s death, a debt, an asset, a sale of shares, a suit or a contract with a member.', 'Each feature answers one of those questions.'],
});

const FEATURE_STATEMENTS: TfEntry[] = [
  {
    id: 'artificial',
    text: 'A company is an artificial person created by law, with a legal existence separate from its members.',
    answer: true,
    reason: 'On incorporation a company becomes a legal person distinct from its members, with its own rights and obligations.',
    mistake: 'Treated a company as only the group of its members.',
    why: 'The law gives the company a personality of its own, apart from the persons who form it.',
  },
  {
    id: 'unlimited-member',
    text: 'A member of a company limited by shares can be made to pay the company’s debts from personal property if the company cannot pay them.',
    answer: false,
    reason: 'A member’s liability is limited to the amount, if any, unpaid on the shares held; the company’s debts are its own.',
    mistake: 'Treated the members as liable for the company’s debts.',
    why: 'Limited liability caps a member’s exposure at the unpaid amount on the shares.',
  },
  {
    id: 'no-ownership',
    text: 'Even a member who holds 99% of the shares of {co} Private Limited does not own the company’s assets.',
    answer: true,
    reason: 'The company’s property belongs to the company itself, not to its members, whatever the size of their holding.',
    mistake: 'Treated a controlling member as the owner of the company’s assets.',
    why: 'A shareholding gives rights in the company, not ownership of its property.',
  },
  {
    id: 'ends-on-death',
    text: '{co} Limited comes to an end if all its members die.',
    answer: false,
    reason: 'A company has perpetual succession: it continues despite the death or change of its members and ends only through the process of law.',
    mistake: 'Linked the life of the company to the lives of its members.',
    why: 'Shares pass to the legal heirs and the company carries on until it is wound up.',
  },
  {
    id: 'contract-member',
    text: 'A company can enter into a valid contract with one of its own members.',
    answer: true,
    reason: 'Because a company is a person separate from its members, it can contract with any of them, for example as a lender or an employee.',
    mistake: 'Thought a member contracting with the company is contracting with oneself.',
    why: 'The company and the member are two different persons in law.',
  },
  {
    id: 'citizen',
    text: 'A company, being a legal person, is a citizen of India.',
    answer: false,
    reason: 'A company is a legal person but not a citizen, so it cannot claim the rights given only to citizens.',
    mistake: 'Took legal personality to mean citizenship.',
    why: 'Legal personality lets a company hold property, contract and sue; citizenship belongs only to natural persons.',
  },
  {
    id: 'public-transfer',
    text: 'The shares of a public company are freely transferable, subject to the provisions of the Act.',
    answer: true,
    reason: 'The securities of a public company are freely transferable, so a member can sell shares without the consent of the other members.',
    mistake: 'Applied the private company restriction on transfer to a public company.',
    why: 'Only a private company’s articles restrict the right to transfer shares.',
  },
  {
    id: 'private-transfer',
    text: '{co} Private Limited must allow its members to transfer their shares freely to anyone.',
    answer: false,
    reason: 'A private company by its articles restricts the right to transfer its shares.',
    mistake: 'Applied the public company rule of free transfer to a private company.',
    why: 'The restriction on transfer is part of the very definition of a private company.',
  },
];

const FEATURE_VERDICTS: Record<string, boolean> = {
  artificial: true,
  'unlimited-member': false,
  'no-ownership': true,
  'ends-on-death': false,
  'contract-member': true,
  citizen: false,
  'public-transfer': true,
  'private-transfer': false,
};

export const tfFeaturesTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-features',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: FEATURE_STATEMENTS,
  key: FEATURE_VERDICTS,
  hints: ['Recall the features: separate legal entity, limited liability, perpetual succession, separate property, transferable shares, capacity to sue.'],
});

// ---------------------------------------------------------------- c2: lifting the corporate veil

const FRAUD = 'Prevention of fraud or improper conduct';
const REVENUE = 'Protection of revenue';
const ENEMY = 'Determination of the enemy character of a company';
const WELFARE = 'Avoidance of a welfare legislation';
const PROSPECTUS = 'Misstatement in a prospectus, under Sections 34 and 35';
const FRAUD_339 = 'Fraudulent conduct of business, under Section 339';

const GROUND_NOT: Record<string, string> = {
  [FRAUD]: 'No member is using the company to escape a personal promise or to cheat another person.',
  [REVENUE]: 'No tax is being avoided; the loss falls on someone other than the revenue.',
  [ENEMY]: 'There is no war and no question of trading with an enemy.',
  [WELFARE]: 'No benefit due to workers under a welfare law is being cut down.',
  [PROSPECTUS]: 'No prospectus or offer of securities is involved.',
  [FRAUD_339]: 'The company is not being wound up, and no one seeks to make its officers liable for its debts.',
};

const ground = (g: string, key?: true) => err(g, `Chose ${lowerFirst(g)}.`, GROUND_NOT[g] ?? '', key);

const VEIL_SCENARIOS: McqScenario[] = [
  {
    id: 'enemy',
    text: 'India is at war with another country. {co} Limited is registered in India, but all its shareholders and directors live in the enemy country and act under its control. A supplier asks whether trading with the company is trading with the enemy.',
    answer: ENEMY,
    wrong: [ground(REVENUE), ground(PROSPECTUS), ground(FRAUD_339, true)],
    rule: 'The courts may look behind the company to the persons who control it to decide whether it has an enemy character in time of war.',
  },
  {
    id: 'revenue',
    text: '{p} formed four investment companies and transferred {p}’s own shares to them. The companies did no business; they only received dividends and passed them back to {p} as loans, so that {p} would pay less income tax.',
    answer: REVENUE,
    wrong: [ground(ENEMY), ground(WELFARE, true), ground(PROSPECTUS)],
    rule: 'Where a company is used as a device to evade tax, the courts may disregard it and treat its income as that of the person behind it.',
  },
  {
    id: 'obligation',
    text: '{p} sold a catering business to {q} and promised not to compete with {q} in that trade. A month later {p} formed {co} Private Limited, held nearly all its shares, and started a competing catering business through the company.',
    answer: FRAUD,
    wrong: [ground(REVENUE, true), ground(ENEMY), ground(PROSPECTUS)],
    rule: 'Where a company is a sham formed to evade a legal obligation or to commit a fraud, the courts may lift the veil and treat the company’s acts as those of the person behind it.',
  },
  {
    id: 'welfare',
    text: '{co} Limited formed a new company and transferred its most profitable unit to it, only so that its own profits, on which the bonus payable to its workers is worked out, would fall.',
    answer: WELFARE,
    wrong: [ground(REVENUE, true), ground(ENEMY), ground(FRAUD_339)],
    rule: 'Where a company is formed or used to avoid a welfare law, such as the payment of bonus to workers, the courts may look behind it.',
  },
  {
    id: 'prospectus',
    text: 'The prospectus issued by {co} Limited showed past profits that were untrue. Investors who bought shares relying on it suffered a loss and claim compensation from the directors who authorised its issue.',
    answer: PROSPECTUS,
    wrong: [ground(ENEMY), ground(REVENUE), ground(WELFARE, true)],
    rule: 'The Act itself makes the persons responsible for an untrue statement in a prospectus personally liable, criminally and to pay compensation, so the company does not shield them.',
  },
  {
    id: 'fraudulent-business',
    text: 'In the winding up of {co} Limited it is found that its business was carried on to defraud its creditors. The creditors ask the Tribunal to make the directors who knowingly took part personally responsible for the company’s debts.',
    answer: FRAUD_339,
    wrong: [ground(PROSPECTUS, true), ground(ENEMY), ground(REVENUE)],
    rule: 'Where business has been carried on with intent to defraud creditors, the Tribunal may make the persons knowingly party to it personally responsible, without limit, for the company’s debts.',
  },
];

const VEIL_KEY: Record<string, string> = {
  enemy: ENEMY,
  revenue: REVENUE,
  obligation: FRAUD,
  welfare: WELFARE,
  prospectus: PROSPECTUS,
  'fraudulent-business': FRAUD_339,
};

export const mcqLiftingVeilTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-lifting-veil',
  version: 2,
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'On which ground can the corporate veil be lifted in this situation?',
  scenarios: VEIL_SCENARIOS,
  key: VEIL_KEY,
  hints: ['Ask who is harmed by hiding behind the company: the revenue, workers, a creditor, an investor, a party to a promise, or the nation in war.', 'Statutory grounds come from a section of the Act; the others are grounds the courts apply.'],
});

const VEIL_STATEMENTS: TfEntry[] = [
  {
    id: 'evade-obligation',
    text: 'The corporate veil may be lifted where a company is formed only to evade a legal obligation of the person who controls it.',
    answer: true,
    reason: 'The courts disregard a company that is a mere sham or cloak used to escape a legal obligation or to commit a fraud.',
    mistake: 'Treated separate personality as an absolute shield.',
    why: 'Separate personality is not allowed to be used for fraud or to evade the law.',
  },
  {
    id: 'never-lifted',
    text: 'Because a company is a person separate from its members, the corporate veil can never be lifted.',
    answer: false,
    reason: 'The veil is lifted both under provisions of the Act and by the courts, for example to prevent fraud, protect the revenue or find enemy character.',
    mistake: 'Treated separate personality as an absolute shield.',
    why: 'Separate personality is a general rule with recognised exceptions.',
  },
  {
    id: 'section-339',
    text: 'Where, in the winding up of {co} Limited, its business is found to have been carried on to defraud creditors, the persons knowingly party to it can be made personally liable for its debts.',
    answer: true,
    reason: 'Section 339 lets the Tribunal make such persons personally responsible, without any limit of liability, for the company’s debts.',
    mistake: 'Thought limited liability protects persons who carried on business to defraud creditors.',
    why: 'The Act lifts the veil against persons knowingly party to fraudulent conduct of business.',
  },
  {
    id: 'mere-control',
    text: 'The courts lift the corporate veil of {co} Private Limited merely because {p} holds almost all of its shares.',
    answer: false,
    reason: 'Control or ownership of nearly all the shares is not by itself a ground; the veil is lifted only for a recognised reason such as fraud or evasion of the law.',
    mistake: 'Took a controlling holding as a ground for lifting the veil.',
    why: 'A one-person-controlled company is still a separate legal entity unless it is misused.',
  },
  {
    id: 'enemy',
    text: 'The corporate veil may be lifted to find whether a company registered in India is controlled by persons who are enemies in time of war.',
    answer: true,
    reason: 'The courts may look at the persons in control of a company to decide whether it has an enemy character.',
    mistake: 'Held that a company registered in India can never be an enemy.',
    why: 'Where its controllers are enemies, a company may be treated as having an enemy character.',
  },
  {
    id: 'means-winding-up',
    text: 'Lifting the corporate veil of {co} Limited means that the company is wound up.',
    answer: false,
    reason: 'Lifting the veil means looking behind the company to the persons in control and holding them liable; the company itself continues to exist.',
    mistake: 'Confused lifting the veil with ending the company.',
    why: 'The company stays a person; the law only refuses to let it shield the persons behind it in that matter.',
  },
  {
    id: 'false-information',
    text: 'If {co} Limited was got incorporated by furnishing false or incorrect information, the Tribunal may, among other orders, direct that the liability of its members shall be unlimited.',
    answer: true,
    reason: 'Section 7(7) lets the Tribunal, among other orders, direct that the liability of the members shall be unlimited where a company was incorporated by false or incorrect information.',
    mistake: 'Thought limited liability survives incorporation by false information.',
    why: 'The Act lets the Tribunal set limited liability aside in such a case.',
  },
  {
    id: 'never-agent',
    text: 'A company can never be treated as an agent or trustee of its members.',
    answer: false,
    reason: 'Where a company is in fact acting as an agent or trustee of its members, the courts may look behind it and treat its acts as theirs.',
    mistake: 'Treated separate personality as an absolute shield.',
    why: 'An agency or trust in fact between the company and its members is a recognised ground.',
  },
];

const VEIL_VERDICTS: Record<string, boolean> = {
  'evade-obligation': true,
  'never-lifted': false,
  'section-339': true,
  'mere-control': false,
  enemy: true,
  'means-winding-up': false,
  'false-information': true,
  'never-agent': false,
};

export const tfVeilTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-veil',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: VEIL_STATEMENTS,
  key: VEIL_VERDICTS,
  hints: ['Separate personality is the rule; lifting the veil is the exception, under the Act or by the courts.', 'Ask whether the statement names a recognised ground or only control by a member.'],
});

export const natureTemplates: Template[] = [mcqFeatureTemplate, tfFeaturesTemplate, mcqLiftingVeilTemplate, tfVeilTemplate];
