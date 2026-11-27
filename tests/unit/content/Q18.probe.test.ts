/**
 * Examiner's probe for Q18. A second solver, written apart from Q18.solve.ts, reads only the printed
 * question and rebuilds every family that fits. It differs from the author's route in two ways: any
 * unnamed person (a parent, a spouse) may turn out to be a named person, and relations are named by
 * their definitions, not by the shape of a path. Seeds 1000 to 1300 of every template.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q18';

type Sex = 'M' | 'F';
const WORD_SEX: Record<string, Sex> = { father: 'M', mother: 'F', son: 'M', daughter: 'F', brother: 'M', sister: 'F', husband: 'M', wife: 'F' };

interface St {
  kind: 'rel' | 'sex' | 'same' | 'notSame' | 'only';
  a: string;
  word?: string;
  b?: string;
  sex?: Sex;
}

class Kin {
  up: number[] = [];
  name: (string | null)[] = [];
  sex: (Sex | null)[] = [];
  fa = new Map<number, number>();
  mo = new Map<number, number>();
  sp = new Map<number, number>();
  bad = false;

  fresh(name: string | null, sex: Sex | null) {
    this.up.push(this.up.length);
    this.name.push(name);
    this.sex.push(sex);
    return this.up.length - 1;
  }
  root(i: number): number {
    while (this.up[i] !== i) i = this.up[i] as number;
    return i;
  }
  merge(a: number, b: number) {
    const ra = this.root(a);
    const rb = this.root(b);
    if (ra === rb) return;
    if (this.name[ra] !== null && this.name[rb] !== null) {
      this.bad = true;
      return;
    }
    const [keep, drop] = this.name[rb] !== null ? [rb, ra] : [ra, rb];
    const sk = this.sex[keep] ?? null;
    const sd = this.sex[drop] ?? null;
    if (sk !== null && sd !== null && sk !== sd) {
      this.bad = true;
      return;
    }
    this.sex[keep] = sk ?? sd;
    this.up[drop] = keep;
    for (const m of [this.fa, this.mo, this.sp]) {
      const v = m.get(drop);
      if (v !== undefined) {
        m.delete(drop);
        const w = m.get(keep);
        if (w === undefined) m.set(keep, v);
        else this.merge(w, v);
      }
    }
  }
  get(m: Map<number, number>, i: number): number | null {
    const v = m.get(this.root(i));
    return v === undefined ? null : this.root(v);
  }
  father = (i: number) => this.get(this.fa, i);
  mother = (i: number) => this.get(this.mo, i);
  spouse = (i: number) => this.get(this.sp, i);
  setSex(i: number, s: Sex) {
    const r = this.root(i);
    if (this.sex[r] !== null && this.sex[r] !== s) this.bad = true;
    this.sex[r] = s;
  }
  link(m: Map<number, number>, i: number, v: number) {
    const r = this.root(i);
    const cur = m.get(r);
    if (cur === undefined) m.set(r, this.root(v));
    else this.merge(cur, v);
  }
  marry(a: number, b: number) {
    if (this.root(a) === this.root(b)) {
      this.bad = true;
      return;
    }
    this.link(this.sp, a, b);
    this.link(this.sp, b, a);
  }
  all() {
    return [...new Set(this.up.map((_, i) => this.root(i)))];
  }
  sib(a: number, b: number) {
    const ra = this.root(a);
    const rb = this.root(b);
    return ra !== rb && this.father(ra) !== null && this.father(ra) === this.father(rb) && this.mother(ra) !== null && this.mother(ra) === this.mother(rb);
  }
  parents(i: number) {
    return [this.father(i), this.mother(i)].filter((x): x is number => x !== null);
  }
  /** Complete the family: both parents present once one is, parents married. */
  close(onlys: St[], ids: Map<string, number>) {
    for (let round = 0; round < 40 && !this.bad; round++) {
      const before = JSON.stringify([this.all().length, [...this.fa].length, [...this.mo].length, [...this.sp].length]);
      for (const r of this.all()) {
        const f = this.father(r);
        const m = this.mother(r);
        if (f !== null && m === null) {
          const s = this.spouse(f) ?? this.fresh(null, 'F');
          this.link(this.mo, r, s);
        } else if (m !== null && f === null) {
          const s = this.spouse(m) ?? this.fresh(null, 'M');
          this.link(this.fa, r, s);
        }
        const f2 = this.father(r);
        const m2 = this.mother(r);
        if (f2 !== null && m2 !== null) {
          this.setSex(f2, 'M');
          this.setSex(m2, 'F');
          this.marry(f2, m2);
        }
      }
      for (const o of onlys) {
        const of = ids.get(o.a) as number;
        const same = this.all().filter((c) => this.sex[c] === o.sex && (o.word === 'children' ? this.parents(c).includes(this.root(of)) : this.sib(c, of)));
        for (const c of same.slice(1)) this.merge(same[0] as number, c);
      }
      if (before === JSON.stringify([this.all().length, [...this.fa].length, [...this.mo].length, [...this.sp].length])) break;
    }
  }
  sound() {
    if (this.bad) return false;
    for (const r of this.all()) {
      const s = this.spouse(r);
      if (s !== null) {
        if (s === r || this.spouse(s) !== r || this.sex[s] === this.sex[r]) return false;
        // no marriage inside the near family: nobody reads a puzzle that way
        const line = (p: number) => [p, ...this.parents(p), ...this.parents(p).flatMap((q) => this.parents(q))];
        if (line(r).some((a) => line(s).includes(a))) return false;
      }
      const seen = new Set<number>();
      const stack = this.parents(r);
      while (stack.length > 0) {
        const q = stack.pop() as number;
        if (q === r) return false;
        if (!seen.has(q)) {
          seen.add(q);
          stack.push(...this.parents(q));
        }
      }
    }
    return true;
  }
}

/** Every relation word that fits x to e in one family, from the definitions. */
function words(k: Kin, xx: number, ee: number): string[] {
  const x = k.root(xx);
  const e = k.root(ee);
  if (x === e) return ['self'];
  const male = k.sex[x] === 'M';
  const g = (m: string, f: string) => (male ? m : f);
  const out = new Set<string>();
  const f = k.father(e);
  const m = k.mother(e);
  const sp = k.spouse(e);
  const xs = k.spouse(x);
  if (x === f || x === m) out.add(g('father', 'mother'));
  if (k.parents(x).includes(e)) out.add(g('son', 'daughter'));
  if (k.sib(x, e)) out.add(g('brother', 'sister'));
  if (sp === x) out.add(g('husband', 'wife'));
  const side = (p: number | null, word: string) => {
    if (p === null) return;
    if (k.parents(p).includes(x)) out.add(`${word} ${g('grandfather', 'grandmother')}`);
    if (k.sib(x, p) || (xs !== null && k.sib(xs, p))) out.add(`${word} ${g('uncle', 'aunt')}`);
  };
  side(f, 'paternal');
  side(m, 'maternal');
  const grand = k.parents(e).flatMap((p) => k.parents(p));
  if (grand.some((p) => k.parents(p).includes(x))) out.add(g('great-grandfather', 'great-grandmother'));
  const gx = k.parents(x).flatMap((p) => k.parents(p));
  if (gx.includes(e)) out.add(g('grandson', 'granddaughter'));
  if (gx.some((p) => k.parents(p).includes(e))) out.add(g('great-grandson', 'great-granddaughter'));
  if (k.parents(x).some((p) => k.sib(p, e))) out.add(g('nephew', 'niece'));
  if (k.parents(x).some((p) => k.parents(e).some((q) => k.sib(p, q)))) out.add('cousin');
  if (sp !== null && k.parents(sp).includes(x)) out.add(g('father-in-law', 'mother-in-law'));
  if (xs !== null && k.parents(xs).includes(e)) out.add(g('son-in-law', 'daughter-in-law'));
  if ((sp !== null && k.sib(x, sp)) || (xs !== null && k.sib(xs, e))) out.add(g('brother-in-law', 'sister-in-law'));
  return out.size === 0 ? ['none'] : [...out];
}

function make(sts: St[], named: string[], sexes: Map<string, Sex>, join: [string, string] | null) {
  const k = new Kin();
  const ids = new Map<string, number>();
  const namedSet = new Set(named);
  const id = (n: string) => {
    if (!ids.has(n)) ids.set(n, k.fresh(namedSet.has(n) ? n : null, sexes.get(n) ?? null));
    return ids.get(n) as number;
  };
  for (const n of named) id(n);
  for (const s of sts) {
    if (s.kind === 'rel') {
      id(s.a);
      id(s.b as string);
    } else if (s.kind === 'sex') id(s.a);
  }
  const apart: [number, number][] = [];
  for (const s of sts) {
    if (s.kind === 'sex') k.setSex(id(s.a), s.sex as Sex);
    else if (s.kind === 'same') k.merge(id(s.a), id(s.b as string));
    else if (s.kind === 'notSame') apart.push([id(s.a), id(s.b as string)]);
    else if (s.kind === 'rel') {
      const a = id(s.a);
      const b = id(s.b as string);
      const w = s.word as string;
      k.setSex(a, WORD_SEX[w] as Sex);
      if (w === 'father') k.link(k.fa, b, a);
      else if (w === 'mother') k.link(k.mo, b, a);
      else if (w === 'son' || w === 'daughter') {
        const ps = k.sex[k.root(b)];
        if (ps === null || ps === undefined) return null;
        k.link(ps === 'M' ? k.fa : k.mo, a, b);
      } else if (w === 'husband' || w === 'wife') {
        k.setSex(b, w === 'husband' ? 'F' : 'M');
        k.marry(a, b);
      } else {
        apart.push([a, b]);
        const af = k.father(a) ?? k.fresh(null, 'M');
        const am = k.mother(a) ?? k.fresh(null, 'F');
        k.link(k.fa, a, af);
        k.link(k.mo, a, am);
        k.link(k.fa, b, af);
        k.link(k.mo, b, am);
      }
    }
  }
  const onlys = sts.filter((s) => s.kind === 'only');
  k.close(onlys, ids);
  if (join !== null) {
    k.merge(ids.get(join[0]) ?? Number(join[0].slice(1)), ids.get(join[1]) as number);
    k.close(onlys, ids);
  }
  if (!k.sound()) return null;
  for (const [a, b] of apart) if (k.root(a) === k.root(b)) return null;
  return { k, ids };
}

/** Every family: all open sexes, and each unnamed person in turn taken to be a named person. */
function families(sts: St[], named: string[]) {
  const people = [...new Set([...named, ...sts.flatMap((s) => (s.kind === 'rel' ? [s.a, s.b as string] : s.kind === 'sex' ? [s.a] : []))])];
  const direct = new Map<string, Sex>();
  for (const s of sts) {
    if (s.kind === 'rel') {
      direct.set(s.a, WORD_SEX[s.word as string] as Sex);
      if (s.word === 'husband') direct.set(s.b as string, 'F');
      if (s.word === 'wife') direct.set(s.b as string, 'M');
    } else if (s.kind === 'sex') direct.set(s.a, s.sex as Sex);
  }
  const open = people.filter((p) => !direct.has(p));
  const out: NonNullable<ReturnType<typeof make>>[] = [];
  for (let mask = 0; mask < 2 ** open.length; mask++) {
    const sexes = new Map(direct);
    open.forEach((p, i) => sexes.set(p, (mask >> i) & 1 ? 'F' : 'M'));
    const base = make(sts, named, sexes, null);
    if (base === null) continue;
    out.push(base);
    for (const u of base.k.all().filter((r) => base.k.name[r] === null))
      for (const n of [...named, ...people.filter((p) => p.startsWith('~'))]) {
        const j = make(sts, named, sexes, [`#${u}`, n]);
        if (j !== null) out.push(j);
      }
  }
  return out;
}

function relationsOf(sts: St[], named: string[], x: string, e: string): Set<string> {
  const set = new Set<string>();
  for (const { k, ids } of families(sts, named)) for (const w of words(k, ids.get(x) as number, ids.get(e) as number)) set.add(w);
  return set;
}

// ---------------------------------------------------------------- reading the printed question

const STATEMENT = /\b([A-Z][a-z]*) is (?:the (father|mother|son|daughter|brother|sister|husband|wife) of ([A-Z][a-z]*)|(male|female))\b/g;

function statements(text: string): St[] {
  return [...text.matchAll(STATEMENT)].map((m) =>
    m[2] !== undefined ? { kind: 'rel', a: m[1] as string, word: m[2], b: m[3] as string } : { kind: 'sex', a: m[1] as string, sex: m[4] === 'male' ? 'M' : 'F' },
  );
}

let anon = 0;
/** "my father’s only son", "the wife of the son of Q’s brother": statements, and the person named. */
function phrase(text: string, me: string, sts: St[]): string {
  const of = /^the (only )?([a-z]+) of (.+)$/.exec(text);
  const step = (base: string, only: boolean, w: string) => {
    const n = `~${(anon += 1)}`;
    sts.push({ kind: 'rel', a: n, word: w, b: base });
    if (only) sts.push({ kind: 'only', a: base, word: w === 'son' || w === 'daughter' ? 'children' : 'siblings', sex: WORD_SEX[w] as Sex });
    return n;
  };
  if (of) return step(phrase(of[3] as string, me, sts), of[1] !== undefined, of[2] as string);
  const parts = text.split('’s ');
  let cur: string;
  let rest: string[];
  const first = parts[0] as string;
  if (/^(my|your) /.test(first)) {
    cur = me;
    rest = [first.replace(/^(my|your) /, ''), ...parts.slice(1)];
  } else {
    cur = first;
    rest = parts.slice(1);
  }
  for (const r of rest) {
    const m = /^(only )?([a-z]+)$/.exec(r) as RegExpExecArray;
    cur = step(cur, m[1] !== undefined, m[2] as string);
  }
  return cur;
}

const decode = (q: McqQuestion, expr: string): St[] => {
  const table = q.prompt.tables?.[0]?.rows ?? [];
  const meaning = new Map(table.map((r) => [(r[0] as string).split(' ')[1] as string, /the ([a-z]+) of/.exec(r[1] as string)?.[1] as string]));
  const t = expr.split(' ');
  const out: St[] = [];
  for (let i = 1; i < t.length; i += 2) out.push({ kind: 'rel', a: t[i - 1] as string, word: meaning.get(t[i] as string) as string, b: t[i + 1] as string });
  return out;
};

const textOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** The statements and names of a question, or null for a question with no family in it. */
function read(q: McqQuestion): { sts: St[]; named: string[]; x?: string | undefined; e?: string | undefined; codeTrue?: boolean } | null {
  const text = q.prompt.text;
  const photo =
    /^([A-Z][a-z]+) is a (man|woman)\. Pointing to a photograph of a (man|woman), \1 said, “This (?:man|woman)(?:’s ([a-z]+))? is (.+?)\.(?: This (?:man|woman) is not (.+?)\.)?”/.exec(text);
  if (photo) {
    const [, name, speaker, pic, head, ph, not] = photo as unknown as string[];
    const sts: St[] = [
      { kind: 'sex', a: name as string, sex: speaker === 'man' ? 'M' : 'F' },
      { kind: 'sex', a: 'Photo', sex: pic === 'man' ? 'M' : 'F' },
    ];
    const n = phrase(ph as string, name as string, sts);
    if (head) sts.push({ kind: 'rel', a: n, word: head, b: 'Photo' });
    else sts.push({ kind: 'same', a: 'Photo', b: n });
    if (not) sts.push({ kind: 'notSame', a: 'Photo', b: phrase(not, name as string, sts) });
    return { sts, named: [name as string, 'Photo'], x: 'Photo', e: name as string };
  }
  const you = /^What is (.+) to you\?$/.exec(text);
  if (you) {
    const sts: St[] = [];
    sts.push({ kind: 'same', a: 'Target', b: phrase(you[1] as string, 'You', sts) });
    return { sts, named: ['You', 'Target'], x: 'Target', e: 'You' };
  }
  const turned = /^([A-Z][a-z]+) is ([A-Z][a-z]+)’s ([a-z -]+)\. \2 is (male|female)\.\n\nHow is \2 related to \1\?$/.exec(text);
  if (turned) return null; // worked by hand: a dictionary look-up read backwards
  const poss = /^([A-Z]) is (.*?’s .*?|the .*?)\.(?: ([A-Z]) is (male|female)\.)?\n\nHow is \1 related to ([A-Z])\?$/.exec(text);
  if (poss && !/ is the [a-z]+ of [A-Z]\. /.test(`${poss[0]}`.split('\n')[0] as string) && (poss[2] as string).includes('’s')) {
    const sts: St[] = [];
    const n = phrase(poss[2] as string, '', sts);
    sts.push({ kind: 'same', a: poss[1] as string, b: n });
    if (poss[3]) sts.push({ kind: 'sex', a: poss[3], sex: poss[4] === 'male' ? 'M' : 'F' });
    return { sts, named: [poss[1] as string, poss[5] as string], x: poss[1] as string, e: poss[5] as string };
  }
  if (q.prompt.tables !== undefined && q.prompt.tables.length > 0) {
    const m = /If (.+?), (?:how is ([A-Z]) related to ([A-Z])\?|which of these statements is true\?)/.exec(text);
    if (m) {
      const sts = decode(q, m[1] as string);
      const named = (m[1] as string).split(' ').filter((_, i) => i % 2 === 0);
      return { sts, named, x: m[2], e: m[3], codeTrue: m[2] === undefined };
    }
    return null;
  }
  const sts = statements(text);
  if (sts.length === 0) return null;
  const members = /members of a family are (.+?)\./.exec(text);
  const named = members ? (members[1] as string).split(/, | and /) : [...new Set(sts.flatMap((s) => (s.kind === 'rel' ? [s.a, s.b as string] : [s.a])))];
  const rel = /How is ([A-Z]) related to ([A-Z])\?/.exec(text);
  return { sts, named, x: rel?.[1], e: rel?.[2] };
}

const seeds = Array.from({ length: 301 }, (_, i) => 1000 + i);

describe('Q18 probe: a second solver from the printed question, seeds 1000 to 1300', () => {
  for (const t of templates) {
    it(`${t.id}: one relation only, and it is the keyed answer`, () => {
      const problems: string[] = [];
      for (const seed of seeds) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const r = read(q);
        const where = `${seed}: ${q.prompt.text.replace(/\n+/g, ' ')} [${textOf(q)}]`;
        if (r === null) continue;
        const ans = textOf(q).toLowerCase();
        if (r.x !== undefined && r.e !== undefined) {
          const set = relationsOf(r.sts, r.named, r.x, r.e);
          if (ans === 'cannot be determined') {
            if (set.size < 2) problems.push(`one relation ${[...set].join()} but keyed open: ${where}`);
          } else if (set.size !== 1 || !set.has(ans)) problems.push(`got ${[...set].join(' | ')}: ${where}`);
          if (q.options.some((o) => o.id !== q.answer && set.size === 1 && set.has(o.text.toLowerCase()))) problems.push(`two options fit: ${where}`);
        }
        const trueOf = (o: string) => {
          const m = /^([A-Z]) is the ([a-z -]+) of ([A-Z])\.$/.exec(o) as RegExpExecArray;
          return relationsOf(r.sts, r.named, m[1] as string, m[3] as string).has(m[2] as string);
        };
        if (r.codeTrue === true || /Which of these statements is true\?$/.test(q.prompt.text))
          for (const o of q.options) if (trueOf(o.text) !== (o.id === q.answer)) problems.push(`statement ${o.text} ${o.id === q.answer ? 'not sure' : 'can hold'}: ${where}`);
        if (/husband and wife\?$/.test(q.prompt.text)) {
          const fam = families(r.sts, r.named);
          for (const o of q.options) {
            const [a, b] = o.text.split(' and ') as [string, string];
            const married = fam.map(({ k, ids }) => k.spouse(ids.get(a) as number) === k.root(ids.get(b) as number));
            if (o.id === q.answer ? !married.every(Boolean) : married.some(Boolean)) problems.push(`pair ${o.text}: ${where}`);
          }
        }
        if (/Who among them/.test(q.prompt.text)) {
          const m = /the ([a-z -]+) of ([A-Z])\?$/.exec(q.prompt.text) as RegExpExecArray;
          for (const o of q.options) {
            const has = relationsOf(r.sts, r.named, o.text, m[2] as string).has(m[1] as string);
            if (has !== (o.id === q.answer)) problems.push(`holder ${o.text}: ${where}`);
          }
        }
        if (/How many of the/.test(q.prompt.text)) {
          const want = /are male\?$/.test(q.prompt.text) ? 'M' : 'F';
          const counts = new Set(families(r.sts, r.named).map(({ k, ids }) => r.named.filter((n) => k.sex[k.root(ids.get(n) as number)] === want).length));
          if (counts.size !== 1 || !counts.has(Number(textOf(q)))) problems.push(`count ${[...counts].join()}: ${where}`);
        }
        if (/Whose sex cannot/.test(q.prompt.text)) {
          for (const o of q.options) {
            const sx = new Set(families(r.sts, r.named).map(({ k, ids }) => k.sex[k.root(ids.get(o.text) as number)]));
            if ((sx.size === 2) !== (o.id === q.answer)) problems.push(`sex of ${o.text}: ${where}`);
          }
        }
        // Feedback and working must not claim what the statements leave open.
        // (A question keyed “Cannot be determined” walks through each case in turn, so it has no such claims.)
        const claims = ans === 'cannot be determined' ? [] : [...q.errors.map((e) => e.why), ...q.working.map((w) => w.text), q.explanation];
        for (const c of claims)
          for (const m of c.matchAll(/\b([A-Z]) is ([A-Z])’s ([a-z-]+(?: [a-z-]+)?)(?=[;,. ]|$)/g)) {
            if (!r.named.includes(m[1] as string) || !r.named.includes(m[2] as string)) continue;
            if (/not /.test(c.slice(0, m.index ?? 0).slice(-5))) continue;
            const set = relationsOf(r.sts, r.named, m[1] as string, m[2] as string);
            const word = (m[3] as string).replace(/ (the|but|and|not|too)$/, '');
            if (set.size !== 1 || !set.has(word)) problems.push(`claim “${m[0]}” vs ${[...set].join(' | ')}: ${where}`);
          }
      }
      expect(problems.slice(0, 12)).toEqual([]);
    }, 120_000);
  }

  it('reaches every branch the generators can take', () => {
    const all = templates.flatMap((t) => seeds.slice(0, 200).map((s) => ({ id: t.id, q: buildQuestion(t, s).question as McqQuestion })));
    const n = (test: (id: string, q: McqQuestion) => boolean) => all.filter(({ id, q }) => test(id, q)).length;
    const text = (q: McqQuestion) => q.prompt.text;
    // the relations added for the chapter
    expect(n((_, q) => /^great-/i.test(textOf(q)))).toBeGreaterThan(150);
    expect(n((id, q) => id === 'Q18.chain-uncle-by-marriage' && / (uncle|aunt)$/i.test(textOf(q)))).toBe(200);
    expect(n((id, q) => id === 'Q18.relation-word-meaning' && /great-/i.test(`${text(q)} ${textOf(q)}`))).toBeGreaterThan(5);
    // “Cannot be determined” is both the answer and a wrong option
    const left = (want: boolean) => n((id, q) => id === 'Q18.relation-left-open' && (textOf(q) === 'Cannot be determined') === want);
    expect(left(true)).toBeGreaterThan(60);
    expect(left(false)).toBeGreaterThan(40);
    // photograph forms: plain, “only”, a relative of the person pictured, both sexes of speaker and subject
    expect(n((_, q) => /only (son|daughter)/.test(text(q)) && /photograph/.test(text(q)))).toBeGreaterThan(300);
    expect(n((_, q) => /“This (man|woman)’s /.test(text(q)))).toBeGreaterThan(200);
    expect(n((_, q) => /is a man\. Pointing to a photograph of a woman/.test(text(q)))).toBeGreaterThan(50);
    expect(n((_, q) => /is a woman\. Pointing to a photograph of a man/.test(text(q)))).toBeGreaterThan(50);
    // the phrase forms
    expect(n((id, q) => id.startsWith('Q18.possessive') && /^[A-Z] is the /.test(text(q)))).toBeGreaterThan(50);
    expect(n((id, q) => id.startsWith('Q18.possessive') && /^[A-Z] is [A-Z]’s /.test(text(q)))).toBeGreaterThan(50);
    // both counts, and codes with four and with more symbols
    expect(n((id, q) => id === 'Q18.count-male-or-female' && /male\?$/.test(text(q)) && !/female\?$/.test(text(q)))).toBeGreaterThan(50);
    expect(n((id, q) => id === 'Q18.count-male-or-female' && /female\?$/.test(text(q)))).toBeGreaterThan(50);
    expect(n((id, q) => id === 'Q18.code-four-links' && (q.prompt.tables?.[0]?.rows.length ?? 0) > 4)).toBeGreaterThan(50);
    // a photograph never hides “or the speaker’s own parent”
    expect(n((_, q) => /“This woman’s (father|mother|brother|sister) is (the [a-z]+ of )?my mother’s (father|mother|brother|sister)\.”/.test(text(q)))).toBe(0);
  }, 120_000);
});
