import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q18';
import { Family, relationOf } from '@/generators/Q/Q18.family';
import { DEFINITION, sexSwap, sideSwap, termsConvention } from '@/generators/Q/Q18.shared';
import {
  definitionTerms,
  evalPhrase,
  expressionFacts,
  newCtx,
  relationSet,
  sexSet,
  statementFacts,
  type Basic,
  type Problem,
} from '@/generators/Q/Q18.solve';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q18.relation-word-meaning', 'easy', 'c1'],
  ['Q18.relation-turned-round', 'easy', 'c1'],
  ['Q18.relation-of-a-path', 'easy', 'c1'],
  ['Q18.chain-two-links', 'easy', 'c2'],
  ['Q18.possessive-two-steps', 'easy', 'c2'],
  ['Q18.photo-two-steps', 'easy', 'c3'],
  ['Q18.code-two-links', 'easy', 'c4'],
  ['Q18.code-which-expression-two', 'easy', 'c4'],
  ['Q18.in-law-two-links', 'easy', 'c5'],
  ['Q18.whose-sex-is-open', 'easy', 'c6'],
  ['Q18.chain-three-links', 'medium', 'c2'],
  ['Q18.possessive-three-steps', 'medium', 'c2'],
  ['Q18.photo-only-child', 'medium', 'c3'],
  ['Q18.photo-relative-of-pictured', 'medium', 'c3'],
  ['Q18.code-three-links', 'medium', 'c4'],
  ['Q18.code-which-expression-three', 'medium', 'c4'],
  ['Q18.in-law-three-links', 'medium', 'c5'],
  ['Q18.count-male-or-female', 'medium', 'c6'],
  ['Q18.puzzle-relation-five', 'medium', 'c7'],
  ['Q18.puzzle-married-couple', 'medium', 'c7'],
  ['Q18.chain-great-grandparent', 'medium', 'c2'],
  ['Q18.chain-uncle-by-marriage', 'medium', 'c5'],
  ['Q18.chain-four-links', 'complex', 'c2'],
  ['Q18.photo-three-steps', 'complex', 'c3'],
  ['Q18.photo-relative-only-child', 'complex', 'c3'],
  ['Q18.code-four-links', 'complex', 'c4'],
  ['Q18.code-which-statement', 'complex', 'c4'],
  ['Q18.in-law-four-links', 'complex', 'c5'],
  ['Q18.relation-left-open', 'complex', 'c6'],
  ['Q18.puzzle-relation-seven', 'complex', 'c7'],
  ['Q18.puzzle-who-holds-relation', 'complex', 'c7'],
  ['Q18.puzzle-which-statement', 'complex', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const rel = (a: string, r: Basic, b: string) => ({ t: 'rel' as const, a, rel: r, b });

describe('Q18 blood-relation generators', () => {
  it('Q18 has 32 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(32);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q18');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all Q18 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q18 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  }, 120_000);

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('“Cannot be determined” appears only in the template that tests it, and is not always the answer', () => {
    let keyed = 0;
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const shown = q.options.filter((o) => o.text === 'Cannot be determined');
      if (t.id === 'Q18.relation-left-open') {
        expect(shown, where).toHaveLength(1);
        expect(q.conventions.join(' '), where).toMatch(/Cannot be determined/);
        if (answerText(q) === 'Cannot be determined') keyed += 1;
      } else expect(shown, where).toEqual([]);
    });
    expect(keyed).toBeGreaterThan(15);
    expect(keyed).toBeLessThan(40);
  });

  it('relations are given in words only, with no diagram, and no gendered pronoun', () => {
    each((t, q, seed) => {
      const said = [q.prompt.text, ...q.conventions, ...(q.prompt.tables ?? []).flatMap((tb) => tb.rows.flat())].join(' ');
      expect(said, `${t.id} seed ${seed}`).not.toMatch(/diagram|tree|figure|chart|shown below/i);
      expect(said, `${t.id} seed ${seed}`).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
    });
  });

  it('every relation word shown that needs a definition is defined in the conventions', () => {
    each((t, q, seed) => {
      if (t.id === 'Q18.relation-word-meaning') return;
      const said = q.conventions.join(' ');
      const words = [...q.options.map((o) => o.text), q.prompt.text].join(' ').toLowerCase();
      for (const term of Object.keys(DEFINITION)) {
        const shown = new RegExp(`(^|[^a-z-])${term}([^a-z-]|$)`).test(words);
        if (shown) expect(said, `${t.id} seed ${seed}: ${term}`).toContain(`${term} is `);
      }
    });
  });

  it('the sexes of the people asked about are fixed or do not matter', () => {
    // A relation question whose answer is a single word: the verify route finds one relation.
    each((t, q, seed) => {
      if (t.id === 'Q18.whose-sex-is-open') return;
      expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
    }, 100);
  });
});

describe('Q18 verify route, by hand', () => {
  const p = (text: string): Problem => {
    const facts = statementFacts(text);
    const named = [...new Set(facts.flatMap((f) => (f.t === 'rel' ? [f.a, f.b] : f.t === 'sex' ? [f.a] : [])))];
    return { facts, named };
  };

  it('names relations stated directly', () => {
    expect([...relationSet(p('A is the brother of B. B is the father of C.'), 'A', 'C')]).toEqual(['paternal uncle']);
    expect([...relationSet(p('P is the son of Q. Q is the sister of R. R is the father of S.'), 'P', 'S')]).toEqual(['cousin']);
    expect([...relationSet(p('U is the father of R. R is the daughter of B.'), 'U', 'B')]).toEqual(['husband']);
    expect([...relationSet(p('D is the father of H. C is the husband of H.'), 'D', 'C')]).toEqual(['father-in-law']);
    expect([...relationSet(p('R is the son of N. N is the wife of G. G is the father of F. F is the wife of P.'), 'R', 'P')]).toEqual(['brother-in-law']);
    expect([...relationSet(p('W is the husband of Q. J is the mother of W. M is the son of J.'), 'Q', 'M')]).toEqual(['sister-in-law']);
    expect([...relationSet(p('S is the mother of H. H is the father of P.'), 'S', 'P')]).toEqual(['paternal grandmother']);
  });

  it('leaves a relation open when it depends on a sex nobody gives', () => {
    expect([...relationSet(p('M is the son of N. P is the brother of M.'), 'N', 'P')].sort()).toEqual(['father', 'mother']);
    expect([...relationSet(p('N is the brother of M. N is the father of V. J is the brother of V.'), 'M', 'J')].sort()).toEqual([
      'paternal aunt',
      'paternal uncle',
    ]);
    expect([...relationSet(p('P is the brother of Q. R is the son of Q.'), 'P', 'R')].sort()).toEqual(['maternal uncle', 'paternal uncle']);
    expect([...sexSet(p('C is the mother of W. G is the husband of C.'), 'W')].sort()).toEqual(['F', 'M']);
    expect([...sexSet(p('M is the wife of E.'), 'E')]).toEqual(['M']);
  });

  const photo = (speaker: 'M' | 'F', phrase: string): Set<string> => {
    const ctx = newCtx({ my: 'Kiran' });
    const node = evalPhrase(ctx, phrase);
    return relationSet(
      { facts: [{ t: 'sex', a: 'Kiran', sex: speaker }, ...ctx.facts, { t: 'same', a: 'Photo', b: node }], named: ['Kiran', 'Photo'], open: ctx.open },
      'Photo',
      'Kiran',
    );
  };

  it('reads photograph phrases, with “only” fixing who is meant', () => {
    expect([...photo('F', 'the only son of my mother’s father')]).toEqual(['maternal uncle']);
    expect([...photo('M', 'the wife of my father’s only son')]).toEqual(['wife']);
    expect([...photo('M', 'the wife of my father’s son')].sort()).toEqual(['sister-in-law', 'wife']);
    expect([...photo('M', 'the son of my father’s only son')]).toEqual(['son']);
    expect([...photo('F', 'my father’s sister’s son')]).toEqual(['cousin']);
    expect([...photo('M', 'the daughter of my father’s father’s only son')]).toEqual(['sister']);
  });

  it('expands every definition to exactly its own word', () => {
    for (const [term, def] of Object.entries(DEFINITION)) expect([...definitionTerms(def)], term).toEqual([term]);
  });

  it('decodes a code expression', () => {
    const legend = new Map<string, Basic>([
      ['+', 'father'],
      ['−', 'wife'],
      ['×', 'brother'],
    ]);
    const facts = expressionFacts('P + Q − R', legend);
    expect(facts).not.toBeNull();
    expect([...relationSet({ facts: facts ?? [], named: ['P', 'Q', 'R'] }, 'P', 'R')]).toEqual(['father-in-law']);
    expect(expressionFacts('P @ Q', legend)).toBeNull();
  });
});

describe('Q18 hidden model, by hand', () => {
  // Hari and Kamala; their son Mohan (wife Asha) and daughter Meena (husband Dev);
  // Mohan's son Kabir and Meena's daughter Ritu.
  const fam = new Family();
  const hari = fam.add('M');
  const kamala = fam.add('F');
  fam.marry(hari, kamala);
  const mohan = fam.child(hari, kamala, 'M');
  const meena = fam.child(hari, kamala, 'F');
  const asha = fam.add('F');
  fam.marry(mohan, asha);
  const dev = fam.add('M');
  fam.marry(meena, dev);
  const kabir = fam.child(mohan, asha, 'M');
  const ritu = fam.child(dev, meena, 'F');

  it('computes relations from common ancestors and marriages', () => {
    expect(relationOf(fam, mohan, ritu)).toBe('maternal uncle');
    expect(relationOf(fam, meena, kabir)).toBe('paternal aunt');
    expect(relationOf(fam, ritu, mohan)).toBe('niece');
    expect(relationOf(fam, kabir, ritu)).toBe('cousin');
    expect(relationOf(fam, hari, ritu)).toBe('maternal grandfather');
    expect(relationOf(fam, kamala, kabir)).toBe('paternal grandmother');
    expect(relationOf(fam, hari, dev)).toBe('father-in-law');
    expect(relationOf(fam, dev, hari)).toBe('son-in-law');
    expect(relationOf(fam, asha, kamala)).toBe('daughter-in-law');
    expect(relationOf(fam, dev, mohan)).toBe('brother-in-law');
    expect(relationOf(fam, asha, meena)).toBe('sister-in-law');
    expect(relationOf(fam, asha, ritu)).toBe('maternal aunt');
    expect(relationOf(fam, dev, kabir)).toBe('paternal uncle');
    expect(relationOf(fam, ritu, asha)).toBeNull();
    expect(relationOf(fam, kabir, kabir)).toBeNull();
  });

  it('swaps sides and sexes of relation words', () => {
    expect(sideSwap('paternal uncle')).toBe('maternal uncle');
    expect(sexSwap('maternal grandfather')).toBe('maternal grandmother');
    expect(sexSwap('son-in-law')).toBe('daughter-in-law');
    expect(sexSwap('cousin')).toBeNull();
    expect(termsConvention(['Cousin', 'Brother'])).toBe('A cousin is a son or daughter of a brother or sister of one’s father or mother.');
  });
});

it('relationSet helper sees a stated marriage', () => {
  expect([...relationSet({ facts: [rel('A', 'husband', 'B')], named: ['A', 'B'] }, 'A', 'B')]).toEqual(['husband']);
});
