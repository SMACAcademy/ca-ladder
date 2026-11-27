/**
 * L01 the structure of the judiciary (c4): the court hierarchy in order, where an appeal lies, the
 * place of tribunals, and a short note on the structure.
 */
import type { LongQuestion, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import { FRAME, PEOPLE, ROMAN, TOPIC, bankMcq, bankTf, err, fill, mcqBody, mcqOk, meta, pickTwo, pickVars, readBack, readLabelled, sequenceText, sumOf, type Body, type McqScenario, type TfEntry } from './L01.shared';

// ---------------------------------------------------------------- c4: courts from highest to lowest

const SC = 'Supreme Court of India';
const HC = 'High Court';
const DJ = 'Court of the District Judge';
const CJSD = 'Court of the Civil Judge (Senior Division)';
const CJJD = 'Court of the Civil Judge (Junior Division)';
const CS = 'Court of Session';
const CJM = 'Court of the Chief Judicial Magistrate';
const JM1 = 'Court of a Judicial Magistrate of the first class';
const JM2 = 'Court of a Judicial Magistrate of the second class';

const CIVIL_CHAIN = [SC, HC, DJ, CJSD, CJJD] as const;
const CRIMINAL_CHAIN = [SC, HC, CS, CJM, JM1, JM2] as const;

const ABOVE: Record<string, string> = {
  [SC]: 'it is the highest court of appeal in India, and the law it declares binds every court',
  [HC]: 'it is the highest court of the State and superintends every court below it',
  [DJ]: 'it is the principal civil court of the district, above the Civil Judges',
  [CJSD]: 'it tries suits of higher value than a Civil Judge (Junior Division)',
  [CS]: 'it is the highest criminal court of the district and hears appeals from the magistrates',
  [CJM]: 'it heads the Judicial Magistrates of the district and supervises them',
  [JM1]: 'it has wider powers of trial and sentence than a Judicial Magistrate of the second class',
};

/** Rank of a court, read from its words (independent of the chains). */
function courtRank(name: string): number {
  const rules: [RegExp, number][] = [
    [/^Supreme Court/, 1],
    [/^High Court$/, 2],
    [/District Judge|Court of Session/, 3],
    [/Senior Division|Chief Judicial/, 4],
    [/Junior Division|first class/, 5],
    [/second class/, 6],
  ];
  return rules.find(([re]) => re.test(name))?.[1] ?? 0;
}

const COURT_ASK = 'Arrange these courts from the highest to the lowest:';
const SIDE = {
  civil: { intro: 'A civil dispute can travel up through the courts of India.', convention: 'Subordinate civil courts are named as in most States; the names differ in some States.' },
  criminal: { intro: 'A criminal case can travel up through the courts of India.', convention: 'Criminal courts are named as in the Bharatiya Nagarik Suraksha Sanhita, 2023.' },
} as const;

function swaps<T>(order: readonly T[]): { at: number; seq: T[] }[] {
  return order.slice(0, -1).map((_, at) => {
    const seq = [...order];
    [seq[at], seq[at + 1]] = [seq[at + 1] as T, seq[at] as T];
    return { at, seq };
  });
}

export const mcqCourtOrderTemplate: Template<McqQuestion> = {
  ...meta('L01.mcq-court-order', 'c4', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const side = rng.pick(['civil', 'criminal'] as const);
    const chain: readonly string[] = side === 'civil' ? CIVIL_CHAIN : CRIMINAL_CHAIN;
    const drop = rng.shuffle(chain.map((_, i) => i)).slice(0, chain.length - 4);
    const order = chain.filter((_, i) => !drop.includes(i));
    const shown = rng.shuffle(order);
    if (shown.every((s, i) => s === order[i])) return null;
    const errors = swaps(order).map(({ at, seq }) => {
      const higher = order[at] ?? '';
      const lower = order[at + 1] ?? '';
      return err(sequenceText(shown, seq), `Placed the ${lower} above the ${higher}.`, `The ${higher} ranks above the ${lower}: ${ABOVE[higher] ?? ''}.`, at === 1 ? true : undefined);
    });
    const list = shown.map((s, i) => `${ROMAN[i]} ${s}`).join('\n');
    return mcqBody(rng, {
      prompt: { text: `${SIDE[side].intro}\n\n${COURT_ASK}\n${list}` },
      conventions: [FRAME, SIDE[side].convention],
      hints: ['The Supreme Court is at the top and the High Court of the State comes next.', 'Below the High Court come the courts of the district, the senior ones first.'],
      working: [{ title: 'The hierarchy', text: order.map((s) => `${ROMAN[shown.indexOf(s)]} ${s}`).join(', above ') + '.' }],
      explanation: `${sequenceText(shown, order)}. The Supreme Court is at the top, then the High Court, then the courts of the district in order of seniority.`,
      correct: sequenceText(shown, order),
      errors,
    });
  },
  verify(q) {
    if (q.conventions[0] !== FRAME || !q.prompt.text.includes(COURT_ASK)) return false;
    const shown = readLabelled(q.prompt.text);
    const ranks = shown.map(courtRank);
    if (shown.length !== 4 || ranks.some((r) => r === 0) || new Set(ranks).size !== 4) return false;
    const sorted = [...shown].sort((a, b) => courtRank(a) - courtRank(b));
    return mcqOk(q, sequenceText(shown, sorted));
  },
};

// ---------------------------------------------------------------- c4: where an appeal lies

const F_SC = 'The Supreme Court of India';
const F_HC = 'The High Court';
const F_NCLAT = 'The National Company Law Appellate Tribunal (NCLAT)';
const F_SAT = 'The Securities Appellate Tribunal (SAT)';
const F_DRAT = 'The Debts Recovery Appellate Tribunal';
const F_CS = 'The Court of Session';

const HEARS: Record<string, string> = {
  [F_SC]: 'the Supreme Court hears appeals from the High Courts and, on questions of law, from appellate tribunals such as the NCLAT and the SAT',
  [F_HC]: 'the High Court hears appeals from the courts below it in the State, such as the Court of Session',
  [F_NCLAT]: 'the NCLAT hears appeals from the National Company Law Tribunal and from the Competition Commission of India',
  [F_SAT]: 'the SAT hears appeals against orders of SEBI and of some other financial-sector regulators',
  [F_DRAT]: 'the Debts Recovery Appellate Tribunal hears appeals from the Debts Recovery Tribunals',
  [F_CS]: 'the Court of Session hears appeals from the Judicial Magistrates of its division',
};

const forum = (f: string, mistake: string, key?: true) => err(f, mistake, `Not here: ${HEARS[f] ?? ''}.`, key);

const APPEAL_SCENARIOS: McqScenario[] = [
  {
    id: 'nclt-company',
    text: 'The National Company Law Tribunal passes an order under the Companies Act, 2013 against {co} Agro Private Limited, and the company wants to appeal.',
    answer: F_NCLAT,
    wrong: [forum(F_HC, 'Sent the appeal to the High Court, as for a lower court’s decision.', true), forum(F_SC, 'Went straight to the Supreme Court.'), forum(F_SAT, 'Sent a company law appeal to the securities tribunal.')],
    rule: 'An appeal against an order of the National Company Law Tribunal lies to the National Company Law Appellate Tribunal.',
  },
  {
    id: 'nclt-insolvency',
    text: 'The National Company Law Tribunal admits an application to start the corporate insolvency resolution process of {co} Textiles Limited. A director of the company wants to appeal against the order.',
    answer: F_NCLAT,
    wrong: [forum(F_SC, 'Went straight to the Supreme Court.', true), forum(F_DRAT, 'Applied the route for individuals’ insolvency to a company.'), forum(F_HC, 'Sent the appeal to the High Court.')],
    rule: 'Under the Insolvency and Bankruptcy Code, 2016 an appeal against an order of the National Company Law Tribunal lies to the National Company Law Appellate Tribunal.',
  },
  {
    id: 'nclat',
    text: '{co} Agro Private Limited has lost its appeal before the National Company Law Appellate Tribunal and wants to challenge the order on a question of law.',
    answer: F_SC,
    wrong: [forum(F_HC, 'Thought a High Court sits above the appellate tribunal.', true), forum(F_SAT, 'Sent the appeal to another tribunal.'), forum(F_NCLAT, 'Sent the appeal back to the tribunal that decided it.')],
    rule: 'An appeal against an order of the National Company Law Appellate Tribunal lies to the Supreme Court on a question of law.',
  },
  {
    id: 'sebi',
    text: 'SEBI imposes a penalty on {p}, a stock broker, for breaking its regulations, and {p} wants to appeal.',
    answer: F_SAT,
    wrong: [forum(F_NCLAT, 'Sent a securities appeal to the company law tribunal.', true), forum(F_HC, 'Sent the appeal to the High Court.'), forum(F_SC, 'Went straight to the Supreme Court.')],
    rule: 'A person aggrieved by an order of SEBI or its adjudicating officer appeals to the Securities Appellate Tribunal.',
  },
  {
    id: 'sat',
    text: '{p} has lost an appeal before the Securities Appellate Tribunal and wants to challenge its order on a question of law.',
    answer: F_SC,
    wrong: [forum(F_HC, 'Thought a High Court sits above the appellate tribunal.', true), forum(F_NCLAT, 'Sent the appeal to another tribunal.'), forum(F_SAT, 'Sent the appeal back to the tribunal that decided it.')],
    rule: 'An appeal against an order of the Securities Appellate Tribunal lies to the Supreme Court on a question of law.',
  },
  {
    id: 'cci',
    text: 'The Competition Commission of India finds that {co} Cement Limited took part in a cartel and imposes a penalty. The company wants to appeal.',
    answer: F_NCLAT,
    wrong: [forum(F_SAT, 'Sent a competition appeal to the securities tribunal.', true), forum(F_HC, 'Sent the appeal to the High Court.'), forum(F_SC, 'Went straight to the Supreme Court.')],
    rule: 'Appeals against orders of the Competition Commission of India lie to the National Company Law Appellate Tribunal.',
  },
  {
    id: 'drt',
    text: 'A Debts Recovery Tribunal orders {p} to pay a bank’s dues, and {p} wants to appeal.',
    answer: F_DRAT,
    wrong: [forum(F_NCLAT, 'Sent a debt recovery appeal to the company law tribunal.', true), forum(F_HC, 'Sent the appeal to the High Court.'), forum(F_SC, 'Went straight to the Supreme Court.')],
    rule: 'An appeal against an order of a Debts Recovery Tribunal lies to the Debts Recovery Appellate Tribunal.',
  },
  {
    id: 'sessions',
    text: 'A Court of Session convicts {p} after a trial, and {p} wants to appeal.',
    answer: F_HC,
    wrong: [forum(F_SC, 'Went straight to the Supreme Court.', true), forum(F_NCLAT, 'Sent a criminal appeal to a company law tribunal.'), forum(F_SAT, 'Sent a criminal appeal to the securities tribunal.')],
    rule: 'An appeal against a conviction in a trial held by a Court of Session lies to the High Court.',
  },
  {
    id: 'magistrate',
    text: 'A Judicial Magistrate of the first class convicts {p} of a minor offence after a trial, and {p} wants to appeal.',
    answer: F_CS,
    wrong: [forum(F_HC, 'Skipped the Court of Session.', true), forum(F_SC, 'Went straight to the Supreme Court.'), forum(F_DRAT, 'Sent a criminal appeal to a debt recovery tribunal.')],
    rule: 'An appeal against a conviction by a Judicial Magistrate lies to the Court of Session.',
  },
];

const APPEAL_KEY: Record<string, string> = {
  'nclt-company': F_NCLAT,
  'nclt-insolvency': F_NCLAT,
  nclat: F_SC,
  sebi: F_SAT,
  sat: F_SC,
  cci: F_NCLAT,
  drt: F_DRAT,
  sessions: F_HC,
  magistrate: F_CS,
};

const APPEAL_ASK = 'Where does the appeal lie?';
const APPEAL_HINTS = ['Find the body that made the order, then the forum the law names for appeals from it.', 'Appellate tribunals sit above their tribunals and regulators; on questions of law the Supreme Court sits above them.'];

export const mcqAppealForumTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-appeal-forum',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: APPEAL_ASK,
  scenarios: APPEAL_SCENARIOS,
  key: APPEAL_KEY,
  hints: APPEAL_HINTS,
  conventions: ['Take the appeal as one the law allows; ignore time limits and fees.'],
});

// ---------------------------------------------------------------- c4: set of four appeal routes

const SET_ID = 'L01.set-appeal-route';
const SET_VERSION = 1;

/** The forum for an appeal, read from the item's words (independent of the key table). */
function forumOf(text: string): string | undefined {
  const rules: [RegExp, string][] = [
    [/lost (?:its|an) appeal before/, F_SC],
    [/National Company Law Tribunal|Competition Commission/, F_NCLAT],
    [/^SEBI imposes/, F_SAT],
    [/Debts Recovery Tribunal/, F_DRAT],
    [/Court of Session convicts/, F_HC],
    [/Judicial Magistrate of the first class convicts/, F_CS],
  ];
  return rules.find(([re]) => re.test(text))?.[1];
}

export const setAppealRouteTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c4', 'set', 'complex', 4, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const picks = rng.shuffle(APPEAL_SCENARIOS).slice(0, 4);
    const v = pickVars(rng);
    try {
      const items: McqQuestion[] = picks.map((s, i) => {
        const { options, answer, errors } = mcqFromErrors(rng, fill(s.answer, v), s.wrong.map((e) => ({ ...e, value: fill(e.value, v), mistake: fill(e.mistake, v), why: fill(e.why, v) })));
        return {
          id: `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${i + 1}`,
          templateId: SET_ID,
          topicId: TOPIC,
          conceptId: 'c4',
          kind: 'mcq',
          difficulty: 'complex',
          marks: 1,
          prompt: { text: `(${String.fromCharCode(97 + i)}) ${fill(s.text, v)} ${APPEAL_ASK}` },
          conventions: [FRAME],
          hints: [],
          working: [],
          explanation: `${fill(s.answer, v)}. ${fill(s.rule, v)}`,
          options,
          answer,
          errors,
        };
      });
      return {
        prompt: { text: 'Each part describes an order that someone wants to challenge. Say where the appeal lies.' },
        conventions: [FRAME, 'Take each appeal as one the law allows; ignore time limits and fees.'],
        hints: APPEAL_HINTS,
        working: picks.map((s, i) => ({ title: `Part (${String.fromCharCode(97 + i)})`, text: fill(s.rule, v) })),
        explanation: 'Orders of tribunals and regulators go first to the appellate forum their Act names; from the appellate tribunals, and from the High Courts, the appeal lies to the Supreme Court.',
        items,
      };
    } catch {
      return null;
    }
  },
  verify(q) {
    return (
      q.conventions[0] === FRAME &&
      q.items.length === 4 &&
      q.items.every((item) => {
        if (item.kind !== 'mcq') return false;
        const text = item.prompt.text.replace(/^\([a-d]\) /, '');
        const expected = forumOf(text);
        return expected !== undefined && item.conventions[0] === FRAME && mcqOk(item, expected);
      }) &&
      sumOf(q.items.map((item) => item.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c4: true/false on the judiciary

const COURT_STATEMENTS: TfEntry[] = [
  { id: 'apex', text: 'The Supreme Court is the highest court of appeal in India.', answer: true, reason: 'The Supreme Court stands at the top of a single, integrated judiciary and hears appeals from the High Courts and from appellate tribunals.', mistake: 'Thought each High Court has the last word in its State.', why: 'Appeals from the High Courts lie to the Supreme Court.' },
  { id: 'ministry-control', text: 'In deciding cases, the High Courts act under the directions of the Ministry of Law and Justice.', answer: false, reason: 'The judiciary is independent of the executive; the Ministry of Law and Justice deals with the administration of justice but cannot direct a court how to decide a case.', mistake: 'Treated the courts as part of a ministry.', why: 'Judicial independence keeps the executive out of decisions.' },
  { id: 'writs', text: 'A High Court can issue writs for the enforcement of fundamental rights and for other purposes.', answer: true, reason: 'The Constitution gives every High Court power to issue writs for enforcing fundamental rights and for any other purpose, within its territory.', mistake: 'Thought only the Supreme Court can issue writs.', why: 'Both the Supreme Court and the High Courts have writ powers.' },
  { id: 'sessions-top', text: 'The Court of Session is the highest criminal court of a State.', answer: false, reason: 'The Court of Session is the highest criminal court of a sessions division; above it is the High Court of the State.', mistake: 'Placed the Court of Session above the High Court.', why: 'Appeals from the Court of Session lie to the High Court.' },
  { id: 'nclt-ibc', text: 'The National Company Law Tribunal is the adjudicating authority for the insolvency resolution of companies under the Insolvency and Bankruptcy Code, 2016.', answer: true, reason: 'The Code makes the National Company Law Tribunal the adjudicating authority for corporate persons; the Debts Recovery Tribunal plays that role for individuals and partnership firms.', mistake: 'Thought the IBBI decides insolvency cases.', why: 'The IBBI regulates; the tribunal decides.' },
  { id: 'nclt-sc', text: 'An appeal against an order of the National Company Law Tribunal lies directly to the Supreme Court.', answer: false, reason: 'An appeal against an order of the National Company Law Tribunal lies first to the National Company Law Appellate Tribunal, and only then, on a question of law, to the Supreme Court.', mistake: 'Skipped the appellate tribunal.', why: 'Each tribunal has its own appellate tribunal above it.' },
  { id: 'district-control', text: 'The High Court of a State controls the district courts and the courts subordinate to them.', answer: true, reason: 'The Constitution vests control over the district courts and the courts subordinate to them in the High Court.', mistake: 'Thought the State Government controls the subordinate courts.', why: 'Control by the High Court keeps the lower judiciary independent.' },
  { id: 'tribunal-final', text: 'Orders of tribunals such as the Securities Appellate Tribunal are final and can never be taken to any court.', answer: false, reason: 'An appeal lies from the Securities Appellate Tribunal to the Supreme Court on a question of law, and tribunal orders are open to judicial review.', mistake: 'Thought tribunals stand outside the court system.', why: 'Tribunals sit within the judicial hierarchy topped by the Supreme Court.' },
];

const COURT_VERDICTS: Record<string, boolean> = { apex: true, 'ministry-control': false, writs: true, 'sessions-top': false, 'nclt-ibc': true, 'nclt-sc': false, 'district-control': true, 'tribunal-final': false };

export const tfJudiciaryTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-judiciary',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: COURT_STATEMENTS,
  key: COURT_VERDICTS,
  hints: ['India has one integrated judiciary: the Supreme Court, the High Courts and the subordinate courts, with tribunals alongside.', 'The judiciary is independent of the ministries.'],
});

// ---------------------------------------------------------------- c4: short note on the structure

const NOTE_HEADS = ['Supreme Court', 'High Courts', 'Subordinate courts', 'Tribunals'] as const;
const NOTE_POINTS = [
  'the highest court of appeal in India; the law it declares binds all courts, and it can issue writs to enforce fundamental rights.',
  'the highest court in each State (a High Court may serve more than one State or Union territory); it hears appeals from the courts below, issues writs and superintends the subordinate courts.',
  'in each district, the District Judge and the Civil Judges hear civil cases, and the Court of Session and the Judicial Magistrates hear criminal cases, all under the control of the High Court.',
  'bodies set up by statute, such as the National Company Law Tribunal and its Appellate Tribunal and the Securities Appellate Tribunal, decide specialised disputes; appeals from the appellate tribunals lie to the Supreme Court.',
] as const;

const ROLES_ASKING = ['an article assistant who has just joined', 'a new trainee at', 'a junior accountant at'] as const;

export const longNoteJudiciaryTemplate: Template<LongQuestion> = {
  ...meta('L01.long-note-judiciary', 'c4', 'long', 'complex', 4),
  generate(rng): Body<LongQuestion> | null {
    const [p] = pickTwo(rng, PEOPLE);
    const v = pickVars(rng);
    const role = rng.pick(ROLES_ASKING);
    const steps = NOTE_HEADS.map((h, i) => ({ text: `${h}: ${NOTE_POINTS[i] ?? ''}`, marks: 1 }));
    return {
      prompt: { text: `${p}, ${role} ${v.co} & Associates, asks how the courts of India fit together.\n\nWrite a short note on the structure of the judiciary in India. (4 marks)` },
      conventions: [FRAME, 'One mark for each level described: the Supreme Court, the High Courts, the subordinate courts and the tribunals.'],
      hints: ['Work from the top down: the Supreme Court, the High Courts, then the courts of the district.', 'Finish with the tribunals that sit alongside the courts.'],
      working: steps.map((s, i) => ({ title: NOTE_HEADS[i] ?? '', text: NOTE_POINTS[i] ?? '' })),
      explanation: 'India has a single, integrated judiciary: the Supreme Court at the top, a High Court for each State, and the subordinate civil and criminal courts in every district, with statutory tribunals for specialised disputes.',
      steps,
    };
  },
  verify(q) {
    const fits = readBack('{p}, {rest} & Associates, asks how the courts of India fit together.\n\nWrite a short note on the structure of the judiciary in India. (4 marks)', q.prompt.text);
    const heads = [/^Supreme Court: the highest court of appeal/, /^High Courts: the highest court in each State/, /^Subordinate courts: .*District Judge.*Court of Session/, /^Tribunals: bodies set up by statute/];
    return (
      fits !== null &&
      q.conventions[0] === FRAME &&
      q.steps.length === 4 &&
      q.steps.every((s, i) => s.marks === 1 && (heads[i]?.test(s.text) ?? false)) &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

export const courtTemplates: Template[] = [mcqCourtOrderTemplate, mcqAppealForumTemplate, setAppealRouteTemplate, tfJudiciaryTemplate, longNoteJudiciaryTemplate] as Template[];
