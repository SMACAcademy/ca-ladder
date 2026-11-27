/**
 * Examiner probe for L07. Every answer is re-derived from the printed question alone by a rule table
 * written here, independent of the generators' banks and verify routes, for seeds 1000 to 1400 of
 * every template. Each test records which scenario, statement or event every seed took and fails if
 * one the rule table knows never appears, so every branch is forced. A printed text the table does
 * not recognise throws, so a new branch cannot slip past unexamined.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L07';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const ACT = 'Answer under the Indian Contract Act, 1872.';

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const amounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

/** The one row whose phrase appears in `text`, recording the branch; throws on none or several. */
function lookup<V>(text: string, table: [string, V][], seen: Set<string>): V {
  const hits = table.filter(([phrase]) => text.includes(phrase));
  if (hits.length !== 1) throw new Error(`${hits.length} rows match: ${text}`);
  const hit = hits[0] as [string, V];
  seen.add(hit[0]);
  return hit[1];
}

function allSeen(seen: Set<string>, table: [string, unknown][], id: string) {
  expect(table.map((r) => r[0]).filter((k) => !seen.has(k)), `${id}: branches never reached`).toEqual([]);
}

function formOk(q: Question, id: string) {
  expect(q.conventions, id).toContain(ACT);
  for (const s of visibleStrings(q)) {
    expect(s, id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d/i);
    expect(s, id).not.toMatch(/study material|the book\b|textbook|chapter \d|page \d/i);
    expect(s, id).not.toMatch(/\b(he|she|him|his|her|hers|himself|herself)\b/i);
  }
}

// ---------------------------------------------------------------- true/false

const TF: Record<string, [string, boolean][]> = {
  'L07.tf-essentials': [
    ['A contingent contract is a contract to do or not to do something', true],
    ['A contract of insurance against fire', true],
    ['on a stated calendar date', true],
    ['when the seller delivers them', true],
    ['insurance, indemnity and guarantee', true],
    ['lies partly within the will', true],
    ['precedent or a condition subsequent', true],
    ['void until the event happens', false],
    ['if the promisor feels like paying', false],
    ['only if it is in writing', false],
    ['granted as a matter of course', false],
    ['must contain reciprocal promises', false],
    ['if the mechanic repairs', false],
    ['must be one that is sure to happen', false],
  ],
  'L07.tf-enforcement': [
    ['cannot be enforced until that event has happened', true],
    ['becomes void if the event becomes impossible.', true],
    ['can be enforced once the happening of that event becomes impossible', true],
    ['even if neither party knew', true],
    ['if the time expires and the event has not happened', true],
    ['not happening becomes void if the event happens', true],
    ['becomes impossible before the time expires', true],
    ['can be enforced at once', false],
    ['only if the parties knew', false],
    ['can never be enforced before', false],
    ['void from the start under Section 36 if the event becomes impossible after', false],
    ['only on that person’s death', false],
  ],
  'L07.tf-quasi-nature': [
    ['has no offer or acceptance', true],
    ['unjustly enriched', true],
    ['reimbursed from that person’s property', true],
    ['legally bound to support', true],
    ['right to money', true],
    ['not against the whole world', true],
    ['Money lent to a minor', true],
    ['actual requirements', true],
    ['needs the free consent', false],
    ['agreement shown by the conduct', false],
    ['personally liable', false],
    ['recover the price the minor agreed', false],
    ['any goods supplied', false],
  ],
  'L07.tf-benefit': [
    ['is entitled to be reimbursed by the other', true],
    ['need not personally owe', true],
    ['requires a lawful act', true],
    ['as a free kindness', true],
    ['must either pay compensation or restore', true],
    ['only if the owner promised', false],
    ['only morally bound', false],
    ['asked for the act', false],
    ['does something unlawful', false],
  ],
  'L07.tf-finder': [
    ['same responsibility as a bailee', true],
    ['cannot sue the owner', true],
    ['until compensated', true],
    ['may sue for a specific reward', true],
    ['against everyone except the true owner', true],
    ['as the finder’s own', false],
    ['becomes their owner', false],
    ['as soon as they are found', false],
    ['owes no duty of care', false],
    ['can recover the cost of tracing', false],
  ],
  'L07.tf-mistake': [
    ['must repay it', true],
    ['knew it was not due', true],
    ['mistake of law can be recovered', true],
    ['goods delivered by mistake', true],
    ['limited to the meaning given in Section 15', true],
    ['only to a mistake of fact', false],
    ['as a gift', false],
    ['recover the whole of the charge', false],
    ['only if the receiver agrees', false],
  ],
};

describe('L07 probe: true/false', () => {
  for (const [id, table] of Object.entries(TF)) {
    it(`${id} agrees with the verdicts under the Act for every statement`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        formOk(q, id);
        expect(q.answer, `${id} ${seed}`).toBe(lookup(q.prompt.text.split('\n\n')[1] ?? '', table, seen));
        expect(q.reason.length, id).toBeGreaterThan(20);
      }
      allSeen(seen, table, id);
    });
  }
});

// ---------------------------------------------------------------- multiple choice

const OK_C = /^Yes: performance depends/;
const MCQ: Record<string, [string, RegExp][]> = {
  'L07.mcq-is-contingent': [
    ['approves the layout plan', OK_C],
    ['if hail destroys', OK_C],
    ['if the State issues', OK_C],
    ['delivers the machine', /^No: delivery/],
    ['if I feel inclined', /^No: the event lies at the mere will/],
    ['repay it on 31 March', /^No: the date/],
    ['paints', /^No: the event is the promised performance/],
    ['as a matter of course', /^No: the event is almost a certainty/],
  ],
  'L07.mcq-enforce-when': [
    ['The transfer order has now been issued', /^It can be enforced now/],
    ['have not yet announced', /^It cannot be enforced yet/],
    ['destroyed in a fire', /^It has become void/],
    ['taken over for a highway', /^It can be enforced now/],
    ['postponed the fair', /^It cannot be enforced yet/],
    ['was held again this winter', /^It has become void/],
    ['still unfinished', /^It has become void/],
    ['with no strike', /^It can be enforced now/],
    ['ferry returns to service by 31 March. In January', /^It has become void/],
    ['ferry does not return to service by 31 March. In January', /^It can be enforced now/],
    ['by a registered deed', /^It has become void/],
    ['had died the day before', /^It was void from the start/],
    ['triangle with four sides', /^It was void from the start/],
  ],
  'L07.mcq-wager-or-contingent': [
    ['cricket final', /^A wagering agreement/],
    ['rain in Chennai', /^A wagering agreement/],
    ['price of gold', /^A wagering agreement/],
    ['warehouse is damaged by fire', /^A contingent contract/],
    ['trade licence', /^A contingent contract/],
    ['flood barrier', /^A contingent contract/],
  ],
  'L07.mcq-classify-quasi': [
    ['16-year-old', /^Section 68/],
    ['municipal property tax', /^Section 69/],
    ['bags of cement', /^Section 70/],
    ['laptop', /^Section 71/],
    ['again in cash', /^Section 72/],
    ['more than the lawful rate', /^Section 72/],
  ],
  'L07.mcq-benefit-claim': [
    ['fell behind on property tax', /^Yes: Section 69/],
    ['lawfully seized', /^Yes: Section 69/],
    ['to please', /^No: the other person was not bound by law/],
    ['had the office painted', /^Yes: Section 70/],
    ['left them unopened', /^No: the benefit was not enjoyed/],
    ['do not charge one another', /^No: the act was meant to be gratuitous/],
    ['order forbidding the work', /^No: the act was not lawfully done/],
  ],
  'L07.mcq-finder-rights': [
    ['advertised a reward', /^The finder may sue for the sum and keep/],
    ['on notices and storage', /^The finder cannot sue for the sum, but may keep/],
    ['crate of ripe mangoes', /^The finder may sell the goods$/],
    ['open windowsill', /^The finder is liable, having failed/],
    ['gold chain in a taxi', /^The finder can recover the goods/],
  ],
};

describe('L07 probe: multiple choice', () => {
  for (const [id, table] of Object.entries(MCQ)) {
    it(`${id} gives the answer the rules give for every scenario`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        formOk(q, id);
        const facts = q.prompt.text.split('\n\n')[0] ?? '';
        expect(q.options).toHaveLength(4);
        expect(q.errors.filter((e) => e.key === true), id).toHaveLength(1);
        if (facts.includes('mountain bicycle')) {
          const [value = 0, charges = 0] = amounts(facts);
          expect(answerText(q)).toBe(3 * charges === 2 * value ? 'The finder may sell the goods' : 'The finder may not sell the goods');
          seen.add(3 * charges === 2 * value ? 'at-two-thirds' : 'at-one-third');
          continue;
        }
        expect(answerText(q), facts).toMatch(lookup(facts, table, seen));
      }
      allSeen(seen, table, id);
      if (id === 'L07.mcq-finder-rights') expect([...seen]).toEqual(expect.arrayContaining(['at-two-thirds', 'at-one-third']));
    });
  }

  it('L07.mcq-mistake-amount recovers the double payment or only the illegal excess', () => {
    const seen = new Set<string>();
    const table: [string, boolean][] = [
      ['freight bill', true],
      ['refused to release', false],
      ['fee to the local authority', false],
      ['a landlord', false],
    ];
    for (const seed of SEEDS) {
      const id = 'L07.mcq-mistake-amount';
      const q = build<McqQuestion>(id, seed);
      formOk(q, id);
      const facts = q.prompt.text.split('\n\n')[0] ?? '';
      const twice = lookup(facts, table, seen);
      const [paid = 0, lawful = 0] = amounts(facts);
      const expected = twice ? paid : paid - lawful;
      expect(amounts(answerText(q))[0], facts).toBe(expected);
      const values = q.errors.map((e) => q.options.find((o) => o.id === e.value)?.text ?? '');
      if (twice) expect(values.map((v) => (v === 'Nil' ? 0 : amounts(v)[0])).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([0, paid / 2, 2 * paid]);
      else expect(values.map((v) => (v === 'Nil' ? 0 : amounts(v)[0])).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([0, lawful, paid]);
    }
    allSeen(seen, table, 'L07.mcq-mistake-amount');
  });
});

// ---------------------------------------------------------------- sets

const SETS: Record<string, [string, boolean][]> = {
  'L07.set-enforcement': [
    ['has now been posted abroad', true],
    ['judgment is reserved', false],
    ['pulled down', true],
    ['closed for repairs', false],
    ['It is now July', false],
    ['abolished such permits', true],
    ['who may some day sell it on', false],
    ['had died before they agreed', false],
  ],
  'L07.set-mistake-claims': [
    ['having forgotten', true],
    ['above the lawful charge', true],
    ['wrongly reading a rule', true],
    ['120 bales', true],
    ['later regretted it', false],
    ['as a thank-you', false],
    ['was free to wait', false],
  ],
};

describe('L07 probe: case sets', () => {
  for (const [id, table] of Object.entries(SETS)) {
    it(`${id} judges every event as the rules do`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<SetQuestion>(id, seed);
        formOk(q, id);
        const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
        expect(lines).toHaveLength(3);
        expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
        lines.forEach((line, n) => expect((q.items[n] as TfQuestion).answer, line).toBe(lookup(line, table, seen)));
      }
      allSeen(seen, table, id);
    });
  }
});

// ---------------------------------------------------------------- long answers

const CASES: Record<string, [string, RegExp[]][]> = {
  'L07.long-enforcement-case': [
    ['town planning authority', [/Section 35/, /cannot enforce/, /could enforce/]],
    ['Nashik orchard', [/Section 34/, /not alive/, /still be alive/]],
  ],
  'L07.long-finder-case': [
    ['gold bracelet', [/Section 168/, /cannot sue/, /could sue/]],
    ['crate of ripe mangoes', [/Section 169/, /sale was lawful/, /would not be lawful/]],
  ],
};

describe('L07 probe: long answers', () => {
  for (const [id, table] of Object.entries(CASES)) {
    it(`${id} reaches the right result on both limbs, marked 2/1/1/1/1`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<LongQuestion>(id, seed);
        formOk(q, id);
        const [provision, conclusion, variation] = lookup(q.prompt.text, table, seen);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 1, 1, 1, 1]);
        expect(q.steps[0]?.text).toMatch(provision as RegExp);
        expect(q.steps[2]?.text).toMatch(conclusion as RegExp);
        expect(q.steps[4]?.text).toMatch(variation as RegExp);
        if (q.prompt.text.includes('brass vessels')) {
          const [sale = 0, worth = 0] = amounts(q.prompt.text);
          expect(3 * sale, 'charges must fall short of two-thirds').toBeLessThan(2 * worth);
        }
      }
      allSeen(seen, table, id);
    });
  }

  it('L07.long-distinguish gives seven points, one mark each, on every printed form', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L07.long-distinguish', seed);
      formOk(q, 'L07.long-distinguish');
      expect(q.prompt.text).toMatch(/seven/);
      expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Meaning', 'Reciprocal promises', 'Uncertain event', 'Nature', 'Interest', 'Winning and losing', 'Effect']);
      expect(q.steps.every((s) => s.marks === 1)).toBe(true);
      expect(q.marks).toBe(7);
      seen.add(q.prompt.text.replace(/^[^ ]+ [^ ]+ /, ''));
    }
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });
});

describe('L07 probe: coverage', () => {
  it('every template was probed', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
