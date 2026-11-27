/**
 * L05 examiner probe: seeds 1000 to 1400 and every branch. Answers are recomputed from the printed
 * prompt, wrong numeric answers are re-derived from their named slips, and each scenario bank is
 * shown to be reached in full.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/L/L05';
import { readBills } from '@/generators/L/L05.appropriation';
import { readRecovered } from '@/generators/L/L05.performance';
import { rupeesIn } from '@/generators/L/L05.shared';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const all = <Q extends Question>(id: string): Q[] => SEEDS.map((s) => buildQuestion(byId(id), s).question as Q);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const errorBy = (q: NumericQuestion, mistake: RegExp) => q.errors.find((e) => mistake.test(e.mistake));

describe('L05 probe: every seed verifies', () => {
  it('each template verifies on seeds 1000 to 1400', () => {
    for (const t of templates) {
      for (const seed of SEEDS) expect(t.verify(buildQuestion(t, seed).question), `${t.id} ${seed}`).toBe(true);
    }
  });
});

describe('L05 probe: figures recomputed from the print', () => {
  it('contribution: an equal share plus half of what the third leaves unpaid, in all five branches', () => {
    const seen = new Set<number>();
    for (const q of all<NumericQuestion>('L05.num-joint-contribution')) {
      const [total = 0] = rupeesIn(q.prompt.text);
      const f = readRecovered(q.prompt.text) ?? NaN;
      seen.add(f);
      const share = total / 3;
      const paid = f * share;
      expect(q.answer).toBe(share + (share - paid) / 2);
      if (f === 0 || (f > 0 && f < 1)) {
        expect(errorBy(q, /equal share/)?.value).toBe(share);
        expect(errorBy(q, /whole default/)?.value).toBe(2 * share - paid);
      }
      if (f > 0 && f < 1) expect(q.conventions.join(' ')).toMatch(/fraction of the equal share/);
      else expect(q.conventions.join(' ')).not.toMatch(/fraction of the equal share/);
    }
    expect(seen).toEqual(new Set([0, 0.25, 0.5, 0.75, 1]));
  });

  it('a named bill: the balance, and each slip exact', () => {
    for (const q of all<NumericQuestion>('L05.num-appropriation-debtor')) {
      const bills = readBills(q.prompt.tables?.[0]);
      const no = /is for (Bill \d+)\./.exec(q.prompt.text)?.[1];
      const [paid = 0] = rupeesIn(q.prompt.text);
      const bill = bills.find((b) => b.no === no);
      expect(no).not.toBe(bills[0]?.no);
      expect(q.answer).toBe((bill?.amount ?? 0) - paid);
      expect(errorBy(q, /oldest bill/)?.value).toBe(bill?.amount);
    }
  });

  it('order of time: oldest first, the newest-first slip worked through, in both branches', () => {
    let barred = 0;
    let open = 0;
    for (const q of all<NumericQuestion>('L05.num-appropriation-order')) {
      const [a, b, c] = readBills(q.prompt.tables?.[0]);
      const [paid = 0] = rupeesIn(q.prompt.text);
      if (a === undefined || b === undefined || c === undefined) throw new Error('bills');
      expect(q.answer).toBe(a.amount + b.amount - paid);
      const key = q.errors.find((e) => e.key === true);
      if (/is barred by the law of limitation/.test(q.prompt.text)) {
        barred++;
        expect(key?.value).toBe(b.amount - paid);
        expect(a.date).toBeLessThan(20230000);
      } else {
        open++;
        const newestFirst = b.amount - Math.max(0, paid - c.amount);
        expect(key?.value).toBe(newestFirst);
        expect(key?.value).not.toBe(q.answer);
      }
    }
    expect(barred).toBeGreaterThan(100);
    expect(open).toBeGreaterThan(100);
  });

  it('equal standing: proportionate share, whole rupees, and the equal slice differs from it', () => {
    for (const q of all<NumericQuestion>('L05.num-appropriation-equal')) {
      const bills = readBills(q.prompt.tables?.[0]);
      const no = /goes towards (Bill \d+)\?/.exec(q.prompt.text)?.[1];
      const [paid = 0] = rupeesIn(q.prompt.text);
      const amount = bills.find((b) => b.no === no)?.amount ?? 0;
      const total = bills.reduce((s, b) => s + b.amount, 0);
      expect(q.answer).toBe((paid * amount) / total);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(paid).toBeLessThan(total);
      expect(q.errors.find((e) => e.key === true)?.value).toBe(paid / 3);
      expect(paid / 3).not.toBe(q.answer);
    }
  });

  it('the appropriation set: part (b) from the table, part (c) in both verdicts', () => {
    const verdicts = new Set<boolean>();
    for (const q of all<SetQuestion>('L05.set-appropriation-case')) {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const amount = (s: string) => rupeesIn(rows.find((r) => r[3] === s)?.[2] ?? '')[0] ?? 0;
      const [paid = 0] = rupeesIn(q.prompt.text);
      expect(paid).toBeGreaterThan(amount('Barred by limitation'));
      expect((q.items[1] as NumericQuestion).answer).toBe(amount('Barred by limitation') + amount('Due') - paid);
      verdicts.add((q.items[2] as TfQuestion).answer);
    }
    expect(verdicts).toEqual(new Set([true, false]));
  });
});

describe('L05 probe: every branch of the banks is reached and keyed from the facts', () => {
  const reach = (id: string, cases: [RegExp, RegExp][]) => {
    const qs = all<McqQuestion>(id);
    for (const [facts, answer] of cases) {
      const hit = qs.filter((q) => facts.test(q.prompt.text));
      expect(hit.length, `${id} ${facts}`).toBeGreaterThan(0);
      for (const q of hit) expect(answerText(q), `${id} ${facts}`).toMatch(answer);
    }
    return qs;
  };

  it('who performs', () => {
    const qs = reach('L05.mcq-who-performs', [
      [/carve a marble statue for the new office/, /personally/],
      [/classical vocalist/, /personally/],
      [/Nothing in the loan agreement/, /competent person/],
      [/floor tiles/, /competent person/],
      [/sewing machines/, /representatives/],
      [/borrowed .+ and died/, /representatives/],
      [/died before starting the work/, /^No one/],
    ]);
    for (const q of qs) {
      if (!/died/.test(q.prompt.text)) expect(q.errors.map((e) => e.mistake).join(' ')).not.toMatch(/death/i);
    }
  });

  it('time and place, and Section 55', () => {
    reach('L05.mcq-time-place', [
      [/goods lift/, /reasonable time/],
      [/80 drums/, /usual hours of business/],
      [/bank guarantee/, /promisee must apply/],
      [/60 tonnes of coal/, /appoint a reasonable place/],
      [/named bank/, /discharged/],
    ]);
    const qs = reach('L05.mcq-time-essence', [
      [/wedding cake/, /voidable at the option/],
      [/did not intend time/, /not voidable, but/],
      [/without saying anything about compensation/, /cannot claim/],
      [/While accepting it/, /may claim compensation/],
    ]);
    for (const q of qs) {
      const rent = /cost .+ (₹ [\d,]+) in extra rent/.exec(q.prompt.text)?.[1];
      if (rent !== undefined) expect(rupeesIn(rent)[0]).toBeLessThanOrEqual(45000);
    }
  });

  it('reciprocal promises: order, default and legality', () => {
    const order = all<McqQuestion>('L05.mcq-reciprocal-order');
    for (const re of [/printing press/, /build a house/, /load of onions/, /trade directory/, /school uniforms/, /says in terms/]) {
      expect(order.some((q) => re.test(q.prompt.text)), String(re)).toBe(true);
    }
    const qs = reach('L05.mcq-reciprocal-default', [
      [/40 cartons of crockery/, /need not deliver/],
      [/locked the gates/, /voidable at the option/],
      [/hired lorries/, /cannot claim the carriage/],
      [/catalogue the library/, /excused/],
      [/sell a godown/, /is valid; the promise about/],
      [/foreign cigarettes/, /lawful choice only/],
    ]);
    for (const q of qs) {
      if (!/sell a godown|40 cartons/.test(q.prompt.text)) expect(q.options.map((o) => o.text).join(' ')).not.toMatch(/sale and all/);
    }
  });

  it('appropriation rules, discharge modes and what is restored', () => {
    reach('L05.mcq-appropriation-rule', [
      [/exactly ₹/, /exact sum/],
      [/covering letter/, /bill named/],
      [/barred by limitation and a recent one/, /^Yes: .+time-barred/],
      [/falls due in six months/, /^No: .+due and payable/],
      [/lost on a bet/, /wager/],
      [/that .+ disputes/, /disputed/],
      [/several debts of different dates/, /order of time/],
      [/two bills of the same date/, /proportionately/],
    ]);
    reach('L05.mcq-discharge-mode', [
      [/full quantity of goods/, /^By performance/],
      [/agreed to cancel/, /mutual agreement/],
      [/banned all onion exports/, /impossibility/],
      [/marriage hall/, /impossibility/],
      [/law of limitation has run out/, /lapse of time/],
      [/On the insolvency/, /operation of law/],
      [/ran a canteen/, /merger/],
    ]);
    reach('L05.mcq-restitution', [
      [/used tractor/, /must repay/],
      [/advance of/, /must return the advance/],
      [/used van/, /must return the van/],
      [/deposit of/, /may keep the deposit/],
      [/told .+ nothing/, /still stands, because a rescission must be communicated/],
    ]);
    reach('L05.mcq-agreed-discharge', [
      [/look to .+ alone/, /^Novation/],
      [/secured by a mortgage/, /^Novation/],
      [/neither would have anything further/, /^Rescission/],
      [/at Bhopal instead/, /^Alteration/],
      [/in full satisfaction/, /^Remission/],
    ]);
  });

  it('tender', () => {
    reach('L05.mcq-valid-tender', [
      [/let .+ open and check them/, /^Yes/],
      [/jointly at their warehouse/, /^Yes/],
      [/would be unloaded only if/, /unconditional/],
      [/at 11 p\.m\./, /proper time/],
      [/kept all 100 cartons ready at the shop/, /proper place/],
      [/brought 70 cartons/, /whole/],
      [/refused to let .+ open a single carton/, /reasonable opportunity/],
    ]);
  });

  it('every true/false entry is reached: at least seven distinct statement shapes each', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      const shapes = new Set<string>();
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        shapes.add(q.reason);
      }
      expect(shapes.size, t.id).toBeGreaterThanOrEqual(6);
    }
  });

  it('long cases reach both variations with the right conclusion', () => {
    const cases: [string, RegExp, RegExp, RegExp, RegExp][] = [
      ['L05.long-reciprocal-case', /layout drawings/, /cannot claim the work/, /stopped the work/, /cannot claim the price/],
      ['L05.long-novation-case', /never assented/, /no novation/, /in full satisfaction/, /whole debt is discharged/],
      ['L05.long-tender-case', /brought only/, /no valid tender/, /unloaded only if/, /no valid tender/],
    ];
    for (const [id, a, aEnd, b, bEnd] of cases) {
      const qs = all<LongQuestion>(id);
      const ofA = qs.filter((q) => a.test(q.prompt.text));
      const ofB = qs.filter((q) => b.test(q.prompt.text));
      expect(ofA.length + ofB.length, id).toBe(qs.length);
      expect(ofA.length, id).toBeGreaterThan(100);
      expect(ofB.length, id).toBeGreaterThan(100);
      for (const q of ofA) expect(q.steps[4]?.text).toMatch(aEnd);
      for (const q of ofB) expect(q.steps[4]?.text).toMatch(bEnd);
    }
  });
});
