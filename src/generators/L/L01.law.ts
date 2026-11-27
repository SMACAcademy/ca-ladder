/**
 * L01 law itself: its sources (c1), how a central law is made (c2) and how law is enforced (c3).
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { FRAME, ROMAN, bankMcq, bankTf, err, mcqBody, mcqOk, meta, readLabelled, sequenceText, type Body, type McqScenario, type TfEntry } from './L01.shared';

// ---------------------------------------------------------------- c1: sources of law

const STATUTE = 'Legislation (an Act of a legislature)';
const DELEGATED = 'Delegated (subordinate) legislation';
const PRECEDENT = 'Judicial precedent';
const CUSTOM = 'Custom';
const CONSTITUTION = 'The Constitution, the supreme law';

const SOURCE_IS: Record<string, string> = {
  [STATUTE]: 'legislation is a law enacted by Parliament or a State Legislature itself',
  [DELEGATED]: 'delegated legislation is made by the executive or a regulator under powers given by an Act',
  [PRECEDENT]: 'a precedent is a principle laid down by a court that later courts must follow',
  [CUSTOM]: 'a custom is a long, continuous and reasonable practice that the courts recognise',
  [CONSTITUTION]: 'the Constitution sets the limits within which every other law must stay',
};

const src = (s: string, mistake: string, key?: true) => err(s, mistake, `Not here: ${SOURCE_IS[s] ?? ''}.`, key);

const SOURCE_SCENARIOS: McqScenario[] = [
  {
    id: 'act',
    text: 'Parliament passes a Bill to regulate online gaming companies, the President gives assent, and it is published as an Act. {co} Games Private Limited must now follow it.',
    answer: STATUTE,
    wrong: [src(DELEGATED, 'Took an Act of Parliament for rules made under an Act.', true), src(PRECEDENT, 'Thought the law came from a court decision.'), src(CUSTOM, 'Thought the law came from a trade practice.')],
    rule: 'An Act passed by Parliament and assented to by the President is legislation, the main source of law in India.',
  },
  {
    id: 'rules',
    text: 'An Act of Parliament empowers the Central Government to make rules to carry out its provisions. The Government notifies rules setting out the forms that {co} Traders must file under the Act.',
    answer: DELEGATED,
    wrong: [src(STATUTE, 'Took rules made by the Government for an Act of Parliament.', true), src(CONSTITUTION, 'Thought the rules came from the Constitution.'), src(PRECEDENT, 'Thought the rules came from a court decision.')],
    rule: 'Rules made by the executive under powers given by an Act are delegated (subordinate) legislation; they bind only so far as they stay within the parent Act.',
  },
  {
    id: 'regulations',
    text: 'SEBI frames regulations on the disclosures that listed companies such as {co} Industries Limited must make, using powers given to it by the Securities and Exchange Board of India Act, 1992.',
    answer: DELEGATED,
    wrong: [src(STATUTE, 'Took regulations framed by a regulator for an Act of Parliament.', true), src(CUSTOM, 'Thought the disclosures rest on market practice.'), src(PRECEDENT, 'Thought the regulations came from a court decision.')],
    rule: 'Regulations framed by a regulator under powers given by an Act are delegated legislation; the Act itself is the legislation.',
  },
  {
    id: 'precedent',
    text: 'In a dispute between {p} and {q}, a High Court applies a principle that the Supreme Court laid down in an earlier case on the same point.',
    answer: PRECEDENT,
    wrong: [src(STATUTE, 'Thought the Supreme Court enacts laws.', true), src(CUSTOM, 'Took a court’s principle for a practice of the people.'), src(DELEGATED, 'Thought the principle was a rule made by the Government.')],
    rule: 'The law declared by the Supreme Court binds all courts in India, so the principle is a judicial precedent.',
  },
  {
    id: 'custom',
    text: 'For generations the traders of a wholesale market have followed a reasonable practice on when payment falls due. No Act deals with the point, and a court enforces the practice in a dispute between {p} and {q}.',
    answer: CUSTOM,
    wrong: [src(PRECEDENT, 'Took the court’s enforcement for the source of the rule.', true), src(STATUTE, 'Thought every enforceable rule must come from an Act.'), src(DELEGATED, 'Thought the practice came from rules made by the Government.')],
    rule: 'A long, continuous and reasonable practice that does not conflict with any law is a custom, and courts may enforce it.',
  },
  {
    id: 'constitution',
    text: 'A court declares a provision of an Act void because it takes away a fundamental right of citizens such as {p}.',
    answer: CONSTITUTION,
    wrong: [src(STATUTE, 'Thought an Act of a legislature has the last word.', true), src(PRECEDENT, 'Thought the court’s own earlier decisions are the highest law.'), src(CUSTOM, 'Thought custom can override an Act.')],
    rule: 'The Constitution is the supreme law: a law that takes away or abridges a fundamental right is void to that extent.',
  },
];

const SOURCE_KEY: Record<string, string> = { act: STATUTE, rules: DELEGATED, regulations: DELEGATED, precedent: PRECEDENT, custom: CUSTOM, constitution: CONSTITUTION };

export const mcqSourceOfLawTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-source-of-law',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Which source of law is at work here?',
  scenarios: SOURCE_SCENARIOS,
  key: SOURCE_KEY,
  hints: ['Ask who made the rule: a legislature, the executive or a regulator under an Act, a court, or the people by long practice.', 'The Constitution stands above every other source.'],
});

const SOURCE_STATEMENTS: TfEntry[] = [
  { id: 'supreme', text: 'The Constitution of India is the supreme law, and a law that takes away a fundamental right is void to the extent it does so.', answer: true, reason: 'Every law must conform to the Constitution, and a law taking away or abridging a fundamental right is void to the extent of the conflict.', mistake: 'Thought an Act of Parliament ranks above the Constitution.', why: 'Parliament itself works within the Constitution.' },
  { id: 'rules-override', text: 'Rules made by the Central Government under an Act can override the provisions of that Act.', answer: false, reason: 'Delegated legislation is valid only within the powers given by the parent Act; a rule that goes beyond or conflicts with the Act is void.', mistake: 'Treated delegated legislation as equal to the Act.', why: 'A rule draws all its force from the Act that permits it.' },
  { id: 'binding', text: 'The law declared by the Supreme Court is binding on all courts within the territory of India.', answer: true, reason: 'Under the Constitution, the law declared by the Supreme Court binds every court in India, which makes its judgments a source of law.', mistake: 'Thought court decisions decide only the case before them.', why: 'Supreme Court rulings bind all later courts on the same point.' },
  { id: 'custom-statute', text: 'A custom is enforced by the courts even where it conflicts with an Act of Parliament.', answer: false, reason: 'A custom is recognised only if it is ancient, certain and reasonable and does not conflict with any statute; an Act prevails over it.', mistake: 'Thought long practice outranks an Act.', why: 'Legislation overrides any custom that conflicts with it.' },
  { id: 'sebi-regs', text: 'Regulations framed by SEBI under the Securities and Exchange Board of India Act, 1992 are a form of delegated legislation.', answer: true, reason: 'SEBI frames them under powers given by an Act of Parliament, which makes them delegated (subordinate) legislation.', mistake: 'Thought only Acts of Parliament can bind companies.', why: 'Regulators make binding law within the powers their Acts give.' },
  { id: 'states', text: 'Only Parliament can make laws in India; State Legislatures have no law-making power.', answer: false, reason: 'The Constitution divides subjects between the Union and the States, and State Legislatures make laws on the subjects given to them.', mistake: 'Forgot the law-making power of the States.', why: 'India is a federation in which both Parliament and the States legislate.' },
  { id: 'hc-binds-sc', text: 'A judgment of a High Court is binding on the Supreme Court.', answer: false, reason: 'Precedent binds downwards: the Supreme Court’s law binds the High Courts, not the other way round.', mistake: 'Reversed the direction of precedent.', why: 'A lower court cannot bind a higher one.' },
  { id: 'ignorance', text: 'Ignorance of the law is no excuse for breaking it.', answer: true, reason: 'Every person is presumed to know the law of the land, so not knowing a law does not excuse a breach of it.', mistake: 'Thought a person who did not know of a law cannot be held to it.', why: 'The law would be unenforceable if ignorance excused breaches.' },
];

const SOURCE_VERDICTS: Record<string, boolean> = { supreme: true, 'rules-override': false, binding: true, 'custom-statute': false, 'sebi-regs': true, states: false, 'hc-binds-sc': false, ignorance: true };

export const tfSourcesTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-sources',
  conceptId: 'c1',
  difficulty: 'medium',
  entries: SOURCE_STATEMENTS,
  key: SOURCE_VERDICTS,
  hints: ['Place each source in its rank: the Constitution, then Acts, then rules and regulations made under Acts.', 'Precedent binds downwards, from the higher court to the lower.'],
});

// ---------------------------------------------------------------- c2: stages of a Bill, in order

const STAGES = [
  'Introduction of the Bill in the Lok Sabha (first reading)',
  'General discussion and clause-by-clause consideration in the Lok Sabha (second reading)',
  'Passing of the Bill by the Lok Sabha (third reading)',
  'Consideration and passing of the Bill by the Rajya Sabha',
  'Assent of the President',
  'Publication of the Act in the Official Gazette',
] as const;

/** Why each stage comes before the next one. */
const STAGE_BEFORE: Record<string, string> = {
  [STAGES[0]]: 'every later stage needs a Bill already introduced in the House',
  [STAGES[1]]: 'the House must discuss and consider the Bill before it can pass it',
  [STAGES[2]]: 'the House where the Bill began must pass it before it goes to the other House or for assent',
  [STAGES[3]]: 'the Bill goes for the President’s assent only after both Houses have passed it',
  [STAGES[4]]: 'the Bill becomes an Act on assent, and only an Act is published',
};

/** Sequences made by swapping two neighbours of `order`. */
function neighbourSwaps<T>(order: readonly T[]): { at: number; seq: T[] }[] {
  return order.slice(0, -1).map((_, at) => {
    const seq = [...order];
    [seq[at], seq[at + 1]] = [seq[at + 1] as T, seq[at] as T];
    return { at, seq };
  });
}

/** Rank of a stage in the life of a Bill, read from its words (independent of the STAGES list). */
function stageRank(text: string): number {
  const rules: [RegExp, number][] = [
    [/^Introduction/, 1],
    [/second reading/, 2],
    [/third reading/, 3],
    [/Rajya Sabha/, 4],
    [/^Assent/, 5],
    [/^Publication/, 6],
  ];
  return rules.find(([re]) => re.test(text))?.[1] ?? 0;
}

const ORDER_ASK = 'Arrange these stages in the order in which they happen:';

export const mcqLawMakingOrderTemplate: Template<McqQuestion> = {
  ...meta('L01.mcq-law-making-order', 'c2', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const skip = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2);
    const order = STAGES.filter((_, i) => !skip.includes(i));
    const shown = rng.shuffle(order);
    if (shown.every((s, i) => s === order[i])) return null;
    const swaps = neighbourSwaps(order);
    // The key slip is the swap that puts the President's assent too early, or else the last swap.
    const keyAt = swaps.find((s) => order[s.at + 1] === STAGES[4])?.at ?? swaps.length - 1;
    const errors = swaps.map(({ at, seq }) => {
      const first = order[at] ?? '';
      const second = order[at + 1] ?? '';
      return err(sequenceText(shown, seq), `Put “${second}” before “${first}”.`, `“${first}” comes first: ${STAGE_BEFORE[first] ?? ''}.`, at === keyAt ? true : undefined);
    });
    const list = shown.map((s, i) => `${ROMAN[i]} ${s}`).join('\n');
    return mcqBody(rng, {
      prompt: { text: `An ordinary Bill moved by the Central Government becomes an Act.\n\n${ORDER_ASK}\n${list}` },
      conventions: [FRAME, 'The Bill is an ordinary Bill, not a Money Bill. It is introduced in the Lok Sabha and passed by both Houses without a joint sitting.'],
      hints: ['A Bill passes through three readings in the House where it begins, then goes to the other House.', 'It becomes an Act only on the President’s assent, and is published after that.'],
      working: [{ title: 'The life of a Bill', text: order.map((s) => `${ROMAN[shown.indexOf(s)]} ${s}`).join(', then ') + '.' }],
      explanation: `${sequenceText(shown, order)}. A Bill is introduced, discussed and passed in one House, then passed by the other, then receives the President’s assent and is published as an Act.`,
      correct: sequenceText(shown, order),
      errors,
    });
  },
  verify(q) {
    if (q.conventions[0] !== FRAME || !q.prompt.text.includes(ORDER_ASK)) return false;
    const shown = readLabelled(q.prompt.text);
    if (shown.length !== 4 || shown.some((s) => stageRank(s) === 0)) return false;
    const sorted = [...shown].sort((a, b) => stageRank(a) - stageRank(b));
    return mcqOk(q, sequenceText(shown, sorted));
  },
};

// ---------------------------------------------------------------- c2: the route of a Bill

const ROUTE_SCENARIOS: McqScenario[] = [
  {
    id: 'money-intro',
    text: 'The Central Government wants to introduce a Money Bill dealing with the imposition of a new tax.',
    answer: 'Only in the Lok Sabha, on the recommendation of the President',
    wrong: [
      err('In either House of Parliament', 'Applied the rule for ordinary Bills to a Money Bill.', 'An ordinary Bill may begin in either House, but a Money Bill can begin only in the Lok Sabha.', true),
      err('Only in the Rajya Sabha', 'Reversed the roles of the two Houses.', 'The Rajya Sabha can only make recommendations on a Money Bill; it cannot be introduced there.'),
      err('In a joint sitting of both Houses', 'Thought a joint sitting is a place to introduce Bills.', 'A joint sitting only resolves a deadlock on an ordinary Bill, and never applies to a Money Bill.'),
    ],
    rule: 'A Money Bill can be introduced only in the Lok Sabha, and only on the recommendation of the President.',
  },
  {
    id: 'money-rs',
    text: 'The Lok Sabha has passed a Money Bill and sent it to the Rajya Sabha.',
    answer: 'The Rajya Sabha may only make recommendations, which the Lok Sabha may accept or reject',
    wrong: [
      err('The Rajya Sabha may reject the Bill, and a joint sitting then decides', 'Applied the deadlock rule for ordinary Bills.', 'A Money Bill cannot be rejected by the Rajya Sabha, and no joint sitting is held on it.', true),
      err('The Rajya Sabha may amend the Bill, and its amendments bind the Lok Sabha', 'Gave the Rajya Sabha equal power over money matters.', 'The Lok Sabha is free to reject every recommendation of the Rajya Sabha on a Money Bill.'),
      err('The Rajya Sabha has no part to play at all', 'Overlooked the Rajya Sabha’s recommendations.', 'The Bill must be sent to the Rajya Sabha, which may make recommendations within the time the Constitution allows.'),
    ],
    rule: 'On a Money Bill the Rajya Sabha can only make recommendations within 14 days; the Lok Sabha may accept or reject them, and the Bill is deemed passed by both Houses.',
  },
  {
    id: 'deadlock',
    text: 'The Lok Sabha has passed an ordinary Bill, but the Rajya Sabha rejects it.',
    answer: 'The President may summon a joint sitting of both Houses to decide on the Bill',
    wrong: [
      err('The Lok Sabha’s decision prevails without any further step', 'Applied the Money Bill rule to an ordinary Bill.', 'Only on a Money Bill does the Lok Sabha prevail on its own; an ordinary Bill needs both Houses or a joint sitting.', true),
      err('The Supreme Court decides whether the Bill becomes law', 'Thought courts settle disputes between the Houses.', 'Courts do not take part in passing Bills; the Constitution provides a joint sitting for this.'),
      err('The Rajya Sabha’s rejection ends the Bill, and nothing more can be done', 'Overlooked the joint sitting.', 'The Constitution provides a joint sitting to resolve a deadlock on an ordinary Bill.'),
    ],
    rule: 'When the Houses disagree on an ordinary Bill, the President may summon a joint sitting, where a majority of the members of both Houses present and voting decides.',
  },
  {
    id: 'ordinance',
    text: 'Neither House of Parliament is in session, and the Central Government needs a law at once to deal with an urgent matter.',
    answer: 'The President may promulgate an ordinance, which must later be laid before Parliament',
    wrong: [
      err('The Union Cabinet may pass the law by itself as an Act', 'Thought the executive can enact Acts.', 'Only Parliament enacts Acts; the executive’s emergency power is the President’s ordinance, which lapses unless Parliament replaces it with an Act.', true),
      err('The Ministry of Law and Justice may issue the law in its own name', 'Took the drafting ministry for a law-maker.', 'The Ministry drafts laws but cannot make them; the ordinance power belongs to the President.'),
      err('Nothing can be done until Parliament meets again', 'Overlooked the ordinance power.', 'The Constitution lets the President make an ordinance when the Houses are not in session.'),
    ],
    rule: 'When Parliament is not in session the President may promulgate an ordinance with the force of an Act; it must be laid before both Houses and ceases to operate six weeks after they reassemble, or earlier if both Houses disapprove it, so a lasting law needs an Act of Parliament.',
  },
  {
    id: 'return',
    text: 'Both Houses have passed an ordinary Bill and sent it for assent. The President has doubts about some of its provisions.',
    answer: 'The President may return it once for reconsideration; if the Houses pass it again, assent cannot be withheld',
    wrong: [
      err('The President may return it again and again until it is changed', 'Thought the power to return has no limit.', 'An ordinary Bill can be returned only once; if passed again, with or without changes, the President must give assent.', true),
      err('The President may amend the provisions personally and then assent', 'Gave the President power to rewrite a Bill.', 'The President can assent, withhold assent or return the Bill, but cannot amend it.'),
      err('The President must assent at once, with no choice at all', 'Overlooked the power to return a Bill.', 'The President may return an ordinary Bill once with a message for reconsideration.'),
    ],
    rule: 'The President may assent, withhold assent or return an ordinary Bill once for reconsideration; if the Houses pass it again, the President shall not withhold assent.',
  },
  {
    id: 'money-dispute',
    text: 'Members of the Rajya Sabha argue that a Bill passed by the Lok Sabha is not really a Money Bill, so the Rajya Sabha should have full power to amend it.',
    answer: 'The Speaker of the Lok Sabha decides whether it is a Money Bill, and that decision is final',
    wrong: [
      err('The President decides whether it is a Money Bill', 'Gave the decision to the President, who only recommends the introduction of a Money Bill.', 'The Constitution makes the Speaker’s certificate final on whether a Bill is a Money Bill.', true),
      err('The Chairman of the Rajya Sabha decides, as the objection is raised in that House', 'Gave the decision to the House raising the objection.', 'Only the Speaker of the Lok Sabha certifies a Money Bill.'),
      err('A joint sitting of both Houses decides the question', 'Thought a joint sitting settles every disagreement.', 'A joint sitting is only for a deadlock on an ordinary Bill.'),
    ],
    rule: 'If a question arises whether a Bill is a Money Bill, the decision of the Speaker of the Lok Sabha is final, and the Speaker certifies it before it goes to the Rajya Sabha.',
  },
  {
    id: 'ordinary-intro',
    text: 'The Ministry of Corporate Affairs wants a Bill amending the Limited Liability Partnership Act, 2008 to be introduced first in the Rajya Sabha.',
    answer: 'It may be introduced in the Rajya Sabha, as an ordinary Bill may begin in either House',
    wrong: [
      err('It must be introduced in the Lok Sabha, as every Bill begins there', 'Applied the Money Bill rule to an ordinary Bill.', 'Only a Money Bill must begin in the Lok Sabha; an ordinary Bill may begin in either House.', true),
      err('It must be introduced at a joint sitting of both Houses', 'Thought a joint sitting is a place to introduce Bills.', 'A joint sitting only resolves a deadlock between the Houses.'),
      err('It needs no introduction, as the Ministry may notify the amendment itself', 'Thought a ministry can amend an Act by notification.', 'An Act can be amended only by Parliament passing an amending Bill.'),
    ],
    rule: 'An ordinary Bill may be introduced in either House of Parliament; only a Money Bill must begin in the Lok Sabha.',
  },
];

const ROUTE_KEY: Record<string, string> = {
  'money-intro': 'Only in the Lok Sabha, on the recommendation of the President',
  'money-rs': 'The Rajya Sabha may only make recommendations, which the Lok Sabha may accept or reject',
  deadlock: 'The President may summon a joint sitting of both Houses to decide on the Bill',
  ordinance: 'The President may promulgate an ordinance, which must later be laid before Parliament',
  return: 'The President may return it once for reconsideration; if the Houses pass it again, assent cannot be withheld',
  'money-dispute': 'The Speaker of the Lok Sabha decides whether it is a Money Bill, and that decision is final',
  'ordinary-intro': 'It may be introduced in the Rajya Sabha, as an ordinary Bill may begin in either House',
};

export const mcqBillRouteTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-bill-route',
  conceptId: 'c2',
  difficulty: 'complex',
  ask: 'What does the Constitution provide in this situation?',
  scenarios: ROUTE_SCENARIOS,
  key: ROUTE_KEY,
  version: 2,
  hints: ['First decide whether the Bill is a Money Bill or an ordinary Bill: the rules for the two differ.', 'The President’s powers are to assent, withhold assent, return an ordinary Bill once, and make ordinances when Parliament is not in session.'],
});

const MAKING_STATEMENTS: TfEntry[] = [
  { id: 'money-ls', text: 'A Money Bill can be introduced only in the Lok Sabha.', answer: true, reason: 'The Constitution requires a Money Bill to be introduced in the Lok Sabha, on the President’s recommendation.', mistake: 'Thought a Money Bill may begin in either House.', why: 'Only ordinary Bills may begin in either House.' },
  { id: 'joint-money', text: 'A joint sitting of both Houses can be held to settle a disagreement over a Money Bill.', answer: false, reason: 'A joint sitting is available only for an ordinary Bill; on a Money Bill the Rajya Sabha can only recommend, and the Lok Sabha’s view prevails.', mistake: 'Applied the joint sitting to a Money Bill.', why: 'The Rajya Sabha cannot block a Money Bill, so there is no deadlock to settle.' },
  { id: 'either-house', text: 'An ordinary Bill may be introduced in either House of Parliament.', answer: true, reason: 'Apart from Money Bills, a Bill may begin in the Lok Sabha or the Rajya Sabha.', mistake: 'Thought every Bill must begin in the Lok Sabha.', why: 'That rule applies only to Money Bills.' },
  { id: 'ordinance-forever', text: 'An ordinance promulgated by the President stays in force for as long as the Government wishes, without any approval by Parliament.', answer: false, reason: 'An ordinance must be laid before both Houses and ceases to operate six weeks after Parliament reassembles, or earlier if both Houses disapprove it; only an Act of Parliament can keep its provisions in force.', mistake: 'Treated an ordinance as a permanent law.', why: 'An ordinance is a stop-gap until Parliament acts.' },
  { id: 'assent', text: 'A Bill passed by both Houses of Parliament becomes an Act only when the President gives assent.', answer: true, reason: 'Assent by the President is the final step that turns a Bill passed by both Houses into an Act.', mistake: 'Thought passing by the Houses is enough.', why: 'Without assent the Bill is not yet law.' },
  { id: 'return-twice', text: 'If Parliament passes an ordinary Bill again after the President returns it for reconsideration, the President may still withhold assent.', answer: false, reason: 'Once the Houses pass the returned Bill again, the President shall not withhold assent.', mistake: 'Thought the President can block an ordinary Bill indefinitely.', why: 'The power to return a Bill can be used only once.' },
  { id: 'commencement', text: 'An Act may come into force on a date that the Central Government notifies later, rather than on the date of assent.', answer: true, reason: 'An Act often provides that it comes into force on the date the Central Government notifies, and may appoint different dates for different provisions.', mistake: 'Thought every Act takes effect on the date of assent.', why: 'The Act itself decides when it commences.' },
  { id: 'skip-rs', text: 'An ordinary Bill passed by the Lok Sabha becomes law without going to the Rajya Sabha.', answer: false, reason: 'An ordinary Bill must be passed by both Houses, or at a joint sitting, before it goes for assent.', mistake: 'Thought the Lok Sabha alone can pass an ordinary Bill.', why: 'Only for a Money Bill is the Rajya Sabha’s role limited to recommendations.' },
];

const MAKING_VERDICTS: Record<string, boolean> = { 'money-ls': true, 'joint-money': false, 'either-house': true, 'ordinance-forever': false, assent: true, 'return-twice': false, commencement: true, 'skip-rs': false };

export const tfLawMakingTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-law-making',
  conceptId: 'c2',
  difficulty: 'easy',
  entries: MAKING_STATEMENTS,
  key: MAKING_VERDICTS,
  version: 2,
  hints: ['Separate the rules for Money Bills from those for ordinary Bills.', 'A Bill becomes an Act on the President’s assent; an ordinance is a temporary law.'],
});

// ---------------------------------------------------------------- c3: enforcement

const CIVIL = 'Civil proceedings for a private remedy';
const CRIMINAL = 'Criminal prosecution for an offence';
const REGULATORY = 'Regulatory action by a regulator or authority';
const APPEAL = 'An appeal to a higher forum';

const MODE_IS: Record<string, string> = {
  [CIVIL]: 'civil proceedings are brought by the person wronged to obtain a remedy such as damages, possession or recovery of money',
  [CRIMINAL]: 'a prosecution is brought by the State to punish an offence, with punishment such as a fine or imprisonment',
  [REGULATORY]: 'regulatory action is taken by a regulator or authority under its own Act, such as directions, penalties or cancelling a registration',
  [APPEAL]: 'an appeal asks a higher court or tribunal to review an order already made',
};

const mode = (m: string, mistake: string, key?: true) => err(m, mistake, `Not here: ${MODE_IS[m] ?? ''}.`, key);

const ENFORCE_SCENARIOS: McqScenario[] = [
  {
    id: 'damages',
    text: '{p} sues {co} Suppliers in a civil court for damages because {co} Suppliers failed to deliver goods under a contract.',
    answer: CIVIL,
    wrong: [mode(CRIMINAL, 'Treated a breach of contract as a crime.', true), mode(REGULATORY, 'Thought a regulator handles private contract disputes.'), mode(APPEAL, 'Took a first claim for an appeal.')],
    rule: 'A suit for damages for breach of contract is civil proceedings: the person wronged seeks a private remedy from a civil court.',
  },
  {
    id: 'possession',
    text: '{p} files a suit asking a civil court to order {q} to hand back possession of a shop that {q} occupies after the lease has ended.',
    answer: CIVIL,
    wrong: [mode(CRIMINAL, 'Treated a property dispute as a prosecution.', true), mode(REGULATORY, 'Thought a regulator returns property.'), mode(APPEAL, 'Took a first claim for an appeal.')],
    rule: 'A suit for possession is civil proceedings for a private remedy, decided by a civil court.',
  },
  {
    id: 'cheating',
    text: 'The police file a charge sheet against {p} for cheating several investors, and the State prosecutes {p} before a magistrate.',
    answer: CRIMINAL,
    wrong: [mode(CIVIL, 'Thought the investors themselves are suing for their money.', true), mode(REGULATORY, 'Took the police for a regulator.'), mode(APPEAL, 'Took a trial for an appeal.')],
    rule: 'A charge sheet followed by a trial before a magistrate is a criminal prosecution: the State seeks to punish an offence.',
  },
  {
    id: 'sebi-penalty',
    text: 'SEBI passes an order imposing a monetary penalty on {co} Industries Limited, a listed company, for disclosing price-sensitive information to the stock exchanges late.',
    answer: REGULATORY,
    wrong: [mode(CRIMINAL, 'Took every penalty for a criminal punishment.', true), mode(CIVIL, 'Thought the investors are suing the company.'), mode(APPEAL, 'Took the regulator’s own order for an appeal.')],
    rule: 'A penalty imposed by SEBI under its own Act is regulatory action; no court is asked to try an offence.',
  },
  {
    id: 'rbi-cancel',
    text: 'The RBI cancels the certificate of registration of {co} Finance Limited, a non-banking financial company, for breaking the RBI’s directions.',
    answer: REGULATORY,
    wrong: [mode(CIVIL, 'Thought only a court can stop a business.', true), mode(CRIMINAL, 'Took a cancellation for a criminal punishment.'), mode(APPEAL, 'Took the regulator’s own order for an appeal.')],
    rule: 'Cancelling a registration under the RBI’s own powers is regulatory action by a regulator.',
  },
  {
    id: 'roc-penalty',
    text: 'The Registrar of Companies, acting as adjudicating officer, imposes a penalty on {co} Agro Private Limited for filing its financial statements late.',
    answer: REGULATORY,
    wrong: [mode(CRIMINAL, 'Took every penalty for a criminal punishment.', true), mode(CIVIL, 'Thought a private party is claiming a remedy.'), mode(APPEAL, 'Took an adjudication for an appeal.')],
    rule: 'An in-house penalty imposed by an authority under the Companies Act, 2013 is regulatory action, not a prosecution.',
  },
  {
    id: 'sat',
    text: '{co} Industries Limited is unhappy with a penalty order passed by SEBI and takes the matter to the Securities Appellate Tribunal.',
    answer: APPEAL,
    wrong: [mode(REGULATORY, 'Took the tribunal for the regulator.', true), mode(CIVIL, 'Thought the company is suing SEBI for damages.'), mode(CRIMINAL, 'Thought the tribunal tries an offence.')],
    rule: 'Taking a regulator’s order to the Securities Appellate Tribunal is an appeal to a higher forum.',
  },
  {
    id: 'sessions-appeal',
    text: '{p}, convicted by a Judicial Magistrate of the first class, challenges the conviction before the Court of Session.',
    answer: APPEAL,
    wrong: [mode(CRIMINAL, 'Took the challenge for a fresh prosecution.', true), mode(CIVIL, 'Thought the convicted person is suing for damages.'), mode(REGULATORY, 'Thought a regulator reviews convictions.')],
    rule: 'A challenge to a magistrate’s conviction before the Court of Session is an appeal to a higher court.',
  },
];

const ENFORCE_KEY: Record<string, string> = { damages: CIVIL, possession: CIVIL, cheating: CRIMINAL, 'sebi-penalty': REGULATORY, 'rbi-cancel': REGULATORY, 'roc-penalty': REGULATORY, sat: APPEAL, 'sessions-appeal': APPEAL };

export const mcqEnforcementTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-enforcement',
  conceptId: 'c3',
  difficulty: 'easy',
  ask: 'What kind of enforcement step is this?',
  scenarios: ENFORCE_SCENARIOS,
  key: ENFORCE_KEY,
  hints: ['Ask who starts the step and what it seeks: a private remedy, punishment by the State, action under a regulator’s own powers, or a review of an order already made.'],
});

const ENFORCE_STATEMENTS: TfEntry[] = [
  { id: 'regulator-powers', text: 'A regulator such as SEBI can investigate, issue directions and impose monetary penalties under the Act that sets it up.', answer: true, reason: 'Regulators are given investigative, directive and penalty powers by their own Acts, so they enforce the law without first going to a court.', mistake: 'Thought only courts can enforce economic laws.', why: 'Parliament gives regulators their own enforcement powers.' },
  { id: 'only-courts', text: 'A monetary penalty for breaking an economic law can be imposed only by a court, never by a regulator or authority.', answer: false, reason: 'Many Acts let a regulator or an adjudicating officer impose penalties, such as SEBI under its Act or the Registrar of Companies under the Companies Act, 2013.', mistake: 'Thought every penalty needs a court.', why: 'Adjudication by regulators is a regular mode of enforcement.' },
  { id: 'courts-review', text: 'The courts enforce the law by deciding disputes, and can strike down executive action that goes beyond what the law allows.', answer: true, reason: 'Courts decide disputes under the law and, through judicial review, set aside action by the Government or a regulator that is beyond its legal powers.', mistake: 'Thought courts cannot question the Government.', why: 'Judicial review keeps the executive within the law.' },
  { id: 'no-remedy', text: 'A person affected by an order of a regulator has no remedy against it.', answer: false, reason: 'Regulators’ orders can be challenged before the appellate tribunal the Act provides, such as the Securities Appellate Tribunal for SEBI’s orders, and further before the courts.', mistake: 'Thought a regulator has the last word.', why: 'Every enforcement order is open to appeal or review.' },
  { id: 'both', text: 'The same act of {p} can lead both to a civil claim for damages by the person harmed and to a criminal prosecution by the State.', answer: true, reason: 'Civil and criminal proceedings serve different ends, a private remedy and punishment, so one act can give rise to both.', mistake: 'Thought one act can lead to only one kind of proceeding.', why: 'A cheat can be sued for the money and also prosecuted.' },
  { id: 'police-debts', text: 'The police enforce contracts by recovering unpaid dues from a debtor on behalf of the creditor.', answer: false, reason: 'A creditor recovers dues through civil proceedings in a civil court; the police deal with offences, not private debts.', mistake: 'Thought the police collect private debts.', why: 'Breach of contract is a civil wrong, not a crime.' },
  { id: 'tribunals', text: 'Tribunals such as the National Company Law Tribunal are bodies set up by statute to decide specialised disputes in a judicial manner.', answer: true, reason: 'A statutory tribunal is a quasi-judicial body that decides the disputes its Act assigns to it, such as company and insolvency matters for the National Company Law Tribunal.', mistake: 'Thought tribunals are only advisory.', why: 'Tribunals decide cases and their orders bind the parties.' },
  { id: 'ignorance-defence', text: '{p} cannot be penalised for breaking a law that {p} did not know about.', answer: false, reason: 'Ignorance of the law is no excuse: every person is presumed to know the law of the land.', mistake: 'Accepted ignorance of the law as a defence.', why: 'Laws could not be enforced if ignorance excused breaches.' },
];

const ENFORCE_VERDICTS: Record<string, boolean> = { 'regulator-powers': true, 'only-courts': false, 'courts-review': true, 'no-remedy': false, both: true, 'police-debts': false, tribunals: true, 'ignorance-defence': false };

export const tfEnforcementTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-enforcement',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: ENFORCE_STATEMENTS,
  key: ENFORCE_VERDICTS,
  hints: ['Law is enforced by the executive and regulators, by courts and by tribunals, each in its own way.', 'Every enforcement order can be taken to a higher forum.'],
});

export const lawTemplates: Template[] = [
  mcqSourceOfLawTemplate,
  tfSourcesTemplate,
  mcqLawMakingOrderTemplate,
  mcqBillRouteTemplate,
  tfLawMakingTemplate,
  mcqEnforcementTemplate,
  tfEnforcementTemplate,
] as Template[];
