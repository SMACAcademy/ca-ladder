/**
 * L16 relations of partners to third parties: implied authority (c3: Sections 18 to 22), liability
 * (c4: Sections 23 to 27) and holding out (c5: Section 28).
 */
import type { CommonError, McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, NO_USAGE, bankLongCase, bankMcq, bankSet, bankTf, err, mcqBody, mcqOk, meta, pickVars, rupees, type Body, type LongCase, type McqScenario, type SetCase, type TfEntry } from './L16.shared';

// ---------------------------------------------------------------- mcq: which acts bind (c3)

const OUT = (clause: string, what: string): CommonError<string>[] => [
  err('Yes: the act was done in the firm name for the firm’s business.', 'Treated every act for the business as within implied authority.', `Section 19(2)(${clause}): unless a usage or custom of trade says otherwise, implied authority does not cover this act.`, true),
  err('Yes: a partner may do anything on behalf of the firm.', 'Read a partner’s agency as unlimited.', 'A partner is the firm’s agent for the business, within the limits of Sections 19 and 20.'),
  err('Yes: the other partners are taken to agree unless they object at once.', 'Assumed consent from silence.', `Nothing in the Act makes silence an authority to ${what}.`),
];

const IN: CommonError<string>[] = [
  err('No: a partner needs the consent of all the partners for each such act.', 'Thought each usual act needs consent.', 'Section 19(1): an act done to carry on the business in the usual way binds the firm.', true),
  err('No: only the managing partner can bind the firm.', 'Thought only one partner is the agent.', 'Section 18: every partner is an agent of the firm for the purposes of the business.'),
  err('No: the act binds only the partner who did it.', 'Treated the partner as acting alone.', 'The act is done for the firm in the usual way, so it binds the firm.'),
];

const ACTS: McqScenario[] = [
  { id: 'buy', text: '{a}, a partner in {firm}, dealers in {goods}, buys stock worth {amt} from {x} on credit in the firm name, as the firm usually does.', answer: 'Yes: buying stock is carrying on the firm’s business in the usual way.', wrong: IN, rule: 'Section 19(1): an act of a partner done to carry on, in the usual way, business of the kind carried on by the firm binds the firm.' },
  { id: 'sell', text: '{a}, a partner in {firm}, dealers in {goods}, sells stock worth {amt} to {x} in the firm name in the usual way.', answer: 'Yes: selling stock is carrying on the firm’s business in the usual way.', wrong: IN, rule: 'Section 19(1): an act of a partner done to carry on, in the usual way, business of the kind carried on by the firm binds the firm.' },
  { id: 'borrow', text: '{a}, a partner in {firm}, a trading firm dealing in {goods}, borrows {small} from {x} in the firm name to pay the firm’s suppliers.', answer: 'Yes: borrowing for the business is within the implied authority of a partner in a trading firm.', wrong: IN, rule: 'Section 19(1): the usual way of carrying on a trading business includes borrowing for it, so the act binds the firm.' },
  { id: 'lawyer', text: '{x} sues {firm}. {a}, a partner, engages a lawyer in the firm name to defend the suit.', answer: 'Yes: engaging a lawyer to defend a suit against the firm is within a partner’s implied authority.', wrong: IN, rule: 'Section 19(1): defending the firm is part of carrying on its business in the usual way. Admitting a liability in the suit would be a different matter, under Section 19(2)(e).' },
  { id: 'arbitration', text: '{a}, a partner in {firm}, agrees in the firm name with {x} to refer a dispute about the firm’s business to arbitration.', answer: 'No: implied authority does not cover submitting a dispute to arbitration.', wrong: OUT('a', 'refer a dispute to arbitration'), rule: 'Section 19(2)(a): implied authority does not empower a partner to submit a dispute relating to the business of the firm to arbitration.' },
  { id: 'bank', text: '{a}, a partner in {firm}, opens a banking account on behalf of the firm in {a}’s own name.', answer: 'No: implied authority does not cover opening a banking account for the firm in a partner’s own name.', wrong: OUT('b', 'open such an account'), rule: 'Section 19(2)(b): implied authority does not empower a partner to open a banking account on behalf of the firm in the partner’s own name.' },
  { id: 'compromise', text: '{x} owes {firm} {amt}. {a}, a partner, gives up part of the claim in the firm name and accepts less in full settlement.', answer: 'No: implied authority does not cover compromising or giving up a claim of the firm.', wrong: OUT('c', 'give up a claim'), rule: 'Section 19(2)(c): implied authority does not empower a partner to compromise or relinquish any claim or portion of a claim by the firm.' },
  { id: 'withdraw', text: '{firm} has filed a suit against {x}. {a}, a partner, withdraws the suit on behalf of the firm.', answer: 'No: implied authority does not cover withdrawing a suit filed on behalf of the firm.', wrong: OUT('d', 'withdraw a suit'), rule: 'Section 19(2)(d): implied authority does not empower a partner to withdraw a suit or proceeding filed on behalf of the firm.' },
  { id: 'admit', text: '{x} has sued {firm}. {a}, a partner, admits the firm’s liability in the suit.', answer: 'No: implied authority does not cover admitting a liability in a suit against the firm.', wrong: OUT('e', 'admit a liability in a suit'), rule: 'Section 19(2)(e): implied authority does not empower a partner to admit any liability in a suit or proceeding against the firm.' },
  { id: 'acquire', text: '{a}, a partner in {firm}, agrees in the firm name to buy a plot of land from {x} for {amt}.', answer: 'No: implied authority does not cover acquiring immovable property for the firm.', wrong: OUT('f', 'buy land'), rule: 'Section 19(2)(f): implied authority does not empower a partner to acquire immovable property on behalf of the firm.' },
  { id: 'transfer', text: '{a}, a partner in {firm}, agrees in the firm name to sell the firm’s godown to {x} for {amt}.', answer: 'No: implied authority does not cover transferring immovable property of the firm.', wrong: OUT('g', 'sell land or buildings'), rule: 'Section 19(2)(g): implied authority does not empower a partner to transfer immovable property belonging to the firm.' },
  { id: 'enter', text: '{a}, a partner in {firm}, signs an agreement on behalf of the firm to become a partner with {x} in a new venture.', answer: 'No: implied authority does not cover entering into partnership on behalf of the firm.', wrong: OUT('h', 'enter into a partnership'), rule: 'Section 19(2)(h): implied authority does not empower a partner to enter into partnership on behalf of the firm.' },
];

const ACTS_KEY: Record<string, string> = {
  buy: 'Yes: buying stock is carrying on the firm’s business in the usual way.',
  sell: 'Yes: selling stock is carrying on the firm’s business in the usual way.',
  borrow: 'Yes: borrowing for the business is within the implied authority of a partner in a trading firm.',
  lawyer: 'Yes: engaging a lawyer to defend a suit against the firm is within a partner’s implied authority.',
  arbitration: 'No: implied authority does not cover submitting a dispute to arbitration.',
  bank: 'No: implied authority does not cover opening a banking account for the firm in a partner’s own name.',
  compromise: 'No: implied authority does not cover compromising or giving up a claim of the firm.',
  withdraw: 'No: implied authority does not cover withdrawing a suit filed on behalf of the firm.',
  admit: 'No: implied authority does not cover admitting a liability in a suit against the firm.',
  acquire: 'No: implied authority does not cover acquiring immovable property for the firm.',
  transfer: 'No: implied authority does not cover transferring immovable property of the firm.',
  enter: 'No: implied authority does not cover entering into partnership on behalf of the firm.',
};

export const mcqImpliedAuthorityTemplate = bankMcq({
  id: 'L16.mcq-implied-authority',
  conceptId: 'c3',
  difficulty: 'easy',
  ask: 'Does the act fall within the partner’s implied authority?',
  scenarios: ACTS,
  key: ACTS_KEY,
  conventions: [NO_USAGE],
  version: 2,
  hints: ['Is this how the business is usually carried on, or is it one of the eight acts listed in Section 19(2)?'],
});

// ---------------------------------------------------------------- mcq: is the firm bound (c3)

const BOUND_NO: CommonError<string>[] = [
  err('Yes: every act of a partner binds the firm, whatever the circumstances.', 'Read a partner’s authority as unlimited.', 'Sections 20 and 22 set limits on when the act binds the firm.', true),
  err('Yes: the firm is bound because the amount is within its means.', 'Looked at the amount, not the authority.', 'The firm’s means play no part in the rule.'),
  err('Yes: the firm is bound because it deals in such goods.', 'Stopped at the nature of the business.', 'The usual business is only the first question.'),
];

const BOUND: McqScenario[] = [
  {
    id: 'restricted-unknown',
    text: 'The partners of {firm}, dealers in {goods}, agree among themselves that no partner shall buy goods above {small} alone. {a} buys {goods} worth {amt} from {x} in the firm name. {x} knows nothing of the restriction and knows {a} to be a partner.',
    answer: 'Yes: a private restriction does not bind a third party who does not know of it.',
    wrong: [
      err('No: {a} broke the restriction, so the act binds only {a}.', 'Let a private restriction defeat an outsider.', 'Section 20: the act within implied authority binds the firm unless the third party knows of the restriction.', true),
      err('No: {x} should have asked to see the partnership agreement.', 'Put a duty of enquiry on the outsider.', 'Section 20 asks what the outsider knows, not what the outsider could have found out.'),
      err('No: a partner can never buy above an agreed limit.', 'Treated the limit as absolute against everyone.', 'The limit binds the partners among themselves.'),
    ],
    rule: 'Section 20: notwithstanding a restriction, an act within the implied authority binds the firm unless the person dealing knows of the restriction or does not know or believe that partner to be a partner.',
  },
  {
    id: 'restricted-known',
    text: 'The partners of {firm}, dealers in {goods}, agree among themselves that no partner shall buy goods above {small} alone. {a} buys {goods} worth {amt} from {x} in the firm name. {x} has been told of the restriction by {b}.',
    answer: 'No: {x} knew of the restriction, so the act does not bind the firm.',
    wrong: BOUND_NO,
    rule: 'Section 20: the act does not bind the firm where the person dealing with the partner knows of the restriction.',
  },
  {
    id: 'not-believed',
    text: 'The partners of {firm}, dealers in {goods}, agree among themselves that no partner shall buy goods above {small} alone. {a} buys {goods} worth {amt} from {x} in the firm name. {x} knows nothing of the restriction, but does not know or believe {a} to be a partner.',
    answer: 'No: {x} did not know or believe {a} to be a partner, so the act does not bind the firm.',
    wrong: BOUND_NO,
    rule: 'Section 20: the act does not bind the firm where the person dealing does not know or believe that partner to be a partner.',
  },
  {
    id: 'emergency',
    text: 'Fire breaks out in the godown of {firm} at night. {a} cannot reach the other partners and hires a salvage contractor, {x}, in the firm name for {small} to save the stock, as a prudent trader would do with such goods.',
    answer: 'Yes: in an emergency, a partner may do what a prudent person would do to protect the firm from loss.',
    wrong: [
      err('No: {a} had no consent from the other partners.', 'Required consent in an emergency.', 'Section 21 gives the authority for this very case.', true),
      err('No: hiring a salvage contractor is not part of the firm’s usual business.', 'Stopped at Section 19.', 'Section 21 gives a separate authority in an emergency.'),
      err('No: the emergency authority covers only expenses up to the firm’s cash in hand.', 'Invented a money limit.', 'The test is what a person of ordinary prudence would do.'),
    ],
    rule: 'Section 21: a partner has authority, in an emergency, to do all such acts for protecting the firm from loss as would be done by a person of ordinary prudence, in the person’s own case, in similar circumstances; such acts bind the firm.',
  },
  {
    id: 'own-name',
    text: '{a}, a partner in {firm}, signs a contract with {x} in {a}’s own name to buy {goods}. Nothing in the contract or the circumstances shows any intention to bind the firm.',
    answer: 'No: an act binds the firm only if done in the firm name or in a manner showing an intention to bind it.',
    wrong: BOUND_NO,
    rule: 'Section 22: to bind a firm, an act or instrument must be done or executed in the firm name, or in any other manner expressing or implying an intention to bind the firm.',
  },
  {
    id: 'behalf',
    text: '{a}, a partner in {firm}, signs a usual order for {goods} with {x} as "{a}, for and on behalf of {firm}".',
    answer: 'Yes: the words used show an intention to bind the firm.',
    wrong: [
      err('No: the act binds the firm only if the firm name alone is signed.', 'Thought only the firm name will do.', 'Section 22 also accepts any other manner expressing or implying an intention to bind the firm.', true),
      err('No: all the partners must sign an order.', 'Required every partner’s signature.', 'One partner’s act in the usual way binds the firm.'),
      err('No: {a}’s own name makes it {a}’s personal contract.', 'Looked only at the name, not the added words.', 'The added words show the partner signs for the firm.'),
    ],
    rule: 'Section 22: an act binds the firm if done in the firm name or in any other manner expressing or implying an intention to bind the firm.',
  },
];

const BOUND_KEY: Record<string, string> = {
  'restricted-unknown': 'Yes: a private restriction does not bind a third party who does not know of it.',
  'restricted-known': 'No: {x} knew of the restriction, so the act does not bind the firm.',
  'not-believed': 'No: {x} did not know or believe {a} to be a partner, so the act does not bind the firm.',
  emergency: 'Yes: in an emergency, a partner may do what a prudent person would do to protect the firm from loss.',
  'own-name': 'No: an act binds the firm only if done in the firm name or in a manner showing an intention to bind it.',
  behalf: 'Yes: the words used show an intention to bind the firm.',
};

export const mcqFirmBoundTemplate = bankMcq({
  id: 'L16.mcq-firm-bound',
  conceptId: 'c3',
  difficulty: 'medium',
  ask: 'Is the firm bound by the act?',
  scenarios: BOUND,
  key: BOUND_KEY,
  hints: ['Is the act within implied authority, or done in an emergency?', 'If the partners restricted the authority, what did the third party know? In what name was the act done?'],
});

// ---------------------------------------------------------------- tf: implied authority (c3)

const AUTHORITY_TF: TfEntry[] = [
  { id: 'agent', text: '{a}, a partner in {firm}, is an agent of the firm for the purposes of its business.', answer: true, reason: 'Section 18: subject to the Act, a partner is the agent of the firm for the purposes of the business of the firm.', mistake: 'Thought only a named manager is an agent of the firm.', why: 'Every partner is an agent of the firm.' },
  { id: 'extend', text: 'The partners of {firm} may, by contract between themselves, extend or restrict the implied authority of {a}.', answer: true, reason: 'Section 20 lets the partners, by contract between them, extend or restrict the implied authority of any partner.', mistake: 'Thought implied authority is fixed by the Act.', why: 'Section 20 lets the partners change it.' },
  { id: 'usage', text: 'A usage or custom of trade can give a partner in {firm} authority to do an act listed in Section 19(2).', answer: true, reason: 'The limits in Section 19(2) apply only in the absence of a usage or custom of trade to the contrary.', mistake: 'Read the list as absolute.', why: 'Section 19(2) opens with the words about usage or custom of trade.' },
  { id: 'emergency', text: 'In an emergency, {a} may bind {firm} by an act done to protect it from loss, if a person of ordinary prudence would have done the same.', answer: true, reason: 'Section 21 gives a partner this authority, and such acts bind the firm.', mistake: 'Thought consent is needed even in an emergency.', why: 'Section 21 gives the authority.' },
  { id: 'open-bank', text: 'Unless a usage of trade says otherwise, {a} may by implied authority open a banking account on behalf of {firm} in {a}’s own name.', answer: false, reason: 'Section 19(2)(b): in the absence of a usage or custom of trade to the contrary, implied authority does not empower a partner to do this.', mistake: 'Forgot the list in Section 19(2).', why: 'This is one of the eight excluded acts.' },
  { id: 'restriction-all', text: 'A private restriction on {a}’s implied authority binds every person who deals with {firm}, whether or not that person knows of it.', answer: false, reason: 'Section 20: despite the restriction, an act within implied authority binds the firm unless the other person knows of the restriction or does not know or believe that partner to be a partner.', mistake: 'Let a private arrangement bind an outsider.', why: 'The outsider’s knowledge decides.' },
  { id: 'land', text: 'Unless a usage of trade says otherwise, {a} may by implied authority sell the shop building owned by {firm}.', answer: false, reason: 'Section 19(2)(g): implied authority does not empower a partner to transfer immovable property belonging to the firm.', mistake: 'Treated land like stock in trade.', why: 'Immovable property is excluded both ways.' },
  { id: 'new-partner', text: 'Unless a usage of trade says otherwise, {a} may by implied authority enter into a partnership with {x} on behalf of {firm}.', answer: false, reason: 'Section 19(2)(h): implied authority does not empower a partner to enter into partnership on behalf of the firm.', mistake: 'Thought a partner can commit the firm to any venture.', why: 'This is one of the eight excluded acts.' },
];

const AUTHORITY_TF_KEY: Record<string, boolean> = { agent: true, extend: true, usage: true, emergency: true, 'open-bank': false, 'restriction-all': false, land: false, 'new-partner': false };

export const tfImpliedAuthorityTemplate = bankTf({
  id: 'L16.tf-implied-authority',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: AUTHORITY_TF,
  key: AUTHORITY_TF_KEY,
  hints: ['Recall Sections 18 to 21: agency, implied authority and its list of excluded acts, restriction, and emergency.'],
});

// ---------------------------------------------------------------- set: the authority case (c3)

const YES_USUAL = 'Yes: buying stock is carrying on the firm’s business in the usual way.';
const NOT_USUAL_WRONG: CommonError<string>[] = [
  err('Yes: the act was done in the firm name for the firm’s business.', 'Treated every act for the business as within implied authority.', 'Section 19(2) takes this act out of implied authority.', true),
  err('Yes: a partner may do anything on behalf of the firm.', 'Read a partner’s agency as unlimited.', 'A partner’s implied authority has the limits in Section 19(2).'),
  err('Yes: the other partners are taken to agree unless they object.', 'Assumed consent from silence.', 'Silence gives no such authority.'),
];

const AUTHORITY_SET: SetCase[] = [
  {
    id: 'limit',
    text: '{a}, {b} and {c} are partners in {firm}, dealers in {goods}. They agree among themselves that no partner may place an order above {small} alone. {a} orders {goods} worth {amt} from {x} in the firm name. {x} has dealt with the firm for years, knows {a} to be a partner and knows nothing of the limit. The firm refuses to pay.',
    parts: [
      {
        ask: 'Leaving the private limit aside, is the order within {a}’s implied authority?',
        answer: YES_USUAL,
        wrong: [
          err('No: a partner needs the consent of all the partners for each purchase.', 'Thought each usual act needs consent.', 'Section 19(1): an act done to carry on the business in the usual way binds the firm.', true),
          err('No: only the managing partner can buy for the firm.', 'Thought only one partner is the agent.', 'Section 18: every partner is an agent of the firm.'),
          err('No: buying on credit is outside implied authority.', 'Added a limit the Act does not list.', 'Buying on credit is how this firm usually does business.'),
        ],
        explain: 'Buying goods of the kind the firm deals in is carrying on its business in the usual way (Section 19(1)).',
      },
      {
        ask: 'Is the firm bound to pay {x}?',
        answer: 'Yes: {x} did not know of the limit and knew {a} to be a partner.',
        wrong: [
          err('No: {a} broke the limit, so only {a} must pay.', 'Let a private restriction defeat an outsider.', 'Section 20: the restriction does not affect a person who does not know of it.', true),
          err('No: {x} should have asked to see the partnership agreement.', 'Put a duty of enquiry on the outsider.', 'Section 20 asks what the outsider knew.'),
          err('No: the firm need pay only up to the {small} limit.', 'Split the order at the limit.', 'The whole act binds the firm.'),
        ],
        explain: 'Section 20: an act within implied authority binds the firm despite a restriction, unless the other person knows of it or does not know or believe that partner to be a partner.',
      },
    ],
    variation: [
      { id: 'limit-t', text: 'If {x} had known of the limit when the order was placed, the firm would not be bound.', answer: true, reason: 'Section 20: the act does not bind the firm where the person dealing with the partner knows of the restriction.', mistake: 'Thought the firm is bound whatever the outsider knows.', why: 'Knowledge of the restriction takes the case outside the protection of Section 20.' },
      { id: 'limit-f', text: 'Even if {x} had known of the limit when the order was placed, the firm would be bound.', answer: false, reason: 'Section 20: the act does not bind the firm where the person dealing with the partner knows of the restriction.', mistake: 'Thought the firm is bound whatever the outsider knows.', why: 'Knowledge of the restriction takes the case outside the protection of Section 20.' },
    ],
  },
  {
    id: 'land',
    text: '{a}, {b} and {c} are partners in {firm}, dealers in {goods}. {a} signs an agreement in the firm name to buy a plot of land from {x} for {amt}, for a new godown. {b} and {c} are not consulted and refuse to go through with it.',
    parts: [
      { ask: 'Is the purchase within {a}’s implied authority?', answer: 'No: implied authority does not cover acquiring immovable property for the firm.', wrong: NOT_USUAL_WRONG, explain: 'Section 19(2)(f): implied authority does not empower a partner to acquire immovable property on behalf of the firm.' },
      {
        ask: 'Is the firm bound by the agreement?',
        answer: 'No: the act is outside implied authority, and {a} had no express authority.',
        wrong: [
          err('Yes: the land was wanted for the firm’s business.', 'Treated a business purpose as enough.', 'Section 19(2)(f) applies though the land is for the business.', true),
          err('Yes: {x} acted in good faith, so the firm must perform.', 'Thought the outsider’s good faith supplies the authority.', 'Section 19(2) sets what implied authority does not cover.'),
          err('Yes: the firm name was used, so the firm is bound.', 'Took the firm name as enough.', 'Section 22 gives the manner of binding the firm, not the authority.'),
        ],
        explain: 'No partner gave {a} authority, and implied authority stops short of this act, so the firm is not bound.',
      },
    ],
    variation: [
      { id: 'land-t', text: 'If {b} and {c} had expressly authorised {a} to buy the plot, the firm would be bound.', answer: true, reason: 'Section 19(2) limits only implied authority; an act done with express authority of the partners binds the firm.', mistake: 'Read Section 19(2) as a ban on the act itself.', why: 'The firm may do the act; a partner just cannot do it on implied authority alone.' },
      { id: 'land-f', text: 'Even if {b} and {c} had expressly authorised {a} to buy the plot, the firm would not be bound.', answer: false, reason: 'Section 19(2) limits only implied authority; an act done with express authority of the partners binds the firm.', mistake: 'Read Section 19(2) as a ban on the act itself.', why: 'The firm may do the act; a partner just cannot do it on implied authority alone.' },
    ],
  },
  {
    id: 'settle',
    text: '{a}, {b} and {c} are partners in {firm}, dealers in {goods}. {x} owes the firm {amt} for goods. Without telling {b} or {c}, {a} agrees in the firm name to accept {small} in full settlement of the claim. When they learn of it, {b} and {c} refuse to accept the settlement.',
    parts: [
      { ask: 'Is the settlement within {a}’s implied authority?', answer: 'No: implied authority does not cover compromising or giving up a claim of the firm.', wrong: NOT_USUAL_WRONG, explain: 'Section 19(2)(c): implied authority does not empower a partner to compromise or relinquish any claim or portion of a claim by the firm.' },
      {
        ask: 'May the firm still claim the balance from {x}?',
        answer: 'Yes: the settlement was outside {a}’s implied authority and does not bind the firm.',
        wrong: [
          err('No: {a} acted in the firm name, so the claim is settled.', 'Took the firm name as enough.', 'Section 19(2)(c) takes this act outside implied authority.', true),
          err('No: a partner who collects debts may also reduce them.', 'Stretched the power to collect into a power to give up.', 'Section 19(2)(c) separates the two.'),
          err('No: {x} acted in good faith, so {x} is free of the balance.', 'Thought good faith supplies the authority.', 'Good faith does not create authority the Act withholds.'),
        ],
        explain: 'The settlement does not bind the firm, so the firm keeps its claim for the balance.',
      },
    ],
    variation: [
      { id: 'settle-t', text: 'If a usage of the trade allowed a partner to settle such claims, {a}’s settlement could bind the firm.', answer: true, reason: 'The limits in Section 19(2) apply only in the absence of a usage or custom of trade to the contrary.', mistake: 'Read the list as absolute.', why: 'A usage or custom of trade can displace the limit.' },
      { id: 'settle-f', text: 'Even if a usage of the trade allowed a partner to settle such claims, {a}’s settlement could not bind the firm.', answer: false, reason: 'The limits in Section 19(2) apply only in the absence of a usage or custom of trade to the contrary.', mistake: 'Read the list as absolute.', why: 'A usage or custom of trade can displace the limit.' },
    ],
  },
];

export const setCaseAuthorityTemplate = bankSet({
  id: 'L16.set-case-authority',
  conceptId: 'c3',
  difficulty: 'complex',
  cases: AUTHORITY_SET,
  key: {
    limit: [YES_USUAL, 'Yes: {x} did not know of the limit and knew {a} to be a partner.'],
    land: ['No: implied authority does not cover acquiring immovable property for the firm.', 'No: the act is outside implied authority, and {a} had no express authority.'],
    settle: ['No: implied authority does not cover compromising or giving up a claim of the firm.', 'Yes: the settlement was outside {a}’s implied authority and does not bind the firm.'],
  },
  variationKey: { 'limit-t': true, 'limit-f': false, 'land-t': true, 'land-f': false, 'settle-t': true, 'settle-f': false },
  conventions: [NO_USAGE],
  version: 2,
  hints: ['First ask whether the act is within implied authority (Sections 19(1) and 19(2)).', 'Where the partners have restricted that authority, ask what the third party knew (Section 20).'],
});

// ---------------------------------------------------------------- long: the authority case (c3)

const AUTHORITY_LONG: LongCase[] = [
  {
    id: 'limit',
    text: '{a} and {b} are partners in {firm}, dealers in {goods}. They agree between themselves that neither will buy goods above {small} without the other’s consent. {a} buys {goods} worth {amt} in the firm name from {x}, who knows {a} to be a partner and knows nothing of the agreement. {b} refuses to let the firm pay.\n\nIs the firm liable to {x}? What would be your answer if {x} had known of the agreement when the goods were sold?',
    provision: 'Under Section 19(1), an act of a partner done to carry on, in the usual way, business of the kind carried on by the firm binds the firm. Under Section 20, partners may restrict a partner’s implied authority by contract, but an act within that authority still binds the firm unless the person dealing with the partner knows of the restriction or does not know or believe that partner to be a partner.',
    facts: 'Buying {goods} is the usual business of the firm, so it is within {a}’s implied authority. The agreement between {a} and {b} is a restriction, but {x} knew of no restriction and knew {a} to be a partner.',
    conclusion: 'The firm is liable to {x} for the {amt}.',
    variation: 'If {x} had known of the agreement, {x} would be a person who knows of the restriction, so the exception in Section 20 would apply.',
    variationConclusion: 'The firm would then not be bound, and {x} could not hold the firm liable.',
  },
  {
    id: 'land',
    text: '{a} and {b} are partners in {firm}, dealers in {goods}. {a} agrees in the firm name to buy a shop building from {x} for {amt}, without consulting {b}. No usage or custom of trade allows this. {b} refuses to go through with the purchase.\n\nIs the firm bound? What would be your answer if {b} had expressly authorised {a} to buy the building?',
    provision: 'Under Section 19(1), an act done to carry on the business in the usual way binds the firm. But under Section 19(2)(f), in the absence of a usage or custom of trade to the contrary, the implied authority of a partner does not empower the partner to acquire immovable property on behalf of the firm.',
    facts: 'The shop building is immovable property, no usage or custom of trade applies, and {a} had no authority from {b}. Using the firm name does not supply the authority.',
    conclusion: 'The firm is not bound by the agreement to buy the building.',
    variation: 'Section 19(2) limits only implied authority. With the express authority of {b}, the act would be done with the authority of all the partners.',
    variationConclusion: 'The firm would then be bound by the agreement.',
  },
  {
    id: 'bank',
    text: '{a} and {b} are partners in {firm}, dealers in {goods}. To collect the firm’s dues, {a} opens a banking account in {a}’s own name on behalf of the firm, without telling {b}. {b} says that {a} had no authority to do so. No usage or custom of trade applies.\n\nDid {a} have implied authority? What would be your answer if the two partners had agreed to extend {a}’s authority to cover such an account?',
    provision: 'Under Section 19(2)(b), in the absence of a usage or custom of trade to the contrary, the implied authority of a partner does not empower the partner to open a banking account on behalf of the firm in the partner’s own name. Under Section 20, the partners may by contract extend or restrict the implied authority of any partner.',
    facts: 'Opening an account in {a}’s own name on behalf of the firm is the very act listed in Section 19(2)(b), no usage or custom of trade applies, and nothing in the facts extends {a}’s authority.',
    conclusion: '{a} had no implied authority to open the account.',
    variation: 'Section 20 allows the partners, by contract between them, to extend a partner’s implied authority, so the agreement would cover the act.',
    variationConclusion: '{a} would then have authority to open the account.',
  },
];

export const longCaseAuthorityTemplate = bankLongCase({
  id: 'L16.long-case-authority',
  conceptId: 'c3',
  difficulty: 'complex',
  cases: AUTHORITY_LONG,
  key: {
    limit: [/Section 19\(1\).*Section 20/, /^Conclusion: The firm is liable/, /^Variation conclusion: The firm would then not be bound/],
    land: [/Section 19\(2\)\(f\)/, /^Conclusion: The firm is not bound/, /^Variation conclusion: The firm would then be bound/],
    bank: [/Section 19\(2\)\(b\).*Section 20/, /^Conclusion: \S+ had no implied authority/, /^Variation conclusion: \S+ would then have authority/],
  },
  hints: ['State the rule on implied authority, with its section, and any limit that applies.', 'Apply it to the facts, conclude, then do the same for the changed facts.'],
});

// ---------------------------------------------------------------- mcq: liability for acts (c4)

const LIABILITY: McqScenario[] = [
  {
    id: 'sleeping',
    text: '{firm} buys {goods} worth {amt} on credit from {x}, and the debt is unpaid. {c}, a partner, took no part in the purchase and says that {c} owes {x} nothing.',
    answer: '{c} is liable, jointly with the other partners and also severally, for all acts of the firm.',
    wrong: [
      err('Only the partner who placed the order is liable.', 'Tied liability to taking part in the act.', 'Section 25 makes every partner liable for all acts of the firm done while a partner.', true),
      err('{c} is liable only for {c}’s share of the debt.', 'Limited liability to the share in the profits.', 'Each partner is liable also severally, for the whole.'),
      err('{x} can look only to the firm’s assets, not to any partner.', 'Treated the firm like a company.', 'A partner’s liability is not limited to the firm’s assets.'),
    ],
    rule: 'Section 25: every partner is liable, jointly with all the other partners and also severally, for all acts of the firm done while a partner.',
  },
  {
    id: 'admission',
    text: 'In the ordinary course of business, {a} writes to {x} that {firm} owes {x} {small}. {b}, another partner, later denies the debt.',
    answer: 'The statement is evidence against the firm, because it was made in the ordinary course of business.',
    wrong: [
      err('The statement binds only {a}, who wrote it.', 'Treated it as a private statement.', 'Section 23 makes it evidence against the firm.', true),
      err('The statement has no effect unless all the partners sign it.', 'Required every partner to join.', 'One partner’s admission in the ordinary course of business is enough.'),
      err('The statement is final proof of the debt, and {b} cannot deny it.', 'Treated evidence as conclusive.', 'Section 23 makes it evidence, not final proof.'),
    ],
    rule: 'Section 23: an admission or representation made by a partner concerning the affairs of the firm is evidence against the firm, if made in the ordinary course of business.',
  },
  {
    id: 'notice',
    text: '{x} gives written notice of a defect in goods sold by {firm} to {a}, the partner who habitually acts in the business. {a} does not tell the other partners, who later claim that the firm had no notice.',
    answer: 'Notice to {a} operates as notice to the firm.',
    wrong: [
      err('The firm has no notice until every partner is told.', 'Required notice to all.', 'Section 24: notice to a partner who habitually acts in the business is enough.', true),
      err('Only {a} is taken to have notice.', 'Treated it as personal to the partner.', 'It operates as notice to the firm.'),
      err('The notice is good only if sent to the firm’s registered address.', 'Added a formality.', 'The Act asks who received it.'),
    ],
    rule: 'Section 24: notice to a partner who habitually acts in the business of the firm of any matter relating to its affairs operates as notice to the firm, except in the case of a fraud on the firm committed by or with the consent of that partner.',
  },
  {
    id: 'notice-fraud',
    text: '{a}, who habitually acts in the business of {firm}, and {x} together plan a fraud on the firm. {x} tells only {a} about a matter relating to the firm’s affairs, and the other partners learn of it much later.',
    answer: 'The firm is not taken to have notice, because of the fraud on the firm by that partner.',
    wrong: [
      err('Notice to {a} is always notice to the firm.', 'Forgot the exception.', 'Section 24 excepts a fraud on the firm committed by or with the consent of that partner.', true),
      err('Notice to any partner, working or not, is notice to the firm in every case.', 'Widened the rule.', 'Section 24 is limited to a partner who habitually acts, and has the fraud exception.'),
      err('The firm has notice, but only from the date of the fraud.', 'Invented a date rule.', 'The exception removes the notice altogether.'),
    ],
    rule: 'Section 24 excepts a fraud on the firm committed by or with the consent of the partner who received the notice.',
  },
];

const LIABILITY_KEY: Record<string, string> = {
  sleeping: '{c} is liable, jointly with the other partners and also severally, for all acts of the firm.',
  admission: 'The statement is evidence against the firm, because it was made in the ordinary course of business.',
  notice: 'Notice to {a} operates as notice to the firm.',
  'notice-fraud': 'The firm is not taken to have notice, because of the fraud on the firm by that partner.',
};

export const mcqLiabilityActsTemplate = bankMcq({
  id: 'L16.mcq-liability-acts',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: 'What is the position under the Act?',
  scenarios: LIABILITY,
  key: LIABILITY_KEY,
  hints: ['Sections 23 to 25 cover admissions, notice and the liability of every partner.'],
});

// ---------------------------------------------------------------- mcq: recovering from one partner (c4)

export const mcqJointSeveralTemplate: Template<McqQuestion> = {
  ...meta('L16.mcq-joint-several', 'c4', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const debt = rng.step(1200000, 6000000, 600000) / 10;
    // Either nothing has been paid, or the firm’s assets have paid a part of the debt.
    const paid = rng.pick([0, 1, 1]) * rng.step(1, 4, 1) * (debt / 10);
    const owed = debt - paid;
    const whole = rupees(owed);
    const situation =
      paid === 0
        ? `The firm has no assets left, and ${v.x} sues only ${v.c}.`
        : `The firm’s assets have been sold and ${rupees(paid)} paid to ${v.x}; nothing else is left. ${v.x} sues only ${v.c} for the rest.`;
    const unpaid = paid === 0 ? `the whole ${whole}` : `the whole unpaid ${whole} (${rupees(debt)} less ${rupees(paid)} received)`;
    return mcqBody(rng, {
      prompt: { text: `${v.a}, ${v.b} and ${v.c} are partners in ${v.firm}, sharing profits and losses in the ratio 3:2:1. The firm owes ${v.x} ${rupees(debt)} for goods supplied while all three were partners. ${situation}\n\nHow much can ${v.x} recover from ${v.c}?` },
      conventions: [ACT, `${v.c} has enough private means to pay any amount shown.`],
      hints: ['Section 25: is a partner liable jointly only, or also severally?', 'The ratio settles matters between the partners. Does it bind a creditor?'],
      working: [{ title: 'Apply the rule', text: `Section 25: every partner is liable jointly with the others and also severally, so ${v.x} may recover ${unpaid} from ${v.c}. ${v.c} may then look to the other partners for their shares.` }],
      explanation: `A creditor is not bound by the profit-sharing ratio. ${v.c} is severally liable for ${unpaid}.`,
      correct: whole,
      errors: [
        err(rupees(owed / 6), 'Limited the partner to the partner’s share of the loss.', 'The ratio works between the partners, not against a creditor.', true),
        err(rupees(owed / 3), 'Split the debt equally among the partners.', 'Section 25 makes each partner liable for the whole of what the firm still owes.'),
        err(rupees((owed * 5) / 6), 'Took the shares of the other two partners.', `${v.x} may recover the whole from ${v.c}, whose own share is not left out.`),
        ...(paid > 0 ? [err(rupees(debt), 'Ignored the amount already paid out of the firm’s assets.', `Only the unpaid ${whole} is still owed; ${v.x} cannot recover the paid part a second time.`)] : []),
      ],
    });
  },
  verify(q) {
    const debt = /owes .+? (₹ [\d,]+) for goods/.exec(q.prompt.text)?.[1];
    const paid = /sold and (₹ [\d,]+) paid to/.exec(q.prompt.text)?.[1];
    if (debt === undefined || !/in the ratio 3:2:1/.test(q.prompt.text)) return false;
    const n = (s: string) => Number(s.replace(/\D/g, ''));
    return mcqOk(q, rupees(n(debt) - (paid === undefined ? 0 : n(paid))));
  },
};

// ---------------------------------------------------------------- mcq: wrongful acts and misapplication (c4)

const WRONGFUL: McqScenario[] = [
  {
    id: 'van',
    text: 'While delivering goods for {firm}, {a}, a partner, drives the firm’s van carelessly and damages a car belonging to {x}, causing loss of {small}.',
    answer: 'The firm is liable to the same extent as {a}.',
    wrong: [
      err('Only {a} is liable, as the wrongful act was {a}’s alone.', 'Kept the wrong personal to the partner.', 'Section 26: the wrong was done in the ordinary course of the business.', true),
      err('The firm is liable only for half of the loss.', 'Split the loss between the firm and the partner.', 'The firm is liable to the same extent as the partner.'),
      err('The firm is liable only if the other partners agreed to the careless driving.', 'Required the authority of the partners.', 'Ordinary course of business is enough; authority is the other route.'),
    ],
    rule: 'Section 26: where, by the wrongful act or omission of a partner acting in the ordinary course of the business of a firm, or with the authority of the partners, loss or injury is caused to a third party, the firm is liable to the same extent as the partner.',
  },
  {
    id: 'private',
    text: 'On a family holiday in {a}’s own car, {a}, a partner in {firm}, carelessly damages a car belonging to {x}, causing loss of {small}.',
    answer: 'Only {a} is liable: the act was neither in the ordinary course of the business nor with the partners’ authority.',
    wrong: [
      err('The firm is liable, because {a} is a partner.', 'Thought a partner’s every wrong falls on the firm.', 'Section 26 needs the ordinary course of business or the partners’ authority.', true),
      err('All the partners are liable in equal shares.', 'Treated it as an act of the firm.', 'It is not an act of the firm at all.'),
      err('The firm is liable if {a} cannot pay.', 'Made the firm a guarantor.', 'The Act gives no such fall-back.'),
    ],
    rule: 'Section 26 reaches a wrongful act only where the partner acts in the ordinary course of the business or with the authority of the partners.',
  },
  {
    id: 'collect',
    text: '{a}, the partner who usually collects dues for {firm}, receives {small} from {x}, a customer, and keeps the money.',
    answer: 'The firm must make good the loss, as {a} acted within apparent authority.',
    wrong: [
      err('{x} must pay again, because the firm never received the money.', 'Put the loss on the customer.', 'Section 27(a): the firm is liable where a partner acting within apparent authority misapplies money from a third party.', true),
      err('Only {a} is liable, being the one who took the money.', 'Kept the wrong personal to the partner.', 'The firm is liable to make good the loss.'),
      err('The firm is liable only if the other partners knew of it.', 'Required knowledge.', 'Section 27 does not ask what the others knew.'),
    ],
    rule: 'Section 27(a): where a partner acting within the partner’s apparent authority receives money or property from a third party and misapplies it, the firm is liable to make good the loss.',
  },
  {
    id: 'custody',
    text: '{firm} stores goods for customers as its business. It receives goods worth {small} from {x} for storage. While they are in the firm’s custody, {b}, a partner, sells them and keeps the price.',
    answer: 'The firm must make good the loss, as the goods were misapplied while in its custody.',
    wrong: [
      err('Only {b} is liable, being the one who sold the goods.', 'Kept the wrong personal to the partner.', 'Section 27(b) makes the firm liable.', true),
      err('{x} bears the loss, having chosen to store the goods there.', 'Put the loss on the customer.', 'The firm received them in the course of its business.'),
      err('The firm is liable only for the storage charges.', 'Limited the liability to the charges.', 'The firm must make good the loss.'),
    ],
    rule: 'Section 27(b): where a firm in the course of its business receives money or property from a third party, and it is misapplied by a partner while in the custody of the firm, the firm is liable to make good the loss.',
  },
  {
    id: 'outside',
    text: '{firm} deals only in {goods}. {x} privately hands {a}, a partner, {small} to buy shares for {x}, knowing that this has nothing to do with the firm. {a} keeps the money.',
    answer: 'Only {a} is liable: {a} was not acting within apparent authority for the firm.',
    wrong: [
      err('The firm must make good the loss, because {a} is its partner.', 'Thought every wrong of a partner falls on the firm.', 'Section 27(a) needs apparent authority, and this was a private matter.', true),
      err('The firm is liable for half the loss.', 'Split the loss.', 'The firm is not liable at all.'),
      err('All the partners must contribute equally.', 'Treated it as an act of the firm.', 'The money never had anything to do with the firm.'),
    ],
    rule: 'Section 27 applies where a partner acts within apparent authority or the firm receives the money in the course of its business. Neither is true here.',
  },
];

const WRONGFUL_KEY: Record<string, string> = {
  van: 'The firm is liable to the same extent as {a}.',
  private: 'Only {a} is liable: the act was neither in the ordinary course of the business nor with the partners’ authority.',
  collect: 'The firm must make good the loss, as {a} acted within apparent authority.',
  custody: 'The firm must make good the loss, as the goods were misapplied while in its custody.',
  outside: 'Only {a} is liable: {a} was not acting within apparent authority for the firm.',
};

export const mcqWrongfulActTemplate = bankMcq({
  id: 'L16.mcq-wrongful-act',
  conceptId: 'c4',
  difficulty: 'complex',
  ask: 'Who bears the liability to the third party?',
  scenarios: WRONGFUL,
  key: WRONGFUL_KEY,
  hints: ['Was the partner acting in the ordinary course of the business, or with the partners’ authority?', 'For money or property, was the partner within apparent authority, or did the firm hold it in the course of business?'],
});

// ---------------------------------------------------------------- tf: liability (c4)

const LIABILITY_TF: TfEntry[] = [
  { id: 'several', text: 'A creditor of {firm} may recover the whole of a debt of the firm from {a} alone, for an act of the firm done while {a} was a partner.', answer: true, reason: 'Section 25: every partner is liable jointly with all the other partners and also severally for all acts of the firm done while a partner.', mistake: 'Thought a partner pays only a share.', why: 'Several liability covers the whole.' },
  { id: 'firm-wrong', text: 'The firm {firm} is liable for a loss caused to {x} by the wrongful act of {a}, done in the ordinary course of its business.', answer: true, reason: 'Section 26 makes the firm liable to the same extent as the partner.', mistake: 'Thought a wrong is personal to the wrongdoer.', why: 'The ordinary course of the business brings it to the firm.' },
  { id: 'admission', text: 'An admission by {a} concerning the affairs of {firm}, made in the ordinary course of business, is evidence against the firm.', answer: true, reason: 'Section 23 makes such an admission or representation evidence against the firm.', mistake: 'Thought it binds only the partner who made it.', why: 'Section 23 makes it evidence against the firm.' },
  { id: 'share-only', text: '{a}, a partner in {firm} with a one-fourth share in profits, is liable to the firm’s creditors for only one-fourth of its debts.', answer: false, reason: 'Section 25: each partner is liable jointly and also severally for all acts of the firm; the profit share matters only between the partners.', mistake: 'Applied the profit ratio to creditors.', why: 'Creditors are not bound by it.' },
  { id: 'unaware', text: 'The firm {firm} is not liable for a wrongful act of {a} in the ordinary course of its business if the other partners did not know of it.', answer: false, reason: 'Section 26 makes the firm liable where the partner acts in the ordinary course of the business, or with the partners’ authority; the first is enough.', mistake: 'Required the knowledge of the other partners.', why: 'The ordinary course of the business is enough.' },
  { id: 'firm-assets', text: 'A creditor of {firm} can look only to the assets of the firm and never to the private property of a partner.', answer: false, reason: 'Section 25 makes each partner personally liable, jointly and severally, for all acts of the firm.', mistake: 'Treated the firm like a company.', why: 'A partner’s liability has no limit of that kind.' },
];

const LIABILITY_TF_KEY: Record<string, boolean> = { several: true, 'firm-wrong': true, admission: true, 'share-only': false, unaware: false, 'firm-assets': false };

export const tfLiabilityTemplate = bankTf({
  id: 'L16.tf-liability',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: LIABILITY_TF,
  key: LIABILITY_TF_KEY,
  hints: ['Section 25 sets the partner’s liability; Section 26 sets the firm’s liability for a partner’s wrong.'],
});

// ---------------------------------------------------------------- mcq: holding out (c5)

const HOLDING: McqScenario[] = [
  {
    id: 'said',
    text: '{y} is not a partner in {firm}, but tells {x}: "I am a partner in {firm}." Relying on this, {x} supplies goods worth {amt} to the firm on credit, and the firm does not pay.',
    answer: 'Yes: {y} represented being a partner, and {x} gave credit on the faith of it.',
    wrong: [
      err('No: {y} never signed a partnership agreement.', 'Looked only at the true position.', 'Section 28(1) makes the person liable as a partner to the one who gave credit on the representation.', true),
      err('No: {y} has no share in the profits of the firm.', 'Applied the test of a real partnership.', 'Holding out does not depend on a share of profits.'),
      err('No: only the true partners can be liable for the firm’s debts.', 'Forgot Section 28.', 'The Act makes such a person liable as a partner.'),
    ],
    rule: 'Section 28(1): anyone who by words spoken or written or by conduct represents being a partner in a firm is liable as a partner to anyone who has on the faith of the representation given credit to the firm.',
  },
  {
    id: 'silent',
    text: 'In the presence of {y}, {a} introduces {y} to {x} as a partner in {firm}. {y} knows that this is untrue but says nothing. Relying on this, {x} gives the firm credit of {amt}.',
    answer: 'Yes: {y} knowingly permitted being represented as a partner.',
    wrong: [
      err('No: {y} said nothing, and only a statement by {y} can make {y} liable.', 'Required {y}’s own words.', 'Section 28(1) also covers knowingly permitting oneself to be represented as a partner.', true),
      err('No: {a} made the statement, so only {a} is liable.', 'Stopped at the person who spoke.', 'The person who stood by knowingly is liable too.'),
      err('No: {y} did not gain from the credit.', 'Asked whether the person gained.', 'Section 28 does not ask that.'),
    ],
    rule: 'Section 28(1): anyone who knowingly permits being represented as a partner is liable as a partner to anyone who has on the faith of the representation given credit to the firm.',
  },
  {
    id: 'reached',
    text: 'With {y}’s consent, {firm} prints {y}’s name as a partner on its letterhead, though {y} is not one. {x} sees a letter and gives the firm credit of {amt}. {y} never knew that the letter reached {x}.',
    answer: 'Yes: it does not matter whether {y} knew that the representation reached {x}.',
    wrong: [
      err('No: {y} did not know that {x} had seen the letter.', 'Required knowledge that it reached the creditor.', 'Section 28(1) applies whether or not the person knows that the representation has reached the one giving credit.', true),
      err('No: a printed letterhead is not a representation.', 'Limited it to spoken words.', 'Words written or conduct will do.'),
      err('No: {y} made no representation directly to {x}.', 'Required a direct statement.', 'Section 28(1) does not require it.'),
    ],
    rule: 'Section 28(1) applies whether the person represented does or does not know that the representation has reached the person giving credit.',
  },
  {
    id: 'no-credit',
    text: '{y} is not a partner in {firm}, but at a wedding tells {x} that {y} is one. {x} had already supplied goods worth {amt} to the firm on credit a month earlier, and the firm does not pay.',
    answer: 'No: {x} did not give credit on the faith of the representation.',
    wrong: [
      err('Yes: anyone who claims to be a partner is liable to everyone.', 'Dropped the need for reliance.', 'Section 28(1) protects only one who gave credit on the faith of the representation.', true),
      err('Yes: the statement was made to the very person who is owed the money.', 'Looked at the person, not the timing.', 'The credit came before the statement.'),
      err('Yes: {y} adopted the earlier debt by the statement.', 'Treated the statement as taking on the debt.', 'The credit did not rest on it.'),
    ],
    rule: 'Section 28(1) needs credit given on the faith of the representation. The credit here came before it.',
  },
  {
    id: 'unaware',
    text: 'Without {y}’s knowledge, {a} prints {y}’s name as a partner on the bills of {firm}. {y} never learns of this and does nothing to suggest being a partner. {x} sees a bill and gives the firm credit of {amt}.',
    answer: 'No: {y} neither made the representation nor knowingly permitted it.',
    wrong: [
      err('Yes: {x} relied on the bill, and that is enough.', 'Looked only at the creditor’s reliance.', 'Section 28(1) also needs a representation by the person, or knowing permission.', true),
      err('Yes: {y} should have found out about the bills.', 'Put a duty to find out on {y}.', 'The Act says knowingly permits.'),
      err('Yes: a person named on a firm’s bills is always a partner.', 'Treated the bill as conclusive.', 'A name printed without knowledge binds no one.'),
    ],
    rule: 'Section 28(1) reaches a person who makes the representation or knowingly permits it. {y} did neither.',
  },
  {
    id: 'deceased',
    text: 'The firm {y} & Co. goes on with its business under the same name after {y}, a partner, dies. {x} supplies goods worth {amt} to the firm after the death and claims from {y}’s estate.',
    answer: 'No: use of the old firm name after a partner’s death does not of itself make the estate liable.',
    wrong: [
      err('Yes: {y}’s name is still in the firm name, so the estate is held out as a partner.', 'Applied holding out to a dead partner’s name.', 'Section 28(2) says that this alone does not make the estate liable.', true),
      err('Yes: an estate is liable for every debt of the firm for ever.', 'Stretched the estate’s liability.', 'The act was done after the death.'),
      err('Yes: the legal representatives should have changed the name.', 'Put a duty on the legal representatives.', 'Section 28(2) lays down no such duty.'),
    ],
    rule: 'Section 28(2): where after a partner’s death the business is continued in the old firm name, the continued use of that name or of the deceased partner’s name in it shall not of itself make the legal representative or the estate liable for any act of the firm done after the death.',
  },
];

const HOLDING_KEY: Record<string, string> = {
  said: 'Yes: {y} represented being a partner, and {x} gave credit on the faith of it.',
  silent: 'Yes: {y} knowingly permitted being represented as a partner.',
  reached: 'Yes: it does not matter whether {y} knew that the representation reached {x}.',
  'no-credit': 'No: {x} did not give credit on the faith of the representation.',
  unaware: 'No: {y} neither made the representation nor knowingly permitted it.',
  deceased: 'No: use of the old firm name after a partner’s death does not of itself make the estate liable.',
};

export const mcqHoldingOutTemplate = bankMcq({
  id: 'L16.mcq-holding-out',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'Is the person, or the estate, liable as a partner to the third party?',
  scenarios: HOLDING,
  key: HOLDING_KEY,
  hints: ['Was there a representation by the person, or knowing permission of it?', 'Did the third party give credit on the faith of it?'],
});

const HOLDING_TF: TfEntry[] = [
  { id: 'conduct', text: 'A person can be liable as a partner of {firm} by conduct alone, without any written or spoken words.', answer: true, reason: 'Section 28(1) covers representation by words spoken or written or by conduct.', mistake: 'Thought words are needed.', why: 'Conduct is enough.' },
  { id: 'estoppel', text: '{y}, who is not a partner in {firm}, can be liable as a partner to {x} who gave credit on the faith of {y}’s claim to be one.', answer: true, reason: 'Section 28(1) makes such a person liable as a partner to anyone who has on the faith of the representation given credit to the firm.', mistake: 'Thought only true partners are liable.', why: 'Holding out creates the liability.' },
  { id: 'knowledge-reach', text: '{y} knowingly let {firm} name {y} as a partner. {y} is liable as a partner to {x}, who gave credit on the faith of it, whether or not {y} knew that the representation reached {x}.', answer: true, reason: 'Section 28(1) applies whether or not the person knows that the representation has reached the person giving credit.', mistake: 'Required knowledge that it reached the creditor.', why: 'The Act says it does not matter.' },
  { id: 'all-persons', text: '{y}, who falsely claimed to be a partner in {firm}, is liable to every creditor of the firm, whether or not the creditor relied on the claim.', answer: false, reason: 'Section 28(1) makes the person liable only to one who has on the faith of the representation given credit to the firm.', mistake: 'Dropped the need for reliance.', why: 'Only a creditor who relied is protected.' },
  { id: 'old-name', text: 'If the firm {a} & Co. carries on under that name after the death of {a}, {a}’s estate becomes liable for that reason alone.', answer: false, reason: 'Section 28(2): continued use of the old firm name or the deceased partner’s name shall not of itself make the legal representative or the estate liable for acts done after the death.', mistake: 'Applied holding out to a deceased partner.', why: 'Section 28(2) says that this alone is not enough.' },
  { id: 'real-partner', text: 'Holding out makes {y} a real partner in {firm}, with a right to a share in its profits.', answer: false, reason: 'Section 28 makes the person liable as a partner to the one who gave credit; it gives no rights in the firm.', mistake: 'Thought liability brings the rights of a partner.', why: 'The rule only protects the creditor.' },
];

const HOLDING_TF_KEY: Record<string, boolean> = { conduct: true, estoppel: true, 'knowledge-reach': true, 'all-persons': false, 'old-name': false, 'real-partner': false };

export const tfHoldingOutTemplate = bankTf({
  id: 'L16.tf-holding-out',
  conceptId: 'c5',
  difficulty: 'easy',
  entries: HOLDING_TF,
  key: HOLDING_TF_KEY,
  hints: ['Section 28(1) needs a representation and credit given on the faith of it; Section 28(2) covers a deceased partner’s name.'],
});

export const authorityTemplates: Template[] = [
  mcqImpliedAuthorityTemplate,
  mcqFirmBoundTemplate,
  tfImpliedAuthorityTemplate,
  setCaseAuthorityTemplate,
  longCaseAuthorityTemplate,
  mcqLiabilityActsTemplate,
  mcqJointSeveralTemplate,
  mcqWrongfulActTemplate,
  tfLiabilityTemplate,
  mcqHoldingOutTemplate,
  tfHoldingOutTemplate,
] as Template[];
