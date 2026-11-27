/**
 * Examiner's probe for L16. Every answer is worked again from the printed prompt, over seeds beyond the
 * report (1000 to 1400), with the expected results written here from the Act and not read from the
 * generators. Every scenario of every bank must be met, so no branch goes unexamined.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/L/L16';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no template ${id}`);
  return t;
};
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const amount = (s: string) => Number(s.replace(/\D/g, ''));
const rupeesIn = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => amount(m[1] ?? ''));
const inr = (n: number) => `₹ ${new Intl.NumberFormat('en-IN').format(n)}`;
const texts = (q: McqQuestion) => q.options.map((o) => o.text);

/** Facts that identify a scenario, and what the answer must then say. */
type Row = [RegExp, RegExp];

const MCQ: Record<string, Row[]> = {
  'L16.mcq-mutual-rights': [
    [/claims a salary/, /gets no salary/],
    [/interest on capital at 10%/, /no interest this year/],
    [/packing material/, /^The majority decides/],
    [/run a hotel/, /^The change cannot be made/],
    [/see and copy its books/, /has the right to have access/],
    [/wilfully leaves/, /must indemnify the firm/],
    [/A flood threatens/, /^The firm must indemnify/],
  ],
  'L16.mcq-firm-property': [
    [/sale deed is taken/, /^Yes: property acquired with the firm’s money/],
    [/brings a shop into the stock/, /^Yes: property originally brought/],
    [/strong name among customers/, /^Yes: .*goodwill/],
    [/lets .* use it without rent/, /^No: the partners agreed/],
  ],
  'L16.mcq-personal-profit': [
    [/takes a commission/, /^Yes: a profit from a transaction/],
    [/delivery van at weekends/, /^Yes: a profit from the use/],
    [/secretly runs another shop/, /^Yes: all the profits/],
    [/teaches music/, /^No: the work does not compete/],
    [/expressly allows/, /^No: Section 16 applies subject to contract/],
  ],
  'L16.mcq-implied-authority': [
    [/buys stock worth/, /^Yes: buying stock/],
    [/sells stock worth/, /^Yes: selling stock/],
    [/borrows .* to pay the firm’s suppliers/, /^Yes: borrowing for the business/],
    [/engages a lawyer/, /^Yes: engaging a lawyer/],
    [/to arbitration/, /^No: .*arbitration/],
    [/opens a banking account/, /^No: .*banking account/],
    [/gives up part of the claim/, /^No: .*compromising/],
    [/withdraws the suit/, /^No: .*withdrawing/],
    [/admits the firm’s liability/, /^No: .*admitting a liability/],
    [/buy a plot of land/, /^No: .*acquiring immovable/],
    [/sell the firm’s godown/, /^No: .*transferring immovable/],
    [/become a partner with .* in a new venture/, /^No: .*entering into partnership/],
  ],
  'L16.mcq-firm-bound': [
    [/knows nothing of the restriction and knows/, /^Yes: a private restriction/],
    [/has been told of the restriction/, /^No: .*knew of the restriction/],
    [/does not know or believe/, /^No: .*did not know or believe/],
    [/Fire breaks out/, /^Yes: in an emergency/],
    [/in .*’s own name to buy/, /^No: an act binds the firm only if/],
    [/for and on behalf of/, /^Yes: the words used/],
  ],
  'L16.mcq-liability-acts': [
    [/took no part in the purchase/, /is liable, jointly with the other partners and also severally/],
    [/In the ordinary course of business, .* writes/, /^The statement is evidence against the firm/],
    [/written notice of a defect/, /^Notice to .* operates as notice to the firm/],
    [/together plan a fraud/, /^The firm is not taken to have notice/],
  ],
  'L16.mcq-wrongful-act': [
    [/drives the firm’s van/, /^The firm is liable to the same extent/],
    [/family holiday/, /^Only .* is liable: the act was neither/],
    [/usually collects dues/, /^The firm must make good the loss, as .* apparent authority/],
    [/stores goods for customers/, /^The firm must make good the loss, as the goods/],
    [/privately hands/, /^Only .* is liable: .* not acting within apparent authority/],
  ],
  'L16.mcq-holding-out': [
    [/"I am a partner in/, /^Yes: .* represented being a partner/],
    [/In the presence of/, /^Yes: .* knowingly permitted/],
    [/letterhead/, /^Yes: it does not matter/],
    [/at a wedding/, /^No: .* did not give credit on the faith/],
    [/Without .*’s knowledge/, /^No: .* neither made the representation/],
    [/& Co\. goes on/, /^No: use of the old firm name/],
  ],
  'L16.mcq-minor-position': [
    [/, the third partner, refuses/, /cannot be admitted: the consent of all/],
    [/a full partner with the same rights/, /cannot be a partner, but may be admitted/],
    [/asks to see and copy its accounts/, /may have access to and inspect and copy/],
    [/owns a house/, /can reach .*’s share in the firm, but not .* personally/],
    [/wants to sue the partners/, /cannot sue for an account or share except when severing/],
  ],
  'L16.mcq-incoming-outgoing': [
    [/want to bring .* into .* as a partner/, /cannot be introduced: the consent of all/],
    [/joins .* as a partner on 1 April/, /is not liable for an act of the firm done before/],
    [/no public notice of the retirement is given/, /is liable to .*, because no public notice/],
    [/has never heard of/, /is not liable to .*, who did not know/],
    [/will look only to the reconstituted firm/, /is discharged, by an agreement/],
    [/not dissolved by the death/, /estate is not liable for an act of the firm done after the death/],
    [/partnership at will/, /may retire by the written notice/],
  ],
  'L16.mcq-share-transfer': [
    [/demands a say/, /may not interfere .* entitled only to .* share of the profits/],
    [/mortgages/, /may neither require accounts nor inspect the books/],
    [/Two years later .* retires/, /may claim from the remaining partners the share of the assets/],
    [/tells the other partners that/, /takes the interest but is not a partner/],
  ],
  'L16.mcq-expulsion': [
    [/gives no power to expel/, /^No: there is no power of expulsion/],
    [/refuses to sell/, /^No: the power was not exercised in good faith/],
    [/hear a rumour/, /^No: an expulsion without notice or a hearing/],
    [/An audit shows/, /^Yes: a power in the contract was exercised/],
  ],
  'L16.mcq-competing-business': [
    [/advertises it in the local paper/, /^Yes: an outgoing partner may carry on a competing business/],
    [/under the name/, /^No: an outgoing partner may not use the firm name/],
    [/moved to a new address/, /^No: an outgoing partner may not represent/],
    [/asking them to shift their custom/, /^No: an outgoing partner may not solicit/],
    [/within the same district for two years/, /^No: the agreement is valid/],
    [/anywhere in India/, /^Yes: a restraint for all time/],
  ],
};

const TF: Record<string, [RegExp, boolean][]> = {
  'L16.tf-mutual-duties': [
    [/greatest common advantage/, true],
    [/render true accounts/, true],
    [/must indemnify the firm/, true],
    [/implied by their course of dealing/, true],
    [/may validly agree/, true],
    [/cannot be varied/, false],
    [/void as a restraint of trade/, false],
    [/only if .* works in the business/, false],
    [/shared equally by all the partners, with no claim/, false],
    [/no duty of diligence/, false],
  ],
  'L16.tf-property-profits': [
    [/exclusively for the purposes of the business/, true],
    [/goodwill/, true],
    [/trading on the name/, true],
    [/private trips as of right/, false],
    [/always belongs to/, false],
    [/need pay the firm nothing/, false],
  ],
  'L16.tf-implied-authority': [
    [/is an agent of the firm/, true],
    [/extend or restrict/, true],
    [/A usage or custom of trade can give/, true],
    [/In an emergency/, true],
    [/open a banking account/, false],
    [/binds every person/, false],
    [/sell the shop building/, false],
    [/enter into a partnership/, false],
  ],
  'L16.tf-liability': [
    [/recover the whole of a debt/, true],
    [/is liable for a loss caused to/, true],
    [/is evidence against the firm/, true],
    [/one-fourth/, false],
    [/did not know of it/, false],
    [/only to the assets of the firm/, false],
  ],
  'L16.tf-holding-out': [
    [/by conduct alone/, true],
    [/claim to be one/, true],
    [/knowingly let/, true],
    [/to every creditor/, false],
    [/& Co\. carries on/, false],
    [/a real partner/, false],
  ],
  'L16.tf-minor': [
    [/gives no public notice within the six months allowed/, true],
    [/personally liable to third parties for all acts/, true],
    [/share is not liable for acts of the firm done after/, true],
    [/must prove it/, true],
    [/personally liable only for acts/, false],
    [/cannot be touched/, false],
    [/at any time, however long/, false],
    [/says nothing within six months/, false],
  ],
  'L16.tf-outgoing': [
    [/may be given by/, true],
    [/adjudicated an insolvent/, true],
    [/continuing guarantee/, true],
    [/implied by a course of dealing/, true],
    [/When .* joins .* as a partner, the mutual rights/, true],
    [/fixed term of three years/, true],
    [/becomes liable for all acts of the firm done before joining/, false],
    [/can never be liable/, false],
    [/ends .* liability for debts incurred before/, false],
    [/takes up another/, false],
    [/becomes a partner in place of/, false],
    [/majority of the partners of .* may bring in/, false],
  ],
  'L16.tf-expulsion': [
    [/only in the exercise, in good faith/, true],
    [/gives no power of expulsion/, true],
    [/stays liable to third parties/, true],
    [/whenever they think fit/, false],
    [/good faith is not needed/, false],
    [/no public notice is needed/, false],
  ],
  'L16.tf-competing': [
    [/may carry on a business competing/, true],
    [/for a specified period/, true],
    [/may choose interest at 6%/, true],
    [/may never carry on/, false],
    [/may write to its old customers/, false],
    [/has no claim on the later profits/, false],
  ],
};

const LONG: Record<string, [RegExp, RegExp, RegExp][]> = {
  'L16.long-case-authority': [
    [/neither will buy goods above/, /^Conclusion: The firm is liable/, /would then not be bound/],
    [/buy a shop building/, /^Conclusion: The firm is not bound/, /would then be bound/],
    [/opens a banking account/, /had no implied authority/, /would then have authority/],
  ],
  'L16.long-case-minor': [
    [/eight months ago/, /is personally liable to/, /would then not be personally liable/],
    [/while remaining with the firm/, /cannot sue the partners/, /could then sue/],
  ],
  'L16.long-case-expulsion': [
    [/deed is silent/, /not valid: it is null and void/, /would then be valid/],
    [/divide .*’s profit share/, /not valid: it is null and void/, /would then be valid/],
  ],
};

/** Facts, then the opening of the right answers to parts (a) and (b), then what part (c) must say. */
const SET: Record<string, [RegExp, RegExp, RegExp, (statement: string) => boolean][]> = {
  'L16.set-case-authority': [
    [/no partner may place an order/, /^Yes: buying stock/, /^Yes: .* did not know of the limit/, (s) => !/^Even if/.test(s)],
    [/buy a plot of land/, /^No: implied authority does not cover acquiring/, /^No: the act is outside implied authority/, (s) => !/^Even if/.test(s)],
    [/in full settlement of the claim\. When they learn of it, .* refuse/, /^No: implied authority does not cover compromising/, /^Yes: the settlement was outside/, (s) => !/^Even if/.test(s)],
  ],
  'L16.set-case-minor': [
    [/gave no public notice in the next six months/, /^Yes: .* became a partner/, /^Yes: a person who becomes a partner/, (s) => !/^Even if/.test(s)],
    [/Five months after attaining majority/, /^No: .* gave public notice within six months/, /^No: the share is not liable/, (s) => !/held .* personally liable/.test(s)],
  ],
  'L16.set-case-expulsion': [
    [/gives no power to expel/, /^A power of expulsion in the contract/, /^Yes: the expulsion is null and void/, (s) => !/^Even if/.test(s)],
    [/want .*’s share for/, /^Exercise of the power in good faith/, /^Yes: the expulsion is null and void/, (s) => !/^Even if/.test(s)],
  ],
};

const statementOf = (q: Question) => (q.prompt.text.split('\n\n').at(-1) ?? '').replace(/^\(c\) /, '');

function rowFor<R extends unknown[]>(id: string, text: string, rows: R[]): R {
  const hits = rows.filter((r) => (r[0] as RegExp).test(text));
  expect(hits, `${id}: ${text}`).toHaveLength(1);
  return hits[0] as R;
}

describe('L16 examiner probe, seeds 1000 to 1400', () => {
  it.each(Object.keys(MCQ))('%s: every scenario is met and has the right answer', (id) => {
    const rows = MCQ[id] ?? [];
    const met = new Set<RegExp>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId(id), seed).question as McqQuestion;
      const row = rowFor(id, q.prompt.text, rows);
      met.add(row[0]);
      expect(answerOf(q), `${id} seed ${seed}`).toMatch(row[1]);
      expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
      expect(q.errors.every((e) => q.options.some((o) => o.id === e.value) && e.why.length > 10 && e.mistake.length > 5)).toBe(true);
    }
    expect(met.size, id).toBe(rows.length);
  });

  it.each(Object.keys(TF))('%s: every statement is met and has the right verdict', (id) => {
    const rows = TF[id] ?? [];
    const met = new Set<RegExp>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId(id), seed).question as TfQuestion;
      const statement = statementOf(q);
      const row = rowFor(id, statement, rows);
      met.add(row[0]);
      expect(q.answer, `${id}: ${statement}`).toBe(row[1]);
      expect(q.explanation.startsWith(q.answer ? 'True.' : 'False.')).toBe(true);
    }
    expect(met.size, id).toBe(rows.length);
  });

  it.each(Object.keys(LONG))('%s: every case is met and concludes correctly', (id) => {
    const rows = LONG[id] ?? [];
    const met = new Set<RegExp>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId(id), seed).question as LongQuestion;
      const row = rowFor(id, q.prompt.text, rows);
      met.add(row[0]);
      expect(q.steps[2]?.text).toMatch(row[1]);
      expect(q.steps[4]?.text).toMatch(row[2]);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
    }
    expect(met.size, id).toBe(rows.length);
  });

  it.each(Object.keys(SET))('%s: every case and both forms of the variation are met', (id) => {
    const rows = SET[id] ?? [];
    const met = new Set<RegExp>();
    const verdicts = new Set<string>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId(id), seed).question as SetQuestion;
      const row = rowFor(id, q.prompt.text, rows);
      met.add(row[0]);
      const [a, b, c] = q.items as [McqQuestion, McqQuestion, TfQuestion];
      expect(answerOf(a)).toMatch(row[1]);
      expect(answerOf(b)).toMatch(row[2]);
      expect(c.answer, statementOf(c)).toBe(row[3](statementOf(c)));
      verdicts.add(`${String(row[0])}:${String(c.answer)}`);
    }
    expect(met.size, id).toBe(rows.length);
    expect(verdicts.size, id).toBe(rows.length * 2);
  });

  it('profit share: each option is the exact named slip, reworked from the printed figures', () => {
    for (const seed of SEEDS) {
      const q = buildQuestion(byId('L16.mcq-profit-share'), seed).question as McqQuestion;
      const [c1, c2, c3, profit, salary] = rupeesIn(q.prompt.text) as [number, number, number, number, number];
      expect(answerOf(q)).toBe(inr(profit / 3));
      const allowed = [inr(profit / 3), inr((profit * c1) / (c1 + c2 + c3)), inr((profit - salary) / 3 + salary), inr(profit / 2), inr((profit - salary) / 3)];
      expect(new Set(texts(q)).size).toBe(4);
      for (const t of texts(q)) expect(allowed).toContain(t);
      expect(texts(q)).toContain(inr((profit * c1) / (c1 + c2 + c3)));
      const after = q.errors.find((e) => e.mistake === 'Took the salary off the profit and gave only a third of the rest.');
      if (after !== undefined) expect(q.options.find((o) => o.id === after.value)?.text).toBe(inr((profit - salary) / 3));
    }
  });

  it('advance: each option is the exact named slip, reworked from the printed figures', () => {
    const WORD: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, eight: 8, nine: 9, ten: 10 };
    const months = new Set<number>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId('L16.mcq-advance-interest'), seed).question as McqQuestion;
      const [capital, advance] = rupeesIn(q.prompt.text) as [number, number];
      const n = WORD[/after (\w+) months/.exec(q.prompt.text)?.[1] ?? ''] ?? 0;
      months.add(n);
      expect(answerOf(q)).toBe(inr((advance * 6 * n) / 1200));
      expect(texts(q).sort()).toEqual([inr((advance * 6 * n) / 1200), inr((advance * 6) / 100), inr(((capital + advance) * 6 * n) / 1200), 'Nothing, because the firm has made a loss.'].sort());
    }
    expect(months.size).toBe(7);
  });

  it('joint and several: the whole unpaid debt, with the exact slips for one-sixth, one-third, five-sixths and the debt before the payment', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId('L16.mcq-joint-several'), seed).question as McqQuestion;
      const [debt, paid = 0] = rupeesIn(q.prompt.text) as [number, number?];
      branches.add(paid === 0 ? 'none' : 'paid');
      if (paid === 0) expect(q.prompt.text).toMatch(/has no assets left/);
      else expect(q.prompt.text).toMatch(/sold and ₹ [\d,]+ paid to \w+; nothing else is left/);
      const owed = debt - paid;
      expect(owed).toBeGreaterThan(0);
      expect(answerOf(q)).toBe(inr(owed));
      const allowed = [inr(owed), inr(owed / 6), inr(owed / 3), inr((owed * 5) / 6), ...(paid > 0 ? [inr(debt)] : [])];
      expect(new Set(texts(q)).size).toBe(4);
      for (const t of texts(q)) expect(allowed).toContain(t);
      expect(texts(q)).toContain(inr(owed / 6));
      const before = q.errors.find((e) => e.mistake === 'Ignored the amount already paid out of the firm’s assets.');
      if (before !== undefined) expect(q.options.find((o) => o.id === before.value)?.text).toBe(inr(debt));
    }
    expect(branches).toEqual(new Set(['none', 'paid']));
  });

  it('notice date: six months from the later date, with the earlier date, three months and a year as the slips', () => {
    const dated = (s: string) => new Date(`${s} UTC`);
    const on = (d: Date, months: number) => {
      const e = new Date(d);
      e.setUTCMonth(e.getUTCMonth() + months);
      return `${e.getUTCDate()} ${e.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} ${e.getUTCFullYear()}`;
    };
    const orders = new Set<boolean>();
    for (const seed of SEEDS) {
      const q = buildQuestion(byId('L16.mcq-notice-date'), seed).question as McqQuestion;
      const [one, two] = [...q.prompt.text.matchAll(/\b(\d{1,2} [A-Z][a-z]+ \d{4})\b/g)].map((m) => dated(m[1] ?? '')) as [Date, Date];
      const [earlier, later] = one < two ? [one, two] : [two, one];
      orders.add(one < two && /majority on .* first learned/.test(q.prompt.text));
      expect(answerOf(q), `seed ${seed}`).toBe(on(later, 6));
      expect(texts(q).sort()).toEqual([on(later, 6), on(earlier, 6), on(later, 3), on(later, 12)].sort());
      expect(q.conventions.join(' ')).toMatch(/same date of the sixth month .* within the period/);
    }
    expect(orders.size).toBe(2);
  });

  it('every minor true/false statement says the person was admitted as a minor', () => {
    for (const seed of SEEDS) {
      const q = buildQuestion(byId('L16.tf-minor'), seed).question;
      expect(statementOf(q)).toMatch(/minor|admission to the benefits/);
    }
  });

  it('expulsion facts name all the partners, so that a majority can be seen', () => {
    for (const seed of SEEDS) {
      const q = buildQuestion(byId('L16.mcq-expulsion'), seed).question;
      expect(q.prompt.text).toMatch(/whose partners are \S+, \S+ and \S+,/);
    }
  });
});

describe('L16 probe: the answer’s place among the options (seeds 1000 to 1300)', () => {
  const inside = (id: string) => {
    let n = 0;
    for (let seed = 1000; seed <= 1300; seed++) {
      const q = buildQuestion(byId(id), seed).question as McqQuestion;
      const vals = texts(q).map(amount);
      const a = amount(answerOf(q));
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) n++;
    }
    return n / 301;
  };

  it('mcq-profit-share: the answer is neither the smallest nor the largest share on at least a quarter of seeds', () => {
    expect(inside('L16.mcq-profit-share')).toBeGreaterThanOrEqual(0.25);
  });

  it('mcq-joint-several: the answer is neither the smallest nor the largest amount on at least a quarter of seeds', () => {
    expect(inside('L16.mcq-joint-several')).toBeGreaterThanOrEqual(0.25);
  });
});

describe('L16 examiner (fix-place-al): place of the answer, seeds 2000 to 2600', () => {
  const place = (id: string) => {
    const p = { min: 0, max: 0, inside: 0 };
    for (let seed = 2000; seed <= 2600; seed++) {
      const q = buildQuestion(byId(id), seed).question as McqQuestion;
      expect(new Set(texts(q)).size).toBe(4);
      const vals = texts(q).map(amount);
      const a = amount(answerOf(q));
      if (a === Math.min(...vals)) p.min++;
      else if (a === Math.max(...vals)) p.max++;
      else p.inside++;
    }
    return p;
  };

  it('mcq-profit-share: the salary-off slip is exact from the prompt and the answer sits inside on a fair share', () => {
    for (let seed = 2000; seed <= 2600; seed++) {
      const q = buildQuestion(byId('L16.mcq-profit-share'), seed).question as McqQuestion;
      const [, , , profit, salary] = rupeesIn(q.prompt.text) as [number, number, number, number, number];
      expect(Number.isInteger((profit - salary) / 3)).toBe(true);
      const e = q.errors.find((x) => x.mistake === 'Took the salary off the profit and gave only a third of the rest.');
      if (e !== undefined) expect(q.options.find((o) => o.id === e.value)?.text).toBe(inr((profit - salary) / 3));
    }
    const p = place('L16.mcq-profit-share');
    expect(p.max).toBe(0);
    expect(p.inside / 601).toBeGreaterThanOrEqual(0.5);
  });

  it('mcq-joint-several: the unpaid balance is the one answer; inside on a fair share once something has been paid', () => {
    let paidSeeds = 0;
    let paidInside = 0;
    for (let seed = 2000; seed <= 2600; seed++) {
      const q = buildQuestion(byId('L16.mcq-joint-several'), seed).question as McqQuestion;
      const [debt, paid = 0] = rupeesIn(q.prompt.text) as [number, number?];
      expect(answerOf(q)).toBe(inr(debt - paid));
      if (paid > 0) {
        expect(paid % (debt / 10)).toBe(0);
        expect(paid / debt).toBeGreaterThanOrEqual(0.1);
        expect(paid / debt).toBeLessThanOrEqual(0.4);
        paidSeeds++;
        const vals = texts(q).map(amount);
        const a = amount(answerOf(q));
        if (a !== Math.min(...vals) && a !== Math.max(...vals)) paidInside++;
      }
    }
    const p = place('L16.mcq-joint-several');
    expect(paidSeeds / 601).toBeGreaterThan(0.5);
    expect(paidInside / paidSeeds).toBeGreaterThanOrEqual(0.6);
    expect(p.min).toBe(0);
    expect(p.inside / 601).toBeGreaterThanOrEqual(0.4);
  });
});
