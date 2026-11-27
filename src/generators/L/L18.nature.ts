/**
 * L18 nature and features of an LLP (c1) and the comparison with a partnership firm and a company (c6).
 * Bank-driven apart from the matching question, which verify works out again from its own table of
 * which form each printed feature belongs to.
 */
import type { CommonError, McqQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { ACT, MIN_PARTNERS, bankMcq, bankTf, err, mcqBody, mcqOk, meta, type Body, type McqScenario, type TfEntry } from './L18.shared';

// ---------------------------------------------------------------- c1: features

const SEPARATE = 'Separate legal entity';
const SUCCESSION = 'Perpetual succession';
const LIMITED = 'Limited liability of partners';
const AGENCY = 'A partner is the agent of the LLP, not of the other partners';

const notThis = (value: string, why: string, key?: true) => err(value, `Chose the wrong feature: ${value}.`, why, key);

const FEATURE_SCENARIOS: McqScenario[] = [
  {
    id: 'own-name',
    text: '{llp} LLP buys a warehouse in its own name. When a supplier is not paid, the supplier files a suit against {llp} LLP itself.',
    answer: SEPARATE,
    wrong: [
      notThis(LIMITED, 'Limited liability is about how far a partner must pay; here the point is that the LLP itself owns property and is sued.', true),
      notThis(SUCCESSION, 'No partner has come or gone in these facts.'),
      notThis(AGENCY, 'No partner has acted for anyone in these facts.'),
    ],
    rule: 'Section 3(1) makes an LLP a body corporate, a legal entity separate from its partners, and Section 14 lets it hold property and sue and be sued in its own name',
  },
  {
    id: 'death',
    text: '{p}, a partner of {llp} LLP, dies and {q} joins as a new partner. The contracts, bank accounts and property of {llp} LLP carry on unchanged.',
    answer: SUCCESSION,
    wrong: [
      notThis(SEPARATE, 'Separate personality explains why the LLP is a person; the facts turn on its surviving a change in partners.', true),
      notThis(LIMITED, 'No one is being asked to pay anything in these facts.'),
      notThis(AGENCY, 'No partner has acted for anyone in these facts.'),
    ],
    rule: 'Under Section 3(2) and (3) an LLP has perpetual succession, and a change in its partners does not affect its existence, rights or liabilities',
  },
  {
    id: 'debt',
    text: '{llp} LLP cannot repay a bank loan in full from its assets. The bank claims the balance from the personal savings of {p}, a partner who did nothing wrong. The claim fails.',
    answer: LIMITED,
    wrong: [
      notThis(SEPARATE, 'Separate personality makes the debt the LLP’s; the facts ask why the partner’s own savings are safe.', true),
      notThis(SUCCESSION, 'No partner has come or gone in these facts.'),
      notThis(AGENCY, 'The claim is about paying a debt, not about who acted for whom.'),
    ],
    rule: 'Under Section 28(1) a partner is not personally liable for an obligation of the LLP merely because of being a partner',
  },
  {
    id: 'agent',
    text: '{p}, a partner of {llp} LLP, signs a supply contract with authority. {llp} LLP is bound by it, but {q}, another partner, does not become a party to it.',
    answer: AGENCY,
    wrong: [
      notThis(LIMITED, 'Limited liability is about paying obligations; the facts ask for whom the partner acted.', true),
      notThis(SEPARATE, 'Separate personality is behind the rule, but the feature shown is the partner’s agency.'),
      notThis(SUCCESSION, 'No partner has come or gone in these facts.'),
    ],
    rule: 'Under Section 26 every partner is the agent of the LLP for its business, but not of the other partners',
  },
];

const FEATURE_KEY: Record<string, string> = {
  'own-name': 'Separate legal entity',
  death: 'Perpetual succession',
  debt: 'Limited liability of partners',
  agent: 'A partner is the agent of the LLP, not of the other partners',
};

export const mcqFeatureTemplate: Template<McqQuestion> = bankMcq({
  id: 'L18.mcq-feature',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Which feature of a limited liability partnership do these facts show best?',
  scenarios: FEATURE_SCENARIOS,
  key: FEATURE_KEY,
  hints: ['Ask what the facts turn on: who owns, who survives, who pays, or who acted for whom.'],
});

const FEATURE_STATEMENTS: TfEntry[] = [
  {
    id: 'seal-optional',
    text: '{llp} LLP may have a common seal if it decides to have one, but the Act does not compel it to.',
    answer: true,
    reason: 'Section 14(c) makes an LLP capable of having a common seal if it decides to have one, so a seal is optional.',
    mistake: 'Thought every body corporate must have a seal.',
    why: 'The words of Section 14(c) leave the choice to the LLP.',
  },
  {
    id: 'agreed-contribution',
    text: 'Apart from cases of fraud or a partner’s own wrongful act, the liability of a partner of {llp} LLP is limited to the agreed contribution.',
    answer: true,
    reason: 'The LLP is liable to the full extent of its assets, while the liability of a partner is limited to the agreed contribution.',
    mistake: 'Thought a partner answers for the whole of the LLP’s debts.',
    why: 'Limited liability is the main feature of the form.',
  },
  {
    id: 'seal-compulsory',
    text: 'Every LLP must have a common seal.',
    answer: false,
    reason: 'Section 14(c) makes a common seal optional: an LLP has one only if it decides to.',
    mistake: 'Thought a seal is compulsory.',
    why: 'An LLP can act through its partners and designated partners without a seal.',
  },
  {
    id: 'no-contract',
    text: '{llp} LLP, being an artificial person, cannot enter into contracts in its own name.',
    answer: false,
    reason: 'An LLP is an artificial legal person with a separate existence, and it can contract and hold property in its own name, acting through its partners.',
    mistake: 'Took artificial to mean without legal capacity.',
    why: 'An artificial person is created by law and has real legal capacity.',
  },
  {
    id: 'body-corporate',
    text: '{llp} LLP is a body corporate with a legal existence separate from that of its partners.',
    answer: true,
    reason: 'Section 3(1) says an LLP is a body corporate formed and incorporated under the Act, a legal entity separate from its partners.',
    mistake: 'Treated an LLP like a partnership firm.',
    why: 'A firm is only a name for its partners; an LLP is a person in law.',
  },
  {
    id: 'change-partners',
    text: 'A change in the partners of {llp} LLP does not affect its existence, rights or liabilities.',
    answer: true,
    reason: 'Section 3(3) keeps the existence, rights and liabilities of an LLP unaffected by any change in its partners.',
    mistake: 'Thought a change of partners reconstitutes an LLP.',
    why: 'That idea belongs to a firm; an LLP has perpetual succession.',
  },
  {
    id: 'act-1932',
    text: 'Unless the Act says otherwise, the Indian Partnership Act, 1932 does not apply to an LLP.',
    answer: true,
    reason: 'Section 4 says that, save as otherwise provided, the provisions of the Indian Partnership Act, 1932 do not apply to an LLP.',
    mistake: 'Took an LLP to be a kind of partnership firm.',
    why: 'An LLP has its own Act in spite of the word partnership in its name.',
  },
  {
    id: 'no-maximum',
    text: 'The Act fixes the minimum number of partners of an LLP but no maximum.',
    answer: true,
    reason: `Section 6(1) requires at least ${MIN_PARTNERS} partners, and nothing in the Act sets an upper limit.`,
    mistake: 'Carried over a ceiling that applies to other business forms.',
    why: 'The Act sets a floor only.',
  },
  {
    id: 'ends-on-death',
    text: '{llp} LLP comes to an end when {p}, one of its three partners, dies.',
    answer: false,
    reason: 'Under Section 3(2) an LLP has perpetual succession, so the death of a partner does not end it.',
    mistake: 'Treated the LLP as dependent on its partners.',
    why: 'The LLP is a separate person and carries on with its remaining partners.',
  },
  {
    id: 'no-property',
    text: 'Property bought for {llp} LLP has to be held in the names of its partners, because an LLP cannot own property.',
    answer: false,
    reason: 'Section 14 makes an LLP capable of acquiring, owning, holding and disposing of property in its own name.',
    mistake: 'Treated the LLP as having no legal personality.',
    why: 'A body corporate can hold property itself.',
  },
  {
    id: 'one-partner',
    text: 'An LLP that has only one partner left can carry on for as long as it likes without any personal risk to that partner.',
    answer: false,
    reason: `Under Section 6(2), if the partners fall below ${MIN_PARTNERS} and the business goes on for more than six months, the remaining partner who knows this is personally liable for obligations incurred in that period.`,
    mistake: 'Missed the personal liability of the sole partner.',
    why: 'Limited liability stops protecting a sole partner after six months in that position.',
  },
  {
    id: 'liable-others',
    text: '{p}, a partner of {llp} LLP, is personally liable for the wrongful act of {q}, another partner, merely because the two are partners.',
    answer: false,
    reason: 'Section 28(2) keeps a partner liable for that partner’s own wrongful act, but not for the wrongful act of another partner.',
    mistake: 'Applied the joint liability of partners in a firm.',
    why: 'In an LLP a partner answers only for that partner’s own wrongful act.',
  },
];

const FEATURE_VERDICTS: Record<string, boolean> = {
  'seal-optional': true,
  'agreed-contribution': true,
  'seal-compulsory': false,
  'no-contract': false,
  'body-corporate': true,
  'change-partners': true,
  'act-1932': true,
  'no-maximum': true,
  'ends-on-death': false,
  'no-property': false,
  'one-partner': false,
  'liable-others': false,
};

export const tfFeaturesTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-features',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: FEATURE_STATEMENTS,
  key: FEATURE_VERDICTS,
  version: 2,
  hints: ['An LLP is a body corporate, not a firm.', 'Partners are protected for the LLP’s obligations, but not for their own wrongful acts.'],
});

// ---------------------------------------------------------------- c1: who is liable

const LLP_ONLY = '{llp} LLP alone, from its own property';
const ALL_PERSONALLY = '{p} and {q} personally, jointly and severally';
const P_ONLY = '{p} alone, personally';
const LLP_AND_P = '{llp} LLP and {p}, but not {q}';
const LLP_AND_P_UNLIMITED = '{llp} LLP and {p}, with unlimited liability, but not {q}';

const LIABILITY_SCENARIOS: McqScenario[] = [
  {
    id: 'contract-debt',
    text: '{p} signs a supply contract for {llp} LLP with authority. The LLP does not pay the supplier and its assets run short. {q}, the other partner, took no part in the contract. Nobody acted wrongfully.',
    answer: LLP_ONLY,
    wrong: [
      err(ALL_PERSONALLY, 'Applied the rule for a partnership firm.', 'Section 27(3) makes the obligations of an LLP solely its own, and Section 28(1) protects the partners.', true),
      err(P_ONLY, 'Held the signing partner liable.', '{p} signed as agent of the LLP under Section 26, so the contract binds the LLP and not {p}.'),
      err(LLP_AND_P, 'Added the signing partner to the LLP.', 'Signing as an agent does not make a partner personally liable, and no wrongful act is stated.'),
    ],
    rule: 'Under Section 27(3) and (4) the obligations of an LLP are solely its own and are met from its own property; under Section 28(1) a partner is not personally liable merely for being a partner',
  },
  {
    id: 'wrongful-act',
    text: 'While delivering goods for the business of {llp} LLP, {p}, a partner, carelessly damages a customer’s machine. {q}, the other partner, was not involved.',
    answer: LLP_AND_P,
    wrong: [
      err(LLP_ONLY, 'Left out the partner who did the wrongful act.', 'Section 28(2) keeps a partner personally liable for that partner’s own wrongful act.', true),
      err(ALL_PERSONALLY, 'Held the innocent partner liable too.', 'Section 28(2) says a partner is not liable for the wrongful act of another partner.'),
      err(P_ONLY, 'Left out the LLP.', 'Section 27(2) makes the LLP liable for a partner’s wrongful act in the course of its business.'),
    ],
    rule: 'Section 27(2) makes the LLP liable for a partner’s wrongful act in the course of its business, and Section 28(2) keeps {p} personally liable for that act but not {q}',
  },
  {
    id: 'fraud',
    text: 'With the knowledge of {llp} LLP, {p}, a partner, takes credit for the LLP from suppliers intending never to pay them. {q}, the other partner, knows nothing of this.',
    answer: LLP_AND_P_UNLIMITED,
    wrong: [
      err(LLP_ONLY, 'Applied limited liability to a fraud.', 'Section 30(1) removes the limit for those who acted with intent to defraud.', true),
      err(ALL_PERSONALLY, 'Held the innocent partner liable too.', 'Section 30(1) reaches only the partners who acted with that intent.'),
      err(P_ONLY, 'Left out the LLP.', 'Under Section 30(1) the LLP is liable to the same extent unless it proves the act was without its knowledge or authority; here it knew.'),
    ],
    rule: 'Section 30(1) makes the liability of the LLP and of the partners who acted with intent to defraud creditors unlimited; {q} did not so act',
  },
];

const LIABILITY_KEY: Record<string, string> = {
  'contract-debt': '{llp} LLP alone, from its own property',
  'wrongful-act': '{llp} LLP and {p}, but not {q}',
  fraud: '{llp} LLP and {p}, with unlimited liability, but not {q}',
};

export const mcqLiabilityTemplate: Template<McqQuestion> = bankMcq({
  id: 'L18.mcq-liability',
  conceptId: 'c1',
  difficulty: 'medium',
  ask: 'Who is liable to the person who suffers?',
  scenarios: LIABILITY_SCENARIOS,
  key: LIABILITY_KEY,
  hints: ['Start from the LLP: its obligations are its own.', 'Then ask whether any partner did a wrongful act or acted with intent to defraud.'],
});

// ---------------------------------------------------------------- c6: matching

type Form = 'LLP' | 'Partnership firm' | 'Company';

interface FormFeature {
  id: string;
  form: Form;
  text: string;
  /** Why the feature belongs to `form`; shown when a learner gives it to another form. */
  why: string;
}

const FORM_FEATURES: FormFeature[] = [
  { id: 'agent', form: 'LLP', text: 'Each partner is the agent of the business but not of the other partners', why: 'Section 26 of the Act says so of an LLP; in a firm each partner is the agent of the others too.' },
  { id: 'designated', form: 'LLP', text: 'Named partners who are individuals answer for compliance with the law', why: 'Designated partners under Sections 7 and 8 exist only in an LLP.' },
  { id: 'contribution', form: 'LLP', text: 'A body corporate with partners and contribution, but no shares', why: 'An LLP is a body corporate, yet its partners contribute instead of holding shares.' },
  { id: 'mutual', form: 'Partnership firm', text: 'Each partner is the agent of the other partners and of the business', why: 'Mutual agency is the mark of a firm; it does not exist among the partners of an LLP.' },
  { id: 'minor', form: 'Partnership firm', text: 'A minor may be admitted to its benefits with the consent of the partners', why: 'This is the rule for a firm; a minor cannot be admitted to the benefits of an LLP.' },
  { id: 'optional', form: 'Partnership firm', text: 'It can exist without any registration', why: 'Registration of a firm is optional; an LLP or a company exists only on registration.' },
  { id: 'unlimited', form: 'Partnership firm', text: 'The owners are jointly and severally liable for its debts without limit', why: 'Unlimited liability of all the owners belongs to a firm.' },
  { id: 'board', form: 'Company', text: 'A Board of directors manages it and the owners hold shares', why: 'Directors and shareholders belong to a company; an LLP has partners and a firm has no Board.' },
  { id: 'charter', form: 'Company', text: 'A memorandum and articles of association are its charter documents', why: 'A company has these two documents; an LLP has an incorporation document and an LLP agreement.' },
];

const FORM_OF: Record<string, Form> = {
  'Each partner is the agent of the business but not of the other partners': 'LLP',
  'Named partners who are individuals answer for compliance with the law': 'LLP',
  'A body corporate with partners and contribution, but no shares': 'LLP',
  'Each partner is the agent of the other partners and of the business': 'Partnership firm',
  'A minor may be admitted to its benefits with the consent of the partners': 'Partnership firm',
  'It can exist without any registration': 'Partnership firm',
  'The owners are jointly and severally liable for its debts without limit': 'Partnership firm',
  'A Board of directors manages it and the owners hold shares': 'Company',
  'A memorandum and articles of association are its charter documents': 'Company',
};

const LETTER: Record<Form, string> = { LLP: 'A', 'Partnership firm': 'B', Company: 'C' };

/** The pairing as printed in an option, such as 1-A, 2-B, 3-C, 4-A. */
export const pairing = (forms: Form[]) => forms.map((f, i) => `${i + 1}-${LETTER[f]}`).join(', ');

const MATCH_ASK = 'Match each feature with the form of business it belongs to: A, an LLP; B, a partnership firm; C, a company.';

export const mcqCompareMatchTemplate: Template<McqQuestion> = {
  ...meta('L18.mcq-compare-match', 'c6', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const by = (form: Form) => rng.shuffle(FORM_FEATURES.filter((f) => f.form === form));
    const [a1, a2] = by('LLP');
    const [b1, b2] = by('Partnership firm');
    const [c1] = by('Company');
    if (a1 === undefined || a2 === undefined || b1 === undefined || b2 === undefined || c1 === undefined) return null;
    const rows = rng.shuffle([a1, rng.bool() ? a2 : b2, b1, c1]);
    const forms = rows.map((r) => r.form);
    // Every wrong option swaps the forms of two features of different forms.
    const pairs: [number, number][] = [];
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) if (forms[i] !== forms[j]) pairs.push([i, j]);
    const isKey = (i: number, j: number) => new Set([forms[i], forms[j]]).size === 2 && forms[i] !== 'Company' && forms[j] !== 'Company';
    const ordered = [...rng.shuffle(pairs.filter(([i, j]) => isKey(i, j))).slice(0, 1), ...rng.shuffle(pairs.filter(([i, j]) => !isKey(i, j)))];
    const errors: CommonError<string>[] = ordered.map(([i, j], n) => {
      const swapped = [...forms];
      swapped[i] = forms[j] as Form;
      swapped[j] = forms[i] as Form;
      const first = rows[i] as FormFeature;
      const second = rows[j] as FormFeature;
      return err(pairing(swapped), `Swapped features ${i + 1} and ${j + 1}.`, `${first.why} ${second.why}`, n === 0 ? true : undefined);
    });
    return mcqBody(rng, {
      prompt: rich(MATCH_ASK, [table(['No.', 'Feature'], rows.map((r, i) => [String(i + 1), r.text]))]),
      conventions: [ACT, 'Each feature belongs to the one form it is matched with here; a form may be used more than once.'],
      hints: ['Mutual agency and optional registration point to a firm.', 'Designated partners point to an LLP; a Board and shares point to a company.'],
      working: rows.map((r, i) => ({ title: `Feature ${i + 1}`, text: `${LETTER[r.form]}: ${r.why}` })),
      explanation: `The pairing is ${pairing(forms)}.`,
      correct: pairing(forms),
      errors,
    });
  },
  verify(q) {
    if (q.prompt.text !== MATCH_ASK) return false;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const forms = rows.map((r) => FORM_OF[r[1] ?? '']);
    if (rows.length !== 4 || forms.some((f) => f === undefined)) return false;
    return mcqOk(q, pairing(forms as Form[]));
  },
};

// ---------------------------------------------------------------- c6: rules that set the forms apart

const YES_NO_MAX = 'Yes, the Act sets no maximum number of partners';
const NO_200 = 'No, an LLP may have at most 200 partners';
const NO_50 = 'No, an LLP may have at most 50 partners';
const NO_100 = 'No, more than 100 partners need the approval of the Central Government';
const NO_MINOR = 'No, a minor cannot be admitted to the benefits of an LLP';
const YES_MINOR = 'Yes, with the consent of all the partners';
const YES_GUARDIAN = 'Yes, if a guardian signs the LLP agreement';
const YES_NO_MONEY = 'Yes, if the minor makes no contribution';
const YES_FOREIGN = 'Yes, a foreign national can be a partner of an LLP';
const NO_RESIDENT_ALL = 'No, every partner must be resident in India';
const NO_CITIZEN = 'No, only citizens of India can be partners';
const NO_NOMINEE = 'No, a foreign national can act only as the nominee of a body corporate';

const COMPARE_FACT_SCENARIOS: McqScenario[] = [
  {
    id: 'many-partners',
    text: '{llp} LLP has grown to 450 partners. Is this allowed?',
    answer: YES_NO_MAX,
    wrong: [
      err(NO_200, 'Carried over the ceiling for a private company.', 'A private company is limited to 200 members; an LLP has no such limit.', true),
      err(NO_50, 'Gave a limit the LLP Act does not contain.', 'The LLP Act sets a minimum only.'),
      err(NO_100, 'Gave a rule the LLP Act does not contain.', 'No approval is needed for the number of partners.'),
    ],
    rule: 'Section 6 sets a minimum number of partners, and the Act has no maximum',
  },
  {
    id: 'minor',
    text: '{p}, a minor, is proposed for admission to the benefits of {llp} LLP. Is this allowed?',
    answer: NO_MINOR,
    wrong: [
      err(YES_MINOR, 'Applied the rule for a partnership firm.', 'A minor may be admitted to the benefits of a firm with the consent of its partners; an LLP has no such rule.', true),
      err(YES_GUARDIAN, 'Gave a rule the Act does not contain.', 'A guardian’s signature does not change the position.'),
      err(YES_NO_MONEY, 'Gave a rule the Act does not contain.', 'The position does not turn on contribution.'),
    ],
    rule: 'A minor cannot be admitted to the benefits of an LLP, unlike a partnership firm',
  },
  {
    id: 'foreign',
    text: '{p}, a foreign national living abroad, wishes to become a partner of {llp} LLP. No disqualification applies. Is this allowed?',
    answer: YES_FOREIGN,
    wrong: [
      err(NO_RESIDENT_ALL, 'Read the residence rule as covering every partner.', 'Only one of the designated partners must be resident in India.', true),
      err(NO_CITIZEN, 'Gave a rule the Act does not contain.', 'Section 5 speaks of any individual or body corporate.'),
      err(NO_NOMINEE, 'Mixed up partners and nominees.', 'A nominee is how a body corporate supplies a designated partner; it has nothing to do with nationality.'),
    ],
    rule: 'Section 5 lets any individual be a partner, and a foreign national can be a partner of an LLP',
  },
  {
    id: 'compliance',
    text: 'In {llp} LLP, who is responsible for compliance with the Act and for penalties under it?',
    answer: 'Only the designated partners',
    wrong: [
      err('All the partners', 'Applied the rule for a partnership firm.', 'All the partners of a firm carry this responsibility; in an LLP it rests on the designated partners.', true),
      err('The Board of directors', 'Carried over the structure of a company.', 'An LLP has no Board of directors.'),
      err('The Registrar', 'Confused the regulator with the regulated.', 'The Registrar receives filings; the LLP must make them.'),
    ],
    rule: 'Section 8 places these on the designated partners, unless the Act provides otherwise',
  },
  {
    id: 'minimums',
    text: 'What are the minimum numbers of designated partners of an LLP and of directors of a public company?',
    answer: '2 designated partners and 3 directors',
    wrong: [
      err('2 designated partners and 7 directors', 'Used the minimum number of members of a public company.', 'Seven is the minimum number of members; the minimum number of directors is 3.', true),
      err('2 designated partners and 2 directors', 'Used the figure for a private company.', 'A private company needs 2 directors; a public company needs 3.'),
      err('3 designated partners and 3 directors', 'Gave an LLP the figure for a public company.', 'Section 7(1) requires at least 2 designated partners.'),
    ],
    rule: 'Section 7(1) requires at least 2 designated partners, and a public company needs at least 3 directors',
  },
];

const COMPARE_FACT_KEY: Record<string, string> = {
  'many-partners': 'Yes, the Act sets no maximum number of partners',
  minor: 'No, a minor cannot be admitted to the benefits of an LLP',
  foreign: 'Yes, a foreign national can be a partner of an LLP',
  compliance: 'Only the designated partners',
  minimums: '2 designated partners and 3 directors',
};

export const mcqCompareFactTemplate: Template<McqQuestion> = bankMcq({
  id: 'L18.mcq-compare-fact',
  conceptId: 'c6',
  difficulty: 'medium',
  ask: 'Choose the correct answer.',
  scenarios: COMPARE_FACT_SCENARIOS,
  key: COMPARE_FACT_KEY,
  hints: ['Ask which form of business the rule really belongs to.', 'An LLP has a floor on partners and no ceiling.'],
});

// ---------------------------------------------------------------- c7: scheme of the Act and conversion

const SCH1 = 'The First Schedule';
const SCH2 = 'The Second Schedule';
const SCH3 = 'The Third Schedule';
const SCH4 = 'The Fourth Schedule';

const SCHEME_SCENARIOS: McqScenario[] = [
  {
    id: 'listed',
    text: '{co} Limited, a listed company, wishes to convert into an LLP. Can it do so under the Act?',
    answer: 'No, the Act gives a listed company no route to conversion',
    wrong: [
      err('Yes, any company may convert', 'Treated all companies alike.', 'The Act covers a private company and an unlisted public company only.', true),
      err('Yes, under the Fourth Schedule', 'Missed the word unlisted.', 'The Fourth Schedule is for an unlisted public company.'),
      err('Yes, under the Third Schedule', 'Took the listed company for a private company.', 'The Third Schedule is for a private company.'),
    ],
    rule: 'Conversion is open to a firm, a private company and an unlisted public company, so a listed company is left out',
  },
  {
    id: 'unlisted',
    text: '{co} Limited, an unlisted public company, wishes to convert into an LLP. Which Schedule governs the conversion?',
    answer: SCH4,
    wrong: [
      err(SCH3, 'Used the Schedule for a private company.', 'The Third Schedule is for a private company.', true),
      err(SCH2, 'Used the Schedule for a firm.', 'The Second Schedule is for a firm.'),
      err(SCH1, 'Used the Schedule on partners’ rights.', 'The First Schedule sets mutual rights and duties of partners.'),
    ],
    rule: 'The Fourth Schedule deals with conversion of an unlisted public company into an LLP',
  },
  {
    id: 'private',
    text: '{co} Private Limited wishes to convert into an LLP. Which Schedule governs the conversion?',
    answer: SCH3,
    wrong: [
      err(SCH4, 'Used the Schedule for an unlisted public company.', 'The Fourth Schedule is for an unlisted public company.', true),
      err(SCH2, 'Used the Schedule for a firm.', 'The Second Schedule is for a firm.'),
      err(SCH1, 'Used the Schedule on partners’ rights.', 'The First Schedule sets mutual rights and duties of partners.'),
    ],
    rule: 'The Third Schedule deals with conversion of a private company into an LLP',
  },
  {
    id: 'firm',
    text: '{p} and {q} run a partnership firm and wish to convert it into an LLP. Which Schedule governs the conversion?',
    answer: SCH2,
    wrong: [
      err(SCH1, 'Used the Schedule on partners’ rights.', 'The First Schedule sets mutual rights and duties of partners, not conversion.', true),
      err(SCH3, 'Used the Schedule for a private company.', 'The Third Schedule is for a private company.'),
      err(SCH4, 'Used the Schedule for an unlisted public company.', 'The Fourth Schedule is for an unlisted public company.'),
    ],
    rule: 'The Second Schedule deals with conversion of a firm into an LLP',
  },
  {
    id: 'no-agreement',
    text: 'The partners of {llp} LLP have no agreement on how to share profits. Which Schedule fills the gap?',
    answer: SCH1,
    wrong: [
      err(SCH2, 'Took a conversion Schedule for the fallback.', 'The Second Schedule is for conversion of a firm.', true),
      err(SCH3, 'Took a conversion Schedule for the fallback.', 'The Third Schedule is for conversion of a private company.'),
      err(SCH4, 'Took a conversion Schedule for the fallback.', 'The Fourth Schedule is for conversion of an unlisted public company.'),
    ],
    rule: 'The First Schedule sets the mutual rights and duties of partners where no agreement covers them',
  },
  {
    id: 'in-force',
    text: 'From which date did the Limited Liability Partnership Act, 2008 come into force?',
    answer: '31 March 2009',
    wrong: [
      err('1 April 2009', 'Took the start of the financial year.', 'The Act came into force a day earlier, on 31 March 2009.', true),
      err('7 January 2009', 'Took the date of the President’s assent.', 'Assent came first; the Act came into force later.'),
      err('12 December 2008', 'Took the date Parliament passed the Bill.', 'Passing the Bill did not bring the Act into force.'),
    ],
    rule: 'The Act came into force on 31 March 2009',
  },
];

const SCHEME_KEY: Record<string, string> = {
  listed: 'No, the Act gives a listed company no route to conversion',
  unlisted: 'The Fourth Schedule',
  private: 'The Third Schedule',
  firm: 'The Second Schedule',
  'no-agreement': 'The First Schedule',
  'in-force': '31 March 2009',
};

export const mcqSchemeTemplate: Template<McqQuestion> = bankMcq({
  id: 'L18.mcq-scheme',
  conceptId: 'c7',
  difficulty: 'easy',
  ask: 'Choose the correct answer.',
  scenarios: SCHEME_SCENARIOS,
  key: SCHEME_KEY,
  hints: ['First: rights of partners. Second: firm. Third: private company. Fourth: unlisted public company.'],
});

const SCHEME_STATEMENTS: TfEntry[] = [
  {
    id: 'size',
    text: 'The Limited Liability Partnership Act, 2008 has 81 sections and 4 Schedules.',
    answer: true,
    reason: 'The Act has 81 sections and 4 Schedules, the First on partners’ rights and the other three on conversion.',
    mistake: 'Forgot the number of Schedules.',
    why: 'There is one Schedule on partners’ rights and three on conversion.',
  },
  {
    id: 'foreign-llp',
    text: 'A limited liability partnership incorporated outside India is a body corporate for the purposes of the Act.',
    answer: true,
    reason: 'Section 2(1)(d) includes in body corporate an LLP incorporated outside India and a company incorporated outside India.',
    mistake: 'Limited the term to Indian entities.',
    why: 'The definition expressly reaches LLPs and companies incorporated outside India.',
  },
  {
    id: 'business',
    text: 'Under the Act, business includes every trade, profession, service and occupation, except any activity the Central Government excludes by notification.',
    answer: true,
    reason: 'Section 2(1)(e) defines business in these words.',
    mistake: 'Thought a profession is not a business.',
    why: 'The definition names professions, which is why professionals can use an LLP.',
  },
  {
    id: 'fy-late',
    text: '{llp} LLP, incorporated on 10 November 2025, may end its first financial year on 31 March 2027.',
    answer: true,
    reason: 'Under Section 2(1)(l) an LLP incorporated after 30 September of a year may end its financial year on 31 March of the year next following that year.',
    mistake: 'Thought the first financial year must end on the next 31 March.',
    why: 'An LLP incorporated after 30 September has this longer first period open to it.',
  },
  {
    id: 'place-of-business',
    text: 'An LLP formed outside India that establishes a place of business in India is a foreign limited liability partnership.',
    answer: true,
    reason: 'Section 2(1)(m) defines a foreign LLP in these terms.',
    mistake: 'Thought an LLP with an office in India becomes an Indian LLP.',
    why: 'Where it is formed decides this, not where it does business.',
  },
  {
    id: 'cooperative',
    text: 'A co-operative society registered under any law is a body corporate for the purposes of the Act.',
    answer: false,
    reason: 'Section 2(1)(d) expressly leaves a co-operative society out of body corporate.',
    mistake: 'Treated every registered society as a body corporate.',
    why: 'The definition excludes it by name.',
  },
  {
    id: 'corporation-sole',
    text: 'A corporation sole is a body corporate for the purposes of the Act.',
    answer: false,
    reason: 'Section 2(1)(d) expressly leaves a corporation sole out of body corporate.',
    mistake: 'Went by the word corporation.',
    why: 'The definition excludes it by name.',
  },
  {
    id: 'listed',
    text: '{co} Limited, a listed company, can convert into an LLP under the Fourth Schedule.',
    answer: false,
    reason: 'The Fourth Schedule is for an unlisted public company, and the Act gives a listed company no route to conversion.',
    mistake: 'Missed the word unlisted.',
    why: 'Only a firm, a private company or an unlisted public company can convert.',
  },
  {
    id: 'calendar-year',
    text: 'The financial year of {llp} LLP runs from 1 January to 31 December.',
    answer: false,
    reason: 'Section 2(1)(l) sets the financial year of an LLP from 1 April to 31 March.',
    mistake: 'Took the calendar year.',
    why: 'The definition fixes 1 April to 31 March.',
  },
  {
    id: 'first-schedule',
    text: 'The First Schedule deals with conversion of a firm into an LLP.',
    answer: false,
    reason: 'The First Schedule sets the mutual rights and duties of partners; the Second Schedule deals with conversion of a firm.',
    mistake: 'Mixed up the Schedules.',
    why: 'Conversion of a firm is in the Second Schedule.',
  },
];

const SCHEME_VERDICTS: Record<string, boolean> = {
  size: true,
  'foreign-llp': true,
  business: true,
  'fy-late': true,
  'place-of-business': true,
  cooperative: false,
  'corporation-sole': false,
  listed: false,
  'calendar-year': false,
  'first-schedule': false,
};

export const tfSchemeTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-scheme',
  conceptId: 'c7',
  difficulty: 'easy',
  entries: SCHEME_STATEMENTS,
  key: SCHEME_VERDICTS,
  hints: ['Check the words of the definition.', 'Conversion is open to a firm, a private company and an unlisted public company.'],
});

const COMPARE_STATEMENTS: TfEntry[] = [
  {
    id: 'registration',
    text: 'Registration is compulsory for an LLP but optional for a partnership firm.',
    answer: true,
    reason: 'An LLP comes into being only on registration under Section 12, while a partnership firm can exist without being registered.',
    mistake: 'Thought both must register.',
    why: 'Only an LLP depends on registration for its existence.',
  },
  {
    id: 'succession',
    text: '{llp} LLP has perpetual succession, which a partnership firm does not have.',
    answer: true,
    reason: 'Section 3(2) gives an LLP perpetual succession, while a firm has no existence apart from its partners.',
    mistake: 'Thought a firm also continues in its own right.',
    why: 'A firm is only a name for its partners.',
  },
  {
    id: 'no-shares',
    text: 'The partners of an LLP put in contribution and hold no shares, unlike the members of a company limited by shares.',
    answer: true,
    reason: 'An LLP has no share capital: its partners make a contribution under Section 32, while the members of a company limited by shares hold shares.',
    mistake: 'Assumed a body corporate must have shares.',
    why: 'An LLP is a body corporate with partners and contribution, not shareholders.',
  },
  {
    id: 'filing',
    text: '{llp} LLP must file an annual return and a Statement of Account and Solvency with the Registrar, which a partnership firm need not do.',
    answer: true,
    reason: 'Sections 34 and 35 require these filings from an LLP, while the Indian Partnership Act, 1932 asks no such filing of a firm.',
    mistake: 'Thought an LLP is as free of filings as a firm.',
    why: 'The price of limited liability is public filing.',
  },
  {
    id: 'unlimited',
    text: 'Like the partners of a partnership firm, the partners of {llp} LLP are liable without limit for all its debts.',
    answer: false,
    reason: 'Under Sections 27 and 28 the debts of an LLP are its own and its partners are not personally liable merely for being partners, unlike the partners of a firm.',
    mistake: 'Carried the rule for a firm over to an LLP.',
    why: 'Limited liability is the very purpose of an LLP.',
  },
  {
    id: 'board',
    text: '{llp} LLP is managed by a Board of directors elected by its shareholders, in the same way as a company.',
    answer: false,
    reason: 'An LLP has no directors or shareholders: its partners manage it as the LLP agreement provides, and designated partners answer for compliance.',
    mistake: 'Carried the structure of a company over to an LLP.',
    why: 'An LLP has the flexible internal structure of a partnership.',
  },
  {
    id: 'mutual-agency',
    text: 'As in a partnership firm, each partner of {llp} LLP is the agent of the other partners.',
    answer: false,
    reason: 'Section 26 makes a partner of an LLP the agent of the LLP, but not of the other partners.',
    mistake: 'Applied mutual agency to an LLP.',
    why: 'Agency runs to the LLP, because the LLP is a separate person.',
  },
  {
    id: 'not-corporate',
    text: '{co} Limited is a body corporate but {llp} LLP is not.',
    answer: false,
    reason: 'Section 3(1) makes an LLP a body corporate as well, formed and incorporated under its own Act.',
    mistake: 'Read the word partnership as ruling out a body corporate.',
    why: 'An LLP combines the corporate form with the flexibility of a partnership.',
  },
];

const COMPARE_VERDICTS: Record<string, boolean> = {
  registration: true,
  succession: true,
  'no-shares': true,
  filing: true,
  unlimited: false,
  board: false,
  'mutual-agency': false,
  'not-corporate': false,
};

export const tfCompareTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-compare',
  conceptId: 'c6',
  difficulty: 'easy',
  entries: COMPARE_STATEMENTS,
  key: COMPARE_VERDICTS,
  hints: ['An LLP takes the corporate form of a company and the flexible structure of a partnership.'],
});

export const natureTemplates: Template[] = [mcqFeatureTemplate, tfFeaturesTemplate, mcqLiabilityTemplate, mcqCompareMatchTemplate, mcqCompareFactTemplate, tfCompareTemplate, mcqSchemeTemplate, tfSchemeTemplate];
