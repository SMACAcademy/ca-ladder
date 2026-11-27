/**
 * Q18 phrases: a walk through the hidden family written as words ("my father’s sister’s son",
 * "the only son of my mother’s father"), with "only" added where the model makes it true and the
 * phrase needs it to point at one relation.
 */
import type { Rng } from '../rng';
import { basicRel, type Family } from './Q18.family';
import { evalPhrase, newCtx, relationSet, type Basic, type Fact, type Problem } from './Q18.solve';

export interface Step {
  word: Basic;
  only: boolean;
}

/** The words of a walk: each person as the relation of the one before. */
export function stepsOf(fam: Family, path: number[]): Step[] | null {
  const out: Step[] = [];
  for (let i = 1; i < path.length; i++) {
    const w = basicRel(fam, path[i] as number, path[i - 1] as number);
    if (w === null) return null;
    out.push({ word: w, only: false });
  }
  return out;
}

/** Whether "only" is true of step i of the walk in the model. */
export function onlyIsTrue(fam: Family, path: number[], i: number): boolean {
  const base = path[i] as number;
  const to = path[i + 1] as number;
  const sex = fam.sexOf(to);
  const w = basicRel(fam, to, base);
  if (w === 'son' || w === 'daughter') return fam.children(base).filter((c) => fam.sexOf(c) === sex).length === 1;
  if (w === 'brother' || w === 'sister') return fam.siblings(base).filter((c) => fam.sexOf(c) === sex).length === 1;
  return false;
}

const word = (s: Step) => (s.only ? `only ${s.word}` : s.word);

export type Form = 'possessive' | 'of-last' | 'of-all';

/**
 * Write the steps from an owner: 'my' or 'your' (the speaker or the reader) or a name.
 * possessive: "my father’s sister’s son"; of-last: "the son of my father’s sister";
 * of-all: "the son of the sister of my father".
 */
export function renderPhrase(owner: string, steps: Step[], form: Form): string {
  const poss = (ss: Step[]) => {
    const [first, ...rest] = ss;
    if (first === undefined) throw new Error('empty phrase');
    const head = owner === 'my' || owner === 'your' ? `${owner} ${word(first)}` : `${owner}’s ${word(first)}`;
    return [head, ...rest.map(word)].join('’s ');
  };
  if (steps.length === 1 || form === 'possessive') return poss(steps);
  if (form === 'of-last') return `the ${word(steps[steps.length - 1] as Step)} of ${poss(steps.slice(0, -1))}`;
  let out = poss(steps.slice(0, 1));
  for (const s of steps.slice(1)) out = `the ${word(s)} of ${out}`;
  return out;
}

/** The facts of a phrase read by the verify route, with the person it names. */
export function phraseFacts(owners: Record<string, string>, phrase: string): { facts: Fact[]; node: string; open: string[]; nodes: string[] } {
  const ctx = newCtx(owners);
  const node = evalPhrase(ctx, phrase);
  return { facts: ctx.facts, node, open: ctx.open, nodes: ctx.nodes };
}

/**
 * Choose the "only" marks for a walk so the phrase fixes one relation: first with none, then with
 * every "only" the model makes true. `problemOf` builds the problem for a set of steps and
 * returns the people whose relation is asked. Null when neither fixes one relation.
 */
export function fixOnly(
  fam: Family,
  path: number[],
  steps: Step[],
  problemOf: (steps: Step[]) => { p: Problem; x: string; ego: string },
  rng: Rng,
  forceOnly = false,
): { steps: Step[]; set: Set<string> } | null {
  const trueAt = steps.map((_, i) => onlyIsTrue(fam, path, i));
  const tries: Step[][] = [];
  if (!forceOnly) tries.push(steps.map((s) => ({ ...s, only: false })));
  // one "only" at a time, then all of them
  const singles = rng.shuffle(trueAt.map((t, i) => (t ? i : -1)).filter((i) => i >= 0));
  for (const i of singles) tries.push(steps.map((s, j) => ({ ...s, only: j === i })));
  if (singles.length > 1) tries.push(steps.map((s, j) => ({ ...s, only: trueAt[j] === true })));
  for (const t of tries) {
    const { p, x, ego } = problemOf(t);
    const set = relationSet(p, x, ego);
    if (set.size === 1) return { steps: t, set };
  }
  return null;
}
