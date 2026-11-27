/**
 * Q18 verify route: rebuild a family from the printed statements alone and name a relation.
 *
 * The generators compute every answer from a hidden family model (Q18.family.ts). This file never
 * sees that model. It reads facts ("P is the father of Q", "P is female", "only son", a possessive
 * phrase such as "my father’s sister’s son", a code expression), builds every family that fits them
 * (one per assignment of the sexes the statements leave open, and, for unnamed people met in a
 * phrase, one per way they could turn out to be someone already named), and names the relation in
 * each by the shape of the shortest path between the two people. A question is sound when every
 * fitting family gives the same name.
 */

export type Sex = 'M' | 'F';

export const BASIC = ['father', 'mother', 'son', 'daughter', 'brother', 'sister', 'husband', 'wife'] as const;
export type Basic = (typeof BASIC)[number];

export const SEX_OF: Record<Basic, Sex> = {
  father: 'M',
  mother: 'F',
  son: 'M',
  daughter: 'F',
  brother: 'M',
  sister: 'F',
  husband: 'M',
  wife: 'F',
};

export const isBasic = (w: string): w is Basic => (BASIC as readonly string[]).includes(w);

export type Fact =
  /** a is the rel of b */
  | { t: 'rel'; a: string; rel: Basic; b: string }
  | { t: 'sex'; a: string; sex: Sex }
  /** `of` has exactly one child (or one brother or sister besides itself) of this sex */
  | { t: 'only'; of: string; sex: Sex; among: 'children' | 'siblings' }
  | { t: 'same'; a: string; b: string }
  | { t: 'distinct'; a: string; b: string };

export interface Problem {
  facts: Fact[];
  /** Named people: pairwise different people. */
  named: string[];
  /** Unnamed people met in a phrase who might turn out to be a named person or an earlier person of the phrase. */
  open?: string[];
  /** The people of a phrase, in order: "my father’s mother’s son" may be "my father". */
  nodes?: string[];
}

// ---------------------------------------------------------------- one fitting family

class World {
  up: number[] = [];
  sex: (Sex | null)[] = [];
  fa: (number | null)[] = [];
  mo: (number | null)[] = [];
  sp: (number | null)[] = [];
  label: (string | null)[] = [];
  ok = true;
  merges = 0;
  private queue: [number, number][] = [];

  add(label: string | null, sex: Sex | null): number {
    const i = this.up.length;
    this.up.push(i);
    this.sex.push(sex);
    this.fa.push(null);
    this.mo.push(null);
    this.sp.push(null);
    this.label.push(label);
    return i;
  }

  find(i: number): number {
    let r = i;
    while (this.up[r] !== r) r = this.up[r] as number;
    let j = i;
    while (this.up[j] !== r) {
      const next = this.up[j] as number;
      this.up[j] = r;
      j = next;
    }
    return r;
  }

  union(a: number, b: number) {
    this.queue.push([a, b]);
    while (this.queue.length > 0 && this.ok) {
      const [x, y] = this.queue.pop() as [number, number];
      let ra = this.find(x);
      let rb = this.find(y);
      if (ra === rb) continue;
      if (this.label[ra] !== null && this.label[rb] !== null) {
        this.ok = false;
        return;
      }
      if (this.label[rb] !== null) [ra, rb] = [rb, ra];
      const sa = this.sex[ra] ?? null;
      const sb = this.sex[rb] ?? null;
      if (sa !== null && sb !== null && sa !== sb) {
        this.ok = false;
        return;
      }
      this.sex[ra] = sa ?? sb;
      this.up[rb] = ra;
      this.merges += 1;
      for (const slot of [this.fa, this.mo, this.sp]) {
        const va = slot[ra] ?? null;
        const vb = slot[rb] ?? null;
        if (va === null) slot[ra] = vb;
        else if (vb !== null) this.queue.push([va, vb]);
      }
    }
  }

  setSex(i: number, s: Sex) {
    const r = this.find(i);
    const cur = this.sex[r] ?? null;
    if (cur !== null && cur !== s) this.ok = false;
    else this.sex[r] = s;
  }

  setParent(child: number, parent: number, s: Sex) {
    this.setSex(parent, s);
    const c = this.find(child);
    const slot = s === 'M' ? this.fa : this.mo;
    const cur = slot[c] ?? null;
    if (cur === null) slot[c] = this.find(parent);
    else this.union(cur, parent);
    this.marryParents(child);
  }

  marryParents(child: number) {
    const c = this.find(child);
    const f = this.fa[c] ?? null;
    const m = this.mo[c] ?? null;
    if (f !== null && m !== null) this.setSpouse(f, m);
  }

  setSpouse(a: number, b: number) {
    let ra = this.find(a);
    let rb = this.find(b);
    if (ra === rb) {
      this.ok = false;
      return;
    }
    const cur = this.sp[ra] ?? null;
    if (cur === null) this.sp[ra] = rb;
    else this.union(cur, rb);
    ra = this.find(a);
    rb = this.find(b);
    const back = this.sp[rb] ?? null;
    if (back === null) this.sp[rb] = ra;
    else this.union(back, ra);
  }

  ensureParents(c: number) {
    let r = this.find(c);
    if ((this.fa[r] ?? null) === null) this.fa[r] = this.add(null, 'M');
    r = this.find(c);
    if ((this.mo[r] ?? null) === null) this.mo[r] = this.add(null, 'F');
    this.marryParents(c);
  }

  roots(): number[] {
    return this.up.map((_, i) => i).filter((i) => this.find(i) === i);
  }

  father(r: number): number | null {
    const f = this.fa[this.find(r)] ?? null;
    return f === null ? null : this.find(f);
  }

  mother(r: number): number | null {
    const m = this.mo[this.find(r)] ?? null;
    return m === null ? null : this.find(m);
  }

  spouse(r: number): number | null {
    const s = this.sp[this.find(r)] ?? null;
    return s === null ? null : this.find(s);
  }

  childrenOf(r: number): number[] {
    const p = this.find(r);
    return this.roots().filter((c) => this.father(c) === p || this.mother(c) === p);
  }

  siblingsOf(r: number): number[] {
    const p = this.find(r);
    const f = this.father(p);
    const m = this.mother(p);
    if (f === null || m === null) return [];
    return this.roots().filter((c) => c !== p && this.father(c) === f && this.mother(c) === m);
  }

  sexOf(r: number): Sex | null {
    return this.sex[this.find(r)] ?? null;
  }
}

// ---------------------------------------------------------------- building the families

/** Sexes the facts fix directly, before any family is built. */
function directSexes(facts: Fact[]): Map<string, Sex> {
  const out = new Map<string, Sex>();
  for (const f of facts) {
    if (f.t === 'rel') {
      out.set(f.a, SEX_OF[f.rel]);
      if (f.rel === 'husband') out.set(f.b, 'F');
      if (f.rel === 'wife') out.set(f.b, 'M');
    }
    if (f.t === 'sex') out.set(f.a, f.sex);
  }
  return out;
}

function namesIn(facts: Fact[]): string[] {
  const out: string[] = [];
  const add = (n: string) => {
    if (!out.includes(n)) out.push(n);
  };
  for (const f of facts) {
    if (f.t === 'rel' || f.t === 'same' || f.t === 'distinct') {
      add(f.a);
      add(f.b);
    } else if (f.t === 'sex') add(f.a);
    else add(f.of);
  }
  return out;
}

function build(p: Problem, sexes: Map<string, Sex>, identify: Map<string, string>): { w: World; idx: Map<string, number> } | null {
  const w = new World();
  const idx = new Map<string, number>();
  const all = [...new Set([...p.named, ...namesIn(p.facts)])];
  for (const n of all) idx.set(n, w.add(p.named.includes(n) ? n : null, sexes.get(n) ?? null));
  const at = (n: string) => idx.get(n) as number;
  for (const [anon, who] of identify) w.union(at(anon), at(who));
  const apart: [number, number][] = [];

  for (const f of p.facts) {
    if (!w.ok) return null;
    switch (f.t) {
      case 'sex':
        w.setSex(at(f.a), f.sex);
        break;
      case 'same':
        w.union(at(f.a), at(f.b));
        break;
      case 'distinct':
      case 'only':
        break;
      case 'rel': {
        const a = at(f.a);
        const b = at(f.b);
        w.setSex(a, SEX_OF[f.rel]);
        if (f.rel === 'father' || f.rel === 'mother') w.setParent(b, a, SEX_OF[f.rel]);
        else if (f.rel === 'son' || f.rel === 'daughter') {
          const s = w.sexOf(b);
          if (s === null) return null;
          w.setParent(a, b, s);
        } else if (f.rel === 'brother' || f.rel === 'sister') {
          if (w.find(a) === w.find(b)) return null;
          apart.push([a, b]);
          w.ensureParents(a);
          w.ensureParents(b);
          const fa = w.father(a);
          const fb = w.father(b);
          if (fa !== null && fb !== null) w.union(fa, fb);
          const ma = w.mother(a);
          const mb = w.mother(b);
          if (ma !== null && mb !== null) w.union(ma, mb);
        } else {
          w.setSex(b, f.rel === 'husband' ? 'F' : 'M');
          w.setSpouse(a, b);
        }
        break;
      }
    }
  }
  if (!w.ok) return null;

  // Closure: a child's parents are married to each other, and an "only" child or sibling is one person.
  const onlys = p.facts.filter((f): f is Extract<Fact, { t: 'only' }> => f.t === 'only');
  const signature = () =>
    w.merges * 1e6 + w.up.length * 1e3 + [w.fa, w.mo, w.sp].reduce((n, slot) => n + slot.filter((v) => v !== null).length, 0);
  for (let round = 0; round < 30; round++) {
    const before = signature();
    for (const r of w.roots()) {
      if (w.find(r) !== r) continue;
      const f = w.father(r);
      const m = w.mother(r);
      // A child with one parent known: the other parent is that parent's only spouse.
      if (f !== null && m === null) {
        const s = w.spouse(f) ?? w.add(null, 'F');
        w.setParent(r, s, 'F');
      } else if (m !== null && f === null) {
        const s = w.spouse(m) ?? w.add(null, 'M');
        w.setParent(r, s, 'M');
      } else if (f !== null && m !== null && w.spouse(f) !== m) w.setSpouse(f, m);
      if (!w.ok) return null;
    }
    for (const o of onlys) {
      const of = at(o.of);
      const group = (o.among === 'children' ? w.childrenOf(of) : w.siblingsOf(of)).filter((c) => w.sexOf(c) === o.sex);
      for (let i = 1; i < group.length; i++) w.union(group[0] as number, group[i] as number);
      if (!w.ok) return null;
    }
    if (signature() === before) break;
  }
  if (!w.ok) return null;

  // Checks: different people stay different, sexes fit, nobody is their own ancestor, and nobody is
  // married to a parent, child, brother or sister.
  for (const f of p.facts) if (f.t === 'distinct' && w.find(at(f.a)) === w.find(at(f.b))) return null;
  for (const [a, b] of apart) if (w.find(a) === w.find(b)) return null;
  for (const r of w.roots()) {
    const f = w.father(r);
    const m = w.mother(r);
    if (f !== null && w.sexOf(f) !== 'M') return null;
    if (m !== null && w.sexOf(m) !== 'F') return null;
    const s = w.spouse(r);
    if (s !== null) {
      if (s === r || w.sexOf(s) === w.sexOf(r)) return null;
      if (w.spouse(s) !== r) return null;
      if (s === f || s === m || w.father(s) === r || w.mother(s) === r || w.siblingsOf(r).includes(s)) return null;
    }
    // ancestor cycle
    const seen = new Set<number>();
    const stack = [f, m].filter((x): x is number => x !== null);
    while (stack.length > 0) {
      const q = stack.pop() as number;
      if (q === r) return null;
      if (seen.has(q)) continue;
      seen.add(q);
      for (const x of [w.father(q), w.mother(q)]) if (x !== null) stack.push(x);
    }
  }
  return { w, idx };
}

/** Every family that fits the problem, each with the index of every name. */
export function fittingFamilies(p: Problem): { w: World; idx: Map<string, number> }[] {
  const direct = directSexes(p.facts);
  const all = [...new Set([...p.named, ...namesIn(p.facts)])];
  const unknown = all.filter((n) => !direct.has(n));
  const open = p.open ?? [];
  const out: { w: World; idx: Map<string, number> }[] = [];
  const nodes = p.nodes ?? [];
  const choices = open.map((o) => [null as string | null, ...p.named, ...nodes.slice(0, Math.max(0, nodes.indexOf(o)))]);
  const total = 2 ** unknown.length;
  const combos = (i: number, acc: (string | null)[]): (string | null)[][] =>
    i === open.length ? [acc] : (choices[i] ?? []).flatMap((c) => combos(i + 1, [...acc, c]));
  const picks = combos(0, []);
  for (let mask = 0; mask < total; mask++) {
    const sexes = new Map(direct);
    unknown.forEach((n, i) => sexes.set(n, (mask >> i) & 1 ? 'F' : 'M'));
    for (const pick of picks) {
      const identify = new Map<string, string>();
      pick.forEach((who, i) => {
        if (who !== null) identify.set(open[i] as string, who);
      });
      const built = build(p, sexes, identify);
      if (built !== null) out.push(built);
    }
  }
  return out;
}

// ---------------------------------------------------------------- naming a relation by path shape

/** What x is to ego in one family, named from the shape of the shortest path from ego to x. */
function termIn(w: World, x: number, ego: number): string {
  const rx = w.find(x);
  const re = w.find(ego);
  if (rx === re) return 'self';
  const prev = new Map<number, { from: number; step: 'U' | 'D' | 'S' }>();
  const seen = new Set([re]);
  const queue = [re];
  while (queue.length > 0) {
    const q = queue.shift() as number;
    if (q === rx) break;
    const next: [number, 'U' | 'D' | 'S'][] = [];
    for (const par of [w.father(q), w.mother(q)]) if (par !== null) next.push([par, 'U']);
    for (const c of w.childrenOf(q)) next.push([c, 'D']);
    const s = w.spouse(q);
    if (s !== null) next.push([s, 'S']);
    for (const [n, step] of next) {
      if (seen.has(n)) continue;
      seen.add(n);
      prev.set(n, { from: q, step });
      queue.push(n);
    }
  }
  if (!prev.has(rx)) return 'none';
  const steps: string[] = [];
  const nodes: number[] = [];
  for (let at = rx; at !== re; ) {
    const p = prev.get(at) as { from: number; step: string };
    steps.unshift(p.step);
    nodes.unshift(at);
    at = p.from;
  }
  const shape = steps.join('');
  const male = w.sexOf(rx) === 'M';
  const pick = (m: string, f: string) => (male ? m : f);
  const side = w.sexOf(nodes[0] as number) === 'M' ? 'paternal' : 'maternal';
  switch (shape) {
    case 'U':
      return pick('father', 'mother');
    case 'UU':
      return `${side} ${pick('grandfather', 'grandmother')}`;
    case 'UUU':
      return pick('great-grandfather', 'great-grandmother');
    case 'D':
      return pick('son', 'daughter');
    case 'DD':
      return pick('grandson', 'granddaughter');
    case 'DDD':
      return pick('great-grandson', 'great-granddaughter');
    case 'UD':
      return pick('brother', 'sister');
    case 'UUD':
    case 'UUDS':
      return `${side} ${pick('uncle', 'aunt')}`;
    case 'UDD':
      return pick('nephew', 'niece');
    case 'UUDD':
      return 'cousin';
    case 'S':
      return pick('husband', 'wife');
    case 'SU':
      return pick('father-in-law', 'mother-in-law');
    case 'DS':
      return pick('son-in-law', 'daughter-in-law');
    case 'SUD':
    case 'UDS':
      return pick('brother-in-law', 'sister-in-law');
    default:
      return 'none';
  }
}

/** The names of what x is to ego, over every family that fits. Empty when no family fits. */
export function relationSet(p: Problem, x: string, ego: string): Set<string> {
  const out = new Set<string>();
  for (const { w, idx } of fittingFamilies(p)) out.add(termIn(w, idx.get(x) as number, idx.get(ego) as number));
  return out;
}

/** The sexes a named person can have over every family that fits. */
export function sexSet(p: Problem, who: string): Set<Sex> {
  const out = new Set<Sex>();
  for (const { w, idx } of fittingFamilies(p)) {
    const s = w.sexOf(idx.get(who) as number);
    if (s !== null) out.add(s);
  }
  return out;
}

/** Whether a and b are married in every family that fits (and at least one family fits). */
export function marriedInAll(p: Problem, a: string, b: string): boolean {
  const fams = fittingFamilies(p);
  return fams.length > 0 && fams.every(({ w, idx }) => w.spouse(idx.get(a) as number) === w.find(idx.get(b) as number));
}

/** Whether a and b are married in some family that fits. */
export function marriedInSome(p: Problem, a: string, b: string): boolean {
  return fittingFamilies(p).some(({ w, idx }) => w.spouse(idx.get(a) as number) === w.find(idx.get(b) as number));
}

/** The one relation, or null when the families disagree or none fits. */
export function onlyRelation(p: Problem, x: string, ego: string): string | null {
  const set = relationSet(p, x, ego);
  return set.size === 1 ? ([...set][0] as string) : null;
}

// ---------------------------------------------------------------- reading printed text

/** Every "X is the father of Y." and "X is male." in a text, as facts. */
export function statementFacts(text: string): Fact[] {
  const out: Fact[] = [];
  const re = /\b([A-Z][a-z]*) is (?:the (father|mother|son|daughter|brother|sister|husband|wife) of ([A-Z][a-z]*)|(male|female))\b/g;
  for (const m of text.matchAll(re)) {
    const a = m[1] as string;
    if (m[2] !== undefined) out.push({ t: 'rel', a, rel: m[2] as Basic, b: m[3] as string });
    else out.push({ t: 'sex', a, sex: m[4] === 'male' ? 'M' : 'F' });
  }
  return out;
}

export interface PhraseCtx {
  facts: Fact[];
  open: string[];
  /** Every person of the phrase, in the order met. */
  nodes: string[];
  /** Owner words and the person each stands for: { my: 'Kavya' }. */
  owners: Record<string, string>;
  n: number;
}

export function newCtx(owners: Record<string, string>): PhraseCtx {
  return { facts: [], open: [], nodes: [], owners, n: 0 };
}

function step(ctx: PhraseCtx, base: string, word: string, only: boolean): string {
  if (!isBasic(word)) throw new Error(`unknown step "${word}"`);
  ctx.n += 1;
  const node = `#${ctx.n}`;
  ctx.nodes.push(node);
  ctx.facts.push({ t: 'rel', a: node, rel: word, b: base });
  const sex = SEX_OF[word];
  if (word === 'son' || word === 'daughter') {
    if (only) ctx.facts.push({ t: 'only', of: base, sex, among: 'children' });
    else ctx.open.push(node);
  } else if (word === 'brother' || word === 'sister') {
    if (only) ctx.facts.push({ t: 'only', of: base, sex, among: 'siblings' });
    else ctx.open.push(node);
  } else if (only) throw new Error(`"only" with "${word}"`);
  return node;
}

/**
 * The person a phrase names, adding its facts to ctx. Phrases: "my father’s only son’s wife",
 * "the only son of my mother’s father", "the wife of the son of Q’s brother".
 */
export function evalPhrase(ctx: PhraseCtx, phrase: string): string {
  const of = /^the (only )?([a-z]+) of (.+)$/.exec(phrase);
  if (of) return step(ctx, evalPhrase(ctx, of[3] as string), of[2] as string, of[1] !== undefined);
  const parts = phrase.split('’s ');
  const head = parts[0] as string;
  const own = /^(my|your|one) (.+)$/.exec(head);
  let node: string;
  let rest: string[];
  if (parts.length === 1 && own) {
    node = ctx.owners[own[1] as string] ?? '';
    rest = [own[2] as string];
  } else if (own) {
    node = ctx.owners[own[1] as string] ?? '';
    rest = [own[2] as string, ...parts.slice(1)];
  } else {
    node = ctx.owners[head] ?? head;
    rest = parts.slice(1);
  }
  if (node === '') throw new Error(`no owner in "${phrase}"`);
  for (const r of rest) {
    const m = /^(only )?([a-z]+)$/.exec(r);
    if (!m) throw new Error(`cannot read "${r}" in "${phrase}"`);
    node = step(ctx, node, m[2] as string, m[1] !== undefined);
  }
  return node;
}

/**
 * Expand a definition such as "A son or daughter of a brother or sister of one’s father or mother"
 * into phrases the phrase reader takes: "the son of the brother of one’s father", and so on.
 */
export function expandDefinition(def: string): string[] {
  const words = def
    .replace(/\ba grandparent\b/, 'a father or mother of one’s father or mother')
    .replace(/\ba grandchild\b/, 'a son or daughter of one’s son or daughter');
  const parts = words.split(', or ');
  return parts.flatMap((part) => expandPart(part.charAt(0).toLowerCase() + part.slice(1)));
}

function expandPart(part: string): string[] {
  const of = /^(?:a|the) (.+?) of (.+)$/.exec(part);
  if (of) {
    const words = (of[1] as string).split(' or ');
    const rest = expandPart(of[2] as string);
    return words.flatMap((w) => rest.map((r) => `the ${w} of ${r}`));
  }
  const own = /^(one|[A-Z][a-z]*)’s (.+)$/.exec(part);
  if (own) return (own[2] as string).split(' or ').map((w) => `${own[1] as string}’s ${w}`);
  throw new Error(`cannot expand "${part}"`);
}

/** The relations a definition can give, read from "one" (whose sex is left open). */
export function definitionTerms(def: string): Set<string> {
  const out = new Set<string>();
  for (const phrase of expandDefinition(def)) {
    const ctx = newCtx({ one: 'One' });
    const node = evalPhrase(ctx, phrase);
    for (const t of relationSet({ facts: ctx.facts, named: ['One'], open: ctx.open, nodes: ctx.nodes }, node, 'One')) out.add(t);
  }
  return out;
}

/** Parse a code legend row pair: 'X + Y' and 'X is the father of Y'. */
export function legendOf(rows: string[][]): Map<string, Basic> {
  const out = new Map<string, Basic>();
  for (const [code, meaning] of rows) {
    const c = /^X (\S+) Y$/.exec(code ?? '');
    const m = /^X is the ([a-z]+) of Y$/.exec(meaning ?? '');
    if (c && m && isBasic(m[1] as string)) out.set(c[1] as string, m[1] as Basic);
  }
  return out;
}

/** Facts of a code expression 'P + Q − R', or null when a symbol is not in the legend. */
export function expressionFacts(expr: string, legend: Map<string, Basic>): Fact[] | null {
  const tokens = expr.trim().split(' ');
  const out: Fact[] = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const rel = legend.get(tokens[i] as string);
    if (rel === undefined) return null;
    out.push({ t: 'rel', a: tokens[i - 1] as string, rel, b: tokens[i + 1] as string });
  }
  return out;
}

/** The letters of a code expression. */
export const expressionNames = (expr: string) => expr.trim().split(' ').filter((_, i) => i % 2 === 0);
