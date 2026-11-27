/**
 * Examiner probe for Q11. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain listing and arithmetic written here, for seeds 1000 to 1300 of
 * every template. Each test also records which branch every seed took (operation, what is asked,
 * which rule, which form) and fails if a branch the template can take never appears. Where a wrong
 * option's named slip can be recomputed, the probe checks that the option is exactly that slip.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q11';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

const num = (s: string | undefined): number => {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
};
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => {
  const id = q.errors.find((e) => e.key === true)?.value;
  return q.options.find((o) => o.id === id)?.text ?? '';
};
/** The option shown for the slip whose mistake matches, or undefined when that slip is not shown. */
const slip = (q: McqQuestion, mistake: RegExp) => {
  const id = q.errors.find((e) => mistake.test(e.mistake))?.value;
  return id === undefined ? undefined : q.options.find((o) => o.id === id)?.text;
};
const said = (q: McqQuestion) => [q.prompt.text, ...q.conventions].join(' ');
const minus = (n: number) => (n < 0 ? `−${-n}` : String(n));

/** Elements of '{1, 3, 5}' or '∅'. */
function elems(s: string): string[] {
  if (s.trim() === '∅') return [];
  const m = /^\{([^{}]*)\}$/.exec(s.trim());
  if (!m) throw new Error(`not a set: ${s}`);
  return (m[1] ?? '').split(',').map((x) => x.trim()).filter((x) => x !== '');
}
const sameElems = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
/** Every 'X = {…}' in a text. */
function namedSets(text: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const m of text.matchAll(/\b([A-Z]) = (\{[^{}()]*\}|∅)/g)) if (!(m[1]! in out)) out[m[1]!] = elems(m[2]!);
  return out;
}
/** Pairs of a printed relation such as '{(1, a), (2, b)}'. */
const pairs = (s: string): [string, string][] => [...s.matchAll(/\(([^(),\s]+), ([^(),\s]+)\)/g)].map((m) => [m[1]!, m[2]!]);
/** The relation printed as 'R = {…}' (or another name). */
function relation(text: string, name: string): [string, string][] {
  const m = new RegExp(`\\b${name} = (\\{(?:\\([^()]*\\)(?:, )?)*\\})`).exec(text);
  if (!m) throw new Error(`no ${name} in ${text}`);
  return pairs(m[1]!);
}
const tableValue = (q: McqQuestion, label: string) => num(q.prompt.tables?.[0]?.rows.find((r) => r[0] === label)?.[1]);

/** Coefficients [x², x, 1] of a printed polynomial such as '25x² + 90x + 88', '4x² + 7' or '9x + 13'. */
function poly(s: string): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  const t = s.replace(/\s+/g, '');
  const terms = t.match(/[+−]?[^+−]+/g) ?? [];
  if (terms.join('') !== t) throw new Error(`not a polynomial: ${s}`);
  for (const term of terms) {
    const sign = term.startsWith('−') ? -1 : 1;
    const body = term.replace(/^[+−]/, '');
    const m = /^(\d*)(x²|x)?$/.exec(body);
    if (!m) throw new Error(`not a polynomial: ${s}`);
    const c = m[1] === '' ? 1 : Number(m[1]);
    out[m[2] === 'x²' ? 0 : m[2] === 'x' ? 1 : 2] += sign * c;
  }
  return out;
}
const at = (p: [number, number, number], x: number) => p[0] * x * x + p[1] * x + p[2];

// ---------------------------------------------------------------- relation descriptions

interface Props {
  r: boolean;
  s: boolean;
  t: boolean;
}
function describeProps(p: Props): string {
  const names: [keyof Props, string][] = [['r', 'reflexive'], ['s', 'symmetric'], ['t', 'transitive']];
  const yes = names.filter(([k]) => p[k]).map(([, w]) => w);
  const no = names.filter(([k]) => !p[k]).map(([, w]) => w);
  if (no.length === 0) return 'An equivalence relation: reflexive, symmetric and transitive';
  if (yes.length === 0) return 'Neither reflexive, symmetric nor transitive';
  const head = yes.length === 1 ? yes[0]! : `${yes[0]} and ${yes[1]}`;
  const cap = head.charAt(0).toUpperCase() + head.slice(1);
  return no.length === 1 ? `${cap}, but not ${no[0]}` : `${cap}, but neither ${no[0]} nor ${no[1]}`;
}
function propsOn(xs: (string | number)[], rel: (x: string | number, y: string | number) => boolean): Props {
  const r = xs.every((x) => rel(x, x));
  const s = xs.every((x) => xs.every((y) => !rel(x, y) || rel(y, x)));
  const t = xs.every((x) => xs.every((y) => !rel(x, y) || xs.every((z) => !rel(y, z) || rel(x, z))));
  return { r, s, t };
}

// ---------------------------------------------------------------- generic checks

describe('Q11 probe: every template', () => {
  it('states the composition convention wherever ∘ is used, and no question has a diagram', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 60)) {
        const q = build(t.id, seed);
        const all = [q.prompt.text, ...q.options.map((o) => o.text)].join(' ');
        if (/∘/.test(all)) expect(q.conventions, `${t.id} ${seed}`).toContain('(f∘g)(x) means f(g(x)): apply g first, then f.');
        expect(JSON.stringify(q.prompt), `${t.id} ${seed}`).not.toMatch(/<svg|diagram/i);
        expect(q.errors.some((e) => e.key === true), `${t.id} ${seed}`).toBe(true);
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        if (q.prompt.tables?.[0]?.rows.some((r) => r[0] === 'n(A ∩ B)')) {
          expect(q.conventions.join(' '), `${t.id} ${seed}`).toMatch(/including anyone who is also in the third group/);
        }
      }
    }
  });
});

// ---------------------------------------------------------------- c1 sets

describe('Q11 probe: sets', () => {
  it('set-operation: the listed set matches the operation, every operation appears', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.set-operation', seed);
      const s = namedSets(q.prompt.text);
      const [U, A, B] = [s.U!, s.A!, s.B!];
      const op = /Which set is (.+)\?$/.exec(q.prompt.text)![1]!;
      seen.add(op);
      const keep: Record<string, (a: boolean, b: boolean) => boolean> = {
        'A ∪ B': (a, b) => a || b,
        'A ∩ B': (a, b) => a && b,
        'A − B': (a, b) => a && !b,
        'B − A': (a, b) => b && !a,
        'A′': (a) => !a,
        'A Δ B': (a, b) => a !== b,
      };
      const want = U.filter((x) => keep[op]!(A.includes(x), B.includes(x)));
      expect(sameElems(elems(answerText(q)), want), `seed ${seed}`).toBe(true);
      if (op === 'A Δ B') expect(q.conventions.join(' ')).toMatch(/A Δ B is the set of elements in exactly one of A and B/);
      if (op === 'A ∩ B') expect(sameElems(elems(keyText(q)), U.filter((x) => A.includes(x) || B.includes(x)))).toBe(true);
    }
    expect([...seen].sort()).toEqual(['A ∩ B', 'A ∪ B', 'A − B', 'A Δ B', 'A′', 'B − A'].sort());
  });

  it('set-terms: the answer is the matching term or definition, the empty set counted as a proper subset', () => {
    const DEF: Record<string, RegExp> = {
      'Empty set': /no elements at all/,
      'Singleton set': /exactly one element/,
      'Finite set': /count coming to an end/,
      'Infinite set': /count never ends/,
      'Equal sets': /exactly the same elements/,
      'Equivalent sets': /same number of elements/,
      Subset: /each of whose elements is also/,
      'Proper subset': /not equal to that set; the empty set is one/,
      'Universal set': /every element under discussion/,
      'Power set': /all the subsets of a given set/,
      'Disjoint sets': /no element in common/,
    };
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.set-terms', seed);
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1];
      if (quoted !== undefined && quoted in DEF) {
        seen.add(`term:${quoted}`);
        expect(DEF[quoted]!.test(answerText(q)), `seed ${seed}`).toBe(true);
      } else {
        const term = answerText(q);
        seen.add(`def:${term}`);
        expect(DEF[term]?.test(q.prompt.text), `seed ${seed}`).toBe(true);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(20);
  });

  it('set-laws: the answer holds on all eight Venn regions and no other option does, every law appears', () => {
    const value = (expr: string, A: boolean, B: boolean, C: boolean): boolean => {
      const tokens = expr.replace(/\s+/g, '').split('');
      let i = 0;
      const atom = (): boolean => {
        const t = tokens[i++];
        let v: boolean;
        if (t === '(') {
          v = bin();
          i++;
        } else v = t === 'A' ? A : t === 'B' ? B : t === 'C' ? C : t === 'U';
        while (tokens[i] === '′') {
          i++;
          v = !v;
        }
        return v;
      };
      const bin = (): boolean => {
        let v = atom();
        while (tokens[i] === '∪' || tokens[i] === '∩' || tokens[i] === '−') {
          const op = tokens[i++];
          const w = atom();
          v = op === '∪' ? v || w : op === '∩' ? v && w : v && !w;
        }
        return v;
      };
      return bin();
    };
    const regions = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [(k & 1) > 0, (k & 2) > 0, (k & 4) > 0] as const);
    const same = (x: string, y: string) => regions.every(([a, b, c]) => value(x, a, b, c) === value(y, a, b, c));
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.set-laws', seed);
      const expr = /“([^”]+)”/.exec(q.prompt.text)![1]!;
      seen.add(expr);
      const hits = q.options.filter((o) => same(o.text, expr));
      expect(hits.map((o) => o.id), `seed ${seed}: ${expr}`).toEqual([q.answer]);
    }
    expect(seen.size).toBe(10);
  });

  it('power-set-count: 2^n subsets, 2^n − 1 proper (∅ included), 2^n − 2 non-empty proper', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.power-set-count', seed);
      const n = namedSets(q.prompt.text).A!.length;
      const t = q.prompt.text;
      const ask = /non-empty proper subsets/.test(t) ? 'non-empty' : /proper subsets/.test(t) ? 'proper' : /power set/.test(t) ? 'power' : 'subsets';
      seen.add(`${ask}:${n}`);
      const want = { 'non-empty': 2 ** n - 2, proper: 2 ** n - 1, power: 2 ** n, subsets: 2 ** n }[ask];
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
      if (ask === 'proper' || ask === 'non-empty') {
        expect(q.conventions).toContain('The empty set is a proper subset of A; only A itself is not.');
      }
      if (ask === 'proper') {
        expect(num(keyText(q))).toBe(2 ** n);
        const noEmpty = slip(q, /^Also left out the empty set\.$/);
        if (noEmpty !== undefined) expect(num(noEmpty)).toBe(2 ** n - 2);
      } else if (ask === 'non-empty') {
        expect(num(keyText(q))).toBe(2 ** n - 1);
      } else {
        expect(num(keyText(q))).toBe(2 * n);
        const noEmpty = slip(q, /^Left out the empty set\.$/);
        if (noEmpty !== undefined) expect(num(noEmpty)).toBe(2 ** n - 1);
      }
    }
    for (const ask of ['proper', 'non-empty', 'power', 'subsets']) for (const n of [3, 4, 5, 6, 7]) expect(seen.has(`${ask}:${n}`), `${ask}:${n}`).toBe(true);
  });

  it('subsets-with-condition: counted by listing every subset, every condition appears', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.subsets-with-condition', seed);
      const t = q.prompt.text;
      const A = namedSets(t).A!;
      let keep: (s: string[]) => boolean;
      let m: RegExpExecArray | null;
      if ((m = /contain both (\S+) and (\S+)\?/.exec(t))) {
        const [x, y] = [m[1]!, m[2]!];
        keep = (s) => s.includes(x) && s.includes(y);
        seen.add('both');
      } else if ((m = /do not contain the element (\S+)\?/.exec(t))) {
        const x = m[1]!;
        keep = (s) => !s.includes(x);
        seen.add('without');
      } else if ((m = /contain the element (\S+)\?/.exec(t))) {
        const x = m[1]!;
        keep = (s) => s.includes(x);
        seen.add('with');
      } else {
        expect(t).toMatch(/neither empty nor equal to A/);
        keep = (s) => s.length > 0 && s.length < A.length;
        seen.add('neither');
      }
      let c = 0;
      for (let mask = 0; mask < 1 << A.length; mask++) if (keep(A.filter((_, i) => (mask >> i) & 1))) c++;
      expect(num(answerText(q)), `seed ${seed}`).toBe(c);
    }
    expect(seen.size).toBe(4);
  });

  it('subsets-by-size: counted by listing every subset, every size condition appears', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.subsets-by-size', seed);
      const A = namedSets(q.prompt.text).A!;
      const ask = /at (most|least) two|exactly two/.exec(q.prompt.text)![0];
      seen.add(ask);
      const keep = (k: number) => (ask === 'at most two' ? k <= 2 : ask === 'at least two' ? k >= 2 : k === 2);
      let c = 0;
      for (let mask = 0; mask < 1 << A.length; mask++) if (keep(A.filter((_, i) => (mask >> i) & 1).length)) c++;
      expect(num(answerText(q)), `seed ${seed}`).toBe(c);
      const n = A.length;
      const twice = slip(q, /each (two-element subset|pair) twice/);
      if (twice !== undefined) expect(num(twice)).toBe(ask === 'exactly two' ? n * (n - 1) : 1 + n + n * (n - 1));
    }
    expect(seen.size).toBe(3);
  });
});

// ---------------------------------------------------------------- c2 and c3 counting groups

describe('Q11 probe: counting groups', () => {
  it('two-set-count: regions from the figures, every question appears, the key slip is exact', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.two-set-count', seed);
      const m = /Of them, (\d+) .+?, (\d+) .+? and (\d+) do both\. (.+)$/.exec(q.prompt.text)!;
      const [a, b, both] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const ask = m[4]!;
      const kind = /or both\)/.test(ask) ? 'union' : /exactly one/.test(ask) ? 'exactly' : 'only';
      seen.add(kind);
      const want = kind === 'union' ? a + b - both : kind === 'exactly' ? a + b - 2 * both : a - both;
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
      expect(num(keyText(q))).toBe(kind === 'union' ? a + b : kind === 'exactly' ? a + b - both : a);
    }
    expect(seen.size).toBe(3);
  });

  it('two-set-neither: from the table, both branches appear', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.two-set-neither', seed);
      const rows = q.prompt.tables![0]!.rows;
      const N = tableValue(q, 'People surveyed');
      const [a, b] = rows.filter((r) => r[0]!.startsWith('Who ') && !/^Who do (both|neither)$/.test(r[0]!)).map((r) => num(r[1]));
      const both = tableValue(q, 'Who do both');
      const neither = tableValue(q, 'Who do neither');
      if (Number.isFinite(both)) {
        seen.add('neither');
        expect(num(answerText(q)), `seed ${seed}`).toBe(N - (a! + b! - both));
        expect(num(keyText(q))).toBe(N - a! - b!);
      } else {
        seen.add('both');
        expect(num(answerText(q)), `seed ${seed}`).toBe(a! + b! - (N - neither));
        expect(num(keyText(q))).toBe(a! + b! - N);
      }
    }
    expect(seen.size).toBe(2);
  });

  it('two-set-percent: whole people, and the key slip forgets those in neither', () => {
    for (const seed of SEEDS) {
      const q = build('Q11.two-set-percent', seed);
      const m = /surveys ([\d,]+) .+?: (\d+)% .+?, (\d+)% .+? and (\d+)% do neither/.exec(q.prompt.text)!;
      const N = num(m[1]);
      const [x, y, z] = [Number(m[2]), Number(m[3]), Number(m[4])];
      const both = ((x + y - (100 - z)) * N) / 100;
      expect(Number.isInteger(both)).toBe(true);
      expect(num(answerText(q)), `seed ${seed}`).toBe(both);
      expect(num(keyText(q))).toBe(((x + y - 100) * N) / 100);
    }
  });

  /** The eight regions of a three-group table, each one worked out separately. */
  function regions(q: McqQuestion) {
    const g = (l: string) => tableValue(q, l);
    const [A, B, C, AB, BC, CA, ABC] = ['n(A)', 'n(B)', 'n(C)', 'n(A ∩ B)', 'n(B ∩ C)', 'n(C ∩ A)', 'n(A ∩ B ∩ C)'].map(g) as number[];
    const ab = AB! - ABC!;
    const bc = BC! - ABC!;
    const ca = CA! - ABC!;
    const a = A! - ab - ca - ABC!;
    const b = B! - ab - bc - ABC!;
    const c = C! - bc - ca - ABC!;
    for (const v of [a, b, c, ab, bc, ca, ABC!]) expect(v).toBeGreaterThan(0);
    return { a, b, c, ab, bc, ca, abc: ABC!, N: g('People surveyed') };
  }

  it('three-set-union, three-set-exactly, three-set-none, three-set-only-one: region by region', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      let q = build('Q11.three-set-union', seed);
      let r = regions(q);
      const union = r.a + r.b + r.c + r.ab + r.bc + r.ca + r.abc;
      expect(num(answerText(q)), `union ${seed}`).toBe(union);
      expect(num(keyText(q))).toBe(union - r.abc);

      q = build('Q11.three-set-exactly', seed);
      r = regions(q);
      const two = /exactly two/.test(q.prompt.text);
      seen.add(two ? 'exactly-two' : 'exactly-one');
      expect(num(answerText(q)), `exactly ${seed}`).toBe(two ? r.ab + r.bc + r.ca : r.a + r.b + r.c);

      q = build('Q11.three-set-none', seed);
      r = regions(q);
      const none = r.N - (r.a + r.b + r.c + r.ab + r.bc + r.ca + r.abc);
      expect(none).toBeGreaterThan(0);
      expect(num(answerText(q)), `none ${seed}`).toBe(none);
      expect(num(keyText(q))).toBe(none + r.abc);

      q = build('Q11.three-set-only-one', seed);
      r = regions(q);
      const L = /in ([ABC]) only/.exec(q.prompt.text)![1]!;
      seen.add(`only-${L}`);
      expect(num(answerText(q)), `only ${seed}`).toBe({ A: r.a, B: r.b, C: r.c }[L]);
      expect(num(keyText(q))).toBe({ A: r.a, B: r.b, C: r.c }[L]! - r.abc);
    }
    expect([...seen].sort()).toEqual(['exactly-one', 'exactly-two', 'only-A', 'only-B', 'only-C']);
  });
});

// ---------------------------------------------------------------- c5 product sets and relations

describe('Q11 probe: product sets and counting relations', () => {
  it('ordered-pair: only the answer has its first entry from the first set and its second from the second', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.ordered-pair', seed);
      const s = namedSets(q.prompt.text);
      const [, p1, p2] = /element of ([AB]) × ([AB])\?/.exec(q.prompt.text)!;
      seen.add(`${p1}×${p2}`);
      const ok = q.options.filter((o) => {
        const [x, y] = pairs(o.text)[0]!;
        return s[p1!]!.includes(x) && s[p2!]!.includes(y);
      });
      expect(ok.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
    }
    expect(seen.size).toBe(2);
  });

  it('relation-count: mn pairs, 2^(mn) relations, the empty relation included', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.relation-count', seed);
      const s = namedSets(q.prompt.text);
      const m = s.A!.length;
      const t = q.prompt.text;
      if (/on A, that is/.test(t)) {
        seen.add('on-a');
        expect(num(answerText(q))).toBe(2 ** (m * m));
        const empty = slip(q, /Left out the empty relation/);
        if (empty !== undefined) expect(num(empty)).toBe(2 ** (m * m) - 1);
      } else if (/How many elements does A × B have/.test(t)) {
        seen.add('pairs');
        expect(num(answerText(q))).toBe(m * s.B!.length);
      } else {
        seen.add('relations');
        expect(num(answerText(q))).toBe(2 ** (m * s.B!.length));
        expect(num(keyText(q))).toBe(m * s.B!.length);
      }
    }
    expect(seen.size).toBe(3);
  });

  it('product-of-overlaps: by listing the pairs, both branches appear', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.product-of-overlaps', seed);
      const s = namedSets(q.prompt.text);
      const prod = (X: string[], Y: string[]) => X.flatMap((x) => Y.map((y) => `${x},${y}`));
      let want: number;
      if (/\(A × B\) ∩ \(B × A\)/.test(q.prompt.text)) {
        seen.add('cap');
        const ba = new Set(prod(s.B!, s.A!));
        want = prod(s.A!, s.B!).filter((p) => ba.has(p)).length;
      } else {
        seen.add('union');
        want = new Set([...prod(s.A!, s.B!), ...prod(s.A!, s.C!)]).size;
        expect(num(keyText(q))).toBe(s.A!.length * (s.B!.length + s.C!.length));
      }
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
    }
    expect(seen.size).toBe(2);
  });

  it('relations-with-condition: by listing every subset of A × B, every condition appears', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.relations-with-condition', seed);
      const s = namedSets(q.prompt.text);
      const all = s.A!.flatMap((x) => s.B!.map((y) => `${x},${y}`));
      const t = q.prompt.text;
      const p = pairs(t.slice(t.indexOf('How many')))[0];
      const at = p ? all.indexOf(`${p[0]},${p[1]}`) : -1;
      const kind = /do not contain/.test(t) ? 'without' : /contain the pair/.test(t) ? 'with' : 'non-empty';
      seen.add(kind);
      if (kind !== 'non-empty') expect(at).toBeGreaterThanOrEqual(0);
      let c = 0;
      for (let mask = 0; mask < 1 << all.length; mask++) {
        const has = at >= 0 && ((mask >> at) & 1) === 1;
        if (kind === 'without' ? !has : kind === 'with' ? has : mask !== 0) c++;
      }
      expect(num(answerText(q)), `seed ${seed}`).toBe(c);
    }
    expect(seen.size).toBe(3);
  });
});

// ---------------------------------------------------------------- c6 kinds of relation

describe('Q11 probe: kinds of relation', () => {
  it('relation-terms: the answer matches its definition', () => {
    const DEF: Record<string, RegExp> = {
      'Reflexive relation': /contains \(a, a\) for every element/,
      'Symmetric relation': /contains \(b, a\) whenever/,
      'Transitive relation': /contains \(a, c\) whenever/,
      'Equivalence relation': /is reflexive, symmetric and transitive/,
      'Identity relation': /with itself and with nothing else/,
      'Universal relation': /the whole of A × A/,
      'Empty relation': /no ordered pair at all/,
      'Inverse relation': /reversing every ordered pair/,
      'Cartesian product': /all ordered pairs whose first entry/,
      'Relation from A to B': /Any subset of the Cartesian product/,
    };
    for (const seed of SEEDS) {
      const q = build('Q11.relation-terms', seed);
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1];
      if (quoted !== undefined && quoted in DEF) expect(DEF[quoted]!.test(answerText(q)), `seed ${seed}`).toBe(true);
      else expect(DEF[answerText(q)]?.test(q.prompt.text), `seed ${seed}`).toBe(true);
    }
  });

  it('relation-properties: worked out from the listed pairs; the key slip misjudges transitivity', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.relation-properties', seed);
      const A = namedSets(q.prompt.text).A!;
      const R = relation(q.prompt.text, 'R');
      const has = (x: string | number, y: string | number) => R.some(([p, r]) => p === String(x) && r === String(y));
      const p = propsOn(A, has);
      seen.add(describeProps(p));
      expect(answerText(q), `seed ${seed}`).toBe(describeProps(p));
      expect(keyText(q)).toBe(describeProps({ ...p, t: !p.t }));
      // Each wrong option flips exactly one property, as its mistake says.
      for (const e of q.errors) {
        const shown = q.options.find((o) => o.id === e.value)!.text;
        const k = /reflexive/.test(e.mistake) ? 'r' : /symmetric/.test(e.mistake) ? 's' : 't';
        expect(shown, e.mistake).toBe(describeProps({ ...p, [k]: !p[k] }));
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });

  it('relation-by-rule: every rule checked over a wide run of numbers, with the stated cases confirmed', () => {
    const RULES: [RegExp, (k: number) => (x: number, y: number) => boolean, string][] = [
      [/^x − y is divisible by (\d+)$/, (k) => (x, y) => (x - y) % k === 0, 'An equivalence relation: reflexive, symmetric and transitive'],
      [/^x ≤ y$/, () => (x, y) => x <= y, 'Reflexive and transitive, but not symmetric'],
      [/^x < y$/, () => (x, y) => x < y, 'Transitive, but neither reflexive nor symmetric'],
      [/^x \+ y is even$/, () => (x, y) => Math.abs(x + y) % 2 === 0, 'An equivalence relation: reflexive, symmetric and transitive'],
      [/^x \+ y is odd$/, () => (x, y) => Math.abs(x + y) % 2 === 1, 'Symmetric, but neither reflexive nor transitive'],
      [/^the difference between x and y is at most (\d+)$/, (k) => (x, y) => Math.abs(x - y) <= k, 'Reflexive and symmetric, but not transitive'],
      [/^x ≠ y$/, () => (x, y) => x !== y, 'Symmetric, but neither reflexive nor transitive'],
      [/^x divides y$/, () => (x, y) => y % x === 0, 'Reflexive and transitive, but not symmetric'],
      [/^xy > 0$/, () => (x, y) => x * y > 0, 'An equivalence relation: reflexive, symmetric and transitive'],
      [/^xy ≥ 0$/, () => (x, y) => x * y >= 0, 'Reflexive and symmetric, but not transitive'],
      [/^x \+ y = (\d+)$/, (k) => (x, y) => x + y === k, 'Symmetric, but neither reflexive nor transitive'],
      [/^x = 2y$/, () => (x, y) => x === 2 * y, 'Neither reflexive, symmetric nor transitive'],
      [/^x² = y²$/, () => (x, y) => x * x === y * y, 'An equivalence relation: reflexive, symmetric and transitive'],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.relation-by-rule', seed);
      const m = /set of all (integers|natural numbers|non-zero integers) defined by x R y if (.+)\. Which/.exec(q.prompt.text)!;
      const domain = m[1]!;
      const rule = m[2]!;
      const i = RULES.findIndex(([re]) => re.test(rule));
      expect(i, rule).toBeGreaterThanOrEqual(0);
      const [re, make, truth] = RULES[i]!;
      seen.add(re.source);
      const k = Number(re.exec(rule)![1] ?? 0);
      const xs =
        domain === 'natural numbers'
          ? Array.from({ length: 40 }, (_, j) => j + 1)
          : Array.from({ length: 41 }, (_, j) => j - 20).filter((x) => domain === 'integers' || x !== 0);
      if (/xy > 0/.test(rule)) expect(domain).toBe('non-zero integers');
      if (/x \+ y = |x = 2y|divides/.test(rule)) expect(domain).toBe('natural numbers');
      const rel = make(k);
      const p = propsOn(xs, (x, y) => rel(Number(x), Number(y)));
      expect(describeProps(p), rule).toBe(truth);
      expect(answerText(q), `seed ${seed}: ${rule}`).toBe(truth);
      // The key slip is the first property that fails, checking transitive first; transitive when none fails.
      const keyProp: keyof Props = !p.t ? 't' : !p.s ? 's' : !p.r ? 'r' : 't';
      expect(keyText(q), `seed ${seed}: ${rule}`).toBe(describeProps({ ...p, [keyProp]: !p[keyProp] }));
      // The case printed against a failing property really fails.
      for (const w of q.working) {
        const c = /^(−?\d+) R (−?\d+) and (−?\d+) R (−?\d+) hold but (−?\d+) R (−?\d+) does not/.exec(w.text);
        if (c) {
          const n = (s: string) => Number(s.replace('−', '-'));
          expect(rel(n(c[1]!), n(c[2]!)) && rel(n(c[3]!), n(c[4]!)) && !rel(n(c[5]!), n(c[6]!)), w.text).toBe(true);
        }
      }
    }
    expect(seen.size).toBe(RULES.length);
  });

  it('equivalence-classes: the class and the pair count by listing, the (x, x) pairs counted', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.equivalence-classes', seed);
      const A = namedSets(q.prompt.text).A!.map(Number);
      const k = Number(/divisible by (\d+)\. R is/.exec(q.prompt.text)![1]);
      const rel = (x: number, y: number) => (x - y) % k === 0;
      const e = /class \[(\d+)\]/.exec(q.prompt.text)?.[1];
      if (e !== undefined) {
        seen.add('class');
        expect(sameElems(elems(answerText(q)), A.filter((x) => rel(x, Number(e))).map(String)), `seed ${seed}`).toBe(true);
      } else {
        seen.add('pairs');
        let c = 0;
        let off = 0;
        for (const x of A) for (const y of A) if (rel(x, y)) (c++, x !== y && off++);
        expect(num(answerText(q)), `seed ${seed}`).toBe(c);
        expect(num(keyText(q))).toBe(off);
        expect(q.conventions.join(' ')).toMatch(/A pair \(x, x\) counts as an ordered pair of R/);
      }
    }
    expect(seen.size).toBe(2);
  });
});

// ---------------------------------------------------------------- c7 functions

describe('Q11 probe: functions, domain and range', () => {
  it('which-is-function: only the answer gives every element of A one image in B, and each slip is what it says', () => {
    for (const seed of SEEDS) {
      const q = build('Q11.which-is-function', seed);
      const s = namedSets(q.prompt.text);
      const isF = (R: [string, string][]) => s.A!.every((a) => R.filter(([x]) => x === a).length === 1) && R.every(([x, y]) => s.A!.includes(x) && s.B!.includes(y));
      expect(q.options.filter((o) => isF(pairs(o.text))).map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      for (const e of q.errors) {
        const R = pairs(q.options.find((o) => o.id === e.value)!.text);
        let m: RegExpExecArray | null;
        if ((m = /^Allowed (\d+) two images\.$/.exec(e.mistake))) expect(R.filter(([x]) => x === m![1]).length).toBe(2);
        else if ((m = /^Missed that (\d+) has no image\.$/.exec(e.mistake))) expect(R.some(([x]) => x === m![1])).toBe(false);
        else if ((m = /^Missed that (\w) is not in B\.$/.exec(e.mistake))) expect(R.some(([, y]) => y === m![1]) && !s.B!.includes(m[1]!)).toBe(true);
        else expect(R.every(([x]) => s.B!.includes(x))).toBe(true);
      }
    }
  });

  it('domain-range: first entries and second entries, both asks appear', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.domain-range', seed);
      const R = relation(q.prompt.text, 'R');
      const range = /range of R\?/.test(q.prompt.text);
      seen.add(range ? 'range' : 'domain');
      expect(sameElems(elems(answerText(q)), [...new Set(R.map((p) => (range ? p[1] : p[0])))]), `seed ${seed}`).toBe(true);
      expect(sameElems(elems(keyText(q)), [...new Set(R.map((p) => (range ? p[0] : p[1])))])).toBe(true);
    }
    expect(seen.size).toBe(2);
  });

  it('function-count: n(B)^n(A), the key slip is n(A)^n(B)', () => {
    for (const seed of SEEDS) {
      const q = build('Q11.function-count', seed);
      const s = namedSets(q.prompt.text);
      const [m, n] = [s.A!.length, s.B!.length];
      expect(num(answerText(q)), `seed ${seed}`).toBe(n ** m);
      expect(num(keyText(q))).toBe(m ** n);
    }
  });

  it('one-one-onto: from the listed images; every kind appears and each slip names what it changed', () => {
    const seen = new Set<string>();
    const text = (inj: boolean, sur: boolean) =>
      inj && sur ? 'One-one and onto (a bijection)' : inj ? 'One-one but not onto' : sur ? 'Onto but not one-one' : 'Neither one-one nor onto';
    for (const seed of SEEDS) {
      const q = build('Q11.one-one-onto', seed);
      const s = namedSets(q.prompt.text);
      const f = relation(q.prompt.text, 'f');
      const images = s.A!.map((a) => f.find(([x]) => x === a)![1]);
      const inj = new Set(images).size === images.length;
      const sur = s.B!.every((b) => images.includes(b));
      seen.add(text(inj, sur));
      expect(answerText(q), `seed ${seed}`).toBe(text(inj, sur));
      for (const e of q.errors) {
        const shown = q.options.find((o) => o.id === e.value)!.text;
        const both = e.mistake === 'Confused one-one with onto.' ? text(sur, inj) : undefined;
        if (both !== undefined) {
          expect(inj, `seed ${seed}: confusing needs them to differ`).not.toBe(sur);
          expect(shown).toBe(both);
        } else if (/neither one-one nor onto, although it is both/.test(e.mistake)) expect(shown).toBe(text(false, false));
        else if (/both one-one and onto, although it is neither/.test(e.mistake)) expect(shown).toBe(text(true, true));
        else if (/one-one/.test(e.mistake)) expect(shown).toBe(text(!inj, sur));
        else expect(shown).toBe(text(inj, !sur));
      }
    }
    expect(seen.size).toBe(4);
  });

  it('one-one-onto-count: falling choices, bijections m!, onto only into two elements', () => {
    const seen = new Set<string>();
    const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
    for (const seed of SEEDS) {
      const q = build('Q11.one-one-onto-count', seed);
      const s = namedSets(q.prompt.text);
      const [m, n] = [s.A!.length, s.B!.length];
      const t = q.prompt.text;
      let want: number;
      if (/one-one and onto/.test(t)) {
        seen.add('bijection');
        expect(n).toBe(m);
        want = fact(m);
      } else if (/one-one functions/.test(t)) {
        seen.add('one-one');
        want = fact(n) / fact(n - m);
      } else {
        seen.add('onto');
        expect(n).toBe(2);
        want = 2 ** m - 2;
      }
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
      expect(num(keyText(q))).toBe(n ** m);
    }
    expect(seen.size).toBe(3);
  });

  it('real-domain: every form, written in words, recomputed from the formula', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.real-domain', seed);
      const [, fx, word] = /f\(x\) = (.+)\. What is its (domain|range)\?/.exec(q.prompt.text)!;
      let m: RegExpExecArray | null;
      let want: string;
      if ((m = /^1\/\(x − (\d+)\)$/.exec(fx!))) {
        seen.add('reciprocal');
        want = `All real x except ${m[1]}`;
      } else if ((m = /^1\/\(\(x − (\d+)\)\(x \+ (\d+)\)\)$/.exec(fx!))) {
        seen.add('two-factors');
        want = `All real x except ${m[1]} and ${minus(-Number(m[2]))}`;
      } else if ((m = /^1\/\(x² − (\d+)\)$/.exec(fx!))) {
        seen.add('squares');
        const r = Math.sqrt(Number(m[1]));
        expect(Number.isInteger(r)).toBe(true);
        want = `All real x except ${r} and −${r}`;
      } else if ((m = /^√\(x − (\d+)\) \+ (\d+)$/.exec(fx!))) {
        seen.add('root-range');
        expect(word).toBe('range');
        want = `All real y with y ≥ ${m[2]}`;
      } else if ((m = /^√\(x − (\d+)\)$/.exec(fx!))) {
        seen.add('root');
        want = `All real x with x ≥ ${m[1]}`;
      } else if ((m = /^√\((\d+) − x\)$/.exec(fx!))) {
        seen.add('root-reversed');
        want = `All real x with x ≤ ${m[1]}`;
      } else throw new Error(`unknown form ${fx}`);
      expect(answerText(q), `seed ${seed}: ${fx}`).toBe(want);
      for (const e of q.errors) expect(e.why, `seed ${seed}`).not.toMatch(/\bp\b/);
    }
    expect(seen.size).toBe(6);
  });
});

// ---------------------------------------------------------------- c8 composition and inverse

describe('Q11 probe: composition and inverse', () => {
  const rules = (t: string) => ({
    f: poly(/f\(x\) = (.+?) and g\(x\)/.exec(t)![1]!),
    g: poly(/g\(x\) = (.+?)\. (?:What|Which|For)/.exec(t)![1]!),
  });

  it('composition-value: inside out, both orders and both shapes of g appear, the key slip is the wrong order', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.composition-value', seed);
      const { f, g } = rules(q.prompt.text);
      const m = /What is \((f|g)∘(f|g)\)\((\d+)\)\?/.exec(q.prompt.text)!;
      const [o, i, x] = [m[1] === 'f' ? f : g, m[2] === 'f' ? f : g, Number(m[3])];
      seen.add(`${m[1]}${m[2]}:${g[0] === 1 ? 'square' : 'linear'}`);
      expect(num(answerText(q)), `seed ${seed}`).toBe(at(o, at(i, x)));
      expect(num(keyText(q))).toBe(at(i, at(o, x)));
    }
    expect(seen.size).toBe(4);
  });

  it('composition-formula: the answer agrees with the composition at many points; each slip is exact', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.composition-formula', seed);
      const { f, g } = rules(q.prompt.text);
      const m = /Which expression is \((f|g)∘(f|g)\)\(x\)\?/.exec(q.prompt.text)!;
      const [o, i] = [m[1] === 'f' ? f : g, m[2] === 'f' ? f : g];
      const square = g[0] === 1;
      seen.add(`${m[1]}${m[2]}:${square ? 'square' : 'linear'}`);
      const ans = poly(answerText(q));
      for (const x of [-3, -1, 0, 2, 5]) expect(at(ans, x), `seed ${seed}`).toBe(at(o, at(i, x)));
      const key = poly(keyText(q));
      for (const x of [-2, 1, 4]) expect(at(key, x)).toBe(at(i, at(o, x)));
      // f(x) = ax + b and g(x) = x² + d: dropping the + b of f leaves a(x² + d) = ax² + ad.
      const dropped = slip(q, /^Dropped the \+ \d+\.$/);
      if (square && m[1] === 'f' && dropped !== undefined) expect(poly(dropped)).toEqual([f[1], 0, f[1] * g[2]]);
      const notMultiplied = slip(q, /^Did not multiply/);
      if (square && m[1] === 'f' && notMultiplied !== undefined) expect(poly(notMultiplied)).toEqual([f[1], 0, g[2] + f[2]]);
    }
    expect(seen.size).toBe(4);
  });

  it('composition-solve: the answer solves the printed equation; the key slip solves the other order', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.composition-solve', seed);
      const { f, g } = rules(q.prompt.text);
      const m = /For which x is \((f|g)∘(f|g)\)\(x\) = (\d+)\?/.exec(q.prompt.text)!;
      seen.add(m[1]!);
      const [o, i, K] = [m[1] === 'f' ? f : g, m[2] === 'f' ? f : g, Number(m[3])];
      expect(at(o, at(i, num(answerText(q)))), `seed ${seed}`).toBe(K);
      expect(at(i, at(o, num(keyText(q))))).toBe(K);
    }
    expect(seen.size).toBe(2);
  });

  it('inverse-value: f of the answer gives the printed value', () => {
    for (const seed of SEEDS) {
      const q = build('Q11.inverse-value', seed);
      const f = poly(/f\(x\) = (.+?) on the real numbers/.exec(q.prompt.text)![1]!);
      const k = Number(/f⁻¹\((\d+)\)\?/.exec(q.prompt.text)![1]);
      expect(at(f, num(answerText(q))), `seed ${seed}`).toBe(k);
      expect(num(keyText(q))).toBe((k + f[2]) / f[1]);
    }
  });

  it('inverse-formula: f(f⁻¹(x)) = x for the answer, both shapes of f appear', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('Q11.inverse-formula', seed);
      const fs = /f\(x\) = (.+?) on the real numbers/.exec(q.prompt.text)![1]!;
      const fm = /^\((\d+)x \+ (\d+)\)\/(\d+)$/.exec(fs) ?? /^(\d+)x \+ (\d+)()$/.exec(fs)!;
      seen.add(fm[3] === '' ? 'linear' : 'fraction');
      const [a, b, c] = [Number(fm[1]), Number(fm[2]), fm[3] === '' ? 1 : Number(fm[3])];
      const f = (x: number) => (a * x + b) / c;
      const am = /^\((\d*)x − (\d+)\)\/(\d+)$/.exec(answerText(q))!;
      const inv = (x: number) => ((am[1] === '' ? 1 : Number(am[1])) * x - Number(am[2])) / Number(am[3]);
      for (const x of [-4, 0, 1.5, 3, 10]) expect(Math.abs(f(inv(x)) - x), `seed ${seed}`).toBeLessThan(1e-9);
      expect(keyText(q)).toMatch(/^\d+\/\(/);
    }
    expect(seen.size).toBe(2);
  });

  it('every template was probed', () => {
    for (const t of templates) expect(probed.has(t.id), t.id).toBe(true);
  });
});
