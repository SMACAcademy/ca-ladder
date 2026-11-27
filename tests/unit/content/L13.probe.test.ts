/**
 * Examiner probe for L13. Every answer is re-derived from the printed question alone, by a rule table
 * written here (the Sale of Goods Act, 1930 as the examiner reads it), for seeds 1000 to 1300 of every
 * template. Nothing from the generator files is imported except the template list. Each test records
 * which case of its bank (scenario, statement and verdict, variant) every seed took, and fails if a case
 * the template can produce never appears.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/L/L13';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const SGA = 'Answer under the Sale of Goods Act, 1930.';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const toNum = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const rupee = (n: number) => `₹ ${n.toLocaleString('en-IN')}`;

/** Every printed date as a sortable number, in order. */
function dates(text: string): number[] {
  return [...text.matchAll(/(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/g)].map(
    (m) => Number(m[3]) * 10000 + (MONTHS.indexOf(m[2] ?? '') + 1) * 100 + Number(m[1]),
  );
}
const dateOf = (s: string) => dates(s)[0] ?? NaN;
const rising = (xs: number[]) => xs.every((x, i) => i === 0 || (xs[i - 1] ?? Infinity) < x);

/** The number (with Indian grouping) captured by the first group of `re`. */
function num(text: string, re: RegExp): number {
  const m = re.exec(text);
  if (!m) throw new Error(`no match for ${re} in: ${text}`);
  return toNum(m[1]);
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const wrongTexts = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
const statementOf = (text: string) => {
  const body = text.replace(/^\([a-d]\) /, '');
  if (!body.startsWith(`${TF_ASK}\n\n`)) throw new Error(`not a true/false prompt: ${text}`);
  return body.slice(TF_ASK.length + 2);
};

/** Shape checks every multiple-choice question must pass, whatever the answer. */
function mcqShape(q: McqQuestion, id: string) {
  expect(q.options.length, id).toBe(4);
  expect(new Set(q.options.map((o) => o.text)).size, id).toBe(4);
  const ids = q.options.map((o) => o.id);
  expect(q.errors.length, id).toBe(3);
  expect(q.errors.filter((e) => e.key === true).length, id).toBe(1);
  for (const e of q.errors) {
    expect(ids, id).toContain(e.value);
    expect(e.value, id).not.toBe(q.answer);
    expect(e.why.length, id).toBeGreaterThan(20);
  }
}

/** Every numeric wrong answer is the exact figure its named mistake produces. */
function numErrors(q: Pick<NumericQuestion, 'errors' | 'answer'>, slips: Record<string, number>, id: string) {
  expect(q.errors.some((e) => e.key === true), id).toBe(true);
  for (const e of q.errors) {
    const want = slips[e.mistake];
    expect(want, `${id}: unexpected mistake "${e.mistake}"`).toBeDefined();
    expect(e.value, `${id}: ${e.mistake}`).toBe(want);
    expect(e.value, id).not.toBe(q.answer);
  }
}

// ---------------------------------------------------------------- true/false rule tables

type Rule = [string, RegExp, boolean];

/** Judge a statement by the table: exactly one rule must match, and its verdict is the law. */
function judge(table: Rule[], statement: string, id: string): string {
  const hits = table.filter(([, re]) => re.test(statement));
  expect(hits.length, `${id}: ${statement}`).toBe(1);
  return hits[0]?.[0] ?? '';
}
const verdictOf = (table: Rule[], name: string) => table.find(([n]) => n === name)?.[2];

function checkTf(q: TfQuestion, table: Rule[], id: string): string {
  const name = judge(table, statementOf(q.prompt.text), id);
  expect(q.answer, `${id}: ${name}`).toBe(verdictOf(table, name));
  expect(q.errors.length, id).toBe(1);
  expect(q.errors[0]?.value, id).toBe(!q.answer);
  expect(q.errors[0]?.key, id).toBe(true);
  expect(q.reason, id).toMatch(/Section \d+/);
  return name;
}

function probeTf(id: string, table: Rule[]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) seen.add(checkTf(build<TfQuestion>(id, seed), table, `${id} seed ${seed}`));
  expect([...seen].sort(), id).toEqual(table.map(([n]) => n).sort());
}

const PROPERTY: Rule[] = [
  ['s18-true', /out of a larger stock, without separating them, no property in any bag passes .+ until the goods are ascertained\.$/, true],
  ['s18-false', /without separating them, the property in one hundred bags passes .+ as soon as the contract is made\.$/, false],
  ['s20-true', /in a deliverable state by an unconditional contract, the property passes when the contract is made, even though payment/, true],
  ['s20-false', /in a deliverable state by an unconditional contract, the property passes only when .+ pays the price/, false],
  ['s21-true', /must repair to put it into a deliverable state, the property does not pass until the repair is done and .+ has notice/, true],
  ['s21-false', /must repair .+ the property passes when the contract is made, before the repair is done\.$/, false],
  ['s22-true', /must weigh to find the price, the property does not pass until the weighing is done and .+ has notice/, true],
  ['s22-false', /must weigh to find the price, the property passes as soon as .+ weighs the heap, even if .+ has not been told\.$/, false],
  ['s19-true', /the property passes at the time the parties intend it to pass/, true],
  ['s19-false', /the property always passes on delivery, whatever the parties intend\.$/, false],
];

const APPROPRIATION: Rule[] = [
  ['assent-either', /may be express or implied, and may be given either before or after/, true],
  ['assent-express', /must be express, and must be given after/, false],
  ['carrier-true', /does not reserve the right of disposal, .+ is taken to have unconditionally appropriated/, true],
  ['carrier-false', /does not reserve the right of disposal, the goods are not appropriated to the contract until they reach/, false],
  ['bol-true', /bill of lading .+ is prima facie taken to reserve the right of disposal\.$/, true],
  ['bol-false', /bill of lading .+ the property passes to .+ on shipment, whatever the terms/, false],
  ['aside-true', /^Where .+ merely sets aside goods for .+ in the godown of .+, without the assent of .+, the property in them does not pass to .+\.$/, true],
  ['aside-false', /^Where .+ merely sets aside goods for .+ in the godown of .+, without the assent of .+, the property in them passes to .+\.$/, false],
  ['deliverable-true', /the goods must be in a deliverable state when they are appropriated/, true],
  ['deliverable-false', /the goods need not be in a deliverable state/, false],
];

const APPROVAL: Rule[] = [
  ['resale-true', /holding goods of .+ on sale or return, sells them to a customer, the property passes to .+ at that point\.$/, true],
  ['resale-false', /sells them to a customer, the property stays with .+ until .+ tells/, false],
  ['fixed-true', /beyond the time fixed for their return, without giving notice of rejection, the property passes to .+ when that time expires\.$/, true],
  ['fixed-false', /beyond the time fixed .+ the property stays with .+ because .+ never approved/, false],
  ['reasonable-true', /no time is fixed .+ the property passes to .+ on the expiry of a reasonable time/, true],
  ['reasonable-false', /no time is fixed .+ may keep them as long as .+ likes/, false],
  ['remain-true', /^Until .+ approves, adopts the transaction or keeps them too long, goods delivered by .+ on approval remain the property of/, true],
  ['remain-false', /on approval become the property of .+ as soon as they are delivered\.$/, false],
];

const RISK: Rule[] = [
  ['follows-true', /^Once the property .+ has passed .+ the goods are at the risk of .+, whether delivery has been made or not\.$/, true],
  ['follows-false', /^Even after the property .+ stay at the risk of .+ until they are delivered/, false],
  ['fault-true', /delayed through the fault of .+, the goods are at the risk of .+ for any loss that would not have happened but for that fault, even if the property has passed/, true],
  ['fault-false', /delayed through the fault of .+, the goods are still at the risk of .+ for every loss/, false],
  ['agree-true', /may agree that the risk passes to .+ at a different time from the property\.$/, true],
  ['agree-false', /^The risk always passes .+ at the same time as the property, whatever .+ agree\.$/, false],
  ['bailee-true', /remains responsible as a bailee for taking reasonable care/, true],
  ['bailee-false', /owes no duty of care at all/, false],
];

const TITLE: Rule[] = [
  ['notice-true', /a mercantile agent selling .+ without authority, gets no protection if the buyer knew/, true],
  ['notice-false', /a mercantile agent selling .+ without authority, gets a good title even if the buyer knew/, false],
  ['consent-true', /applies only where .+ was in possession of the goods of .+ with the consent of/, true],
  ['consent-false', /applies even where .+ obtained possession of the goods of .+ without the consent of/, false],
  ['rescind-true', /rescinds the voidable contract .+ a buyer from .+ gets no title, even in good faith\.$/, true],
  ['rescind-false', /rescinds the voidable contract .+ still gets a good title/, false],
  ['stolen-true', /buys stolen goods .+ gets no title as against/, true],
  ['stolen-false', /buys stolen goods .+ gets a good title as against/, false],
  ['bip-true', /obtained possession of them with the consent of .+, can pass a good title to a buyer in good faith even before/, true],
  ['bip-false', /obtained possession of them with the consent of .+, cannot pass any title to anyone until/, false],
];

const DELIVERY: Rule[] = [
  ['s33-true', /may be made by doing anything that the parties agree/, true],
  ['s33-false', /can be made only by physically handing the goods themselves/, false],
  ['s34-true', /part of the goods, in progress of the delivery of the whole, has the same effect as a delivery of the whole, unless/, true],
  ['s34-false', /part of the goods never counts as a delivery of the remainder/, false],
  ['s39-true', /hands them to a carrier for transmission to .+, that is prima facie a delivery of the goods to/, true],
  ['s39-false', /hands them to a carrier for transmission to .+, the goods are not delivered to .+ until the carrier hands them over/, false],
  ['s40-true', /at its own risk at a distant place, .+ must still bear the risk of deterioration necessarily incident/, true],
  ['s40-false', /at its own risk at a distant place, .+ bears every kind of deterioration in transit/, false],
  ['s36-3-true', /there is no delivery to .+ until the warehouse keeper acknowledges/, true],
  ['s36-3-false', /there is delivery to .+ as soon as .+ tells .+ that the goods may be collected/, false],
  ['s32-true', /delivery of the goods and payment of the price are concurrent conditions\.$/, true],
  ['s32-false', /must deliver the goods first and wait for .+ to pay the price afterwards/, false],
];

const ACCEPTANCE: Rule[] = [
  ['s38-1-true', /^Unless otherwise agreed, .+ is not bound to accept delivery of the goods .+ by instalments\.$/, true],
  ['s38-1-false', /^Even without any agreement for it, .+ is bound to accept delivery .+ by instalments\.$/, false],
  ['s38-2-true', /whether one defective instalment lets .+ treat the whole contract as repudiated depends on the terms/, true],
  ['s38-2-false', /one defective instalment always lets/, false],
  ['resell-true', /resells to a customer the goods delivered by .+, .+ is deemed to have accepted them\.$/, true],
  ['resell-false', /resells to a customer .+ may still reject them/, false],
  ['s43-true', /lawfully refuses to accept goods .+ need not return them/, true],
  ['s43-false', /lawfully refuses to accept goods .+ must carry them back/, false],
  ['s41-true', /has not previously examined .+ is not deemed to have accepted them until/, true],
  ['s41-false', /has not previously examined .+ is deemed to have accepted them as soon as they are delivered/, false],
  ['delay-true', /keeps goods delivered by .+ beyond a reasonable time without telling .+ that .+ rejects them, .+ is deemed to have accepted them\.$/, true],
  ['delay-false', /beyond a reasonable time .+ may still reject them at any time/, false],
];

/** Scenario cases for a multiple-choice bank: classify the facts, then the law gives the answer and the key slip. */
type Case = [string, RegExp, RegExp, RegExp];

function probeMcqCases(id: string, cases: Case[], extra?: (q: McqQuestion, name: string, seed: number) => void) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    const hits = cases.filter(([, facts]) => facts.test(q.prompt.text));
    expect(hits.length, `${id} seed ${seed}: ${q.prompt.text}`).toBe(1);
    const [name = '', , answer, key] = hits[0] ?? [];
    expect(answerText(q), `${id} seed ${seed} (${name})`).toMatch(answer as RegExp);
    expect(keyText(q), `${id} seed ${seed} (${name}) key`).toMatch(key as RegExp);
    for (const w of wrongTexts(q)) expect(w, `${id} seed ${seed}: a wrong option reaches the answer`).not.toMatch(answer as RegExp);
    expect(q.conventions[0]).toBe(SGA);
    mcqShape(q, `${id} seed ${seed}`);
    extra?.(q, name, seed);
    seen.add(name);
  }
  expect([...seen].sort(), id).toEqual(cases.map(([n]) => n).sort());
}

// ---------------------------------------------------------------- c1 to c3: passing of property

describe('L13 probe: passing of property (c1 to c3)', () => {
  it('mcq-property-rule: Sections 20 to 24 by the facts, every scenario', () =>
    probeMcqCases('L13.mcq-property-rule', [
      ['s20', /standing ready for use .+ by an unconditional contract/, /^When the contract is made/, /^When the buyer pays/],
      ['s21', /promised to repaint it and fit new tyres before handing it over/, /^When the seller has done what remains to be done and the buyer has notice of it$/, /^When the contract is made/],
      ['s22', /must weigh the heap to find the price/, /^When the seller has done what remains to be done and the buyer has notice of it$/, /^When the contract is made/],
      ['s23', /fifty quintals of wheat of a stated grade, to be taken from any stock/, /unconditionally appropriated to the contract .+ with the assent of the other$/, /^When the contract is made/],
      ['s24', /delivered a diamond necklace to .+ on approval/, /^When the buyer approves or adopts the transaction, or keeps the goods beyond the time for return/, /^When the goods are delivered/],
    ]));

  it('mcq-property-date: the notice date passes the property (Sections 21 and 22), both branches', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L13.mcq-property-date', seed);
      const t = q.prompt.text;
      const ds = dates(t);
      expect(ds.length, t).toBe(4);
      expect(rising(ds), t).toBe(true);
      const [made = 0, done = 0, told = 0, paid = 0] = ds;
      const branch = /finished the work on/.test(t) && /told .+ that the .+ was ready/.test(t) ? 'repair' : /weighed it on/.test(t) && /told .+ the weight and the price/.test(t) ? 'weigh' : '';
      expect(branch, t).not.toBe('');
      expect(dateOf(answerText(q)), `seed ${seed}`).toBe(told);
      expect(dateOf(keyText(q)), `seed ${seed}`).toBe(done);
      expect(q.options.map((o) => dateOf(o.text)).sort()).toEqual([made, done, told, paid].sort());
      expect(q.explanation).toContain(branch === 'repair' ? 'Section 21' : 'Section 22');
      mcqShape(q, `property-date ${seed}`);
      seen.add(branch);
    }
    expect([...seen].sort()).toEqual(['repair', 'weigh']);
  });

  it('tf-property-rules: every statement and both verdicts', () => probeTf('L13.tf-property-rules', PROPERTY));

  it('mcq-appropriation: assent, carrier, reserved right of disposal, unassented setting aside', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L13.mcq-appropriation', seed);
      const t = q.prompt.text;
      const ds = dates(t);
      expect(ds.length, t).toBe(3);
      expect(rising(ds), t).toBe(true);
      const [order = 0, second = 0, third = 0] = ds;
      expect(t).toMatch(/out of a much larger stock/);
      let kind: string;
      if (/on the terms that .+ would approve the lot chosen/.test(t) && /wrote back approving that lot/.test(t)) kind = 'assent';
      else if (/handed them to the railway, consigned to .+, without reserving any right of disposal/.test(t)) kind = 'carrier';
      else if (/taking the railway receipt made out to the order of .+, to be handed to .+ only against payment/.test(t) && /has not yet paid/.test(t)) kind = 'reserved';
      else if (/without telling .+, remaining free to use them for other customers/.test(t)) kind = 'unassented';
      else throw new Error(`unclassified: ${t}`);
      // Section 23(1) with assent: the date of assent. Section 23(2): the date of handing to the carrier.
      // Section 25 reservation not yet satisfied, or no assent at all: nothing has passed.
      const passed = kind === 'assent' ? third : kind === 'carrier' ? second : undefined;
      if (passed === undefined) expect(answerText(q), `seed ${seed}`).toBe('The property has not yet passed to the buyer');
      else expect(dateOf(answerText(q)), `seed ${seed}`).toBe(passed);
      const key = { assent: second, carrier: third, reserved: second, unassented: second }[kind];
      expect(dateOf(keyText(q)), `seed ${seed}`).toBe(key);
      expect(q.options.some((o) => dateOf(o.text) === order), `seed ${seed}: the order date is offered`).toBe(true);
      mcqShape(q, `appropriation ${seed}`);
      seen.add(kind);
    }
    expect([...seen].sort()).toEqual(['assent', 'carrier', 'reserved', 'unassented']);
  });

  it('tf-appropriation: every statement and both verdicts', () => probeTf('L13.tf-appropriation', APPROPRIATION));

  it('long-appropriation-case: 2/2/1/1/1, (a) seller bears the loss, (b) buyer pays qty × price', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L13.long-appropriation-case', seed);
      const t = q.prompt.text;
      const m = /^On [^,]+, (.+?) agreed to buy ([\d,]+) (\w+) of .+? from (.+?) at ₹ ([\d,]+) per \w+, to be taken from the stock of ([\d,]+) /.exec(t);
      expect(m, t).not.toBeNull();
      const [, B = '', qtyS, , S = '', priceS, stockS] = m ?? [];
      const qty = toNum(qtyS);
      expect(toNum(stockS) > qty, t).toBe(true);
      const at = t.indexOf('(b)');
      const base = dates(t.slice(0, at));
      expect(base.length).toBe(3);
      expect(rising(base)).toBe(true);
      const [made = 0, marked = 0, fire = 0] = base;
      expect(made < marked).toBe(true);
      expect(t.slice(0, at)).toMatch(/did not tell .+, and remained free to use them for other customers/);
      const partB = t.slice(at);
      let variant: string;
      let passedOn: number;
      if (/had replied on .+ accepting them/.test(partB)) {
        variant = 'assent';
        passedOn = dates(partB)[1] ?? NaN;
      } else if (/handed .+ to a carrier, consigned to .+, without reserving the right of disposal/.test(partB)) {
        variant = 'carrier';
        passedOn = dates(partB)[0] ?? NaN;
      } else throw new Error(`unclassified (b): ${partB}`);
      // In (b) the property, and so the risk, passed before the fire.
      expect(passedOn < fire, `seed ${seed}`).toBe(true);
      expect(passedOn >= marked, `seed ${seed}`).toBe(true);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      const [p, f, c, v, vc] = q.steps.map((s) => s.text);
      expect(p).toMatch(/^Provision: under Section 18.+Section 23\(1\).+Section 26/);
      expect(f).toMatch(/^Facts applied: .+unascertained.+not an unconditional appropriation/);
      expect(c).toBe(`Conclusion: ${S} bears the loss and cannot recover the price from ${B}.`);
      expect(v).toMatch(variant === 'carrier' ? /^Variation: under Section 23\(2\)/ : /^Variation: .+ under Sections 23\(1\) and 26/);
      expect(dateOf(v ?? '')).toBe(passedOn);
      expect(vc).toBe(`Variation conclusion: ${B} bears the loss and must pay ${S} the price of ${rupee(qty * toNum(priceS))}.`);
      expect(q.explanation).toContain(`On the changed facts: ${B} bears the loss`);
      expect(q.conventions[0]).toBe(SGA);
      seen.add(variant);
    }
    expect([...seen].sort()).toEqual(['assent', 'carrier']);
  });

  it('mcq-approval: Section 24 by the facts, every scenario', () =>
    probeMcqCases('L13.mcq-approval', [
      ['pledge', /on sale or return, .+ pledged the .+ with .+ as security for a loan/, /^When the buyer did an act adopting the transaction$/, /^It has not passed/],
      ['resold', /On the fourth day, .+ sold the .+ to .+, without telling/, /^When the buyer did an act adopting the transaction$/, /^It has not passed/],
      ['kept', /neither approved nor returned the .+, and gave no notice of rejection within those 10 days/, /^When the time for return, fixed or reasonable, ran out$/, /^It has not passed/],
      ['reasonable', /with no time fixed for return\. .+ well beyond a reasonable time/, /^When the time for return, fixed or reasonable, ran out$/, /^It has not passed/],
      ['rejected', /On the eighth day, .+ told .+ in writing that .+ did not want the .+ and asked .+ to collect it/, /^It has not passed; the goods still belong to the seller$/, /^When the time for return/],
      ['approved', /On the third day, .+ told .+ by telephone that .+ would keep the/, /^When the buyer told the seller of approval$/, /^When the goods were delivered/],
    ]));

  it('tf-approval: every statement and both verdicts', () => probeTf('L13.tf-approval', APPROVAL));
});

// ---------------------------------------------------------------- c4: risk

describe('L13 probe: risk (c4)', () => {
  it('mcq-risk: the owner bears the loss unless a party at fault delayed delivery; all five fact patterns', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L13.mcq-risk', seed);
      const t = q.prompt.text;
      const B = /^On \d+ \w+ \d{4}, (.+?) agreed to buy /.exec(t)?.[1] ?? '';
      const S = (/agreed to buy from (.+?) (?:a particular|the whole heap)/.exec(t) ?? / from (.+?) (?:at|for) ₹/.exec(t))?.[1] ?? '';
      expect(B && S, t).toBeTruthy();
      const [made = 0, mid = 0, last = 0] = [...new Set(dates(t))];
      let kind: string;
      let bearer: string;
      if (/lying ready for delivery .+ by an unconditional contract\. Payment and collection were to take place on/.test(t)) {
        // Section 20: property and risk passed at the contract; the fire came before collection.
        kind = 'passed';
        bearer = B;
        // Printed order: contract, collection day, fire; the fire came before collection.
        expect(made < last && last < mid, `seed ${seed}`).toBe(true);
      } else if (/paid the full price in advance; the goods were to come out of a stock .+ before any .+ had been set aside/.test(t)) {
        // Section 18: unascertained, nothing passed whatever was paid.
        kind = 'bulk';
        bearer = S;
        expect(made < last && last < mid, `seed ${seed}: flood before collection`).toBe(true);
      } else if (/agreed to .+ before delivery\. On .+, before the work was done, the .+ was destroyed/.test(t)) {
        // Section 21: not yet in a deliverable state, nothing passed.
        kind = 'repair';
        bearer = S;
        expect(made < mid && mid < last, `seed ${seed}: fire before the delivery day`).toBe(true);
      } else if (/by an unconditional contract, with delivery to be made by .+ on .+\. .+ failed, without excuse, to deliver on/.test(t) && /would have been safe had it been delivered/.test(t)) {
        // Proviso to Section 26: the seller's delay caused the loss, though the property had passed.
        kind = 'sellerDelay';
        bearer = S;
        expect(mid < last, `seed ${seed}`).toBe(true);
      } else if (/to be weighed in the presence of .+\. .+ failed, without excuse, to attend/.test(t) && /had .+ attended on/.test(t)) {
        // Proviso to Section 26: the buyer's failure delayed delivery, though the property had not passed.
        kind = 'buyerDelay';
        bearer = B;
        expect(mid < last, `seed ${seed}`).toBe(true);
      } else throw new Error(`unclassified: ${t}`);
      expect(answerText(q).startsWith(`${bearer} bears the loss`), `seed ${seed} (${kind})`).toBe(true);
      for (const w of wrongTexts(q)) expect(w.startsWith(`${bearer} bears the loss`), `seed ${seed}: ${w}`).toBe(false);
      const key = { passed: /still in the possession of/, bulk: /had already paid the price$/, repair: /particular goods already identified$/, sellerDelay: /had passed to .+ when the contract was made$/, buyerDelay: /had not been weighed/ }[kind];
      expect(keyText(q), `seed ${seed}`).toMatch(key as RegExp);
      expect(q.conventions).toEqual([SGA, 'The contract says nothing about risk.']);
      mcqShape(q, `risk ${seed}`);
      seen.add(kind);
    }
    expect([...seen].sort()).toEqual(['bulk', 'buyerDelay', 'passed', 'repair', 'sellerDelay']);
  });

  it('tf-risk: every statement and both verdicts', () => probeTf('L13.tf-risk', RISK));

  it('long-risk-case: 2/2/1/1/1, (a) buyer pays under Sections 20 and 26, (b) seller bears the loss in both variants', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L13.long-risk-case', seed);
      const t = q.prompt.text;
      const m = /^On [^,]+, (.+?) agreed to buy from (.+?) a particular (.+?) lying ready for delivery .+, for ₹ ([\d,]+), by an unconditional contract\./.exec(t);
      expect(m, t).not.toBeNull();
      const [, B = '', S = '', , priceS] = m ?? [];
      const price = toNum(priceS);
      const at = t.indexOf('(b)');
      const [made = 0, payDay = 0, fire = 0] = dates(t.slice(0, at));
      expect(made < fire && fire < payDay, `seed ${seed}`).toBe(true);
      expect(t).toContain(`(a) ${S} demands the price of ${rupee(price)} from ${B}.`);
      const partB = t.slice(at);
      const variant = /required .+ to deliver the .+ at the premises of .+ on .+, .+ had failed without excuse to do so, and the .+ would have been safe/.test(partB)
        ? 'delay'
        : /required .+ to .+ before .+ collected it, and the fire had come before that work was done/.test(partB)
          ? 'repair'
          : '';
      expect(variant, partB).not.toBe('');
      if (variant === 'delay') {
        const due = dateOf(partB);
        expect(made < due && due < fire, `seed ${seed}`).toBe(true);
      }
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      const [p, f, c, v, vc] = q.steps.map((s) => s.text);
      expect(p).toMatch(/^Provision: under Section 20.+Section 26/);
      expect(f).toMatch(/^Facts applied: .+ the property passed to .+ on that date/);
      expect(c).toBe(`Conclusion: ${B} bears the loss and must pay ${S} the price of ${rupee(price)}.`);
      expect(v).toMatch(variant === 'delay' ? /^Variation: under the proviso to Section 26/ : /^Variation: .+ under Section 21 .+ still with /);
      expect(vc).toMatch(new RegExp(`^Variation conclusion: ${S} bears the loss.* cannot recover the price from ${B}\\.$`));
      expect(q.explanation).toContain(`On the changed facts: ${S} bears the loss`);
      expect(q.conventions).toEqual([SGA, 'The contract says nothing about risk.']);
      seen.add(variant);
    }
    expect([...seen].sort()).toEqual(['delay', 'repair']);
  });
});

// ---------------------------------------------------------------- c5: title

const MA = /^The proviso to Section 27: sale by a mercantile agent$/;
const GENERAL = /^Section 27, the general rule/;

describe('L13 probe: title by a non-owner (c5)', () => {
  it('mcq-title-exception: Sections 27 to 30 by the facts, every scenario', () =>
    probeMcqCases('L13.mcq-title-exception', [
      ['ma', /a dealer in used cars, for sale at not less than an agreed price\. .+ sold the car below that price .+ in the ordinary course of the business/, MA, GENERAL],
      ['jo', /jointly own a truck\. With the permission of .+, .+ has sole possession of it/, /^Section 28: sale by one of several joint owners$/, GENERAL],
      ['vc', /obtained a diamond ring from .+ by fraud, .+ Before .+ rescinded it/, /^Section 29: /, GENERAL],
      ['sp', /sold a tractor to .+, who paid for it but left it with .+ sold and delivered the same tractor/, /^Section 30\(1\): /, /^Section 30\(2\)/],
      ['bp', /agreed to buy a generator from .+ with the consent of .+ obtained possession of it\. Before paying, .+ sold and delivered/, /^Section 30\(2\): /, /^Section 30\(1\)/],
      ['est', /told .+ that the motorcycle in the shop of .+ belonged to .+ Relying on that/, /^Section 27: the owner is precluded by conduct/, GENERAL],
      ['thief', /stole a laptop from/, GENERAL, /^Section 29/],
    ], (q) => expect(q.conventions).toEqual([SGA, 'The buyer acted in good faith throughout.'])));

  it('tf-title: every statement and both verdicts', () => probeTf('L13.tf-title', TITLE));

  it('set-title-dispute: (a) the mercantile agent proviso, (b) its conditions, (c) a thief passes nothing', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L13.set-title-dispute', seed);
      const t = q.prompt.text;
      const m = /^(.+?) left a car with (.+?), a dealer in used cars, to sell for not less than ₹ ([\d,]+)\. .+? sold it for ₹ ([\d,]+) to (.+?), who bought it in good faith in the ordinary course of the business of .+?, with no notice of the limit/.exec(t);
      expect(m, t).not.toBeNull();
      const [, O = '', X = '', floorS, soldS, C = ''] = m ?? [];
      expect(toNum(soldS) < toNum(floorS), `seed ${seed}`).toBe(true);
      expect(new Set([O, X, C]).size).toBe(3);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([['mcq', 1], ['tf', 2], ['mcq', 1]]);
      expect(q.marks).toBe(4);
      const [a, b, c] = q.items as [McqQuestion, TfQuestion, McqQuestion];
      expect(answerText(a)).toMatch(MA);
      expect(keyText(a)).toMatch(GENERAL);
      mcqShape(a, `title-dispute (a) ${seed}`);
      const name = checkTf(b, TITLE, `title-dispute (b) ${seed}`);
      expect(name, `seed ${seed}`).toMatch(/^(notice|consent)-/);
      expect(c.prompt.text).toBe(`(c) What would the position be if ${X} had stolen the car from the garage of ${O} instead of receiving it for sale?`);
      expect(answerText(c)).toBe(`${C} gets no title, and ${O} can recover the car from ${C}`);
      for (const w of wrongTexts(c)) expect(w).not.toMatch(/gets no title/);
      expect(keyText(c)).toMatch(/gets a good title, because .+ bought in good faith from a dealer$/);
      mcqShape(c, `title-dispute (c) ${seed}`);
      seen.add(name);
    }
    expect([...seen].sort()).toEqual(['consent-false', 'consent-true', 'notice-false', 'notice-true']);
  });

  it('long-title-note: five one-mark heads, every prompt form, the unpaid seller noted', () => {
    const forms = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L13.long-title-note', seed);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
      expect(q.marks).toBe(5);
      expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['The rule', 'Mercantile agent', 'Joint owner', 'Voidable contract', 'Seller or buyer in possession']);
      const cites = ['Section 27', 'proviso to Section 27', 'Section 28', 'Section 29', 'Section 30(1)'];
      q.steps.forEach((s, i) => expect(s.text).toContain(cites[i]));
      expect(q.steps[4]?.text).toContain('Section 30(2)');
      expect(q.explanation).toContain('Section 54(3)');
      forms.add(q.prompt.text);
    }
    expect(forms.size).toBe(3);
  });
});

// ---------------------------------------------------------------- c6 and c7: delivery

const QTY_SHORT = /^Reject the goods, or accept them and pay for them at the contract rate$/;
const QTY_EXCESS = /^Accept the goods included in the contract and reject the rest, reject the whole, or accept the whole and pay for it at the contract rate$/;
const QTY_MIXED = /^Accept the goods that are in accordance with the contract and reject the rest, or reject the whole$/;
const QTY_BOUND = /^Accept the goods delivered and claim compensation/;

describe('L13 probe: delivery (c6, c7)', () => {
  it('mcq-delivery-mode: actual, symbolic, by acknowledgement, or none, every scenario', () =>
    probeMcqCases('L13.mcq-delivery-mode', [
      ['lorry', /loaded the .+ onto the lorry sent by/, /^Actual delivery$/, /^No delivery/],
      ['keys', /handed .+ the keys of the godown/, /^Symbolic delivery$/, /^No delivery/],
      ['receipt', /endorsed and handed to .+ the railway receipt/, /^Symbolic delivery$/, /^No delivery/],
      ['warehouse', /lying in a warehouse run by .+\. At the request of .+ wrote to .+ acknowledging/, /^Constructive delivery, by acknowledgement$/, /^No delivery/],
      ['bailee', /agreed with .+ to keep it in the garage of .+ as a bailee for/, /^Constructive delivery, by acknowledgement$/, /^No delivery/],
      ['noAck', /has not yet acknowledged to .+ that it holds them/, /^No delivery has yet been made$/, /^Constructive delivery/],
    ]));

  it('mcq-delivery-rule: Sections 32, 35 and 36 by the facts, every scenario', () =>
    probeMcqCases('L13.mcq-delivery-rule', [
      ['place', /jute bales lying in the warehouse of .+ at Kolkata\. The contract says nothing about where/, /^At the warehouse in Kolkata, where the bales were at the time of the sale$/, /^At the place of business of/],
      ['expenses', /must be cleaned and packed in bags, and the contract says nothing about who pays/, /^[^,]+, the seller$/, /^[^,]+, the buyer$/],
      ['time', /no time for sending them was fixed/, /^Within a reasonable time$/, /^Whenever .+ chooses/],
      ['hour', /tendered the goods at eleven at night/, /^No; a tender of delivery must be made at a reasonable hour$/, /^Yes; the tender was made on the agreed day$/],
      ['apply', /has not asked for delivery\. Is .+ in breach/, /^No; apart from an express contract, the seller is not bound to deliver until the buyer applies/, /^Yes; the seller must deliver as soon as the goods are ready$/],
      ['concurrent', /agreed nothing about the time of payment\. .+ will pay only a week after delivery/, /^No; unless otherwise agreed, delivery and payment are concurrent conditions/, /^Yes; the seller must deliver first/],
    ], (q, name) => {
      // Where the right answer is a "No", no wrong option is a "No".
      if (['hour', 'apply', 'concurrent'].includes(name)) for (const w of wrongTexts(q)) expect(w.startsWith('No')).toBe(false);
    }));

  it('tf-delivery-rules: every statement and both verdicts', () => probeTf('L13.tf-delivery-rules', DELIVERY));

  it('mcq-wrong-quantity: Section 37(1), (2) or (3) by the quantities printed', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L13.mcq-wrong-quantity', seed);
      const t = q.prompt.text;
      const sold = num(t, /agreed to sell ([\d,]+) /);
      let kind: string;
      if (/delivered the [\d,]+ .+ contracted for, mixed with [\d,]+ .+ of a lower grade .+ not included in the contract/.test(t)) {
        expect(num(t, /delivered the ([\d,]+) /)).toBe(sold);
        kind = 'mixed';
      } else {
        const delivered = num(t, /delivered (?:only )?([\d,]+) /);
        expect(delivered).not.toBe(sold);
        kind = delivered < sold ? 'short' : 'excess';
        if (kind === 'short') expect(t).toMatch(/delivered only /);
      }
      const want = { short: QTY_SHORT, excess: QTY_EXCESS, mixed: QTY_MIXED }[kind] as RegExp;
      const key = { short: QTY_BOUND, excess: QTY_SHORT, mixed: QTY_EXCESS }[kind] as RegExp;
      expect(answerText(q), `seed ${seed}`).toMatch(want);
      expect(keyText(q), `seed ${seed}`).toMatch(key);
      expect(q.options.map((o) => o.text).some((x) => QTY_BOUND.test(x))).toBe(true);
      expect(q.conventions).toEqual([SGA, 'The contract says nothing about delivery of a wrong quantity.']);
      mcqShape(q, `wrong-quantity ${seed}`);
      seen.add(kind);
    }
    expect([...seen].sort()).toEqual(['excess', 'mixed', 'short']);
  });

  it('num-wrong-quantity: whatever is kept is paid at the contract rate; every choice and every slip exact', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L13.num-wrong-quantity', seed);
      const t = q.prompt.text;
      const sold = num(t, /agreed to sell ([\d,]+) /);
      const delivered = num(t, / delivered ([\d,]+) /);
      const price = num(t, / at ₹ ([\d,]+) per /);
      const market = num(t, /market price was ₹ ([\d,]+) per /);
      expect(market > price).toBe(true);
      let choice: string;
      if (/decided to keep the contract quantity and reject the rest\./.test(t)) choice = 'keepContract';
      else if (/decided to accept all the goods delivered\./.test(t)) choice = 'acceptAll';
      else if (/decided to accept the goods delivered\./.test(t)) choice = 'acceptShort';
      else throw new Error(`unclassified: ${t}`);
      if (choice === 'acceptShort') expect(delivered < sold).toBe(true);
      else expect(delivered > sold).toBe(true);
      const kept = choice === 'keepContract' ? sold : delivered;
      expect(q.answer, `seed ${seed}`).toBe(kept * price);
      expect(q.tolerance).toBe(0);
      const slips: Record<string, Record<string, number>> = {
        acceptAll: {
          'Paid only for the contract quantity.': sold * price,
          'Priced the excess at the market rate.': sold * price + (delivered - sold) * market,
          'Priced all the goods at the market rate.': delivered * market,
        },
        keepContract: { 'Paid for the rejected excess.': delivered * price, 'Used the market price.': sold * market },
        acceptShort: { 'Paid the full contract price for goods not delivered.': sold * price, 'Used the market price.': delivered * market },
      };
      numErrors(q, slips[choice] ?? {}, `num-wrong-quantity ${seed}`);
      expect(q.conventions).toContain('Give the answer in whole rupees.');
      seen.add(choice);
    }
    expect([...seen].sort()).toEqual(['acceptAll', 'acceptShort', 'keepContract']);
  });

  it('num-buyer-neglect: Section 44 loss plus custody for the weeks after the time allowed; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L13.num-buyer-neglect', seed);
      const t = q.prompt.text;
      expect(t).toMatch(/take delivery within the 7 days allowed by the contract/);
      const weeks = num(t, /took delivery only (\d+) weeks after those 7 days had run out, without any excuse/);
      const charge = num(t, /spent ₹ ([\d,]+) a week on storage and watch, a reasonable charge/);
      const loss = num(t, /paid ₹ ([\d,]+) for extra handling caused by the delay/);
      expect(q.conventions).toContain('The extra handling cost is a loss caused by the delay.');
      expect(q.answer, `seed ${seed}`).toBe(weeks * charge + loss);
      numErrors(q, {
        'Claimed only the charge for care and custody.': weeks * charge,
        'Claimed only the loss.': loss,
        'Counted the 7 days allowed as part of the delay.': (weeks + 1) * charge + loss,
      }, `buyer-neglect ${seed}`);
      expect(q.errors.find((e) => e.key)?.mistake).toBe('Claimed only the charge for care and custody.');
    }
  });

  it('tf-instalments-acceptance: every statement and both verdicts', () => probeTf('L13.tf-instalments-acceptance', ACCEPTANCE));

  it('set-excess-delivery: (a) Section 37(2), (b) all kept at the contract rate, (c) Section 39(1)', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L13.set-excess-delivery', seed);
      const t = q.prompt.text;
      const bought = num(t, /agreed to buy ([\d,]+) /);
      const sent = num(t, / handed ([\d,]+) .+ to the railway/);
      const price = num(t, / at ₹ ([\d,]+) per /);
      const market = num(t, /market price was ₹ ([\d,]+) per /);
      expect(sent > bought).toBe(true);
      expect(rising(dates(t))).toBe(true);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([['mcq', 1], ['numeric', 2], ['tf', 2]]);
      expect(q.marks).toBe(5);
      const [a, b, c] = q.items as [McqQuestion, NumericQuestion, TfQuestion];
      expect(answerText(a)).toMatch(QTY_EXCESS);
      expect(keyText(a)).toMatch(QTY_SHORT);
      mcqShape(a, `excess (a) ${seed}`);
      expect(b.prompt.text).toMatch(/decides to keep all the goods/);
      expect(b.answer, `seed ${seed}`).toBe(sent * price);
      numErrors(b, { 'Paid only for the contract quantity.': bought * price, 'Priced the excess at the market rate.': bought * price + (sent - bought) * market }, `excess (b) ${seed}`);
      const name = checkTf(c, DELIVERY, `excess (c) ${seed}`);
      expect(name).toMatch(/^s39-/);
      seen.add(name);
    }
    expect([...seen].sort()).toEqual(['s39-false', 's39-true']);
  });
});

describe('L13 probe: coverage', () => {
  it('every question states the Act; long cases follow the house pattern', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 20)) {
        const q = build<Question>(t.id, seed);
        expect(q.conventions[0], t.id).toBe(SGA);
        if (q.kind === 'long' && q.marks === 7) {
          expect(q.steps.map((s) => s.text.split(':')[0]), t.id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
          expect(q.explanation, t.id).toMatch(/ On the changed facts: /);
        }
        const all = JSON.stringify(q);
        expect(all, t.id).not.toMatch(/\bS\. ?\d|\bsec\. ?\d|Sec \d/);
      }
    }
  });

  it('probed every template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
