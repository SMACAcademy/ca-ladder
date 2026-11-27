/**
 * Examiner probe for L03. Every verdict is re-derived from the printed question alone by a rule table
 * written here from the Act and the current chapter, independent of the generators' banks and keys, for
 * seeds 1000 to 1400 of every template. Each table also fails if one of its branches never appears, so
 * every scenario, statement, situation and case is forced.
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/L/L03.pack';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L03';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const ACT = 'Answer under the Indian Contract Act, 1872.';

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** The one key of `table` found in `text`. */
function hit(text: string, table: Record<string, unknown>): string {
  const hits = Object.keys(table).filter((k) => text.includes(k));
  if (hits.length !== 1) throw new Error(`${hits.length} rule hits for: ${text}`);
  return hits[0] as string;
}

function formOk(q: Question, id: string) {
  expect(q.conventions[0], id).toBe(ACT);
  for (const s of visibleStrings(q)) {
    expect(s, id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|\bv\.\s|\bvs\.?\s|study material|the book\b|textbook|chapter \d|page \d/i);
    expect(s, id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
  }
}

/** What the answer option must match, by a phrase of the printed facts. */
const MCQ: Record<string, Record<string, RegExp>> = {
  'L03.mcq-form-of-consideration': {
    'delivers the bricks': /^An act/,
    'lost laptop': /^An act/,
    'not to file the suit': /^An abstinence/,
    'stops using the lane': /^An abstinence/,
    'for a sofa': /^A return promise/,
    'to paint the office': /^A return promise/,
    'neither does nor promises': /^There is no/,
    'former classmate': /^There is no/,
  },
  'L03.mcq-good-consideration': {
    'vegetable market': /^No: the market was not built at the desire/,
    'supply fertiliser': /^Yes: consideration may move/,
    'police constable': /^No: .* already bound by law/,
    'served with a summons': /^No: .* already bound by law/,
    'nothing beyond the work already agreed': /^No: .* under the engagement/,
    'no part of the engagement': /^Yes: .* more than/,
    'customs post': /^No: .* unlawful/,
    'secret spell': /^No: .* physically impossible/,
    'something useful': /^No: .* too uncertain/,
    'agrees not to sue': /^Yes: giving up a genuine claim/,
  },
  'L03.mcq-adequacy': {
    'knows the value and agrees freely': /^The contract is valid/,
    'yearly rental value': /^The contract is valid/,
    'consent to the sale was not free': /court may weigh it/,
    'pays nothing and promises nothing': /^The agreement is void/,
    'stock of timber': /^The sale stands/,
  },
  'L03.mcq-past-present-future': {
    'prepared the accounts': /^Past/,
    'find a tenant': /^Past/,
    'showroom counter': /^Present/,
    'sewing machine': /^Present/,
    'deliver a generator': /^Future/,
    'build a shed': /^Future/,
    'broken gate': /^None under Section 2\(d\)/,
  },
  'L03.mcq-who-can-sue': {
    'paint the house': /^No:/,
    'fit the pipes': /^No:/,
    'buys a mixer': /^No:/,
    'commission of': /^No:/,
    'a year for life': /^Yes:/,
    deposits: /^Yes:/,
    'college fees': /^Yes:/,
  },
  'L03.mcq-privity-exception': {
    'transfers shares': /trust/,
    'family settlement in writing': /^Family settlement/,
    'marriage contract': /^Marriage contract/,
    'is holding that sum': /^Acknowledgement/,
    'written deed': /^Assignment/,
    'naming': /agent$/,
    'adjoining plots': /^Covenant/,
  },
  'L03.mcq-which-exception': {
    'signs a registered document': /Section 25\(1\)/,
    'finds a wallet': /Section 25\(2\)/,
    'legally bound to provide': /Section 25\(2\)/,
    'towards it': /Section 25\(3\)/,
    'gold chain': /Explanation 1/,
    'collect rents': /Section 185/,
    bicycle: /Section 148/,
    'charitable school': /^Charitable/,
  },
  'L03.mcq-exception-met': {
    'not registered': /^No: .* not registered/,
    'no relation': /^No: .* not a near relation/,
    'bitter quarrels': /^No: .* no natural love/,
    'by word of mouth': /^No: .* not in writing/,
    'writes out a note': /^No: .* signed/,
    'in full settlement': /^Yes: Section 25\(3\)/,
    'saves goods': /^No: the act was not done for/,
    'later to build': /^No: .* did not exist/,
    'keeps the car': /^No: this is only a promise/,
    'charitable hospital': /^No: .* no liability/,
  },
};

const TF: Record<string, Record<string, boolean>> = {
  'L03.tf-essentials': {
    'desire of a third person': false,
    'may move from the promisee': true,
    'Holding back': true,
    'form of money': false,
    'served with a summons': false,
    'real and not illusory': true,
    'is unlawful cannot be enforced': true,
    'immoral or opposed': false,
    'do more than one is already': true,
    'more than the agreed fee': false,
    'some detriment': true,
    'nothing at all is given': false,
    'reciprocal promises': true,
    'same moment': false,
    'will be pleased': false,
  },
  'L03.tf-past-present-future': {
    'an act done before the promise': true,
    'can never support': false,
    'done without the desire': false,
    'to be performed later': true,
    'also called executed': true,
    'was given before the promise': false,
    'is executed and': true,
    'cash sale': false,
    'a month later': true,
  },
  'L03.tf-privity': {
    'As a general rule, a person who is not': true,
    'merely because': false,
    'if the promise was made to that person': true,
    'are the same thing': false,
    'wider than': true,
    'every person who gives': false,
    'deliver a gift': true,
    'place a duty': false,
  },
  'L03.tf-exceptions': {
    'unless the law provides': true,
    'need not be registered': false,
    'had not been formed': false,
    'without fresh consideration': true,
    'oral promise': false,
    'pay part of': true,
    'take back a gift': false,
    'create an agency': true,
    'is paid nothing': false,
    'to a charity': false,
  },
};

const SET: Record<string, boolean> = {
  'on that trust': true,
  'written family settlement': true,
  'marriage contract': true,
  'adjoining plots': true,
  'confirming that': true,
  'right to the price': true,
  'authorised agent': true,
  'word of mouth': false,
  'personal skill': false,
  'birthday gift': false,
  'lay the floors': false,
  'give a job': false,
  resold: false,
};

const LONG: Record<string, Record<string, [RegExp, RegExp]>> = {
  'L03.long-privity-case': { 'a caterer': [/fails/, /would succeed/], 'long-serving clerk': [/succeeds/, /could not sue/] },
  'L03.long-exception-case': { 'never registered': [/cannot enforce/, /could enforce/], borrowed: [/fails/, /would succeed .* not for the whole/], 'covered the roof': [/can enforce/, /could not enforce/] },
};

describe('L03 examiner probe, seeds 1000 to 1400', () => {
  for (const [id, table] of Object.entries(MCQ)) {
    it(`${id}: the answer follows from the printed facts, and no wrong option has the same conclusion`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        formOk(q, id);
        const key = hit(q.prompt.text.split('\n\n')[0] ?? '', table);
        seen.add(key);
        const ans = answerText(q);
        expect(ans, `${id} ${seed}`).toMatch(table[key] as RegExp);
        expect(q.options).toHaveLength(4);
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
        if (/^(Yes|No):/.test(ans)) {
          const head = ans.split(':')[0];
          for (const o of q.options.filter((x) => x.id !== q.answer)) expect(o.text.split(':')[0], `${id} ${seed}: ${o.text}`).not.toBe(head);
        }
      }
      expect([...seen].sort()).toEqual(Object.keys(table).sort());
    });
  }

  for (const [id, table] of Object.entries(TF)) {
    it(`${id}: every statement carries the verdict the Act gives it`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        formOk(q, id);
        const key = hit(q.prompt.text.split('\n\n')[1] ?? '', table);
        seen.add(key);
        expect(q.answer, `${id} ${seed}: ${key}`).toBe(table[key]);
      }
      expect([...seen].sort()).toEqual(Object.keys(table).sort());
    });
  }

  it('L03.set-outsider-enforce: every situation is served with the right verdict', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L03.set-outsider-enforce', seed);
      formOk(q, q.templateId);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      expect(lines).toHaveLength(3);
      lines.forEach((line, n) => {
        const key = hit(line, SET);
        seen.add(key);
        expect((q.items[n] as TfQuestion).answer, line).toBe(SET[key]);
      });
      expect(q.items.every((i) => i.id.startsWith(`gen:L03.set-outsider-enforce:2:${seed}#`))).toBe(true);
    }
    expect([...seen].sort()).toEqual(Object.keys(SET).sort());
  });

  for (const [id, table] of Object.entries(LONG)) {
    it(`${id}: both limbs conclude as the Act requires, 2/2/1/1/1 of 7`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<LongQuestion>(id, seed);
        formOk(q, id);
        const key = hit(q.prompt.text, table);
        seen.add(key);
        const [first, second] = table[key] as [RegExp, RegExp];
        expect(q.steps[2]?.text).toMatch(first);
        expect(q.steps[4]?.text).toMatch(second);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text.endsWith(ACT)).toBe(true);
      }
      expect([...seen].sort()).toEqual(Object.keys(table).sort());
    });
  }

  it('L03.long-adequacy-case: both cases, and both limbs of Explanation 2 in the model', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L03.long-adequacy-case', seed);
      formOk(q, q.templateId);
      const free = /after being told its value/.test(q.prompt.text);
      seen.add(String(free));
      expect(q.steps[3]?.text).toMatch(free ? /no defence/ : /only if it finds/);
      expect(q.steps[1]?.text).toMatch(/take the inadequacy into account/);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1]);
      expect(q.prompt.text.endsWith(ACT)).toBe(true);
    }
    expect(seen.size).toBe(2);
  });

  it('every point of the chapter is reached by the pack', () => {
    const text = JSON.stringify(pack);
    for (const point of ['double aspect', 'quid pro quo', 'executory', 'personal skill', 'reduced to writing', 'marriage contract', 'successor of the seller', 'in the name of the principal', 'existed when the act was done', 'Section 148', 'opposed to public policy', 'more than that is good consideration']) {
      expect(text, point).toContain(point);
    }
  });
});
