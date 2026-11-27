/**
 * L17 dissolution: of the firm against of the partnership (c4, Section 39) and the modes (c5,
 * Sections 40 to 44). The case set and the case answer share three fact patterns.
 */
import type { CommonError, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, SILENT, bankMcq, bankTf, caseSteps, err, longTemplate, mcqItem, mcqOk, meta, optionText, pickVars, tfItem, type Body, type McqScenario, type TfEntry, type Vars } from './L17.shared';

// ---------------------------------------------------------------- mcq: firm or partnership (c4)

const D_FIRM = 'Dissolution of the firm: the partnership between all the partners ends';
const D_PART = 'Dissolution of the partnership only: the firm is reconstituted and carries on';
const D_NONE = 'No dissolution of any kind: the relations of the partners stay as they were';
const D_INSOLV = 'Insolvency of the firm, which the partners cannot avoid';

const dPart = (why: string, key?: true) => err(D_PART, 'Took the end of the firm for a mere change among the partners.', why, key);
const dFirm = (why: string, key?: true) => err(D_FIRM, 'Took a change among the partners for the end of the firm.', why, key);
const dNone = (why: string) => err(D_NONE, 'Thought nothing changes in law.', why);
const dInsolv = err(D_INSOLV, 'Mixed up dissolution with insolvency.', 'Nothing in the facts shows that the firm cannot pay its debts.');

const FIRM_OR_PARTNERSHIP: McqScenario[] = [
  {
    id: 'all-agree',
    text: '{p}, {q} and {r}, the partners of {firm}, all agree to close the business, sell its assets and go their separate ways.',
    answer: D_FIRM,
    wrong: [dPart('All the partners part, so no firm remains.', true), dNone('The partnership between all of them ends.'), dInsolv],
    rule: 'Section 39: the dissolution of partnership between all the partners of a firm is the dissolution of the firm.',
  },
  {
    id: 'retires',
    text: '{r} retires from {firm}. {p} and {q} carry on the same business under the same name and take over {r}’s share.',
    answer: D_PART,
    wrong: [dFirm('Only the relation with {r} ended; the firm carries on.', true), dNone('The relation between {r} and the others has ended.'), dInsolv],
    rule: 'The partnership ends only as regards the retiring partner; the others carry on, so the firm is reconstituted, not dissolved.',
  },
  {
    id: 'death-deed',
    text: '{r}, a partner of {firm}, dies. The partnership deed says the firm shall continue between the surviving partners, {p} and {q}, and they carry on the business.',
    answer: D_PART,
    wrong: [dFirm('Section 42 applies subject to contract, and this deed says the firm continues.', true), dNone('The relation with {r} has ended.'), dInsolv],
    rule: 'Section 42(c) is subject to contract: under this deed the firm is not dissolved by the death, and only {r}’s relation with the others ends.',
  },
  {
    id: 'death-silent',
    text: '{r} dies. {r} was one of the three partners of {firm}, and the partners have no contract about the death of a partner.',
    answer: D_FIRM,
    wrong: [dPart('With no contract to the contrary, the death dissolves the firm.', true), dNone('A death changes the relations of the partners.'), dInsolv],
    rule: 'Section 42(c): subject to contract, a firm is dissolved by the death of a partner. There is no contract here, so the firm itself is dissolved.',
  },
  {
    id: 'court',
    text: 'On the suit of {p}, the court orders that {firm} be dissolved.',
    answer: D_FIRM,
    wrong: [dPart('The court’s order ends the firm, not just one partner’s place in it.', true), dNone('The order takes effect.'), dInsolv],
    rule: 'Section 44 lets the court dissolve the firm. The court’s power is over the firm as a whole.',
  },
  {
    id: 'expelled',
    text: 'Using a power in the deed, in good faith, {p} and {q} expel {r} from {firm}, and carry on the business between themselves.',
    answer: D_PART,
    wrong: [dFirm('{p} and {q} carry on, so the firm is reconstituted.', true), dNone('The relation with {r} has ended.'), dInsolv],
    rule: 'The expulsion ends the partnership only as regards {r}; the firm carries on between {p} and {q}.',
  },
];

const FOP_KEY: Record<string, string> = { 'all-agree': D_FIRM, retires: D_PART, 'death-deed': D_PART, 'death-silent': D_FIRM, court: D_FIRM, expelled: D_PART };

export const mcqFirmOrPartnershipTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-firm-or-partnership',
  conceptId: 'c4',
  difficulty: 'easy',
  ask: 'What has happened in law?',
  scenarios: FIRM_OR_PARTNERSHIP,
  key: FOP_KEY,
  hints: ['Do all the partners part company, or do some of them carry on the firm?'],
});

// ---------------------------------------------------------------- tf: firm or partnership (c4)

const FOP_STATEMENTS: TfEntry[] = [
  { id: 'def', text: 'The dissolution of partnership between all the partners of a firm is called the dissolution of the firm.', answer: true, reason: 'That is the definition in Section 39.', mistake: 'Did not know the definition.', why: 'Section 39 gives the phrase exactly this meaning.' },
  { id: 'reconstitute', text: '{r} retires from {firm}, and {p} and {q} carry on the business. The firm is not dissolved.', answer: true, reason: 'Only the partnership with the retiring partner ends; the others carry on, so the firm is reconstituted.', mistake: 'Thought any retirement dissolves the firm.', why: 'The firm ends only when all the partners part.' },
  { id: 'books', text: 'On the dissolution of a firm the business is wound up and its books are finally closed.', answer: true, reason: 'The firm comes to an end, so its affairs are wound up, its accounts are settled and its books are closed.', mistake: 'Thought the firm’s books carry on after dissolution.', why: 'After dissolution there is only winding up.' },
  { id: 'court-partnership', text: 'A court can dissolve a firm, on the grounds in Section 44, at the suit of a partner.', answer: true, reason: 'Section 44 gives the court this power, on the listed grounds.', mistake: 'Thought only the partners can end a firm.', why: 'A partner may ask the court for dissolution.' },
  { id: 'same', text: 'Every dissolution of partnership is also a dissolution of the firm.', answer: false, reason: 'If some partners carry on after another leaves, the partnership with that partner ends but the firm continues; only the parting of all the partners dissolves the firm.', mistake: 'Treated the two as one.', why: 'A firm can survive a change among its partners.' },
  { id: 'retire-ends', text: 'When {r} retires from {firm}, the firm is necessarily dissolved, although {p} and {q} carry on the business.', answer: false, reason: 'The retirement ends only the partnership with {r}; {p} and {q} carry on, so the firm is reconstituted.', mistake: 'Thought any retirement dissolves the firm.', why: 'The firm ends only when all the partners part.' },
  { id: 'firm-continues', text: 'After the dissolution of a firm, the firm carries on its ordinary business with new customers as before.', answer: false, reason: 'After dissolution the partners’ authority continues only so far as needed to wind up the firm’s affairs and finish what was begun (Section 47).', mistake: 'Thought business goes on as usual.', why: 'Dissolution leads to winding up, not to new business.' },
  { id: 'needs-court', text: 'A firm can be dissolved only by an order of the court.', answer: false, reason: 'A firm can also be dissolved by agreement, compulsorily, on certain contingencies, and by notice of a partnership at will (Sections 40 to 43).', mistake: 'Thought the court is the only route.', why: 'Most firms end without a court.' },
];

const FOP_VERDICTS: Record<string, boolean> = { def: true, reconstitute: true, books: true, 'court-partnership': true, same: false, 'retire-ends': false, 'firm-continues': false, 'needs-court': false };

export const tfFirmOrPartnershipTemplate = bankTf({
  id: 'L17.tf-firm-or-partnership',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: FOP_STATEMENTS,
  key: FOP_VERDICTS,
  version: 2,
  hints: ['The firm ends only when all the partners part; otherwise it is reconstituted.'],
});

// ---------------------------------------------------------------- long: the difference (c4)

const DISTINGUISH_PROMPTS = [
  (v: Vars) => `${v.p} says that when ${v.r} leaves ${v.firm} the firm must be closed. Distinguish between the dissolution of a partnership and the dissolution of a firm.`,
  (v: Vars) => `Explain to the partners of ${v.firm} how the dissolution of a firm differs from the dissolution of a partnership.`,
  (v: Vars) => `${v.q} uses "dissolution of the firm" and "dissolution of the partnership" as if they meant the same. Show the difference.`,
];

export const longDistinguishTemplate = longTemplate({
  id: 'L17.long-firm-or-partnership',
  conceptId: 'c4',
  difficulty: 'medium',
  marks: 4,
  version: 2,
  build: (v, rng) => ({
    prompt: rng.pick(DISTINGUISH_PROMPTS)(v),
    hints: ['Compare the two on what ends, what happens to the business, the books, and the court’s part.'],
    working: 'Take four points of difference in turn, stating each for the firm and for the partnership.',
    explanation: 'Dissolution of the firm ends the relation among all the partners and closes the business; dissolution of the partnership changes the relation of one or more partners, and the firm carries on.',
    steps: [
      { text: 'Meaning: dissolution of a firm is the ending of the partnership between all the partners (Section 39); dissolution of a partnership is the ending of the relation of one or more partners with the others, as on retirement.', marks: 1 },
      { text: 'Business: on dissolution of a firm the business stops and is wound up; on dissolution of a partnership the remaining partners carry on, so the firm is reconstituted.', marks: 1 },
      { text: 'Accounts: on dissolution of a firm the assets are realised, the debts paid and the books finally closed; on dissolution of a partnership the books continue, the assets and liabilities are revalued, and only the outgoing partner’s account is settled.', marks: 1 },
      { text: 'Court: the court may order the dissolution of a firm on the grounds in Section 44; the dissolution of a partnership is not ordered by the court.', marks: 1 },
    ],
  }),
  check: () => [/^Meaning: dissolution of a firm .*Section 39/, /^Business: /, /^Accounts: /, /^Court: .*Section 44/],
});

// ---------------------------------------------------------------- mcq: the mode of dissolution (c5)

const M_AGREE = 'By agreement (Section 40)';
const M_COMP = 'Compulsory dissolution (Section 41)';
const M_CONT = 'On the happening of a contingency (Section 42)';
const M_NOTICE = 'By notice of a partnership at will (Section 43)';
const M_COURT = 'By the court (Section 44)';

const WHAT: Record<string, string> = {
  [M_AGREE]: 'agreement needs the consent of all the partners, or a contract between them',
  [M_COMP]: 'compulsory dissolution comes from the insolvency of all the partners, or all but one, or from an event making the business unlawful',
  [M_CONT]: 'the contingencies are expiry of a fixed term, completion of an adventure, and the death or insolvency of a partner',
  [M_NOTICE]: 'notice works only for a partnership at will',
  [M_COURT]: 'the court acts only on a partner’s suit',
};

const m = (mode: string, mistake: string, key?: true) => err(mode, mistake, `Not here: ${WHAT[mode] ?? ''}.`, key);

const MODE_CASES: McqScenario[] = [
  {
    id: 'agree',
    text: 'All the partners of {firm} sign a letter agreeing to end the firm on 31 March.',
    answer: M_AGREE,
    wrong: [m(M_NOTICE, 'Took a joint agreement for a notice.', true), m(M_CONT, 'Saw a date and thought of a fixed term.'), m(M_COURT, 'Thought a firm needs a court to end it.')],
    rule: 'Section 40: a firm may be dissolved with the consent of all the partners or in accordance with a contract between them.',
  },
  {
    id: 'insolvent',
    text: 'All the partners of {firm}, {p}, {q} and {r}, are adjudicated insolvent.',
    answer: M_COMP,
    wrong: [m(M_CONT, 'Took this for the insolvency of one partner.', true), m(M_AGREE, 'Saw no agreement in the facts yet chose it.'), m(M_COURT, 'Thought only a court can act on insolvency.')],
    rule: 'Section 41(a): a firm is dissolved by the adjudication of all the partners, or of all the partners but one, as insolvent.',
  },
  {
    id: 'unlawful',
    text: 'A new law bans the only business that {firm} carries on.',
    answer: M_COMP,
    wrong: [m(M_COURT, 'Thought a court must stop an unlawful business.', true), m(M_CONT, 'Took the ban for a contingency.'), m(M_AGREE, 'Saw no agreement in the facts yet chose it.')],
    rule: 'Section 41(b): a firm is dissolved by any event that makes it unlawful for its business to be carried on.',
  },
  {
    id: 'term',
    text: '{firm} was formed for a fixed term of five years. The five years have ended. The partners have no contract about the point.',
    answer: M_CONT,
    wrong: [m(M_AGREE, 'Thought the original deed is an agreement to dissolve.', true), m(M_NOTICE, 'Thought a notice is needed to end a fixed term.'), m(M_COMP, 'Took a date for an event that makes business unlawful.')],
    rule: 'Section 42(a): subject to contract, a firm constituted for a fixed term is dissolved by the expiry of that term.',
  },
  {
    id: 'adventure',
    text: '{firm} was formed only to build one flyover. The flyover is complete and handed over. The partners have no contract about the point.',
    answer: M_CONT,
    wrong: [m(M_COMP, 'Thought the firm must end by law whatever the partners agree.', true), m(M_AGREE, 'Thought finishing the work is an agreement.'), m(M_NOTICE, 'Thought a notice is needed to end an adventure.')],
    rule: 'Section 42(b): subject to contract, a firm constituted to carry out an adventure or undertaking is dissolved by its completion.',
  },
  {
    id: 'death',
    text: '{r}, one of the three partners of {firm}, dies. The partners have no contract about the point.',
    answer: M_CONT,
    wrong: [m(M_COMP, 'Thought a death is a compulsory dissolution.', true), m(M_COURT, 'Thought a death needs a court order.'), m(M_NOTICE, 'Thought a notice is needed.')],
    rule: 'Section 42(c): subject to contract, a firm is dissolved by the death of a partner.',
  },
  {
    id: 'notice',
    text: 'The partnership of {firm} has no fixed term and no fixed undertaking. {p} writes to all the other partners saying that {p} intends to dissolve the firm.',
    answer: M_NOTICE,
    wrong: [m(M_AGREE, 'Thought the others’ consent is needed.', true), m(M_COURT, 'Thought a partner needs the court to leave.'), m(M_CONT, 'Took the notice for a contingency.')],
    rule: 'Section 43: where the partnership is at will, any partner may dissolve the firm by giving notice in writing to all the other partners of the intention to dissolve.',
  },
  {
    id: 'court',
    text: 'The firm of {p}, {q} and {r} has a term of five years, of which three remain. {q} becomes permanently incapable of working as a partner, and {p} files a suit asking that the firm be ended.',
    answer: M_COURT,
    wrong: [m(M_NOTICE, 'Used notice for a fixed-term firm.', true), m(M_CONT, 'Took the incapacity for a contingency.'), m(M_AGREE, 'Saw no agreement in the facts yet chose it.')],
    rule: 'Section 44(b): at the suit of a partner, the court may dissolve a firm on the ground that a partner other than the partner suing has become permanently incapable of performing the duties of a partner.',
  },
];

const MODE_KEY: Record<string, string> = { agree: M_AGREE, insolvent: M_COMP, unlawful: M_COMP, term: M_CONT, adventure: M_CONT, death: M_CONT, notice: M_NOTICE, court: M_COURT };

export const mcqModeTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-mode-of-dissolution',
  conceptId: 'c5',
  difficulty: 'easy',
  ask: 'How is the firm dissolved?',
  scenarios: MODE_CASES,
  key: MODE_KEY,
  hints: ['There are five modes: agreement, compulsory, contingencies, notice and the court.', 'Ask what brought the firm to its end.'],
});

// ---------------------------------------------------------------- tf: the modes (c5)

const MODE_STATEMENTS: TfEntry[] = [
  { id: 'consent', text: 'A firm may be dissolved with the consent of all its partners.', answer: true, reason: 'Section 40 allows dissolution with the consent of all the partners or in accordance with a contract between them.', mistake: 'Thought a firm needs a court to end it.', why: 'The partners who formed it can end it.' },
  { id: 'unlawful', text: 'An event that makes the whole business of {firm} unlawful dissolves the firm, whatever the partners have agreed.', answer: true, reason: 'Section 41(b) dissolves the firm compulsorily, and unlike Section 42 it is not subject to contract.', mistake: 'Thought the partners can agree to carry on an unlawful business.', why: 'No contract can keep an unlawful business alive.' },
  { id: 'subject', text: 'The partners of {firm} may agree that the death of a partner will not dissolve the firm.', answer: true, reason: 'Section 42 applies subject to contract between the partners, so they may agree that the firm continues.', mistake: 'Treated death as a compulsory dissolution.', why: 'The contingencies in Section 42 yield to a contract.' },
  { id: 'writing', text: 'A notice to dissolve a partnership at will must be in writing.', answer: true, reason: 'Section 43(1) requires notice in writing to all the other partners.', mistake: 'Thought an oral notice is enough.', why: 'Section 43 says notice in writing.' },
  { id: 'one-insolvent', text: 'The insolvency of one partner of {firm}, which has three partners, always dissolves the firm, whatever the deed says.', answer: false, reason: 'Section 42(d) makes the insolvency of a partner a dissolving event only subject to contract; Section 41(a) needs all the partners, or all but one, to be insolvent.', mistake: 'Treated one partner’s insolvency as compulsory dissolution.', why: 'A deed can keep the firm alive.' },
  { id: 'fixed-notice', text: '{p} may end a five-year partnership in its second year by giving written notice to the other partners.', answer: false, reason: 'Section 43 applies only to a partnership at will; a firm with a fixed term ends by agreement, contingency or the court.', mistake: 'Used notice for a fixed-term firm.', why: 'Only a partnership at will can be ended by notice.' },
  { id: 'all-consent-notice', text: 'A partner in a partnership at will needs the consent of the other partners to dissolve the firm.', answer: false, reason: 'Under Section 43 any partner can dissolve a partnership at will by notice in writing to all the other partners; no consent is needed.', mistake: 'Thought the others’ consent is needed.', why: 'Notice alone is enough for a partnership at will.' },
  { id: 'sick', text: 'A partner’s illness that keeps the partner away from the business for a few weeks is a ground for the court to dissolve the firm.', answer: false, reason: 'Section 44(b) needs a partner to have become permanently incapable; a temporary illness is no ground.', mistake: 'Treated a passing illness as incapacity.', why: 'The incapacity must be permanent.' },
  { id: 'notice-date', text: 'A notice dissolving a partnership at will, with no date in it, never takes effect.', answer: false, reason: 'Section 43(2): the firm is dissolved from the date mentioned in the notice or, if no date is mentioned, from the date the notice is communicated.', mistake: 'Thought a date is essential to the notice.', why: 'The date of communication fills the gap.' },
];

const MODE_VERDICTS: Record<string, boolean> = { consent: true, unlawful: true, subject: true, writing: true, 'one-insolvent': false, 'fixed-notice': false, 'all-consent-notice': false, 'notice-date': false, sick: false };

export const tfModesTemplate = bankTf({
  id: 'L17.tf-modes-of-dissolution',
  conceptId: 'c5',
  difficulty: 'easy',
  entries: MODE_STATEMENTS,
  key: MODE_VERDICTS,
  version: 2,
  hints: ['Section 42 is subject to contract; Section 41 is not.', 'Notice is for a partnership at will only, and must be in writing.'],
});

// ---------------------------------------------------------------- mcq: grounds before the court (c5)

const G_MIND = 'A partner has become of unsound mind (Section 44(a))';
const G_INCAP = 'A partner has become permanently incapable of performing the duties of a partner (Section 44(b))';
const G_CONDUCT = 'A partner is guilty of conduct likely to affect the business prejudicially (Section 44(c))';
const G_BREACH = 'A partner persistently breaks agreements on the management of the firm (Section 44(d))';
const G_TRANSFER = 'A partner has transferred the whole of the partner’s interest to a third party (Section 44(e))';
const G_LOSS = 'The business cannot be carried on except at a loss (Section 44(f))';
const G_JUST = 'It is just and equitable to dissolve the firm (Section 44(g))';

const g = (x: string, mistake: string, why: string, key?: true) => err(x, mistake, why, key);

const GROUND_CASES: McqScenario[] = [
  {
    id: 'mind',
    text: '{q}, a partner of {firm}, is found by doctors to be of unsound mind. {p} sues to dissolve the firm.',
    answer: G_MIND,
    wrong: [g(G_INCAP, 'Took unsound mind for permanent incapacity.', 'The Act has a separate clause for unsound mind.', true), g(G_CONDUCT, 'Treated an illness as misconduct.', 'Unsound mind is not misconduct.'), g(G_LOSS, 'Assumed a loss not in the facts.', 'The facts mention no loss.')],
    rule: 'Section 44(a): a partner of unsound mind is a ground, and the suit may be brought by that partner’s next friend or by any other partner.',
  },
  {
    id: 'incap',
    text: 'An accident leaves {q}, the partner who runs the workshop of {firm}, permanently unable to do a partner’s work, with no prospect of recovery. {p} sues to dissolve the firm.',
    answer: G_INCAP,
    wrong: [g(G_CONDUCT, 'Treated an accident as misconduct.', 'The incapacity is no one’s fault.', true), g(G_MIND, 'Took a physical disability for unsound mind.', 'The facts describe a physical incapacity.'), g(G_JUST, 'Went to the residual ground when a clause fits.', 'Section 44(b) covers these facts.')],
    rule: 'Section 44(b): a partner other than the partner suing has become in any way permanently incapable of performing the duties of a partner.',
  },
  {
    id: 'conduct',
    text: '{q}, a partner of {firm}, a firm of chartered accountants, is convicted of forging a client’s documents. {p} sues to dissolve the firm.',
    answer: G_CONDUCT,
    wrong: [g(G_BREACH, 'Took misconduct for a breach of the firm’s management agreements.', 'The act harms the standing of the business; it is not about the management agreements.', true), g(G_INCAP, 'Took misconduct for incapacity.', 'Nothing has made the partner incapable.'), g(G_TRANSFER, 'Saw no transfer in the facts yet chose it.', 'No interest has been transferred.')],
    rule: 'Section 44(c): a partner other than the partner suing is guilty of conduct likely to affect prejudicially the carrying on of the business, regard being had to its nature.',
  },
  {
    id: 'breach',
    text: 'Although the deed requires every cheque of {firm} to be signed jointly, {q} goes on drawing cheques alone and keeps no accounts, despite repeated protests. {p} sues to dissolve the firm.',
    answer: G_BREACH,
    wrong: [g(G_CONDUCT, 'Stopped at misconduct.', 'The facts show wilful, repeated breach of the agreements on management, which has its own clause.', true), g(G_LOSS, 'Assumed a loss not in the facts.', 'The facts mention no loss.'), g(G_TRANSFER, 'Saw no transfer in the facts yet chose it.', 'No interest has been transferred.')],
    rule: 'Section 44(d): a partner other than the partner suing wilfully or persistently commits breach of agreements relating to the management of the firm or the conduct of its business.',
  },
  {
    id: 'transfer',
    text: '{q} sells the whole of {q}’s interest in {firm} to {x}, an outsider. {p} sues to dissolve the firm.',
    answer: G_TRANSFER,
    wrong: [g(G_CONDUCT, 'Thought a sale of the interest must be misconduct.', 'The Act has a clause for this very event.', true), g(G_BREACH, 'Saw no agreement on management in the facts.', 'No such breach is stated.'), g(G_JUST, 'Went to the residual ground when a clause fits.', 'Section 44(e) covers these facts.')],
    rule: 'Section 44(e): a partner other than the partner suing has transferred the whole of the partner’s interest in the firm to a third party.',
  },
  {
    id: 'loss',
    text: '{firm} has lost money for six years. Its accountants report that the market has gone and the business can never again make a profit. {p} sues to dissolve the firm.',
    answer: G_LOSS,
    wrong: [g(G_JUST, 'Went to the residual ground when a clause fits.', 'Section 44(f) covers a business that can run only at a loss.', true), g(G_CONDUCT, 'Blamed a partner without facts.', 'No partner has misbehaved.'), g(G_INCAP, 'Blamed a partner without facts.', 'No partner is incapable.')],
    rule: 'Section 44(f): the business of the firm cannot be carried on save at a loss.',
  },
  {
    id: 'just',
    text: 'The two partners of {firm} have stopped speaking, each refuses to meet the other, and the business is at a standstill, though neither has broken any term of the deed. {q} sues to dissolve the firm.',
    answer: G_JUST,
    wrong: [g(G_BREACH, 'Assumed a breach the facts rule out.', 'Neither partner has broken any term of the deed.', true), g(G_LOSS, 'Assumed a loss not in the facts.', 'The facts mention no loss.'), g(G_CONDUCT, 'Blamed one partner.', 'The facts fix no misconduct on either.')],
    rule: 'Section 44(g): the court may dissolve a firm on any other ground that makes it just and equitable, such as a deadlock in the management.',
  },
];

const GROUND_KEY: Record<string, string> = { mind: G_MIND, incap: G_INCAP, conduct: G_CONDUCT, breach: G_BREACH, transfer: G_TRANSFER, loss: G_LOSS, just: G_JUST };

export const mcqCourtGroundTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-court-ground',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'On which ground in Section 44 can the court best dissolve the firm?',
  scenarios: GROUND_CASES,
  key: GROUND_KEY,
  hints: ['Pick the clause that fits the facts most closely.', 'The just and equitable ground is for what no other clause covers.'],
});

// ---------------------------------------------------------------- mcq: harder questions of mode (c5)

const HARD_CASES: McqScenario[] = [
  {
    id: 'two-insolvent',
    text: '{p} and {q} are the only partners of {firm}. Their deed says the firm shall survive the insolvency of a partner. {q} is adjudicated insolvent.',
    answer: 'The firm is dissolved compulsorily: all the partners but one are insolvent',
    wrong: [
      err('The firm continues, because the deed says so', 'Applied Section 42 where Section 41 governs.', 'Section 41(a) covers the insolvency of all the partners but one, and it is not subject to contract.', true),
      err('The firm is dissolved only if a court so orders', 'Thought a court order is needed.', 'Compulsory dissolution happens by law.'),
      err('The firm is dissolved only if {p} gives notice', 'Thought a notice is needed.', 'Section 41 needs no step by a partner.'),
    ],
    rule: 'Section 41(a): adjudication of all the partners but one as insolvent dissolves the firm. With two partners, one insolvency is enough, and Section 41 is not subject to contract.',
  },
  {
    id: 'three-insolvent',
    text: '{p}, {q} and {r} are the partners of {firm}. Their deed says the firm shall survive the insolvency of a partner. {r} is adjudicated insolvent.',
    answer: 'The firm is not dissolved: Section 42 yields to the deed',
    wrong: [
      err('The firm is dissolved compulsorily', 'Applied Section 41 to the insolvency of one partner out of three.', 'Section 41(a) needs all the partners, or all but one, to be insolvent.', true),
      err('The firm is dissolved despite the deed, under Section 42(d)', 'Forgot that Section 42 is subject to contract.', 'The deed displaces Section 42(d).'),
      err('The firm is dissolved, but only if the court agrees', 'Thought a court order is needed.', 'The deed settles the matter.'),
    ],
    rule: 'Section 42(d) dissolves a firm on a partner’s insolvency only subject to contract. Section 41(a) does not apply, because two partners stay solvent.',
  },
  {
    id: 'one-of-two',
    text: '{firm} runs two separate undertakings: a chit fund and a grocery. A new law bans the chit fund, and the grocery stays lawful.',
    answer: 'The firm is not dissolved by the ban as regards the grocery, which may go on',
    wrong: [
      err('The firm is dissolved as a whole by the ban', 'Missed the proviso to Section 41.', 'The illegality of one separate undertaking does not of itself dissolve the firm as to the lawful ones.', true),
      err('Both undertakings may go on, as the ban does not apply to a firm', 'Thought a firm is outside the ban.', 'The chit fund must stop.'),
      err('The grocery may go on only with the Registrar’s permission', 'Added a step the Act does not have.', 'The Act needs no such permission.'),
    ],
    rule: 'Proviso to Section 41: where more than one separate adventure or undertaking is carried on, the illegality of one or more shall not of itself cause the dissolution of the firm in respect of its lawful adventures and undertakings.',
  },
  {
    id: 'ban-deed',
    text: 'The deed of {firm} says the firm shall continue in all events. A new law then bans the firm’s only business.',
    answer: 'The firm is dissolved: Section 41 is not subject to contract',
    wrong: [
      err('The firm continues, because the deed says so', 'Thought a contract overrides Section 41.', 'Unlike Section 42, Section 41 has no words making it subject to contract.', true),
      err('The firm is dissolved only if a partner gives notice', 'Thought a notice is needed.', 'Compulsory dissolution happens by law.'),
      err('The firm is dissolved only if the court so orders', 'Thought a court order is needed.', 'Compulsory dissolution happens by law.'),
    ],
    rule: 'Section 41(b): an event that makes the business unlawful dissolves the firm, and the section is not subject to contract.',
  },
  {
    id: 'oral',
    text: 'The partnership of {firm} is at will. At a meeting, {p} tells {q} and {r} that {p} wants the firm dissolved, but writes nothing.',
    answer: 'The firm is not dissolved: the notice must be in writing',
    wrong: [
      err('The firm is dissolved from the day of the meeting', 'Accepted an oral notice.', 'Section 43(1) requires notice in writing.', true),
      err('The firm is dissolved a month later', 'Added a notice period.', 'The Act sets no such period.'),
      err('The firm is dissolved when the Registrar is told', 'Mixed up notice to partners with notice to the Registrar.', 'The notice under Section 43 goes to the other partners.'),
    ],
    rule: 'Section 43(1): a partnership at will is dissolved by notice in writing to all the other partners, and a spoken wish is not such a notice.',
  },
  {
    id: 'fixed',
    text: '{firm} was formed for a term of five years. In the second year {p} sends a written notice to all the other partners, dissolving the firm.',
    answer: 'The firm is not dissolved: notice works only for a partnership at will',
    wrong: [
      err('The firm is dissolved from the date of the notice', 'Used notice for a fixed-term firm.', 'Section 43 applies only to a partnership at will.', true),
      err('The firm is dissolved at the end of the financial year', 'Invented a date.', 'The Act has no such rule.'),
      err('The firm is dissolved if {p} pays the others compensation', 'Invented a way out.', 'The Act has no such rule.'),
    ],
    rule: 'Section 43 applies only to a partnership at will. A fixed-term firm ends by agreement, on expiry of the term, or through the court.',
  },
  {
    id: 'no-date',
    text: 'The partnership of {firm} is at will. On 5 June {p} posts a written notice of dissolution, with no date in it, to all the other partners, and all of them receive it on 8 June.',
    answer: 'The firm is dissolved from the date the notice is communicated',
    wrong: [
      err('The notice has no effect, as it states no date', 'Thought a date is essential.', 'Section 43(2) covers a notice with no date.', true),
      err('The firm is dissolved at the end of the financial year', 'Invented a date.', 'The Act has no such rule.'),
      err('The firm is dissolved only when the other partners consent', 'Thought consent is needed.', 'Notice alone dissolves a partnership at will.'),
    ],
    rule: 'Section 43(2): the firm is dissolved from the date mentioned in the notice or, if no date is mentioned, from the date of the communication of the notice.',
  },
];

const HARD_KEY: Record<string, string> = {
  'two-insolvent': 'The firm is dissolved compulsorily: all the partners but one are insolvent',
  'three-insolvent': 'The firm is not dissolved: Section 42 yields to the deed',
  'one-of-two': 'The firm is not dissolved by the ban as regards the grocery, which may go on',
  'ban-deed': 'The firm is dissolved: Section 41 is not subject to contract',
  oral: 'The firm is not dissolved: the notice must be in writing',
  fixed: 'The firm is not dissolved: notice works only for a partnership at will',
  'no-date': 'The firm is dissolved from the date the notice is communicated',
};

export const mcqModeComplexTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-is-the-firm-dissolved',
  conceptId: 'c5',
  difficulty: 'complex',
  ask: 'What is the position of the firm?',
  scenarios: HARD_CASES,
  key: HARD_KEY,
  hints: ['Section 41 overrides any contract; Section 42 gives way to one.', 'Notice works only for a partnership at will, and only in writing.'],
});

// ---------------------------------------------------------------- facts for the case set and the case answer (c5)

type CaseKind = 'fixed' | 'death' | 'misconduct';

function caseFacts(k: CaseKind, v: Vars): string {
  switch (k) {
    case 'fixed':
      return `${v.p}, ${v.q} and ${v.r} formed ${v.firm} for a fixed term of five years. In the second year, ${v.p} wants to leave and sends all the other partners a written notice saying the firm stands dissolved. ${v.q} and ${v.r} do not agree.`;
    case 'death':
      return `${v.p}, ${v.q} and ${v.r} are the partners of ${v.firm}. ${v.r} dies, and the deed says nothing about the death of a partner. ${v.p} and ${v.q} say the firm goes on as before.`;
    case 'misconduct':
      return `${v.p} and ${v.q} formed ${v.firm} for a term of ten years, of which seven remain. The deed requires both signatures on every cheque, but ${v.q} goes on signing alone, draws ${v.amt2} for personal use and ignores every protest. ${v.p} wants the firm ended, and ${v.q} refuses.`;
  }
}

const classify = (text: string): CaseKind | undefined => {
  if (/sends all the other partners a written notice saying the firm stands dissolved/.test(text)) return 'fixed';
  if (/dies, and the deed says nothing about the death of a partner/.test(text)) return 'death';
  if (/requires both signatures on every cheque/.test(text)) return 'misconduct';
  return undefined;
};

const SEC43 = 'Section 43: dissolution by notice of a partnership at will.';
const SEC42 = 'Section 42: dissolution on the happening of certain contingencies, subject to contract.';
const SEC41 = 'Section 41: compulsory dissolution.';
const SEC44 = 'Section 44: dissolution by the court.';
const SEC40 = 'Section 40: dissolution by agreement.';

interface CasePart {
  ask: string;
  correct: string;
  errors: CommonError<string>[];
  explain: string;
}

function setParts(k: CaseKind, v: Vars): [CasePart, CasePart] {
  const ask2 = 'Which section decides the case?';
  switch (k) {
    case 'fixed':
      return [
        {
          ask: `Has ${v.p}’s notice dissolved the firm?`,
          correct: 'No: a fixed-term firm cannot be dissolved by one partner’s notice.',
          errors: [
            err('Yes: any partner may dissolve any firm by written notice.', 'Used notice for a fixed-term firm.', 'Section 43 applies only to a partnership at will.', true),
            err(`Yes: ${v.p} cannot be forced to remain a partner, so the notice stands.`, 'Thought a partner’s wish to leave ends the firm.', 'The notice has no such effect; the routes are agreement or the court.'),
            err('Yes: the notice was in writing, and that is all the Act asks.', 'Stopped at the form of the notice.', 'The notice must also be in a partnership at will.'),
          ],
          explain: 'The firm has a fixed term, so the notice under Section 43 has no effect.',
        },
        {
          ask: ask2,
          correct: SEC43,
          errors: [
            err(SEC40, 'Treated one partner’s notice as an agreement.', 'The others do not agree.', true),
            err(SEC42, 'Thought of the fixed term ending.', 'The term has not ended.'),
            err(SEC41, 'Thought of compulsory dissolution.', 'No partner is insolvent and nothing has become unlawful.'),
          ],
          explain: 'Section 43 limits dissolution by notice to a partnership at will.',
        },
      ];
    case 'death':
      return [
        {
          ask: `Is the claim of ${v.p} and ${v.q} right?`,
          correct: `No: with no contract to the contrary, the death of ${v.r} dissolves the firm.`,
          errors: [
            err('Yes: two partners remain, so a firm remains.', 'Thought surviving partners keep the firm alive by themselves.', 'Without a contract, the death dissolves the firm; the survivors may form a new one.', true),
            err('Yes: a firm is dissolved only by a court.', 'Thought the court is the only route.', 'Section 42 works without a court.'),
            err('Yes: a firm is dissolved only by a written notice.', 'Thought a notice is needed.', 'A death dissolves the firm without notice.'),
          ],
          explain: 'Section 42(c) dissolves the firm, as the deed is silent.',
        },
        {
          ask: ask2,
          correct: SEC42,
          errors: [
            err(SEC41, 'Treated death as a compulsory dissolution.', 'Death is a contingency under Section 42, subject to contract.', true),
            err(SEC44, 'Thought a death needs a court.', 'No suit is needed.'),
            err(SEC40, 'Saw no agreement in the facts yet chose it.', 'No agreement is in the facts.'),
          ],
          explain: 'Section 42(c) applies, subject to contract.',
        },
      ];
    case 'misconduct':
      return [
        {
          ask: `Can ${v.p} get the firm ended before its term runs out, against ${v.q}’s wishes?`,
          correct: `Yes: ${v.p} can sue, and the court can dissolve the firm for ${v.q}’s persistent breach.`,
          errors: [
            err(`No: a fixed-term firm can end only when its term expires.`, 'Forgot the court’s power.', 'Section 44 lets the court dissolve a firm before its term ends.', true),
            err(`No: ${v.p} must wait for ${v.q} to consent.`, 'Thought consent is the only route.', 'The court can act without the consent of the partner at fault.'),
            err(`No: ${v.p} can only give notice under Section 43.`, 'Used notice for a fixed-term firm.', 'Section 43 applies only to a partnership at will.'),
          ],
          explain: `${v.q}’s wilful and persistent breach of the deed is a ground for the court to dissolve the firm.`,
        },
        {
          ask: ask2,
          correct: SEC44,
          errors: [
            err(SEC43, 'Used notice for a fixed-term firm.', 'Section 43 applies only to a partnership at will.', true),
            err(SEC42, 'Thought of the fixed term ending.', 'The term has not ended.'),
            err(SEC41, 'Thought of compulsory dissolution.', 'No event has made the business unlawful.'),
          ],
          explain: 'Section 44(d) gives the ground, and Section 44(c) may also apply.',
        },
      ];
  }
}

function variation(k: CaseKind, v: Vars, truth: boolean): { statement: string; reason: string; mistake: string; why: string } {
  switch (k) {
    case 'fixed':
      return {
        statement: truth
          ? `If the partnership had been at will, ${v.p}’s written notice to all the other partners would have dissolved the firm.`
          : `Even if the partnership had been at will, ${v.p}’s written notice to all the other partners would not have dissolved the firm without their consent.`,
        reason: 'Section 43: where the partnership is at will, any partner may dissolve the firm by notice in writing to all the other partners.',
        mistake: 'Thought the others’ consent is needed.',
        why: 'Notice alone is enough for a partnership at will.',
      };
    case 'death':
      return {
        statement: truth
          ? `If the deed had said that the firm shall continue on the death of a partner, ${v.r}’s death would not have dissolved the firm.`
          : `Even if the deed had said that the firm shall continue on the death of a partner, ${v.r}’s death would have dissolved the firm.`,
        reason: 'Section 42 applies subject to contract, so such a clause keeps the firm alive between the surviving partners.',
        mistake: 'Treated death as a compulsory dissolution.',
        why: 'The contingencies in Section 42 yield to a contract.',
      };
    case 'misconduct':
      return {
        statement: truth
          ? `${v.q}, the partner at fault, could not obtain dissolution by suing on the ground of ${v.q}’s own breach of the deed.`
          : `${v.q}, the partner at fault, could equally obtain dissolution by suing on the ground of ${v.q}’s own breach of the deed.`,
        reason: 'Section 44(d) speaks of a partner other than the partner suing, so no partner can rely on the partner’s own breach.',
        mistake: 'Overlooked the words "other than the partner suing".',
        why: 'A wrongdoer cannot use the wrong as a ground.',
      };
  }
}

const SET_ID = 'L17.set-case-dissolution';
const SET_VERSION = 1;
const SET_KINDS: CaseKind[] = ['fixed', 'death', 'misconduct'];

const SET_ANSWERS: Record<CaseKind, [RegExp, string]> = {
  fixed: [/^No: a fixed-term firm cannot/, SEC43],
  death: [/^No: with no contract to the contrary/, SEC42],
  misconduct: [/^Yes: .+ can sue, and the court can dissolve/, SEC44],
};

const judgeVariation = (text: string): boolean | undefined => {
  if (/^\(c\) If the partnership had been at will/.test(text)) return true;
  if (/^\(c\) Even if the partnership had been at will/.test(text)) return false;
  if (/^\(c\) If the deed had said/.test(text)) return true;
  if (/^\(c\) Even if the deed had said/.test(text)) return false;
  if (/could not obtain dissolution/.test(text)) return true;
  if (/could equally obtain dissolution/.test(text)) return false;
  return undefined;
};

export const setCaseDissolutionTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c5', 'set', 'complex', 6, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> {
    const v = pickVars(rng);
    const k = rng.pick(SET_KINDS);
    const [one, two] = setParts(k, v);
    const s = (n: number) => ({ setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n, conceptId: 'c5', difficulty: 'complex' as const });
    const truth = rng.bool();
    const w = variation(k, v, truth);
    const items: (McqQuestion | TfQuestion)[] = [
      mcqItem(rng, s(1), 2, `(a) ${one.ask}`, one.correct, one.errors, one.explain),
      mcqItem(rng, s(2), 2, `(b) ${two.ask}`, two.correct, two.errors, two.explain),
      tfItem(s(3), `(c) ${w.statement}`, truth, w.reason, w.mistake, w.why),
    ];
    return {
      prompt: { text: `Read the facts and answer all three parts.\n\n${caseFacts(k, v)}` },
      conventions: [ACT, SILENT],
      hints: ['Name the mode that fits the facts: agreement, compulsory, contingency, notice or the court.', 'Check whether the rule yields to a contract, and whether the partnership is at will.'],
      working: [
        { title: 'Part (a)', text: one.explain },
        { title: 'Part (b)', text: two.explain },
        { title: 'Part (c)', text: w.reason },
      ],
      explanation: `${one.explain} ${two.explain}`,
      items,
    };
  },
  verify(q) {
    const k = classify(q.prompt.text);
    if (k === undefined || q.items.length !== 3) return false;
    const [a, b, c] = q.items;
    const [reA, textB] = SET_ANSWERS[k];
    return (
      a?.kind === 'mcq' &&
      reA.test(optionText(a, a.answer)) &&
      mcqOk(a, optionText(a, a.answer)) &&
      b?.kind === 'mcq' &&
      mcqOk(b, textB) &&
      c?.kind === 'tf' &&
      judgeVariation(c.prompt.text.split('\n\n').at(-1) ?? '') === c.answer &&
      c.errors.every((e) => e.value !== c.answer) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long: the case answer with a variation limb (c5)

function caseAnswer(k: CaseKind, v: Vars) {
  switch (k) {
    case 'fixed':
      return {
        ask: `Has the firm been dissolved? What would be your answer if the partnership had been at will?`,
        provision: 'Under Section 43, where the partnership is at will, a firm may be dissolved by any partner giving notice in writing to all the other partners. Under Section 40 a firm may be dissolved with the consent of all the partners, and under Section 42(a) a fixed-term firm is dissolved by the expiry of the term.',
        facts: `The firm has a fixed term that has not ended, so it is not a partnership at will, and Section 43 does not apply. ${v.q} and ${v.r} do not consent, so Section 40 does not apply. The term has not expired.`,
        conclusion: `The firm has not been dissolved. ${v.p} may seek the consent of the others, or sue if a ground in Section 44 exists.`,
        variation: `In a partnership at will, ${v.p}’s written notice to all the other partners is enough under Section 43, and no consent is needed.`,
        variationConclusion: 'The firm would then be dissolved from the date in the notice or, if it gives none, from the date of its communication.',
      };
    case 'death':
      return {
        ask: `Is the claim of ${v.p} and ${v.q} valid? What would be your answer if the deed had said that the firm shall continue on the death of a partner?`,
        provision: 'Under Section 42(c), subject to contract between the partners, a firm is dissolved by the death of a partner.',
        facts: `${v.r} has died, and the deed is silent, so no contract displaces Section 42(c). That two partners remain does not keep this firm alive by itself.`,
        conclusion: `The claim fails: the firm is dissolved by ${v.r}’s death, and its accounts must be settled, though ${v.p} and ${v.q} may form a new firm.`,
        variation: `A clause that the firm shall continue is a contract to the contrary, which Section 42 allows, and the firm would continue with ${v.p} and ${v.q}.`,
        variationConclusion: `The firm would then not be dissolved, and only ${v.r}’s share would have to be settled with ${v.r}’s estate.`,
      };
    case 'misconduct':
      return {
        ask: `Advise ${v.p}. What would be your answer if it were ${v.q} who sued, relying on ${v.q}’s own breach of the deed?`,
        provision: 'Under Section 44, the court may, at the suit of a partner, dissolve a firm on the listed grounds, among them that a partner other than the partner suing wilfully or persistently commits breach of agreements relating to the management of the firm (Section 44(d)), or is guilty of conduct likely to affect the business prejudicially (Section 44(c)).',
        facts: `${v.q} keeps breaking the deed’s rule on cheques, has drawn money for personal use and ignores protests. That is a wilful and persistent breach of an agreement on management. A fixed term does not stop the court from acting, and notice under Section 43 is not open to ${v.p}.`,
        conclusion: `${v.p} should sue under Section 44, and the court can dissolve the firm in spite of ${v.q}’s refusal.`,
        variation: 'Sections 44(c) and 44(d) require the partner at fault to be a partner other than the partner suing, so a partner cannot rely on the partner’s own breach.',
        variationConclusion: `${v.q}’s suit on that ground would fail.`,
      };
  }
}

const LONG_RE: Record<CaseKind, [RegExp, RegExp, RegExp]> = {
  fixed: [/^Provision: Under Section 43/, /^Conclusion: The firm has not been dissolved/, /^Variation conclusion: The firm would then be dissolved/],
  death: [/^Provision: Under Section 42\(c\)/, /^Conclusion: The claim fails/, /^Variation conclusion: The firm would then not be dissolved/],
  misconduct: [/^Provision: Under Section 44/, /^Conclusion: .+ should sue under Section 44/, /^Variation conclusion: .+ suit on that ground would fail/],
};

export const longCaseDissolutionTemplate = longTemplate({
  id: 'L17.long-case-dissolution',
  conceptId: 'c5',
  difficulty: 'complex',
  marks: 7,
  conventions: [SILENT],
  build: (v, rng) => {
    const k = rng.pick(SET_KINDS);
    const a = caseAnswer(k, v);
    return {
      prompt: `${caseFacts(k, v)}\n\n${a.ask}`,
      hints: ['State the mode of dissolution the facts raise, with its section.', 'Apply it, conclude, then do the same for the changed facts.'],
      working: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.',
      explanation: `${a.conclusion} On the changed facts: ${a.variationConclusion}`,
      steps: caseSteps(a),
    };
  },
  check: (prompt) => {
    const k = classify(prompt);
    if (k === undefined) return undefined;
    const [provision, conclusion, end] = LONG_RE[k];
    return [provision, /^Facts applied: /, conclusion, /^Variation: /, end];
  },
});

export const dissolutionTemplates: Template[] = [
  mcqFirmOrPartnershipTemplate,
  tfFirmOrPartnershipTemplate,
  longDistinguishTemplate,
  mcqModeTemplate,
  tfModesTemplate,
  mcqCourtGroundTemplate,
  mcqModeComplexTemplate,
  setCaseDissolutionTemplate,
  longCaseDissolutionTemplate,
] as Template[];

