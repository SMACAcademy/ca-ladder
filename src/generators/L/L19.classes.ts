/**
 * L19 classes of companies: private, public, One Person and small companies (c3) and the other classes
 * named in the Act (c5). The classification templates print the facts in a table and verify by reading
 * the table back and classifying again by `classOf`, which works only from the printed cells.
 */
import type { CommonError, LongQuestion, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  ACT,
  COMPANIES,
  LONG_MARKS,
  SMALL_CAPITAL_CRORE,
  SMALL_LIMITS,
  SMALL_TURNOVER_CRORE,
  TF_ASK,
  TOPIC,
  bankMcq,
  bankTf,
  err,
  longParts,
  lowerFirst,
  mcqBody,
  mcqOk,
  meta,
  pickTwo,
  sumOf,
  type Body,
  type McqScenario,
  type TfEntry,
} from './L19.shared';

// ---------------------------------------------------------------- facts and classification

export type Relation = 'none' | 'sub-of-public' | 'sub-of-private' | 'holding' | 'section8';

export interface Facts {
  name: string;
  privateArticles: boolean;
  members: number;
  capital: number;
  turnover: number;
  relation: Relation;
  /** Name of the related company (without its suffix), when there is one. */
  other: string;
  /** Voting power held in the relation, in per cent. */
  voting: number;
}

export const PRIVATE_SMALL = 'Private company; a small company';
export const PRIVATE_NOT_SMALL = 'Private company; not a small company';
export const PUBLIC_NOT_SMALL = 'Public company; not a small company';
export const PUBLIC_SMALL = 'Public company; a small company';
export const CLASS_LABELS = [PRIVATE_SMALL, PRIVATE_NOT_SMALL, PUBLIC_NOT_SMALL, PUBLIC_SMALL] as const;

const ARTICLES_PRIVATE = 'Restrict share transfers, limit members to 200, bar public invitations';
const ARTICLES_PUBLIC = 'None of the private company restrictions';
export const CLASS_HEAD = ['Company', 'Articles', 'Members', 'Paid-up share capital', 'Turnover, preceding year', 'Other facts'];

export const crore = (n: number) => `₹ ${n} crore`;
const readCrore = (s: string | undefined) => Number.parseFloat((s ?? '').replace(/[^\d.]/g, ''));

/** Printed on every row, so no company in a classification table falls in the special Act exclusion from small companies. */
export const NO_SPECIAL_ACT = 'not governed by a special Act';

function otherFacts(f: Facts): string {
  switch (f.relation) {
    case 'none':
      return `Neither a holding nor a subsidiary company; not a Section 8 company; ${NO_SPECIAL_ACT}`;
    case 'sub-of-public':
      return `${f.other} Limited, a public company, holds ${f.voting}% of its total voting power; ${NO_SPECIAL_ACT}`;
    case 'sub-of-private':
      return `${f.other} Private Limited holds ${f.voting}% of its total voting power; ${NO_SPECIAL_ACT}`;
    case 'holding':
      return `Holds ${f.voting}% of the total voting power of ${f.other} Private Limited; ${NO_SPECIAL_ACT}`;
    case 'section8':
      return `Registered under Section 8 with a licence; neither a holding nor a subsidiary company; ${NO_SPECIAL_ACT}`;
  }
}

export function factsRow(f: Facts): string[] {
  return [f.name, f.privateArticles ? ARTICLES_PRIVATE : ARTICLES_PUBLIC, String(f.members), crore(f.capital), crore(f.turnover), otherFacts(f)];
}

/** Classify from a printed row alone (the independent route used by verify). */
export function classOf(row: string[], limits = { capital: SMALL_CAPITAL_CRORE, turnover: SMALL_TURNOVER_CRORE }): string | null {
  const [, articles, , capitalCell, turnoverCell, other = ''] = row;
  const capital = readCrore(capitalCell);
  const turnover = readCrore(turnoverCell);
  if (!Number.isFinite(capital) || !Number.isFinite(turnover)) return null;
  const voting = Number(/(\d+)% of/.exec(other)?.[1] ?? 0);
  const control = voting > 50;
  const parentPublic = / Limited, a public company, holds /.test(other) && control;
  if (articles !== ARTICLES_PRIVATE || parentPublic) return PUBLIC_NOT_SMALL;
  const excluded = (control && (/^Holds /.test(other) || / Private Limited holds /.test(other))) || /^Registered under Section 8/.test(other);
  return !excluded && capital <= limits.capital && turnover <= limits.turnover ? PRIVATE_SMALL : PRIVATE_NOT_SMALL;
}

/** Which classification the facts give, worked from the facts themselves. */
function classFromFacts(f: Facts): string {
  if (!f.privateArticles || f.relation === 'sub-of-public') return PUBLIC_NOT_SMALL;
  if (f.relation !== 'none') return PRIVATE_NOT_SMALL;
  return f.capital <= SMALL_CAPITAL_CRORE && f.turnover <= SMALL_TURNOVER_CRORE ? PRIVATE_SMALL : PRIVATE_NOT_SMALL;
}

const MISTAKE: Record<string, string> = {
  [PRIVATE_SMALL]: 'Called it a private company that is a small company.',
  [PRIVATE_NOT_SMALL]: 'Called it a private company that is not a small company.',
  [PUBLIC_NOT_SMALL]: 'Called it a public company.',
  [PUBLIC_SMALL]: 'Applied the small company limits to a public company.',
};

/** Why `label` is wrong for these facts. */
function whyNot(label: string, f: Facts): string {
  const right = classFromFacts(f);
  if (label === PUBLIC_SMALL) return 'A small company must be a company other than a public company, so no public company can be a small company.';
  if (label === PUBLIC_NOT_SMALL) {
    return 'Its articles carry the private company restrictions and it is not a subsidiary of a public company, so it is a private company.';
  }
  if (right === PUBLIC_NOT_SMALL) {
    return f.privateArticles
      ? `A private company that is a subsidiary of a public company is treated as a public company, even though its articles keep the private company restrictions; ${f.other} Limited holds more than one half of its voting power.`
      : 'Its articles do not restrict share transfers, limit the members or bar invitations to the public, so it is not a private company.';
  }
  if (label === PRIVATE_NOT_SMALL) {
    return `Its paid-up capital of ${crore(f.capital)} and turnover of ${crore(f.turnover)} are both within the limits (a figure equal to a limit is within it), and it falls in no excluded class, so it is a small company.`;
  }
  // label is PRIVATE_SMALL and the right answer is PRIVATE_NOT_SMALL
  switch (f.relation) {
    case 'holding':
      return 'A holding company cannot be a small company, whatever its capital and turnover.';
    case 'sub-of-private':
      return 'A subsidiary company cannot be a small company, whatever its capital and turnover.';
    case 'section8':
      return 'A company registered under Section 8 cannot be a small company.';
    default:
      return f.capital > SMALL_CAPITAL_CRORE
        ? `Its paid-up capital of ${crore(f.capital)} is above the limit of ${crore(SMALL_CAPITAL_CRORE)}; both limits must be met.`
        : `Its turnover of ${crore(f.turnover)} is above the limit of ${crore(SMALL_TURNOVER_CRORE)}; both limits must be met.`;
  }
}

/** Kinds of fact pattern the classification templates draw from. */
export type Case = 'small' | 'turnover-over' | 'capital-over' | 'holding' | 'sub-of-private' | 'section8' | 'sub-of-public' | 'public';
export const CASES: Case[] = ['small', 'turnover-over', 'capital-over', 'holding', 'sub-of-private', 'section8', 'sub-of-public', 'public'];

/** Figures drawn as percentages of the current limits, so the pools stay within or above them whatever the limits are. */
const ofLimit = (limit: number, pcts: number[]) => pcts.map((p) => (p * limit) / 100);
const CAP_IN = ofLimit(SMALL_CAPITAL_CRORE, [5, 10, 20, 35, 40, 60, 80, 100]);
const TURN_IN = ofLimit(SMALL_TURNOVER_CRORE, [5, 12, 25, 40, 64, 80, 95, 100]);
const CAP_OVER = ofLimit(SMALL_CAPITAL_CRORE, [120, 150, 200, 250, 400]);
const TURN_OVER = ofLimit(SMALL_TURNOVER_CRORE, [110, 125, 150, 240, 300]);

export function makeFacts(rng: Rng, c: Case, name: string, other: string): Facts {
  const within = { capital: rng.pick(CAP_IN), turnover: rng.pick(TURN_IN) };
  const base: Facts = { name, privateArticles: true, members: rng.int(2, 180), ...within, relation: 'none', other, voting: rng.int(51, 90) };
  switch (c) {
    case 'small':
      return base;
    case 'turnover-over':
      return { ...base, turnover: rng.pick(TURN_OVER) };
    case 'capital-over':
      return { ...base, capital: rng.pick(CAP_OVER) };
    case 'holding':
    case 'sub-of-private':
    case 'section8':
      return { ...base, relation: c };
    case 'sub-of-public':
      return { ...base, relation: 'sub-of-public', ...(rng.bool() ? {} : { turnover: rng.pick(TURN_OVER) }) };
    case 'public':
      return { ...base, privateArticles: false, members: rng.int(7, 900) };
  }
}

/** The four classification options for these facts; the key mistake depends on the fact pattern. */
export function classErrors(f: Facts, c: Case): CommonError<string>[] {
  const right = classFromFacts(f);
  const boundary = f.capital === SMALL_CAPITAL_CRORE || f.turnover === SMALL_TURNOVER_CRORE;
  const keyLabel: Record<Case, string> = {
    small: PRIVATE_NOT_SMALL,
    'turnover-over': PRIVATE_SMALL,
    'capital-over': PRIVATE_SMALL,
    holding: PRIVATE_SMALL,
    'sub-of-private': PRIVATE_SMALL,
    section8: PRIVATE_SMALL,
    'sub-of-public': f.capital <= SMALL_CAPITAL_CRORE && f.turnover <= SMALL_TURNOVER_CRORE ? PRIVATE_SMALL : PRIVATE_NOT_SMALL,
    public: PUBLIC_SMALL,
  };
  return CLASS_LABELS.filter((l) => l !== right).map((l) => {
    const mistake = c === 'small' && l === PRIVATE_NOT_SMALL && boundary ? 'Treated a figure equal to the limit as above it.' : MISTAKE[l] ?? '';
    return err(l, mistake, whyNot(l, f), l === keyLabel[c] ? true : undefined);
  });
}

function classWorking(f: Facts): string {
  const right = classFromFacts(f);
  const kind = right.startsWith('Public') ? (f.privateArticles ? 'a public company, as a subsidiary of a public company' : 'a public company, as its articles lack the private company restrictions') : 'a private company';
  const small =
    right === PRIVATE_SMALL
      ? `capital ${crore(f.capital)} and turnover ${crore(f.turnover)} are within the limits, and no exclusion applies, so it is a small company`
      : right === PRIVATE_NOT_SMALL
        ? f.relation === 'none'
          ? f.capital > SMALL_CAPITAL_CRORE
            ? `its paid-up capital of ${crore(f.capital)} is above ${crore(SMALL_CAPITAL_CRORE)}, so it is not a small company`
            : `its turnover of ${crore(f.turnover)} is above ${crore(SMALL_TURNOVER_CRORE)}, so it is not a small company`
          : `as ${f.relation === 'holding' ? 'a holding company' : f.relation === 'section8' ? 'a Section 8 company' : 'a subsidiary company'} it can never be a small company`
        : 'a public company cannot be a small company';
  return `${f.name} is ${kind}; ${small}.`;
}

const CLASS_HINTS = [
  'First decide private or public from the articles, and check whether a public company holds more than one half of its voting power.',
  'Only a private company can be small: both figures must be within the limits, and holding, subsidiary and Section 8 companies, and companies governed by a special Act, are excluded.',
];

export const mcqClassifyTemplate: Template<McqQuestion> = {
  ...meta('L19.mcq-classify-company', 'c3', 'mcq', 'medium', 1, 3),
  generate(rng): Body<McqQuestion> | null {
    const [name, other] = pickTwo(rng, COMPANIES);
    const c = rng.pick(CASES);
    const f = makeFacts(rng, c, name, other);
    return mcqBody(rng, {
      prompt: rich(`The facts about ${name} are given below. How is ${name} classified?`, [table(CLASS_HEAD, [factsRow(f)])]),
      conventions: [ACT, SMALL_LIMITS, 'Turnover is for the immediately preceding financial year.'],
      hints: CLASS_HINTS,
      working: [{ title: 'Classify', text: classWorking(f) }],
      explanation: `${classFromFacts(f)}. ${classWorking(f)}`,
      correct: classFromFacts(f),
      errors: classErrors(f, c),
    });
  },
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows[0];
    const right = row === undefined ? null : classOf(row);
    return right !== null && q.conventions.includes(SMALL_LIMITS) && mcqOk(q, right);
  },
};

// ---------------------------------------------------------------- c3: the case set (three companies)

const SET_ID = 'L19.set-classify-case';
const SET_VERSION = 4;

/** Whether the printed row shows the private company restrictions and no public parent. */
const isPrivateRow = (row: string[]) => classOf(row)?.startsWith('Private') === true;

export const setClassifyCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c3', 'set', 'complex', 7, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const names = rng.shuffle(COMPANIES).slice(0, 6);
    if (names.length < 6) return null;
    const cases = rng.shuffle(CASES).slice(0, 3);
    const facts = cases.map((c, i) => makeFacts(rng, c, names[i] ?? '', names[i + 3] ?? ''));
    const classes = facts.map(classFromFacts);
    if (new Set(classes).size < 2) return null;
    const privateOnes = facts.filter((f) => classFromFacts(f).startsWith('Private'));
    const plain = facts.filter((f) => f.relation !== 'sub-of-public');
    const forMembers = privateOnes.length > 0 ? rng.pick(privateOnes) : null;
    const forDirectors = rng.pick(plain);
    if (forMembers === null) return null;

    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const conventions = [ACT, SMALL_LIMITS, 'Turnover is for the immediately preceding financial year.'];
    const base = { templateId: SET_ID, topicId: TOPIC, conceptId: 'c3', difficulty: 'complex' as const, conventions, hints: [], working: [] };

    const mcqItems = facts.map((f, i) => {
      const built = mcqFromErrors(rng, classFromFacts(f), classErrors(f, cases[i] ?? 'small'));
      const item: McqQuestion = {
        ...base,
        id: id(i + 1),
        kind: 'mcq',
        marks: 1,
        prompt: { text: `How is ${f.name} classified?` },
        explanation: `${classFromFacts(f)}. ${classWorking(f)}`,
        ...built,
      };
      return item;
    });

    const isPublic = classFromFacts(forDirectors).startsWith('Public');
    const need = isPublic ? 3 : 2;
    const claimDirectors = rng.bool() ? need : isPublic ? 2 : 3;
    const directorsTrue = claimDirectors === need;
    const directors: TfQuestion = {
      ...base,
      id: id(4),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\nThe minimum number of directors ${forDirectors.name} must have is ${claimDirectors}.` },
      explanation: `${directorsTrue ? 'True' : 'False'}. A ${isPublic ? 'public' : 'private'} company must have at least ${need} directors.`,
      answer: directorsTrue,
      reason: `Section 149(1) requires at least three directors for a public company and two for a private company; ${forDirectors.name} is ${isPublic ? 'public' : 'private'}, so it needs ${need}.`,
      errors: [err(!directorsTrue, isPublic ? 'Applied the private company minimum.' : 'Applied the public company minimum.', `${forDirectors.name} is a ${isPublic ? 'public' : 'private'} company, so its minimum is ${need}.`, true)],
    };

    const employees = rng.int(5, Math.max(5, Math.min(60, forMembers.members - 1)));
    if (employees >= forMembers.members) return null;
    const outsiders = forMembers.members - employees;
    const fits = rng.bool();
    const room = 200 - outsiders;
    if (room < 2) return null;
    // When it fits, counting the employee members as well would take the total above 200, so the
    // named slip gives the wrong verdict; when it does not fit, the slip is to check the present count only.
    const admit = fits ? rng.int(201 - forMembers.members, room) : rng.int(room + 1, room + 40);
    const after = outsiders + admit;
    const members: TfQuestion = {
      ...base,
      id: id(5),
      kind: 'tf',
      marks: 2,
      prompt: {
        text: `${TF_ASK}\n\nOf the ${forMembers.members} members of ${forMembers.name}, ${employees} are its employees. It plans to admit ${admit} new members, none of them employees. After that it can remain a private company without changing the limit in its articles.`,
      },
      explanation: `${fits ? 'True' : 'False'}. Members who are employees are left out of the count of 200, so the count after admission is ${outsiders} + ${admit} = ${after}.`,
      answer: fits,
      reason: `The limit of 200 members of a private company leaves out members who are its employees (or former employees who became members while employed), so ${outsiders} + ${admit} = ${after} ${fits ? 'is within' : 'exceeds'} 200.`,
      errors: [
        fits
          ? err(false, 'Counted the employee members towards the limit of 200.', `Counting all ${forMembers.members + admit} members would exceed 200, but the ${employees} employee members are left out of the count.`, true)
          : err(true, 'Checked only the present members against 200 and left out the new admissions.', `The count is taken after the admission: ${outsiders} + ${admit} = ${after}, which exceeds 200.`, true),
      ],
    };

    return {
      prompt: rich('Read the facts about three companies and answer every part.', [table(CLASS_HEAD, facts.map(factsRow))]),
      conventions,
      hints: [...CLASS_HINTS, 'Employee members are not counted towards the limit of 200 members of a private company.'],
      working: [
        ...facts.map((f, i) => ({ title: `Part ${i + 1}`, text: classWorking(f) })),
        { title: 'Part 4', text: `${forDirectors.name} is ${isPublic ? 'public' : 'private'}: minimum ${need} directors.` },
        { title: 'Part 5', text: `${forMembers.members} - ${employees} + ${admit} = ${after}, against the limit of 200.` },
      ],
      explanation: 'Private or public follows from the articles and from any public company parent; only a private company within both limits, and in no excluded class, is small.',
      items: [...mcqItems, directors, members],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (rows.length !== 3 || q.items.length !== 5) return false;
    const byName = new Map(rows.map((r) => [r[0] ?? '', r]));
    const classesOk = q.items.slice(0, 3).every((item, i) => {
      const right = rows[i] === undefined ? null : classOf(rows[i]);
      return item.kind === 'mcq' && right !== null && item.prompt.text === `How is ${rows[i]?.[0]} classified?` && mcqOk(item, right);
    });
    const d = q.items[3];
    const m = q.items[4];
    if (d?.kind !== 'tf' || m?.kind !== 'tf') return false;
    const dm = /The minimum number of directors (.+) must have is (\d)\.$/.exec(d.prompt.text);
    const dRow = byName.get(dm?.[1] ?? '');
    const dOk = dm !== null && dRow !== undefined && (Number(dm[2]) === (isPrivateRow(dRow) ? 2 : 3)) === d.answer;
    const mm = /Of the (\d+) members of (.+), (\d+) are its employees\. It plans to admit (\d+) new members/.exec(m.prompt.text);
    const mRow = byName.get(mm?.[2] ?? '');
    const mOk = mm !== null && mRow !== undefined && mRow[2] === mm[1] && isPrivateRow(mRow) && (Number(mm[1]) - Number(mm[3]) + Number(mm[4]) <= 200) === m.answer;
    return classesOk && dOk && mOk && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

// ---------------------------------------------------------------- c3: long answer, small company

type SmallVariation = 'subsidiary' | 'public' | 'turnover' | 'capital';

export const longSmallCompanyTemplate: Template<LongQuestion> = {
  ...meta('L19.long-small-company', 'c3', 'long', 'complex', 7, 3),
  generate(rng): Body<LongQuestion> | null {
    const [co, parent] = pickTwo(rng, COMPANIES);
    const capital = rng.pick([...CAP_IN, ...CAP_OVER.slice(0, 2)]);
    const turnover = rng.pick([...TURN_IN, ...TURN_OVER.slice(0, 2)]);
    const small = capital <= SMALL_CAPITAL_CRORE && turnover <= SMALL_TURNOVER_CRORE;
    const variation = rng.pick<SmallVariation>(['subsidiary', 'public', 'turnover', 'capital']);
    const newTurnover = variation === 'turnover' ? (turnover <= SMALL_TURNOVER_CRORE ? rng.pick(TURN_OVER) : rng.pick(TURN_IN)) : turnover;
    const newCapital = variation === 'capital' ? (capital <= SMALL_CAPITAL_CRORE ? rng.pick(CAP_OVER) : rng.pick(CAP_IN)) : capital;
    const vSmall = (variation === 'turnover' || variation === 'capital') && newCapital <= SMALL_CAPITAL_CRORE && newTurnover <= SMALL_TURNOVER_CRORE;
    const ask: Record<SmallVariation, string> = {
      subsidiary: `${parent} Private Limited held 60% of the total voting power of ${co} Private Limited`,
      public: `${co} Private Limited converted itself into a public company`,
      turnover: `its turnover for the preceding financial year were ${crore(newTurnover)}`,
      capital: `its paid-up share capital were ${crore(newCapital)}`,
    };
    const vRule: Record<SmallVariation, string> = {
      subsidiary: 'A subsidiary company is excluded from being a small company, whatever its capital and turnover.',
      public: 'Only a company other than a public company can be a small company.',
      turnover: `Both limits must still be met: turnover ${crore(newTurnover)} against ${crore(SMALL_TURNOVER_CRORE)}, with paid-up capital ${crore(capital)} against ${crore(SMALL_CAPITAL_CRORE)}.`,
      capital: `Both limits must still be met: paid-up capital ${crore(newCapital)} against ${crore(SMALL_CAPITAL_CRORE)}, with turnover ${crore(turnover)} against ${crore(SMALL_TURNOVER_CRORE)}.`,
    };
    const within = (x: number, lim: number) => (x <= lim ? 'within' : 'above');
    const isIt = (yes: boolean) => (yes ? 'is a small company' : 'is not a small company');
    const steps = [
      `Section 2(85) defines a small company as a company, other than a public company, whose paid-up share capital does not exceed ${crore(SMALL_CAPITAL_CRORE)} and whose turnover for the immediately preceding financial year does not exceed ${crore(SMALL_TURNOVER_CRORE)}; a holding or subsidiary company, a Section 8 company and a company governed by a special Act cannot be one.`,
      `${co} Private Limited is a private company in no excluded class; its paid-up capital of ${crore(capital)} is ${within(capital, SMALL_CAPITAL_CRORE)} the limit and its turnover of ${crore(turnover)} is ${within(turnover, SMALL_TURNOVER_CRORE)} the limit.`,
      `${co} Private Limited ${isIt(small)}.`,
      vRule[variation],
      `In that case the company ${vSmall ? 'would be a small company' : 'would not be a small company'}.`,
    ];
    return {
      prompt: {
        text: `${co} Private Limited has paid-up share capital of ${crore(capital)} and a turnover of ${crore(turnover)} for the immediately preceding financial year. It is neither a holding nor a subsidiary company, is not registered under Section 8 and is not governed by any special Act.\n\n(a) Is ${co} Private Limited a small company?\n(b) What would be your answer if ${ask[variation]}, other facts being the same?`,
      },
      conventions: [ACT, SMALL_LIMITS],
      hints: ['Test both limits; a figure equal to a limit is within it.', 'Then check the excluded classes before you conclude.'],
      ...longParts(steps),
      explanation: `On the facts given: ${co} Private Limited ${isIt(small)}. On the changed facts: the company ${vSmall ? 'would be a small company' : 'would not be a small company'}.`,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /has paid-up share capital of ₹ ([\d.]+) crore and a turnover of ₹ ([\d.]+) crore/.exec(t);
    if (m === null) return false;
    const capital = Number(m[1]);
    const turnover = Number(m[2]);
    const small = capital <= SMALL_CAPITAL_CRORE && turnover <= SMALL_TURNOVER_CRORE;
    let vSmall = false;
    const vt = /if its turnover for the preceding financial year were ₹ ([\d.]+) crore/.exec(t);
    const vc = /if its paid-up share capital were ₹ ([\d.]+) crore/.exec(t);
    if (vt !== null) vSmall = capital <= SMALL_CAPITAL_CRORE && Number(vt[1]) <= SMALL_TURNOVER_CRORE;
    else if (vc !== null) vSmall = Number(vc[1]) <= SMALL_CAPITAL_CRORE && turnover <= SMALL_TURNOVER_CRORE;
    else if (!/held 60% of the total voting power|converted itself into a public company/.test(t)) return false;
    const says = (s: string | undefined, yes: boolean) => (s ?? '').endsWith(yes ? ' is a small company.' : ' is not a small company.');
    return (
      q.conventions.includes(SMALL_LIMITS) &&
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      q.steps[0]?.text.startsWith('Provision: Section 2(85)') === true &&
      says(q.steps[2]?.text, small) &&
      (q.steps[4]?.text ?? '').endsWith(vSmall ? ' would be a small company.' : ' would not be a small company.') &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c3: One Person Company

const OPC_STATEMENTS: TfEntry[] = [
  {
    id: 'citizen',
    text: 'Only a natural person who is an Indian citizen, whether resident in India or otherwise, can form a One Person Company.',
    answer: true,
    reason: 'The rules allow only a natural person who is an Indian citizen, resident in India or otherwise, to incorporate a One Person Company or be its nominee.',
    mistake: 'Thought a body corporate or a foreign citizen could form a One Person Company.',
    why: 'The rules confine membership of a One Person Company to natural persons who are Indian citizens.',
  },
  {
    id: 'body-corporate',
    text: '{co2} Limited can be the sole member of {co} (OPC) Private Limited.',
    answer: false,
    reason: 'Only a natural person who is an Indian citizen can be the member of a One Person Company; a company cannot.',
    mistake: 'Treated a company as eligible to be the sole member.',
    why: 'The sole member must be a natural person.',
  },
  {
    id: 'nominee',
    text: 'The memorandum of {co} (OPC) Private Limited must name a person who will become its member if {p}, the sole member, dies or becomes incapable of contracting.',
    answer: true,
    reason: 'Section 4(1)(f) requires the memorandum of a One Person Company to state the name of the nominee who will become the member in that event.',
    mistake: 'Thought a One Person Company needs no nominee.',
    why: 'The nominee keeps the company going if the only member dies or becomes incapable of contracting.',
  },
  {
    id: 'minor',
    text: 'A minor may become the member or the nominee of a One Person Company.',
    answer: false,
    reason: 'The rules bar a minor from becoming a member or nominee of a One Person Company or holding shares with beneficial interest in it.',
    mistake: 'Overlooked the bar on minors.',
    why: 'A minor cannot be a member or nominee of a One Person Company.',
  },
  {
    id: 'many-opcs',
    text: '{p} may form any number of One Person Companies.',
    answer: false,
    reason: 'A natural person can be a member of only one One Person Company, and a nominee in only one, at a time.',
    mistake: 'Thought there is no limit on forming One Person Companies.',
    why: 'The rules allow a person to incorporate only one One Person Company.',
  },
  {
    id: 'private',
    text: 'A One Person Company is a private company.',
    answer: true,
    reason: 'Section 2(62) defines a One Person Company as a company with only one person as a member, and the Act treats it as a private company.',
    mistake: 'Treated a One Person Company as a third class apart from private and public companies.',
    why: 'A One Person Company is a kind of private company with a single member.',
  },
  {
    id: 'nbfc',
    text: '{co} (OPC) Private Limited may carry on non-banking financial investment activities, including investment in securities of any body corporate.',
    answer: false,
    reason: 'The rules prohibit a One Person Company from carrying out non-banking financial investment activities, including investment in securities of any body corporate.',
    mistake: 'Overlooked the restriction on the business of a One Person Company.',
    why: 'Such activities are barred to a One Person Company.',
  },
  {
    id: 'directors',
    text: '{co} (OPC) Private Limited must have at least two directors.',
    answer: false,
    reason: 'Section 149(1) requires a One Person Company to have at least one director.',
    mistake: 'Applied the private company minimum of two directors.',
    why: 'A One Person Company needs only one director.',
  },
];

const OPC_VERDICTS: Record<string, boolean> = {
  citizen: true,
  'body-corporate': false,
  nominee: true,
  minor: false,
  'many-opcs': false,
  private: true,
  nbfc: false,
  directors: false,
};

export const tfOpcTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-opc',
  conceptId: 'c3',
  difficulty: 'easy',
  entries: OPC_STATEMENTS,
  key: OPC_VERDICTS,
  hints: ['A One Person Company has one member, who must be a natural person and an Indian citizen.', 'Recall the nominee, the bar on minors and the limit of one such company per person.'],
});

// ---------------------------------------------------------------- c5: other classes of companies

const GOVT = 'Government company';
const FOREIGN = 'Foreign company';
const SEC8 = 'Section 8 company';
const DORMANT = 'Dormant company';
const LISTED = 'Listed company';

const CLASS_NOT: Record<string, string> = {
  [GOVT]: 'No government holds 51% or more of its paid-up share capital.',
  [FOREIGN]: 'It is incorporated in India, so it cannot be a foreign company.',
  [SEC8]: 'It is not formed for a charitable or like object with a ban on dividends.',
  [DORMANT]: 'It is active, and it has not applied for the status of a dormant company.',
  [LISTED]: 'None of its securities is said to be listed on a recognised stock exchange.',
};

const cls = (c: string, key?: true) => err(c, `Chose ${lowerFirst(c)}.`, CLASS_NOT[c] ?? '', key);

const OTHER_SCENARIOS: McqScenario[] = [
  {
    id: 'govt',
    text: 'The Central Government holds 40% and the Government of Kerala holds 15% of the paid-up share capital of {co} Limited, a company incorporated in India. Its shares are not listed.',
    answer: GOVT,
    wrong: [{ ...cls(LISTED), key: true, why: 'Nothing says its shares are listed; the point is who holds its capital.' }, cls(SEC8), { ...cls(FOREIGN), why: 'It is incorporated in India; a foreign company is one incorporated outside India.' }],
    rule: 'Section 2(45): a company in which not less than 51% of the paid-up share capital is held by the Central Government, any State Government, or both together, is a government company; here 40% + 15% = 55%.',
  },
  {
    id: 'foreign',
    text: '{co} Inc. is incorporated in Singapore. It has a liaison office in Mumbai and sells its software to customers in India through its website.',
    answer: FOREIGN,
    wrong: [{ ...cls(GOVT), why: 'No government holds its shares; and it is incorporated outside India.' }, { ...cls(LISTED), key: true, why: 'Listing is about securities on a stock exchange; the point here is incorporation outside India with business in India.' }, { ...cls(DORMANT), why: 'It is actively doing business in India.' }],
    rule: 'Section 2(42): a company incorporated outside India that has a place of business in India, by itself or through an agent, physically or electronically, and conducts business in India, is a foreign company.',
  },
  {
    id: 'section8',
    text: '{co} was formed with a licence from the Central Government to promote sports among rural children. Its profits are to be applied only to that object, and it may not pay any dividend to its members.',
    answer: SEC8,
    wrong: [{ ...cls(GOVT), key: true, why: 'A licence from the Central Government does not make the Government a shareholder; a government company needs 51% of the paid-up capital held by government.' }, cls(DORMANT), { ...cls(FOREIGN), why: 'A licence under Section 8 is granted to a company registered in India, so it is not a foreign company.' }],
    rule: 'Section 8: a company formed to promote objects such as sports, education, charity or social welfare, which applies its profits to those objects and bars dividends, is registered as a Section 8 company under a licence.',
  },
  {
    id: 'dormant',
    text: '{co} Private Limited was formed to hold a plot of land for a future project. It has made no significant accounting transaction since, and it applied to the Registrar for a special status.',
    answer: DORMANT,
    wrong: [{ ...cls(SEC8), why: 'Holding land for a future project is not a charitable or like object with a ban on dividends.' }, { ...cls(GOVT), why: 'Nothing says any government holds its share capital; its inactivity is the point.' }, { ...cls(LISTED), key: true, why: 'Nothing is said about its securities being listed; its inactivity is the point.' }],
    rule: 'Section 455: a company formed for a future project or to hold an asset, with no significant accounting transaction, may apply to the Registrar for the status of a dormant company.',
  },
  {
    id: 'listed',
    text: 'The equity shares of {co} Limited, incorporated in India, are traded on a recognised stock exchange. No government holds any of its shares.',
    answer: LISTED,
    wrong: [{ ...cls(FOREIGN), why: 'It is incorporated in India.' }, { ...cls(GOVT), why: 'No government holds any of its shares.' }, { ...cls(DORMANT), key: true, why: 'Its shares are actively traded; nothing suggests it is inactive.' }],
    rule: 'Section 2(52): a company any of whose securities are listed on a recognised stock exchange is a listed company.',
  },
];

const OTHER_KEY: Record<string, string> = { govt: GOVT, foreign: FOREIGN, section8: SEC8, dormant: DORMANT, listed: LISTED };

export const mcqOtherClassesTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-other-classes',
  version: 2,
  conceptId: 'c5',
  difficulty: 'easy',
  ask: 'Which class of company is described?',
  scenarios: OTHER_SCENARIOS,
  key: OTHER_KEY,
  hints: ['Look for the one fact that defines a class: who holds the capital, where it is incorporated, its object, its activity or its listing.'],
});

const OTHER_STATEMENTS: TfEntry[] = [
  {
    id: 'sec8-name',
    text: 'A Section 8 company may be registered without the word "Limited" or "Private Limited" in its name.',
    answer: true,
    reason: 'Section 8 allows a company licensed under it to be registered without adding "Limited" or "Private Limited" to its name.',
    mistake: 'Applied the ordinary name rule to a Section 8 company.',
    why: 'The licence under Section 8 allows registration without those words.',
  },
  {
    id: 'sec8-dividend',
    text: '{co}, a Section 8 company, may pay a dividend to its members out of its profits.',
    answer: false,
    reason: 'A Section 8 company must apply its profits to promoting its objects and is prohibited from paying any dividend to its members.',
    mistake: 'Treated a Section 8 company like a trading company.',
    why: 'The ban on dividends is a condition of the licence.',
  },
  {
    id: 'govt-subsidiary',
    text: 'A subsidiary of a government company is itself a government company.',
    answer: true,
    reason: 'Section 2(45) includes in a government company a company that is a subsidiary of a government company.',
    mistake: 'Looked only at direct government holdings.',
    why: 'The definition expressly includes subsidiaries of government companies.',
  },
  {
    id: 'foreign-electronic',
    text: 'A company incorporated outside India that sells to customers in India only through a website, with no office in India, can still be a foreign company.',
    answer: true,
    reason: 'Section 2(42) covers a place of business in India physically or through electronic mode, together with business activity in India.',
    mistake: 'Thought a foreign company needs a physical office in India.',
    why: 'A place of business through electronic mode is enough.',
  },
  {
    id: 'dormant-struck',
    text: 'A dormant company is a company whose name has been struck off the register by the Registrar.',
    answer: false,
    reason: 'A dormant company stays on the register; it is a company that, on its own application under Section 455, has the status for a future project, to hold an asset, or because it is inactive.',
    mistake: 'Confused dormant status with removal of the name.',
    why: 'Dormant status is a recognised status of a live company.',
  },
  {
    id: 'inactive-apply',
    text: 'An inactive company may apply to the Registrar for the status of a dormant company.',
    answer: true,
    reason: 'Section 455 lets an inactive company, one with no business or no significant accounting transaction for two financial years, apply for dormant status.',
    mistake: 'Thought dormant status is given only to companies formed for future projects.',
    why: 'Inactive companies may also apply.',
  },
  {
    id: 'listed-prospectus',
    text: '{co} Limited becomes a listed company as soon as it files a prospectus with the Registrar.',
    answer: false,
    reason: 'Section 2(52): a company is listed only when any of its securities are listed on a recognised stock exchange.',
    mistake: 'Confused issuing a prospectus with listing.',
    why: 'Listing depends on the stock exchange, not on filing a prospectus.',
  },
  {
    id: 'unlimited',
    text: 'The members of an unlimited company have no limit on their liability.',
    answer: true,
    reason: 'Section 2(92): an unlimited company is one not having any limit on the liability of its members.',
    mistake: 'Thought every company gives its members limited liability.',
    why: 'An unlimited company is registered without limiting its members’ liability.',
  },
  {
    id: 'guarantee-capital',
    text: 'A company limited by guarantee must have a share capital.',
    answer: false,
    reason: 'A company limited by guarantee may be formed with or without a share capital; its members undertake to contribute a stated amount in a winding up.',
    mistake: 'Treated a guarantee company as a company limited by shares.',
    why: 'Liability by guarantee does not depend on holding shares.',
  },
];

const OTHER_VERDICTS: Record<string, boolean> = {
  'sec8-name': true,
  'sec8-dividend': false,
  'govt-subsidiary': true,
  'foreign-electronic': true,
  'dormant-struck': false,
  'inactive-apply': true,
  'listed-prospectus': false,
  unlimited: true,
  'guarantee-capital': false,
};

export const tfOtherClassesTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-other-classes',
  conceptId: 'c5',
  difficulty: 'medium',
  entries: OTHER_STATEMENTS,
  key: OTHER_VERDICTS,
  hints: ['Recall the defining fact of each class: government holding, incorporation outside India, Section 8 object, dormancy, listing or liability.'],
});

// ---------------------------------------------------------------- c5: government company (parametric)

const STATES = ['Kerala', 'Gujarat', 'Odisha', 'Punjab', 'Assam', 'Karnataka', 'Telangana', 'Rajasthan', 'Bihar', 'Goa'] as const;

export const tfGovernmentCompanyTemplate: Template<TfQuestion> = {
  ...meta('L19.tf-government-company', 'c5', 'tf', 'medium', 2, 2),
  generate(rng): Body<TfQuestion> | null {
    const [co] = pickTwo(rng, COMPANIES);
    const [s1, s2] = pickTwo(rng, STATES);
    const truth = rng.bool();
    const total = truth ? rng.pick([51, 51, 52, 55, 60, 64, 70]) : rng.pick([50, 50, 49, 45, 40, 36]);
    const shape = rng.pick(['central', 'central-state', 'two-states'] as const);
    let holders: string;
    let parts: number[];
    if (shape === 'central') {
      parts = [total];
      holders = `The Central Government holds ${total}%`;
    } else {
      const a = rng.int(Math.ceil(total * 0.3), Math.floor(total * 0.7));
      parts = [a, total - a];
      holders = shape === 'central-state' ? `The Central Government holds ${a}% and the Government of ${s1} holds ${total - a}%` : `The Government of ${s1} holds ${a}% and the Government of ${s2} holds ${total - a}%`;
    }
    const statement = `${holders} of the paid-up share capital of ${co} Limited. The rest is held by the public. ${co} Limited is a government company.`;
    const sum = parts.join('% + ');
    const reason = truth
      ? `Section 2(45) needs not less than 51% of the paid-up share capital to be held by the Central Government, State Governments or both together; here ${sum}% is ${total}%.`
      : `Section 2(45) needs not less than 51% of the paid-up share capital to be held by government; here government holds only ${total}%.`;
    const mistake = truth
      ? parts.length > 1
        ? err(false, 'Counted only one government’s holding.', 'Holdings of the Central Government and of State Governments are added together.', true)
        : err(false, 'Thought government must hold three-fourths or more of the capital.', 'A holding of not less than 51% is enough.', true)
      : total === 50
        ? err(true, 'Treated a holding of one half as enough.', 'The law needs not less than 51%; 50% falls short.', true)
        : err(true, 'Treated government, as the largest shareholder, as enough to make it a government company.', `The test is a holding of not less than 51% of the paid-up share capital; ${total}% falls short, even though the rest is spread among the public.`, true);
    return {
      prompt: { text: `${TF_ASK}\n\n${statement}` },
      conventions: [ACT],
      hints: ['Add up the holdings of the Central Government and of every State Government.', 'Compare the total with 51% of the paid-up share capital.'],
      working: [{ title: 'Government holding', text: `${sum}% = ${total}%, against the 51% needed.` }],
      explanation: `${truth ? 'True' : 'False'}. ${reason}`,
      answer: truth,
      reason,
      errors: [mistake],
    };
  },
  verify(q) {
    const statement = q.prompt.text.split('\n\n')[1] ?? '';
    const head = statement.split(' of the paid-up share capital')[0] ?? '';
    const total = sumOf([...head.matchAll(/(\d+)%/g)].map((m) => Number(m[1])));
    return /is a government company\.$/.test(statement) && (total >= 51) === q.answer && q.errors.every((e) => e.value !== q.answer);
  },
};

export const classTemplates: Template[] = [
  mcqClassifyTemplate,
  tfOpcTemplate,
  setClassifyCaseTemplate,
  longSmallCompanyTemplate,
  mcqOtherClassesTemplate,
  tfOtherClassesTemplate,
  tfGovernmentCompanyTemplate,
];
