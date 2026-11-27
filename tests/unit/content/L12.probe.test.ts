/**
 * Examiner probe for L12. Every answer is decided again from the printed question alone by a rule
 * table written here: the facts are recognised by their own wording, and the verdict follows from the
 * provision of the Sale of Goods Act, 1930 that applies (Sections 11 to 17 and caveat emptor). Seeds
 * 1000 to 1300 of every template are probed, and each test records which case of the bank (and which
 * branch of a set or long answer) every seed drew, failing if a case never appears.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L12';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const ACT = 'Answer under the Sale of Goods Act, 1930.';
const SILENT = 'The contract says nothing on the point beyond what the facts state.';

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

function mcqForm(q: McqQuestion) {
  expect(q.options).toHaveLength(4);
  expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort();
  expect(q.errors.map((e) => e.value).sort()).toEqual(wrong);
  expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
  for (const e of q.errors) expect(e.mistake.length * e.why.length).toBeGreaterThan(0);
  // A Yes/No answer never shares its verdict with a wrong option.
  const verdict = /^(Yes|No)\b/.exec(answerText(q))?.[1];
  if (verdict !== undefined) for (const o of q.options.filter((x) => x.id !== q.answer)) expect(o.text.startsWith(verdict), o.text).toBe(false);
}

/** The one rule of a table that fits the text; fails when none or several fit. */
function one<R extends { re: RegExp }>(table: R[], text: string): R {
  const hits = table.filter((r) => r.re.test(text));
  expect(hits.length, text).toBe(1);
  return hits[0] as R;
}

const W = '([A-Z][a-z]+)';
const FIRM = '([A-Z][a-z]+ [A-Z][a-z]+)';
const rx = (s: string) => new RegExp(s);

// ---------------------------------------------------------------- true/false rule tables

interface TfRule {
  re: RegExp;
  verdict: boolean;
}

function probeTf(id: string, rules: TfRule[]) {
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
    expect(q.conventions).toEqual([ACT]);
    expect(q.reason).toMatch(/Sections? 1[1-7]|caveat emptor/i);
  }
  expect(seen.size, id).toBe(rules.length);
}

// ---------------------------------------------------------------- multiple-choice rule tables

interface McqRule {
  re: RegExp;
  /** The answer a sound learner gives: a pattern, or a function of the facts' captures. */
  answer: RegExp | ((m: RegExpExecArray) => RegExp);
  /** The key slip, as a pattern (or a function of the captures). */
  key: RegExp | ((m: RegExpExecArray) => RegExp);
}

function probeMcq(id: string, rules: McqRule[], conventions: string[] = [ACT], extra?: (q: McqQuestion, m: RegExpExecArray) => void) {
  const seen = new Set<RegExp>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    mcqForm(q);
    const facts = q.prompt.text;
    const r = one(rules, facts);
    seen.add(r.re);
    const m = r.re.exec(facts) as RegExpExecArray;
    const ans = typeof r.answer === 'function' ? r.answer(m) : r.answer;
    const key = typeof r.key === 'function' ? r.key(m) : r.key;
    expect(answerText(q), facts).toMatch(ans);
    for (const o of q.options.filter((x) => x.id !== q.answer)) expect(o.text, facts).not.toMatch(ans);
    expect(keyText(q), facts).toMatch(key);
    expect(q.conventions).toEqual(conventions);
    extra?.(q, m);
  }
  expect(seen.size, id).toBe(rules.length);
}

// ---------------------------------------------------------------- c1: conditions, warranties, time

describe('L12 probe: conditions and warranties (Sections 11 and 12)', () => {
  it('mcq-condition-or-warranty: essential is a condition, a free extra a warranty, and the label does not decide', () => {
    probeMcq('L12.mcq-condition-or-warranty', [
      // Section 12(4): called a "warranty", but the use is the only reason for buying: condition.
      { re: /calls it a "warranty" that the .+ will be able .+ buying it only for that use\. How is this stipulation classified\?$/, answer: /^A condition: the parties’ label does not decide/, key: /^A warranty: the parties themselves called it a warranty/ },
      // Section 12(3): a free side item is collateral.
      { re: /will supply a free (.+) with it\. How is the promise of the free \1 classified\?$/, answer: /^A warranty: it is collateral/, key: /^A condition: every stipulation/ },
      // Section 12(2): the stated use is the whole reason for the purchase.
      { re: /must be able .+, which is the whole reason \w+ is buying it\. How is this stipulation classified\?$/, answer: /^A condition: it is essential to the main purpose/, key: /^A warranty: it is collateral/ },
    ]);
  });

  probeTfCase('tf-condition-warranty', [
    { re: /call one of the terms of their contract of sale a "warranty"\. That term may still be a condition\.$/, verdict: true },
    { re: /breaks a warranty in its contract with \w+, \w+ may claim damages but may not reject the goods/, verdict: true },
    { re: /breaks a warranty in its contract with \w+, \w+ may reject the goods/, verdict: false },
    { re: /30 days’ credit, and the contract says nothing more about payment\. The time of payment is not of the essence/, verdict: true },
    { re: /30 days’ credit, and the contract says nothing more about payment\. The time of payment is of the essence/, verdict: false },
    { re: /that is essential to its main purpose is a condition\.$/, verdict: true },
    { re: /that is collateral to its main purpose is a condition\.$/, verdict: false },
    { re: /depends only on the word the contract uses/, verdict: false },
  ]);

  it('mcq-remedy-for-breach: a broken condition refused at once allows rejection; a missing free extra gives damages', () => {
    probeMcq('L12.mcq-remedy-for-breach', [
      {
        re: rx(`^${W} agrees to buy an? (.+?) from ${FIRM} .+which is the whole reason \\1 is buying it\\. On delivery, \\1 tests it, finds that it .+, and at once refuses to take it\\.`),
        answer: (m) => rx(`^${m[1]} may reject the ${m[2]} and treat the contract as repudiated\\.$`),
        key: (m) => rx(`^${m[1]} may claim damages only and must keep the ${m[2]}\\.$`),
      },
      {
        re: rx(`^${W} agrees to buy an? (.+?) from ${FIRM} .+will supply a free (.+) with it\\. The \\2 is delivered and works exactly as agreed, but \\3 fails to supply the free \\4\\.`),
        answer: (m) => rx(`^${m[1]} may claim damages but may not reject the ${m[2]}\\.$`),
        key: (m) => rx(`^${m[1]} may reject the ${m[2]} and treat the contract as repudiated\\.$`),
      },
    ]);
  });

  it('mcq-time-stipulation: time of payment is not of the essence unless the contract says so; delivery time made essential is a condition', () => {
    const days = new Set<number>();
    probeMcq(
      'L12.mcq-time-stipulation',
      [
        // Section 11 presumption, with nothing in the contract to displace it.
        { re: /The contract states that the price is payable on 1 March and that the goods will be delivered on payment\. By (\d+) March/, answer: /^No: unless a different intention appears/, key: /^Yes: every time limit/ },
        // The contract expressly makes time of payment essential.
        { re: /"The price is payable on 1 March, the goods will be delivered on payment, and time of payment is of the essence of this contract\." By (\d+) March/, answer: /^Yes: the contract shows an intention that time of payment is of the essence/, key: /^No: time of payment is never of the essence/ },
        // A stipulation as to time other than payment, made essential by the contract.
        { re: /"Delivery by 25 September; time of delivery is of the essence\." .+ delivers (\d+) days late and \w+ refuses to take the goods/, answer: /^Yes: the contract makes time of delivery of the essence/, key: /^No: stipulations as to time are never of the essence/ },
      ],
      [ACT, SILENT],
      (q, m) => {
        // Any wrong option that names the length of the delay names it correctly from the printed dates.
        const late = /By \d+ March/.test(m[0]) ? Number(m[1]) - 1 : Number(m[1]);
        days.add(late);
        for (const o of q.options) {
          const d = /a delay of (?:only )?(\d+) days/.exec(o.text);
          if (d) expect(Number(d[1]), o.text).toBe(late);
        }
      },
    );
    expect(days.size).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------- c2: condition treated as warranty

/** Section 13: has the buyer rejected at once, accepted the goods, or elected for damages? */
type C2 = 'rejected' | 'accepted' | 'elected' | 'collateral';
const C2_FACTS: { re: RegExp; k: C2 }[] = [
  { re: /On delivery, \w+ tests the .+, finds that it .+, and returns it to .+ the same day\./, k: 'rejected' },
  { re: /keeps the .+ and uses it in the business for (two|three|four|five|six) months without complaint, and only then complains/, k: 'accepted' },
  { re: /writes to .+: "I will keep the .+; please pay me compensation for the shortfall\." A week later \w+ changes course/, k: 'elected' },
  { re: /will supply a free .+ never supplies the free /, k: 'collateral' },
];

function c2Of(text: string): C2 {
  const k = one(C2_FACTS, text).k;
  // The single lot and full payment make the contract not severable; every Section 13 scenario says so.
  if (k !== 'collateral') expect(text).toMatch(/The goods are delivered in one lot and paid for in full\./);
  return k;
}

function probeTfCase(name: string, rules: TfRule[]) {
  it(`${name}: every statement re-judged`, () => probeTf(`L12.${name}`, rules));
}

describe('L12 probe: when a condition is treated as a warranty (Section 13)', () => {
  it('mcq-condition-as-warranty: rejection survives only without waiver, election or acceptance', () => {
    const seen = new Set<C2>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L12.mcq-condition-as-warranty', seed);
      mcqForm(q);
      const k = c2Of(q.prompt.text);
      seen.add(k);
      const rejectable = k === 'rejected';
      expect(answerText(q), q.prompt.text).toMatch(rejectable ? /^Yes: / : /^No: /);
      if (k === 'rejected') expect(keyText(q)).toMatch(/^No: once goods are delivered/);
      if (k === 'accepted') expect(answerText(q)).toMatch(/not severable .* accepted the goods/);
      if (k === 'elected') expect(answerText(q)).toMatch(/elected to treat the breach of condition as a breach of warranty/);
      if (k !== 'rejected') expect(keyText(q)).toMatch(/^Yes: a breach of condition always allows/);
      expect(q.conventions).toEqual([ACT]);
    }
    expect([...seen].sort()).toEqual(['accepted', 'elected', 'rejected']);
  });

  probeTfCase('tf-condition-as-warranty', [
    { re: /breaks a condition it was to fulfil, \w+ may waive the condition or elect to treat the breach as a breach of warranty\.$/, verdict: true },
    { re: /accepted the whole of the goods .+ not severable.+ can treat a breach of condition by .+ only as a breach of warranty\.$/, verdict: true },
    { re: /accepted the whole of the goods .+ not severable.+ may still reject the goods for a breach of condition\.$/, verdict: false },
    { re: /elects to treat a breach of condition .+ as a breach of warranty, \w+ may still claim damages\.$/, verdict: true },
    { re: /elects to treat a breach of condition .+ as a breach of warranty, \w+ loses every remedy\.$/, verdict: false },
    { re: /cannot waive a condition that .+ was to fulfil/, verdict: false },
  ]);

  it('set-case-remedy: classify, give the remedy, and judge the changed facts', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L12.set-case-remedy', seed);
      const facts = q.prompt.text.split('\n\n')[1] ?? '';
      const k = c2Of(facts);
      expect(k).not.toBe('elected');
      expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'mcq', 'tf']);
      expect(q.items.map((i) => i.marks)).toEqual([2, 2, 2]);
      expect(q.marks).toBe(6);
      const [a, b, c] = q.items as [McqQuestion, McqQuestion, TfQuestion];
      mcqForm(a);
      mcqForm(b);
      // (a) the free extra is collateral; the stated use is essential.
      expect(answerText(a)).toMatch(k === 'collateral' ? /^A warranty: it is collateral/ : /^A condition: it is essential/);
      // (b) only an unaccepted breach of condition allows rejection.
      expect(answerText(b)).toMatch(k === 'rejected' ? /^Reject the .+ and treat the contract as repudiated\.$/ : /^Claim damages only, keeping the goods\.$/);
      expect(keyText(b)).toMatch(k === 'rejected' ? /^Claim damages only/ : /^Reject the /);
      // (c) the changed facts, re-judged.
      const s = statement(c);
      const v = one(
        [
          { re: /^\(c\) If \w+ had kept the .+ and used it for \w+ months before complaining of the shortfall, \w+ would be left with a claim for damages only\.$/, verdict: true, k: 'rejected' },
          { re: /^\(c\) If \w+ had kept the .+ and used it for \w+ months before complaining of the shortfall, \w+ could still reject it\.$/, verdict: false, k: 'rejected' },
          { re: /^\(c\) If \w+ had tested the .+ on delivery and returned it the same day, \w+ could have rejected it\.$/, verdict: true, k: 'accepted' },
          { re: /^\(c\) Even if \w+ had tested the .+ on delivery and returned it the same day, \w+ would be limited to damages\.$/, verdict: false, k: 'accepted' },
          { re: /^\(c\) If the contract had shown that the .+ was essential to the main purpose of the purchase, the stipulation would have been a condition\.$/, verdict: true, k: 'collateral' },
          { re: /^\(c\) If .+ had supplied the .+ a month late instead of never, \w+ could have rejected the .+\.$/, verdict: false, k: 'collateral' },
        ],
        s,
      );
      expect(v.k, s).toBe(k);
      expect(c.answer, s).toBe(v.verdict);
      expect(c.errors[0]?.value).toBe(!v.verdict);
      branches.add(`${k}:${v.verdict}`);
    }
    expect(branches.size).toBe(6);
  });

  it('long-case-remedy: provision, facts, conclusion and the changed facts follow Sections 12 and 13', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L12.long-case-remedy', seed);
      const [facts, ask] = q.prompt.text.split('\n\n') as [string, string];
      longForm(q);
      const labelled = /The contract calls it a "warranty" that the .+ the only use for which \w+ is buying it\. On delivery, \w+ tests it, finds that it .+, and refuses to take it\./.test(facts);
      const k = labelled ? 'labelled' : c2Of(facts);
      branches.add(k);
      const [prov, , concl, , vconcl] = q.steps.map((s) => s.text) as string[];
      if (k === 'labelled') {
        expect(prov).toMatch(/Section 12\(2\).*Section 12\(3\).*Section 12\(4\)/);
        expect(concl).toMatch(/^Conclusion: \w+ may reject the .+ and treat the contract as repudiated/);
        expect(ask).toMatch(/if the only term broken had been the promise of .+ to supply a free /);
        expect(vconcl).toMatch(/^Variation conclusion: \w+ could then claim damages only, and could not reject/);
      } else if (k === 'accepted') {
        expect(prov).toMatch(/Section 13\(2\)/);
        expect(concl).toMatch(/^Conclusion: \w+ cannot reject the .+ but may claim damages/);
        expect(ask).toMatch(/if \w+ had tested it on delivery and returned it the same day\?$/);
        expect(vconcl).toMatch(/^Variation conclusion: \w+ could then reject/);
      } else {
        expect(k).toBe('elected');
        expect(prov).toMatch(/Section 13\(1\)/);
        expect(concl).toMatch(/^Conclusion: \w+ cannot now return the .+ but may claim damages/);
        expect(ask).toMatch(/if \w+ had simply refused the goods on delivery, without writing that letter\?$/);
        expect(vconcl).toMatch(/^Variation conclusion: \w+ could then reject/);
      }
    }
    expect([...branches].sort()).toEqual(['accepted', 'elected', 'labelled']);
  });
});

function longForm(q: LongQuestion) {
  expect(q.marks).toBe(7);
  expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
  expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
  expect(q.conventions).toEqual([ACT]);
  expect(q.prompt.text).toMatch(/What would be your answer if/);
  const vc = q.steps[4]?.text.replace(/^Variation conclusion: /, '') ?? '';
  expect(q.explanation).toContain(` On the changed facts: ${vc}`);
}

// ---------------------------------------------------------------- c3 to c6: implied terms

describe('L12 probe: implied conditions and warranties (Sections 14 to 17)', () => {
  it('mcq-title: stolen goods return the full price; an agreement to sell needs title only when property passes; lent goods break the condition', () => {
    probeMcq(
      'L12.mcq-title',
      [
        { re: rx(`^${W} sells .+ to ${W} .+\\. \\2 uses it for (\\w+) months\\. Then the police take it from \\2 and return it to ${W}, its true owner, from whom it had been stolen before \\1 sold it\\.`), answer: /^The full price: /, key: (m) => rx(`^The price less a charge for the ${m[3]} months’ use\\.$`) },
        { re: /agrees on 1 June to sell .+ to be delivered on 1 July\. .+ does not own the goods when the agreement is made, but buys them from a grower on 20 June and delivers them on 1 July\./, answer: /^No: in an agreement to sell, the seller need only have the right to sell when the property is to pass\.$/, key: /^Yes: the seller must own the goods on the day the agreement is made\.$/ },
        { re: /Neither knows that the .+ belongs to \w+, who had only lent it to \w+\. A week later \w+ lawfully takes it back\./, answer: /^The implied condition that the seller has a right to sell the goods\.$/, key: /undisclosed charge/ },
      ],
      [ACT],
      (q) => {
        // Open point 8: quiet possession, arguably broken too in the lent-goods case, is never offered.
        for (const o of q.options) expect(o.text).not.toMatch(/quiet possession/);
      },
    );
  });

  it('mcq-description: wrong variety, sample plus description, and a private seller all break Section 15', () => {
    probeMcq('L12.mcq-description', [
      { re: /orders .+ of (.+) from .+\. .+ delivers (.+) of equally good quality and of the same market price\./, answer: /^The implied condition that the goods shall correspond with the description\.$/, key: /merchantable quality/ },
      { re: /described as "(.+)" from .+ after seeing a sample\. The bulk delivered matches the sample exactly, but both the sample and the bulk turn out to be (.+)\./, answer: /^The implied condition of correspondence with description, which a match with the sample does not satisfy\.$/, key: /^None: the bulk corresponds with the sample/ },
      { re: /a schoolteacher who does not deal in vehicles, advertises .+ as a "2023 model, diesel" .+ saw only photographs\. On delivery \w+ finds that it is a 2019 petrol model and refuses to take it\./, answer: /^Yes: the car does not correspond with its description/, key: /applies only when the seller deals in goods/ },
    ]);
  });

  probeTfCase('tf-title-description', [
    { re: /agrees to sell goods to \w+ next month\. The implied condition as to title requires only that .+ will have the right to sell when the property is to pass\.$/, verdict: true },
    { re: /by sample as well as by description\. It is not enough that the bulk corresponds with the sample/, verdict: true },
    { re: /by sample as well as by description\. If the bulk corresponds with the sample, .+ has performed even though/, verdict: false },
    { re: /who does not deal in such goods, sells goods to \w+ by description\. The goods must still correspond with the description\.$/, verdict: true },
    { re: /who does not deal in such goods, sells goods to \w+ by description\. Because \w+ is not a dealer, the goods need not correspond/, verdict: false },
    { re: /sold stolen goods to .+ Because the right to sell is only an implied warranty/, verdict: false },
  ]);

  it('mcq-sample: lower grade, no chance to compare, and a latent defect map to Section 17(2)(a), (b) and (c)', () => {
    probeMcq('L12.mcq-sample', [
      { re: /on the basis of a sample\. The bulk delivered is of the right variety but of a clearly lower grade than the sample\./, answer: /^The condition that the bulk shall correspond with the sample in quality\.$/, key: /^None: the buyer saw the sample/ },
      { re: /on the basis of a sample\. .+ delivers the goods sealed and insists that \w+ sign for them and pay before opening any of them\./, answer: /^The condition that the buyer shall have a reasonable opportunity of comparing the bulk with the sample\.$/, key: /^The condition that the bulk shall correspond/ },
      { re: /on the basis of a sample\. The bulk looks exactly like the sample, but a hidden fungus, which only a laboratory test could detect, .+ found in the sample too\./, answer: /^The condition that the goods are free from any defect making them unmerchantable that a reasonable examination of the sample would not reveal\.$/, key: /^None: the bulk corresponds with the sample/ },
    ]);
  });

  probeTfCase('tf-sample', [
    { re: /by sample\. There is an implied condition that the bulk shall correspond with the sample in quality\.$/, verdict: true },
    { re: /by sample\. \w+ is entitled to a reasonable opportunity of comparing/, verdict: true },
    { re: /by sample\. .+ is liable for a hidden defect .+ would not have revealed\.$/, verdict: true },
    { re: /by sample\. .+ is liable even for a defect that a reasonable examination of the sample would have revealed\.$/, verdict: false },
    { re: /by sample\. Once the bulk corresponds with the sample, \w+ has no claim even if a hidden defect/, verdict: false },
    { re: /by sample\. .+ may require \w+ to accept the goods without any chance of comparing/, verdict: false },
  ]);

  it('mcq-fitness-for-purpose: Section 16(1) needs purpose, reliance and a seller in that trade, and not a trade-name purchase', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L12.mcq-fitness-for-purpose', seed);
      mcqForm(q);
      const t = q.prompt.text;
      expect(t).toMatch(/It works well for ordinary use but /);
      const purposeKnown = /needs an? .+ to |is wanted to |mentioning that it is wanted to /.test(t);
      const reliance = /asks the firm to choose a suitable one/.test(t);
      const inTrade = /, a dealer in /.test(t) && !/never dealt in/.test(t);
      const tradeName = /asks for "the [A-Z][a-z]+ [XZM]-\d+" .+ by its trade name/.test(t);
      expect(purposeKnown, t).toBe(true);
      const fit = purposeKnown && reliance && inTrade && !tradeName;
      const why = tradeName ? 'trade name' : !inTrade ? 'not in trade' : 'implied';
      seen.add(why);
      expect(answerText(q), t).toMatch(fit ? /^Yes: \w+ made the purpose known and relied/ : /^No: /);
      if (why === 'trade name') {
        expect(answerText(q)).toMatch(/specified article under its trade name/);
        expect(keyText(q)).toMatch(/told the seller the purpose/);
      }
      if (why === 'not in trade') {
        expect(answerText(q)).toMatch(/not of a description that it is in the course of \w+’s business to supply/);
        expect(keyText(q)).toMatch(/made the purpose known, which is enough/);
      }
      if (why === 'implied') expect(keyText(q)).toMatch(/let the buyer beware/);
    }
    expect([...seen].sort()).toEqual(['implied', 'not in trade', 'trade name']);
  });

  it('mcq-merchantable-quality: Section 16(2) needs a dealer and fails only for defects the examination ought to show', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L12.mcq-merchantable-quality', seed);
      mcqForm(q);
      const t = q.prompt.text;
      const dealer = /, an? (dealer in .+?|wholesale dealer|grocery dealer),/.test(t) && !/who does not deal in such goods/.test(t);
      const examined = /inspects|examin/i.test(t.replace(/no reasonable examination could have found it/, ''));
      const visible = /plainly visible in every bag opened/.test(t);
      const eatable = /ready-to-eat/.test(t);
      const breach = dealer && !(examined && visible);
      const k = !dealer ? 'non-dealer' : examined && visible ? 'examined' : examined ? 'hidden after inspection' : eatable ? 'eatable' : 'catalogue';
      seen.add(k);
      expect(answerText(q), t).toMatch(breach ? /^Yes: / : /^No: /);
      const keys: Record<string, RegExp> = {
        'non-dealer': /^Yes: every seller impliedly promises/,
        examined: /^Yes: goods bought from a dealer must always/,
        'hidden after inspection': /^No: a buyer who examines the goods loses the condition/,
        eatable: /^No: the packets were sealed/,
        catalogue: /^No: \w+ named no particular purpose/,
      };
      expect(keyText(q), t).toMatch(keys[k] as RegExp);
      if (eatable) expect(answerText(q)).toMatch(/wholesome/);
      // Regression for the timing slip: no defect is said to appear "a month later ... within" days.
      expect(t).not.toMatch(/A month later, its .+ within/);
      expect(t).not.toMatch(/normal use.+normal use/);
    }
    expect(seen.size).toBe(5);
  });

  probeTfCase('tf-quality-fitness', [
    { re: /examined the goods before buying them from .+, a dealer\. There is no implied condition of merchantable quality as regards defects that the examination ought to have revealed\.$/, verdict: true },
    { re: /examined the goods before buying them from .+, a dealer\. .+ is therefore free of the condition .+ even for a hidden defect that no examination could reveal\.$/, verdict: false },
    { re: /buys "the [A-Z][a-z]+ [XZM]-\d+" by its trade name from .+\. There is no implied condition as to its fitness/, verdict: true },
    { re: /express warranty about the goods\. That express warranty does not take away a condition implied by the Act unless it is inconsistent/, verdict: true },
    { re: /express warranty about the goods\. That express warranty always takes away every condition/, verdict: false },
    { re: /deals in the goods but does not make them\. If \w+ makes a particular purpose known and relies/, verdict: true },
    { re: /who does not deal in such goods, sells goods to \w+ by description\. There is an implied condition that the goods are of merchantable quality\.$/, verdict: false },
    { re: /never makes known to .+ the purpose for which the goods are wanted\. There is still an implied condition/, verdict: false },
  ]);

  it('long-implied-conditions: five one-mark points, each with its section and its limit', () => {
    const prompts = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L12.long-implied-conditions', seed);
      prompts.add(q.prompt.text.replace(/[A-Z][a-z]+( [A-Z][a-z]+)?/g, 'X').slice(0, 40));
      expect(q.marks).toBe(5);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
      const [t, d, s, f, m] = q.steps.map((x) => x.text) as string[];
      expect(t).toMatch(/^Title \(Section 14\(a\)\): .*agreement to sell.*property is to pass/);
      expect(d).toMatch(/^Description \(Section 15\): .*sample as well as by description/);
      expect(s).toMatch(/^Sample \(Section 17\): .*bulk.*comparing.*unmerchantable/);
      expect(f).toMatch(/^Fitness for purpose \(Section 16\(1\)\): .*in the course of business.*trade name/);
      expect(m).toMatch(/^Merchantable quality and wholesomeness \(Section 16\(2\)\): .*deals in such goods.*wholesome.*examination/);
      expect(q.conventions).toEqual([ACT]);
    }
    expect(prompts.size).toBeGreaterThanOrEqual(2);
  });

  it('mcq-implied-warranty: an undisclosed hypothecation breaks Section 14(c), and only quiet possession or freedom from charges is a warranty', () => {
    probeMcq(
      'L12.mcq-implied-warranty',
      [
        { re: rx(`^${W} sells a used delivery van to ${W} .+\\. \\1 had hypothecated the van to ${W}, a lender, and did not tell \\2\\. \\3 demands .+ from \\2 before releasing the van, and \\2 pays\\.`), answer: /^Damages, for breach of the implied warranty that the goods are free from any undisclosed charge/, key: /^Rejection of the van, for breach of the implied condition as to title\.$/ },
        { re: /is about to buy .+\. Which of these terms does the Act imply as a warranty, not as a condition\?$/, answer: /^That the buyer shall have and enjoy quiet possession|^That the goods are free from any charge in favour of a third party/, key: /^That the seller has a right to sell the goods\.$/ },
      ],
      [ACT],
      (q) => {
        // Exactly one of the two Section 14 warranties is on offer, so there is one right answer.
        expect(q.options.filter((o) => /quiet possession|free from any (undisclosed )?charge/.test(o.text))).toHaveLength(1);
      },
    );
  });

  probeTfCase('tf-implied-warranties', [
    { re: /there is an implied warranty that \w+ shall have and enjoy quiet possession of the goods\.$/, verdict: true },
    { re: /the right of \w+ to quiet possession of the goods is an implied condition, so any disturbance/, verdict: false },
    { re: /there is an implied warranty that the goods are free from any charge in favour of a third party not declared or known/, verdict: true },
    { re: /who knew when contracting that the goods were pledged to a bank\. .+ is liable under the implied warranty/, verdict: false },
    { re: /^A warranty as to the quality of goods .+ may be annexed to the contract by the usage of trade\.$/, verdict: true },
    { re: /^No warranty as to the quality of goods .+ can be annexed/, verdict: false },
  ]);
});

// ---------------------------------------------------------------- c7: caveat emptor

/** My own table of the exception, if any, that each printed situation raises. */
type Exc = 'fitness' | 'merchantable' | 'sample' | 'description' | 'fraud' | 'none';
const EXC_FACTS: { re: RegExp; e: Exc }[] = [
  { re: /that an? .+ is needed to .+, and leaves the choice to the firm\./, e: 'fitness' },
  { re: /, a dealer in .+, by its catalogue description, naming no purpose and seeing no sample, .+ In normal use, its /, e: 'merchantable' },
  { re: /after seeing a sample, naming no purpose\. The bulk delivered is of a clearly lower grade than the sample\./, e: 'sample' },
  { re: /naming no purpose and seeing no sample\. .+ delivers (.+), which is of good quality\./, e: 'description' },
  { re: /who does not deal in such goods, sells a used .+ filled a crack .+ painted over it so that \w+ would not see it\./, e: 'fraud' },
];
const EXC_LABEL: Record<Exc, string> = {
  fitness: 'Fitness for a particular purpose made known to the seller',
  merchantable: 'Merchantable quality in a sale by description from a dealer',
  sample: 'Sale by sample',
  description: 'Correspondence with description',
  fraud: 'Fraud or active concealment of a defect by the seller',
  none: 'None: caveat emptor applies, and the buyer bears the loss',
};
const EXC_KEY: Record<Exclude<Exc, 'none'>, Exc> = { fitness: 'merchantable', merchantable: 'fitness', sample: 'none', description: 'merchantable', fraud: 'none' };

/** Does caveat emptor leave this buyer without a remedy? Decided from the situation's own facts. */
function caveatHolds(s: string): boolean {
  const rules: { re: RegExp; holds: boolean }[] = [
    { re: /examined the .+ before buying from a dealer, and the dent now complained of was plain to see at the time\.$/, holds: true }, // proviso to Section 16(2)
    { re: /asked a dealer for "the [A-Z][a-z]+ [XZM]-\d+" .+ by its trade name, and it proved unsuited to the use/, holds: true }, // proviso to Section 16(1)
    { re: /bought a used .+ from a neighbour who does not deal in such goods and knew of no defect; a hidden defect appeared a month later\.$/, holds: true }, // no dealer, no concealment
    { re: /chose an? .+ from a dealer on \w+’s own judgment, without saying what it was for/, holds: true }, // no purpose made known
    { re: /told a dealer in .+ that the .+ was needed to .+, relied on the dealer’s advice, and it proved unfit/, holds: false }, // Section 16(1)
    { re: /bought a consignment of .+s by sample, and the bulk delivered was of a lower grade than the sample\.$/, holds: false }, // Section 17
    { re: /bought a used .+ from a private seller who had painted over a crack so that \w+ would not see it\.$/, holds: false }, // concealment
    { re: /ordered an? .+ by catalogue description from a dealer, without examining it, and a hidden defect made it fail in normal use\.$/, holds: false }, // Section 16(2)
  ];
  return one(rules, s).holds;
}

describe('L12 probe: caveat emptor and its exceptions', () => {
  it('mcq-caveat-emptor-exception: the exception is read from the facts, and the key slip is the nearest one', () => {
    const seen = new Set<Exc>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L12.mcq-caveat-emptor-exception', seed);
      mcqForm(q);
      const e = one(EXC_FACTS, q.prompt.text).e as Exclude<Exc, 'none'>;
      seen.add(e);
      expect(answerText(q), q.prompt.text).toBe(EXC_LABEL[e]);
      expect(keyText(q), q.prompt.text).toBe(EXC_LABEL[EXC_KEY[e]]);
      expect(q.prompt.text).not.toMatch(/normal use.+normal use/);
      expect(q.conventions).toEqual([ACT]);
    }
    expect(seen.size).toBe(5);
  });

  it('mcq-caveat-emptor-applies: exactly one situation leaves the buyer without a remedy, and it is the answer', () => {
    const answers = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L12.mcq-caveat-emptor-applies', seed);
      mcqForm(q);
      const holding = q.options.filter((o) => caveatHolds(o.text));
      expect(holding.map((o) => o.id), q.options.map((o) => o.text).join(' | ')).toEqual([q.answer]);
      // The key slip is the purpose made known to a dealer who was relied on.
      expect(keyText(q)).toMatch(/relied on the dealer’s advice/);
      answers.add(/^\w+ (examined|asked|bought|chose) /.exec(answerText(q))?.[1] ?? answerText(q));
      expect(q.options.some((o) => /bought an? (water pump|diesel generator|commercial oven|paint sprayer|printing machine|air compressor) by sample/.test(o.text))).toBe(false);
    }
    expect(answers.size).toBe(4);
  });

  probeTfCase('tf-caveat-emptor', [
    { re: /actively conceals a defect in goods sold to \w+\. \w+ cannot rely on the rule of caveat emptor\.$/, verdict: true },
    { re: /hides a defect in goods sold to \w+ by painting over it\. \w+ can rely on caveat emptor/, verdict: false },
    { re: /on \w+’s own judgment, without making known any particular purpose\. \w+ cannot later complain/, verdict: true },
    { re: /apart from the exceptions in the Act, there is no implied condition or warranty as to their quality or fitness/, verdict: true },
    { re: /the rule of caveat emptor means that .+ is never responsible for their quality\.$/, verdict: false },
    { re: /makes a particular purpose known to .+, a dealer in such goods, and relies on the firm’s skill and judgment\. The rule of caveat emptor still applies/, verdict: false },
  ]);

  /** The three case facts shared by the set and the long answer. */
  type CK = 'purpose' | 'latent' | 'examined';
  const CASE_FACTS: { re: RegExp; k: CK }[] = [
    { re: /visits .+, a dealer in .+, explains that an? .+ is needed to .+, and asks the firm to recommend a suitable one\. .+ It works well for ordinary use but /, k: 'purpose' },
    { re: /orders an? .+ from .+, a dealer in .+, by its catalogue description, without examining it or naming any purpose\. In normal use, its /, k: 'latent' },
    { re: /examines an? .+ in the showroom of .+, a dealer in .+, and buys it by its catalogue description .+ A deep dent in its outer casing, which \w+ saw while examining it/, k: 'examined' },
  ];

  it('set-case-caveat-emptor: the plea, the deciding provision and the changed facts', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L12.set-case-caveat-emptor', seed);
      const facts = q.prompt.text.split('\n\n')[1] ?? '';
      expect(facts).not.toMatch(/normal use.+normal use/);
      const k = one(CASE_FACTS, facts).k;
      const [a, b, c] = q.items as [McqQuestion, McqQuestion, TfQuestion];
      expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'mcq', 'tf']);
      expect(q.marks).toBe(6);
      mcqForm(a);
      mcqForm(b);
      // (a) the plea succeeds only where the buyer's own examination revealed the defect.
      expect(answerText(a)).toMatch(k === 'examined' ? /^Yes: / : /^No: /);
      // (b) the deciding provision.
      const prov = { purpose: /fitness for a particular purpose made known to the seller \(Section 16\(1\)\)/, latent: /^The implied condition of merchantable quality .+\(Section 16\(2\)\)/, examined: /^The proviso that there is no implied condition as to defects the buyer’s examination ought to have revealed/ }[k];
      expect(answerText(b)).toMatch(prov);
      // (c) the changed facts, re-judged.
      const s = statement(c);
      const v = one(
        [
          { re: /^\(c\) If \w+ had asked for "the .+" .+ by its trade name .+, no condition of fitness for the purpose would be implied\.$/, verdict: true, k: 'purpose' },
          { re: /^\(c\) Even if \w+ had asked for "the .+" .+ by its trade name .+, .+ would answer for its fitness/, verdict: false, k: 'purpose' },
          { re: /^\(c\) If \w+ had bought the .+ from a private owner who does not deal in such goods, no condition of merchantable quality would be implied\.$/, verdict: true, k: 'latent' },
          { re: /^\(c\) Even if \w+ had bought the .+ from a private owner who does not deal in such goods, a condition of merchantable quality would be implied\.$/, verdict: false, k: 'latent' },
          { re: /^\(c\) If the defect had been hidden inside the casing, where no reasonable examination could find it, \w+ could rely on the condition/, verdict: true, k: 'examined' },
          { re: /^\(c\) Even if the defect had been hidden inside the casing, .+ would leave \w+ without the condition/, verdict: false, k: 'examined' },
        ],
        s,
      );
      expect(v.k, s).toBe(k);
      expect(c.answer, s).toBe(v.verdict);
      branches.add(`${k}:${v.verdict}`);
    }
    expect(branches.size).toBe(6);
  });

  it('long-case-caveat-emptor: the plea fails under an exception and succeeds under a proviso or without a dealer', () => {
    const seen = new Set<CK>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L12.long-case-caveat-emptor', seed);
      longForm(q);
      const [facts, ask] = q.prompt.text.split('\n\n') as [string, string];
      expect(facts).not.toMatch(/normal use.+normal use/);
      const k = one(CASE_FACTS, facts).k;
      seen.add(k);
      const [prov, , concl, , vconcl] = q.steps.map((s) => s.text) as string[];
      expect(prov).toMatch(/^Provision: Under Section 16, the general rule is caveat emptor/);
      // Main facts: purpose + reliance on a dealer, or a hidden defect from a dealer, defeat the plea; a seen defect does not.
      expect(concl).toMatch(k === 'examined' ? /The plea of .+ succeeds/ : /The plea of .+ fails/);
      expect(prov).toMatch(k === 'purpose' ? /Section 16\(1\)/ : /Section 16\(2\)/);
      // Changed facts, read from the question asked.
      if (/by its trade name instead of asking for a recommendation\?$/.test(ask)) expect(vconcl).toMatch(/would then succeed/);
      else if (/from a private owner who does not deal in such goods\?$/.test(ask)) expect(vconcl).toMatch(/Caveat emptor would then apply/);
      else {
        expect(ask).toMatch(/hidden inside the casing, where no reasonable examination could find it\?$/);
        expect(vconcl).toMatch(/would then fail/);
      }
    }
    expect(seen.size).toBe(3);
  });

  it('long-caveat-emptor-exceptions: the rule and five exceptions, with fraud not cited to Section 16(3)', () => {
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L12.long-caveat-emptor-exceptions', seed);
      expect(q.marks).toBe(5);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
      const [r, f, m, ds, uf] = q.steps.map((x) => x.text) as string[];
      expect(r).toMatch(/^The rule \(Section 16\): caveat emptor/);
      expect(f).toMatch(/^Fitness for purpose \(Section 16\(1\)\): .*trade name/);
      expect(m).toMatch(/^Merchantable quality \(Section 16\(2\)\): .*wholesomeness.*examination/);
      expect(ds).toMatch(/^Description and sample \(Sections 15 and 17\): /);
      expect(uf).toMatch(/^Usage of trade \(Section 16\(3\)\) and fraud: .*usage of trade.*fraud/);
      expect(uf).not.toMatch(/fraud \(Section/);
    }
  });
});

// ---------------------------------------------------------------- the whole topic

describe('L12 probe: coverage and house rules', () => {
  it('every template is probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });

  it('learner text cites "Section N(x)" only, names no case or source, and uses no gendered pronoun', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 40)) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/\b(he|she|him|her|his|hers|himself|herself)\b/i);
          expect(s, t.id).not.toMatch(/\bs\. ?\d|\bSec\. ?\d|\bss\. ?\d| v\. | vs\.? |study material|the book\b/i);
          for (const m of s.matchAll(/Section (\d+)(\([a-z0-9]+\))*/g)) expect(Number(m[1]), s).toBeGreaterThanOrEqual(11);
          expect(s, t.id).not.toMatch(/Section (1[89]|[2-9]\d)\b/);
        }
      }
    }
  });
});
