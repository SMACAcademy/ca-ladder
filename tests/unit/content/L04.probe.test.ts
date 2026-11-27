/**
 * Examiner probe for L04. Every answer is decided again from the printed question alone by a rule
 * table written here: the facts are recognised by their own wording, the party who may complain is
 * read out of the text, and the verdict, factor, status or amount follows from the provision that
 * applies. Seeds 1000 to 1300 of every template are probed (more for the sets), and each test records
 * which case of the bank (and which branch) every seed drew, failing if a case never appears.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/L/L04';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const MANY = Array.from({ length: 900 }, (_, i) => 5000 + i);

const ACT = 'The Indian Contract Act, 1872 applies as currently in force.';
const LONG_ACT = 'Answer under the Indian Contract Act, 1872.';
const MINOR = 'A minor is a person who has not completed 18 years of age.';

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const statement = (q: TfQuestion) => q.prompt.text.split('\n\n').slice(1).join('\n\n');
const factsOf = (q: Question) => q.prompt.text.split('\n\n')[0] ?? '';

function mcqForm(q: McqQuestion) {
  expect(q.options).toHaveLength(4);
  expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort();
  expect(q.errors.map((e) => e.value).sort()).toEqual(wrong);
  expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
  for (const e of q.errors) expect(e.mistake.length * e.why.length).toBeGreaterThan(0);
}

/** The one rule of a table that fits the text; fails when none or several fit. */
function one<R extends { re: RegExp }>(table: R[], text: string): R {
  const hits = table.filter((r) => r.re.test(text));
  expect(hits.length, text).toBe(1);
  return hits[0] as R;
}

const N = '([A-Z][a-z]+ [A-Z][a-z]+)';
const rx = (s: string) => new RegExp(s);
const rupees = (s: string) => Number(s.replace(/[^\d]/g, ''));

// ---------------------------------------------------------------- true/false rule tables

interface TfRule {
  re: RegExp;
  verdict: boolean;
}

function probeTf(id: string, rules: TfRule[], conventions: string[]) {
  const seen = new Set<RegExp>();
  for (const seed of SEEDS) {
    const q = build<TfQuestion>(id, seed);
    const r = one(rules, statement(q));
    seen.add(r.re);
    expect(q.answer, statement(q)).toBe(r.verdict);
    expect(q.marks).toBe(2);
    expect(q.errors).toHaveLength(1);
    expect(q.errors[0]?.value).toBe(!r.verdict);
    expect(q.errors[0]?.key).toBe(true);
    for (const c of conventions) expect(q.conventions).toContain(c);
  }
  expect(seen.size, id).toBe(rules.length);
}

// ---------------------------------------------------------------- multiple-choice rule tables

interface McqRule {
  re: RegExp;
  /** The answer a sound learner gives, as a pattern on the option text. */
  answer: RegExp | ((m: RegExpExecArray) => string);
  /** The key slip, as a pattern on the option text. */
  key: RegExp;
}

function probeMcq(id: string, rules: McqRule[], conventions: string[], text: (q: McqQuestion) => string = factsOf) {
  const seen = new Set<RegExp>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    mcqForm(q);
    const facts = text(q);
    const r = one(rules, facts);
    seen.add(r.re);
    const m = r.re.exec(facts) as RegExpExecArray;
    if (typeof r.answer === 'function') expect(answerText(q), facts).toBe(r.answer(m));
    else expect(answerText(q), facts).toMatch(r.answer);
    expect(keyText(q), facts).toMatch(r.key);
    for (const c of conventions) expect(q.conventions).toContain(c);
  }
  expect(seen.size, id).toBe(rules.length);
}

// ---------------------------------------------------------------- the free-consent situations

type Status = 'void' | 'voidable' | 'valid';
interface Situation {
  re: RegExp;
  status: Status;
  /** Capture group holding the party who may avoid, for a voidable contract. */
  who?: number;
  factor?: string;
  /** The factor most often confused with the right one: the key slip of a factor question. */
  slip?: string;
}

const SITUATIONS: Situation[] = [
  { re: rx(`^${N} threatens to set fire to the godown of ${N}`), status: 'voidable', who: 2, factor: 'Coercion', slip: 'Undue influence' },
  { re: rx(`^${N} has paid the agreed storage charges`), status: 'voidable', who: 1, factor: 'Coercion', slip: 'Undue influence' },
  { re: rx(`threatens to beat up the brother of ${N}`), status: 'voidable', who: 1, factor: 'Coercion', slip: 'None: the consent is free' },
  { re: rx(`a spiritual guide to whom ${N} is deeply devoted`), status: 'voidable', who: 1, factor: 'Undue influence', slip: 'Coercion' },
  { re: rx(`a doctor treating ${N} for a serious illness`), status: 'voidable', who: 1, factor: 'Undue influence', slip: 'Coercion' },
  { re: rx(`^${N}, aged 84 and weak`), status: 'voidable', who: 1, factor: 'Undue influence', slip: 'Coercion' },
  { re: rx(`sells a used car to ${N} for .*, though .* knows`), status: 'voidable', who: 1, factor: 'Fraud', slip: 'Misrepresentation' },
  { re: rx(`paints over deep cracks .* sells the house to ${N}`), status: 'voidable', who: 1, factor: 'Fraud', slip: 'None: the consent is free' },
  { re: rx(`buys goods worth ₹ [\\d,]+ from ${N} on credit, intending from the start never to pay`), status: 'voidable', who: 1, factor: 'Fraud', slip: 'Misrepresentation' },
  { re: rx(`^${N} tells ${N}: "Unless you tell me otherwise`), status: 'voidable', who: 1, factor: 'Fraud', slip: 'None: the consent is free' },
  { re: rx(`^${N} tells ${N} that a packing machine .* honestly`), status: 'voidable', who: 2, factor: 'Misrepresentation', slip: 'Fraud' },
  { re: rx(`selling land to ${N} .* honestly believing so`), status: 'voidable', who: 1, factor: 'Misrepresentation', slip: 'Fraud' },
  { re: /knows the gearbox is weak but says nothing about it.*neither a relative nor an adviser/, status: 'valid', factor: 'None: the consent is free', slip: 'Fraud' },
  { re: /"In my opinion this painting will double/, status: 'valid', factor: 'None: the consent is free', slip: 'Misrepresentation' },
  { re: /tea that both believe .* had been destroyed by fire/, status: 'void', factor: 'Mistake of fact', slip: 'Misrepresentation' },
  { re: /Unknown to both, the house had been completely destroyed by a flood/, status: 'void', factor: 'Mistake of fact', slip: 'Fraud' },
  { re: /believing it to be solid gold/, status: 'valid' },
  { re: /time-barred under the Indian law of limitation/, status: 'valid' },
  { re: /An expert later values it/, status: 'valid' },
  { re: /a law of Singapore .* a point essential to the deal/, status: 'void' },
  { re: /, aged 16, borrows/, status: 'void' },
  { re: /delirious from a high fever, signs/, status: 'void' },
  { re: /illegal gambling den/, status: 'void' },
  { re: /if it rains in/, status: 'void' },
];

const FACTORS = ['Coercion', 'Undue influence', 'Fraud', 'Misrepresentation', 'Mistake of fact', 'None: the consent is free'];

function expectedStatus(s: Situation, facts: string): string {
  if (s.status === 'void') return 'Void';
  if (s.status === 'valid') return 'Valid';
  const m = s.re.exec(facts);
  return `Voidable at the option of ${m?.[s.who ?? 1] ?? '?'}`;
}

/** The key slip of a status question: a voidable contract called void, anything else called voidable. */
const statusSlip = (s: Situation) => (s.status === 'voidable' ? 'Void' : 'Voidable at the option of ');

function probeStatus(id: string, wanted: number) {
  const seen = new Set<RegExp>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    mcqForm(q);
    const facts = factsOf(q);
    const s = one(SITUATIONS, facts);
    seen.add(s.re);
    expect(answerText(q), facts).toBe(expectedStatus(s, facts));
    expect(keyText(q).startsWith(statusSlip(s)), facts).toBe(true);
    if (s.status === 'voidable') expect(keyText(q)).toBe('Void');
    expect(q.conventions).toContain(ACT);
  }
  expect(seen.size, id).toBe(wanted);
}

function probeFactor(id: string, wanted: number) {
  const seen = new Set<RegExp>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    mcqForm(q);
    const facts = factsOf(q);
    const s = one(SITUATIONS, facts);
    seen.add(s.re);
    expect(s.factor, facts).toBeDefined();
    expect(answerText(q), facts).toBe(s.factor);
    expect(keyText(q), facts).toBe(s.slip);
    for (const o of q.options) expect(FACTORS).toContain(o.text);
    // The question names the party whose consent is in issue.
    if (s.status === 'voidable') expect(q.prompt.text).toContain(`affects the consent of ${s.re.exec(facts)?.[s.who ?? 1]}?`);
  }
  expect(seen.size, id).toBe(wanted);
}

// ---------------------------------------------------------------- long answers

interface LongRule {
  re: RegExp;
  conclusion: RegExp;
  variation: RegExp;
}

function probeLong(id: string, rules: LongRule[]) {
  const seen = new Set<RegExp>();
  for (const seed of SEEDS) {
    const q = build<LongQuestion>(id, seed);
    const r = one(rules, q.prompt.text);
    seen.add(r.re);
    expect(q.marks).toBe(7);
    expect(q.conventions).toContain(LONG_ACT);
    expect(q.prompt.text).toMatch(/What would be your answer if[ ,]/);
    expect(q.steps.map((s) => [s.text.split(':')[0], s.marks])).toEqual([
      ['Provision', 1],
      ['Provision', 1],
      ['Facts applied', 1],
      ['Facts applied', 1],
      ['Conclusion', 1],
      ['Variation', 1],
      ['Variation conclusion', 1],
    ]);
    expect(q.steps[0]?.text).toMatch(/Section \d/);
    expect(q.steps[4]?.text, q.prompt.text).toMatch(r.conclusion);
    expect(q.steps[6]?.text, q.prompt.text).toMatch(r.variation);
    expect(q.explanation).toContain(' On the changed facts: ');
  }
  expect(seen.size, id).toBe(rules.length);
}

// ---------------------------------------------------------------- necessaries

const NECESSARY = /^(Textbooks prescribed|Medicines prescribed|Two sets of ordinary winter clothing|Hostel mess charges|Spectacles prescribed)/;
const LUXURY = /^(A gold chain|A gaming console|A designer wristwatch|A high-end music system)/;

function readTable(q: Question) {
  const t = q.prompt.tables?.[0];
  if (!t) throw new Error('no table');
  expect(t.head).toEqual(['Item', 'Price charged', 'Reasonable value']);
  return t.rows.map(([label = '', charged = '', reasonable = '']) => {
    const nec = NECESSARY.test(label);
    expect(nec || LUXURY.test(label), label).toBe(true);
    return { label, nec, charged: rupees(charged), reasonable: rupees(reasonable) };
  });
}

function figures(rows: ReturnType<typeof readTable>) {
  let nec = 0;
  let necCharged = 0;
  let all = 0;
  let allCharged = 0;
  for (const r of rows) {
    all += r.reasonable;
    allCharged += r.charged;
    if (r.nec) {
      nec += r.reasonable;
      necCharged += r.charged;
    }
  }
  return { nec, necCharged, all, allCharged };
}

// ================================================================ the probe

describe('L04 probe: capacity (c1, c2)', () => {
  it('mcq-minor-position: the position of a minor in each situation', () => {
    probeMcq(
      'L04.mcq-minor-position',
      [
        { re: rx(`^${N}, aged 16, borrowed .* On turning 18, .* confirming the debt`), answer: /cannot recover: the loan agreement was void from the start, and a minor’s agreement cannot be ratified/, key: /ratified the agreement on attaining majority/ },
        { re: rx(`^${N}, aged 17, obtained a loan .* by falsely stating in writing an age of 19`), answer: /cannot enforce the loan: the false statement of age does not make/, key: /cannot plead minority after lying about age/ },
        { re: rx(`^${N}, aged 16, lent ₹ [\\d,]+ to ${N}, an adult`), answer: (m) => `${m[1]}, acting through a guardian, can recover: a minor may be a promisee and can enforce a promise made in the minor’s favour.`, key: /an agreement with a minor is void for every party/ },
        { re: rx(`^${N}, aged 17, is studying .* provided .* with food and lodging`), answer: /can recover a reasonable price for the food and lodging out of the property of .* not personally liable/, key: /can sue .* personally for the bill/ },
        { re: rx(`^${N}, aged 17, agreed to sell a plot`), answer: /^The court will not order performance: the agreement is void because .* is a minor\.$/, key: /because the price is fair/ },
      ],
      [ACT, MINOR],
    );
  });

  it('tf-minor: each statement judged by the rules on minors', () => {
    probeTf(
      'L04.tf-minor',
      [
        { re: /at the age of 16 stays void even if .* confirms it after turning 18/, verdict: true },
        { re: /^A supplier of necessaries to .*, a minor, can be reimbursed out of the property .* but cannot hold .* personally liable/, verdict: true },
        { re: /falsely claiming to be an adult is still not bound/, verdict: true },
        { re: /^A minor can be a promisee/, verdict: true },
        { re: /^An agreement made by a minor is voidable/, verdict: false },
        { re: /is stopped from pleading minority and must repay/, verdict: false },
        { re: /^The parents of .* are personally liable/, verdict: false },
        { re: /can recover whatever price was agreed/, verdict: false },
      ],
      [ACT, MINOR],
    );
  });

  it('mcq-necessaries-amount: the reasonable value of the necessaries only, every item drawn', () => {
    const labels = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L04.mcq-necessaries-amount', seed);
      mcqForm(q);
      const rows = readTable(q);
      rows.forEach((r) => labels.add(r.label));
      expect(rows.filter((r) => !r.nec)).toHaveLength(1);
      const f = figures(rows);
      const fd = rupees(/a fixed deposit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1] ?? '');
      expect(fd).toBeGreaterThan(f.allCharged);
      expect(rupees(answerText(q))).toBe(f.nec);
      expect(rupees(keyText(q))).toBe(f.necCharged);
      expect(f.necCharged).toBeGreaterThan(f.nec);
      for (const o of q.options.filter((x) => x.id !== q.answer)) {
        if (o.text !== 'Nothing') expect([f.necCharged, f.all, f.allCharged]).toContain(rupees(o.text));
      }
      expect(q.conventions.join(' ')).toMatch(/goods and services suited to the condition in life/);
    }
    expect(labels.size).toBe(9);
  });

  it('set-necessaries-case: recovery capped at the property, both branches, every slip a named figure', () => {
    const branches = new Set<string>();
    for (const seed of MANY) {
      const q = build<SetQuestion>('L04.set-necessaries-case', seed);
      expect(q.marks).toBe(7);
      const rows = readTable(q);
      const f = figures(rows);
      const savings = rupees(/a balance of (₹ [\d,]+)\./.exec(q.prompt.text)?.[1] ?? '');
      const [tf, lux, num, np] = q.items as [TfQuestion, McqQuestion, NumericQuestion, McqQuestion];
      expect(tf.answer).toBe(false);
      mcqForm(lux);
      expect(LUXURY.test(answerText(lux))).toBe(true);
      expect(rows.find((r) => !r.nec)?.label).toBe(answerText(lux));
      const capped = savings < f.nec;
      branches.add(capped ? 'capped' : 'covered');
      expect(num.answer).toBe(Math.min(savings, f.nec));
      expect(num.tolerance).toBe(0);
      const key = num.errors.find((e) => e.key === true)?.value;
      expect(key).toBe(capped ? f.nec : f.necCharged);
      const slips = capped ? [f.nec, f.necCharged, f.all] : [f.necCharged, Math.min(savings, f.all), Math.min(savings, f.allCharged)];
      for (const e of num.errors) {
        expect(slips).toContain(e.value);
        expect(e.value).not.toBe(num.answer);
      }
      mcqForm(np);
      expect(answerText(np)).toMatch(/^Nothing, because the claim lies only against the property of /);
      expect(keyText(np)).toMatch(/personally$/);
    }
    expect([...branches].sort()).toEqual(['capped', 'covered']);
  });

  it('long-minor-agreement: conclusion and variation conclusion for each case', () => {
    probeLong('L04.long-minor-agreement', [
      { re: /by stating in writing an age of 19/, conclusion: /^Conclusion: .* cannot recover the loan of ₹ [\d,]+ from /, variation: /could order .* to restore the ₹ [\d,]+ still held in the account/ },
      { re: /at the age of 16 and signed a promissory note/, conclusion: /^Conclusion: The suit of .* on the note fails/, variation: /would succeed and could recover/ },
      { re: /an orphan living alone/, conclusion: /can recover the reasonable value of ₹ [\d,]+ out of the property of .* but cannot obtain a personal decree/, variation: /could recover nothing from/ },
    ]);
  });

  it('mcq-sound-mind: the state of mind at the time of contracting decides', () => {
    probeMcq(
      'L04.mcq-sound-mind',
      [
        { re: /has lucid intervals\. During one such interval/, answer: /^Yes: a person who is usually of unsound mind may contract while of sound mind\.$/, key: /^No: a patient of a mental hospital can never/ },
        { re: /a sane businessperson, signs .* while so drunk/, answer: /^No: .* so the agreement is void\.$/, key: /is usually of sound mind, so the agreement binds/ },
        { re: /while delirious from it, signs/, answer: /^No: while delirious .* void\.$/, key: /^Yes: a fever does not make/ },
        { re: /is slow at arithmetic but fully understands/, answer: /^Yes: .* can understand the contract and form a rational judgement/, key: /below-average intelligence is of unsound mind/ },
        { re: /mental disability since birth and has never been able to understand/, answer: /^No: .* void\.$/, key: /voidable at the option of/ },
      ],
      [ACT],
    );
  });

  it('mcq-disqualified: what each disqualification covers', () => {
    probeMcq(
      'L04.mcq-disqualified',
      [
        { re: /a national of a country at war with India .* without any permission/, answer: /^The agreement is void: during a war, an alien enemy cannot contract/, key: /any foreigner may freely contract/ },
        { re: /the ambassador of a foreign country/, answer: /could make the contract, but .* cannot sue .* without the consent of the Central Government/, key: /an ambassador has no capacity to contract/ },
        { re: /is serving a sentence of imprisonment/, answer: /cannot enter into this contract while undergoing the sentence; the incapacity ends when the sentence ends/, key: /imprisonment does not affect the capacity/ },
        { re: /has been declared insolvent/, answer: /cannot make this contract: an insolvent cannot deal with property that has vested/, key: /keeps full control of the property/ },
        { re: /a company whose memorandum allows it only to run hotels/, answer: /^The agreement is void, because it is beyond the objects/, key: /shareholders later approve it/ },
      ],
      [ACT],
    );
  });

  it('tf-capacity: each statement judged by Section 12 and the disqualifications', () => {
    probeTf(
      'L04.tf-capacity',
      [
        { re: /usually of unsound mind, but occasionally of sound mind, may make a contract when of sound mind/, verdict: true },
        { re: /usually of sound mind, but occasionally of unsound mind, may not make a contract when of unsound mind/, verdict: true },
        { re: /^A supplier of necessaries to .*, a person of unsound mind, can be reimbursed/, verdict: true },
        { re: /^A convict cannot enter into a contract while undergoing a sentence/, verdict: true },
        { re: /made by a person of unsound mind is voidable/, verdict: false },
        { re: /can never make a valid contract, even during a lucid interval/, verdict: false },
        { re: /at least average intelligence/, verdict: false },
        { re: /beyond the objects in its memorandum valid by having all its shareholders approve/, verdict: false },
      ],
      [ACT],
    );
  });
});

describe('L04 probe: free consent (c3, c4, c5, c8)', () => {
  it('mcq-coercion-or-undue-influence: every coercion and undue influence situation', () => {
    probeFactor('L04.mcq-coercion-or-undue-influence', 6);
  });

  it('mcq-presumed-domination: domination is presumed only for authority or trust, and spouses are always the key slip', () => {
    const PRESUMED = /is the (spiritual guide|doctor treating|lawyer acting|trustee of a trust|guardian) /;
    const NOT = /is (the spouse|the landlord|a creditor|the shopkeeper) /;
    const rights = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L04.mcq-presumed-domination', seed);
      mcqForm(q);
      const names = /^In which of these cases is (.+?) presumed by law to be in a position to dominate the will of (.+?)\?$/.exec(q.prompt.text);
      expect(names).not.toBeNull();
      const presumed = q.options.filter((o) => PRESUMED.test(o.text));
      expect(presumed).toHaveLength(1);
      expect(q.options.filter((o) => NOT.test(o.text))).toHaveLength(3);
      expect(presumed[0]?.id).toBe(q.answer);
      rights.add(PRESUMED.exec(answerText(q))?.[1] ?? '');
      for (const o of q.options) expect(o.text.startsWith(`${names?.[1]} is `) && o.text.includes(` ${names?.[2]}`), o.text).toBe(true);
      expect(keyText(q)).toMatch(/is the spouse of/);
    }
    expect(rights.size).toBe(5);
  });

  it('tf-coercion-undue-influence: each statement judged by Sections 15, 16 and 19A', () => {
    probeTf(
      'L04.tf-coercion-undue-influence',
      [
        { re: /^Coercion may be used by a person who is not a party/, verdict: true },
        { re: /refuses to return goods belonging to .* unless .* signs a new agreement/, verdict: true },
        { re: /court may set it aside absolutely or on terms it thinks just/, verdict: true },
        { re: /appears unconscionable, .* must prove that undue influence was not used/, verdict: true },
        { re: /^Coercion is committed only when the threat comes from the other party/, verdict: false },
        { re: /threatened to burn down the shop .* is void\.$/, verdict: false },
        { re: /presumes that one spouse/, verdict: false },
        { re: /^Undue influence requires a threat/, verdict: false },
      ],
      [ACT],
    );
  });

  it('long-coercion-undue-influence: conclusion and variation conclusion for each case', () => {
    probeLong('L04.long-coercion-undue-influence', [
      { re: /threatened to set fire to the godown/, conclusion: /^Conclusion: .* is not bound: the agreement is voidable at the option of/, variation: /would still be voidable at the option of/ },
      { re: /aged 84 and weak after a long illness/, conclusion: /the sale is voidable at the option of .* set it aside/, variation: /would be valid and binding/ },
    ]);
  });

  it('mcq-fraud-or-misrepresentation: knowledge, honest belief, silence and opinion', () => {
    probeFactor('L04.mcq-fraud-or-misrepresentation', 8);
  });

  it('tf-fraud-misrepresentation: each statement judged by Sections 17, 18 and 19', () => {
    probeTf(
      'L04.tf-fraud-misrepresentation',
      [
        { re: /^Mere silence about facts .* is not fraud, unless/, verdict: true },
        { re: /buys goods from .* on credit, never intending to pay/, verdict: true },
        { re: /^Misrepresentation differs from fraud because/, verdict: true },
        { re: /caused by fraud may rescind the contract and may also claim damages/, verdict: true },
        { re: /^Every statement of opinion/, verdict: false },
        { re: /caused by misrepresentation is void from the start/, verdict: false },
        { re: /hiding a defect in goods .* is not fraud/, verdict: false },
        { re: /says nothing about it always commits fraud/, verdict: false },
      ],
      [ACT],
    );
  });

  it('mcq-consent-remedy: the remedy follows the factor, and ordinary diligence bars avoidance', () => {
    probeMcq(
      'L04.mcq-consent-remedy',
      [
        { re: /stating that the car has never been in an accident, though .* knows/, answer: /^Rescind the contract and claim damages, or affirm it/, key: /^Rescind the contract, but claim no damages\.$/ },
        { re: /packing machine .* honestly relying/, answer: /^Rescind the contract, or affirm it .* but not claim damages for fraud\.$/, key: /claim damages for fraud\.$/ },
        { re: /honestly says that its carpet area .* which .* read before signing, gives the carpet area/, answer: /cannot avoid the contract, because .* ordinary diligence/, key: /^Rescind the contract for misrepresentation\.$/ },
        { re: /aged 84 and weak/, answer: /^Ask the court to set the agreement aside/, key: /void from the start/ },
      ],
      [ACT],
    );
  });

  it('long-fraud-misrepresentation: conclusion and variation conclusion for each case', () => {
    probeLong('L04.long-fraud-misrepresentation', [
      { re: /knew that the car had been badly damaged/, conclusion: /voidable at the option of .* rescind it and claim damages/, variation: /could not claim damages for fraud/ },
      { re: /knew that its gearbox was weak but said nothing/, conclusion: /is not right: there was no fraud/, variation: /would be right: .* also claim damages/ },
      { re: /honestly relying on an old brochure/, conclusion: /may rescind .* but cannot claim damages for fraud/, variation: /rescind the contract and also claim damages for fraud/ },
    ]);
  });

  it('mcq-mistake-effect: shared, one-sided, legal, foreign-law and value mistakes', () => {
    probeStatus('L04.mcq-mistake-effect', 6);
  });

  it('tf-mistake: each statement judged by Sections 20 to 22', () => {
    probeTf(
      'L04.tf-mistake',
      [
        { re: /^Where both parties .* essential to the agreement, the agreement is void\.$/, verdict: true },
        { re: /^A contract is not voidable merely because .* alone/, verdict: true },
        { re: /law not in force in India has the same effect as a mistake of fact/, verdict: true },
        { re: /^An erroneous opinion of both parties about the value .* is not a mistake/, verdict: true },
        { re: /^A contract is voidable at the option of .* where .* alone was mistaken/, verdict: false },
        { re: /makes the agreement voidable\.$/, verdict: false },
        { re: /law in force in India is void/, verdict: false },
        { re: /later found to be worth far less, the sale is void/, verdict: false },
      ],
      [ACT],
    );
  });

  it('mcq-void-or-voidable: every situation of the bank, with the right party holding the option', () => {
    probeStatus('L04.mcq-void-or-voidable', SITUATIONS.length);
  });

  it('tf-void-or-voidable: each statement judged by the void and voidable rules', () => {
    probeTf(
      'L04.tf-void-or-voidable',
      [
        { re: /made with a minor is void, while a contract caused by coercion is voidable/, verdict: true },
        { re: /because of fraud by .* remains valid until .* chooses to avoid it/, verdict: true },
        { re: /^A contract induced by undue influence is voidable at the option/, verdict: true },
        { re: /by way of wager between .* is void\.$/, verdict: true },
        { re: /caused by misrepresentation is void from the start/, verdict: false },
        { re: /person of unsound mind is voidable/, verdict: false },
        { re: /threatened .* can be avoided by/, verdict: false },
        { re: /unlawful is voidable at the option of either party/, verdict: false },
      ],
      [ACT, MINOR],
    );
  });

  it('set-consent-case: three different factors, each status with the right party, and no name shared across agreements', () => {
    const seen = new Set<RegExp>();
    for (const seed of MANY) {
      const q = build<SetQuestion>('L04.set-consent-case', seed);
      expect(q.marks).toBe(6);
      const blocks = q.prompt.text.split('\n\n').slice(1);
      expect(blocks).toHaveLength(3);
      const factors: string[] = [];
      const namesBy: Set<string>[] = [];
      blocks.forEach((block, i) => {
        const part = ['(a)', '(b)', '(c)'][i] ?? '';
        expect(block.startsWith(`${part} `)).toBe(true);
        const facts = block.slice(part.length + 1);
        const s = one(SITUATIONS, facts);
        seen.add(s.re);
        const f = q.items[2 * i] as McqQuestion;
        const st = q.items[2 * i + 1] as McqQuestion;
        mcqForm(f);
        mcqForm(st);
        expect(answerText(f), facts).toBe(s.factor);
        expect(keyText(f), facts).toBe(s.slip);
        expect(answerText(st), facts).toBe(expectedStatus(s, facts));
        factors.push(s.factor ?? '');
        namesBy.push(new Set(facts.match(/[A-Z][a-z]+ [A-Z][a-z]+/g) ?? []));
      });
      expect(new Set(factors).size).toBe(3);
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) for (const n of namesBy[i] ?? []) expect(namesBy[j]?.has(n), `${n} in two agreements`).toBe(false);
    }
    expect(seen.size).toBe(SITUATIONS.filter((s) => s.factor !== undefined).length);
  });
});

describe('L04 probe: legality and void agreements (c6, c7)', () => {
  it('mcq-unlawful-object: exactly one option has an unlawful object or consideration', () => {
    const UNLAWFUL = [/for arranging a marriage for/, /using the influence of .* with officials/, /never to plead the law of limitation/, /selling fake gold coins as genuine/, /illegal gambling den/, /work for .* without pay for five years/];
    const seen = new Set<RegExp>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L04.mcq-unlawful-object', seed);
      mcqForm(q);
      const hits = q.options.filter((o) => UNLAWFUL.some((r) => r.test(o.text)));
      expect(hits).toHaveLength(1);
      expect(hits[0]?.id).toBe(q.answer);
      UNLAWFUL.forEach((r) => r.test(answerText(q)) && seen.add(r));
    }
    expect(seen.size).toBe(UNLAWFUL.length);
  });

  it('tf-lawful-object: each statement judged by Sections 23 and 24', () => {
    probeTf(
      'L04.tf-lawful-object',
      [
        { re: /opposed to public policy is void/, verdict: true },
        { re: /knowing that .* will use it for an unlawful purpose, .* cannot recover the agreed rent/, verdict: true },
        { re: /^Where any part of a single consideration .* the whole agreement is void/, verdict: true },
        { re: /fee for arranging a marriage .* is void/, verdict: true },
        { re: /unlawful object is voidable/, verdict: false },
        { re: /enforced for the lawful part/, verdict: false },
        { re: /only if its object is a crime/, verdict: false },
        { re: /a lawyer, a fee for defending .* is void/, verdict: false },
      ],
      [ACT],
    );
  });

  it('mcq-expressly-void: the section that makes each agreement void, with "valid" as the key slip', () => {
    const valid = /^None: the agreement is valid$/;
    probeMcq(
      'L04.mcq-expressly-void',
      [
        { re: /an adult, ₹ [\d,]+ if .* never marries/, answer: /^Restraint of marriage \(Section 26\)$/, key: valid },
        { re: /a tailor in .* never work as a tailor again/, answer: /^Restraint of trade \(Section 27\)$/, key: valid },
        { re: /after leaving the service of .* will not work for any other firm/, answer: /^Restraint of trade \(Section 27\)$/, key: valid },
        { re: /must be filed in court within one month .* the claim is lost/, answer: /^Restraint of legal proceedings \(Section 28\)$/, key: valid },
        { re: /sells several kinds of edible oil.* without saying which oil/, answer: /^Uncertainty \(Section 29\)$/, key: valid },
        { re: /if India wins its next cricket match/, answer: /^Wagering \(Section 30\)$/, key: valid },
        { re: /No share is ever to be bought, sold or delivered/, answer: /^Wagering \(Section 30\)$/, key: valid },
      ],
      [ACT],
    );
  });

  it('mcq-void-agreement-exceptions: each exception applied, and the two restraints no exception saves', () => {
    probeMcq(
      'L04.mcq-void-agreement-exceptions',
      [
        { re: /sells the goodwill of a sweet shop .* within the city limits .* for three years/, answer: /^Valid: the seller of goodwill/, key: /^Void: every agreement in restraint of trade/ },
        { re: /will be referred to arbitration/, answer: /^Valid: an agreement to refer disputes to arbitration/, key: /^Void: it restrains the parties from going to court/ },
        { re: /the guardian of .*, aged 15, .* not married before turning 18/, answer: /^Valid: Section 26 does not make void a restraint on the marriage of a minor/, key: /^Void: every agreement in restraint of marriage/ },
        { re: /riding club contribute towards a prize of ₹ [\d,]+ to be awarded to the winner of a horse race/, answer: /^Valid: a contribution towards a prize of ₹ 500 or more/, key: /^Void: it is a wager on a horse race/ },
        { re: /not to work for any competitor .* while in the service of/, answer: /^Valid: an agreement not to serve others during the term of employment/, key: /^Void under Section 27/ },
        { re: /after leaving the service of .* will not work for any other firm/, answer: /^Void: a restraint on working after the service ends/, key: /signed it freely/ },
        { re: /crossword competition .* decided by skill/, answer: /^Valid: a competition whose prize depends on skill is not a wager/, key: /^Void: every prize competition is a wager/ },
        { re: /insures a factory owned by/, answer: /^Valid: a contract of insurance is not a wager/, key: /^Void: it is a wager on whether a fire happens/ },
        { re: /must be filed in court within one month .* the claim is lost/, answer: /^Void: a clause that ends a right to sue after a set period/, key: /any time limit they like/ },
      ],
      [ACT],
    );
  });

  it('tf-void-agreements: each statement judged by Sections 26 to 30 and their exceptions', () => {
    probeTf(
      'L04.tf-void-agreements',
      [
        { re: /seller of goodwill agrees not to carry on a similar business within specified local limits is valid/, verdict: true },
        { re: /refer disputes that may arise in future to arbitration is not void/, verdict: true },
        { re: /restraint of the marriage of a minor is not void/, verdict: true },
        { re: /not certain, or capable of being made certain, is void/, verdict: true },
        { re: /not to take up a similar job anywhere in India after leaving .* is valid/, verdict: false },
        { re: /wagering agreement .* is voidable at the option of the loser/, verdict: false },
        { re: /ends all rights to sue one month after a dispute arises is valid/, verdict: false },
        { re: /subscription .* towards a prize of ₹ [\d,]+ for the winner of a horse race is void as a wager/, verdict: false },
      ],
      [ACT],
    );
  });

  it('set-sale-clauses-case: each clause judged on its own, the tf names a void restraint, and the sale stands', () => {
    const CLAUSE: { re: RegExp; head: string }[] = [
      { re: /will not run a printing business within the municipal limits of .* for three years/, head: 'Valid' },
      { re: /will not run a business of any kind anywhere in India for the rest of the life/, head: 'Void: restraint of trade' },
      { re: /will be referred to arbitration/, head: 'Valid' },
      { re: /may sue on this agreement after one month from the date of sale/, head: 'Void: restraint of legal proceedings' },
      { re: /a further bonus of "a fair amount"/, head: 'Void: uncertainty' },
      { re: /employees of the press will continue in service/, head: 'Valid' },
    ];
    const seen = new Set<RegExp>();
    for (const seed of MANY) {
      const q = build<SetQuestion>('L04.set-sale-clauses-case', seed);
      expect(q.marks).toBe(6);
      expect(q.prompt.text).toMatch(/with its goodwill, to .* will carry on the printing business/);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(rows).toHaveLength(4);
      const heads = rows.map((r, i) => {
        const c = one(CLAUSE, r[1] ?? '');
        seen.add(c.re);
        const item = q.items[i] as McqQuestion;
        mcqForm(item);
        expect(item.prompt.text).toBe(`Is clause ${i + 1} valid or void?`);
        expect(answerText(item), r[1]).toBe(c.head);
        // A void clause's key slip is calling it valid; a valid clause's is calling it void.
        expect(keyText(item) === 'Valid', r[1]).toBe(c.head !== 'Valid');
        for (const e of item.errors) expect(e.mistake).not.toMatch(/^Chose /);
        return c.head;
      });
      const tf = q.items[4] as TfQuestion;
      expect(tf.answer).toBe(false);
      const n = Number(/Because clause (\d) is void/.exec(tf.prompt.text)?.[1]);
      expect(['Void: restraint of trade', 'Void: restraint of legal proceedings']).toContain(heads[n - 1]);
      expect(heads).toContain('Valid');
    }
    expect(seen.size).toBe(CLAUSE.length);
  });

  it('long-void-agreements: conclusion and variation conclusion for each case', () => {
    probeLong('L04.long-void-agreements', [
      { re: /sold the goodwill of a sweet shop/, conclusion: /is valid under the exception, so .* can enforce it/, variation: /would be void, and .* could not stop/ },
      { re: /worked as a sales manager for .*, who runs a trading firm/, conclusion: /void under Section 27, so .* cannot stop/, variation: /would be valid, and .* could stop .* during the employment/ },
      { re: /if India won its next cricket match/, conclusion: /a wager and void under Section 30, so .* cannot recover/, variation: /would not be void, so the contribution .* could be recovered/ },
    ]);
  });
});

describe('L04 probe: coverage', () => {
  it('probed every template of the topic', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
