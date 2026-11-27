/**
 * Examiner probe for L09. Every verdict is re-derived from the printed question alone by a rule table
 * written here from the Act, independent of the generators' banks and verify routes, for seeds 1000 to
 * 1400 of every template. Each table also fails if one of its branches never appears, so every statement,
 * scenario, event, case and numeric variant is forced.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L09';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const ACT = 'Answer under the Indian Contract Act, 1872.';

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const money = (s: string | undefined): number => {
  const m = /₹ ([\d,]+)/.exec(s ?? '');
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
};
const cells = (q: Question): number[] => (q.prompt.tables?.[0]?.rows[0] ?? []).map(money);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

function formOk(q: Question, id: string) {
  expect(q.conventions, id).toContain(ACT);
  for (const s of visibleStrings(q)) {
    expect(s, id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|study material|the book\b|textbook|chapter \d|page \d/i);
    expect(s, id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
  }
}

/** The one key of `table` found in `text`. */
function hit(text: string, table: Record<string, unknown>): string {
  const hits = Object.keys(table).filter((k) => text.includes(k));
  if (hits.length !== 1) throw new Error(`${hits.length} rule hits for: ${text}`);
  return hits[0] as string;
}

const TF: Record<string, Record<string, boolean>> = {
  'L09.tf-essentials': {
    'needs delivery of goods for some purpose': true, 'by any act that puts them': true, 'already holds another': true, 'returned as a suit': true, 'receives nothing for keeping': true,
    'exclusive benefit of the bailor': true, 'bank locker': false, 'transfers the ownership': false, 'flat let out': false, 'currency notes': false, 'employer’s tools': false, 'personally hands': false,
  },
  'L09.tf-bailor': {
    'faults known to the bailor': true, 'whether or not the bailor knew': true, 'any increase or profit': true, 'no right to make the bailment': true, 'may end a bailment': true,
    'refuses to take the goods back': true, 'bears extraordinary expenses': true, 'void at once': false, 'no knowledge': false, 'did not know of the fault': false, 'calf': false, 'joint owners': false, 'need not mention': false,
  },
  'L09.tf-bailee': {
    'as much care': true, 'care required by law': true, 'not allowed by the conditions': true, 'proper time': true, 'bailor who had no title': true, 'they can be separated, the bailee bears': true,
    'wrong-doer in a suit': true, 'not their true owner': false, 'every loss': false, 'careless with': false, 'demanded them': false, 'sole owner': false, 'cannot be separated, the bailor': false, 'cannot sue a third person': false,
  },
  'L09.tf-gratuitous': {
    'necessary expenses': true, 'ask for them back at any time': true, 'may have to pay': true, 'ends on the death': true, 'must still take the care': true, 'are destroyed': true,
    'three months': false, 'continues with the legal heirs': false, 'plain carelessness': false, 'whole loss': false, 'can never recover': false,
  },
  'L09.tf-finder': {
    'same responsibility': true, 'may keep the goods until compensated': true, 'may sue for a specific reward': true, 'danger of perishing': true, 'amount to two-thirds': true,
    'can sue the owner': false, 'for a year': false, 'as soon as it is found': false, 'must hand the goods back': false, 'may not keep the goods': false,
  },
  'L09.tf-lien': {
    'has rendered a service': true, 'Bankers, factors': true, 'by an express contract': true, 'attaches only': true, 'voluntarily gives up': true,
    'old unpaid bill': false, 'Every bailee': false, 'merely keeps goods': false, 'cannot be excluded': false, 'sell the goods if payment': false,
  },
  'L09.tf-pledge': {
    'is the bailment of goods as security': true, 'the bailor is called': true, 'keys of a godown': true, 'Every pledge is': true, 'remains the owner': true,
    'signs a paper': false, 'becomes the owner': false, 'title deeds': false, 'freely use': false, 'left with a repairer': false,
  },
  'L09.tf-non-owner': {
    'is as valid as if': true, 'document of title': true, 'not rescinded at the time': true, 'can pledge them, and': true, 'co-owner in sole possession': true, 'does not know of the sale': true,
    'who knows of the sale': false, 'knew at the time': false, 'outside the ordinary course': false, 'stolen goods': false, 'was rescinded before': false, 'wholly void': false,
  },
  'L09.tf-pawnee': {
    'interest on it and necessary expenses': true, 'may recover from the pawnor extraordinary': true, 'sue on the debt': true, 'after giving the pawnor reasonable notice': true, 'brings in less': true, 'redeem the goods at any time': true,
    'must take care of the goods pledged': true, 'without giving the pawnor any notice': false, 'brings in more': false, 'earlier debt': false, 'until extraordinary expenses': false, 'loses the right': false,
  },
};

const MCQ: Record<string, Record<string, string>> = {
  'L09.mcq-is-bailment': {
    'to be repaired': 'A bailment', 'free of charge, and': 'A bailment', 'full price': 'Not a bailment', 'savings account': 'Not a bailment',
    'shop room': 'Not a bailment', 'is employed as a driver': 'Not a bailment', 'in a locker': 'Not a bailment',
  },
  'L09.mcq-bailor-liable': {
    'knew that one rung was cracked': 'Liable', 'Neither of them knew': 'Not liable', 'for a day’s fee': 'Liable', 'and warned': 'Not liable', 'saying it was': 'Liable',
  },
  'L09.mcq-who-bears-loss': {
    'fire precautions': 'bailor', 'open yard': 'bailee', 'hill station': 'bailee', 'until 31 May': 'bailee', 'mixer machine': 'bailor', 'agreed in writing': 'bailee',
  },
  'L09.mcq-lien-type': {
    'a tailor': 'A particular lien', 'a jeweller': 'A particular lien', 'engine overhaul': 'A particular lien', 'a factor': 'A general lien',
    'a wharfinger': 'A general lien', 'a policy-broker': 'A general lien', 'on an unsecured loan': 'A general lien', 'a neighbour': 'No lien at all',
  },
  'L09.mcq-pledge-valid': {
    'Acting in the ordinary course': 'Valid', 'in writing': 'Not valid', 'Before': 'Valid', 'A week later': 'Not valid', 'stole': 'Not valid', 'signed a paper': 'Not valid', 'only keys': 'Valid',
  },
};

const LONG: Record<string, Record<string, string[]>> = {
  'L09.long-bailee-case': {
    'leaked': ['Section 151', 'is liable to', 'is not liable'],
    'hill station': ['Section 154', 'is liable to compensate', 'is not liable under Section 152'],
    'one hundred bags': ['Section 157', 'entitled to be compensated', 'Section 156'],
  },
  'L09.long-lien-case': {
    'a tailor': ['Section 170', 'is not entitled to keep the suit', 'may keep the suit until all'],
    'a factor': ['Section 171', 'can refuse', 'cannot retain the jute'],
    'tractor': ['did not revive', 'has no lien for the overhaul', 'could retain the tractor'],
  },
  'L09.long-pledge-case': {
    'carpets': ['Section 178', 'The pledge is valid', 'can recover the carpets'],
    'a car': ['Section 178A', 'cannot recover the car', 'can recover the car'],
    'gold bangles': ['Section 179', 'on paying ₹ 1,00,000', 'without paying anything'],
  },
  'L09.long-pawnee-case': {
    'silverware': ['Section 176', 'balance of ₹ 60,000', 'surplus of ₹ 50,000'],
    'diamond necklace': ['Section 177', 'must return the necklace', 'cannot redeem'],
    'Finance': ['Section 174', 'Section 171', 'cannot retain the shares', 'may retain the shares'],
  },
};

describe('L09 probe: seeds 1000 to 1400, every branch', () => {
  it('every template is covered by a table or a numeric check', () => {
    const covered = [...Object.keys(TF), ...Object.keys(MCQ), ...Object.keys(LONG), 'L09.mcq-recall-amount', 'L09.mcq-finder-sell', 'L09.mcq-pawnee-sale', 'L09.set-loss-events', 'L09.long-distinguish'];
    expect(covered.sort()).toEqual(templates.map((t) => t.id).sort());
  });

  for (const [id, table] of Object.entries(TF)) {
    it(`${id}: verdict follows the statement`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        formOk(q, id);
        const key = hit(q.prompt.text.split('\n\n')[1] ?? '', table);
        seen.add(key);
        expect(q.answer, q.prompt.text).toBe(table[key]);
        expect(q.reason, id).toMatch(/\S/);
      }
      expect(Object.keys(table).filter((k) => !seen.has(k)), id).toEqual([]);
    });
  }

  for (const [id, table] of Object.entries(MCQ)) {
    it(`${id}: answer follows the facts`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        formOk(q, id);
        const facts = q.prompt.text.split('\n\n')[0] ?? '';
        const key = hit(facts, table);
        seen.add(key);
        const want = table[key] as string;
        const shown = answerText(q);
        if (want === 'bailor' || want === 'bailee') expect(shown, facts).toContain(`(the ${want})`);
        else expect(shown.startsWith(want), `${facts} -> ${shown}`).toBe(true);
        expect(q.errors.some((e) => e.key === true && q.options.some((o) => o.id === e.value))).toBe(true);
      }
      expect(Object.keys(table).filter((k) => !seen.has(k)), id).toEqual([]);
    });
  }

  for (const [id, table] of Object.entries(LONG)) {
    it(`${id}: the model answer reaches the right conclusions`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<LongQuestion>(id, seed);
        formOk(q, id);
        const key = hit(q.prompt.text.split('\n\n')[0] ?? '', table);
        seen.add(key);
        const body = q.steps.map((s) => s.text).join(' ');
        for (const want of table[key] as string[]) expect(body, want).toContain(want);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      }
      expect(Object.keys(table).filter((k) => !seen.has(k)), id).toEqual([]);
    });
  }

  it('L09.mcq-recall-amount: pays only the excess of the loss over the benefit', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L09.mcq-recall-amount', seed);
      formOk(q, q.templateId);
      const [loss = NaN, benefit = NaN] = cells(q);
      const due = Math.max(loss - benefit, 0);
      seen.add(due === 0 ? 'nil' : 'excess');
      expect(answerText(q) === 'Nil' ? 0 : money(answerText(q))).toBe(due);
      expect(q.options.map((o) => (o.text === 'Nil' ? 0 : money(o.text)))).toContain(loss);
      expect(q.options.map((o) => money(o.text))).toContain(loss + benefit);
    }
    expect(seen.size).toBe(2);
  });

  it('L09.mcq-finder-sell: Section 169 applied from the printed facts, clear of the boundary', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L09.mcq-finder-sell', seed);
      formOk(q, q.templateId);
      const t = q.prompt.text;
      const [value = NaN, charges = NaN] = cells(q);
      expect(3 * charges).not.toBe(2 * value);
      const gate = t.includes('cannot be found') || t.includes('refuses to pay');
      const ground = t.includes('spoil') || 3 * charges > 2 * value;
      expect(answerText(q).startsWith(gate && ground ? 'May sell' : 'May not sell'), t).toBe(true);
      seen.add(`${t.includes('cannot be found') ? 'lost' : t.includes('refuses') ? 'refused' : 'ready'}/${t.includes('spoil') ? 'perish' : 3 * charges > 2 * value ? 'high' : 'low'}`);
    }
    expect([...seen].sort()).toEqual(['lost/high', 'lost/low', 'lost/perish', 'ready/high', 'refused/high']);
  });

  it('L09.mcq-pawnee-sale: balance against debt, interest and necessary expenses', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L09.mcq-pawnee-sale', seed);
      formOk(q, q.templateId);
      const [debt = NaN, interest = NaN, expenses = NaN, sale = NaN] = cells(q);
      const balance = sale - debt - interest - expenses;
      expect(balance).not.toBe(0);
      expect(money(answerText(q))).toBe(Math.abs(balance));
      expect(answerText(q).endsWith(balance > 0 ? 'by the pawnee to the pawnor' : 'by the pawnor to the pawnee')).toBe(true);
      seen.add(balance > 0 ? 'surplus' : 'shortfall');
    }
    expect(seen.size).toBe(2);
  });

  it('L09.set-loss-events: each event decided from Sections 151, 152, 154 and 161', () => {
    const events: Record<string, boolean> = { 'Thieves broke': false, 'During the hire a cyclone': false, 'wore out': false, 'beside the public road': true, 'wedding hall': true, 'did not return the generator': true, 'agreed in writing': true };
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L09.set-loss-events', seed);
      formOk(q, q.templateId);
      expect(q.marks).toBe(6);
      (q.prompt.text.split('\n\n')[1] ?? '').split('\n').forEach((line, n) => {
        const key = hit(line, events);
        seen.add(key);
        expect((q.items[n] as TfQuestion).answer, line).toBe(events[key]);
      });
    }
    expect(Object.keys(events).filter((k) => !seen.has(k))).toEqual([]);
  });

  it('L09.long-distinguish: six points, each stating both contracts', () => {
    const prompts = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L09.long-distinguish', seed);
      formOk(q, q.templateId);
      prompts.add((q.prompt.text.match(/trains new staff|leaving a watch|one paper as a bailor/) ?? [''])[0] as string);
      expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Purpose', 'Relation', 'Parties', 'Consideration', 'Right on non-payment', 'Use of the goods']);
      expect(q.steps.reduce((sum, s) => sum + s.marks, 0)).toBe(6);
    }
    expect(prompts.size).toBe(3);
  });
});
