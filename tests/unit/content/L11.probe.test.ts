/**
 * Examiner's probe for L11: answers recomputed from the printed prompt for seeds beyond the report, and
 * every scenario, statement and branch forced by sweeping seeds. The expected answers below are written
 * here by hand from the Act and the current chapter, not read from the generators' key tables.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { pack } from '@/content/L/L11.pack';
import { buildQuestion, type Template } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L11';
import { rupees, rupeesIn } from '@/generators/L/L11.shared';

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const shown = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

/** Print pattern to the start of the expected answer, for a template; every row must be reached. */
const MCQ_TRUTH: Record<string, [RegExp, RegExp][]> = {
  'L11.mcq-contract-of-sale': [
    [/payable in cash at once/, /^Yes/],
    [/handed it over at once/, /^Yes/],
    [/jointly own/, /^Yes/],
    [/in return\. No money/, /^No: there is no price/],
    [/as a gift/, /^No: there is no price/],
    [/as security/, /^No: only possession/],
    [/monthly rent/, /^No: only possession/],
    [/older one at an agreed value/, /^Yes/],
    [/a goldsmith/, /^No: it is a contract for work and labour/],
  ],
  'L11.mcq-sale-or-agreement': [
    [/from that moment/, /^A sale/],
    [/first day of next month/, /future time/],
    [/approves a loan/, /condition/],
    [/government inspector/, /condition/],
  ],
  'L11.mcq-goods': [
    [/equity shares/, /expressly includes/],
    [/sugarcane/, /expressly includes/],
    [/teak trees/, /expressly includes/],
    [/right to recover/, /actionable claim/],
    [/currency notes/, /it is money/],
    [/old coins/, /^Yes: it is movable/],
    [/plot of land/, /immovable/],
    [/trade mark and the goodwill/, /^Yes: it is movable/],
    [/gas and electricity/, /^Yes: it is movable/],
  ],
  'L11.mcq-goods-kind': [
    [/picked out a particular/, /^Specific/],
    [/without any part of the stock/, /^Unascertained/],
    [/A week later/, /^Ascertained/],
    [/furniture maker/, /^Future/],
    [/next season/, /^Future/],
    [/at an auction/, /^Contingent/],
  ],
  'L11.mcq-hire': [
    [/has paid 8/, /is the owner, and .+ bailee/],
    [/stopped paying without any excuse/, /may take back .+ keep the 5/],
    [/not wanted and returned/, /owes no further/],
    [/ sold the .+ to /, /no ownership to pass/],
    [/ownership passes to .+ at once/, /may sue .+ cannot take back/],
    [/for repair/, /^A bailment/],
  ],
  'L11.mcq-price-route': [
    [/published by the local market committee/, /manner the contract fixes/],
    [/list price/, /course of dealing/],
    [/never dealt before/, /reasonable price, under Section 9\(2\)/],
    [/gone abroad/, /avoided under Section 10\(1\)/],
    [/delivered part of the goods/, /delivered and appropriated/],
    [/would not let/, /Section 10\(2\)/],
  ],
  'L11.mcq-perishing': [
    [/Unknown to .+ a fire/, /void under Section 7/],
    [/sticky mass/, /void under Section 7/],
    [/thieves/, /void under Section 7/],
    [/knew when contracting/, /stays liable/],
    [/lightning set fire/, /avoided under Section 8/],
    [/carelessly left a fire/, /stays liable/],
    [/belonged to .+ from that moment/, /must pay the price/],
    [/no particular stock named/, /stays liable/],
    [/plant disease/, /supervening impossibility/],
  ],
  'L11.mcq-delivery': [
    [/premises of/, /^Actual/],
    [/warehouse keeper/, /^Constructive/],
    [/keys of the godown/, /^Symbolic/],
    [/railway receipt/, /^Symbolic/],
  ],
};

/** Statement pattern to the verdict. */
const TF_TRUTH: Record<string, [RegExp, boolean][]> = {
  'L11.tf-contract-of-sale': [
    [/only if it is in writing/, false],
    [/implied from their conduct/, true],
    [/by instalments/, true],
    [/unless the goods are delivered/, false],
    [/absolute or conditional/, true],
    [/only by handing over other goods/, false],
    [/partly in money and partly/, true],
    [/to itself/, false],
    [/continues to apply/, true],
  ],
  'L11.tf-sale-agreement': [
    [/becomes a sale when the agreed time passes/, true],
    [/sign a fresh contract/, false],
    [/as soon as the agreement is made/, false],
    [/after the ownership has passed/, true],
    [/because the contract has been made/, false],
    [/normal remedy/, true],
    [/cannot take the goods sold/, true],
    [/can take control of the goods/, false],
  ],
  'L11.tf-goods': [
    [/Growing crops/, true],
    [/Trees that/, false],
    [/Only things that can be touched/, false],
    [/A debt owed/, true],
    [/Currency notes/, false],
    [/Old coins/, true],
    [/A patent and a trade mark/, true],
    [/Gas and electricity/, false],
  ],
  'L11.tf-goods-kind': [
    [/the contract operates as an agreement to sell/, true],
    [/passes to .+ at once/, false],
    [/has not yet acquired/, false],
    [/only possesses/, true],
    [/a week after the contract/, false],
    [/may validly contract/, true],
    [/for contingent goods operates/, true],
  ],
  'L11.tf-perishing': [
    [/is void\.$/, true],
    [/whether or not the goods are specific/, false],
    [/must return any advance/, true],
    [/must still pay the price/, false],
    [/only if they are totally destroyed/, false],
    [/through the fault of/, false],
    [/a crop to be grown on a named field/, true],
  ],
  'L11.tf-terms': [
    [/voluntary transfer of possession/, true],
    [/railway receipt/, true],
    [/share certificate/, false],
    [/mate’s receipt/, false],
    [/means possession/, false],
    [/pledges goods/, true],
    [/mercantile agent/, true],
    [/act of insolvency/, false],
    [/deliverable state/, true],
    [/1 January 1930/, false],
  ],
};

const SEEDS = 1500;

describe('L11 probe: bank answers from the printed text', () => {
  it.each(Object.keys(MCQ_TRUTH))('%s: every scenario is reached and answers as worked by hand', (id) => {
    const rows = MCQ_TRUTH[id] ?? [];
    const reached = new Set<number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = build<McqQuestion>(id, seed);
      const hits = rows.map((r, i) => (r[0].test(q.prompt.text) ? i : -1)).filter((i) => i >= 0);
      // Printed facts choose one row; the first match wins where one pattern is wider than another.
      const row = hits[0];
      expect(row, q.prompt.text).toBeDefined();
      reached.add(row as number);
      expect(shown(q), q.prompt.text).toMatch(rows[row as number]?.[1] as RegExp);
    }
    expect(reached.size, id).toBe(rows.length);
  }, 60_000);

  it.each(Object.keys(TF_TRUTH))('%s: every statement is reached with the right verdict', (id) => {
    const rows = TF_TRUTH[id] ?? [];
    const reached = new Set<number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = build<TfQuestion>(id, seed);
      const statement = q.prompt.text.split('\n\n')[1] ?? '';
      const i = rows.findIndex((r) => r[0].test(statement));
      expect(i, statement).toBeGreaterThanOrEqual(0);
      reached.add(i);
      expect(q.answer, statement).toBe(rows[i]?.[1]);
    }
    expect(reached.size, id).toBe(rows.length);
  }, 60_000);
});

describe('L11 probe: figures recomputed from the printed text', () => {
  it('num-price, both routes', () => {
    const seen = new Set<string>();
    for (let seed = 51; seed <= 400; seed++) {
      const q = build<NumericQuestion>('L11.num-price', seed);
      const t = q.prompt.text;
      const qty = num(/ ([\d,]+) (?:quintals|bales)/.exec(t)?.[1]);
      if (/less ₹/.test(t)) {
        seen.add('formula');
        const [off = 0, day1 = 0, day2 = 0] = rupeesIn(t);
        expect(q.answer).toBe(qty * (day2 - off));
        for (const e of q.errors) expect([qty * (day1 - off), qty * day2, qty * (day2 + off)]).toContain(e.value);
      } else {
        seen.add('dealing');
        const pct = Number(/less (\d+)%/.exec(t)?.[1]);
        const [list = 0] = rupeesIn(t);
        expect(q.answer).toBe((qty * list * (100 - pct)) / 100);
        expect(Number.isInteger(q.answer)).toBe(true);
      }
    }
    expect(seen.size).toBe(2);
  });

  it('num-valuation: each wrong figure is its named slip', () => {
    for (let seed = 51; seed <= 400; seed++) {
      const q = build<NumericQuestion>('L11.num-valuation', seed);
      const t = q.prompt.text;
      const whole = num(/agreed to sell ([\d,]+) /.exec(t)?.[1]);
      const part = num(/delivered ([\d,]+) /.exec(t)?.[1]);
      const [hoped = 0, fair = 0] = rupeesIn(t);
      expect(q.answer).toBe(part * fair);
      const byMistake = Object.fromEntries(q.errors.map((e) => [e.mistake, e.value]));
      expect(byMistake['Charged for the whole contract quantity.']).toBe(whole * fair);
      expect(byMistake['Used the rate the seller hoped for.']).toBe(part * hoped);
      expect(byMistake['Charged the whole quantity at the rate the seller hoped for.']).toBe(whole * hoped);
    }
  });

  it('set-hire-default: the kept sum and each numeric slip, on every statement of part (c)', () => {
    const statements = new Set<string>();
    for (let seed = 1; seed <= 600; seed++) {
      const q = build<SetQuestion>('L11.set-hire-default', seed);
      const t = q.prompt.text;
      const [down = 0, inst = 0] = rupeesIn(t);
      const total = Number(/and (\d+) monthly instalments/.exec(t)?.[1]);
      const paid = Number(/ and (\d+) instalments, and then/.exec(t)?.[1]);
      expect(paid).toBeGreaterThanOrEqual(3);
      expect(paid).toBeLessThanOrEqual(total - 4);
      const b = q.items[1] as NumericQuestion;
      expect(b.answer).toBe(down + paid * inst);
      const byMistake = Object.fromEntries(b.errors.map((e) => [e.mistake, e.value]));
      expect(byMistake['Left out the down payment.']).toBe(paid * inst);
      expect(byMistake['Counted all the instalments, paid or not.']).toBe(down + total * inst);
      if (byMistake['Kept only the down payment.'] !== undefined) expect(byMistake['Kept only the down payment.']).toBe(down);
      const c = q.items[2] as TfQuestion;
      statements.add(/^\(c\) .*\n\n(.{12})/s.exec(c.prompt.text)?.[1] ?? '');
      if (/is bound to buy/.test(c.prompt.text) || /may return the goods .* at will/.test(c.prompt.text)) expect(c.answer).toBe(false);
      else expect(c.answer).toBe(true);
    }
    expect(statements.size).toBeGreaterThanOrEqual(5);
  });

  it('set-perishing: only the advance comes back, and Section 65 is the reason given', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build<SetQuestion>('L11.set-perishing', seed);
      const [price = 0, advance = 0, profit = 0] = rupeesIn(`${q.prompt.text} ${q.items[1]?.prompt.text ?? ''}`);
      expect(advance).toBeLessThan(price);
      const b = q.items[1] as NumericQuestion;
      expect(b.answer).toBe(advance);
      expect(b.errors.map((e) => e.value)).toEqual([advance + profit, profit]);
      expect(b.explanation).toContain('Section 65');
      expect(q.working[0]?.text).toContain('Section 65');
    }
  });

  it('long-price-case: both variations, at the figure printed', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<LongQuestion>('L11.long-price-case', seed);
      const part = num(/delivered ([\d,]+) /.exec(q.prompt.text)?.[1]);
      const [fair = 0] = rupeesIn(q.prompt.text);
      expect(q.steps[1]?.text).toContain(rupees(part * fair));
      seen.add(/would not allow/.test(q.prompt.text) ? 'fault' : 'silent');
    }
    expect(seen.size).toBe(2);
  });

  it('long-perishing-case: Section 7 branch names Section 56 and the Section 8 branch the price', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<LongQuestion>('L11.long-perishing-case', seed);
      if (/Unknown to /.test(q.prompt.text)) {
        seen.add('7');
        expect(q.steps[3]?.text).toContain('Section 56 of the Indian Contract Act, 1872');
      } else {
        seen.add('8');
        const [price = 0] = rupeesIn(q.prompt.text);
        expect(q.steps[4]?.text).toContain(rupees(price));
      }
    }
    expect(seen.size).toBe(2);
  });
});

describe('L11 probe: points of the current chapter are present', () => {
  const everything = [
    ...pack.cards.flatMap((c) => [c.front, c.back]),
    ...pack.lesson.flatMap((b) => (b.type === 'text' ? [b.md] : [])),
    ...pack.glossary.map((g) => g.definition),
  ].join('\n');

  it.each([
    ['part exchange', /partly in money and partly in goods/],
    ['work and labour', /work and labour/],
    ['intangible goods', /goodwill, copyrights, patents/],
    ['gas and electricity', /gas, steam, water, electricity/],
    ['forms of delivery', /actual, constructive or symbolic/i],
    ['document of title', /Section 2\(4\)/],
    ['share certificate', /share certificate only shows title/],
    ['general and special property', /special property/],
    ['mercantile agent', /Section 2\(9\)/],
    ['insolvent', /Section 2\(8\)/],
    ['deliverable state', /Section 2\(3\)/],
    ['quality', /Section 2\(12\)/],
    ['Contract Act saved', /Section 3\)/],
    ['commencement', /1 July 1930/],
    ['price payable on a stated date', /stated date/],
    ['official assignee', /official assignee/],
    ['jus in rem', /jus in rem/],
    ['supervening impossibility of specific future goods', /supervening impossibility/],
    ['advance restored', /Section 65/],
    ['insolvency of hirer', /buyer’s insolvency/],
  ])('%s', (_, pattern) => {
    expect(everything).toMatch(pattern);
  });

  it('no question text names a source or a gendered pronoun', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
          expect(s, t.id).not.toMatch(/study material|the book\b|Institute/i);
        }
      }
    }
  });
});
