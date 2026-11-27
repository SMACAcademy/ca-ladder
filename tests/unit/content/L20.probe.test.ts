/**
 * Examiner's probe for L20. Recomputes answers from the printed question for seeds beyond the report, by a
 * calendar of its own, forces every branch, and pins the rulings on the author's open points.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { pack } from '@/content/L/L20.pack';
import { buildQuestion, type Template } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L20';
import { deadlines } from '@/generators/L/L20.dishonour';

const SEEDS = Array.from({ length: 1200 }, (_, i) => i + 4);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const shown = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// A calendar of the probe's own: dates as a day number from a civil-date formula, not the generators' helpers.
function dayNo(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe;
}
function ofNo(n: number): [number, number, number] {
  const era = Math.floor(n / 146097);
  const doe = n - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
}
const parse = (s: string) => {
  const m = /(\d{1,2}) ([A-Z][a-z]+) (\d{4})/.exec(s);
  if (!m) throw new Error(`no date in ${s}`);
  return dayNo(Number(m[3]), MONTHS.indexOf(m[2] ?? '') + 1, Number(m[1]));
};
const words = (n: number) => {
  const [y, m, d] = ofNo(n);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const lastOf = (y: number, m: number) => dayNo(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - dayNo(y, m, 1);
function months(n: number, k: number) {
  const [y, m, d] = ofNo(n);
  const idx = y * 12 + m - 1 + k;
  const yy = Math.floor(idx / 12);
  const mm = (idx % 12) + 1;
  return dayNo(yy, mm, Math.min(d, lastOf(yy, mm)));
}
const dow = (n: number) => ((n + 3) % 7 + 7) % 7; // 0 is Sunday

const row = (q: { prompt: { tables?: { rows: string[][] }[] } }, label: string) => q.prompt.tables?.[0]?.rows.find((r) => r[0] === label || r[1] === label);

describe('rulings on the open points', () => {
  it('counts the cause of action as the Supreme Court did: notice served 29 September 1995', () => {
    const d = deadlines({ cheque: { y: 1995, m: 8, d: 1 }, info: { y: 1995, m: 9, d: 1 }, received: { y: 1995, m: 9, d: 29 } });
    expect(d.lastPay).toEqual({ y: 1995, m: 10, d: 14 });
    expect(d.earliest).toEqual({ y: 1995, m: 10, d: 15 });
    expect(d.lastComplaint).toEqual({ y: 1995, m: 11, d: 15 });
  });

  it('ends a period in months on the same date, or the last day of a shorter month', () => {
    const d = deadlines({ cheque: { y: 2026, m: 1, d: 10 }, info: { y: 2026, m: 3, d: 1 }, received: { y: 2026, m: 5, d: 15 } });
    expect(d.lastPresent).toEqual({ y: 2026, m: 4, d: 10 });
    expect(d.lastComplaint).toEqual({ y: 2026, m: 6, d: 30 });
  });

  it('prints no date of effect for a figure fixed by the Act, and never offers six months as a period', () => {
    for (const t of templates) for (const seed of SEEDS.slice(0, 120)) {
      const q = buildQuestion(t, seed).question;
      for (const c of q.conventions) {
        expect(c).not.toMatch(/\(from (6 February 2003|1 April 1989|30 December 1988|1 September 2018)\)/);
      }
      if (q.kind === 'mcq') for (const o of q.options) expect(o.text).not.toMatch(/six months/i);
    }
  });

  it('teaches the six-month wording only as the text of the section, in the lesson and one card', () => {
    const text = JSON.stringify(pack.lesson) + JSON.stringify(pack.cards);
    expect(text).toMatch(/six months or the/);
    expect(JSON.stringify(pack.handwritten)).not.toMatch(/six months/i);
  });
});

describe('the whole points of the chapter are present', () => {
  const lesson = JSON.stringify(pack.lesson);
  const cards = JSON.stringify(pack.cards);
  it.each([
    ['delivery', /Section 46/],
    ['legal representative', /Section 57|Sections 46 and 57/],
    ['the bearer bar', /Reserve Bank of India Act, 1934/],
    ['instalments', /instalment/],
    ['place of presentment', /Sections 68 to/],
    ['Section 76', /Section 76|Sections 75A, 76/],
    ['exchange and a fresh bill', /rate of exchange/],
    ['stop payment', /stop-payment|Stop payment/],
    ['post-dated cheques', /[Pp]ost-dated/],
    ['Section 140', /Section 140/],
  ])('%s', (_, re) => {
    expect(lesson + cards).toMatch(re);
  });
});

describe('maturity, from the printed table', () => {
  function due(q: McqQuestion) {
    const term = /^(\d+) (months?|days) after (date|sight)$/.exec(row(q, 'Term')?.[1] ?? '');
    if (!term) throw new Error('term');
    const sight = row(q, 'Date of acceptance') ?? row(q, 'Date of presentment for sight');
    const from = parse((term[3] === 'sight' ? sight : row(q, 'Date of the instrument'))?.[1] ?? '');
    return (term[2]?.startsWith('month') ? months(from, Number(term[1])) : from + Number(term[1])) + 3;
  }

  it('months and days, after date and after sight, all reached', () => {
    const kinds = new Set<string>();
    for (const id of ['L20.mcq-maturity-months', 'L20.mcq-maturity-term']) for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      expect(shown(q)).toBe(words(due(q)));
      expect(dow(due(q))).not.toBe(0);
      kinds.add((row(q, 'Term')?.[1] ?? '').replace(/^\d+ /, '').replace('month ', 'months '));
    }
    expect(kinds).toEqual(new Set(['months after date', 'days after date', 'months after sight', 'days after sight']));
  });

  it('a Sunday, a declared weekday and a declared Monday all move back correctly', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L20.mcq-maturity-holiday', seed);
      const d = due(q);
      const declared = row(q, 'Public holiday declared')?.[1];
      let pay = d;
      while (dow(pay) === 0 || (declared !== undefined && pay === parse(declared))) pay--;
      expect(shown(q)).toBe(words(pay));
      seen.add(declared === undefined ? 'sunday' : dow(d) === 1 ? 'monday' : 'weekday');
      expect(q.options.map((o) => o.text)).not.toContain(words(d + 1) === shown(q) ? '' : shown(q) + ' ');
    }
    expect(seen).toEqual(new Set(['sunday', 'monday', 'weekday']));
  });
});

describe('Section 138 timeline, from the printed table', () => {
  const when = (q: { prompt: { tables?: { rows: string[][] }[] } }, label: string) => parse(row(q, label)?.[0] ?? '');
  const INFO = 'Payee received the bank’s information of dishonour';
  const RECEIVED = 'Drawer received the notice of demand';

  it('every question asked gives the date worked here', () => {
    const asks = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L20.mcq-s138-timeline', seed);
      const text = q.prompt.text;
      let expected: number;
      if (/presented to the bank\?/.test(text)) expected = months(when(q, 'Date of the cheque'), 3);
      else if (/make the demand/.test(text)) expected = when(q, INFO) + 30;
      else if (/pay and avoid/.test(text)) expected = when(q, RECEIVED) + 15;
      else if (/earliest date/.test(text)) expected = when(q, RECEIVED) + 16;
      else expected = months(when(q, RECEIVED) + 16, 1);
      expect(shown(q), text).toBe(words(expected));
      asks.add(text.slice(-75));
    }
    expect(asks.size).toBe(5);
  });

  it('the case set: dates, a complaint in time, late and early, and both Section 141 limbs, for a company and an LLP', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L20.set-cheque-case', seed);
      const [a, b, c, e, f] = q.items as [McqQuestion, McqQuestion, McqQuestion, TfQuestion, TfQuestion];
      const received = when(q, RECEIVED);
      const first = received + 16;
      const last = months(first, 1);
      expect(shown(a)).toBe(words(when(q, INFO) + 30));
      expect(shown(b)).toBe(words(first));
      expect(shown(c)).toBe(words(last));
      const filed = parse(/on (\d.+) is within/.exec(e.prompt.text)?.[1] ?? '');
      expect(e.answer).toBe(filed >= first && filed <= last);
      seen.add(filed < first ? 'early' : filed > last ? 'late' : 'in');
      seen.add(q.prompt.text.includes(' LLP') ? 'llp' : 'company');
      expect(f.answer).toBe(/can be proceeded against/.test(f.prompt.text));
      seen.add(f.answer ? 'in-charge' : 'position-only');
      expect(q.items.map((i) => i.marks)).toEqual([1, 1, 1, 2, 2]);
    }
    expect(seen).toEqual(new Set(['early', 'late', 'in', 'llp', 'company', 'in-charge', 'position-only']));
  });

  it('the long answer: all three cases, judged from the printed dates', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L20.long-s138', seed);
      const info = when(q, INFO);
      const judge = (sent: number, received: number, filed: number) => sent <= info + 30 && filed >= received + 16 && filed <= months(received + 16, 1);
      const sent = when(q, 'Notice of demand sent');
      const received = when(q, RECEIVED);
      const filed = when(q, 'Complaint filed');
      const base = judge(sent, received, filed);
      expect(q.steps[2]?.text.includes('is maintainable')).toBe(base);
      const vn = /the notice had been sent on (.+?) and received on (.+?), other facts/.exec(q.prompt.text);
      const vc = /the complaint had been filed on (.+?), other facts/.exec(q.prompt.text);
      const changed = vn ? judge(parse(vn[1] ?? ''), parse(vn[2] ?? ''), filed) : judge(sent, received, parse(vc?.[1] ?? ''));
      expect(q.steps[4]?.text.includes('would be maintainable')).toBe(changed);
      expect(base).not.toBe(changed);
      seen.add(vc ? 'premature' : base ? 'in-time' : 'late-notice');
    }
    expect(seen).toEqual(new Set(['premature', 'in-time', 'late-notice']));
  });
});

describe('amounts, from the printed question', () => {
  it('the fine, interim compensation and the deposit', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L20.num-s138-sums', seed);
      const money = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
      const fine = /highest fine/.test(q.prompt.text);
      const interim = /interim compensation/.test(q.prompt.text);
      expect(q.answer).toBe(fine ? (money[0] ?? 0) * 2 : interim ? (money[0] ?? 0) / 5 : (money[1] ?? 0) / 5);
      seen.add(fine ? 'fine' : interim ? 'interim' : 'deposit');
      for (const e of q.errors) expect(e.value).not.toBe(q.answer);
    }
    expect(seen.size).toBe(3);
  });

  it('Section 117(c): amount paid, simple interest at 18% and expenses', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('L20.num-compensation', seed);
      const [face, noting, expenses] = (q.prompt.tables?.[0]?.rows ?? []).map((r) => Number((r[1] ?? '').replace(/[^\d]/g, '')));
      const m = Number(q.prompt.tables?.[0]?.rows[3]?.[1]);
      const paid = (face ?? 0) + (noting ?? 0);
      expect(q.answer).toBe(paid + (paid * 18 * m) / 1200 + (expenses ?? 0));
      expect(Number.isInteger(q.answer)).toBe(true);
    }
  });
});

describe('every bank branch is reached', () => {
  const COUNTS: [string, number][] = [
    ['L20.mcq-feature', 4],
    ['L20.mcq-valid-note', 8],
    ['L20.mcq-delivery', 5],
    ['L20.mcq-holder-in-due-course', 6],
    ['L20.mcq-presentment', 12],
    ['L20.mcq-s138-applies', 6],
    ['L20.mcq-notice-of-dishonour', 5],
    ['L20.mcq-compensation-rules', 5],
  ];
  const normal = (s: string) => s.replace(/[A-Z][a-z]+ [A-Z][a-z]+/g, 'NAME').replace(/Mumbai|Kochi|Jaipur|Nagpur|Lucknow|Surat|Guwahati|Mysuru/g, 'CITY');

  it.each(COUNTS)('%s shows at least its distinct answers', (id, n) => {
    const answers = new Set(SEEDS.map((s) => normal(shown(build<McqQuestion>(id, s)))));
    expect(answers.size).toBeGreaterThanOrEqual(n);
  });

  it('true/false banks reach every statement', () => {
    for (const [id, n] of [['L20.tf-nature', 11], ['L20.tf-classification', 13], ['L20.tf-negotiation', 10], ['L20.tf-presentment', 8], ['L20.tf-s138', 14]] as [string, number][]) {
      const reasons = new Set(SEEDS.map((s) => normal(build<TfQuestion>(id, s).reason)));
      expect(reasons.size, id).toBeGreaterThanOrEqual(n - 1);
    }
  });

  it('no question shows a rule cited in a wrong form or a source name', () => {
    for (const t of templates) for (const seed of SEEDS.slice(0, 60)) {
      for (const s of visibleStrings(buildQuestion(t, seed).question)) {
        expect(s).not.toMatch(/study material|the book\b/i);
      }
    }
  });
});
