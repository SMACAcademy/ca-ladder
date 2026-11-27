/**
 * L19 holding, subsidiary and associate companies (c4). The facts give voting power held, and verify
 * works the relation out again from the printed figures by a recursive "voting power controlled"
 * route, apart from the iterative one the generators use.
 */
import type { CommonError, LongQuestion, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import { ACT, COMPANIES, LONG_MARKS, TF_ASK, TOPIC, err, longParts, mcqBody, mcqOk, meta, pickTwo, sumOf, type Body } from './L19.shared';

/** Holdings of total voting power: `holder>held` -> per cent. */
export type Holdings = Map<string, number>;

const SUB_RULE = 'Under Section 2(87), a company is a subsidiary of another if that other company controls the composition of its Board of Directors, or exercises or controls more than one-half of its total voting power, on its own or together with one or more of its subsidiary companies.';
const ASSOC_RULE = 'Under Section 2(6), a company over which another has significant influence, not being its subsidiary, is its associate; control of at least 20% of the total voting power is significant influence.';

/** The subsidiaries of `owner`, found by adding companies until no more qualify. */
export function subsidiariesOf(owner: string, holdings: Holdings, companies: string[], board: Set<string> = new Set()): Set<string> {
  const subs = new Set<string>();
  for (let changed = true; changed; ) {
    changed = false;
    for (const c of companies) {
      if (c === owner || subs.has(c)) continue;
      const held = (holdings.get(`${owner}>${c}`) ?? 0) + sumOf([...subs].map((s) => holdings.get(`${s}>${c}`) ?? 0));
      if (held > 50 || board.has(`${owner}>${c}`)) {
        subs.add(c);
        changed = true;
      }
    }
  }
  return subs;
}

/** Voting power of `target` controlled by `owner`, on its own or through its subsidiaries (recursive; verify's route). */
function controlled(owner: string, target: string, holdings: Holdings, seen: string[] = []): number {
  let total = 0;
  for (const [k, v] of holdings) {
    const [holder, held] = k.split('>');
    if (held !== target || holder === undefined || seen.includes(holder)) continue;
    if (holder === owner) total += v;
    else if (isSub(owner, holder, holdings, [...seen, target])) total += v;
  }
  return total;
}

function isSub(owner: string, target: string, holdings: Holdings, seen: string[] = [], board: Set<string> = new Set()): boolean {
  return board.has(`${owner}>${target}`) || controlled(owner, target, holdings, seen) > 50;
}

export type Relation = 'sub' | 'assoc' | 'neither' | 'parent-only';

/** Relation used by verify: subsidiary, associate (direct holding of at least 20%), neither, or subsidiary of `parent` only. */
export function relationOf(owner: string, target: string, parent: string, holdings: Holdings, board: Set<string> = new Set()): Relation {
  if (isSub(owner, target, holdings, [], board)) return 'sub';
  if (isSub(parent, target, holdings)) return 'parent-only';
  return (holdings.get(`${owner}>${target}`) ?? 0) >= 20 ? 'assoc' : 'neither';
}

const relLabel = (r: Relation, owner: string, parent: string): string => {
  switch (r) {
    case 'sub':
      return `A subsidiary of ${owner}`;
    case 'assoc':
      return `An associate of ${owner}`;
    case 'neither':
      return `Neither a subsidiary nor an associate of ${owner}`;
    case 'parent-only':
      return `A subsidiary of ${parent} but not of ${owner}`;
  }
};

const RELATIONS: Relation[] = ['sub', 'assoc', 'neither', 'parent-only'];

const pct = (n: number) => `${n}%`;

// ---------------------------------------------------------------- c4: the relation of a company to a group

type GroupCase = 'combined' | 'half' | 'chain' | 'small' | 'board';

const RELATION_MISTAKE: Record<Relation, string> = {
  sub: 'Called it a subsidiary.',
  assoc: 'Called it an associate.',
  neither: 'Called it neither a subsidiary nor an associate.',
  'parent-only': 'Treated it as a subsidiary of the intermediate company only.',
};

export const mcqSubsidiaryTemplate: Template<McqQuestion> = {
  ...meta('L19.mcq-subsidiary', 'c4', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const names = rng.shuffle(COMPANIES).slice(0, 3);
    const H = `${names[0]} Limited`;
    const B = `${names[1]} Private Limited`;
    const G = `${names[2]} Private Limited`;
    const c = rng.pick<GroupCase>(['combined', 'half', 'chain', 'small', 'board']);
    const b = rng.int(51, 80);
    let x: number;
    let y: number;
    switch (c) {
      case 'combined':
        x = rng.int(20, 45);
        y = rng.int(51 - x, 50);
        break;
      case 'half':
        x = rng.int(20, 35);
        y = 50 - x;
        break;
      case 'chain':
        x = rng.int(2, 10);
        y = rng.int(51, 80);
        break;
      default:
        x = rng.int(5, 12);
        y = rng.int(2, 6);
    }
    const board = c === 'board';
    const total = x + y;
    const right: Relation = c === 'half' ? 'assoc' : c === 'small' ? 'neither' : 'sub';
    const keyOf: Record<GroupCase, Relation> = { combined: 'assoc', half: 'sub', chain: 'parent-only', small: 'assoc', board: 'neither' };
    const why: Record<Relation, string> = {
      sub:
        c === 'half'
          ? `${H} with its subsidiary controls exactly ${total}%, which is not more than one-half, and it does not control the Board.`
          : `${H} with its subsidiary controls only ${total}% of the voting power and does not control the Board.`,
      assoc:
        right === 'sub'
          ? `A subsidiary cannot be an associate; ${H} ${board ? 'controls the composition of the Board' : `with its subsidiary controls ${total}%, more than one-half`}.`
          : `${H} holds only ${x}% of the voting power, and even with ${B} only ${total}%, below the 20% that gives significant influence.`,
      neither:
        right === 'sub'
          ? `${board ? `${H} can appoint or remove all the directors, which is control of the composition of the Board` : `${H} with its subsidiary controls ${total}%, more than one-half`}.`
          : `${H} holds ${x}%, at least 20% of the voting power, which is significant influence.`,
      'parent-only':
        y > 50
          ? `${B} is itself a subsidiary of ${H}, so a company controlled by ${B} is also a subsidiary of ${H}.`
          : `${B} holds only ${y}%, not more than one-half, so it does not control ${G} on its own.`,
    };
    const errors: CommonError<string>[] = RELATIONS.filter((r) => r !== right).map((r) => err(relLabel(r, H, B), RELATION_MISTAKE[r], why[r], r === keyOf[c] ? true : undefined));
    const facts = `${H} holds ${pct(b)} of the total voting power of ${B}. ${H} holds ${pct(x)} and ${B} holds ${pct(y)} of the total voting power of ${G}.${board ? ` Under an agreement with the other shareholders, ${H} can appoint or remove all the directors of ${G}.` : ''}`;
    const working =
      right === 'sub'
        ? board
          ? `${H} controls the composition of the Board of ${G}, so ${G} is its subsidiary whatever the voting power.`
          : `${B} is a subsidiary of ${H} (${pct(b)}). ${H} with ${B} controls ${pct(x)} + ${pct(y)} = ${pct(total)}, more than one-half.`
        : right === 'assoc'
          ? `${H} with ${B} controls ${pct(total)}, not more than one-half; ${H} alone holds ${pct(x)}, at least 20%, so ${G} is an associate.`
          : `${H} with ${B} controls only ${pct(total)}: no control and no significant influence.`;
    return mcqBody(rng, {
      prompt: { text: `${facts}\n\nWhat is ${G} in relation to ${H}?` },
      conventions: [ACT, 'No other holding, agreement or link exists between these companies.'],
      hints: ['Is the intermediate company a subsidiary? If so, add its voting power to the holding company’s own.', 'More than one-half (not exactly one-half) makes a subsidiary; at least 20% short of that makes an associate.'],
      working: [{ title: 'Apply Section 2(87) and Section 2(6)', text: working }],
      explanation: `${relLabel(right, H, B)}. ${working}`,
      correct: relLabel(right, H, B),
      errors,
    });
  },
  verify(q) {
    const m = /^(.+ Limited) holds (\d+)% of the total voting power of (.+ Private Limited)\. \1 holds (\d+)% and \3 holds (\d+)% of the total voting power of ([^.]+ Private Limited)\.( Under an agreement)?/.exec(q.prompt.text);
    if (m === null) return false;
    const [, H = '', b, B = '', x, y, G = '', board] = m;
    const holdings: Holdings = new Map([
      [`${H}>${B}`, Number(b)],
      [`${H}>${G}`, Number(x)],
      [`${B}>${G}`, Number(y)],
    ]);
    const r = relationOf(H, G, B, holdings, board === undefined ? new Set() : new Set([`${H}>${G}`]));
    return mcqOk(q, relLabel(r, H, B));
  },
};

// ---------------------------------------------------------------- c4: true/false on the tests

export const tfHoldingTemplate: Template<TfQuestion> = {
  ...meta('L19.tf-holding', 'c4', 'tf', 'medium', 2, 2),
  generate(rng): Body<TfQuestion> | null {
    const [h, c] = pickTwo(rng, COMPANIES);
    const H = `${h} Limited`;
    const C = `${c} Private Limited`;
    const truth = rng.bool();
    const shape = rng.pick(['majority', 'associate', 'board'] as const);
    let statement: string;
    let reason: string;
    let mistake: CommonError<boolean>;
    if (shape === 'majority') {
      const x = truth ? rng.pick([51, 55, 60, 70, 74]) : rng.pick([50, 50, 45, 40]);
      statement = `${H} holds ${x}% of the total voting power of ${C}. ${C} is therefore a subsidiary of ${H}.`;
      reason = truth ? `${x}% is more than one-half of the total voting power, which makes ${C} a subsidiary under Section 2(87).` : `${x}% is not more than one-half of the total voting power, so it does not by itself make ${C} a subsidiary under Section 2(87).`;
      mistake = truth
        ? err(false, 'Thought a subsidiary needs three-fourths of the voting power.', 'More than one-half is enough.', true)
        : err(true, x === 50 ? 'Treated exactly one-half as more than one-half.' : 'Treated a large minority holding as control.', 'The Act needs more than one-half of the total voting power, or control of the Board.', true);
    } else if (shape === 'associate') {
      const x = truth ? rng.pick([20, 25, 30, 40, 50]) : rng.pick([10, 15, 18, 19]);
      statement = `${H} holds ${x}% of the total voting power of ${C} and has no other link with it. ${C} is an associate company of ${H}.`;
      reason = truth ? `${x}% is at least 20% of the total voting power but not more than one-half, which is significant influence without control, so ${C} is an associate under Section 2(6).` : `${x}% is below the 20% of total voting power that gives significant influence, so ${C} is not an associate.`;
      mistake = truth
        ? x === 50
          ? err(false, 'Treated exactly one-half as more than one-half, and so as a subsidiary.', 'Exactly one-half is not more than one-half, so there is no control; at least 20% is significant influence.', true)
          : err(false, 'Looked only for control and overlooked significant influence.', 'Control of at least 20% of the total voting power is significant influence, which makes an associate where there is no control.', true)
        : err(true, 'Treated any sizeable holding as significant influence.', 'Significant influence needs at least 20% of the total voting power, or participation in decisions under an agreement.', true);
    } else {
      const n = rng.pick([5, 7, 9, 12]);
      const a = truth ? rng.int(Math.floor(n / 2) + 1, n) : rng.int(1, Math.floor(n / 2));
      const x = rng.int(10, 30);
      statement = `${H} holds ${x}% of the total voting power of ${C} and can appoint or remove ${a} of its ${n} directors. ${C} is a subsidiary of ${H}.`;
      reason = truth ? `The power to appoint or remove a majority of the directors (${a} of ${n}) is control of the composition of the Board, which makes ${C} a subsidiary whatever the voting power.` : `${a} of ${n} directors is not a majority, and ${x}% is not more than one-half of the voting power, so ${C} is not a subsidiary.`;
      mistake = truth
        ? err(false, 'Looked only at the voting power.', 'Control of the composition of the Board is a separate test of a subsidiary.', true)
        : err(true, 'Treated the right to appoint some directors as control of the Board.', 'Control of the Board means power to appoint or remove all or a majority of the directors.', true);
    }
    return {
      prompt: { text: `${TF_ASK}\n\n${statement}` },
      conventions: [ACT],
      hints: ['A subsidiary: more than one-half of the total voting power, or control of the composition of the Board.', 'An associate: significant influence (at least 20% of the total voting power) without being a subsidiary.'],
      working: [{ title: 'Apply the test', text: reason }],
      explanation: `${truth ? 'True' : 'False'}. ${reason}`,
      answer: truth,
      reason,
      errors: [mistake],
    };
  },
  verify(q) {
    const s = q.prompt.text.slice(TF_ASK.length + 2);
    const x = Number(/holds (\d+)% of the total voting power/.exec(s)?.[1] ?? NaN);
    const dir = /can appoint or remove (\d+) of its (\d+) directors/.exec(s);
    let verdict: boolean | undefined;
    if (/is an associate company of/.test(s)) verdict = x >= 20 && x <= 50;
    else if (/is (therefore )?a subsidiary of/.test(s)) verdict = x > 50 || (dir !== null && Number(dir[1]) * 2 > Number(dir[2]));
    return Number.isFinite(x) && verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
  },
};

// ---------------------------------------------------------------- c4: the chain set

const CHAIN_ID = 'L19.set-subsidiary-chain';
const CHAIN_VERSION = 2;
const CHAIN_HEAD = ['Holder', 'Company held', 'Share of total voting power'];

function readHoldings(rows: string[][]): Holdings {
  return new Map(rows.map((r) => [`${r[0]}>${r[1]}`, Number((r[2] ?? '').replace('%', ''))]));
}

export const setSubsidiaryChainTemplate: Template<SetQuestion> = {
  ...meta(CHAIN_ID, 'c4', 'set', 'complex', 7, CHAIN_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const names = rng.shuffle(COMPANIES).slice(0, 4);
    const H = `${names[0]} Limited`;
    const A = `${names[1]} Private Limited`;
    const B = `${names[2]} Private Limited`;
    const C = `${names[3]} Private Limited`;
    const all = [H, A, B, C];
    const holdings: Holdings = new Map();
    const put = (k: string, v: number) => {
      if (v > 0) holdings.set(k, v);
    };
    // Figures are drawn so that no relation turns on an indirect holding between 20% and one-half,
    // where the associate test would be open to argument.
    const hA = rng.bool(0.75) ? rng.int(51, 74) : rng.int(25, 45);
    const aB = hA > 50 && rng.bool(0.4) ? rng.int(30, 45) : rng.int(51, 70);
    const hB = aB <= 50 ? 51 - aB + rng.int(1, 10) : rng.bool() ? rng.int(5, 15) : 0;
    const bC = rng.bool(0.65) ? rng.int(51, 75) : rng.int(25, 45);
    const hC = bC > 50 ? (rng.bool() ? rng.int(5, 15) : 0) : rng.int(20, 30);
    const aC = bC > 50 ? (rng.bool(0.3) ? rng.int(5, 15) : 0) : aB > 50 ? 51 - bC + rng.int(0, 5) : 0;
    put(`${H}>${A}`, hA);
    put(`${A}>${B}`, aB);
    put(`${H}>${B}`, hB);
    put(`${B}>${C}`, bC);
    put(`${H}>${C}`, hC);
    put(`${A}>${C}`, aC);

    const subsH = subsidiariesOf(H, holdings, all);
    const subsA = subsidiariesOf(A, holdings, all);
    const direct = (o: string, t: string) => holdings.get(`${o}>${t}`) ?? 0;
    const viaSubs = (o: string, t: string, subs: Set<string>) => direct(o, t) + sumOf([...subs].map((s) => direct(s, t)));
    const rel = (owner: string, target: string, parent: string, subs: Set<string>, parentSubs: Set<string>): Relation | null => {
      if (subs.has(target)) return 'sub';
      if (parentSubs.has(target)) return direct(owner, target) >= 20 ? null : 'parent-only';
      if (direct(owner, target) >= 20) return 'assoc';
      return viaSubs(owner, target, subs) >= 20 ? null : 'neither';
    };
    const subsB = subsidiariesOf(B, holdings, all);
    const relB = rel(H, B, A, subsH, subsA);
    const relC = rel(H, C, B, subsH, subsB);
    const relCA = rel(A, C, B, subsA, subsB);
    if (relB === null || relC === null || relCA === null) return null;

    const aSub = subsH.has(A);
    const without = new Map(holdings);
    without.delete(`${A}>${B}`);
    const stillSub = subsidiariesOf(H, without, all).has(B);
    // Part 4 asks about a sale only when the company was a subsidiary before it, and asks whether C is a
    // subsidiary of A only when the named slip (counting a non-subsidiary's holding) would change the verdict.
    const saleOk = relB === 'sub';
    const caOk = relCA === 'sub' || direct(A, C) + direct(B, C) > 50;
    if (!saleOk && !caOk) return null;
    const askSale = saleOk && caOk ? rng.bool(0.5) : saleOk;

    const id = (n: number) => `gen:${CHAIN_ID}:${CHAIN_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: CHAIN_ID, topicId: TOPIC, conceptId: 'c4', difficulty: 'complex' as const, conventions: [ACT], hints: [], working: [] };
    const relItem = (n: number, owner: string, target: string, parent: string, r: Relation): McqQuestion => {
      const ownerSubs = owner === H ? subsH : subsA;
      const total = viaSubs(owner, target, ownerSubs);
      const own = direct(owner, target);
      const parentSubs = parent === B ? subsB : subsA;
      const parentTotal = viaSubs(parent, target, parentSubs);
      const why: Record<Relation, string> = {
        sub: `${owner}, on its own and through its subsidiaries, controls ${total === 0 ? 'none' : `only ${total}%`} of the voting power of ${target}, not more than one-half.`,
        assoc: r === 'sub' ? `A subsidiary is not an associate: ${owner} controls ${total}% of ${target}, more than one-half.` : `${owner} itself holds ${own === 0 ? 'none' : `only ${own}%`} of the voting power of ${target}, below the 20% that gives significant influence.`,
        neither: r === 'sub' ? `${owner} controls ${total}% of ${target}, more than one-half.` : `${owner} itself holds ${own}% of ${target}, at least 20%, which is significant influence.`,
        'parent-only':
          parentTotal > 50
            ? `${target} is a subsidiary of ${parent}, but ${owner} ${r === 'sub' ? `also controls ${total}%, more than one-half, so it is a subsidiary of ${owner} too` : 'is not left out by that'}.`
            : `${parent} controls only ${parentTotal}% of ${target}, not more than one-half.`,
      };
      const key: Relation = r === 'sub' ? (parentTotal > 50 ? 'parent-only' : 'assoc') : r === 'parent-only' ? 'sub' : r === 'assoc' ? 'sub' : 'assoc';
      const errors = RELATIONS.filter((x) => x !== r).map((x) => err(relLabel(x, owner, parent), RELATION_MISTAKE[x], why[x], x === key ? true : undefined));
      const explanation = `${relLabel(r, owner, parent)}. ${owner} controls ${total === 0 ? 'none' : `${total}%`} of the voting power of ${target}, on its own and through its subsidiaries${total === own ? '' : `, and itself holds ${own === 0 ? 'none' : `${own}%`}`}.`;
      return { ...base, id: id(n), kind: 'mcq', marks: 1, prompt: { text: `What is ${target} in relation to ${owner}?` }, explanation, ...mcqFromErrors(rng, relLabel(r, owner, parent), errors) };
    };
    const tf = (n: number, text: string, answer: boolean, reason: string, mistake: string, why: string): TfQuestion => ({
      ...base,
      id: id(n),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\n${text}` },
      explanation: `${answer ? 'True' : 'False'}. ${reason}`,
      answer,
      reason,
      errors: [err(!answer, mistake, why, true)],
    });

    const item1 = tf(1, `${A} is a subsidiary of ${H}.`, aSub, `${H} holds ${hA}% of the total voting power of ${A}, which is ${aSub ? 'more' : 'not more'} than one-half.`, aSub ? 'Looked for a holding above three-fourths.' : 'Treated a large minority holding as control.', 'The test is more than one-half of the total voting power.');
    const item4 = askSale
      ? tf(4, `If ${A} sold its entire holding in ${B} to an outsider, ${B} would still be a subsidiary of ${H}.`, stillSub, hB === 0 ? `After the sale ${H} would control none of the voting power of ${B}.` : `After the sale ${H} would control only its own ${hB}% of the voting power of ${B}, which is ${stillSub ? 'more' : 'not more'} than one-half.`, stillSub ? 'Overlooked the holding company’s own shares.' : 'Kept counting the holding that was sold.', hB === 0 ? `${H} itself holds none of the voting power of ${B}, so nothing would remain.` : `Only ${H}’s own ${hB}% would remain.`)
      : tf(4, `${C} is a subsidiary of ${A}.`, relCA === 'sub', `${A} controls ${viaSubs(A, C, subsA)}% of the voting power of ${C}, on its own and through its subsidiaries, which is ${relCA === 'sub' ? 'more' : 'not more'} than one-half.`, relCA === 'sub' ? 'Did not count the holding of the subsidiary in between.' : 'Counted holdings of a company that is not a subsidiary.', 'Only the holdings of the company itself and of its subsidiaries are added.');
    const items = [item1, relItem(2, H, B, A, relB), relItem(3, H, C, B, relC), item4, relItem(5, A, C, B, relCA)];

    const rows = [...holdings].map(([k, v]) => {
      const [holder = '', held = ''] = k.split('>');
      return [holder, held, `${v}%`];
    });
    const groupWork = (owner: string, subs: Set<string>) => (subs.size === 0 ? `${owner} has no subsidiary here.` : `Subsidiaries of ${owner}: ${[...subs].join(', ')}.`);
    return {
      prompt: rich('The table shows the share of total voting power that each company holds in another. Answer every part.', [table(CHAIN_HEAD, rows)]),
      conventions: [ACT, 'No company controls the composition of another’s Board except through voting power, and no other agreement exists.'],
      hints: ['Start at the top: decide which companies are subsidiaries of the holding company, then add their holdings to its own.', 'A company controlled by a subsidiary is also a subsidiary of the holding company.'],
      working: [
        { title: 'Subsidiaries', text: `${groupWork(H, subsH)} ${groupWork(A, subsA)}` },
        { title: 'Associates', text: 'A company that is not a subsidiary but in which at least 20% of the voting power is held is an associate.' },
      ],
      explanation: `${SUB_RULE} ${ASSOC_RULE}`,
      items,
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const holdings = readHoldings(rows);
    if (q.items.length !== 5) return false;
    const relOk = (i: number) => {
      const item = q.items[i];
      const m = item?.kind === 'mcq' ? /^What is (.+) in relation to (.+)\?$/.exec(item.prompt.text) : null;
      if (item?.kind !== 'mcq' || m === null) return false;
      const [, target = '', owner = ''] = m;
      const parent = rows.find((r) => r[1] === target && r[0] !== owner)?.[0] ?? '';
      return mcqOk(item, relLabel(relationOf(owner, target, parent, holdings), owner, parent));
    };
    const t1 = q.items[0];
    const t4 = q.items[3];
    if (t1?.kind !== 'tf' || t4?.kind !== 'tf') return false;
    const m1 = /\n\n(.+) is a subsidiary of (.+)\.$/.exec(t1.prompt.text);
    const ok1 = m1 !== null && isSub(m1[2] ?? '', m1[1] ?? '', holdings) === t1.answer;
    const sale = /\n\nIf (.+) sold its entire holding in (.+) to an outsider, \2 would still be a subsidiary of (.+)\.$/.exec(t4.prompt.text);
    let ok4: boolean;
    if (sale !== null) {
      const less = new Map(holdings);
      less.delete(`${sale[1]}>${sale[2]}`);
      ok4 = isSub(sale[3] ?? '', sale[2] ?? '', less) === t4.answer;
    } else {
      const m4 = /\n\n(.+) is a subsidiary of (.+)\.$/.exec(t4.prompt.text);
      ok4 = m4 !== null && isSub(m4[2] ?? '', m4[1] ?? '', holdings) === t4.answer;
    }
    return ok1 && ok4 && relOk(1) && relOk(2) && relOk(4) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

// ---------------------------------------------------------------- c4: long answer

export const longSubsidiaryTemplate: Template<LongQuestion> = {
  ...meta('L19.long-subsidiary', 'c4', 'long', 'complex', 7, 2),
  generate(rng): Body<LongQuestion> | null {
    const names = rng.shuffle(COMPANIES).slice(0, 3);
    const H = `${names[0]} Limited`;
    const B = `${names[1]} Private Limited`;
    const G = `${names[2]} Private Limited`;
    const b = rng.int(51, 80);
    const x = rng.int(20, 45);
    const y = rng.bool(0.7) ? rng.int(51 - x, 45) : rng.int(5, 50 - x);
    if (y < 5) return null;
    const total = x + y;
    const sub = total > 50;
    const variation = rng.pick(['sale', 'board'] as const);
    const ask = variation === 'sale' ? `${B} sold its entire holding in ${G} to an outsider` : `${H} also had the right, under an agreement, to appoint or remove a majority of the directors of ${G}`;
    const steps = [
      `${SUB_RULE} ${ASSOC_RULE}`,
      `${B} is a subsidiary of ${H}, as ${H} holds ${b}% of its total voting power; so ${H} together with ${B} controls ${x}% + ${y}% = ${total}% of the total voting power of ${G}.`,
      sub ? `${G} is a subsidiary of ${H}.` : `${G} is not a subsidiary of ${H}; it is an associate, as ${H} alone holds ${x}%, at least 20%.`,
      variation === 'sale'
        ? `After the sale ${H} controls only its own ${x}% of the voting power of ${G}: not more than one-half, but at least 20%.`
        : `Power to appoint or remove a majority of the directors is control of the composition of the Board, which makes a company a subsidiary whatever the voting power.`,
      variation === 'sale' ? `${G} would not be a subsidiary of ${H}; it would be an associate.` : `${G} would be a subsidiary of ${H}.`,
    ];
    const v = variation === 'sale' ? 'it would be an associate, not a subsidiary' : 'it would be a subsidiary';
    return {
      prompt: {
        text: `${H} holds ${b}% of the total voting power of ${B}. ${H} holds ${x}% and ${B} holds ${y}% of the total voting power of ${G}.\n\n(a) Is ${G} a subsidiary of ${H}?\n(b) What would be your answer if ${ask}, other facts being the same?`,
      },
      conventions: [ACT, 'No other holding, agreement or link exists between these companies unless stated.'],
      hints: ['First decide whether the company in the middle is a subsidiary.', 'Then add its voting power to the holding company’s own and compare the total with one-half.'],
      ...longParts(steps),
      explanation: `On the facts given: ${steps[2]} On the changed facts: ${v}.`,
    };
  },
  verify(q) {
    const m = /^(.+ Limited) holds (\d+)% of the total voting power of (.+ Private Limited)\. \1 holds (\d+)% and \3 holds (\d+)% of the total voting power of (.+ Private Limited)\./.exec(q.prompt.text);
    if (m === null) return false;
    const [, H = '', b, B = '', x, y, G = ''] = m;
    const holdings: Holdings = new Map([
      [`${H}>${B}`, Number(b)],
      [`${H}>${G}`, Number(x)],
      [`${B}>${G}`, Number(y)],
    ]);
    const sub = isSub(H, G, holdings);
    const sale = q.prompt.text.includes('sold its entire holding');
    const after = new Map(holdings);
    if (sale) after.delete(`${B}>${G}`);
    const vSub = sale ? isSub(H, G, after) : true;
    const s3 = q.steps[2]?.text ?? '';
    const s5 = q.steps[4]?.text ?? '';
    return (
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      s3.startsWith(`Conclusion: ${G} ${sub ? 'is a' : 'is not a'} subsidiary of ${H}`) &&
      s5.startsWith(`Variation conclusion: ${G} would ${vSub ? 'be a' : 'not be a'} subsidiary of ${H}`) &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

export const groupTemplates: Template[] = [mcqSubsidiaryTemplate, tfHoldingTemplate, setSubsidiaryChainTemplate, longSubsidiaryTemplate];
