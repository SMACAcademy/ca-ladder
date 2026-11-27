/**
 * Examiner probe for A10. Every answer is recomputed from the printed question alone (prompt text and
 * tables), with date arithmetic and bookkeeping rules written here, for seeds 1000 to 1300 of every
 * template. Each test also records the branch every seed took (unit, basis, holiday case, whose books,
 * stage, variant) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type {
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A10';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

// ---------------------------------------------------------------- reading the printed question

const cell = (q: Question, label: string, t = 0) => q.prompt.tables?.[t]?.rows.find((r) => r[0] === label)?.[1];
const num = (s: string | undefined) => Number((/[\d,]+(\.\d+)?/.exec(s ?? '')?.[0] ?? 'NaN').replace(/,/g, ''));
const optText = (q: McqQuestion, id: string | undefined) => q.options.find((o) => o.id === id)?.text;
const answerText = (q: McqQuestion) => optText(q, q.answer);
const errText = (q: McqQuestion, mistake: RegExp) => optText(q, q.errors.find((e) => mistake.test(e.mistake))?.value);

// ---------------------------------------------------------------- dates by hand (days from 1 January 2000)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
type D = { y: number; m: number; d: number };
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y: number, m: number) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] as number;
function ord(x: D): number {
  let n = 0;
  for (let y = 2000; y < x.y; y++) n += leap(y) ? 366 : 365;
  for (let m = 1; m < x.m; m++) n += dim(x.y, m);
  return n + x.d - 1;
}
function unord(n: number): D {
  let y = 2000;
  while (n >= (leap(y) ? 366 : 365)) n -= leap(y++) ? 366 : 365;
  let m = 1;
  while (n >= dim(y, m)) n -= dim(y, m++);
  return { y, m, d: n + 1 };
}
const plus = (x: D, k: number) => unord(ord(x) + k);
const show = (x: D) => `${x.d} ${MONTHS[x.m - 1]} ${x.y}`;
const dayName = (x: D) => DAYS[(ord(x) + 6) % 7] as string; // 1 January 2000 was a Saturday
function parse(s: string | undefined): D {
  const m = /(\d{1,2}) ([A-Z][a-z]+) (\d{4})/.exec(s ?? '');
  if (!m) throw new Error(`no date in ${s}`);
  return { y: Number(m[3]), m: MONTHS.indexOf(m[2] as string) + 1, d: Number(m[1]) };
}
/** n calendar months on; a missing date becomes the last day of the month (s.23). */
function monthsOn(x: D, n: number): D {
  const k = x.m - 1 + n;
  const y = x.y + Math.floor(k / 12);
  const m = (k % 12) + 1;
  return { y, m, d: Math.min(x.d, dim(y, m)) };
}
/** n months on with the missing days carried into the next month (the named slip). */
function monthsOnCarried(x: D, n: number): D {
  const k = x.m - 1 + n;
  return plus({ y: x.y + Math.floor(k / 12), m: (k % 12) + 1, d: 1 }, x.d - 1);
}

// ---------------------------------------------------------------- entries

const L = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount: Math.round(amount) });
const key = (lines: EntryLine[]) => lines.map((l) => `${l.side}|${l.account}|${l.amount}`).sort().join(';');
const A = (name: string | undefined) => `${name} A/c`;
const BR = 'Bills Receivable A/c';
const BP = 'Bills Payable A/c';

function expectEntry(q: EntryQuestion, want: EntryLine[], label: string) {
  expect(key(q.answer), label).toBe(key(want));
  const dr = q.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
  const cr = q.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
  expect(dr, label).toBe(cr);
  const k = q.errors.find((e) => e.key);
  expect(k, label).toBeDefined();
  expect(key(k?.value ?? []), label).not.toBe(key(want));
}

// ---------------------------------------------------------------- tests

describe('A10 examiner probe: due dates', () => {
  it('months, days and after-sight bills: answer and every slip from the printed facts; rules not printed', () => {
    const branches = new Set<string>();
    for (const id of ['A10.mcq-due-date-months', 'A10.mcq-due-date-days', 'A10.mcq-due-date-after-sight']) {
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        const label = `${id} ${seed}`;
        const drawn = parse(cell(q, 'Date of the bill'));
        const accepted = parse(cell(q, 'Date of acceptance'));
        const term = cell(q, 'Term') ?? '';
        const m = /^(\d+) (months?|days?) after (date|sight)$/.exec(term);
        expect(m, label).not.toBeNull();
        const n = Number(m?.[1]);
        const byMonths = (m?.[2] ?? '').startsWith('month');
        const sight = m?.[3] === 'sight';
        branches.add(`${id}:${byMonths ? 'months' : 'days'}:${sight ? 'sight' : 'date'}`);
        const start = sight ? accepted : drawn;
        const other = sight ? drawn : accepted;
        const later = (x: D) => (byMonths ? monthsOn(x, n) : plus(x, n));
        const end = later(start);
        const due = plus(end, 3);
        expect(answerText(q), label).toBe(show(due));
        expect(dayName(due), label).not.toBe('Sunday');
        expect(q.errors.find((e) => e.key)?.mistake, label).toBe('Left out the three days of grace.');
        for (const e of q.errors) {
          const got = optText(q, e.value);
          const want =
            e.mistake === 'Left out the three days of grace.' ? end
            : /^Counted the term from the date of (acceptance|the bill)\.$/.test(e.mistake) ? plus(later(other), 3)
            : /^Counted from the date of .* and left out the days of grace\.$/.test(e.mistake) ? later(other)
            : e.mistake === 'Counted every month as 30 days.' ? plus(start, 30 * n + 3)
            : e.mistake === 'Counted the starting day as the first day of the term.' ? plus(start, n - 1 + 3)
            : /^Read \d+ days as \d+ calendar months?\.$/.test(e.mistake) ? plus(monthsOn(start, n / 30), 3)
            : null;
          expect(want, `${label} ${e.mistake}`).not.toBeNull();
          expect(got, `${label} ${e.mistake}`).toBe(show(want as D));
        }
        // Ruling on open point 2: the rules under test are not printed.
        expect(q.conventions).toEqual(['No public holiday or emergency holiday affects the due date in this question.']);
      }
    }
    expect([...branches].sort()).toEqual([
      'A10.mcq-due-date-after-sight:days:sight',
      'A10.mcq-due-date-after-sight:months:sight',
      'A10.mcq-due-date-days:days:date',
      'A10.mcq-due-date-months:months:date',
    ]);
  });

  it('month-end bills end on the last day of a short month, then three days of grace', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A10.mcq-due-date-month-end', seed);
      const label = `month-end ${seed}`;
      const drawn = parse(cell(q, 'Date of the bill'));
      const n = num(cell(q, 'Term'));
      const end = monthsOn(drawn, n);
      expect(end.d, label).toBeLessThan(drawn.d);
      branches.add(`${drawn.d}:${end.m === 2 ? 'Feb' : '30-day'}`);
      expect(answerText(q), label).toBe(show(plus(end, 3)));
      expect(errText(q, /^Carried the missing days into the next month\.$/), label).toBe(show(plus(monthsOnCarried(drawn, n), 3)));
      const noGrace = errText(q, /^Left out the three days of grace\.$/);
      if (noGrace !== undefined) expect(noGrace, label).toBe(show(end));
      const thirty = errText(q, /30 days/);
      if (thirty !== undefined) expect(thirty, label).toBe(show(plus(drawn, 30 * n + 3)));
      const both = errText(q, /next month and left out/);
      if (both !== undefined) expect(both, label).toBe(show(monthsOnCarried(drawn, n)));
      expect(q.errors.find((e) => e.key)?.mistake, label).toBe('Carried the missing days into the next month.');
      expect(q.conventions.join(' '), label).not.toMatch(/last day of that month|days of grace are added/);
    }
    for (const b of ['29:Feb', '30:Feb', '31:Feb', '31:30-day']) expect(branches.has(b), b).toBe(true);
  });

  it('holiday bills: public holiday back, Sunday back, emergency holiday forward, by the printed calendar', () => {
    const cases = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A10.mcq-due-date-holiday', seed);
      const label = `holiday ${seed}`;
      const drawn = parse(cell(q, 'Date of the bill'));
      const end = monthsOn(drawn, num(cell(q, 'Term')));
      const raw = plus(end, 3);
      const cal = q.prompt.tables?.[1]?.rows ?? [];
      for (const r of cal) {
        expect(r[1], label).toBe(dayName(parse(r[0])));
        if (r[1] === 'Sunday') expect(r[2], label).toBe('Public holiday (Sunday)');
      }
      // Off the printed calendar, the convention applies: Sundays are holidays, every other day a business day.
      const status = (x: D) => cal.find((r) => r[0] === show(x))?.[2] ?? (dayName(x) === 'Sunday' ? 'Public holiday (Sunday)' : 'Business day');
      const walk = (dir: 1 | -1) => {
        let x = plus(raw, dir);
        while (status(x) !== 'Business day') x = plus(x, dir);
        return x;
      };
      const s = status(raw);
      const kind = s === 'Emergency holiday declared by the Government' ? 'emergency' : s === 'Public holiday (Sunday)' ? 'sunday' : s === 'Public holiday' ? 'public' : 'none';
      expect(kind, label).not.toBe('none');
      const back = walk(-1);
      const forward = walk(1);
      cases.add(`${kind}:${kind === 'emergency' ? (dayName(plus(raw, 1)) === 'Sunday' ? 'over-sunday' : 'plain') : dayName(plus(raw, -1)) === 'Sunday' ? 'over-sunday' : 'plain'}`);
      expect(answerText(q), label).toBe(show(kind === 'emergency' ? forward : back));
      expect(cal.find((r) => r[0] === answerText(q))?.[2], label).toBe('Business day');
      expect(errText(q, /^Moved the due date to the preceding business day\.$/) ?? show(back), label).toBe(show(back));
      expect(errText(q, /^Moved the due date to the next business day\.$/) ?? show(forward), label).toBe(show(forward));
      expect(errText(q, /^Ignored/) ?? show(raw), label).toBe(show(raw));
      expect(errText(q, /days of grace/) ?? show(end), label).toBe(show(end));
      expect(errText(q, /forward onto a Sunday/) ?? show(plus(raw, 1)), label).toBe(show(plus(raw, 1)));
      expect(errText(q, /back onto a Sunday/) ?? show(plus(raw, -1)), label).toBe(show(plus(raw, -1)));
      // Ruling on open point 3: the holiday rule is not printed, and nothing credits the Act with the emergency rule.
      expect(q.conventions.join(' '), label).not.toMatch(/preceding business day|next business day|Negotiable Instruments Act/);
      expect(visibleStrings(q).join(' '), label).not.toMatch(/Negotiable Instruments Act[^.]*emergency/);
    }
    expect([...cases].sort()).toEqual(['emergency:over-sunday', 'emergency:plain', 'public:over-sunday', 'public:plain', 'sunday:plain']);
  });

  it('true/false on days of grace and holidays: verdict by the rules and the dates', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('A10.tf-days-of-grace', seed);
      const st = q.prompt.text.split('\n\n')[1] ?? '';
      let truth: boolean;
      const dated = /a bill dated (.+?) drawn by .* payable (\d+) (months|days) after date falls due on (.+)\.$/.exec(st);
      if (dated) {
        const drawn = parse(dated[1]);
        const n = Number(dated[2]);
        const end = dated[3] === 'months' ? monthsOn(drawn, n) : plus(drawn, n);
        truth = show(plus(end, 3)) === show(parse(dated[4]));
        seen.add(`dated-${dated[3]}`);
      } else if (/on demand.*no days of grace/.test(st) || /at sight is due on presentation, without/.test(st)) {
        truth = true;
        seen.add('demand');
      } else if (/on demand.*three days of grace/.test(st) || /at sight gets three days/.test(st)) {
        truth = false;
        seen.add('demand');
      } else if (/public holiday\. It is payable on the (preceding|next)/.test(st)) {
        truth = /preceding/.test(st);
        seen.add('public');
      } else if (/emergency holiday .* payable on the (next|preceding)/.test(st)) {
        truth = /next business day/.test(st);
        seen.add('emergency');
      } else throw new Error(`unknown statement: ${st}`);
      expect(q.answer, `${seed} ${st}`).toBe(truth);
    }
    expect([...seen].sort()).toEqual(['dated-days', 'dated-months', 'demand', 'emergency', 'public']);
  });
});

describe('A10 examiner probe: figures', () => {
  it('discount on a bill: months still to run from the printed dates; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A10.discount-on-bill', seed);
      const amt = num(cell(q, 'Amount of the bill'));
      const rate = num(cell(q, 'Rate of discount'));
      const n = num(cell(q, 'Term'));
      const a = parse(cell(q, 'Date of the bill'));
      const b = parse(cell(q, 'Date of discounting'));
      const run = b.y * 12 + b.m - (a.y * 12 + a.m);
      expect(q.answer).toBe((amt * rate * (n - run)) / 1200);
      const v = (re: RegExp) => q.errors.find((e) => re.test(e.mistake))?.value;
      expect(v(/whole term/)).toBe((amt * rate * n) / 1200);
      expect(v(/amount received/)).toBe(amt - q.answer);
      expect(v(/full year/)).toBe((amt * rate) / 100);
      const ran = v(/already run/);
      if (ran !== undefined) expect(ran).toBe((amt * rate * run) / 1200);
      expect(visibleStrings(q).join(' ')).not.toMatch(/only 1 month remain\b/);
    }
  });

  it('renewal interest and the new bill, with and without noting charges', () => {
    const noted = new Set<boolean>();
    for (const seed of SEEDS) {
      const ri = build<NumericQuestion>('A10.renewal-interest', seed);
      const a = num(cell(ri, 'Amount of the old bill'));
      const c = num(cell(ri, 'Cash paid by the acceptor'));
      const r = num(cell(ri, 'Rate of interest'));
      const m = num(cell(ri, 'Term of the new bill'));
      expect(ri.answer).toBe(((a - c) * r * m) / 1200);
      expect(ri.errors.find((e) => e.key)?.value).toBe((a * r * m) / 1200);

      const nb = build<NumericQuestion>('A10.renewal-new-bill', seed);
      const a2 = num(cell(nb, 'Amount of the old bill'));
      const nc = cell(nb, 'Noting charges') === undefined ? 0 : num(cell(nb, 'Noting charges'));
      noted.add(nc > 0);
      const c2 = num(cell(nb, 'Cash paid by the acceptor'));
      const r2 = num(cell(nb, 'Rate of interest'));
      const m2 = num(cell(nb, 'Term of the new bill'));
      const renewed = a2 + nc - c2;
      expect(nb.answer).toBe(renewed + (renewed * r2 * m2) / 1200);
      expect(nb.errors.find((e) => e.key)?.value).toBe(renewed + ((a2 + nc) * r2 * m2) / 1200);
      if (nc > 0) expect(nb.errors.find((e) => /noting/.test(e.mistake))?.value).toBe((a2 - c2) * (1 + (r2 * m2) / 1200));
      expect(visibleStrings(nb).join(' ')).not.toMatch(/\d months term/);
    }
    expect([...noted].sort()).toEqual([false, true]);
  });

  it('rebate by months and by exact days (with days of grace, 365-day year, rounded)', () => {
    for (const seed of SEEDS) {
      const rm = build<NumericQuestion>('A10.rebate-months', seed);
      const amt = num(cell(rm, 'Amount of the bill'));
      const early = num(cell(rm, 'Paid before the due date by'));
      const rate = num(cell(rm, 'Rate of rebate'));
      const term = num(cell(rm, 'Term'));
      expect(rm.answer).toBe((amt * rate * early) / 1200);
      expect(rm.errors.find((e) => e.key)?.value).toBe((amt * rate * term) / 1200);
      const ran = rm.errors.find((e) => /already run/.test(e.mistake))?.value;
      if (ran !== undefined) expect(ran).toBe((amt * rate * (term - early)) / 1200);

      const rd = build<NumericQuestion>('A10.rebate-days', seed);
      const a2 = num(cell(rd, 'Amount of the bill'));
      const r2 = num(cell(rd, 'Rate of rebate'));
      const due = plus(monthsOn(parse(cell(rd, 'Date of the bill')), num(cell(rd, 'Term'))), 3);
      const days = ord(due) - ord(parse(cell(rd, 'Date of retirement')));
      expect(days).toBeGreaterThan(3);
      expect(rd.answer).toBe(Math.round((a2 * r2 * days) / 36500));
      const v = (re: RegExp) => rd.errors.find((e) => re.test(e.mistake))?.value;
      expect(v(/days of grace/)).toBe(Math.round((a2 * r2 * (days - 3)) / 36500));
      expect(v(/date of retirement/) ?? Math.round((a2 * r2 * (days + 1)) / 36500)).toBe(Math.round((a2 * r2 * (days + 1)) / 36500));
      expect(v(/360-day/) ?? Math.round((a2 * r2 * days) / 36000)).toBe(Math.round((a2 * r2 * days) / 36000));
    }
  });

  it('insolvency: dividend on the bill plus noting charges; accommodation sharing both askings', () => {
    const asks = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A10.insolvency-bad-debts', seed);
      const due = num(cell(q, 'Amount of the bill')) + num(cell(q, 'Noting charges paid by the drawer'));
      const p = num(cell(q, 'First and final dividend'));
      expect(q.answer).toBe(due - (due * p) / 100);
      expect(q.errors.find((e) => e.key)?.value).toBe(((due - num(cell(q, 'Noting charges paid by the drawer'))) * (100 - p)) / 100);
      expect(q.prompt.text + JSON.stringify(q.prompt.tables)).toMatch(/first and final dividend/i);

      const ac = build<NumericQuestion>('A10.accommodation-sharing', seed);
      const face = num(cell(ac, 'Amount of the bill'));
      const disc = (face * num(cell(ac, 'Rate of discount')) * num(cell(ac, 'Term'))) / 1200;
      const [x, y] = (cell(ac, 'Proceeds shared (drawer : acceptor)') ?? '').split(':').map(Number) as [number, number];
      const remit = /out of the proceeds\.$/.test(ac.prompt.text);
      asks.add(remit ? 'remit' : 'discount');
      expect(ac.answer).toBe(remit ? ((face - disc) * y) / (x + y) : (disc * y) / (x + y));
      expect(ac.errors.find((e) => e.key)?.value).toBe(remit ? (face * y) / (x + y) : disc);
      expect(visibleStrings(ac).join(' ')).not.toMatch(/\b1 parts\b/);
    }
    expect([...asks].sort()).toEqual(['discount', 'remit']);
  });
});

describe('A10 examiner probe: entries', () => {
  it('every entry template: the answer rebuilt from the printed facts, both sets of books where offered', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const get = (id: string) => {
        const q = build<EntryQuestion>(id, seed);
        const w = { x: cell(q, 'Drawer'), y: cell(q, 'Drawee (acceptor)'), z: cell(q, 'Endorsee'), books: cell(q, 'Entry to pass in the books of'), amt: num(cell(q, 'Amount of the bill')) };
        return { q, w, label: `${id} ${seed}` };
      };

      let g = get('A10.entry-drawee-acceptance');
      expect(g.w.books).toBe(g.w.y);
      expectEntry(g.q, [L(A(g.w.x), 'dr', g.w.amt), L(BP, 'cr', g.w.amt)], g.label);

      g = get('A10.entry-discount-drawer');
      const d1 = (g.w.amt * num(cell(g.q, 'Rate of discount')) * num(cell(g.q, 'Months still to run'))) / 1200;
      expectEntry(g.q, [L('Bank A/c', 'dr', g.w.amt - d1), L('Discount on Bills A/c', 'dr', d1), L(BR, 'cr', g.w.amt)], g.label);

      g = get('A10.entry-endorse-drawer');
      expectEntry(g.q, [L(A(g.w.z), 'dr', g.w.amt), L(BR, 'cr', g.w.amt)], g.label);
      expect(visibleStrings(g.q).join(' ')).not.toMatch(/; it passed on/);

      g = get('A10.entry-collection');
      const stage = cell(g.q, 'Stage');
      branches.add(`collection:${stage}`);
      if (stage === 'Bill sent to the bank for collection') expectEntry(g.q, [L('Bills Sent for Collection A/c', 'dr', g.w.amt), L(BR, 'cr', g.w.amt)], g.label);
      else if (stage === 'Bill collected by the bank') {
        const ch = num(cell(g.q, 'Collection charges'));
        expectEntry(g.q, [L('Bank A/c', 'dr', g.w.amt - ch), L('Bank Charges A/c', 'dr', ch), L('Bills Sent for Collection A/c', 'cr', g.w.amt)], g.label);
      } else throw new Error(`stage ${stage}`);

      g = get('A10.entry-endorsee-receives');
      expect(g.w.books).toBe(g.w.z);
      expectEntry(g.q, [L(BR, 'dr', g.w.amt), L(A(g.w.x), 'cr', g.w.amt)], g.label);

      g = get('A10.entry-dishonour-retained');
      let n = num(cell(g.q, 'Noting charges paid in cash'));
      expectEntry(g.q, [L(A(g.w.y), 'dr', g.w.amt + n), L(BR, 'cr', g.w.amt), L('Cash A/c', 'cr', n)], g.label);

      g = get('A10.entry-dishonour-discounted');
      n = num(cell(g.q, 'Noting charges paid by the bank'));
      expectEntry(g.q, [L(A(g.w.y), 'dr', g.w.amt + n), L('Bank A/c', 'cr', g.w.amt + n)], g.label);

      g = get('A10.entry-dishonour-endorsed');
      n = num(cell(g.q, 'Noting charges paid by the endorsee in cash'));
      if (g.w.books === g.w.x) {
        branches.add('endorsed:drawer');
        expectEntry(g.q, [L(A(g.w.y), 'dr', g.w.amt + n), L(A(g.w.z), 'cr', g.w.amt + n)], g.label);
      } else {
        expect(g.w.books).toBe(g.w.z);
        branches.add('endorsed:endorsee');
        expectEntry(g.q, [L(A(g.w.x), 'dr', g.w.amt + n), L(BR, 'cr', g.w.amt), L('Cash A/c', 'cr', n)], g.label);
      }

      g = get('A10.entry-dishonour-drawee');
      n = num(cell(g.q, 'Noting charges'));
      expectEntry(g.q, [L(BP, 'dr', g.w.amt), L('Noting Charges A/c', 'dr', n), L(A(g.w.x), 'cr', g.w.amt + n)], g.label);

      g = get('A10.entry-renewal-new-bill');
      const old = num(cell(g.q, 'Amount of the old bill'));
      const renewed = old - num(cell(g.q, 'Cash paid by the acceptor'));
      const rm = num(cell(g.q, 'Rate of interest')) * num(cell(g.q, 'Term of the new bill'));
      const fresh = renewed + (renewed * rm) / 1200;
      if (g.w.books === g.w.x) {
        branches.add('renewal:drawer');
        expectEntry(g.q, [L(BR, 'dr', fresh), L(A(g.w.y), 'cr', fresh)], g.label);
      } else {
        branches.add('renewal:drawee');
        expectEntry(g.q, [L(A(g.w.x), 'dr', fresh), L(BP, 'cr', fresh)], g.label);
      }
      expect(key(g.q.errors.find((e) => e.key)?.value ?? [])).toBe(key(g.q.answer.map((l) => ({ ...l, amount: renewed }))));

      g = get('A10.entry-retirement');
      const reb = (g.w.amt * num(cell(g.q, 'Rate of rebate')) * num(cell(g.q, 'Paid before the due date by'))) / 1200;
      if (g.w.books === g.w.x) {
        branches.add('retirement:drawer');
        expectEntry(g.q, [L('Bank A/c', 'dr', g.w.amt - reb), L('Rebate on Bills A/c', 'dr', reb), L(BR, 'cr', g.w.amt)], g.label);
      } else {
        branches.add('retirement:drawee');
        expectEntry(g.q, [L(BP, 'dr', g.w.amt), L('Bank A/c', 'cr', g.w.amt - reb), L('Rebate on Bills A/c', 'cr', reb)], g.label);
      }

      g = get('A10.entry-insolvency');
      const due = g.w.amt + num(cell(g.q, 'Noting charges'));
      const got = (due * num(cell(g.q, 'First and final dividend'))) / 100;
      if (g.w.books === g.w.x) {
        branches.add('insolvency:drawer');
        expectEntry(g.q, [L('Cash A/c', 'dr', got), L('Bad Debts A/c', 'dr', due - got), L(A(g.w.y), 'cr', due)], g.label);
      } else {
        branches.add('insolvency:drawee');
        expectEntry(g.q, [L(A(g.w.x), 'dr', due), L('Cash A/c', 'cr', got), L('Deficiency A/c', 'cr', due - got)], g.label);
      }

      g = get('A10.entry-accommodation-remit');
      const disc = (g.w.amt * num(cell(g.q, 'Rate of discount')) * num(cell(g.q, 'Term'))) / 1200;
      const [p, s] = (cell(g.q, 'Proceeds shared (drawer : acceptor)') ?? '').split(':').map(Number) as [number, number];
      const share = s / (p + s);
      expectEntry(g.q, [L(A(g.w.y), 'dr', g.w.amt * share), L('Bank A/c', 'cr', (g.w.amt - disc) * share), L('Discount on Bills A/c', 'cr', disc * share)], g.label);
      expect(key(g.q.errors.find((e) => e.key)?.value ?? [])).toBe(key([L(A(g.w.y), 'dr', (g.w.amt - disc) * share), L('Bank A/c', 'cr', (g.w.amt - disc) * share)]));
      expect(g.q.prompt.text).not.toMatch(/its share/);
      expect(visibleStrings(g.q).join(' ')).not.toMatch(/\b1 parts\b/);
    }
    for (const b of [
      'collection:Bill sent to the bank for collection',
      'collection:Bill collected by the bank',
      'endorsed:drawer',
      'endorsed:endorsee',
      'renewal:drawer',
      'renewal:drawee',
      'retirement:drawer',
      'retirement:drawee',
      'insolvency:drawer',
      'insolvency:drawee',
    ])
      expect(branches.has(b), b).toBe(true);
  });
});

describe('A10 examiner probe: theory', () => {
  it('parties to a bill: the answer is the only option naming a role the person holds', () => {
    const variants = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A10.mcq-identify-party', seed);
      const [story, ask] = q.prompt.text.split('\n\n') as [string, string];
      const who = /position of (.+) in this bill\?$/.exec(ask)?.[1];
      const roles = new Map<string, Set<string>>();
      const give = (name: string | undefined, role: string) => {
        if (name === undefined) return;
        if (!roles.has(name)) roles.set(name, new Set());
        roles.get(name)?.add(role);
      };
      let m = /^(.+?) draws a bill on (.+?) for ₹ [\d,]+, payable \d+ months after date to the order of (.+?)\. (.+?) accepts the bill, and (.+?) later endorses it to (.+?) in settlement of a debt\.$/.exec(story);
      if (m) {
        variants.add('endorsed');
        give(m[1], 'Drawer');
        give(m[2], 'Drawee (acceptor)');
        give(m[3], 'Payee');
        give(m[5], 'Endorser');
        give(m[6], 'Endorsee');
      } else {
        m = /^(.+?) sells goods to (.+?) and draws a bill on (.+?) for ₹ [\d,]+, payable \d+ months after date to the order of (.+?), to whom (.+?) owes money\. (.+?) accepts the bill\.$/.exec(story);
        expect(m, story).not.toBeNull();
        variants.add('third-party payee');
        give(m?.[1], 'Drawer');
        give(m?.[3], 'Drawee (acceptor)');
        give(m?.[4], 'Payee');
      }
      const held = roles.get(who as string) ?? new Set<string>();
      expect(held.has(answerText(q) as string), `${seed} ${who}`).toBe(true);
      for (const o of q.options) if (o.id !== q.answer) expect(held.has(o.text), `${seed} ${who} also ${o.text}`).toBe(false);
    }
    expect([...variants].sort()).toEqual(['endorsed', 'third-party payee']);
  });

  it('bill or note: the keyed feature belongs to the asked instrument alone', () => {
    const BILL_ONLY = [
      'It normally has three parties: the drawer, the drawee and the payee.',
      'It contains an unconditional order by the drawer to pay.',
      'It must be accepted by the drawee before the drawee is liable on it.',
      'The drawer is liable on it only if the acceptor fails to pay.',
    ];
    const NOTE_ONLY = [
      'It has only two parties, the maker and the payee.',
      'It contains an unconditional promise by the maker to pay.',
      'It needs no acceptance.',
      'The maker is primarily liable on it from the moment it is made.',
    ];
    const asked = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A10.mcq-bill-or-note-feature', seed);
      const bill = /true of a bill of exchange but not/.test(q.prompt.text);
      asked.add(bill ? 'bill' : 'note');
      const own = bill ? BILL_ONLY : NOTE_ONLY;
      expect(own, `${seed}`).toContain(answerText(q));
      for (const o of q.options) if (o.id !== q.answer) expect(own.includes(o.text), `${seed} ${o.text}`).toBe(false);
    }
    expect([...asked].sort()).toEqual(['bill', 'note']);
  });

  it('acceptor’s entry, noting charges credited, bills books posting', () => {
    const events = new Set<string>();
    const payers = new Set<string>();
    const books = new Set<string>();
    for (const seed of SEEDS) {
      const de = build<McqQuestion>('A10.mcq-drawee-entry', seed);
      const dm = /^(.+?) draws a bill on (.+?) for /.exec(de.prompt.text);
      const drawer = dm?.[1];
      const drawee = dm?.[2];
      expect(de.prompt.text).toMatch(new RegExp(`What entry does ${drawee} pass for this event\\?$`));
      const t = de.prompt.text;
      const ev = /discounts the bill/.test(t) ? 'discount' : /for collection/.test(t) ? 'collection' : /endorses the bill/.test(t) ? 'endorse' : /meets the bill/.test(t) ? 'paid' : /fails to pay/.test(t) ? 'dishonour' : 'unknown';
      events.add(ev);
      const want =
        ev === 'paid' ? 'Debit Bills Payable A/c; credit Bank A/c'
        : ev === 'dishonour' ? `Debit Bills Payable A/c and Noting Charges A/c; credit ${drawer} A/c`
        : `No entry is passed in the books of ${drawee}`;
      expect(answerText(de), `${seed} ${ev}`).toBe(want);

      const nc = build<McqQuestion>('A10.mcq-noting-credit', seed);
      const tx = nc.prompt.text;
      const endorsee = /had endorsed the bill to (.+?)\./.exec(tx)?.[1];
      const payer = /kept the bill till maturity/.test(tx) ? 'Cash A/c' : endorsee !== undefined ? `${endorsee} A/c` : /the bank paid noting charges/.test(tx) ? 'Bank A/c' : 'unknown';
      payers.add(payer === 'Cash A/c' || payer === 'Bank A/c' ? `${payer}:${/collection/.test(tx) ? 'collection' : /discounted/.test(tx) ? 'discounted' : 'kept'}` : 'endorsee');
      expect(answerText(nc), `${seed}`).toBe(payer);

      const bk = build<McqQuestion>('A10.mcq-bills-book-posting', seed);
      const total = (bk.prompt.tables?.[0]?.rows ?? []).reduce((s, r) => s + num(r[3]), 0);
      const receivable = /Bills Receivable Book/.test(bk.prompt.text);
      books.add(receivable ? 'BR' : 'BP');
      const rupees = `₹ ${total.toLocaleString('en-IN')}`;
      expect(answerText(bk), `${seed}`).toBe(receivable ? `Debit Bills Receivable A/c with ${rupees}` : `Credit Bills Payable A/c with ${rupees}`);
    }
    expect([...events].sort()).toEqual(['collection', 'discount', 'dishonour', 'endorse', 'paid']);
    expect([...payers].sort()).toEqual(['Bank A/c:collection', 'Bank A/c:discounted', 'Cash A/c:kept', 'endorsee']);
    expect([...books].sort()).toEqual(['BP', 'BR']);
  });

  it('true/false on bills, notes, noting, accommodation and the bills books: verdict by rule', () => {
    const RULES: [string, RegExp, boolean][] = [
      ['A10.tf-bill-or-note', /maker and the payee of a promissory note .* must be different persons\.$/, true],
      ['A10.tf-bill-or-note', /maker and the payee of a promissory note .* can be the same person/, false],
      ['A10.tf-bill-or-note', /as soon as .* draws it, whether or not/, false],
      ['A10.tf-bill-or-note', /only after accepting it\.$/, true],
      ['A10.tf-bill-or-note', /binds .* only after it is accepted\.$/, false],
      ['A10.tf-bill-or-note', /binds .* without any acceptance\.$/, true],
      ['A10.tf-bill-or-note', /The bill is invalid, because/, false],
      ['A10.tf-bill-or-note', /The drawer and the payee of a bill can be the same person\.$/, true],
      ['A10.tf-dishonour-noting', /recording by the drawee/, false],
      ['A10.tf-dishonour-noting', /by a Notary Public of the fact/, true],
      ['A10.tf-dishonour-noting', /On its dishonour, .* credits Bills Receivable Account/, false],
      ['A10.tf-dishonour-noting', /On its dishonour, .* credits .* with the amount of the bill and the noting charges/, true],
      ['A10.tf-dishonour-noting', /discounted with the bank is dishonoured, .* credits the Bank Account/, true],
      ['A10.tf-dishonour-noting', /discounted with the bank is dishonoured, .* credits the Bills Receivable Account/, false],
      ['A10.tf-dishonour-noting', /collection is dishonoured, .* credits Bills Receivable Account/, false],
      ['A10.tf-dishonour-noting', /collection is dishonoured, .* credits Bills Sent for Collection Account/, true],
      ['A10.tf-dishonour-noting', /borne by the drawer as a business expense/, false],
      ['A10.tf-dishonour-noting', /finally borne by .*, the acceptor\.$/, true],
      ['A10.tf-accommodation-bill', /This is a trade bill\.$/, false],
      ['A10.tf-accommodation-bill', /This is an accommodation bill\.$/, true],
      ['A10.tf-accommodation-bill', /borne wholly by/, false],
      ['A10.tf-accommodation-bill', /shared in the same ratio/, true],
      ['A10.tf-accommodation-bill', /is released from paying the bill\.$/, false],
      ['A10.tf-accommodation-bill', /must still meet the bill/, true],
      ['A10.tf-bills-books', /each customer’s account is debited/, false],
      ['A10.tf-bills-books', /each customer’s account is credited/, true],
      ['A10.tf-bills-books', /in favour of a supplier is recorded in .* Bills Payable Book\.$/, true],
      ['A10.tf-bills-books', /in favour of a supplier is recorded in .* Bills Receivable Book\.$/, false],
      ['A10.tf-bills-books', /Bills Payable Book to the credit/, true],
      ['A10.tf-bills-books', /Bills Payable Book to the debit/, false],
      ['A10.tf-bills-books', /Bills Receivable Book to the debit/, true],
      ['A10.tf-bills-books', /Bills Receivable Book to the credit/, false],
    ];
    const hit = new Set<number>();
    for (const id of ['A10.tf-bill-or-note', 'A10.tf-dishonour-noting', 'A10.tf-accommodation-bill', 'A10.tf-bills-books']) {
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        const st = q.prompt.text.split('\n\n')[1] ?? '';
        const i = RULES.findIndex(([tid, re]) => tid === id && re.test(st));
        expect(i, `${id} ${seed}: ${st}`).toBeGreaterThanOrEqual(0);
        hit.add(i);
        expect(q.answer, `${id} ${seed}: ${st}`).toBe(RULES[i]?.[2]);
      }
    }
    expect(hit.size).toBe(RULES.length);
  });

  it('long answers: step marks add up, the notice point names the right parties, the drawer remits', () => {
    for (const seed of SEEDS) {
      const bn = build<LongQuestion>('A10.long-bill-vs-note', seed);
      expect(bn.steps.reduce((s, x) => s + x.marks, 0)).toBe(bn.marks);
      const notice = bn.steps.find((s) => /^Notice of dishonour/.test(s.text))?.text ?? '';
      expect(notice).toMatch(/drawer/);
      expect(notice).toMatch(/endorsers/);
      expect(notice).toMatch(/no notice to the maker/);
      const ac = build<LongQuestion>('A10.long-accommodation-bill', seed);
      expect(ac.steps.reduce((s, x) => s + x.marks, 0)).toBe(ac.marks);
      expect(ac.steps.find((s) => /^Settlement/.test(s.text))?.text).toMatch(/the drawer sends the acceptor the drawer’s share/);
    }
  });
});

describe('A10 examiner probe: sets and the format', () => {
  it('renewal in two sets of books: all ten entries; the due date printed is the bill date + term + 3 days', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A10.set-renewal-two-books', seed);
      const x = cell(q, 'Drawer');
      const y = cell(q, 'Drawee (acceptor)');
      const a = num(cell(q, 'Amount of the old bill'));
      const c = num(cell(q, 'Cash paid by the acceptor'));
      const int = ((a - c) * num(cell(q, 'Rate of interest')) * num(cell(q, 'Term of the new bill'))) / 1200;
      const fresh = a - c + int;
      const drawn = parse(q.prompt.text);
      const n = Number(/payable (\d+) months? after date/.exec(q.prompt.text)?.[1]);
      expect(cell(q, 'Due date of the old bill')).toBe(show(plus(monthsOn(drawn, n), 3)));
      const want: EntryLine[][] = [
        [L(BR, 'dr', a), L(A(y), 'cr', a)],
        [L(A(y), 'dr', a), L(BR, 'cr', a)],
        [L(A(y), 'dr', int), L('Interest A/c', 'cr', int)],
        [L('Cash A/c', 'dr', c), L(A(y), 'cr', c)],
        [L(BR, 'dr', fresh), L(A(y), 'cr', fresh)],
        [L(A(x), 'dr', a), L(BP, 'cr', a)],
        [L(BP, 'dr', a), L(A(x), 'cr', a)],
        [L('Interest A/c', 'dr', int), L(A(x), 'cr', int)],
        [L(A(x), 'dr', c), L('Cash A/c', 'cr', c)],
        [L(A(x), 'dr', fresh), L(BP, 'cr', fresh)],
      ];
      expect(q.items).toHaveLength(10);
      q.items.forEach((item, i) => expect(key((item as EntryQuestion).answer), `${seed} item ${i + 1}`).toBe(key(want[i] as EntryLine[])));
      expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(10);
    }
  });

  it('retirement in two sets of books: four entries', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A10.set-retirement-two-books', seed);
      const x = cell(q, 'Drawer');
      const y = cell(q, 'Drawee (acceptor)');
      const a = num(cell(q, 'Amount of the bill'));
      const reb = (a * num(cell(q, 'Rate of rebate')) * num(cell(q, 'Paid before the due date by'))) / 1200;
      const want: EntryLine[][] = [
        [L(BR, 'dr', a), L(A(y), 'cr', a)],
        [L('Bank A/c', 'dr', a - reb), L('Rebate on Bills A/c', 'dr', reb), L(BR, 'cr', a)],
        [L(A(x), 'dr', a), L(BP, 'cr', a)],
        [L(BP, 'dr', a), L('Bank A/c', 'cr', a - reb), L('Rebate on Bills A/c', 'cr', reb)],
      ];
      expect(q.items).toHaveLength(4);
      q.items.forEach((item, i) => expect(key((item as EntryQuestion).answer), `${seed} item ${i + 1}`).toBe(key(want[i] as EntryLine[])));
      expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
    }
  });

  it('Bills Receivable Account: every row from the summary; the endorsed bill dishonoured stays out', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A10.format-bills-receivable-account', seed);
      const f = (label: string) => num(cell(q, label));
      const open = f('Bills in hand at the start of the month');
      const recd = f('Bills received from customers (Bills Receivable Book total)');
      const end = f('Bills endorsed to suppliers');
      const disc = f('Bills discounted with the bank (amount of the bills)');
      const charge = f('Discount charged by the bank');
      const met = f('Bills held by the firm and met at maturity (paid into the bank)');
      const dish = f('Bills held by the firm and dishonoured');
      expect(f('A bill endorsed to a supplier earlier, dishonoured this month')).toBeGreaterThan(0);
      const row = (label: string) => q.answer.find((r) => r.label === label)?.cells;
      expect(row('To Balance b/d (given)') ?? q.answer[0]?.cells).toEqual([open, null]);
      expect(row('To Sundry Debtors A/c')).toEqual([recd, null]);
      expect(row('By Sundry Creditors A/c')).toEqual([null, end]);
      expect(row('By Bank A/c')).toEqual([null, met + disc - charge]);
      expect(row('By Discount on Bills A/c')).toEqual([null, charge]);
      expect(row('By Sundry Debtors A/c')).toEqual([null, dish]);
      expect(row('By Balance c/d')).toEqual([null, open + recd - end - disc - met - dish]);
      expect(q.answer.find((r) => r.subtotal)?.cells).toEqual([open + recd, open + recd]);
    }
  });
});

describe('A10 examiner probe: coverage', () => {
  it('probed every template', () => {
    expect(templates.filter((t) => !probed.has(t.id)).map((t) => t.id)).toEqual([]);
  });
});
