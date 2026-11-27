import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L14';
import { AUCTION_ASK, AUCTION_ENTRIES, AUCTION_KEY, AUCTION_SCENARIOS } from '@/generators/L/L14.auction';
import { BUYER_ASK, BUYER_ENTRIES, BUYER_KEY, BUYER_SCENARIOS } from '@/generators/L/L14.buyer';
import { REMEDY_ASK, REMEDY_KEY, REMEDY_SCENARIOS, RESALE_ASK, RESALE_KEY, RESALE_SCENARIOS } from '@/generators/L/L14.resale';
import { LIEN_ASK, LIEN_ENTRIES, LIEN_KEY, LIEN_SCENARIOS, UNPAID_ENTRIES, WHO_ASK, WHO_KEY, WHO_SCENARIOS } from '@/generators/L/L14.seller';
import { ACT, factsOf, fill, findScenario, optionText, pickVars, rupeesIn, type McqScenario, type TfEntry } from '@/generators/L/L14.shared';
import { TAX_ASK, TAX_KEY, TAX_SCENARIOS } from '@/generators/L/L14.tax';
import { COMPARE_ENTRIES, STOP_ASK, STOP_ENTRIES, STOP_KEY, STOP_SCENARIOS } from '@/generators/L/L14.transit';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L14.mcq-unpaid-seller', 'mcq', 'easy', 'c1'],
  ['L14.tf-unpaid-seller', 'tf', 'easy', 'c1'],
  ['L14.mcq-lien-right', 'mcq', 'medium', 'c2'],
  ['L14.tf-lien', 'tf', 'easy', 'c2'],
  ['L14.num-lien-tender', 'numeric', 'medium', 'c2'],
  ['L14.mcq-stoppage', 'mcq', 'complex', 'c3'],
  ['L14.tf-stoppage', 'tf', 'medium', 'c3'],
  ['L14.set-stoppage-case', 'set', 'complex', 'c3'],
  ['L14.tf-lien-stoppage', 'tf', 'easy', 'c3'],
  ['L14.mcq-resale', 'mcq', 'medium', 'c4'],
  ['L14.mcq-buyer-remedy', 'mcq', 'medium', 'c8'],
  ['L14.tf-buyer-remedy', 'tf', 'easy', 'c8'],
  ['L14.num-resale', 'numeric', 'medium', 'c4'],
  ['L14.long-resale-case', 'long', 'complex', 'c4'],
  ['L14.mcq-remedy', 'mcq', 'medium', 'c5'],
  ['L14.set-rights-case', 'set', 'complex', 'c5'],
  ['L14.mcq-auction', 'mcq', 'easy', 'c6'],
  ['L14.tf-auction', 'tf', 'medium', 'c6'],
  ['L14.long-auction-case', 'long', 'complex', 'c6'],
  ['L14.num-tax-change', 'numeric', 'medium', 'c7'],
  ['L14.mcq-tax-position', 'mcq', 'complex', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

const answerOf = (q: McqQuestion) => optionText(q, q.answer);

describe('L14 unpaid seller and auction sale generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L14']);
    }
  });

  it('uses the kinds a Paper 2 theory topic needs, at every difficulty', () => {
    for (const kind of ['mcq', 'tf', 'set', 'long', 'numeric'] as const) expect(templates.some((t) => t.kind === kind), kind).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(4);
  });

  it('all L14 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(buildQuestion(t, seed).question.prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const seed of [3, 7, 11, 15]) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
      }
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.errors.every((e) => e.value !== q.answer), t.id).toBe(true);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options and mark the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.find((e) => e.key === true);
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
      }
    }
  });

  it('set items are markable with their own answers and add up to the set marks', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [2, 5, 9]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        expect(q.items.reduce((s, i) => s + i.marks, 0), t.id).toBe(q.marks);
        for (const item of q.items) {
          const r =
            item.kind === 'mcq'
              ? mark(item, { kind: 'mcq', option: item.answer })
              : item.kind === 'numeric'
                ? mark(item, { kind: 'numeric', text: String(item.answer) })
                : item.kind === 'tf'
                  ? mark(item, { kind: 'tf', value: item.answer })
                  : null;
          expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
        }
      }
    }
  });

  it('law-style long answers follow the house pattern', () => {
    for (const id of ['L14.long-resale-case', 'L14.long-auction-case']) {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const q = build<LongQuestion>(id, seed);
        const heads = q.steps.map((s) => /^(Provision|Facts applied|Conclusion|Variation conclusion|Variation):/.exec(s.text)?.[1]);
        expect(heads, id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks), id).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/\(b\) What would your answer be if/);
        expect(q.explanation, id).toMatch(/ On the changed facts: /);
      }
    }
  });

  it('every question states the Act and cites sections only as "Section N(x)"', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions, t.id).toContain(ACT);
        for (const s of visibleStrings(q)) {
          expect(s, t.id).not.toMatch(/\b[Ss]ec\.|\bs\.\s?\d|\bss\.\s?\d|§/);
          expect(s, t.id).not.toMatch(/Sections? \d+[A-Z]?\s?\(\w+\)\s?\(/);
          expect(s, t.id).not.toMatch(/ v\. | vs\.? |study material|textbook|publisher|the book\b|\{\w+\}/i);
        }
      }
    }
  });

  it('every bank statement is filled without a leftover and every scenario reads back to itself alone', () => {
    const v = pickVars(makeRng('l14'));
    const banks: McqScenario[][] = [WHO_SCENARIOS, LIEN_SCENARIOS, STOP_SCENARIOS, RESALE_SCENARIOS, REMEDY_SCENARIOS, BUYER_SCENARIOS, AUCTION_SCENARIOS, TAX_SCENARIOS];
    for (const bank of banks) {
      for (const s of bank) {
        expect(findScenario(bank, fill(s.text, v))?.s.id, s.id).toBe(s.id);
        expect(s.wrong, s.id).toHaveLength(3);
        expect(s.wrong.filter((e) => e.key === true), s.id).toHaveLength(1);
      }
    }
    const tfBanks: TfEntry[][] = [UNPAID_ENTRIES, LIEN_ENTRIES, STOP_ENTRIES, COMPARE_ENTRIES, BUYER_ENTRIES, AUCTION_ENTRIES];
    for (const bank of tfBanks) {
      expect(bank.filter((e) => e.answer).length).toBeGreaterThanOrEqual(3);
      expect(bank.filter((e) => !e.answer).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('L14 hand-worked checks', () => {
  /** Reads a printed question back to its scenario id over many seeds and checks the answer matches an expected phrase. */
  function sweep(id: string, ask: string, bank: McqScenario[], key: Record<string, string>, expected: Record<string, RegExp>) {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 150; seed++) {
      const q = build<McqQuestion>(id, seed);
      const facts = factsOf(q.prompt.text, ask);
      const hit = facts === undefined ? undefined : findScenario(bank, facts);
      expect(hit, q.prompt.text).toBeDefined();
      if (!hit) continue;
      seen.add(hit.s.id);
      expect(answerOf(q), hit.s.id).toBe(fill(key[hit.s.id] ?? '', hit.v));
      expect(answerOf(q), hit.s.id).toMatch(expected[hit.s.id] ?? /^$/);
    }
    expect([...seen].sort()).toEqual(Object.keys(expected).sort());
  }

  it('the unpaid seller turns on the whole price, tender and the kind of payment', () => {
    sweep('L14.mcq-unpaid-seller', WHO_ASK, WHO_SCENARIOS, WHO_KEY, {
      part: /whole of the price has not been paid/,
      cheque: /dishonoured/,
      tender: /^No one/,
      agent: /position of a seller/,
      absolute: /^No one/,
    });
  });

  it('the lien needs possession and a due price, and ends in the three listed ways only', () => {
    sweep('L14.mcq-lien-right', LIEN_ASK, LIEN_SCENARIOS, LIEN_KEY, {
      cash: /may retain/,
      running: /has no lien/,
      insolvent: /may retain/,
      expired: /may retain/,
      part: /may retain the rest/,
      bailee: /may retain/,
      carrier: /has lost the lien/,
      possession: /has lost the lien/,
      decree: /still has the lien/,
      subsale: /may retain/,
      waiver: /has lost the lien/,
      estoppel: /cannot set up the lien/,
      assent: /assented/,
      title: /defeated the lien/,
    });
  });

  it('stoppage needs insolvency and a live transit, and yields to a document of title', () => {
    sweep('L14.mcq-stoppage', STOP_ASK, STOP_SCENARIOS, STOP_KEY, {
      valid: /^Yes/,
      solvent: /^No/,
      midway: /^No/,
      ack: /^No/,
      rejected: /^Yes/,
      refusal: /^No/,
      part: /^Yes/,
      late: /^No/,
      subsale: /^Yes/,
      title: /^No/,
      pledge: /^Yes, but only subject/,
    });
  });

  it('a resale turns on perishability, notice and any reserved right', () => {
    sweep('L14.mcq-resale', RESALE_ASK, RESALE_SCENARIOS, RESALE_KEY, {
      perishable: /no notice of resale is needed/,
      notice: /may recover/,
      noNotice: /cannot recover/,
      profit: /may keep the profit/,
      title: /good title/,
      reserved: /rescinded/,
    });
  });

  it('the buyer has damages, specific performance for specific goods, and the warranty remedies', () => {
    sweep('L14.mcq-buyer-remedy', BUYER_ASK, BUYER_SCENARIOS, BUYER_KEY, {
      nondelivery: /non-delivery/,
      specific: /direct/,
      market: /non-delivery/,
      warranty: /may not reject/,
      repudiate: /^A choice/,
      refund: /date on which the payment was made/,
    });
  });

  it('remedies follow the property, the day certain and the date of repudiation', () => {
    sweep('L14.mcq-remedy', REMEDY_ASK, REMEDY_SCENARIOS, REMEDY_KEY, {
      passed: /suit for the price/,
      day: /suit for the price/,
      nonaccept: /damages for non-acceptance/,
      repudiate: /^A choice/,
      interest: /interest/,
    });
  });

  it('the auction rules give the buyer the choice and the hammer the last word', () => {
    sweep('L14.mcq-auction', AUCTION_ASK, AUCTION_SCENARIOS, AUCTION_KEY, {
      retract: /may withdraw/,
      hammer: /is bound/,
      lots: /separate contract/,
      noRight: /treat the sale as fraudulent/,
      oneBidder: /sale stands/,
      pretended: /voidable/,
      reserve: /need not sell/,
      reserveSlip: /not bound/,
    });
  });

  it('Section 64A moves the price only for a covered tax changed after a contract with no contrary term', () => {
    sweep('L14.mcq-tax-position', TAX_ASK, TAX_SCENARIOS, TAX_KEY, {
      rise: /add/,
      fall: /deduct/,
      imposed: /add/,
      remitted: /deduct/,
      firm: /^No adjustment/,
      income: /^No adjustment/,
      before: /^No adjustment/,
    });
  });

  it('the lien ends on tender of the unpaid price, without the storage cost', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<NumericQuestion>('L14.num-lien-tender', seed);
      const qty = Number(/ sold ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const [rate, advance, storage] = rupeesIn(q.prompt.text);
      expect(q.answer).toBe(qty * (rate ?? 0) - (advance ?? 0));
      expect(q.errors.find((e) => e.key === true)?.value).toBe(q.answer + (storage ?? 0));
    }
  });

  it('a resale after notice gives the loss; without notice the buyer takes the profit', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('L14.num-resale', seed);
      const [price = 0, resale = 0, cost = 0] = rupeesIn(q.prompt.text);
      if (/Without giving/.test(q.prompt.text)) {
        seen.add('profit');
        expect(q.answer).toBe(resale - price);
      } else {
        seen.add('loss');
        expect(q.answer).toBe(price - resale + cost);
      }
    }
    expect(seen.size).toBe(2);
    // A hand-worked case: sold at ₹ 9,00,000, resold at ₹ 8,20,000, with ₹ 6,000 spent: ₹ 86,000.
    expect(900000 - 820000 + 6000).toBe(86000);
  });

  it('the tax change moves the price by the change in the tax on the value', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<NumericQuestion>('L14.num-tax-change', seed);
      const t = q.prompt.text;
      const [a = 0, b = 0] = rupeesIn(t);
      const [r1 = 0, r2 = 0] = [...t.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
      if (/without any stipulation/.test(t)) {
        seen.add('imposed');
        expect(q.answer).toBe(a + (a * r1) / 100);
      } else if (/remitted/.test(t)) {
        seen.add('remitted');
        expect(q.answer).toBe(b);
      } else {
        seen.add(r2 > r1 ? 'rise' : 'fall');
        expect(q.answer).toBe(b + (b * r2) / 100);
      }
    }
    expect(seen.size).toBe(4);
    // A hand-worked case: value ₹ 10,00,000, 8% raised to 12%: 10,80,000 + 40,000.
    expect(1080000 + 40000).toBe(1120000);
  });

  it('the resale case gives the shortfall in (a) and turns on notice or an express right in (b)', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('L14.long-resale-case', seed);
      const [price = 0, resale = 0] = rupeesIn(q.prompt.text);
      const shortfall = rupeesIn(q.steps[4]?.text ?? '')[0];
      expect(shortfall).toBe(price - resale);
      seen.add(/expressly reserved/.test(q.prompt.text) ? 'reserved' : 'noNotice');
      if (/expressly reserved/.test(q.prompt.text)) expect(q.steps[4]?.text).toMatch(/can still claim/);
      else expect(q.steps[4]?.text).toMatch(/cannot recover/);
    }
    expect(seen.size).toBe(2);
  });

  it('the auction case lets the buyer out in (a) and turns on the changed fact in (b)', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('L14.long-auction-case', seed);
      expect(q.steps[2]?.text).toMatch(/may treat the sale as fraudulent/);
      if (/expressly reserved/.test(q.prompt.text)) {
        seen.add('reserved');
        expect(q.steps[4]?.text).toMatch(/is bound to buy/);
      } else {
        seen.add('withdrawn');
        expect(q.steps[4]?.text).toMatch(/there is no sale/);
      }
    }
    expect(seen.size).toBe(2);
  });

  it('the rights case keeps the goods, then claims the shortfall', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<SetQuestion>('L14.set-rights-case', seed);
      const [price = 0] = rupeesIn(q.prompt.text);
      const b = q.items[1];
      if (b?.kind !== 'numeric') throw new Error('kind');
      const [resale = 0] = rupeesIn(b.prompt.text);
      expect(b.answer).toBe(price - resale);
    }
  });
});
