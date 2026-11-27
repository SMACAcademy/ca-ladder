/**
 * Q18 hidden family model: people with a sex, a father, a mother and at most one spouse. Every
 * question is drawn from such a model, and its answer is computed here by common ancestors (how
 * many generations up from the person asked about, how many down to the relative) and by marriage
 * links. The verify route (Q18.solve.ts) never sees this model and names relations another way.
 */
import type { Rng } from '../rng';
import type { Basic, Sex } from './Q18.solve';

export interface Person {
  id: number;
  sex: Sex;
  father: number | null;
  mother: number | null;
  spouse: number | null;
}

export class Family {
  readonly people: Person[] = [];

  add(sex: Sex): number {
    const id = this.people.length;
    this.people.push({ id, sex, father: null, mother: null, spouse: null });
    return id;
  }

  p(id: number): Person {
    const x = this.people[id];
    if (x === undefined) throw new Error(`no person ${id}`);
    return x;
  }

  marry(a: number, b: number) {
    this.p(a).spouse = b;
    this.p(b).spouse = a;
  }

  child(father: number, mother: number, sex: Sex): number {
    const c = this.add(sex);
    this.p(c).father = father;
    this.p(c).mother = mother;
    return c;
  }

  sexOf(id: number): Sex {
    return this.p(id).sex;
  }

  parents(id: number): number[] {
    const { father, mother } = this.p(id);
    return [father, mother].filter((x): x is number => x !== null);
  }

  children(id: number): number[] {
    return this.people.filter((q) => q.father === id || q.mother === id).map((q) => q.id);
  }

  siblings(id: number): number[] {
    const { father, mother } = this.p(id);
    if (father === null || mother === null) return [];
    return this.people.filter((q) => q.id !== id && q.father === father && q.mother === mother).map((q) => q.id);
  }

  /** Everyone one link away: parents, children, brothers and sisters, spouse. */
  neighbours(id: number): number[] {
    const s = this.p(id).spouse;
    return [...this.parents(id), ...this.children(id), ...this.siblings(id), ...(s === null ? [] : [s])];
  }
}

/** What a is to b in one word, when they are one link apart. */
export function basicRel(fam: Family, a: number, b: number): Basic | null {
  const male = fam.sexOf(a) === 'M';
  const pb = fam.p(b);
  if (pb.father === a || pb.mother === a) return male ? 'father' : 'mother';
  const pa = fam.p(a);
  if (pa.father === b || pa.mother === b) return male ? 'son' : 'daughter';
  if (pa.spouse === b) return male ? 'husband' : 'wife';
  if (fam.siblings(a).includes(b)) return male ? 'brother' : 'sister';
  return null;
}

// ---------------------------------------------------------------- the relation, from the model

/** Ancestors of p with their generation and the parent of p the line goes through. */
function ancestry(fam: Family, p: number): Map<number, { up: number; via: number | null }> {
  const out = new Map<number, { up: number; via: number | null }>([[p, { up: 0, via: null }]]);
  const queue = [p];
  while (queue.length > 0) {
    const q = queue.shift() as number;
    const at = out.get(q) as { up: number; via: number | null };
    for (const par of fam.parents(q)) {
      if (out.has(par)) continue;
      out.set(par, { up: at.up + 1, via: at.up === 0 ? par : at.via });
      queue.push(par);
    }
  }
  return out;
}

/** Blood relation of x to ego by their nearest common ancestor, or null. */
function bloodOf(fam: Family, x: number, ego: number): string | null {
  const mine = ancestry(fam, ego);
  const theirs = ancestry(fam, x);
  let best: { a: number; b: number; via: number | null } | null = null;
  for (const [anc, e] of mine) {
    const t = theirs.get(anc);
    if (t === undefined) continue;
    if (best === null || e.up + t.up < best.a + best.b) best = { a: e.up, b: t.up, via: e.via };
  }
  if (best === null) return null;
  const male = fam.sexOf(x) === 'M';
  const pick = (m: string, f: string) => (male ? m : f);
  const side = best.via !== null && fam.sexOf(best.via) === 'M' ? 'paternal' : 'maternal';
  const key = `${best.a},${best.b}`;
  switch (key) {
    case '1,0':
      return pick('father', 'mother');
    case '2,0':
      return `${side} ${pick('grandfather', 'grandmother')}`;
    case '3,0':
      return pick('great-grandfather', 'great-grandmother');
    case '0,1':
      return pick('son', 'daughter');
    case '0,2':
      return pick('grandson', 'granddaughter');
    case '0,3':
      return pick('great-grandson', 'great-granddaughter');
    case '1,1':
      return pick('brother', 'sister');
    case '2,1':
      return `${side} ${pick('uncle', 'aunt')}`;
    case '1,2':
      return pick('nephew', 'niece');
    case '2,2':
      return 'cousin';
    default:
      return null;
  }
}

/** What x is to ego ("x is ego’s ___"), or null for self or a relation this topic does not name. */
export function relationOf(fam: Family, x: number, ego: number): string | null {
  if (x === ego) return null;
  const male = fam.sexOf(x) === 'M';
  const pick = (m: string, f: string) => (male ? m : f);
  const e = fam.p(ego);
  if (e.spouse === x) return pick('husband', 'wife');
  const blood = bloodOf(fam, x, ego);
  if (blood !== null) return blood;
  // the husband of an aunt is an uncle, and the wife of an uncle an aunt, on the same side
  const married = fam.p(x).spouse;
  const through = married === null ? null : bloodOf(fam, married, ego);
  if (through !== null && / (uncle|aunt)$/.test(through)) return `${through.split(' ')[0] as string} ${pick('uncle', 'aunt')}`;
  const sp = e.spouse;
  if (sp !== null) {
    if (fam.parents(sp).includes(x)) return pick('father-in-law', 'mother-in-law');
    if (fam.siblings(sp).includes(x)) return pick('brother-in-law', 'sister-in-law');
  }
  const xs = fam.p(x).spouse;
  if (xs !== null) {
    if (fam.children(ego).includes(xs)) return pick('son-in-law', 'daughter-in-law');
    if (fam.siblings(ego).includes(xs)) return pick('brother-in-law', 'sister-in-law');
  }
  return null;
}

// ---------------------------------------------------------------- building a family

const sexR = (rng: Rng): Sex => (rng.bool() ? 'M' : 'F');
const other = (s: Sex): Sex => (s === 'M' ? 'F' : 'M');

/**
 * Three or four generations on both sides: two grandparent couples, their children (one child of
 * each couple married to the other, so their children have both sets of grandparents), spouses from
 * outside with their own parents, and grandchildren and great-grandchildren.
 */
export function buildClan(rng: Rng): { fam: Family; core: number[] } {
  const fam = new Family();
  const g1 = fam.add('M');
  const g2 = fam.add('F');
  fam.marry(g1, g2);
  const g3 = fam.add('M');
  const g4 = fam.add('F');
  fam.marry(g3, g4);
  const kidsA = Array.from({ length: rng.int(2, 3) }, () => fam.child(g1, g2, sexR(rng)));
  const kidsB = Array.from({ length: rng.int(2, 3) }, () => fam.child(g3, g4, sexR(rng)));
  // the linking couple
  const a = rng.pick(kidsA);
  const fromB = kidsB.filter((k) => fam.sexOf(k) !== fam.sexOf(a));
  const b = fromB.length > 0 ? rng.pick(fromB) : (kidsB[0] as number);
  fam.p(b).sex = other(fam.sexOf(a));
  fam.marry(a, b);
  const [dad, mum] = fam.sexOf(a) === 'M' ? [a, b] : [b, a];
  const core = Array.from({ length: rng.int(2, 3) }, () => fam.child(dad, mum, sexR(rng)));
  // other children of the grandparents marry outsiders and have children
  for (const k of [...kidsA, ...kidsB]) {
    if (k === a || k === b || !rng.bool(0.7)) continue;
    const s = fam.add(other(fam.sexOf(k)));
    fam.marry(k, s);
    const [f, m] = fam.sexOf(k) === 'M' ? [k, s] : [s, k];
    for (let i = rng.int(1, 2); i > 0; i--) fam.child(f, m, sexR(rng));
  }
  // the core children marry; some spouses bring parents and a brother or sister
  for (const c of core) {
    if (!rng.bool(0.65)) continue;
    const s = fam.add(other(fam.sexOf(c)));
    if (rng.bool(0.6)) {
      const sf = fam.add('M');
      const sm = fam.add('F');
      fam.marry(sf, sm);
      fam.p(s).father = sf;
      fam.p(s).mother = sm;
      if (rng.bool(0.6)) fam.child(sf, sm, sexR(rng));
    }
    fam.marry(c, s);
    const [f, m] = fam.sexOf(c) === 'M' ? [c, s] : [s, c];
    for (let i = rng.int(1, 2); i > 0; i--) fam.child(f, m, sexR(rng));
  }
  return { fam, core };
}

/**
 * A walk of k links from a random person through the family, never visiting anyone twice, with
 * every link allowed by `ok(from, to)`. Null when the walk gets stuck.
 */
export function walk(fam: Family, rng: Rng, k: number, start?: number, ok?: (from: number, to: number) => boolean): number[] | null {
  const path = [start ?? rng.int(0, fam.people.length - 1)];
  for (let i = 0; i < k; i++) {
    const last = path[path.length - 1] as number;
    const next = fam.neighbours(last).filter((n) => !path.includes(n) && (ok === undefined || ok(last, n)));
    if (next.length === 0) return null;
    path.push(rng.pick(next));
  }
  return path;
}

/** Shortest path between two people through the family links (both ends included), or null. */
export function shortestPath(fam: Family, from: number, to: number, within?: Set<number>): number[] | null {
  const prev = new Map<number, number>([[from, -1]]);
  const queue = [from];
  while (queue.length > 0) {
    const q = queue.shift() as number;
    if (q === to) break;
    for (const n of fam.neighbours(q)) {
      if (prev.has(n) || (within !== undefined && !within.has(n))) continue;
      prev.set(n, q);
      queue.push(n);
    }
  }
  if (!prev.has(to)) return null;
  const out = [to];
  while (out[0] !== from) out.unshift(prev.get(out[0] as number) as number);
  return out;
}
