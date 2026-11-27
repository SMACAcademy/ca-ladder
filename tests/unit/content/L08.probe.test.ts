/**
 * Examiner probe for L08. Every answer is re-derived from the printed question alone (prompt text,
 * tables and conventions) by a rule table written here, independent of the generators' banks and
 * verify routes, for seeds 1000 to 1400 of every template. Each test also records which scenario,
 * statement, event, case or variant every seed took and fails if one the template can produce never
 * appears, so every branch is forced.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L08';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const ACT = 'Answer under the Indian Contract Act, 1872.';

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const money = (s: string | undefined): number => {
  if (s === undefined) return NaN;
  if (s.trim().startsWith('Nil')) return 0;
  const m = /₹ ([\d,]+)/.exec(s);
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
};
const cells = (q: Question): number[] => (q.prompt.tables?.[0]?.rows[0] ?? []).map(money);
const col = (q: Question, head: string): number | undefined => {
  const t = q.prompt.tables?.[0];
  const i = t?.head.indexOf(head) ?? -1;
  return i < 0 ? undefined : money(t?.rows[0]?.[i]);
};
const optText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answerText = (q: McqQuestion) => optText(q, q.answer);
const conclusion = (s: string) => (s.split(/[:,]/)[0] ?? '').trim();

/** The one key whose phrase appears in `text`; throws on none or several. */
function classify<K extends string>(text: string, table: Record<K, string[]>): K {
  const hits = (Object.keys(table) as K[]).filter((k) => table[k].some((phrase) => text.includes(phrase)));
  if (hits.length !== 1) throw new Error(`classify: ${hits.length} hits for: ${text}`);
  return hits[0] as K;
}

function expectAllSeen(seen: Set<string>, all: readonly string[], id: string) {
  expect([...all].filter((k) => !seen.has(k)), `${id}: branches never reached`).toEqual([]);
}

/** Common form checks for every question built. */
function formOk(q: Question, id: string) {
  expect(q.conventions, id).toContain(ACT);
  for (const s of visibleStrings(q)) {
    expect(s, id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|\bSections? \d+\(\w+\)\(/i);
    expect(s, id).not.toMatch(/study material|the book\b|textbook|chapter \d|page \d/i);
  }
}

// ---------------------------------------------------------------- true/false: my own verdicts

/** Distinctive phrase of every statement the topic may print, with the verdict under the Act. */
const TF_VERDICTS: Record<string, [string, boolean][]> = {
  'L08.tf-definitions': [
    ['two parties, while a contract of guarantee has three', true],
    ['liability of the surety is secondary', true],
    ['involves three contracts: between the creditor', true],
    ['The person who gives a guarantee is the surety', true],
    ['caused by the conduct of the promisor can be', true],
    ['enforceable only if it is in writing', false],
    ['indemnity involves three contracts', false],
    ['given is called the surety', false],
    ['liable only if a third person fails', false],
    ['liability of an indemnifier is secondary', false],
  ],
  'L08.tf-indemnity-holder': [
    ['may recover from the indemnifier all damages', true],
    ['prudently and without disobeying', true],
    ['prudent compromise of a suit, not contrary', true],
    ['absolute and certain', true],
    ['even after defending it against the express orders', false],
    ['falls outside the matter covered', false],
    ['settles a suit against the express orders', false],
    ['can never recover a sum paid under a compromise', false],
  ],
  'L08.tf-surety-liability': [
    ['Unless the contract provides otherwise, the liability of the surety is co-extensive', true],
    ['may limit the guarantee to a fixed sum', true],
    ['Anything done, or any promise made', true],
    ['misrepresentation about a material part', true],
    ['without first suing the principal debtor', true],
    ['not for the interest', false],
    ['void unless the surety personally receives', false],
    ['can never make a guarantee invalid', false],
    ['more than the principal debtor owes', false],
    ['bound even if that person never signs', false],
  ],
  'L08.tf-continuing': [
    ['series of transactions is a continuing guarantee', true],
    ['may be revoked by the surety at any time', true],
    ['revokes a continuing guarantee as to future transactions', true],
    ['specific guarantee cannot be revoked', true],
    ['freed from liability for transactions entered into before the notice', false],
    ['even for transactions entered into before the death', false],
    ['repaid in monthly instalments is a continuing', false],
    ['fixed upper limit becomes a specific', false],
  ],
  'L08.tf-discharge': [
    ['A variance in the terms', true],
    ['by which the principal debtor is released', true],
    ['to give the principal debtor time discharges the surety, unless', true],
    ['act inconsistent with the surety’s rights', true],
    ['between the creditor and a third person', false],
    ['Mere forbearance', false],
    ['release of one of them by the creditor discharges the others', false],
    ['remains bound after the creditor and the principal debtor raise the rate', false],
  ],
  'L08.tf-rights-of-surety': [
    ['invested with all the rights', true],
    ['entitled to the benefit of every security', true],
    ['discharged to the extent of the value of that security', true],
    ['whatever the surety has rightfully paid', true],
    ['only if the principal debtor expressly promised', false],
    ['only if the surety knew of it', false],
    ['however small the security', false],
    ['without any reasonable ground can recover the costs', false],
  ],
  'L08.tf-co-sureties': [
    ['liable to contribute equally, unless', true],
    ['pay equally as far as the limits', true],
    ['does not discharge the other co-sureties', true],
    ['may recover the excess from the other co-sureties', true],
    ['without knowing of each other', false],
    ['always share the loss in the ratio', false],
    ['also freed from liability to contribute', false],
    ['always share equally, even when', false],
  ],
};

describe('L08 probe: true/false statements', () => {
  for (const [id, table] of Object.entries(TF_VERDICTS)) {
    it(`${id}: every verdict matches the Act, and every statement appears`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        formOk(q, id);
        const statement = q.prompt.text.split('\n\n')[1] ?? '';
        const hits = table.filter(([phrase]) => statement.includes(phrase));
        expect(hits.length, `${id} ${seed}: ${statement}`).toBe(1);
        const [phrase, verdict] = hits[0] ?? ['', false];
        seen.add(phrase);
        expect(q.answer, `${id} ${seed}: ${statement}`).toBe(verdict);
        expect(q.explanation.startsWith(verdict ? 'True.' : 'False.')).toBe(true);
        expect(q.errors.every((e) => e.value !== q.answer && e.key === true)).toBe(true);
        expect(q.reason).toMatch(/Section \d+|specific guarantee|indemnity is meant|indemnifier’s liability is primary|limit only caps|single contract|It is a specific/);
      }
      expectAllSeen(seen, table.map(([p]) => p), id);
    });
  }
});

// ---------------------------------------------------------------- yes/no and which-kind multiple choice

interface Rule {
  phrases: string[];
  /** The conclusion the right option must begin with. */
  starts: string;
}

const MCQ_RULES: Record<string, Record<string, Rule>> = {
  'L08.mcq-indemnity-or-guarantee': {
    // Mine: a promise to answer for someone's failure to pay is a guarantee; a promise to make good a loss is an indemnity.
    deposit: { phrases: ['fixed deposit receipt'], starts: 'A contract of indemnity' },
    rent: { phrases: ['collected rent'], starts: 'A contract of indemnity' },
    auction: { phrases: ['auctioneer'], starts: 'A contract of indemnity' },
    car: { phrases: ['used car'], starts: 'A contract of indemnity' },
    goodsWritten: { phrases: ['writes to'], starts: 'A contract of guarantee' },
    loanOral: { phrases: ['branch manager'], starts: 'A contract of guarantee' },
    goodsOral: { phrases: ['this season'], starts: 'A contract of guarantee' },
    education: { phrases: ['education loan'], starts: 'A contract of guarantee' },
  },
  'L08.mcq-specific-or-continuing': {
    steel: { phrases: ['from time to time'], starts: 'A continuing guarantee' },
    cashCredit: { phrases: ['cash-credit'], starts: 'A continuing guarantee' },
    rice: { phrases: ['each month'], starts: 'A continuing guarantee' },
    cashier: { phrases: ['as a cashier'], starts: 'A continuing guarantee' },
    instalments: { phrases: ['24 equal monthly instalments'], starts: 'A specific guarantee' },
    consignment: { phrases: ['one consignment'], starts: 'A specific guarantee' },
    van: { phrases: ['delivery van'], starts: 'A specific guarantee' },
  },
  'L08.mcq-guarantee-binding': {
    concealment: { phrases: ['has misappropriated'], starts: 'Not bound' }, // Section 143
    misrepresentation: { phrases: ['mortgage'], starts: 'Not bound' }, // Section 142
    coSurety: { phrases: ['also signs as co-surety'], starts: 'Not bound' }, // Section 144
    credit: { phrases: ['only if'], starts: 'Bound' }, // Section 127: credit given because of the guarantee
    pastDebt: { phrases: ['already owes'], starts: 'Not bound' }, // nothing given in return
  },
  'L08.mcq-surety-discharged': {
    extension: { phrases: ['agreed in writing to extend'], starts: 'Discharged' }, // Section 135
    thirdPerson: { phrases: ['a friend of'], starts: 'Not discharged' }, // Section 136
    forbearance: { phrases: ['did not sue'], starts: 'Not discharged' }, // Section 137
    rate: { phrases: ['raise the rate'], starts: 'Discharged' }, // Section 133
    release: { phrases: ['in full settlement'], starts: 'Discharged' }, // Section 134
    coSurety: { phrases: ['were co-sureties'], starts: 'Not discharged' }, // Section 138
    consent: { phrases: ['gave written consent'], starts: 'Not discharged' }, // Section 135, assent
    impaired: { phrases: ['hold back one-fifth'], starts: 'Discharged' }, // Section 139
  },
  'L08.mcq-differences': {
    parties: { phrases: ['number of parties'], starts: 'An indemnity has two parties; a guarantee has three' },
    nature: { phrases: ['nature of the promisor'], starts: 'The indemnifier’s liability is primary; the surety’s liability is secondary' },
    contracts: { phrases: ['number of contracts'], starts: 'An indemnity is one contract; a guarantee involves three' },
    rights: { phrases: ['rights of the promisor after paying'], starts: 'A surety who pays steps into the creditor’s shoes' },
    form: { phrases: ['form of the contract'], starts: 'Both may be made orally or in writing' },
    purpose: { phrases: ['purpose of the contract'], starts: 'An indemnity protects against loss; a guarantee secures' },
  },
};

describe('L08 probe: scenario multiple choice', () => {
  for (const [id, rules] of Object.entries(MCQ_RULES)) {
    it(`${id}: the right option follows the rule, no wrong option shares its conclusion, every scenario appears`, () => {
      const seen = new Set<string>();
      const table = Object.fromEntries(Object.entries(rules).map(([k, r]) => [k, r.phrases])) as Record<string, string[]>;
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        formOk(q, id);
        const facts = q.prompt.text.split('\n\n')[0] ?? '';
        const k = classify(facts, table);
        seen.add(k);
        const rule = rules[k] as Rule;
        expect(answerText(q).startsWith(rule.starts), `${id} ${seed} ${k}: ${answerText(q)}`).toBe(true);
        expect(q.options).toHaveLength(4);
        expect(q.errors.some((e) => e.key === true && q.options.some((o) => o.id === e.value))).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          if (id === 'L08.mcq-differences') expect(o.text.startsWith(rule.starts), `${id} ${seed}: ${o.text}`).toBe(false);
          else expect(conclusion(o.text), `${id} ${seed}: ${o.text}`).not.toBe(conclusion(answerText(q)));
        }
      }
      expectAllSeen(seen, Object.keys(rules), id);
    });
  }

  it('L08.mcq-guarantee-binding: the explanation cites the section my rule relies on', () => {
    const sections: Record<string, string> = { 'has misappropriated': 'Section 143', mortgage: 'Section 142', 'also signs as co-surety': 'Section 144', 'already owes': 'Section 127', 'only if': 'Section 127' };
    for (const seed of SEEDS.slice(0, 120)) {
      const q = build<McqQuestion>('L08.mcq-guarantee-binding', seed);
      const phrase = Object.keys(sections).find((p) => q.prompt.text.includes(p)) ?? '';
      expect(q.explanation).toContain(sections[phrase]);
    }
  });

  it('L08.mcq-surety-discharged: every wrong option fits the printed facts (no "did not consent" when consent was given)', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L08.mcq-surety-discharged', seed);
      if (q.prompt.text.includes('gave written consent')) {
        expect(q.options.map((o) => o.text)).not.toContain('Discharged: the surety did not consent');
      }
      if (q.prompt.text.includes('were co-sureties')) {
        expect(q.options.some((o) => o.text.includes('impaired the surety’s right to contribution'))).toBe(true);
      }
    }
  });
});

// ---------------------------------------------------------------- amounts recomputed from the printed figures

/** Section 147 shares, my way: split equally over everyone not yet capped, cap, repeat. */
function shares147(limits: number[], loss: number): number[] {
  const out = limits.map(() => 0);
  const open = new Set(limits.map((_, i) => i));
  let left = loss;
  for (;;) {
    const each = left / open.size;
    const capped = [...open].filter((i) => (limits[i] ?? 0) <= each);
    if (capped.length === 0) {
      for (const i of open) out[i] = each;
      return out;
    }
    for (const i of capped) {
      out[i] = limits[i] ?? 0;
      left -= limits[i] ?? 0;
      open.delete(i);
    }
    if (open.size === 0) return out;
  }
}

describe('L08 probe: amounts', () => {
  it('Section 147 by my own routine agrees with the Act’s illustrations', () => {
    expect(shares147([10000, 20000, 40000], 30000)).toEqual([10000, 10000, 10000]);
    expect(shares147([10000, 20000, 40000], 40000)).toEqual([10000, 15000, 15000]);
    expect(shares147([10000, 20000, 40000], 70000)).toEqual([10000, 20000, 40000]);
  });

  it('L08.mcq-indemnity-recovery: damages always, costs only if orders obeyed, unrelated payment never', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L08.mcq-indemnity-recovery', seed);
      formOk(q, q.templateId);
      const [damages = NaN, costs = NaN, unrelated = NaN] = cells(q);
      const obeyed = q.prompt.text.includes('sensibly and without going against any instruction');
      const defied = q.prompt.text.includes('against the written instruction, not to defend but to settle');
      expect(obeyed !== defied).toBe(true);
      seen.add(obeyed ? 'obeyed' : 'defied');
      expect(money(answerText(q))).toBe(damages + (obeyed ? costs : 0));
      const key = q.errors.find((e) => e.key);
      expect(money(optText(q, key?.value ?? ''))).toBe(obeyed ? damages + costs + unrelated : damages + costs);
    }
    expectAllSeen(seen, ['obeyed', 'defied'], 'indemnity-recovery');
  });

  it('L08.mcq-surety-liability-amount and L08.num-surety-liability: debt with interest, within the limit, less a security given up', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const m = build<McqQuestion>('L08.mcq-surety-liability-amount', seed);
      formOk(m, m.templateId);
      const [loan = NaN, repaid = NaN, interest = NaN] = cells(m);
      const limit = money(/up to a limit of (₹ [\d,]+)/.exec(m.prompt.text)?.[1]);
      const owed = loan - repaid + interest;
      seen.add(Number.isNaN(limit) ? 'mcq-unlimited' : 'mcq-limited');
      expect(money(answerText(m))).toBe(Number.isNaN(limit) ? owed : Math.min(limit, owed));

      const n = build<NumericQuestion>('L08.num-surety-liability', seed);
      formOk(n, n.templateId);
      const nl = col(n, 'Loan given') ?? NaN;
      const nr = col(n, 'Repaid by the debtor') ?? NaN;
      const ni = col(n, 'Interest due and unpaid') ?? NaN;
      const shares = col(n, 'Value of the shares returned');
      const nlimit = money(/up to a limit of (₹ [\d,]+)/.exec(n.prompt.text)?.[1]);
      const nowed = nl - nr + ni;
      let expected = nowed;
      if (shares !== undefined) {
        expect(n.prompt.text).toContain('without informing the surety');
        expect(n.conventions.some((c) => c.includes('worth the value shown'))).toBe(true);
        expected = nowed - Math.min(shares, nowed);
        seen.add('num-security');
      } else if (!Number.isNaN(nlimit)) {
        expected = Math.min(nlimit, nowed);
        seen.add('num-limited');
      } else {
        expect(n.prompt.text).toContain('with no limit');
        seen.add('num-unlimited');
      }
      expect(n.answer, `num ${seed}`).toBe(expected);
      expect(n.unit).toBe('rupees');
      expect(n.tolerance).toBe(0);
      expect(Number.isInteger(n.answer) && n.answer > 0).toBe(true);
      expect(n.errors.some((e) => e.key)).toBe(true);
      expect(new Set(n.errors.map((e) => e.value)).size).toBe(n.errors.length);
    }
    expectAllSeen(seen, ['mcq-unlimited', 'mcq-limited', 'num-unlimited', 'num-limited', 'num-security'], 'surety liability');
  });

  it('L08.mcq-revocation-amount: only transactions before the notice or the death, within the limit', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L08.mcq-revocation-amount', seed);
      formOk(q, q.templateId);
      const [before = NaN, after = NaN] = cells(q);
      const limit = money(/up to a limit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const death = q.prompt.text.includes('died;');
      if (death) expect(q.prompt.text).toContain('nothing in the guarantee deals with the death');
      seen.add(death ? 'death' : 'notice');
      expect(after).toBeGreaterThan(0);
      expect(money(answerText(q))).toBe(Math.min(before, limit));
      expect(q.explanation).toContain(death ? 'Section 131' : 'Section 130');
    }
    expectAllSeen(seen, ['death', 'notice'], 'revocation');
  });

  it('L08.mcq-security-released: no discharge with consent, otherwise the debt less the security', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L08.mcq-security-released', seed);
      formOk(q, q.templateId);
      const [owed = NaN, value = NaN] = cells(q);
      const consent = q.prompt.text.includes('with the written consent of');
      seen.add(consent ? 'consent' : 'no-consent');
      expect(money(answerText(q))).toBe(consent ? owed : owed - value);
      expect(value).toBeLessThan(owed);
    }
    expectAllSeen(seen, ['consent', 'no-consent'], 'security');
  });

  it('L08.mcq-surety-recovery: the debt, plus costs only for a defence the debtor asked for', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L08.mcq-surety-recovery', seed);
      formOk(q, q.templateId);
      const [paid = NaN, costs = NaN] = cells(q);
      const requested = q.prompt.text.includes('at the written request of');
      expect(requested || q.prompt.text.includes('no reasonable ground')).toBe(true);
      seen.add(requested ? 'requested' : 'groundless');
      expect(money(answerText(q))).toBe(paid + (requested ? costs : 0));
      for (const o of q.options) expect(Number.isInteger(money(o.text))).toBe(true);
    }
    expectAllSeen(seen, ['requested', 'groundless'], 'surety-recovery');
  });

  it('L08.mcq-co-surety-share: Section 147 shares; ratio-of-limits slip rounded as stated; correct shares whole', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L08.mcq-co-surety-share', seed);
      formOk(q, q.templateId);
      expect(q.conventions).toContain('Round any share that is not a whole rupee to the nearest rupee.');
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const limits = rows.map((r) => money(r[1]));
      const loss = money(/leaving (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const i = rows.findIndex((r) => q.prompt.text.includes(`must ${r[0]} finally bear`));
      const shares = shares147(limits, loss);
      expect(shares.every((s) => Number.isInteger(s))).toBe(true);
      expect(money(answerText(q))).toBe(shares[i]);
      const total = limits.reduce((a, b) => a + b, 0);
      const key = q.errors.find((e) => e.key);
      expect(money(optText(q, key?.value ?? ''))).toBe(Math.round((loss * (limits[i] ?? 0)) / total));
      seen.add(`${i}-${shares[i] === limits[i] ? 'capped' : 'uncapped'}`);
    }
    expectAllSeen(seen, ['0-capped', '0-uncapped', '1-capped', '1-uncapped', '2-capped', '2-uncapped'], 'co-surety-share');
  });
});

// ---------------------------------------------------------------- sets

const EVENT_RULES: Record<string, [string, boolean]> = {
  extension: ['to extend the repayment date by one year', true], // Section 135
  thirdPerson: ['a relative of', false], // Section 136
  forbearance: ['did not sue', false], // Section 137
  rate: ['raise the rate of interest', true], // Section 133
  release: ['in full settlement', true], // Section 134
  coSurety: ['as a co-surety', false], // Section 138
  consent: ['written consent', false], // Section 135, assent
  security: ['fixed deposit receipt', true], // Section 141, worth more than the debt
};

describe('L08 probe: sets', () => {
  it('L08.set-discharge-events: each event decided by my rule table, every event appears', () => {
    const seen = new Set<string>();
    const table = Object.fromEntries(Object.entries(EVENT_RULES).map(([k, [p]]) => [k, [p]])) as Record<string, string[]>;
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L08.set-discharge-events', seed);
      formOk(q, q.templateId);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      expect(lines).toHaveLength(3);
      lines.forEach((line, n) => {
        const k = classify(line, table);
        seen.add(k);
        const item = q.items[n] as TfQuestion;
        expect(item.prompt.text).toContain(`Event (${'abc'[n]}) alone discharges`);
        expect(item.answer, `${seed} ${line}`).toBe(EVENT_RULES[k]?.[1]);
        expect(item.conventions).toContain(ACT);
      });
      expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
    }
    expectAllSeen(seen, Object.keys(EVENT_RULES), 'set-discharge-events');
  });

  it('L08.set-co-sureties: three shares by my routine, adding to the loss, and a false release item', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L08.set-co-sureties', seed);
      formOk(q, q.templateId);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const limits = rows.map((r) => money(r[1]));
      const loss = money(/leaving (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const shares = shares147(limits, loss);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(loss);
      rows.forEach((r, i) => {
        const item = q.items[i] as McqQuestion;
        expect(item.prompt.text).toContain(`${r[0]} finally bear`);
        expect(money(answerText(item))).toBe(shares[i]);
        seen.add(shares[i] === limits[i] ? 'capped' : 'uncapped');
      });
      const rel = q.items[3] as TfQuestion;
      expect(rel.kind).toBe('tf');
      expect(rel.answer).toBe(false);
      expect(rel.reason).toContain('Section 138');
    }
    expectAllSeen(seen, ['capped', 'uncapped'], 'set-co-sureties');
  });
});

// ---------------------------------------------------------------- law cases

interface CaseRule {
  phrase: string;
  sections: string[];
  conclusion: string;
  variation: string;
}

const CASE_RULES: Record<string, CaseRule[]> = {
  'L08.long-discharge-case': [
    { phrase: 'signed an agreement extending the repayment date', sections: ['Section 135', 'Section 136'], conclusion: 'is discharged and is not liable', variation: 'is not discharged and remains liable' },
    { phrase: 'agreed to raise the rate to 12%', sections: ['Section 133'], conclusion: 'cannot recover the loan', variation: 'is not discharged' },
    { phrase: 'took no step against', sections: ['Section 137', 'Section 135'], conclusion: 'The argument is not sound', variation: 'would be discharged under Section 135' },
  ],
  'L08.long-indemnity-case': [
    { phrase: 'had stored for', sections: ['Section 125'], conclusion: 'can recover the damages', variation: 'both the damages and the costs' },
    { phrase: 'a builder', sections: ['Section 125'], conclusion: 'can recover the settlement sum', variation: 'could not recover the settlement sum' },
  ],
  'L08.long-continuing-case': [
    { phrase: 'for all goods', sections: ['Section 129', 'Section 130', 'Section 131'], conclusion: 'liable for the goods supplied before the notice, but not for those supplied after it', variation: 'The estate of' },
    { phrase: 'to buy a tractor', sections: ['Section 129', 'Section 130'], conclusion: 'remains liable for the unpaid instalments', variation: 'would not be liable for the fresh loan made after the notice' },
  ],
  'L08.long-surety-rights-case': [
    { phrase: 'gold coins', sections: ['Section 141'], conclusion: 'liable for only ₹ 5,00,000', variation: 'liable for the full ₹ 8,00,000' },
    { phrase: 'delivery van', sections: ['Section 140', 'Section 145'], conclusion: 'may recover the amount paid', variation: 'not those costs' },
  ],
};

describe('L08 probe: law cases (provision, facts applied, conclusion, variation, variation conclusion)', () => {
  for (const [id, rules] of Object.entries(CASE_RULES)) {
    it(`${id}: every case reaches the conclusions my rule gives, laid out 2/2/1/1/1`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<LongQuestion>(id, seed);
        formOk(q, id);
        const facts = q.prompt.text.split('\n\n')[0] ?? '';
        const hits = rules.filter((r) => facts.includes(r.phrase));
        expect(hits.length, `${id} ${seed}: ${facts}`).toBe(1);
        const r = hits[0] as CaseRule;
        seen.add(r.phrase);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => [s.text.split(':')[0], s.marks])).toEqual([
          ['Provision', 2],
          ['Facts applied', 2],
          ['Conclusion', 1],
          ['Variation', 1],
          ['Variation conclusion', 1],
        ]);
        for (const sec of r.sections) expect(q.steps[0]?.text, `${id} ${seed}`).toContain(sec);
        expect(q.steps[2]?.text).toContain(r.conclusion);
        expect(q.steps[4]?.text).toContain(r.variation);
        expect(q.prompt.text).toMatch(/What would be your answer/);
        expect(q.explanation).toContain(' On the changed facts: ');
        expect(q.explanation.split(' On the changed facts: ')[1]).toContain(r.variation);
      }
      expectAllSeen(seen, rules.map((r) => r.phrase), id);
    });
  }

  it('L08.long-distinguish: six one-mark points under every prompt', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L08.long-distinguish', seed);
      formOk(q, q.templateId);
      seen.add(classify(q.prompt.text, { same: ['the same thing'], sign: ['asked to sign'], staff: ['trains new staff'] }));
      expect(q.marks).toBe(6);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1, 1]);
      expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Parties', 'Number of contracts', 'Nature of liability', 'Purpose', 'Existing liability', 'Rights after paying']);
    }
    expectAllSeen(seen, ['same', 'sign', 'staff'], 'long-distinguish');
  });
});

describe('L08 probe: coverage', () => {
  it('probed every template', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
