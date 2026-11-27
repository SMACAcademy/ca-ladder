/**
 * Examiner probe for L10. Every verdict is re-derived from the printed question alone, by a rule table
 * written here (the Indian Contract Act, 1872 as the examiner reads it), for seeds 1000 to 1400 of every
 * template. Nothing from the generator files is imported except the template list. Each test records
 * which case of its table every seed took, and fails if a case in the table never appears, so every
 * statement, scenario, event and variant is forced.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/L/L10';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const ACT = 'Answer under the Indian Contract Act, 1872.';

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const money = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
const statement = (q: TfQuestion) => q.prompt.text.slice(TF_ASK.length + 2);

/** Each row: a phrase only that statement has, and the verdict the Act gives. */
type Row = [string, boolean];

const TF: Record<string, Row[]> = {
  'L10.tf-basics': [
    ['employed to do any act', true],
    ['No consideration is necessary', true],
    ['Only a person who has reached the age', true],
    ['A minor may act as an agent', true],
    ['authorised to carry on a business', true],
    ['cannot be created unless the agent is paid', false],
    ['A minor may validly appoint', false],
    ['A minor agent is answerable', false],
    ['must always be given in express words', false],
    ['called the third person', false],
  ],
  'L10.tf-creation': [
    ['is express when', true],
    ['is implied when', true],
    ['led the third person to believe', true],
    ['In an emergency an agent may do', true],
    ['may arise after the act is done', true],
    ['A partner is an agent of the firm', true],
    ['A wife living with the husband', true],
    ['must always be created in writing', false],
    ['more profitable for the principal', false],
    ['can always escape a contract', false],
    ['can never be inferred', false],
    ['could easily have been reached', false],
  ],
  'L10.tf-ratification': [
    ['may be expressed, or implied in the conduct', true],
    ['the same effects follow', true],
    ['materially defective cannot', true],
    ['ratifies the whole', true],
    ['would have injured a third person', true],
    ['within a reasonable time', true],
    ['Only an express ratification', false],
    ['favourable part', false],
    ['did not know the material facts', false],
    ['on the doer’s own account', false],
    ['to end a right', false],
    ['forged signature', false],
  ],
  'L10.tf-delegation': [
    ['undertook to do personally', true],
    ['A sub-agent is a person employed by', true],
    ['the principal is bound to third persons', true],
    ['only in cases of fraud or wilful wrong', true],
    ['and not a sub-agent', true],
    ['discretion of a person of ordinary prudence', true],
    ['A substituted agent can sue', true],
    ['without anyone’s leave', false],
    ['directly to the principal for ordinary negligence', false],
    ['appointed without authority binds', false],
    ['works under the control', false],
    ['always liable to the principal', false],
    ['A sub-agent can sue', false],
  ],
  'L10.tf-duties': [
    ['according to the principal’s directions or', true],
    ['must make good any loss', true],
    ['skill generally possessed', true],
    ['render proper accounts to the principal on demand', true],
    ['cases of difficulty', true],
    ['need not give the principal any accounts', false],
    ['if the price is fair', false],
    ['keep any benefit', false],
    ['disobeys directions and makes a profit', false],
    ['every rupee', false],
    ['however remote', false],
    ['confidential information', false],
  ],
  'L10.tf-rights': [
    ['may retain out of sums received', true],
    ['not due until the act is completed', true],
    ['retain the principal’s goods, papers', true],
    ['all lawful acts', true],
    ['good faith', true],
    ['neglect or want of skill', true],
    ['loses the lien', true],
    ['even for the part', false],
    ['a criminal act', false],
    ['never came into the agent’s hands', false],
    ['before starting it', false],
  ],
  'L10.tf-principal': [
    ['same legal consequences as if the principal had made them', true],
    ['only the part within authority binds', true],
    ['need not recognise', true],
    ['Notice given to an agent', true],
    ['in the course of business', true],
    ['personally bound by every contract', false],
    ['bound by the whole deal', false],
    ['outside the agent’s authority', false],
    ['falsely claims', false],
    ['until passed on', false],
  ],
  'L10.tf-undisclosed': [
    ['does not disclose the name of the principal.', true],
    ['merchant resident abroad', true],
    ['cannot be sued', true],
    ['may hold the agent, or the principal, or both', true],
    ['cannot afterwards hold the principal liable', true],
    ['may require performance', true],
    ['can never be held personally liable', false],
    ['can sue only the agent', false],
    ['can never enforce', false],
    ['must always go on', false],
    ['may still hold the agent liable', false],
    ['exceeds authority and misleads', false],
  ],
  'L10.tf-termination': [
    ['revokes the authority, or the agent renounces', true],
    ['death or unsoundness of mind of either', true],
    ['when the principal is adjudicated', true],
    ['without an express contract', true],
    ['the authority of a sub-agent', true],
    ['takes effect for the agent when', true],
    ['fixed term', true],
    ['Revocation and renunciation may be expressed', true],
    ['when the agent is adjudicated', false],
    ['partly exercised', false],
    ['agreed for a fixed period', false],
    ['walk away', false],
    ['abandon the goods', false],
    ['coupled with an interest ends', false],
  ],
};

/** Each row: a phrase only those facts have, and the words the right option must open with. */
const SCENARIOS: Record<string, [string, string][]> = {
  'L10.mcq-capacity': [
    ['aged 16', 'Not bound'],
    ['aged 17', 'Bound'],
    ['without any fee', 'Bound'],
    ['manager of a provision store', 'Bound'],
  ],
  'L10.mcq-agency-type': [
    ['signed a letter', 'Express agency'],
    ['At a family meal', 'Express agency'],
    ['in charge of', 'Implied agency'],
    ['All my purchases go through', 'Agency by estoppel'],
    ['landslide', 'Agency by necessity'],
    ['are partners in a firm', 'Agency by operation of law'],
    ['adopting the purchase', 'Agency by ratification'],
  ],
  'L10.mcq-emergency-estoppel': [
    ['A flood reached', 'Bound'],
    ['who knew of the fixed price', 'Not bound'],
    ['private instruction not to go below', 'Bound'],
    ['paid the bills without comment', 'Bound'],
    ['had been told by', 'Not bound'],
  ],
  'L10.mcq-ratification': [
    ['paid', 'Valid'],
    ['payable over ten years', 'Not valid'],
    ['spare parts', 'Whole transaction ratified'],
    ['sixty days', 'Not valid against the third person'],
    ['forged the signature', 'Not valid'],
    ['own use', 'Not valid'],
  ],
  'L10.mcq-sub-or-substituted': [
    ['distant port', 'A sub-agent properly appointed'],
    ['property broker', 'A substituted agent'],
    ['art dealer', 'A sub-agent appointed without authority'],
    ['collect debts', 'A sub-agent properly appointed'],
  ],
  'L10.mcq-agent-duty': [
    ['only for cash', 'To follow the principal’s directions'],
    ['leaking roof', 'To use skill and diligence'],
    ['statement of the sales', 'To render proper accounts'],
    ['collapsed', 'To communicate in a difficulty'],
    ['personally owned', 'Not to deal on the agent’s own account'],
    ['year’s rent', 'To pay over sums received'],
  ],
  'L10.mcq-agent-right': [
    ['took out the agreed commission', 'Right of retainer'],
    ['shipping papers', 'Lien'],
    ['commodity market', 'Indemnity for lawful acts'],
    ['tractor', 'Indemnity for acts done in good faith'],
    ['ladder', 'Compensation for injury'],
  ],
  'L10.mcq-principal-bound': [
    ['up to 500 bags', 'Wholly bound'],
    ['each at its own stated price', 'Bound only for the part within authority'],
    ['one lump sum', 'Not bound at all'],
    ['which was untrue', 'Not bound at all'],
  ],
  'L10.mcq-termination-effect': [
    ['To secure repayment', 'Not effective'],
    ['used car', 'Effective: the authority had not yet been exercised'],
    ['personally sold the tractor', 'Effective: the conduct'],
    ['1,000 bags of wheat', 'Effective only for the rest'],
    ['for three years', 'Effective, but the principal must compensate'],
    ['without warning', 'Effective, but the principal must make good'],
  ],
};

describe('L10 examiner probe', () => {
  for (const [id, rows] of Object.entries(TF)) {
    it(`${id}: every statement gets the verdict the Act gives`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        const s = statement(q);
        const hits = rows.filter(([phrase]) => s.includes(phrase));
        // Several phrases can sit in one statement; the longest is the specific one.
        const row = hits.sort((x, y) => y[0].length - x[0].length)[0];
        expect(row, s).toBeDefined();
        expect(q.answer, s).toBe(row?.[1]);
        seen.add(row?.[0] ?? '');
      }
      expect([...rows.map((r) => r[0])].filter((p) => !seen.has(p)), id).toEqual([]);
    });
  }

  for (const [id, rows] of Object.entries(SCENARIOS)) {
    it(`${id}: every scenario opens the right option with the right conclusion`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        const text = q.prompt.text;
        const hits = rows.filter(([phrase]) => text.includes(phrase));
        const row = hits.sort((x, y) => y[0].length - x[0].length)[0];
        expect(row, text).toBeDefined();
        expect(answerText(q).startsWith(row?.[1] ?? '?'), `${text} => ${answerText(q)}`).toBe(true);
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
        seen.add(row?.[0] ?? '');
      }
      expect(rows.map((r) => r[0]).filter((p) => !seen.has(p)), id).toEqual([]);
    });
  }

  it('L10.mcq-delegate-liability: who answers follows Sections 192 to 195', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L10.mcq-delegate-liability', seed);
      const t = q.prompt.text;
      const a = answerText(q);
      let want: RegExp;
      if (t.includes('forged a receipt')) want = /^From either/;
      else if (t.includes('negligently sold')) want = /^Only from/;
      else if (t.includes('promised to do the work personally')) want = /^Only from/;
      else if (t.includes('After careful enquiry')) want = /^Only from/;
      else if (t.includes('Without any enquiry')) want = /^From either/;
      else throw new Error(t);
      expect(a).toMatch(want);
      seen.add(t.slice(0, 12) + want.source);
      if (t.includes('After careful enquiry')) {
        // The named person, not the agent, answers.
        const named = /enquiry (.+?) named (.+?),/.exec(t);
        expect(a).toBe(`Only from ${named?.[2]}`);
      }
      if (t.includes('negligently sold')) {
        const agent = /of .+?, (.+?) appointed/.exec(t);
        expect(a).toBe(`Only from ${agent?.[1]}`);
      }
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('L10.mcq-who-pays-seller: Section 230 and Sections 233 and 234', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L10.mcq-who-pays-seller', seed);
      const t = q.prompt.text;
      const a = answerText(q);
      expect(t.endsWith('Whom can the seller sue for the price?')).toBe(true);
      if (t.includes('I am buying this timber as agent')) {
        seen.add('named');
        expect(a).toMatch(/^Only /);
        expect(t).toContain(`as agent for ${a.replace('Only ', '')}”`);
      } else if (t.includes('whose name I cannot give') || t.includes('merchant resident in Dubai')) {
        seen.add(t.includes('Dubai') ? 'abroad' : 'unnamed');
        expect(a).toMatch(/^Either .+ or .+, or both$/);
      } else if (t.includes('cannot be sued')) {
        seen.add('cannot-sue');
        expect(t.startsWith(a.replace('Only ', ''))).toBe(true);
      } else if (t.includes('I will look only to')) {
        seen.add('looked');
        expect(t.startsWith(a.replace('Only ', ''))).toBe(true);
      } else throw new Error(t);
    }
    expect(seen.size).toBe(5);
  });

  it('L10.mcq-pay-over: receipts less commission on proper sales, expenses and advance', () => {
    let breach = 0;
    let plain = 0;
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L10.mcq-pay-over', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const at = (start: string) => money(rows.find((r) => r[0]?.startsWith(start))?.[1]);
      const rate = Number(/is (\d)% of sales/.exec(q.prompt.text)?.[1]);
      const good = at('Sold within');
      const bad = at('Sold in breach');
      const want = good + bad - (good * rate) / 100 - at('Expenses') - at('Advance');
      expect(money(answerText(q))).toBe(want);
      expect(Number.isInteger(want)).toBe(true);
      const key = q.errors.find((e) => e.key === true);
      expect(money(q.options.find((o) => o.id === key?.value)?.text)).toBe(want + at('Advance'));
      if (bad > 0) {
        breach++;
        const slip = q.errors.find((e) => e.mistake.includes('in breach'));
        expect(money(q.options.find((o) => o.id === slip?.value)?.text)).toBe(want - (bad * rate) / 100);
      } else plain++;
    }
    expect(breach).toBeGreaterThan(50);
    expect(plain).toBeGreaterThan(50);
  });

  it('L10.mcq-secret-profit: the gain, or nil with consent', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L10.mcq-secret-profit', seed);
      const [cost, price] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1]));
      const told = q.prompt.text.includes('obtaining');
      seen.add(String(told));
      expect(answerText(q)).toBe(told ? 'Nil' : answerText(q));
      if (!told) expect(money(answerText(q))).toBe((price ?? 0) - (cost ?? 0));
    }
    expect(seen.size).toBe(2);
  });

  it('L10.mcq-excess-amount: the separable part, or nil on a lump sum over two different goods', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L10.mcq-excess-amount', seed);
      const t = q.prompt.text;
      expect(t).toMatch(/bags of cement/);
      expect(t).toMatch(/bags of lime/);
      if (t.includes('lump sum')) {
        seen.add('lump');
        expect(answerText(q)).toBe('Nil');
      } else {
        seen.add('separate');
        expect(money(answerText(q))).toBe(money(/bags of cement for ₹ ([\d,]+)/.exec(t)?.[1]));
      }
    }
    expect(seen.size).toBe(2);
  });

  it('L10.set-principal-liability: each event is judged on its own', () => {
    const rules: [string, boolean][] = [
      ['at the price', true],
      ['a falsehood about its quality', true],
      ['took a deposit', false],
      ['which was untrue', true],
      ['for one lump sum', false],
      ['adopting the sale', true],
      ['forged letter', false],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L10.set-principal-liability', seed);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      expect(q.items.map((i) => i.id)).toEqual([1, 2, 3].map((n) => `${q.id}#${n}`));
      lines.forEach((line, n) => {
        const rule = rules.find(([p]) => line.includes(p));
        expect(rule, line).toBeDefined();
        seen.add(rule?.[0] ?? '');
        expect((q.items[n] as TfQuestion).answer, line).toBe(rule?.[1]);
      });
    }
    expect(seen.size).toBe(rules.length);
  });

  it('L10.set-termination-events: Section 201 and Section 202', () => {
    const rules: [string, boolean][] = [
      ['the principal, died', true],
      ['of unsound mind', true],
      ['the principal, was adjudicated', true],
      ['whole of the business', true],
      ['the agent, was adjudicated', false],
      ['revoking the authority', false],
      ['in hospital', false],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L10.set-termination-events', seed);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      lines.forEach((line, n) => {
        const rule = rules.find(([p]) => line.includes(p));
        expect(rule, line).toBeDefined();
        seen.add(rule?.[0] ?? '');
        expect((q.items[n] as TfQuestion).answer, line).toBe(rule?.[1]);
      });
    }
    expect(seen.size).toBe(rules.length);
  });

  const CASES: Record<string, [string, RegExp, RegExp][]> = {
    'L10.long-ratification-case': [
      ['cracked frame', /is not valid, so .+ is not bound/, /would be bound to take the press/],
      ['service plan', /has ratified the whole transaction/, /would owe .+ nothing/],
    ],
    'L10.long-subagent-case': [
      ['cargo of pepper', /cannot sue .+ directly, but can recover the loss from/, /from either/],
      ['diamond', /is not bound to/, /would be bound to/],
    ],
    'L10.long-duties-case': [
      ['copper wire', /has both remedies/, /could neither repudiate on this ground nor claim the benefit/],
      ['consignment of tea', /must make good the loss/, /would owe .+ no compensation and would have to account/],
    ],
    'L10.long-rights-case': [
      ['consignment of cloth', /need not comply/, /commission only on the sales properly made/],
      ['generator', /can recover the damages/, /could not recover/],
    ],
    'L10.long-principal-case': [
      ['steel chairs', /bound for the chairs and not for the tables/, /not be bound to recognise the transaction/],
      ['often told traders', /is liable to/, /would not be liable to/],
      ['false mileage', /can avoid the contract/, /would not be affected/],
    ],
    'L10.long-undisclosed-case': [
      ['client whose name', /may sue .+, or .+, or both of them/, /could sue only/],
      ['cotton yarn', /may require delivery .+ may set off/, /could refuse to fulfil/],
    ],
    'L10.long-termination-case': [
      ['sole selling agent', /has ended, but .+ can claim compensation/, /could not claim compensation or damages/],
      ['buying rice', /is liable to/, /would not be liable to/],
      ['orchard', /is not effective while the loan remains unpaid/, /would be effective under Section 203/],
    ],
  };

  for (const [id, rows] of Object.entries(CASES)) {
    it(`${id}: both limbs reach the conclusion the Act gives`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<LongQuestion>(id, seed);
        const row = rows.find(([phrase]) => q.prompt.text.includes(phrase));
        expect(row, q.prompt.text).toBeDefined();
        seen.add(row?.[0] ?? '');
        expect(q.steps[2]?.text).toMatch(row?.[1] as RegExp);
        expect(q.steps[4]?.text).toMatch(row?.[2] as RegExp);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
        expect(q.conventions).toContain(ACT);
      }
      expect(seen.size).toBe(rows.length);
    });
  }

  it('L10.long-modes names the modes the current treatment lists, with operation of law', () => {
    const q = build<LongQuestion>('L10.long-modes', 1000);
    const heads = q.steps.map((s) => s.text.split(/[:,]/)[0]);
    expect(heads).toEqual(['Express agency', 'Implied agency', 'Agency by estoppel', 'Agency by necessity', 'Agency by operation of law', 'Agency by ratification']);
  });

  it('L10.long-distinguish gives six points, with remuneration among them', () => {
    const q = build<LongQuestion>('L10.long-distinguish', 1000);
    expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Who appoints', 'Control', 'Relation with the principal', 'Responsibility of the original agent', 'Responsibility to the principal', 'Remuneration']);
  });

  it('no wrong option in the agency-type question calls estoppel or necessity by their parent, implied', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L10.mcq-agency-type', seed);
      if (['Agency by estoppel', 'Agency by necessity'].includes(answerText(q))) expect(q.options.map((o) => o.text)).not.toContain('Implied agency');
    }
  });
});
