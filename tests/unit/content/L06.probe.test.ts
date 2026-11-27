/**
 * Examiner probe for L06. Every answer is re-derived from the printed question alone, by a rule table
 * written here (the law as the examiner reads it), for seeds 1000 to 1300 of every template. Nothing
 * from the generator files is imported except the template list. Each test records which case of its
 * bank (scenario, statement and verdict, knowledge branch, variant) every seed took, and fails if a case
 * the template can produce never appears.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/L/L06';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const toNum = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

/** The rupee amount printed right after `before` (a regex source ending just before '₹ '). */
function amountAfter(text: string, before: string): number {
  const m = new RegExp(`${before}₹ ([\\d,]+)`).exec(text);
  if (!m) throw new Error(`no amount after /${before}/ in: ${text}`);
  return toNum(m[1]);
}

/** Every printed date as a sortable number, in order. */
function dates(text: string): number[] {
  return [...text.matchAll(/(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/g)].map(
    (m) => Number(m[3]) * 10000 + (MONTHS.indexOf(m[2] ?? '') + 1) * 100 + Number(m[1]),
  );
}
const dateOf = (s: string) => dates(s)[0] ?? NaN;

/** Quantity in 'agreed to sell 1,200 bags' or 'agreed to buy 80 tonnes'. */
function quantity(text: string): number {
  const m = /agreed to (?:sell|buy) ([\d,]+) /.exec(text);
  if (!m) throw new Error(`no quantity in: ${text}`);
  return toNum(m[1]);
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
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
  const key = q.errors.filter((e) => e.key === true);
  expect(key.length, id).toBe(1);
  for (const e of q.errors) {
    expect(ids, id).toContain(e.value);
    expect(e.value, id).not.toBe(q.answer);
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

const ANTICIPATORY: Rule[] = [
  ['end-at-once', /refuses, before the due date, to perform its promise to .+ wholly, .+ may put an end to the contract at once\.$/, true],
  ['must-wait', /refuses, before the due date, .+ must wait until the due date/, false],
  ['kept-alive-lost', /keeps the contract alive .+ later event makes performance unlawful .+ loses the right to claim damages\.$/, true],
  ['kept-alive-still', /keeps the contract alive .+ later event makes performance unlawful .+ can still claim damages/, false],
  ['acquiesced-bars', /^Once .+ acquiescence in the continuance .+ can no longer put an end/, true],
  ['acquiesced-free', /^Even after .+ acquiescence in the continuance .+ may still put an end/, false],
  ['implied-conduct', /^An anticipatory breach may be implied from conduct/, true],
  ['words-only', /^An anticipatory breach arises only from a refusal in words/, false],
];

const DAMAGES: Rule[] = [
  ['no-remote', /is not given for remote and indirect loss/, true],
  ['every-loss', /covers every loss .+ however remote or indirect/, false],
  ['means-of-remedying', /the means that existed of remedying .+ must be taken into account/, true],
  ['wait-at-will', /may wait as long as .+ likes before buying/, false],
  ['knew-at-contract', /only if both .+ knew, when they made the contract, of the special circumstances/, true],
  ['knew-before-due', /learns of the special circumstances at any time before the due date/, false],
  ['compensate', /are meant to compensate .+ not to punish/, true],
  ['punish', /are fixed to punish/, false],
];

const KINDS: Rule[] = [
  ['nominal-yes', /^Nominal damages may be awarded where .+ proves a breach .+ no actual loss\.$/, true],
  ['nominal-dismiss', /no actual loss, the court must dismiss the suit/, false],
  ['exemplary-not-commercial', /^Exemplary damages are not awarded for an ordinary commercial breach/, true],
  ['exemplary-every-deliberate', /^Exemplary damages are awarded for every deliberate commercial breach/, false],
  ['cheque-exemplary', /wrongful dishonour of a cheque .+ had enough funds, may be exemplary\.$/, true],
  ['cheque-money-only', /wrongful dishonour of a cheque .+ are limited to the money/, false],
  ['ordinary-natural', /^Ordinary damages are those that arise naturally/, true],
  ['ordinary-needs-notice', /^Ordinary damages are recoverable from .+ only if .+ was told/, false],
];

const S74_RULES: Rule[] = [
  ['label-irrelevant', /calls the sum named liquidated damages or a penalty, the compensation under Section 74 cannot exceed that sum\.$/, true],
  ['label-decides', /calls the sum named liquidated damages it is always awarded in full/, false],
  ['interest-may-be-penalty', /raises the rate of interest from the date of default may be a stipulation by way of penalty\.$/, true],
  ['interest-always', /raises the rate of interest from the date of default is always enforced/, false],
  ['bond-whole', /^As required by law, .+ bond for the performance of a public duty in which the public are interested; on breach, .+ is liable to pay the whole sum named in the bond\.$/, true],
  ['bond-reasonable', /^As required by law, .+ bond for the performance of a public duty .+ liable only for reasonable compensation/, false],
  ['cap-binds', /^Even if the breach .+ loss larger than the sum named .+ cannot recover more than that sum\.$/, true],
  ['cap-ignored', /^If the breach .+ loss larger than the sum named .+ recovers the full loss\.$/, false],
];

const QM_RULES: Rule[] = [
  ['value-of-work', /quantum meruit is a claim for the reasonable value of the work .+ actually done\.$/, true],
  ['whole-price', /quantum meruit is a claim for the whole contract price/, false],
  ['abandon-no', /abandons halfway an indivisible lump-sum contract .+ cannot claim on a quantum meruit/, true],
  ['abandon-yes', /abandons halfway an indivisible lump-sum contract .+, can claim on a quantum meruit/, false],
  ['prevented-yes', /wrongfully prevents .+ may claim on a quantum meruit for the work already done\.$/, true],
  ['prevented-no', /wrongfully prevents .+ can claim nothing for the work already done/, false],
  ['divisible-yes', /contract is divisible .+ can claim payment for that part\.$/, true],
  ['divisible-no', /contract is divisible .+ can claim nothing until every part is performed\.$/, false],
];

const EQUITABLE: Rule[] = [
  ['artist-no-sp', /^A court will not order .+, an artist, to specifically perform/, true],
  ['artist-sp', /^A court will order .+, an artist, to specifically perform .+ every contract can be specifically enforced/, false],
  ['injunction-restrains', /^An injunction is an order of the court restraining .+ from doing an act/, true],
  ['injunction-money', /^An injunction is an order of the court directing .+ to pay/, false],
  ['land-sp', /particular plot of land .+ the court may order .+ to execute the sale deed\.$/, true],
  ['land-damages-only', /particular plot of land .+ the only remedy of .+ is damages/, false],
  ['hotel-no-sp', /^A court will not order specific performance .+ manage the hotel .+ continuous supervision/, true],
  ['hotel-sp', /^A court will order specific performance .+ manage the hotel .+ will supervise/, false],
];

const RESCISSION: Rule[] = [
  ['rescind-compensation', /rightly rescinds the contract .+ is entitled to compensation for the damage/, true],
  ['rescind-no-compensation', /rightly rescinds the contract .+ gives up all claim to compensation/, false],
  ['released', /rightly rescinds the contract .+ need not perform the promises/, true],
  ['still-bound', /rightly rescinds the contract .+ must still perform the promises/, false],
  ['many-remedies', /the remedies open to .+ include rescission, damages, a sum named in the contract, quantum meruit, specific performance and injunction\.$/, true],
  ['damages-only', /the only remedy open to .+ is a suit for damages\.$/, false],
];

const MITIGATION: Rule[] = [
  ['up-to-due-date', /waited a month after the due date .+ could recover only the rise in price up to the due date\.$/, true],
  ['up-to-buying', /waited a month after the due date .+ could recover the full rise in price up to the day of buying\.$/, false],
];

function probeTf(id: string, table: Rule[]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<TfQuestion>(id, seed);
    const name = judge(table, statementOf(q.prompt.text), `${id} seed ${seed}`);
    expect(q.answer, `${id} seed ${seed}`).toBe(verdictOf(table, name));
    expect(q.errors.length, id).toBe(1);
    expect(q.errors[0]?.value, id).toBe(!q.answer);
    expect(q.errors[0]?.key, id).toBe(true);
    expect(q.reason.length, id).toBeGreaterThan(20);
    seen.add(name);
  }
  expect([...seen].sort(), id).toEqual(table.map(([n]) => n).sort());
}

// ---------------------------------------------------------------- c1 breach

describe('L06 probe: breach (c1)', () => {
  it('mcq-type-of-breach: the dates and the event decide actual, express or implied', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-type-of-breach', seed);
      const t = q.prompt.text;
      const [made = 0, due = 0, event = 0] = dates(t);
      expect(made < due, `seed ${seed}`).toBe(true);
      let kind: 'actual' | 'express' | 'implied';
      if (event === due && /failed to deliver the goods, without any lawful excuse/.test(t)) kind = 'actual';
      else if (event < due && /wrote to .+ that .+ would not deliver/.test(t)) kind = 'express';
      else if (event < due && /sold the whole lot .+ to another buyer, and had no other stock/.test(t)) kind = 'implied';
      else throw new Error(`unclassified: ${t}`);
      const want = { actual: /^Actual breach, on the date fixed/, express: /^Anticipatory breach, by an express refusal/, implied: /^Anticipatory breach, implied from conduct/ }[kind];
      expect(answerText(q), `seed ${seed}`).toMatch(want);
      mcqShape(q, `type-of-breach ${seed}`);
      // The key slip: actual breach mistaken for anticipatory, or anticipatory mistaken for none.
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text ?? '';
      expect(key, `seed ${seed}`).toMatch(kind === 'actual' ? /by an express refusal/ : /^No breach yet/);
      seen.add(kind);
    }
    expect([...seen].sort()).toEqual(['actual', 'express', 'implied']);
  });

  it('tf-anticipatory-breach: every statement and both verdicts', () => probeTf('L06.tf-anticipatory-breach', ANTICIPATORY));

  it('mcq-anticipatory-election: accepted, kept alive then broken, kept alive then made unlawful', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-anticipatory-election', seed);
      const t = q.prompt.text;
      const [, due = 0, refusal = 0, later = 0] = dates(t);
      expect(refusal < due, `seed ${seed}`).toBe(true);
      let branch: string;
      if (/at once accepted the refusal/.test(t)) branch = 'accepted';
      else if (/did not accept the refusal/.test(t) && /government order prohibited/.test(t) && later < due) branch = 'ban';
      else if (/did not accept the refusal/.test(t) && /failed to deliver\./.test(t) && later === due) branch = 'broken';
      else throw new Error(`unclassified: ${t}`);
      // Accepted: claim at once. Kept alive and broken on the due date: actual breach. Kept alive and made unlawful: void, no claim.
      expect(answerText(q), `seed ${seed}`).toMatch(branch === 'ban' ? /^The contract became void when performance became unlawful/ : /can claim damages from .+ for breach of contract\.$/);
      mcqShape(q, `election ${seed}`);
      // No wrong option reaches the right verdict (claim or no claim).
      const claims = (x: string) => / can (?:still )?claim /.test(x);
      for (const o of q.options) if (o.id !== q.answer) expect(claims(o.text), `seed ${seed}: ${o.text}`).toBe(branch === 'ban');
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text ?? '';
      expect(key, `seed ${seed}`).toMatch(branch === 'accepted' ? /must wait until/ : branch === 'ban' ? /can still claim damages, because .+ refused before the order/ : /lost the right to damages by not accepting/);
      seen.add(branch);
    }
    expect([...seen].sort()).toEqual(['accepted', 'ban', 'broken']);
  });

  it('long-anticipatory-breach-case: 2/2/1/1/1, (a) end at once, (b) void or actual breach by the facts', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L06.long-anticipatory-breach-case', seed);
      const t = q.prompt.text;
      const [made = 0, due = 0, refusal = 0] = dates(t);
      expect(made < refusal && refusal < due, `seed ${seed}`).toBe(true);
      const partB = t.slice(t.indexOf('(b)'));
      const ban = /government order had prohibited all sales/.test(partB);
      if (ban) expect(dateOf(partB) < due, `seed ${seed}`).toBe(true);
      else expect(partB).toMatch(/had then failed to deliver on/);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      const [p, f, c, v, vc] = q.steps.map((s) => s.text);
      expect(p).toMatch(/^Provision: under Section 39.+acquiescence.+anticipatory breach/);
      expect(f).toMatch(/^Facts applied: .+ refused performance wholly before the due date/);
      expect(c).toMatch(/^Conclusion: .+ may treat the contract as ended at once and claim compensation/);
      expect(v).toMatch(/^Variation: .+ kept the contract alive/);
      expect(vc).toMatch(ban ? /^Variation conclusion: The contract became void under Section 56 .+ cannot claim compensation\.$/ : /^Variation conclusion: There is an actual breach on .+ may claim compensation/);
      if (!ban) expect(dateOf(vc ?? '')).toBe(due);
      seen.add(ban ? 'ban' : 'fail');
    }
    expect([...seen].sort()).toEqual(['ban', 'fail']);
  });
});

// ---------------------------------------------------------------- c2 and c3 damages

describe('L06 probe: damages (c2, c3)', () => {
  it('num-ordinary-damages: market on the due date less contract price, times quantity; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L06.num-ordinary-damages', seed);
      const t = q.prompt.text;
      const qty = quantity(t);
      const price = amountAfter(t, 'at ');
      const due = dateOf(/delivery on (.+?)\./.exec(t)?.[1] ?? '');
      const suit = dateOf(/filed a suit on (.+?)\./.exec(t)?.[1] ?? '');
      const priceOn = (d: number) => toNum(/₹ ([\d,]+)/.exec((q.prompt.tables?.[0]?.rows ?? []).find((r) => dateOf(r[0] ?? '') === d)?.[1] ?? '')?.[1]);
      const market = priceOn(due);
      expect(market > price).toBe(true);
      expect(q.answer, `seed ${seed}`).toBe((market - price) * qty);
      numErrors(q, {
        'Used the market price on the date of the suit.': (priceOn(suit) - price) * qty,
        'Claimed the whole cost of the substitute goods.': market * qty,
        'Claimed the contract price.': price * qty,
      }, `ordinary ${seed}`);
    }
  });

  it('num-special-damages: special loss only when known at contracting; remote never; all three knowledge branches', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L06.num-special-damages', seed);
      const t = q.prompt.text;
      const qty = quantity(t);
      const price = amountAfter(t, 'at ');
      const market = amountAfter(t, 'the market price was ');
      const k = amountAfter(t, 'compensation of ');
      const r = amountAfter(t, 'also claims ');
      const branch = /about this resale only after the contract was made/.test(t) ? 'later' : /was never told about this resale/.test(t) ? 'never' : /about this resale when the contract was made/.test(t) ? 'told' : '';
      expect(branch, t).not.toBe('');
      const ordinary = (market - price) * qty;
      expect(q.answer, `seed ${seed}`).toBe(ordinary + (branch === 'told' ? k : 0));
      numErrors(q, {
        'Left out the special loss.': ordinary,
        'Added the remote loss as well.': ordinary + k + r,
        'Took the whole cost of the substitute goods.': market * qty + k,
        'Allowed a special loss the seller did not know of when contracting.': ordinary + k,
        'Added the special and the remote loss.': ordinary + k + r,
        'Added the remote loss.': ordinary + r,
      }, `special ${seed}`);
      seen.add(branch);
    }
    expect([...seen].sort()).toEqual(['later', 'never', 'told']);
  });

  it('num-mitigation: price on the due date plus carriage; the avoidable rise and the remote item are out', () => {
    const remotes = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L06.num-mitigation', seed);
      const t = q.prompt.text;
      const qty = quantity(t);
      const price = amountAfter(t, 'at ');
      const m1 = amountAfter(t, 'freely available in the market at ');
      const m2 = amountAfter(t, 'the price had risen to ');
      const carriage = amountAfter(t, 'extra carriage of ');
      const r = amountAfter(t, 'also claims ');
      expect(m2 > m1 && m1 > price).toBe(true);
      expect(t).toMatch(/which would have been the same on either date/);
      expect(q.answer, `seed ${seed}`).toBe((m1 - price) * qty + carriage);
      numErrors(q, {
        'Used the price the buyer actually paid on the later date.': (m2 - price) * qty + carriage,
        'Left out the extra carriage.': (m1 - price) * qty,
        'Added the remote loss.': (m1 - price) * qty + carriage + r,
        'Ignored both mitigation and remoteness.': (m2 - price) * qty + carriage + r,
      }, `mitigation ${seed}`);
      remotes.add(/also claims ₹ [\d,]+ for (.+?)\. How much/.exec(t)?.[1] ?? '');
    }
    expect(remotes.size).toBe(3);
  });

  it('mcq-recoverable-loss: exactly one option is a natural loss or a special loss known at contracting', () => {
    const seen = new Set<string>();
    const recoverable = [/^The extra price .+ paid to buy the same goods in the market on the due date$/, /under a resale contract that .+ was told about when the contract was made$/];
    const not = [/first heard of after the contract was made$/, /unrelated venture .+ dropped for want of funds/, /waited two weeks after the due date to buy, though the goods were freely available/];
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-recoverable-loss', seed);
      const good = q.options.filter((o) => recoverable.some((re) => re.test(o.text)));
      const bad = q.options.filter((o) => not.some((re) => re.test(o.text)));
      expect(good.length + bad.length, `seed ${seed}`).toBe(4);
      expect(good.length, `seed ${seed}`).toBe(1);
      expect(q.answer).toBe(good[0]?.id);
      mcqShape(q, `recoverable ${seed}`);
      seen.add(recoverable[0]?.test(good[0]?.text ?? '') ? 'ordinary' : 'special');
    }
    expect([...seen].sort()).toEqual(['ordinary', 'special']);
  });

  it('tf-damages-rules: every statement and both verdicts', () => probeTf('L06.tf-damages-rules', DAMAGES));

  it('mcq-kind-of-damages: all five scenarios classified from the facts', () => {
    const table: [string, RegExp, string][] = [
      ['ordinary', /awarded .+ the difference between the contract price and the market price on that date\./, 'Ordinary damages'],
      ['special', /Besides the rise in price, the court awarded .+ the loss on a resale contract that .+ was told about when the contract was made\./, 'Special damages'],
      ['cheque', /wrongfully dishonoured a cheque .+ had enough funds/, 'Exemplary damages'],
      ['marry', /broke a promise to marry/, 'Exemplary damages'],
      ['nominal', /market price was below the contract price, so .+ lost nothing/, 'Nominal damages'],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-kind-of-damages', seed);
      const hits = table.filter(([, re]) => re.test(q.prompt.text));
      expect(hits.length, q.prompt.text).toBe(1);
      expect(answerText(q)).toBe(hits[0]?.[2]);
      mcqShape(q, `kind ${seed}`);
      seen.add(hits[0]?.[0] ?? '');
    }
    expect(seen.size).toBe(5);
  });

  it('tf-kinds-of-damages: every statement and both verdicts', () => probeTf('L06.tf-kinds-of-damages', KINDS));

  it('set-supply-dispute: every part recomputed; knowledge branches and both mitigation verdicts', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L06.set-supply-dispute', seed);
      const t = q.prompt.text;
      const qty = quantity(t);
      const price = amountAfter(t, 'at ');
      const market = amountAfter(t, 'the market price was ');
      const k = amountAfter(t, 'compensation of ');
      const told = /about this resale when the contract was made/.test(t);
      const branch = told ? 'told' : /only after the contract was made/.test(t) ? 'later' : /was never told/.test(t) ? 'never' : '';
      expect(branch).not.toBe('');
      const ordinary = (market - price) * qty;
      const [a, b, c, d] = q.items as [NumericQuestion, McqQuestion, NumericQuestion, TfQuestion];
      expect(q.items.map((i) => i.kind)).toEqual(['numeric', 'mcq', 'numeric', 'tf']);
      expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
      expect(a.answer).toBe(ordinary);
      numErrors(a, { 'Claimed the whole cost of the substitute goods.': market * qty, 'Claimed the contract price.': price * qty }, `supply a ${seed}`);
      expect(answerText(b)).toMatch(told ? /^Yes, because the seller knew of the resale when the contract was made$/ : /^No, because the seller did not know of the resale when the contract was made$/);
      mcqShape(b, `supply b ${seed}`);
      for (const o of b.options) if (o.id !== b.answer) expect(o.text.slice(0, 3), `supply b ${seed}: ${o.text}`).not.toBe(answerText(b).slice(0, 3));
      expect(c.answer).toBe(ordinary + (told ? k : 0));
      numErrors(c, {
        'Left out the known special loss.': ordinary,
        'Took the whole cost of the substitute goods.': market * qty + (told ? k : 0),
        'Added a special loss the seller did not know of when contracting.': ordinary + k,
      }, `supply c ${seed}`);
      const name = judge(MITIGATION, statementOf(d.prompt.text), `supply d ${seed}`);
      expect(d.answer).toBe(verdictOf(MITIGATION, name));
      seen.add(`${branch}:${name}`);
    }
    expect(seen.size).toBe(6);
  });

  it('long-damages-case: 2/2/1/1/1 and both amounts recomputed for every knowledge branch', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L06.long-damages-case', seed);
      const t = q.prompt.text;
      const facts = t.slice(0, t.indexOf('(a)'));
      const qty = quantity(t);
      const price = amountAfter(t, 'at ');
      const market = amountAfter(t, 'the market price was ');
      const k = amountAfter(t, 'compensation of ');
      const r = amountAfter(t, 'also claims ');
      const branch = /only after the contract was made/.test(facts) ? 'later' : /was never told/.test(facts) ? 'never' : /about this resale when the contract was made/.test(facts) ? 'told' : '';
      expect(branch).not.toBe('');
      const told = branch === 'told';
      // Part (b) flips the knowledge: told becomes told only after; otherwise becomes told when contracting.
      expect(t.slice(t.indexOf('(b)'))).toMatch(told ? /about the resale only after the contract was made\?$/ : /about the resale when the contract was made\?$/);
      const ordinary = (market - price) * qty;
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      const [p, f, c, v, vc] = q.steps.map((s) => s.text);
      expect(p).toMatch(/^Provision: under Section 73,.+ remote and indirect loss.+ means which existed of remedying/);
      expect(f).toMatch(/^Facts applied: /);
      expect(f).toContain(`₹ ${ordinary.toLocaleString('en-IN')}`);
      expect(f).toMatch(told ? /was told of the resale when the contract was made, so it is recoverable/ : /did not know of the resale when the contract was made, so it is not recoverable/);
      expect(f).toMatch(new RegExp(`claim of ₹ ${r.toLocaleString('en-IN')} is remote and indirect`));
      expect(c).toMatch(/^Conclusion: /);
      expect(toNum(/₹ ([\d,]+)/.exec(c ?? '')?.[1])).toBe(ordinary + (told ? k : 0));
      expect(v).toMatch(told ? /^Variation: .+ only after .+, so it would not be recoverable\.$/ : /^Variation: .+ been told of the resale when the contract was made,.+, so it would be recoverable\.$/);
      expect(toNum(/₹ ([\d,]+)/.exec(vc ?? '')?.[1])).toBe(told ? ordinary : ordinary + k);
      seen.add(branch);
    }
    expect([...seen].sort()).toEqual(['later', 'never', 'told']);
  });
});

// ---------------------------------------------------------------- c4 Section 74

describe('L06 probe: Section 74 (c4)', () => {
  it('num-stipulated-sum: the lower of the accepted loss and the sum named, on both sides of the cap', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L06.num-stipulated-sum', seed);
      const t = q.prompt.text;
      const named = amountAfter(t, 'shall pay .+? ');
      const loss = amountAfter(t, 'actual loss of ');
      expect(t).toMatch(/which the court accepts as reasonable compensation/);
      expect(q.conventions.join(' ')).toMatch(/not a bond for the performance of a public duty/);
      expect(q.answer, `seed ${seed}`).toBe(Math.min(named, loss));
      numErrors(q, {
        'Awarded the whole sum named in the contract.': named,
        'Awarded the whole loss beyond the sum named.': loss,
        'Added the named sum to the loss.': named + loss,
      }, `stipulated ${seed}`);
      expect(q.errors.find((e) => e.key)?.value).toBe(Math.max(named, loss));
      seen.add(loss < named ? 'below' : 'above');
    }
    expect([...seen].sort()).toEqual(['above', 'below']);
  });

  it('mcq-section-74: ordinary clause, public-duty bond and increased interest', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-section-74', seed);
      const t = q.prompt.text;
      let c: string;
      let want: RegExp;
      if (/^As required by law, .+ bond for the performance of a public duty in which the public are interested/.test(t)) [c, want] = ['bond', /^The whole sum named/];
      else if (/from the date of any default, interest will be charged at 36%/.test(t)) [c, want] = ['interest', /^The higher rate may be a penalty/];
      else if (/shall pay .+ if delivery is late\. .+ well below/.test(t)) [c, want] = ['ordinary', /^Reasonable compensation, not exceeding the sum named$/];
      else throw new Error(`unclassified: ${t}`);
      expect(answerText(q), `seed ${seed}`).toMatch(want);
      mcqShape(q, `s74 ${seed}`);
      seen.add(c);
    }
    expect([...seen].sort()).toEqual(['bond', 'interest', 'ordinary']);
  });

  it('tf-section-74: every statement and both verdicts', () => probeTf('L06.tf-section-74', S74_RULES));

  it('set-penalty-clause: capped amount on both sides; part (c) over the bond and interest statements', () => {
    const seen = new Set<string>();
    const cRules = S74_RULES.filter(([n]) => /^(bond|interest)/.test(n));
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L06.set-penalty-clause', seed);
      const t = q.prompt.text;
      const named = amountAfter(t, 'shall pay .+? ');
      const loss = amountAfter(t, 'actual loss of ');
      const [a, b, c] = q.items as [McqQuestion, NumericQuestion, TfQuestion];
      expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'numeric', 'tf']);
      expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
      expect(q.items.every((i) => i.id.startsWith(`gen:L06.set-penalty-clause:3:${seed}#`))).toBe(true);
      expect(answerText(a)).toBe('Reasonable compensation, not exceeding the sum named');
      mcqShape(a, `penalty a ${seed}`);
      expect(b.answer).toBe(Math.min(named, loss));
      numErrors(b, { 'Awarded the whole sum named.': named, 'Awarded the loss beyond the sum named.': loss, 'Added the named sum to the loss.': named + loss }, `penalty b ${seed}`);
      const name = judge(cRules, statementOf(c.prompt.text), `penalty c ${seed}`);
      expect(c.answer).toBe(verdictOf(cRules, name));
      seen.add(`${loss < named ? 'below' : 'above'}:${name}`);
    }
    expect(seen.size).toBe(8);
  });
});

// ---------------------------------------------------------------- c5 to c7 other remedies

describe('L06 probe: quantum meruit, court orders, rescission (c5 to c7)', () => {
  it('mcq-quantum-meruit: exactly one situation gives a claim, each of the three kinds appears', () => {
    const claim: [string, RegExp][] = [
      ['prevented', /wrongfully stopped .+ from finishing a building contract after .+ had done part of the work$/],
      ['void', /supplied goods to .+ under an agreement later found to be void, and .+ kept and used the goods$/],
      ['noPrice', /did work for .+ at the request of .+, no price was fixed, and .+ accepted the work$/],
    ];
    const noClaim = [/abandoned, halfway and without any fault of/, /intending it as a free favour, and said so at the time$/, /has paid that price in full$/];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-quantum-meruit', seed);
      const good = q.options.filter((o) => claim.some(([, re]) => re.test(o.text)));
      expect(good.length + q.options.filter((o) => noClaim.some((re) => re.test(o.text))).length).toBe(4);
      expect(good.length).toBe(1);
      expect(q.answer).toBe(good[0]?.id);
      mcqShape(q, `qm ${seed}`);
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text ?? '';
      expect(key).toMatch(/abandoned, halfway/);
      seen.add(claim.find(([, re]) => re.test(good[0]?.text ?? ''))?.[0] ?? '');
    }
    expect([...seen].sort()).toEqual(['noPrice', 'prevented', 'void']);
  });

  it('num-quantum-meruit: the completed share of the lump sum, for every kind of work', () => {
    const tasks = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L06.num-quantum-meruit', seed);
      const t = q.prompt.text;
      const lump = amountAfter(t, 'lump sum of ');
      const m = /completed (\d+) of the (\d+) (\w+),/.exec(t);
      const done = Number(m?.[1]);
      const n = Number(m?.[2]);
      expect(done > 0 && done < n).toBe(true);
      expect(t).toMatch(/wrongfully refused to let .+ go on with the work/);
      expect(q.answer * n).toBe(lump * done);
      expect(Number.isInteger(q.answer)).toBe(true);
      numErrors(q, { 'Claimed the whole lump sum.': lump, 'Valued the part left undone.': lump - q.answer }, `qm num ${seed}`);
      tasks.add(m?.[3] ?? '');
    }
    expect([...tasks].sort()).toEqual(['classrooms', 'cottages', 'flats', 'kilometres']);
  });

  it('tf-quantum-meruit: every statement and both verdicts', () => probeTf('L06.tf-quantum-meruit', QM_RULES));

  it('mcq-equitable-remedy: land and unique article ordered, negative promises restrained, personal skill left to damages', () => {
    const table: [string, RegExp, string][] = [
      ['land', /agreed to sell a particular plot of land .+ wants the land itself\./, 'Specific performance'],
      ['painting', /rare eighteenth-century painting, the only one of its kind,.+ wants the painting itself\./, 'Specific performance'],
      ['singer', /well-known singer, agreed to sing only at .+ not to sing anywhere else/, 'Injunction'],
      ['chemist', /promising not to let any other part of the same building to another chemist/, 'Injunction'],
      ['portrait', /a portrait painter, agreed to paint a portrait .+ asks the court to order/, 'Damages only'],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L06.mcq-equitable-remedy', seed);
      expect(q.conventions.join(' ')).toMatch(/Specific Relief Act, 1963/);
      const hits = table.filter(([, re]) => re.test(q.prompt.text));
      expect(hits.length, q.prompt.text).toBe(1);
      expect(answerText(q)).toBe(hits[0]?.[2]);
      mcqShape(q, `equitable ${seed}`);
      seen.add(hits[0]?.[0] ?? '');
    }
    expect(seen.size).toBe(5);
  });

  it('tf-equitable-remedies: every statement and both verdicts', () => probeTf('L06.tf-equitable-remedies', EQUITABLE));

  it('num-rescission-compensation: advance back plus the rise in price; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L06.num-rescission-compensation', seed);
      const t = q.prompt.text;
      const qty = quantity(t);
      const price = amountAfter(t, 'at ');
      const advance = amountAfter(t, 'and paid ');
      const market = amountAfter(t, 'in the market at ');
      expect(t).toMatch(/rightly rescinded the contract that day/);
      expect(advance < price * qty).toBe(true);
      expect(q.answer).toBe(advance + (market - price) * qty);
      numErrors(q, {
        'Thought rescinding gives up the claim to compensation.': advance,
        'Left out the advance.': (market - price) * qty,
        'Took the whole cost of the substitute goods.': advance + market * qty,
      }, `rescission ${seed}`);
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/rescinding gives up the claim/);
    }
  });

  it('tf-rescission: every statement and both verdicts', () => probeTf('L06.tf-rescission', RESCISSION));

  it('long-remedies-note: five one-mark remedies, every prompt form', () => {
    const prompts = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L06.long-remedies-note', seed);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
      const heads = q.steps.map((s) => s.text.split(':')[0]);
      expect(heads).toEqual(['Rescission', 'Damages under Section 73', 'Sum named under Section 74', 'Quantum meruit', 'Specific performance and injunction']);
      expect(q.steps[0]?.text).toMatch(/Section 75/);
      expect(q.steps.map((s) => s.text).join(' ')).not.toMatch(/damages are (?:not )?(?:an )?(?:in)?adequate/i);
      const forms: [string, RegExp][] = [
        ['general', /^Explain the remedies available to the aggrieved party when a contract is broken\.$/],
        ['advise', /^.+ has broken a contract with .+\. Briefly explain the remedies the law offers .+\.$/],
        ['note', /^.+ asks what can be done now that .+ has broken their contract\. Write a short note on the remedies for breach of contract\.$/],
      ];
      const hit = forms.filter(([, re]) => re.test(q.prompt.text));
      expect(hit.length, q.prompt.text).toBe(1);
      prompts.add(hit[0]?.[0] ?? '');
    }
    expect([...prompts].sort()).toEqual(['advise', 'general', 'note']);
  });
});

describe('L06 probe: coverage', () => {
  it('every question states the Act it is answered under', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 20)) {
        const q = build<Question>(t.id, seed);
        expect(q.conventions[0], t.id).toBe('Answer under the Indian Contract Act, 1872.');
        if (q.kind === 'long') expect(q.explanation, t.id).toMatch(/On the changed facts: |^The remedy depends/);
      }
    }
  });

  it('probed every template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
