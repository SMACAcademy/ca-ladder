/**
 * L15 templates on what a partnership is (c1: Sections 2(b) and 4), how it differs from co-ownership
 * and a Hindu undivided family business (c2: Sections 5 and 6), and from a company (c3).
 */
import { factEntry } from '@/content/facts';
import type { Template } from '../api';
import { bankLongNote, bankMcq, bankTf, dayText, err, type McqScenario, type TfEntry } from './L15.shared';

/** The most persons allowed in a partnership, and the date that figure took effect. */
const limit = factEntry('partnershipMaxPartners', '2026-10-30');
const MAX = String(limit.value);
const MAX_FROM = dayText(limit.from);

// ---------------------------------------------------------------- mcq: the missing element (c1)

const E_AGREE = 'An agreement between the persons';
const E_BUSINESS = 'A business';
const E_PROFIT = 'An agreement to share the profits of the business';
const E_AGENCY = 'The business being carried on by all or any of them acting for all';
const E_PERSONS = 'At least two persons';
const E_DEED = 'A written partnership deed';

const elementScenarios: McqScenario[] = [
  {
    id: 'profit',
    text: '{a} and {b} agree in writing to run a shop selling {goods}, and each may buy stock for it. All the profit is to go to {a}. {b} is to receive a fixed {small} a month, whatever the result.',
    answer: E_PROFIT,
    wrong: [
      err(E_AGENCY, 'Looked at who runs the shop instead of who shares the profit.', 'Both act for the shop; what is absent is any sharing of its profit.', true),
      err(E_AGREE, 'Overlooked the written agreement.', 'The facts give a written agreement.'),
      err(E_BUSINESS, 'Overlooked the shop.', 'Running a shop for gain is a business.'),
    ],
    rule: 'Section 4 needs an agreement to share the profits of a business. A fixed sum, paid whatever the result, is not a share of profits.',
  },
  {
    id: 'status',
    text: '{a} and {b} are members of a Hindu undivided family and carry on the family’s business in {goods} as such. They became members by birth and have made no agreement with each other about the business.',
    answer: E_AGREE,
    wrong: [
      err(E_BUSINESS, 'Thought a family business is not a business.', 'It is a business; the relation between the members is what comes from status.', true),
      err(E_PERSONS, 'Counted the family as one person.', 'There are two members here; the point is how the relation arose.'),
      err(E_DEED, 'Thought writing is what makes a partnership.', 'Section 4 does not require writing, so a deed is not an element at all.'),
    ],
    rule: 'Section 5: the relation of partnership arises from contract and not from status, so members of a Hindu undivided family carrying on a family business as such are not partners in it.',
  },
  {
    id: 'business',
    text: '{a} and {b} agree to hold a free medical camp in their village each year, and each may arrange the camp for both. Donations meet the cost, and no gain is sought or made.',
    answer: E_BUSINESS,
    wrong: [
      err(E_AGENCY, 'Looked for a defect in who acts for whom.', 'Each acts for both; the activity itself is not one carried on for gain.', true),
      err(E_AGREE, 'Overlooked the agreement.', 'The facts give an agreement.'),
      err(E_PERSONS, 'Miscounted the persons.', 'There are two persons.'),
    ],
    rule: 'Section 4 speaks of the profits of a business. A charitable activity with no aim of gain is not a business in this sense.',
  },
  {
    id: 'agency',
    text: '{a} and {b} each own a separate shop selling {goods}, and neither may buy or sell for the other. They agree that at the end of each year the profits of the two shops will be added together and divided equally.',
    answer: E_AGENCY,
    wrong: [
      err(E_PROFIT, 'Stopped at the agreement to divide the profits.', 'They do agree to share; but each shop is run by its owner alone, for that owner.', true),
      err(E_AGREE, 'Overlooked the agreement.', 'The facts give an agreement.'),
      err(E_BUSINESS, 'Overlooked the shops.', 'Each shop is a business.'),
    ],
    rule: 'Section 4 needs a business carried on by all or any of them acting for all. Neither owner acts for the other, so there is no mutual agency.',
  },
];

const mcqElementTemplate = bankMcq({
  id: 'L15.mcq-missing-element',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Which element of a partnership under Section 4 is missing here?',
  scenarios: elementScenarios,
  key: { profit: E_PROFIT, status: E_AGREE, business: E_BUSINESS, agency: E_AGENCY },
  hints: ['Go through the elements: agreement, business, sharing of profits, and all or any acting for all.'],
});

// ---------------------------------------------------------------- tf: the definition (c1)

const definitionEntries: TfEntry[] = [
  { id: 'oral', text: 'A partnership between {a} and {b} can arise from an oral agreement.', answer: true, reason: 'Section 4 requires an agreement between persons but not writing, so an oral agreement is enough.', mistake: 'Thought a partnership needs a written deed.', why: 'A deed is useful evidence, not an element.' },
  { id: 'business', text: 'Under the Act, a "business" includes every trade, occupation and profession.', answer: true, reason: 'That is the meaning given to "business" by Section 2(b).', mistake: 'Thought only trading in goods is a business.', why: 'Professions and occupations are included too.' },
  { id: 'names', text: 'Persons who have entered into partnership are called "a firm" collectively, and the name under which they carry on business is the firm name.', answer: true, reason: 'Section 4 calls them partners individually and a firm collectively, and calls the name of their business the firm name.', mistake: 'Took firm to mean the business rather than the persons.', why: 'Section 4 uses the word for the persons taken together.' },
  { id: 'deed', text: '{a} and {b} cannot be partners unless they sign a written partnership deed.', answer: false, reason: 'Section 4 requires an agreement but not writing, so the agreement may be oral.', mistake: 'Thought a partnership needs a written deed.', why: 'A deed is useful evidence, not an element.' },
  { id: 'three', text: 'A partnership needs at least three persons.', answer: false, reason: 'Section 4 describes a relation between persons who have agreed, so two persons are enough.', mistake: 'Confused the number with some other form of business.', why: 'The relation needs only two persons.' },
  { id: 'everyone', text: '{a}, {b} and {x} can be partners only if all three take part in running the business.', answer: false, reason: 'Section 4 speaks of a business carried on by all or any of them acting for all, so one may run it for the others.', mistake: 'Missed the words "all or any".', why: 'One partner may run the business on behalf of all.' },
  { id: 'implied', text: 'An agreement of partnership need not be express: it may be implied from the conduct of the persons.', answer: true, reason: 'The agreement may be express, or implied from the acts of the partners and a consistent course of conduct showing a mutual understanding.', mistake: 'Thought the agreement must be spelt out.', why: 'Conduct can show the agreement.' },
  { id: 'control', text: '{a} and {b} can be partners even though their agreement leaves the whole control of the business and its bank account with {a}.', answer: true, reason: 'Vesting control in one partner does not destroy a partnership, so long as profits are shared and that partner acts for all.', mistake: 'Thought every partner must share control.', why: 'The words "all or any" allow one partner to run the business for all.' },
  { id: 'agent-principal', text: 'Each partner carrying on the business of a firm is both an agent of the other partners and a principal.', answer: true, reason: 'A partner is an agent in being able to bind the others by acts done for the firm, and a principal in being bound by their acts.', mistake: 'Thought a partner is only an agent or only a principal.', why: 'Mutual agency makes each partner both.' },
  { id: 'minor', text: '{x}, a minor, may become a full partner in {firm} if all the partners consent.', answer: false, reason: 'A minor cannot be a partner in a firm; with the consent of all the partners, a minor may only be admitted to the benefits of partnership (Section 30).', mistake: 'Took admission to the benefits for partnership.', why: 'Consent gives a minor the benefits, not the position of a partner.' },
  { id: 'firm-partner', text: '{firm}, as a firm, may itself become a partner in another firm.', answer: false, reason: 'Only a person recognised by law can enter into partnership, and a firm is not a person in law.', mistake: 'Treated a firm as a person.', why: 'A firm is only a collective name for its partners.' },
  { id: 'whole', text: '{a} and {b} are partners even though their agreement gives the whole of the profits to {a}.', answer: false, reason: 'There can be no partnership where only one of the persons is entitled to the whole of the profits; Section 4 needs an agreement to share them.', mistake: 'Overlooked the sharing of profits.', why: 'Sharing of profits is an element of partnership.' },
];

const tfDefinitionTemplate = bankTf({
  id: 'L15.tf-definition',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: definitionEntries,
  key: { oral: true, business: true, names: true, implied: true, control: true, 'agent-principal': true, deed: false, three: false, everyone: false, minor: false, 'firm-partner': false, whole: false },
  hints: ['Recall the words of Section 4 and who may be a partner.'],
  version: 2,
});

// ---------------------------------------------------------------- mcq: the partnership deed (c1)

const DEED_NOT_NEEDED = 'No deed is needed for the partnership: the agreement may be oral, though writing helps to avoid disputes.';
const DEED_IMMOVABLE = 'The instrument must be in writing, stamped and registered under the Registration Act.';
const DEED_NAME = 'It is a partnership deed, and it should be stamped under the Stamp Act, 1899.';
const DEED_TERMS = 'They may add or delete any term to suit the needs of the firm.';

const deedScenarios: McqScenario[] = [
  {
    id: 'oral',
    text: '{a} and {b} start {firm} on an oral agreement. A friend tells them that the firm has no existence until they sign a deed.',
    answer: DEED_NOT_NEEDED,
    wrong: [
      err('The friend is right: the partnership begins only when a deed is signed.', 'Thought a deed creates the partnership.', 'No particular formality is required for an agreement of partnership.', true),
      err('A deed is needed only where a firm has more than two partners.', 'Invented a rule on numbers.', 'The number of partners makes no difference to this.'),
      err('The deed must first be filed with the Registrar of Companies.', 'Mixed up a firm with a company.', 'A firm is not formed by any filing.'),
    ],
    rule: 'No particular formality is required for an agreement of partnership. It may be oral or in writing, and writing is only desirable, to avoid later disputes.',
  },
  {
    id: 'immovable',
    text: '{a} and {b} are settling the partnership agreement of {firm}, and the partnership comprises immovable property.',
    answer: DEED_IMMOVABLE,
    wrong: [
      err('An oral agreement is enough here, as for any other firm.', 'Missed the rule for immovable property.', 'The usual freedom of form does not hold where the partnership comprises immovable property.', true),
      err('It must be in writing, but it needs neither a stamp nor registration.', 'Stopped at the writing.', 'Stamping and registration are needed as well.'),
      err('It must be filed with the Registrar of Companies.', 'Mixed up a firm with a company.', 'The registration here is under the Registration Act.'),
    ],
    rule: 'Where the partnership comprises immovable property, the instrument of partnership must be in writing, stamped and registered under the Registration Act.',
  },
  {
    id: 'name',
    text: '{a} and {b} set out the terms of their relationship as partners of {firm} in a signed document.',
    answer: DEED_NAME,
    wrong: [
      err('It is a private letter, and it needs no stamp.', 'Overlooked the name and treatment of the document.', 'A written statement of the terms between partners is a partnership deed, and is stamped.', true),
      err('It is the memorandum of the firm, and must go to the Registrar of Companies.', 'Mixed up a firm with a company.', 'A memorandum belongs to a company.'),
      err('It is the certificate of registration of the firm.', 'Took the deed for proof of registration.', 'The document is made by the partners themselves.'),
    ],
    rule: 'The written document containing the terms of the relationship of the partners is the partnership deed. It should be drafted with care and stamped under the Stamp Act, 1899.',
  },
  {
    id: 'terms',
    text: '{a} and {b} are drafting the deed of {firm}. {a} wants to add a term on expelling a partner for gross breach of duty, and {b} wants to drop the usual term on partners’ salaries.',
    answer: DEED_TERMS,
    wrong: [
      err('They must keep to a fixed list of terms set by the Act.', 'Thought the usual contents are compulsory.', 'The Act sets no fixed list; the usual contents are a guide.', true),
      err('They may add a term but may never drop one.', 'Thought the list can only grow.', 'A firm may add or delete a term.'),
      err('They may change the usual terms only with the approval of the Registrar of Firms.', 'Invented an approval.', 'The deed is the partners’ own agreement.'),
    ],
    rule: 'A deed usually gives the names of the firm and partners, the business, its place and start, duration, capital, profit-sharing ratio, interest, salaries, admission, retirement, expulsion and settlement of accounts, but a firm may add or delete any term as it needs.',
  },
];

const mcqDeedTemplate = bankMcq({
  id: 'L15.mcq-partnership-deed',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Which statement is correct?',
  scenarios: deedScenarios,
  key: { oral: DEED_NOT_NEEDED, immovable: DEED_IMMOVABLE, name: DEED_NAME, terms: DEED_TERMS },
  hints: ['A partnership comes from the agreement. Ask what a deed adds, and when writing is compulsory.'],
});

// ---------------------------------------------------------------- mcq: co-owners and family members (c2)

const coOwnerScenarios: McqScenario[] = [
  {
    id: 'rent',
    text: '{a} and {b} inherit a godown jointly and let it to {x}, dividing the rent equally. They have made no agreement to carry on any business.',
    answer: 'No: persons who share the returns of property they hold jointly are not partners for that reason alone.',
    wrong: [
      err('Yes: dividing the rent is sharing the profits of a business.', 'Took shared rent as shared business profit.', 'Section 6, Explanation 1: sharing returns from jointly held property does not of itself make partners.', true),
      err('Yes: joint ownership makes every co-owner a partner.', 'Equated co-ownership with partnership.', 'Co-ownership can arise with no agreement and no business.'),
      err('Yes: letting a godown to a tenant is always a business.', 'Assumed a business from the receipt of rent.', 'There is no agreement to carry on any business here.'),
    ],
    rule: 'Section 6, Explanation 1: sharing profits or gross returns from property held jointly does not of itself make persons partners. {a} and {b} are co-owners.',
  },
  {
    id: 'mill',
    text: '{a} and {b} inherit a flour mill jointly. They then agree to run it together as a business, dividing its profits equally, each free to buy grain for both.',
    answer: 'Yes: the agreement to run the mill and share its profits, each acting for both, makes them partners.',
    wrong: [
      err('No: inherited property can only be held by co-owners.', 'Thought inheritance rules out partnership for good.', 'Co-owners may become partners by a later agreement.', true),
      err('No: they did not sign a partnership deed.', 'Thought a deed is needed.', 'Section 4 does not require writing.'),
      err('No: a business carried on by relatives is not a partnership.', 'Thought family ties rule out a contract.', 'Relatives may contract like anyone else; only a family business carried on as such is excluded.'),
    ],
    rule: 'Co-ownership alone is not partnership, but here there is an agreement, a business, a sharing of profits and each acting for both, so Section 4 is met.',
  },
  {
    id: 'family',
    text: '{a}, the karta of a Hindu undivided family, and {b}, an adult coparcener, carry on the family’s business in {goods} as such.',
    answer: 'No: the relation arises from status, not from contract, so members of the family are not partners in the family business.',
    wrong: [
      err('Yes: they carry on a business together and share what it earns.', 'Applied Section 4 without Section 5.', 'Section 5 says members of the family carrying on the family business as such are not partners in it.', true),
      err('Yes: a coparcener becomes a partner on reaching majority.', 'Thought age turns a family member into a partner.', 'Membership comes from birth; partnership comes only from contract.'),
      err('Yes: a karta is the managing partner of the family.', 'Took the karta for a partner.', 'A karta manages the family business by status.'),
    ],
    rule: 'Section 5: the relation of partnership arises from contract and not from status; members of a Hindu undivided family carrying on a family business as such are not partners in it.',
  },
  {
    id: 'stranger',
    text: '{a}, the karta of a Hindu undivided family, agrees with {x}, who is not a member of the family, to run a shop selling {goods}, sharing its profits, each acting for both.',
    answer: 'Yes: the relation here arises from their contract, and a karta may contract with an outsider.',
    wrong: [
      err('No: a karta can never be a partner in any business.', 'Read Section 5 too widely.', 'Section 5 excludes the family business as such; it does not stop a karta from contracting with an outsider.', true),
      err('No: the shop is a family business, so status decides.', 'Treated a contract with an outsider as family business.', 'An outsider has no status in the family; the agreement is the source of the relation.'),
      err('No: a member of a family cannot agree to share profits.', 'Thought family membership removes the power to contract.', 'A karta is free to contract.'),
    ],
    rule: 'Section 5 excludes only family members carrying on the family business as such. An agreement with an outsider that meets Section 4 creates a partnership.',
  },
];

const mcqCoOwnerTemplate = bankMcq({
  id: 'L15.mcq-co-owner-or-partner',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Are these two persons partners?',
  scenarios: coOwnerScenarios,
  key: {
    rent: 'No: persons who share the returns of property they hold jointly are not partners for that reason alone.',
    mill: 'Yes: the agreement to run the mill and share its profits, each acting for both, makes them partners.',
    family: 'No: the relation arises from status, not from contract, so members of the family are not partners in the family business.',
    stranger: 'Yes: the relation here arises from their contract, and a karta may contract with an outsider.',
  },
  hints: ['Ask where the relation came from: a contract, or ownership or birth?', 'Then check for a business carried on with a sharing of profits.'],
});

// ---------------------------------------------------------------- tf: contract, not status (c2)

const statusEntries: TfEntry[] = [
  { id: 'contract', text: 'A partnership between {a} and {b} can arise from a contract, but not from their status.', answer: true, reason: 'Section 5 says that the relation of partnership arises from contract and not from status.', mistake: 'Thought a family relation can make persons partners.', why: 'Section 5 rules that out.' },
  { id: 'transfer', text: '{a}, a co-owner of a building, may sell {a}’s share to an outsider without the consent of the other co-owners, but a partner cannot make an outsider a partner without the consent of all the partners.', answer: true, reason: 'A co-owner’s share can be transferred freely, but admission to a firm needs the consent of all the partners, because partners are agents of one another.', mistake: 'Treated the two shares alike.', why: 'A partner’s position rests on mutual trust; a co-owner’s rests on ownership.' },
  { id: 'death', text: 'The death of {x}, a member of a Hindu undivided family, does not end the family business.', answer: true, reason: 'Membership of the family rests on status, so the family business continues when a member dies.', mistake: 'Applied the position of a firm to the family.', why: 'A firm rests on a contract between persons; the family does not.' },
  { id: 'burmese', text: 'A Burmese Buddhist husband and wife carrying on business as such are not partners in that business.', answer: true, reason: 'Section 5 names them, with members of a Hindu undivided family, among those who are not partners because the relation arises from contract and not from status.', mistake: 'Thought any couple in business are partners.', why: 'Section 5 says otherwise for these persons.' },
  { id: 'family', text: '{a} and {b}, members of a Hindu undivided family who carry on a family business as such, are partners in it.', answer: false, reason: 'Section 5 says that such members are not partners in the family business, because the relation arises from status.', mistake: 'Applied Section 4 without Section 5.', why: 'Section 5 excludes the family business carried on as such.' },
  { id: 'rent', text: 'Co-owners of a house who divide its rent are partners because they share the returns from it.', answer: false, reason: 'Section 6, Explanation 1: sharing returns from property held jointly does not of itself make persons partners.', mistake: 'Took shared rent as shared business profit.', why: 'Co-ownership does not need any business.' },
  { id: 'authority', text: 'In a Hindu undivided family business, every adult member has the same authority to bind the family as a partner has to bind a firm.', answer: false, reason: 'The karta manages the family business and binds the family; a member has no such authority merely by being a member.', mistake: 'Applied mutual agency to the family.', why: 'Mutual agency belongs to a contract of partnership.' },
  { id: 'limit', text: `The limit of ${MAX} persons on a partnership, prescribed from ${MAX_FROM}, applies equally to a Hindu undivided family carrying on a business.`, answer: false, reason: 'Section 464 of the Companies Act, 2013 does not apply to a Hindu undivided family carrying on any business, so the number of members has no such limit.', mistake: 'Applied the limit on a partnership to the family.', why: 'The family is expressly left out of that limit.' },
];

const tfStatusTemplate = bankTf({
  id: 'L15.tf-contract-not-status',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: statusEntries,
  key: { contract: true, transfer: true, death: true, burmese: true, family: false, rent: false, authority: false, limit: false },
  hints: ['Ask whether the relation comes from a contract, from ownership or from birth.'],
  version: 2,
});

// ---------------------------------------------------------------- mcq: which form of business (c3)

const FIRM = 'A partnership firm';
const COMPANY = 'A company';
const HUF = 'A Hindu undivided family business';
const CO_OWN = 'Co-ownership of property';
const CLUB = 'A club';
const ASSOCIATION = 'An association for a social cause';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const formWrong = (key: string, a: string, b: string, why: Record<string, string>) => [
  err(key, `Took the features for those of ${lowerFirst(key)}.`, why[key] ?? '', true),
  err(a, `Took the features for those of ${lowerFirst(a)}.`, why[a] ?? ''),
  err(b, `Took the features for those of ${lowerFirst(b)}.`, why[b] ?? ''),
];

const WHY: Record<string, string> = {
  [FIRM]: 'A firm arises from agreement, is not a person apart from its partners, and each partner is an agent of the others.',
  [COMPANY]: 'A company is registered under the Companies Act and is a separate legal person, and a member is not its agent.',
  [HUF]: 'A Hindu undivided family business rests on birth into the family and is managed by the karta.',
  [CO_OWN]: 'Co-ownership is joint holding of property; it needs no business, and a co-owner is not the agent of the others.',
  [CLUB]: 'A club exists to promote a beneficial purpose for its members, such as recreation, and its members have no interest in its property.',
};

const formScenarios: McqScenario[] = [
  {
    id: 'separate',
    text: '{a} and {b} set up a body that comes into being only on registration and is a legal person separate from its members.',
    answer: COMPANY,
    wrong: formWrong(FIRM, HUF, CO_OWN, WHY),
    rule: 'Compulsory registration and a separate legal personality mark a company.',
  },
  {
    id: 'limited',
    text: '{a} and {b} hold fully paid shares in a body. They owe nothing towards its debts, and each may transfer the shares subject to its articles.',
    answer: COMPANY,
    wrong: formWrong(FIRM, HUF, CO_OWN, WHY),
    rule: 'Limited liability and transferable shares mark a company.',
  },
  {
    id: 'firm',
    text: '{a} and {b} agree to carry on a business together. It is not a legal person apart from them, and each is an agent of the other for the business.',
    answer: FIRM,
    wrong: formWrong(COMPANY, HUF, CO_OWN, WHY),
    rule: 'An agreement, mutual agency and no separate legal personality mark a firm.',
  },
  {
    id: 'family',
    text: '{a} and {b} belong to a business by birth into a family, and the senior member, {x}, alone manages it for everyone.',
    answer: HUF,
    wrong: formWrong(FIRM, COMPANY, CO_OWN, WHY),
    rule: 'Membership by birth and management by the karta mark a Hindu undivided family business.',
  },
  {
    id: 'joint',
    text: '{a} and {b} hold a plot of land jointly and carry on no business with it. Either may sell the share held to an outsider without asking the other.',
    answer: CO_OWN,
    wrong: formWrong(FIRM, COMPANY, HUF, WHY),
    rule: 'Joint holding of property, no business and a freely transferable share mark co-ownership.',
  },
  {
    id: 'club',
    text: '{a} and {b} are members of a body formed to provide recreation for its members and not to earn profit. A change in its membership does not affect its existence, and neither of them has any interest in its property.',
    answer: CLUB,
    wrong: formWrong(FIRM, COMPANY, CO_OWN, WHY),
    rule: 'A purpose other than profit, no member’s interest in the property, and existence unaffected by a change of members mark a club.',
  },
  {
    id: 'association',
    text: '{a} and {b} belong to a charitable society that grew out of a social cause. It has no motive to earn profits and share them, and does not enter into any business for gain.',
    answer: ASSOCIATION,
    wrong: formWrong(FIRM, COMPANY, CO_OWN, WHY),
    rule: 'A social cause, with no business for gain and no motive to share profits, marks an association and not a partnership.',
  },
];

const mcqFormTemplate = bankMcq({
  id: 'L15.mcq-form-of-business',
  conceptId: 'c3',
  difficulty: 'easy',
  ask: 'Which of these do the features describe?',
  scenarios: formScenarios,
  key: { separate: COMPANY, limited: COMPANY, firm: FIRM, family: HUF, joint: CO_OWN, club: CLUB, association: ASSOCIATION },
  hints: ['Look at how it comes into being, its purpose, who may act for it, and whether it is a person in law.'],
  version: 2,
});

// ---------------------------------------------------------------- tf: firm and company (c3)

const companyEntries: TfEntry[] = [
  { id: 'person', text: 'A firm is not a legal person separate from its partners, while a company is separate from its members.', answer: true, reason: 'The word firm is only a collective name for the partners, while incorporation makes a company a legal person of its own.', mistake: 'Treated a firm like a company.', why: 'Only incorporation creates a separate legal person.' },
  { id: 'agent', text: 'A partner is an agent of the other partners, but a shareholder is not an agent of the company merely by being a shareholder.', answer: true, reason: 'Mutual agency is built into a partnership by Section 4; a shareholder holds shares and does not act for the company.', mistake: 'Carried mutual agency over to shareholders.', why: 'A company acts through its Board and officers.' },
  { id: 'limit', text: `A group of more than ${MAX} persons, the limit prescribed from ${MAX_FROM}, cannot run a business for gain as a partnership unless it is formed under some other law.`, answer: true, reason: `Section 464 of the Companies Act, 2013 and the rule made under it bar such a body of more than ${MAX} persons unless it is registered as a company or formed under another law; professionals governed by special Acts are outside the bar.`, mistake: 'Thought a partnership has no upper limit.', why: 'The limit comes from the Companies Act, 2013, not from the Partnership Act.' },
  { id: 'ceiling', text: `Section 464 of the Companies Act, 2013 lets the number of partners be prescribed up to a ceiling of 100, and the number prescribed from ${MAX_FROM} is ${MAX} persons.`, answer: true, reason: `The Act itself sets only the ceiling of 100; the rule made under it has prescribed ${MAX}, so ${MAX} is the working limit.`, mistake: 'Took the ceiling for the limit in force.', why: 'The limit in force is the number prescribed by the rule.' },
  { id: 'profits', text: 'The profits of {firm}, a firm, must be distributed among the partners under the deed, while a company need not distribute all of its profits.', answer: true, reason: 'Partners take the firm’s profits as the deed provides; a company’s profits reach shareholders only when dividends are declared.', mistake: 'Treated dividends like a partner’s share.', why: 'A company decides how much of its profit to distribute.' },
  { id: 'club-agent', text: 'A partner is an agent of the other partners, but a member of a club is not an agent of the other members.', answer: true, reason: 'Mutual agency belongs to partnership; persons who form a club are members only, and do not act for one another.', mistake: 'Carried mutual agency over to a club.', why: 'A club has members, not partners.' },
  { id: 'succession', text: '{firm}, a firm, enjoys perpetual succession, like a company.', answer: false, reason: 'A company has perpetual succession; a firm, subject to contract between the partners, is dissolved by the death or insolvency of a partner.', mistake: 'Treated a firm like a company.', why: 'A firm depends on its partners.' },
  { id: 'club-interest', text: 'A member of a club has an interest in the property of the club, just as a partner has in the property of a firm.', answer: false, reason: 'A partner has an interest in the property of the firm; a member of a club has no interest in the property of the club.', mistake: 'Treated a club like a firm.', why: 'A club’s members have no such interest.' },
  { id: 'charity', text: 'A charitable institution may be floated as a partnership, because a partnership needs no business carried on for gain.', answer: false, reason: 'Section 4 needs a business and a sharing of its profits, so a charitable institution or a club cannot be floated in partnership; a company, however, may be formed for non-economic purposes.', mistake: 'Left out the business and its gain.', why: 'Partnership exists to share the profits of a business.' },
  { id: 'liability', text: 'The liability of {a}, a partner in {firm}, is limited to the capital that {a} agreed to bring in.', answer: false, reason: 'A partner’s liability for the debts of the firm is unlimited; limited liability belongs to shareholders of a company limited by shares.', mistake: 'Gave a partner the protection of a shareholder.', why: 'A firm has no legal personality to stand between the partner and the creditor.' },
  { id: 'registration', text: '{firm}, a firm, like a company, cannot exist until it is registered.', answer: false, reason: 'A company comes into being only on registration, but a firm arises from the agreement between the partners, and registering it is optional.', mistake: 'Treated a firm like a company.', why: 'A firm’s existence rests on contract, not on any filing.' },
  { id: 'property', text: 'The property of {firm}, a firm, belongs to the firm as a legal person separate from {a} and {b}, its partners.', answer: false, reason: 'A firm is not a separate legal person; its property belongs to the partners jointly.', mistake: 'Treated a firm like a company.', why: 'Only a company owns property as a person apart from its members.' },
];

const tfCompanyTemplate = bankTf({
  id: 'L15.tf-firm-and-company',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: companyEntries,
  key: { person: true, agent: true, limit: true, ceiling: true, profits: true, 'club-agent': true, liability: false, registration: false, property: false, succession: false, 'club-interest': false, charity: false },
  hints: ['Ask how each form arises, what it is for, who acts for it, and whether it is a person in law.'],
  version: 2,
});

// ---------------------------------------------------------------- long: compare (c2)

const notes = [
  {
    id: 'co-ownership',
    text: 'After a dispute over a jointly held building, {a} tells {b}: "We are co-owners, so we must be partners." Distinguish between partnership and co-ownership on five points.',
    steps: [
      'Formation: partnership arises only from an agreement; co-ownership may arise from an agreement or by operation of law, as on inheritance.',
      'Business and profit: partnership needs a business carried on to share its profits; co-ownership needs neither, and co-owners may merely hold property.',
      'Agency: a partner is an agent of the other partners; a co-owner is not an agent of the other co-owners.',
      'Transfer: a partner cannot make an outsider a partner without the consent of all the partners; a co-owner may transfer the share held without the consent of the others.',
      `Number and division: a partnership cannot exceed ${MAX} persons, the limit prescribed from ${MAX_FROM}, and a partner cannot demand division of the firm’s property while the firm continues; co-owners have no such limit, and a co-owner may ask for partition.`,
    ],
    summary: 'A partnership rests on a contract to run a business, with mutual agency; co-ownership is only the joint holding of property.',
  },
  {
    id: 'family',
    text: '{x} wants to know why a family business in {goods} run by a karta is not a firm. Distinguish between a partnership and a Hindu undivided family business on five points.',
    steps: [
      'Formation: partnership arises from a contract; a Hindu undivided family business arises from status, by birth into the family.',
      'Management: every partner may take part in the business and act for the firm; only the karta manages the family business and binds the family.',
      'Liability: a partner’s liability for the firm’s debts is unlimited; in the family business only the karta’s liability is unlimited, and the other coparceners are liable only to the extent of their share in the profits of the family business.',
      'Death: unless the partners agree otherwise, the death of a partner dissolves the firm; the death of a member does not end the family business.',
      `Governing law and number: a firm is governed by the Indian Partnership Act, 1932 and is limited to ${MAX} persons, the limit prescribed from ${MAX_FROM}; the family business is governed by Hindu law, and the limit does not apply to it.`,
    ],
    summary: 'A firm rests on a contract among equals with mutual agency; a family business rests on birth into the family and is managed by the karta.',
  },
  {
    id: 'company',
    text: '{a} and {b} are choosing between a partnership firm and a company for a business in {goods}. Distinguish between a partnership and a company on five points.',
    steps: [
      'Legal status: a firm has no legal personality apart from its partners; a company is a separate legal entity, distinct from its members.',
      'Agency: every partner is an agent of the firm and of the other partners; a member of a company is not an agent of the company or of the other members.',
      'Liability: a partner’s liability is unlimited; a shareholder’s liability in a company limited by shares is limited to any amount unpaid on the shares.',
      'Formation and existence: a firm needs no registration and is dissolved by the death or insolvency of a partner, unless agreed otherwise; a company must be registered and enjoys perpetual succession.',
      `Number: a partnership cannot exceed ${MAX} persons, the limit prescribed from ${MAX_FROM}; a private company may have up to 200 members, and a public company has no upper limit but needs at least seven.`,
    ],
    summary: 'A firm is a collective name for partners who are agents of one another and carry unlimited liability; a company is a separate person created by registration.',
  },
  {
    id: 'club',
    text: '{a} says that the members of a local sports club are in the same position as the partners of {firm}. Distinguish between a partnership and a club on five points.',
    steps: [
      'Purpose: a partnership is formed to earn profits from a business; a club is formed to promote a beneficial purpose such as health or recreation, and not to earn profit.',
      'Agency: a partner is an agent of the other partners; a member of a club is not an agent of the other members.',
      'Property: a partner has an interest in the property of the firm; a member of a club has no interest in the property of the club.',
      'Change of persons: a change in the partners affects the existence of the firm; a change in the membership does not affect the existence of a club.',
      `Number: a partnership cannot exceed ${MAX} persons, the limit prescribed from ${MAX_FROM}; that limit is for bodies formed for gain, so it does not reach a club formed without any aim of gain.`,
    ],
    summary: 'A partnership is a relation of agency formed to share the profits of a business; a club is a body of members with a purpose other than profit.',
  },
];

const longCompareTemplate = bankLongNote({
  id: 'L15.long-compare',
  conceptId: 'c2',
  difficulty: 'medium',
  notes,
  key: {
    'co-ownership': [/^Formation: .*operation of law/, /^Business and profit: /, /^Agency: .*not an agent/, /^Transfer: .*without the consent of the others/, /^Number and division: .*partition/],
    family: [/^Formation: .*status/, /^Management: .*karta/, /^Liability: .*only the karta/, /^Death: .*does not end/, /^Governing law and number: .*Hindu law/],
    company: [/^Legal status: .*separate legal entity/, /^Agency: .*not an agent/, /^Liability: .*limited to any amount unpaid/, /^Formation and existence: .*perpetual succession/, /^Number: .*at least seven/],
    club: [/^Purpose: .*not to earn profit/, /^Agency: .*not an agent/, /^Property: .*no interest/, /^Change of persons: .*does not affect/, /^Number: .*does not reach a club/],
  },
  hints: ['Take the same heads for both sides, such as formation, purpose, agency, liability, transfer and number.'],
  version: 2,
});

export const natureTemplates: Template[] = [
  mcqElementTemplate,
  tfDefinitionTemplate,
  mcqDeedTemplate,
  mcqCoOwnerTemplate,
  tfStatusTemplate,
  longCompareTemplate,
  mcqFormTemplate,
  tfCompanyTemplate,
] as Template[];
