/**
 * L02 templates on communication and revocation (c6): when communication of an offer, an acceptance
 * and a revocation is complete under Section 4, how long each can be revoked under Section 5, and the
 * modes of revocation in Section 6. Timelines are printed as a dated table; `verify` reads the dates
 * back from the table and applies the rules afresh.
 */
import type { CommonError, McqQuestion, SetQuestion, Table, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ACT,
  CONCLUSION,
  FACTS,
  PHONE,
  POST,
  PROVISION,
  VARIATION,
  answerText,
  byRules,
  caseMcqTemplate,
  datesIn,
  dayText,
  err,
  longTemplate,
  mcqItem,
  mcqOk,
  onDay,
  pickCast,
  pickMonth,
  readDate,
  rupees,
  setMeta,
  tf,
  tfTemplate,
  type Body,
  type Cast,
  type Day,
  type McqCase,
} from './L02.shared';

// ---------------------------------------------------------------- timelines

type EventKey = 'd1' | 'd2' | 'd3' | 'd4' | 'r1' | 'r2' | 't';

/** Event wording; `readTimeline` recognises each by its own pattern. */
function eventText(k: EventKey, c: Cast): string {
  switch (k) {
    case 'd1':
      return `${c.p} posts a letter offering to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}.`;
    case 'd2':
      return `The letter of offer reaches ${c.a}.`;
    case 'd3':
      return `${c.a} posts a letter of acceptance.`;
    case 'd4':
      return `The letter of acceptance reaches ${c.p}.`;
    case 'r1':
      return `${c.p} posts a letter revoking the offer.`;
    case 'r2':
      return `The letter of revocation reaches ${c.a}.`;
    case 't':
      return `${c.a} telephones ${c.p} and revokes the acceptance.`;
  }
}

const EVENT_PATTERNS: [RegExp, EventKey][] = [
  [/posts a letter offering/, 'd1'],
  [/letter of offer reaches/, 'd2'],
  [/posts a letter of acceptance/, 'd3'],
  [/letter of acceptance reaches/, 'd4'],
  [/posts a letter revoking the offer/, 'r1'],
  [/letter of revocation reaches/, 'r2'],
  [/telephones .+ and revokes the acceptance/, 't'],
];

export type Timeline = Partial<Record<EventKey, number>>;

/** Days of the month for each event, in a given month of 2026. */
export interface Plan {
  base: Day;
  days: Partial<Record<EventKey, number>>;
}

/** Events laid out in the given order, a gap of 1 to `maxGap` days apart, starting on day 1 to 4. */
export function planEvents(rng: Rng, order: EventKey[], maxGap = 3): Plan {
  const days: Partial<Record<EventKey, number>> = {};
  let d = rng.int(1, 4);
  for (const k of order) {
    days[k] = d;
    d += rng.int(1, maxGap);
  }
  return { base: pickMonth(rng), days };
}

export const dateOf = (p: Plan, k: EventKey) => dayText(onDay(p.base, p.days[k] ?? 0));

export function timelineTable(p: Plan, c: Cast): Table {
  const keys = (Object.keys(p.days) as EventKey[]).sort((x, y) => (p.days[x] ?? 0) - (p.days[y] ?? 0));
  return { head: ['Date', 'Event'], rows: keys.map((k) => [dateOf(p, k), eventText(k, c)]) };
}

/** Read the event dates back from a printed timeline table. */
export function readTimeline(table: Table | undefined): Timeline | null {
  if (!table) return null;
  const out: Timeline = {};
  for (const [date, event] of table.rows) {
    const hit = EVENT_PATTERNS.find(([re]) => re.test(event ?? ''));
    const n = readDate(date);
    if (!hit || Number.isNaN(n) || out[hit[1]] !== undefined) return null;
    out[hit[1]] = n;
  }
  return out;
}

/** The names of the proposer and the acceptor, read from the first event of the table. */
export function readParties(table: Table | undefined): { p: string; a: string } | null {
  const row = table?.rows.find((r) => /posts a letter offering/.test(r[1] ?? ''));
  const m = /^(\S+) posts a letter offering to sell .+ to (\S+) for /.exec(row?.[1] ?? '');
  return m ? { p: m[1] ?? '', a: m[2] ?? '' } : null;
}

const exact = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

/** The option whose date equals `n`, as an exact pattern; undefined when no option has that date. */
function optionWithDate(q: McqQuestion, n: number | undefined): RegExp | undefined {
  if (n === undefined) return undefined;
  const o = q.options.find((x) => readDate(x.text) === n);
  return o ? exact(o.text) : undefined;
}

// ---------------------------------------------------------------- when is communication complete

type Ask = 'offer' | 'accP' | 'accA';

const askText = (k: Ask, c: Cast) =>
  k === 'offer'
    ? 'On which date was the communication of the offer complete?'
    : k === 'accP'
      ? `On which date was the communication of the acceptance complete as against ${c.p}, the proposer?`
      : `On which date was the communication of the acceptance complete as against ${c.a}, the acceptor?`;

/** Expected event for a question about completion, read from the question alone. */
function askedEvent(text: string): EventKey | undefined {
  if (/communication of the offer complete/.test(text)) return 'd2';
  if (/acceptance complete as against .+, the proposer/.test(text)) return 'd3';
  if (/acceptance complete as against .+, the acceptor/.test(text)) return 'd4';
  return undefined;
}

function completionAnswer(k: Ask, p: Plan, c: Cast): { correct: string; errors: CommonError<string>[]; working: string } {
  const [d1, d2, d3, d4] = (['d1', 'd2', 'd3', 'd4'] as const).map((x) => dateOf(p, x)) as [string, string, string, string];
  switch (k) {
    case 'offer':
      return {
        correct: d2,
        errors: [
          err(d1, 'Took the posting of the offer as its communication.', 'Communication of a proposal is complete when it comes to the knowledge of the person to whom it is made (Section 4).', true),
          err(d3, 'Thought an offer is communicated only when it is accepted.', `The offer was communicated when it reached ${c.a}; acceptance is a separate step.`),
          err(d4, 'Gave the date the acceptance reached the proposer.', 'That date completes the acceptance as against the acceptor, not the offer.'),
        ],
        working: `Section 4: communication of a proposal is complete when it comes to the knowledge of the person to whom it is made. The letter reached ${c.a} on ${d2}.`,
      };
    case 'accP':
      return {
        correct: d3,
        errors: [
          err(d4, 'Thought acceptance binds the proposer only when it reaches the proposer.', 'As against the proposer, communication of acceptance is complete when it is put in the course of transmission, out of the acceptor’s power (Section 4).', true),
          err(d2, 'Gave the date the offer reached the acceptor.', 'That date completes the communication of the offer, not of the acceptance.'),
          err(d1, 'Gave the date the offer was posted.', 'An acceptance cannot be complete before it is even sent.'),
        ],
        working: `Section 4: as against the proposer, communication of acceptance is complete when it is put in the course of transmission to the proposer, out of the acceptor’s power. ${c.a} posted it on ${d3}.`,
      };
    case 'accA':
      return {
        correct: d4,
        errors: [
          err(d3, 'Used the rule for the proposer.', 'As against the acceptor, communication of acceptance is complete only when it comes to the knowledge of the proposer (Section 4).', true),
          err(d2, 'Gave the date the offer reached the acceptor.', 'That date completes the communication of the offer, not of the acceptance.'),
          err(d1, 'Gave the date the offer was posted.', 'An acceptance cannot be complete before it is even sent.'),
        ],
        working: `Section 4: as against the acceptor, communication of acceptance is complete when it comes to the knowledge of the proposer. The letter reached ${c.p} on ${d4}.`,
      };
  }
}

const ORDER4: EventKey[] = ['d1', 'd2', 'd3', 'd4'];

export const mcqCommunicationCompleteTemplate = caseMcqTemplate({
  id: 'L02.mcq-communication-complete',
  conceptId: 'c6',
  difficulty: 'easy',
  conventions: [POST],
  cases: [
    (c, rng) => {
      const p = planEvents(rng, ORDER4);
      const k = rng.pick(['offer', 'accP', 'accA'] as const);
      const { correct, errors, working } = completionAnswer(k, p, c);
      return {
        text: `${c.p} and ${c.a} deal by post, as shown in the table. ${askText(k, c)}`,
        tables: [timelineTable(p, c)],
        correct,
        errors,
        working,
        explanation: `${correct}. ${working}`,
      };
    },
  ],
  hints: ['An offer is communicated when it reaches the offeree.', 'Acceptance is complete against the proposer on posting, and against the acceptor on arrival.'],
  judge: (text, q) => {
    const tl = readTimeline(q.prompt.tables?.[0]);
    const k = askedEvent(text);
    return tl && k ? optionWithDate(q, tl[k]) : undefined;
  },
});

// ---------------------------------------------------------------- set: one postal timeline, five parts

const UNTIL = {
  posted: (c: Cast, p: Plan) => `Until ${c.a} posted the acceptance on ${dateOf(p, 'd3')}`,
  received: (c: Cast, p: Plan) => `Until the acceptance reached ${c.p} on ${dateOf(p, 'd4')}`,
  offerReceived: (c: Cast, p: Plan) => `Until the offer reached ${c.a} on ${dateOf(p, 'd2')}`,
  offerPosted: (c: Cast, p: Plan) => `Until ${c.p} posted the offer on ${dateOf(p, 'd1')}`,
};

const SET_ID = 'L02.set-postal-timeline';
const SET_VERSION = 1;

export const setPostalTimelineTemplate: Template<SetQuestion> = {
  ...setMeta(SET_ID, 'c6', 'medium', 5, SET_VERSION),
  kind: 'set',
  generate(rng, ctx): Body<SetQuestion> {
    const c = pickCast(rng);
    const p = planEvents(rng, ORDER4);
    const s = (n: number) => ({ setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n, conceptId: 'c6', difficulty: 'medium' as const, marks: 1 });
    const label = (n: number) => `(${String.fromCharCode(96 + n)})`;
    const items: McqQuestion[] = (['offer', 'accP', 'accA'] as const).map((k, i) => {
      const { correct, errors, working } = completionAnswer(k, p, c);
      return mcqItem(rng, s(i + 1), `${label(i + 1)} ${askText(k, c)}`, correct, errors, `${correct}. ${working}`);
    });
    items.push(
      mcqItem(
        rng,
        s(4),
        `${label(4)} Until when could ${c.p} revoke the offer?`,
        UNTIL.posted(c, p),
        [
          err(UNTIL.received(c, p), 'Thought the proposer can revoke until the acceptance arrives.', 'A proposal can be revoked only before communication of acceptance is complete as against the proposer, which happens on posting (Sections 4 and 5).', true),
          err(UNTIL.offerReceived(c, p), 'Thought an offer cannot be revoked once it reaches the offeree.', 'Section 5 allows revocation at any time before the acceptance is complete as against the proposer.'),
          err(UNTIL.offerPosted(c, p), 'Thought an offer is fixed once it is sent.', 'An offer can be revoked after it is sent, until the acceptance is posted.'),
        ],
        `${UNTIL.posted(c, p)}. Once ${c.a} posted the acceptance, it was complete as against ${c.p}, and Section 5 allows no revocation after that.`,
      ),
      mcqItem(
        rng,
        s(5),
        `${label(5)} Until when could ${c.a} revoke the acceptance?`,
        UNTIL.received(c, p),
        [
          err(UNTIL.posted(c, p), 'Thought posting makes the acceptance final for the acceptor too.', 'As against the acceptor, acceptance is complete only when it reaches the proposer, so it can be revoked until then (Sections 4 and 5).', true),
          err(UNTIL.offerReceived(c, p), 'Gave a time before the acceptance even existed.', 'An acceptance can be revoked only after it is made and before it reaches the proposer.'),
          err(UNTIL.offerPosted(c, p), 'Gave a time before the acceptance even existed.', 'The offer had not yet reached the acceptor, so there was nothing to accept or revoke.'),
        ],
        `${UNTIL.received(c, p)}. Section 5 allows an acceptance to be revoked before its communication is complete as against the acceptor, that is, before it reaches the proposer.`,
      ),
    );
    return {
      prompt: { text: `${c.p} and ${c.a} deal by post, as shown in the table. Answer all five parts.`, tables: [timelineTable(p, c)] },
      conventions: [ACT, POST],
      hints: [
        'An offer is communicated when it reaches the offeree.',
        'Acceptance is complete against the proposer when posted, and against the acceptor when it reaches the proposer.',
        'Each party can revoke only until the step that binds that party is complete.',
      ],
      working: [
        { title: 'Offer', text: `Complete on ${dateOf(p, 'd2')}, when it reached ${c.a}.` },
        { title: 'Acceptance', text: `Complete against ${c.p} on ${dateOf(p, 'd3')} (posted) and against ${c.a} on ${dateOf(p, 'd4')} (received).` },
        { title: 'Revocation', text: `${c.p} could revoke the offer until ${dateOf(p, 'd3')}; ${c.a} could revoke the acceptance until ${dateOf(p, 'd4')}.` },
      ],
      explanation: 'Section 4 fixes when each communication is complete, and Section 5 lets each party revoke until the communication that binds that party is complete.',
      items,
    };
  },
  verify(q) {
    const tl = readTimeline(q.prompt.tables?.[0]);
    if (tl === null || q.items.length !== 5) return false;
    const judge = (item: McqQuestion): RegExp | undefined => {
      const k = askedEvent(item.prompt.text);
      if (k) return optionWithDate(item, tl[k]);
      if (/could .+ revoke the offer/.test(item.prompt.text)) return /posted the acceptance on/.test(answerText(item)) && readDate(answerText(item)) === tl.d3 ? exact(answerText(item)) : undefined;
      if (/could .+ revoke the acceptance/.test(item.prompt.text)) return /the acceptance reached .+ on/.test(answerText(item)) && readDate(answerText(item)) === tl.d4 ? exact(answerText(item)) : undefined;
      return undefined;
    };
    return (
      q.items.every((item) => item.kind === 'mcq' && mcqOk(item, judge(item))) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- mcq: revocation of the offer (complex)

const REV_ORDER_CONTRACT: EventKey[] = ['d1', 'd2', 'r1', 'd3', 'r2', 'd4'];
const REV_ORDER_NONE: EventKey[] = ['d1', 'd2', 'r1', 'r2', 'd3', 'd4'];

const revokeOfferCase = (c: Cast, rng: Rng): McqCase => {
  const contract = rng.bool();
  const p = planEvents(rng, contract ? REV_ORDER_CONTRACT : REV_ORDER_NONE);
  const r2 = dateOf(p, 'r2');
  const d3 = dateOf(p, 'd3');
  const yes = `There is a contract: ${c.a} posted the acceptance before the revocation reached ${c.a}.`;
  const no = `There is no contract: the revocation reached ${c.a} before ${c.a} posted the acceptance.`;
  const correct = contract ? yes : no;
  const errors = contract
    ? [
        err(`There is no contract: ${c.p} posted the revocation before ${c.a} posted the acceptance.`, 'Treated a revocation as complete against the offeree when it is posted.', `A revocation is complete as against the person to whom it is made only when it comes to that person’s knowledge (Section 4); it reached ${c.a} on ${r2}, after the acceptance was posted.`, true),
        err(`There is no contract: the revocation reached ${c.a} before the acceptance reached ${c.p}.`, 'Thought the proposer can revoke until the acceptance arrives.', 'A proposal can be revoked only before the acceptance is complete as against the proposer, which happened when it was posted (Sections 4 and 5).'),
        err('There is no contract: an offer can be revoked at any time before the contract is performed.', 'Thought an offer can be revoked until performance.', 'Section 5 allows revocation only until the acceptance is complete as against the proposer, not until performance.'),
      ]
    : [
        err('There is a contract: an offer cannot be revoked once it has reached the offeree.', 'Thought an offer becomes irrevocable once received.', 'Section 5 allows a proposal to be revoked at any time before acceptance is complete as against the proposer.', true),
        err(`There is a contract: the acceptance reached ${c.p}, and ${c.p} did not reply to reject it.`, 'Thought the proposer must reject a late acceptance.', `Once the revocation reached ${c.a}, there was no offer left to accept, so the acceptance created nothing.`),
        err('There is a contract: a revocation must be made in person, not by post.', 'Thought a revocation needs a particular mode.', 'Section 3 lets a revocation be communicated by any act that conveys it, including a letter.'),
      ];
  return {
    text: `${c.p} and ${c.a} deal by post, as shown in the table. Is there a contract between ${c.p} and ${c.a}?`,
    tables: [timelineTable(p, c)],
    correct,
    errors,
    working: contract
      ? `The acceptance was posted on ${d3}, completing it as against ${c.p}. The revocation reached ${c.a} only on ${r2}, too late (Sections 4 and 5).`
      : `The revocation reached ${c.a} on ${r2}, before the acceptance was posted on ${d3}, so the offer had ended (Sections 4 and 5).`,
    explanation: contract
      ? `A revocation is effective only if it reaches the offeree before the acceptance is posted. Here it reached ${c.a} on ${r2}, after the acceptance was posted on ${d3}, so there is a contract.`
      : `The revocation reached ${c.a} on ${r2}, while the offer was still open, so the acceptance posted on ${d3} had no offer to accept.`,
  };
};

export const mcqRevocationOfOfferTemplate = caseMcqTemplate({
  id: 'L02.mcq-revocation-of-offer',
  conceptId: 'c6',
  difficulty: 'complex',
  conventions: [POST],
  cases: [revokeOfferCase],
  hints: ['The proposer can revoke only until the acceptance is posted.', 'A revocation counts against the offeree only from the day it reaches the offeree.'],
  judge: (_text, q) => {
    const tl = readTimeline(q.prompt.tables?.[0]);
    if (!tl || tl.d3 === undefined || tl.r2 === undefined) return undefined;
    return tl.d3 < tl.r2 ? /^There is a contract: \S+ posted the acceptance before the revocation reached \S+\.$/ : /^There is no contract: the revocation reached \S+ before \S+ posted the acceptance\.$/;
  },
});

// ---------------------------------------------------------------- mcq: revocation of the acceptance (complex)

const revokeAcceptanceCase = (c: Cast, rng: Rng): McqCase => {
  const revoked = rng.bool();
  const p = planEvents(rng, revoked ? ['d1', 'd2', 'd3', 't', 'd4'] : ['d1', 'd2', 'd3', 'd4', 't']);
  const t = dateOf(p, 't');
  const d4 = dateOf(p, 'd4');
  const yes = `There is a contract: the acceptance reached ${c.p} before the revocation.`;
  const no = `There is no contract: ${c.a} revoked the acceptance before it reached ${c.p}.`;
  const errors = revoked
    ? [
        err('There is a contract: an acceptance cannot be revoked once it has been posted.', 'Thought posting makes the acceptance final for the acceptor too.', 'As against the acceptor, acceptance is complete only when it reaches the proposer, so it can be revoked until then (Sections 4 and 5).', true),
        err('There is a contract: a revocation of an acceptance must be made in writing.', 'Thought a revocation needs writing.', 'Section 3 lets a revocation be communicated by any act that conveys it, including a telephone call.'),
        err(`There is a contract: ${c.p} became bound when the acceptance was posted, and ${c.a} is bound from the same moment.`, 'Thought both parties are bound from the posting of the acceptance.', `Posting binds the proposer; the acceptor is bound only when the acceptance reaches the proposer (Section 4), so ${c.a} could still revoke.`),
      ]
    : [
        err('There is no contract: an acceptance may be revoked at any time before the contract is performed.', 'Thought an acceptance can be revoked until performance.', 'Section 5 allows an acceptance to be revoked only before it reaches the proposer.', true),
        err('There is no contract: a revocation sent by a faster means always overrides an acceptance sent by post.', 'Thought the faster message always wins.', `What matters is the order of arrival: the acceptance reached ${c.p} on ${d4}, before the call on ${t}.`),
        err(`There is no contract: ${c.p} had not yet replied to confirm the acceptance.`, 'Thought the proposer must confirm an acceptance.', `No reply is needed; the contract was complete once the acceptance reached ${c.p}.`),
      ];
  return {
    text: `${c.p} and ${c.a} deal as shown in the table. Is there a contract between ${c.p} and ${c.a}?`,
    tables: [timelineTable(p, c)],
    correct: revoked ? no : yes,
    errors,
    working: revoked
      ? `The call on ${t} came before the letter of acceptance reached ${c.p} on ${d4}, so the acceptance was revoked in time (Section 5).`
      : `The letter of acceptance reached ${c.p} on ${d4}, completing it against ${c.a}; the call on ${t} came too late (Section 5).`,
    explanation: revoked
      ? `An acceptance can be revoked until it reaches the proposer. ${c.a} revoked it on ${t}, before it arrived on ${d4}, so there is no contract.`
      : `An acceptance can be revoked only until it reaches the proposer. It arrived on ${d4}, before the call on ${t}, so the contract stands.`,
  };
};

export const mcqRevocationOfAcceptanceTemplate = caseMcqTemplate({
  id: 'L02.mcq-revocation-of-acceptance',
  conceptId: 'c6',
  difficulty: 'complex',
  conventions: [POST, PHONE],
  cases: [revokeAcceptanceCase],
  hints: ['The acceptor is bound only when the acceptance reaches the proposer.', 'Compare the date of the call with the date the letter of acceptance arrived.'],
  judge: (_text, q) => {
    const tl = readTimeline(q.prompt.tables?.[0]);
    if (!tl || tl.t === undefined || tl.d4 === undefined) return undefined;
    return tl.t < tl.d4 ? /^There is no contract: \S+ revoked the acceptance before it reached \S+\.$/ : /^There is a contract: the acceptance reached \S+ before the revocation\.$/;
  },
});

// ---------------------------------------------------------------- mcq: how did the offer end (Section 6)

const NOTICE = 'Revocation by notice from the proposer (Section 6(1))';
const LAPSE = 'Lapse of the time fixed for acceptance (Section 6(2))';
const CONDITION = 'Failure of the acceptor to fulfil a condition precedent (Section 6(3))';
const DEATH = 'Death of the proposer, known to the acceptor before acceptance (Section 6(4))';
const REJECTED = 'Rejection by a counter-offer';
const ASK_END = 'How did the offer come to an end?';

const modeCases = [
  (c: Cast, rng: Rng): McqCase => {
    const m = pickMonth(rng);
    const on = (n: number) => dayText(onDay(m, n));
    const first = rng.int(2, 12);
    const withdrawn = first + rng.int(1, 4);
    return {
      text: `On ${on(first)} ${c.p} offers in writing to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. On ${on(withdrawn)} ${c.p} sends ${c.a} a message withdrawing the offer, which ${c.a} reads the same day. On ${on(withdrawn + rng.int(1, 3))} ${c.a} sends an acceptance. ${ASK_END}`,
      correct: NOTICE,
      errors: [
        err(LAPSE, 'Thought the offer simply ran out of time.', `No time limit was set; the offer ended when ${c.p}’s message withdrawing it reached ${c.a}.`, true),
        err(REJECTED, 'Saw a rejection that never happened.', `${c.a} never replied with new terms.`),
        err(CONDITION, 'Saw a condition the offer did not set.', 'The offer named no condition to be fulfilled before acceptance.'),
      ],
      working: `Section 6(1): a proposal is revoked by notice of revocation from the proposer to the other party. ${c.a} read it before accepting.`,
      explanation: `${c.p} withdrew the offer by a message that reached ${c.a} before the acceptance was sent, so the offer was revoked by notice.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const m = pickMonth(rng);
    const open = rng.int(8, 14);
    const late = open + rng.int(2, 6);
    return {
      text: `On ${dayText(onDay(m, open - 6))} ${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)} and says the offer is open until ${dayText(onDay(m, open))}. ${c.a} sends an acceptance on ${dayText(onDay(m, late))}. ${ASK_END}`,
      correct: LAPSE,
      errors: [
        err(NOTICE, 'Looked for a notice of revocation that was never sent.', 'The offer ended by itself when the time fixed for acceptance ran out.', true),
        err(REJECTED, 'Saw a rejection that never happened.', `${c.a} never replied with new terms.`),
        err(DEATH, 'Saw an event the facts do not mention.', `Nothing happened to ${c.p}; the offer simply ran out of time.`),
      ],
      working: 'Section 6(2): a proposal is revoked by the lapse of the time prescribed in it for acceptance. The acceptance came after that date.',
      explanation: 'The offer was open only until the stated date, so the later acceptance came after it had lapsed.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const advance = rng.step(5000, 25000, 1000);
    return {
      text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}, on condition that ${c.a} first pays an advance of ${rupees(advance)} as a sign of acceptance. ${c.a} writes accepting but does not pay the advance. ${ASK_END}`,
      correct: CONDITION,
      errors: [
        err(REJECTED, 'Treated a failed condition as a counter-offer.', `${c.a} did not propose new terms; ${c.a} failed to do what the offer required before accepting.`, true),
        err(NOTICE, 'Looked for a notice of revocation that was never sent.', `${c.p} sent no notice; the offer ended because its condition was not met.`),
        err(LAPSE, 'Thought the offer simply ran out of time.', 'No time limit is mentioned; the condition was not fulfilled.'),
      ],
      working: 'Section 6(3): a proposal is revoked by the failure of the acceptor to fulfil a condition precedent to acceptance. The advance was not paid.',
      explanation: 'Paying the advance was a condition precedent to acceptance; without it the acceptance does not count and the offer ends.',
    };
  },
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. Before ${c.a} accepts, ${c.p} dies, and ${c.a} reads of the death in a newspaper. ${c.a} then sends an acceptance to ${c.p}’s family. ${ASK_END}`,
    correct: DEATH,
    errors: [
      err(NOTICE, 'Treated the news of the death as a notice of revocation.', 'A notice of revocation comes from the proposer; here the offer ended because of the death, known to the acceptor.', true),
      err(LAPSE, 'Thought the offer simply ran out of time.', 'No time limit is mentioned.'),
      err(REJECTED, 'Saw a rejection that never happened.', `${c.a} never replied with new terms.`),
    ],
    working: `Section 6(4): a proposal is revoked by the death of the proposer if the fact comes to the knowledge of the acceptor before acceptance. ${c.a} knew of the death before accepting.`,
    explanation: `${c.a} learned of ${c.p}’s death before accepting, so the offer had come to an end.`,
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. ${c.a} replies offering ${rupees(c.lower)}. ${c.p} refuses, and ${c.a} then writes accepting the original price of ${rupees(c.price)}. ${ASK_END}`,
    correct: REJECTED,
    errors: [
      err(NOTICE, 'Treated the proposer’s refusal as the revocation of the original offer.', `${c.p}’s refusal answered the counter-offer; the original offer had already ended when ${c.a} proposed a new price.`, true),
      err(LAPSE, 'Thought the offer simply ran out of time.', 'No time limit is mentioned.'),
      err(CONDITION, 'Saw a condition the offer did not set.', 'The offer named no condition to be fulfilled before acceptance.'),
    ],
    working: 'A counter-offer is a rejection of the original offer, which then ends; the later letter is only a fresh offer.',
    explanation: `${c.a}’s reply at a lower price rejected the offer, so there was nothing left to accept at ${rupees(c.price)}.`,
  }),
];

const judgeMode = byRules<RegExp>([
  [/a message withdrawing the offer/, /^Revocation by notice/],
  [/says the offer is open until/, /^Lapse of the time/],
  [/on condition that .+ first pays/, /^Failure of the acceptor/],
  [/dies, and/, /^Death of the proposer/],
  [/replies offering/, /^Rejection by a counter-offer$/],
]);

export const mcqRevocationModeTemplate = caseMcqTemplate({
  id: 'L02.mcq-revocation-mode',
  conceptId: 'c6',
  difficulty: 'medium',
  cases: modeCases,
  hints: ['Section 6 lists notice, lapse of time, failure of a condition precedent, and death or insanity.', 'A counter-offer also ends the original offer.'],
  judge: judgeMode,
});

// ---------------------------------------------------------------- tf: communication on a timeline (complex)

const tfTimelineItems = [
  (c: Cast, rng: Rng) => {
    const p = planEvents(rng, ORDER4, 4);
    const gap = (p.days.d4 ?? 0) - (p.days.d3 ?? 0);
    if (gap < 2) return null;
    const x = dayText(onDay(p.base, (p.days.d3 ?? 0) + rng.int(1, gap - 1)));
    return {
      ...tf(
        `${c.p} could still revoke the offer on ${x}, because the acceptance had not yet reached ${c.p}.`,
        false,
        `Once ${c.a} posted the acceptance on ${dateOf(p, 'd3')}, communication of acceptance was complete as against ${c.p}, so the offer could no longer be revoked (Sections 4 and 5).`,
        'Thought the proposer can revoke until the acceptance arrives.',
        'The proposer is bound from the moment the acceptance is posted.',
      ),
      tables: [timelineTable(p, c)],
    };
  },
  (c: Cast, rng: Rng) => {
    const p = planEvents(rng, ORDER4, 4);
    const gap = (p.days.d4 ?? 0) - (p.days.d3 ?? 0);
    if (gap < 2) return null;
    const x = dayText(onDay(p.base, (p.days.d3 ?? 0) + rng.int(1, gap - 1)));
    return {
      ...tf(
        `${c.a} could revoke the acceptance by telephoning ${c.p} on ${x}, before the letter of acceptance reached ${c.p}.`,
        true,
        `As against ${c.a}, acceptance is complete only when it reaches ${c.p} on ${dateOf(p, 'd4')}; until then Section 5 allows ${c.a} to revoke it.`,
        'Thought posting makes the acceptance final for the acceptor too.',
        'The acceptor is bound only when the acceptance reaches the proposer.',
      ),
      tables: [timelineTable(p, c)],
    };
  },
  (c: Cast, rng: Rng) => {
    const p = planEvents(rng, ORDER4);
    return {
      ...tf(
        `Communication of the offer was complete on ${dateOf(p, 'd1')}, the day ${c.p} posted it.`,
        false,
        `Communication of a proposal is complete when it comes to the knowledge of the person to whom it is made (Section 4), here on ${dateOf(p, 'd2')}.`,
        'Took the posting of the offer as its communication.',
        'An offer is communicated only when the offeree comes to know of it.',
      ),
      tables: [timelineTable(p, c)],
    };
  },
  (c: Cast, rng: Rng) => {
    const p = planEvents(rng, ORDER4);
    return {
      ...tf(
        `As against ${c.p}, communication of the acceptance was complete on ${dateOf(p, 'd3')}.`,
        true,
        `As against the proposer, communication of acceptance is complete when it is put in the course of transmission, out of the acceptor’s power (Section 4): ${c.a} posted it on ${dateOf(p, 'd3')}.`,
        'Thought acceptance binds the proposer only when it arrives.',
        'Against the proposer, the posting of the acceptance is enough.',
      ),
      tables: [timelineTable(p, c)],
    };
  },
  (c: Cast, rng: Rng) => {
    const p = planEvents(rng, ORDER4);
    return {
      ...tf(
        `As against ${c.a}, communication of the acceptance was complete on ${dateOf(p, 'd3')}, when ${c.a} posted it.`,
        false,
        `As against the acceptor, communication of acceptance is complete when it comes to the knowledge of the proposer (Section 4), here on ${dateOf(p, 'd4')}.`,
        'Used the rule for the proposer.',
        'Posting completes the acceptance only against the proposer.',
      ),
      tables: [timelineTable(p, c)],
    };
  },
  (c: Cast, rng: Rng) => {
    const p = planEvents(rng, ORDER4);
    const x = dayText(onDay(p.base, rng.int(p.days.d2 ?? 0, (p.days.d3 ?? 0) - 1)));
    return {
      ...tf(
        `${c.p} could have revoked the offer by telephoning ${c.a} on ${x}, before ${c.a} posted the acceptance.`,
        true,
        `Section 5 allows a proposal to be revoked at any time before communication of its acceptance is complete as against the proposer, which happened only on ${dateOf(p, 'd3')}.`,
        'Thought an offer cannot be revoked once it reaches the offeree.',
        'An offer stays revocable until the acceptance is posted.',
      ),
      tables: [timelineTable(p, c)],
    };
  },
];

function judgeTimelineTf(text: string, q: TfQuestion): boolean | undefined {
  const tl = readTimeline(q.prompt.tables?.[0]);
  const who = readParties(q.prompt.tables?.[0]);
  if (!tl || !who || tl.d2 === undefined || tl.d3 === undefined || tl.d4 === undefined) return undefined;
  const [x] = datesIn(text);
  if (x === undefined) return undefined;
  if (/could still revoke the offer on|could have revoked the offer by telephoning/.test(text)) return x < tl.d3;
  if (/could revoke the acceptance by telephoning/.test(text)) return x >= tl.d3 && x < tl.d4;
  if (/Communication of the offer was complete on/.test(text)) return x === tl.d2;
  const m = /As against (\S+), communication of the acceptance was complete on/.exec(text);
  if (m) return x === (m[1] === who.p ? tl.d3 : tl.d4);
  return undefined;
}

export const tfCommunicationTemplate = tfTemplate({
  id: 'L02.tf-communication',
  conceptId: 'c6',
  difficulty: 'complex',
  conventions: [POST, PHONE],
  items: tfTimelineItems,
  hints: ['Read the dates in the table first.', 'Acceptance binds the proposer when posted and the acceptor when it arrives.'],
  judge: judgeTimelineTf,
});

// ---------------------------------------------------------------- long: a postal case with a variation (complex)

export const longCaseRevocationTemplate = longTemplate({
  id: 'L02.long-case-revocation',
  conceptId: 'c6',
  difficulty: 'complex',
  marks: 7,
  build: (c, rng) => {
    const contract = rng.bool();
    const p = planEvents(rng, contract ? REV_ORDER_CONTRACT : REV_ORDER_NONE, 3);
    const d3n = p.days.d3 ?? 0;
    const d4n = p.days.d4 ?? 0;
    const revoked = rng.bool();
    if (revoked && d4n - d3n < 2) return null;
    const tn = revoked ? d3n + rng.int(1, d4n - d3n - 1) : d4n + rng.int(1, 3);
    const t = dayText(onDay(p.base, tn));
    const [d3, d4, r1, r2] = (['d3', 'd4', 'r1', 'r2'] as const).map((k) => dateOf(p, k)) as [string, string, string, string];
    return {
      prompt: `${c.p} and ${c.a} deal by post, as shown in the table. ${c.p} claims that no contract was made because the offer was revoked. Decide, with reasons, whether there is a contract. What would be your answer if ${c.p} had not revoked the offer, and ${c.a} had telephoned ${c.p} on ${t} to revoke the acceptance?`,
      tables: [timelineTable(p, c)],
      conventions: [POST, PHONE],
      hints: ['Compare the date the revocation reached the offeree with the date the acceptance was posted.', 'For the variation, compare the date of the call with the date the acceptance arrived.'],
      working: 'Provision (Sections 4 and 5), the dates applied, the conclusion; then the same for the variation.',
      explanation: contract
        ? `The acceptance was posted on ${d3}, before the revocation reached ${c.a} on ${r2}, so there is a contract. In the variation, ${revoked ? 'the call came before the acceptance arrived, so the acceptance was revoked' : 'the acceptance had already arrived, so the call came too late'}.`
        : `The revocation reached ${c.a} on ${r2}, before the acceptance was posted on ${d3}, so there is no contract. In the variation, ${revoked ? 'the call came before the acceptance arrived, so the acceptance was revoked' : 'the acceptance had already arrived, so the call came too late'}.`,
      steps: [
        {
          text: `${PROVISION} Under Section 4, communication of an acceptance is complete as against the proposer when it is put in the course of transmission, out of the acceptor’s power, and as against the acceptor when it comes to the knowledge of the proposer; a revocation is complete as against the person to whom it is made when it comes to that person’s knowledge. Under Section 5, a proposal may be revoked at any time before communication of its acceptance is complete as against the proposer, but not afterwards.`,
          marks: 2,
        },
        {
          text: contract
            ? `${FACTS} ${c.a} posted the acceptance on ${d3}, so the acceptance was complete as against ${c.p} on that date. ${c.p}’s revocation, though posted on ${r1}, reached ${c.a} only on ${r2}, after the acceptance had been posted, so it came too late.`
            : `${FACTS} ${c.p}’s revocation reached ${c.a} on ${r2}, before ${c.a} posted the acceptance on ${d3}. The revocation was complete as against ${c.a} while the offer was still open, so there was no offer left to accept.`,
          marks: 2,
        },
        {
          text: contract
            ? `${CONCLUSION} There is a binding contract; ${c.p} cannot escape it by the revocation.`
            : `${CONCLUSION} There is no contract; the acceptance posted on ${d3} has no effect.`,
          marks: 1,
        },
        {
          text: `${VARIATION} Under Section 5 an acceptance may be revoked at any time before communication of the acceptance is complete as against the acceptor, that is, before it reaches the proposer. ${c.a}’s call on ${t} came ${revoked ? 'before' : 'after'} the letter of acceptance reached ${c.p} on ${d4}.`,
          marks: 1,
        },
        {
          text: revoked ? 'Variation conclusion: The acceptance is revoked and there is no contract.' : 'Variation conclusion: The revocation came too late; the contract stands.',
          marks: 1,
        },
      ],
    };
  },
  check: (prompt, q) => {
    const tl = readTimeline(q.prompt.tables?.[0]);
    const call = /telephoned \S+ on (\d{1,2} \S+ \d{4}) to revoke/.exec(prompt)?.[1];
    if (!tl || !call || tl.d3 === undefined || tl.d4 === undefined || tl.r2 === undefined) return undefined;
    const t = readDate(call);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const dateFor = (re: RegExp) => rows.find((r) => re.test(r[1] ?? ''))?.[0] ?? '?';
    const d3 = dateFor(/posts a letter of acceptance/);
    const d4 = dateFor(/letter of acceptance reaches/);
    const r2 = dateFor(/letter of revocation reaches/);
    const contract = tl.d3 < tl.r2;
    const revoked = t < tl.d4;
    return [
      /^Provision: Under Section 4, communication of an acceptance is complete as against the proposer when it is put in the course of transmission.*Under Section 5, a proposal may be revoked/,
      contract ? new RegExp(`^Facts applied: \\S+ posted the acceptance on ${d3},.*reached \\S+ only on ${r2}, after the acceptance had been posted`) : new RegExp(`^Facts applied: .*revocation reached \\S+ on ${r2}, before \\S+ posted the acceptance on ${d3}\\.`),
      contract ? /^Conclusion: There is a binding contract/ : /^Conclusion: There is no contract/,
      new RegExp(`^Variation: Under Section 5 an acceptance may be revoked.* came ${revoked ? 'before' : 'after'} the letter of acceptance reached \\S+ on ${d4}\\.$`),
      revoked ? /^Variation conclusion: The acceptance is revoked and there is no contract\.$/ : /^Variation conclusion: The revocation came too late; the contract stands\.$/,
    ];
  },
});

export const communicationTemplates: Template[] = [
  mcqCommunicationCompleteTemplate,
  setPostalTimelineTemplate,
  mcqRevocationOfOfferTemplate,
  mcqRevocationOfAcceptanceTemplate,
  mcqRevocationModeTemplate,
  tfCommunicationTemplate,
  longCaseRevocationTemplate,
] as Template[];
