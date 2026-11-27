/**
 * Examiner's probe for A24. Every figure is read back from the printed question for seeds beyond the
 * report (1000 to 1300), every branch of each template is forced to appear, and each wrong answer is
 * recomputed as its named slip. The percentages are written here as literals on purpose: the probe
 * checks the app against rule 18(7) as read at the source, not against itself.
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A24.pack';
import type { EntryLine, EntryQuestion, FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/A/A24';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const DRR = 0.1;
const INV = 0.15;

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const each = <Q extends Question>(id: string): Q[] => SEEDS.map((s) => buildQuestion(byId(id), s).question as Q);
const cell = (q: Question, label: string) => q.prompt.tables?.[0]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1] ?? '';
const num = (q: Question, label: string) => Number(cell(q, label).replace(/[^\d.]/g, ''));
const values = (q: NumericQuestion) => q.errors.map((e) => e.value);
const slip = (q: NumericQuestion, mistake: string) => q.errors.find((e) => e.mistake === mistake)?.value;
const treatment = (words: string) => {
  if (words.startsWith('An unlisted company, not a bank')) return { drr: true, inv: true };
  if (words.startsWith('A listed') && words.endsWith('public issue')) return { drr: false, inv: true };
  if (/^(An All India|A banking company)/.test(words)) return { drr: false, inv: false };
  if (/^An unlisted (NBFC|housing).*privately placed$/.test(words)) return { drr: false, inv: false };
  throw new Error(`class not in the rule table: ${words}`);
};

describe('A24 probe: figures recomputed from the printed question', () => {
  it('num-drr-required', () => {
    for (const q of each<NumericQuestion>('A24.num-drr-required')) {
      const n = Number(/ has ([\d,]+) \d+% debentures/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const r = Number(/ (\d+)% debentures/.exec(q.prompt.text)?.[1]);
      const p = Number(/premium of (\d+)%/.exec(q.prompt.text)?.[1]);
      const a = n * 100;
      expect(q.answer).toBeCloseTo(a * DRR);
      expect(slip(q, 'Used the investment percentage.')).toBeCloseTo(a * INV);
      expect(slip(q, 'Took the reserve on the redemption amount.')).toBeCloseTo(a * (1 + p / 100) * DRR);
      expect(slip(q, 'Used the interest rate on the debentures.')).toBeCloseTo((a * r) / 100);
    }
  });

  it('num-drr-class covers all eight classes and fits the name to a financial class', () => {
    const seen = new Set<string>();
    for (const q of each<NumericQuestion>('A24.num-drr-class')) {
      const w = cell(q, 'Class of company');
      seen.add(w);
      const n = Number(/ has ([\d,]+) \d+% debentures/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      expect(q.answer).toBeCloseTo(treatment(w).drr ? n * 100 * DRR : 0);
      expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
      if (/banking company/.test(w)) expect(q.prompt.text).toMatch(/Bank Ltd\./);
      if (/NBFC registered/.test(w)) expect(q.prompt.text).toMatch(/(Finance|Capital) Ltd\./);
      if (/housing finance company registered/.test(w)) expect(q.prompt.text).toMatch(/Finance Ltd\./);
      if (/All India/.test(w)) expect(q.prompt.text).toMatch(/Finance Institution/);
    }
    expect(seen.size).toBe(8);
  });

  it('num-drr-topup, num-general-reserve, num-drr-partly-convertible', () => {
    for (const q of each<NumericQuestion>('A24.num-drr-topup')) {
      const need = num(q, 'Debentures outstanding') * DRR;
      const bal = num(q, 'Debenture Redemption Reserve balance');
      expect(bal).toBeGreaterThan(0);
      expect(bal).toBeLessThan(need);
      expect(q.answer).toBeCloseTo(need - bal);
      expect(slip(q, 'Used the investment percentage for the requirement.')).toBeCloseTo(num(q, 'Debentures outstanding') * INV - bal);
    }
    for (const q of each<NumericQuestion>('A24.num-general-reserve')) {
      expect(q.answer).toBeCloseTo(num(q, 'Debentures redeemed') * DRR);
      expect(slip(q, 'Transferred only the balance before the top-up.')).toBe(num(q, 'Debenture Redemption Reserve balance'));
    }
    const shares = new Set<number>();
    for (const q of each<NumericQuestion>('A24.num-drr-partly-convertible')) {
      const c = num(q, 'Convertible portion');
      shares.add(c);
      const a = num(q, 'Debentures outstanding');
      expect(q.answer).toBeCloseTo(a * (1 - c / 100) * DRR);
      expect(slip(q, 'Took the reserve on the whole issue.')).toBeCloseTo(a * DRR);
    }
    expect([...shares].sort((x, y) => x - y)).toEqual([20, 25, 30, 40]);
  });

  it('num-investment: only classes that invest, with 30 April in the year the coming 31 March closes', () => {
    const seen = new Set<string>();
    for (const q of each<NumericQuestion>('A24.num-investment')) {
      const w = cell(q, 'Class of company');
      seen.add(w);
      expect(treatment(w).inv).toBe(true);
      const y = Number(/30 April (\d{4})/.exec(q.prompt.text)?.[1]);
      expect(cell(q, 'Financial year starts')).toBe(`1 April ${y}`);
      const m = q.prompt.tables?.[0]?.rows.find((r) => (r[0] ?? '').startsWith('Debentures maturing'));
      expect(m?.[0]).toBe(`Debentures maturing in the year ending 31 March ${y + 1}`);
      expect(q.answer).toBeCloseTo(num(q, 'Debentures maturing') * INV);
      expect(slip(q, 'Took the percentage on all debentures outstanding.')).toBeCloseTo(num(q, 'Debentures outstanding') * INV);
    }
    expect(seen.size).toBe(4);
  });

  it('num-cash-lump-sum, num-bank-after-redemption', () => {
    const months = new Set<number>();
    for (const q of each<NumericQuestion>('A24.num-cash-lump-sum')) {
      const a = num(q, 'Debentures redeemed');
      const m = num(q, 'Months of accrued');
      months.add(m);
      const prem = (a * num(q, 'Premium')) / 100;
      const int = (a * num(q, 'Debenture rate') * m) / 1200;
      expect(q.answer).toBeCloseTo(a + prem + int);
      expect(q.prompt.text).toContain({ 3: '30 June', 6: '30 September', 9: '31 December' }[m]);
      expect(q.conventions.join(' ')).toContain('Tax deducted at source');
    }
    expect(months.size).toBe(3);
    for (const q of each<NumericQuestion>('A24.num-bank-after-redemption')) {
      const a = num(q, 'Debentures redeemed');
      const inv = num(q, 'Investment held');
      const pay = a * (1 + num(q, 'Premium') / 100);
      expect(q.answer).toBeCloseTo(num(q, 'Bank balance') + inv * (1 + num(q, 'Interest rate') / 100) - pay);
      expect(q.answer).toBeGreaterThan(0);
      expect(inv).toBeCloseTo(a * INV);
    }
  });

  it('num-instalment-drr keeps two or more unpaid; num-instalment-interest splits the year', () => {
    const shapes = new Set<string>();
    for (const q of each<NumericQuestion>('A24.num-instalment-drr')) {
      const k = num(q, 'Number of equal');
      const j = num(q, 'Instalments paid');
      shapes.add(`${k}/${j}`);
      expect(k - j).toBeGreaterThanOrEqual(2);
      expect(q.answer).toBeCloseTo(num(q, 'Debentures issued') * (1 - j / k) * DRR);
    }
    expect([...shapes].sort()).toEqual(['4/1', '4/2', '5/1', '5/2', '5/3']);
    for (const q of each<NumericQuestion>('A24.num-instalment-interest')) {
      const open = num(q, 'Debentures on');
      const inst = num(q, 'Instalment repaid');
      const r = num(q, 'Debenture rate');
      const m = num(q, 'Months before');
      expect(q.answer).toBeCloseTo((open * r * m) / 1200 + ((open - inst) * r * (12 - m)) / 1200);
      expect(open).toBeGreaterThan(inst);
    }
  });

  it('conversion: shares, ratio, premium and cash', () => {
    for (const q of each<NumericQuestion>('A24.num-conversion-shares')) {
      const value = num(q, 'Debentures converted') * (100 + num(q, 'Premium'));
      expect(q.answer).toBe(value / num(q, 'Issue price'));
      expect(Number.isInteger(q.answer)).toBe(true);
    }
    for (const q of each<NumericQuestion>('A24.num-conversion-ratio')) {
      const [a, b] = q.display.split(':').map(Number) as [number, number];
      expect(a * num(q, 'Issue price')).toBe(b * (100 + num(q, 'Premium')));
      expect(q.errors.some((e) => e.key === true)).toBe(true);
    }
    const prices = new Set<number>();
    for (const q of each<NumericQuestion>('A24.num-conversion-premium')) {
      const s = num(q, 'Issue price');
      prices.add(s);
      expect(q.answer).toBeCloseTo(((num(q, 'Debentures converted') * 100) / s) * (s - 10));
      expect(values(q)).not.toContain(q.answer);
    }
    // A share at 20 makes capital and premium equal, so that price is rejected rather than served with a tie.
    expect([...prices].sort((x, y) => x - y)).toEqual([25, 40, 50]);
    for (const q of each<NumericQuestion>('A24.num-conversion-cash')) {
      const total = num(q, 'Debentures outstanding');
      const opted = num(q, 'Debentures held');
      const c = num(q, 'Share of a holding');
      const rv = 100 + num(q, 'Premium');
      const conv = (opted * c) / 100;
      expect(Number.isInteger(conv)).toBe(true);
      expect(q.answer).toBeCloseTo((total - conv) * rv);
      expect(slip(q, 'Counted only those taking the option.')).toBeCloseTo((opted - conv) * rv);
      expect(q.errors.length).toBe(4);
    }
  });

  it('no numeric question has a slip that ties with the answer or another slip', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const q of each<NumericQuestion>(t.id)) {
        const v = values(q);
        expect(new Set(v).size, t.id).toBe(v.length);
        expect(v, t.id).not.toContain(q.answer);
        expect(v.length, t.id).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('A24 probe: entries, formats and sets', () => {
  const total = (ls: EntryLine[], side: 'dr' | 'cr') => ls.filter((l) => l.side === side).reduce((s, l) => s + l.amount, 0);

  it('every wrong entry balances and uses accounts on offer', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (const q of each<EntryQuestion>(t.id)) {
        expect(total(q.answer, 'dr'), t.id).toBe(total(q.answer, 'cr'));
        for (const e of q.errors) {
          expect(total(e.value, 'dr'), `${t.id}: ${e.mistake}`).toBe(total(e.value, 'cr'));
          for (const l of e.value) expect(q.accounts, `${t.id}: ${e.mistake}`).toContain(l.account);
          expect(e.value.map((l) => `${l.account}${l.side}${l.amount}`).sort()).not.toEqual(q.answer.map((l) => `${l.account}${l.side}${l.amount}`).sort());
        }
      }
    }
  });

  it('entry-conversion credits face value to capital and the excess to premium', () => {
    for (const q of each<EntryQuestion>('A24.entry-conversion')) {
      const value = num(q, 'Debentures converted') * (100 + num(q, 'Premium'));
      const shares = value / num(q, 'Issue price');
      const of = (a: string) => q.answer.find((l) => l.account === a)?.amount;
      expect(of('Debentureholders A/c')).toBe(value);
      expect(of('Equity Share Capital A/c')).toBe(shares * 10);
      expect(of('Securities Premium A/c')).toBe(value - shares * 10);
    }
  });

  it('format-drr-account closes the account on the full requirement', () => {
    for (const q of each<FormatQuestion>('A24.format-drr-account')) {
      const need = num(q, 'Debentures redeemed') * DRR;
      const bal = num(q, 'Debenture Redemption Reserve balance');
      const row = (l: string) => q.answer.find((r) => r.label === l)?.cells;
      expect(row('To General Reserve A/c')?.[0]).toBeCloseTo(need);
      expect(row('By Profit and Loss A/c')?.[1]).toBeCloseTo(need - bal);
      expect(row('By Balance b/d')?.[1]).toBe(bal);
    }
  });

  it('set-redemption-schedule: every length of schedule, all five parts', () => {
    const lengths = new Set<number>();
    for (const q of each<SetQuestion>('A24.set-redemption-schedule')) {
      const t = num(q, 'Debentures on');
      const k = num(q, 'Number of equal');
      lengths.add(k);
      const inst = t / k;
      const want = [inst * INV, t * DRR, (t - inst) * (num(q, 'Debenture rate') / 100), t - 2 * inst, 2 * inst * DRR];
      q.items.forEach((it, i) => expect((it as NumericQuestion).answer).toBeCloseTo(want[i] ?? NaN));
      expect(q.marks).toBe(10);
      expect(q.items.reduce((s, it) => s + it.marks, 0)).toBe(10);
      const y = Number(cell(q, 'Financial year starts').slice(-4));
      expect(q.prompt.text).toContain(`the first on 31 March ${y + 1}`);
      expect(q.items[2]?.prompt.text).toContain(`31 March ${y + 2}`);
    }
    expect([...lengths].sort()).toEqual([3, 4, 5]);
  });

  it('set-lump-sum-journal: the five steps from the printed figures', () => {
    for (const q of each<SetQuestion>('A24.set-lump-sum-journal')) {
      const a = num(q, 'Debentures redeemed');
      const need = a * DRR;
      const prem = (a * num(q, 'Premium')) / 100;
      const amounts = q.items.map((it) => total((it as EntryQuestion).answer, 'dr'));
      expect(amounts[0]).toBeCloseTo(need - num(q, 'Debenture Redemption Reserve balance'));
      expect(amounts[1]).toBeCloseTo(num(q, 'Investment held'));
      expect(amounts[2]).toBeCloseTo(a + prem);
      expect(amounts[3]).toBeCloseTo(a + prem);
      expect(amounts[4]).toBeCloseTo(need);
      expect(num(q, 'Investment held')).toBeCloseTo(a * INV);
      expect(q.marks).toBe(10);
    }
  });
});

describe('A24 probe: theory and class rulings', () => {
  it('mcq-class-treatment: four fixed options, right by the rule table, on all eight classes', () => {
    const seen = new Set<string>();
    for (const q of each<McqQuestion>('A24.mcq-class-treatment')) {
      const w = cell(q, 'Class of company');
      seen.add(w);
      const r = treatment(w);
      const want = `${r.drr ? 'Debenture Redemption Reserve required' : 'No Debenture Redemption Reserve'}; ${r.inv ? 'investment or deposit required' : 'no investment or deposit'}`;
      expect(q.options.find((o) => o.id === q.answer)?.text).toBe(want);
      expect(q.options).toHaveLength(4);
      expect(q.errors).toHaveLength(3);
      expect(q.conventions.join(' ')).toContain('rule 18(7)');
    }
    expect(seen.size).toBe(8);
  });

  it('never shows a listed private placement or an unlisted NBFC or housing finance company on a public issue', () => {
    for (const t of templates) {
      for (const seed of SEEDS) {
        const text = JSON.stringify(buildQuestion(t, seed).question.prompt);
        expect(text, t.id).not.toMatch(/A listed [^"]*privately placed/);
        expect(text, t.id).not.toMatch(/An unlisted (NBFC|housing)[^"]*public issue/);
      }
    }
  });

  it('no company outside finance is called a bank, and no template uses a superseded percentage', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 100)) {
        const s = JSON.stringify(buildQuestion(t, seed).question);
        expect(s, t.id).not.toMatch(/(Cables|Rubber|Shipping|Minerals|Sugars|Woollens|Glass|Foods|Ceramics|Bearings) Ltd\., a banking/);
        expect(s, t.id).not.toMatch(/\b25% of (the )?(value of )?(the )?debentures/);
      }
    }
  });

  it('true or false templates: every statement appears and each verdict stands', () => {
    const verdicts: Record<string, boolean> = {
      'carrying voting rights': false,
      'needs a special resolution': true,
      'the Tribunal may order': true,
      'whatever terms suit it': false,
      'out of profits available for payment of dividend': true,
      'to pay a dividend in a poor year': false,
      'also free of the requirement': false,
      'a banking company, needs no': true,
      'on the whole of a partly convertible issue': false,
      'Section 2(72)': true,
      'Under redemption by instalments': false,
      'Under the lump sum method': true,
      'by annual drawing': true,
      'must be kept in the books for good': false,
    };
    const seen = new Set<string>();
    for (const id of ['A24.tf-section-71', 'A24.tf-reserve-rules', 'A24.tf-methods']) {
      for (const q of each<TfQuestion>(id)) {
        const hit = Object.keys(verdicts).find((k) => q.prompt.text.includes(k));
        expect(hit, q.prompt.text).toBeDefined();
        seen.add(hit as string);
        expect(q.answer).toBe(verdicts[hit as string]);
      }
    }
    expect(seen.size).toBe(Object.keys(verdicts).length);
  });

  it('long note and the reserve-after and instalment release questions', () => {
    for (const q of each<LongQuestion>('A24.long-reserve-note')) {
      expect(q.steps.reduce((s, x) => s + x.marks, 0)).toBe(q.marks);
      expect(q.steps.map((s) => s.text).join(' ')).toContain('10%');
      expect(q.steps.map((s) => s.text).join(' ')).toContain('15%');
    }
    for (const q of each<McqQuestion>('A24.mcq-reserve-after')) expect(q.options.find((o) => o.id === q.answer)?.text).toBe('General Reserve');
    for (const q of each<McqQuestion>('A24.mcq-instalment-release')) {
      const t = num(q, 'Debentures before');
      const left = /repays the second of four/.test(q.prompt.text) ? 3 : 4;
      expect(q.prompt.text).toMatch(/repays the (first|second) of four/);
      const pick = Number(q.options.find((o) => o.id === q.answer)?.text.replace(/[^\d]/g, ''));
      expect(pick).toBeCloseTo((t / left) * DRR);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
    }
  });

  it('every convention sentence gives the rule date without saying the 15% began then', () => {
    for (const q of each<NumericQuestion>('A24.num-investment')) {
      const c = q.conventions.join(' ');
      expect(c).toContain('16 August 2019');
      expect(c).not.toContain('in force from');
    }
  });

  it('the pack hand-written figures are right', () => {
    const hw = (n: number) => pack.handwritten.find((q) => q.id === `hw:A24:0${n}`) as NumericQuestion;
    expect(hw(5).answer).toBe((4000 * 105) / 20);
    expect(hw(6).answer).toBe(500000 * INV);
    const check = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []))[0] as NumericQuestion;
    expect(check.answer).toBe(6000000 * DRR - 250000);
    const terms = pack.glossary.map((g) => g.term);
    for (const t of ['NBFC', 'AIFI', 'Financial classes']) expect(terms).toContain(t);
  });
});

describe('A24 probe: the answer’s place among the options (seeds 1000 to 1300)', () => {
  it('mcq-instalment-release: the answer is neither the smallest nor the largest on at least a quarter of seeds; the quarter-of-what-is-left slip is exact', () => {
    let inside = 0;
    let shown = 0;
    const seen = new Set<string>();
    const amount = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
    for (let seed = 1000; seed <= 1300; seed++) {
      const q = buildQuestion(byId('A24.mcq-instalment-release'), seed).question as McqQuestion;
      const vals = q.options.map((o) => amount(o.text));
      const a = amount(q.options.find((o) => o.id === q.answer)?.text);
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) inside++;
      const second = /repays the second of four/.test(q.prompt.text);
      seen.add(second ? 'second' : 'first');
      const e = q.errors.find((x) => x.mistake === 'Took a quarter of the debentures still outstanding as the instalment.');
      if (!second) expect(e).toBeUndefined();
      if (e !== undefined) {
        shown++;
        expect(amount(q.options.find((o) => o.id === e.value)?.text), `seed ${seed}`).toBeCloseTo((num(q, 'Debentures before') / 4) * DRR);
      }
    }
    expect(seen).toEqual(new Set(['first', 'second']));
    expect(inside / 301).toBeGreaterThanOrEqual(0.25);
    expect(shown).toBeGreaterThan(0);
  });
});

describe('A24 examiner (fix-place-al): mcq-instalment-release from the printed question, seeds 2000 to 2600', () => {
  it('first or second of four: the issue, the instalment and every slip follow from the printed figure; one answer only', () => {
    const amount = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
    const place = { min: 0, max: 0, inside: 0 };
    const seen = new Set<string>();
    let n = 0;
    for (let seed = 2000; seed <= 2600; seed++, n++) {
      const q = buildQuestion(byId('A24.mcq-instalment-release'), seed).question as McqQuestion;
      const before = num(q, 'Debentures before');
      expect(q.prompt.text).toMatch(/repays the (first|second) of four equal instalments/);
      const second = /repays the second of four equal instalments/.test(q.prompt.text);
      seen.add(second ? 'second' : 'first');
      // The issue is four equal instalments; before the second, one of them has been repaid.
      const issue = second ? (before * 4) / 3 : before;
      const inst = issue / 4;
      expect(Number.isInteger(inst)).toBe(true);
      const correct = inst * DRR;
      const slips: Record<string, number> = {
        'Gave the reserve still required.': (before - inst) * DRR,
        'Released the whole reserve.': before * DRR,
        'Used the investment percentage.': inst * INV,
        'Took a quarter of the debentures still outstanding as the instalment.': (before / 4) * DRR,
      };
      const a = amount(q.options.find((o) => o.id === q.answer)?.text);
      expect(a, `seed ${seed}`).toBeCloseTo(correct);
      expect(Number.isInteger(a)).toBe(true);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      for (const e of q.errors) {
        expect(slips[e.mistake], `seed ${seed}: ${e.mistake}`).toBeDefined();
        if (!second) expect(e.mistake).not.toMatch(/quarter of the debentures still outstanding/);
        const v = amount(q.options.find((o) => o.id === e.value)?.text);
        expect(v, `seed ${seed}: ${e.mistake}`).toBeCloseTo(slips[e.mistake] ?? NaN);
      }
      const vals = q.options.map((o) => amount(o.text));
      if (a === Math.min(...vals)) place.min++;
      else if (a === Math.max(...vals)) place.max++;
      else place.inside++;
    }
    expect(seen).toEqual(new Set(['first', 'second']));
    expect(place.max).toBe(0);
    expect(place.inside / n).toBeGreaterThanOrEqual(0.4);
  });
});
