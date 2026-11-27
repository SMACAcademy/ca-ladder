/**
 * Examiner probe for L14. Every answer is reworked from the printed question alone for seeds 1000 to
 * 1400 of every template. Figures are read from the prompt and recomputed here; a law question is
 * classified by its printed facts through a table written here from the Act (no L14 key table is
 * imported), the shown answer is checked against that table, and the branches reached are counted so
 * that a scenario, variant or true/false statement the template can take cannot go unprobed.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/L/L14';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const amounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const ansText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const errs = (q: NumericQuestion, mistake: RegExp) => q.errors.find((e) => mistake.test(e.mistake))?.value;

/** [branch, a phrase only those facts print, what the shown answer must say]. */
type Row = [string, RegExp, RegExp];

function sweepMcq(id: string, rows: Row[]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    const hits = rows.filter((r) => r[1].test(q.prompt.text));
    expect(hits.map((h) => h[0]), q.prompt.text).toHaveLength(1);
    const [branch, , want] = hits[0] as Row;
    seen.add(branch);
    expect(ansText(q), `${id} ${branch} seed ${seed}`).toMatch(want);
    expect(q.options, q.prompt.text).toHaveLength(4);
    expect(q.errors.filter((e) => e.key === true), q.prompt.text).toHaveLength(1);
    expect(q.errors.map((e) => e.value), q.prompt.text).not.toContain(q.answer);
  }
  expect([...seen].sort(), id).toEqual(rows.map((r) => r[0]).sort());
}

/** [branch, a phrase of the statement, the verdict under the Act]. */
function sweepTf(id: string, rows: [string, RegExp, boolean][]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<TfQuestion>(id, seed);
    const statement = q.prompt.text.split('\n\n')[1] ?? '';
    const hits = rows.filter((r) => r[1].test(statement));
    expect(hits.map((h) => h[0]), statement).toHaveLength(1);
    const [branch, , verdict] = hits[0] as [string, RegExp, boolean];
    seen.add(branch);
    expect(q.answer, statement).toBe(verdict);
    expect(q.reason, statement).toMatch(/Section/);
  }
  expect([...seen].sort(), id).toEqual(rows.map((r) => r[0]).sort());
}

describe('L14 examiner probe: rupee answers from the printed question', () => {
  it('num-lien-tender: the unpaid price only, with the storage slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L14.num-lien-tender', seed);
      const qty = Number((/ sold ([\d,]+) /.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      const [rate = 0, advance = 0, storage = 0] = amounts(q.prompt.text);
      const unpaid = qty * rate - advance;
      expect(q.answer).toBe(unpaid);
      expect(unpaid).toBeGreaterThan(0);
      expect(errs(q, /Added the storage/)).toBe(unpaid + storage);
      expect(errs(q, /^Ignored the advance\.$/)).toBe(qty * rate);
      expect(errs(q, /Ignored the advance and added/)).toBe(qty * rate + storage);
    }
  });

  it('num-resale: both variants, with every slip exact', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L14.num-resale', seed);
      const [price = 0, resale = 0, cost] = amounts(q.prompt.text);
      expect(q.conventions).toContain('The goods are not perishable.');
      if (/gave .+ notice of its intention to resell/.test(q.prompt.text)) {
        seen.add('loss');
        expect(resale).toBeLessThan(price);
        expect(q.answer).toBe(price - resale + (cost ?? NaN));
        expect(errs(q, /Left out the resale expenses/)).toBe(price - resale);
        expect(errs(q, /Took the expenses off/)).toBe(price - resale - (cost ?? NaN));
        expect(errs(q, /whole price/)).toBe(price);
      } else {
        seen.add('profit');
        expect(q.prompt.text).toMatch(/Without giving/);
        expect(resale).toBeGreaterThan(price);
        expect(q.answer).toBe(resale - price);
        expect(errs(q, /whole resale proceeds/)).toBe(resale);
      }
    }
    expect([...seen].sort()).toEqual(['loss', 'profit']);
  });

  it('num-tax-change: every variant moves the price by the change on the value before tax', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L14.num-tax-change', seed);
      const t = q.prompt.text;
      const rates = [...t.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
      const [first = 0, second = 0] = amounts(t);
      if (/No tax was chargeable/.test(t)) {
        seen.add('imposed');
        const [rate = 0] = rates;
        expect(q.answer).toBe(first + (first * rate) / 100);
        expect(errs(q, /Left the contract price/)).toBe(first);
      } else {
        const [was = 0, now = 0] = rates;
        const price = first;
        const value = second;
        expect(price).toBe(value + (value * was) / 100);
        if (/remitted in full/.test(t)) {
          seen.add('remitted');
          expect(q.answer).toBe(value);
          expect(errs(q, /Applied the rate to the tax-paid/)).toBe(Math.round(price - (price * was) / 100));
        } else {
          seen.add(/raised/.test(t) ? 'rise' : 'fall');
          expect(q.answer).toBe(value + (value * now) / 100);
          expect(errs(q, /Applied the change in the rate/)).toBe(Math.round(price + (price * (now - was)) / 100));
          expect(errs(q, /Left the contract price/)).toBe(price);
        }
      }
      expect(q.conventions).toContain('The tax rates are assumed figures for this question.');
    }
    expect([...seen].sort()).toEqual(['fall', 'imposed', 'remitted', 'rise']);
  });
});

describe('L14 examiner probe: multiple choice by the printed facts', () => {
  it('mcq-unpaid-seller', () => {
    sweepMcq('L14.mcq-unpaid-seller', [
      ['part', /has paid all of it except/, /whole of the price has not been paid/],
      ['cheque', /took a cheque/, /conditional payment has been dishonoured/],
      ['tender', /refused to take it/, /^No one, because .+ has tendered/],
      ['agent', /bill of lading/, /position of a seller/],
      ['absolute', /promissory note/, /^No one, because the promissory note was taken as absolute/],
    ]);
  });

  it('mcq-lien-right', () => {
    sweepMcq('L14.mcq-lien-right', [
      ['cash', /The property has passed, but the goods are still/, /may retain the goods until/],
      ['running', /has asked for them, and .+ is solvent/, /no lien at present/],
      ['insolvent', /with the goods still in the godown of .+ became insolvent/, /may retain .+ insolvent/],
      ['expired', /The 30 days have passed/, /term of credit has expired/],
      ['part', /delivered a part of them/, /may retain the rest/],
      ['bailee', /as bailee for/, /though .+ now holds them as bailee/],
      ['carrier', /reserving no right of disposal/, /has lost the lien/],
      ['possession', /lawfully collected/, /has lost the lien/],
      ['decree', /obtained a decree/, /still has the lien/],
      ['subsale', /Without telling/, /without the assent/],
      ['waiver', /gave up any right/, /lost the lien by waiver/],
      ['estoppel', /Relying on that reply/, /cannot set up the lien/],
      ['assent', /agreed in writing to that resale/, /assented to the resale/],
      ['title', /delivery order for them/, /defeated the lien/],
    ]);
  });

  it('mcq-stoppage', () => {
    sweepMcq('L14.mcq-stoppage', [
      ['valid', /received it in time to hold back/, /^Yes: .+ is insolvent/],
      ['solvent', /slow in paying/, /^No: the right of stoppage arises only/],
      ['midway', /met the truck/, /^No: the transit ended when the agent/],
      ['ack', /now holding them on behalf/, /^No: the transit ended when .+ acknowledged/],
      ['rejected', /rejected the goods/, /^Yes: the buyer rejected/],
      ['refusal', /wrongfully refused to deliver/, /^No: the transit is deemed/],
      ['part', /delivered a part/, /^Yes: the rest of the goods/],
      ['late', /head office/, /^No: the notice reached/],
      ['subsale', /no document of title being involved/, /^Yes: the resale/],
      ['title', /endorsed that document/, /^No: the right was defeated/],
      ['pledge', /pledged that document/, /^Yes, but only subject to the rights/],
    ]);
  });

  it('mcq-resale', () => {
    sweepMcq('L14.mcq-resale', [
      ['perishable', /fresh mangoes/, /may recover the loss .+ perishable/],
      ['notice', /gave .+ notice of its intention to resell.+at a loss/, /may recover the loss .+ notice of the resale was given/],
      ['noNotice', /Without giving .+ any notice, .+ resold the goods at a loss/, /cannot recover the loss .+ no notice/],
      ['profit', /at a profit of/, /may keep the profit/],
      ['title', /got no title/, /has a good title/],
      ['reserved', /expressly reserved/, /rescinded .+ may still claim/],
    ]);
  });

  it('mcq-remedy', () => {
    sweepMcq('L14.mcq-remedy', [
      ['passed', /delivered and accepted/, /^A suit for the price, because the property has passed/],
      ['day', /whatever the date of delivery/, /payable on a day certain/],
      ['nonaccept', /refused to accept the goods/, /damages for non-acceptance/],
      ['repudiate', /would not take the goods/, /^A choice/],
      ['interest', /says nothing about interest/, /interest at such rate/],
    ]);
  });

  it('mcq-buyer-remedy', () => {
    sweepMcq('L14.mcq-buyer-remedy', [
      ['nondelivery', /was ready to pay/, /damages for non-delivery/],
      ['specific', /only one of its kind/, /may direct .+ deliver the door/],
      ['market', /freely on sale/, /damages for non-delivery, .+ adequate/],
      ['warranty', /warranty of quality/, /may not reject/],
      ['repudiate', /would not deliver the goods/, /^A choice/],
      ['refund', /paid the whole price in advance/, /from the date on which the payment was made/],
    ]);
  });

  it('mcq-auction', () => {
    sweepMcq('L14.mcq-auction', [
      ['retract', /Before the auctioneer brought down/, /may withdraw the bid/],
      ['hammer', /A minute later/, /is bound to buy/],
      ['lots', /in two lots/, /separate contract/],
      ['noRight', /not notified to be subject/, /may treat the sale as fraudulent/],
      ['oneBidder', /expressly reserved a right to bid/, /^The sale stands/],
      ['pretended', /no intention of buying/, /voidable at the option/],
      ['reserve', /the auctioneer did not accept it/, /need not sell/],
      ['reserveSlip', /By a mistake of the auctioneer/, /not bound to sell/],
    ]);
  });

  it('mcq-tax-position', () => {
    sweepMcq('L14.mcq-tax-position', [
      ['rise', /rate of that tax was increased/, /may add the increase/],
      ['fall', /rate of that tax was decreased/, /may deduct the decrease/],
      ['imposed', /was imposed/, /may add the new tax/],
      ['remitted', /remitted in full/, /may deduct the remitted tax/],
      ['firm', /price is firm/, /different intention/],
      ['income', /income tax/, /does not cover a tax on income/],
      ['before', /had been increased on 1 July 2026/, /came before the contract/],
    ]);
  });
});

describe('L14 examiner probe: true or false by the Act', () => {
  it('tf-unpaid-seller', () => {
    sweepTf('L14.tf-unpaid-seller', [
      ['part-t', /has received part of the price/, true],
      ['part-f', /has received most of the price/, false],
      ['cheque-t', /is an unpaid seller once that cheque/, true],
      ['cheque-f', /stops being an unpaid seller/, false],
      ['property-t', /can have the rights of an unpaid seller/, true],
      ['property-f', /has no rights against the goods/, false],
      ['withhold-t', /right of withholding delivery/, true],
      ['tender-f', /remains an unpaid seller/, false],
    ]);
  });

  it('tf-lien', () => {
    sweepTf('L14.tf-lien', [
      ['possession-t', /depends on .+ being in possession/, true],
      ['price-f', /charges of .+ for storing/, false],
      ['bailee-t', /holding as bailee/, true],
      ['credit-f', /can never have a lien/, false],
      ['decree-f', /obtains a decree/, false],
      ['part-t', /delivered a part of the goods/, true],
      ['carrier-f', /keeps the lien after handing/, false],
      ['subsale-t', /A resale of the goods by/, true],
    ]);
  });

  it('tf-stoppage', () => {
    sweepTf('L14.tf-stoppage', [
      ['insolvent-t', /only if .+ has become insolvent/, true],
      ['unpaid-f', /even though .+ is solvent/, false],
      ['notice-t', /taking actual possession/, true],
      ['cost-f', /at the expense of/, false],
      ['acquired-f', /always defeats/, false],
      ['rejected-t', /rejects the goods/, true],
      ['arrival-f', /always ends the moment/, false],
      ['early-t', /before the goods reach/, true],
    ]);
  });

  it('tf-lien-stoppage', () => {
    sweepTf('L14.tf-lien-stoppage', [
      ['essence-t', /essence of the lien/, true],
      ['solvent-t', /though .+ is solvent/, true],
      ['begins-t', /can begin only when/, true],
      ['possession-f', /Both the lien/, false],
      ['insolvent-f', /without credit only if/, false],
      ['ends-f', /ends as soon as/, false],
    ]);
  });

  it('tf-buyer-remedy', () => {
    sweepTf('L14.tf-buyer-remedy', [
      ['nondelivery-t', /damages for non-delivery/, true],
      ['warranty-t', /reduce or wipe out the price/, true],
      ['further-t', /further damage/, true],
      ['any-f', /any contract for the sale of goods/, false],
      ['option-f', /may choose to pay damages/, false],
      ['reject-f', /entitles .+ to reject/, false],
      ['interest-f', /can never award interest/, false],
    ]);
  });

  it('tf-auction', () => {
    sweepTf('L14.tf-auction', [
      ['retract-t', /may withdraw a bid/, true],
      ['pay-f', /complete only when the buyer has paid/, false],
      ['lots-t', /in lots/, true],
      ['two-f', /as many persons/, false],
      ['silent-f', /bids only once/, false],
      ['pretended-t', /uses pretended bidding/, true],
      ['reserve-t', /reserved or upset price/, true],
      ['void-f', /is void, whatever/, false],
    ]);
  });
});

describe('L14 examiner probe: sets and long answers', () => {
  it('set-stoppage-case: part (a) is stoppage and part (c) ends the transit, whatever the true or false', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L14.set-stoppage-case', seed);
      const [a, b, c] = q.items as [McqQuestion, TfQuestion, McqQuestion];
      expect(ansText(a)).toMatch(/^Stoppage in transit/);
      expect(ansText(c)).toMatch(/could not stop the goods/);
      const s = b.prompt.text.split('\n\n')[1] ?? '';
      const verdict = /at the expense of/.test(s) ? false : true;
      seen.add(s.replace(/ .*/, verdict ? 'T' : 'F'));
      expect(b.answer, s).toBe(verdict);
      expect(q.items.reduce((n, i) => n + i.marks, 0)).toBe(q.marks);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('set-rights-case: the lien needs no insolvency and the loss is the shortfall', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L14.set-rights-case', seed);
      const [a, b, c] = q.items as [McqQuestion, NumericQuestion, McqQuestion];
      const [price = 0] = amounts(q.prompt.text);
      const [resale = 0] = amounts(b.prompt.text);
      expect(q.prompt.text).toMatch(/is solvent/);
      expect(ansText(a)).toMatch(/may keep them until the price is paid or tendered/);
      expect(b.answer).toBe(price - resale);
      expect(ansText(c)).toMatch(/^A suit for the price/);
    }
  });

  it('long-resale-case: both variations, with the shortfall in each', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L14.long-resale-case', seed);
      const [price = 0, resale = 0] = amounts(q.prompt.text);
      const loss = (price - resale).toLocaleString('en-IN');
      const reserved = /expressly reserved/.test(q.prompt.text);
      seen.add(reserved ? 'reserved' : 'noNotice');
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      expect(q.steps[2]?.text).toContain(`₹ ${loss}`);
      expect(q.steps[3]?.text).toMatch(reserved ? /Section 54\(4\)/ : /Section 54\(2\)/);
      expect(q.steps[4]?.text).toMatch(reserved ? /can still claim/ : /cannot recover/);
    }
    expect([...seen].sort()).toEqual(['noNotice', 'reserved']);
  });

  it('long-auction-case: both variations', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L14.long-auction-case', seed);
      const [last = 0, price = 0] = amounts(q.prompt.text);
      expect(last).toBeLessThan(price);
      const reserved = /expressly reserved/.test(q.prompt.text);
      seen.add(reserved ? 'reserved' : 'withdrawn');
      expect(q.steps[0]?.text).toMatch(/Section 64\(4\)/);
      expect(q.steps[4]?.text).toMatch(reserved ? /is bound to buy/ : /there is no sale/);
    }
    expect([...seen].sort()).toEqual(['reserved', 'withdrawn']);
  });
});
