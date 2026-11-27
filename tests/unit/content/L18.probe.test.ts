/**
 * Examiner probe for L18: seeds 1000 to 1400 of every template, answers worked out again from the
 * printed question by rules written here, and every branch of each generator forced to appear.
 * Limits are written out here on purpose, so a change to the facts module shows up as a failure.
 */
import { describe, expect, it } from 'vitest';
import { factEntry } from '@/content/facts';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/L/L18';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const C = 25;
const T = 40;
const DAYS = 120;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (t === undefined) throw new Error(id);
  return buildQuestion(t, seed).question as Q;
}

const shown = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const money = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));

function classify(c: number, t: number): string {
  if (c > C && t > T) return 'It is not a small LLP: both its contribution and its turnover are above the limit';
  if (c > C) return 'It is not a small LLP: its contribution is above the limit';
  return t > T ? 'It is not a small LLP: its turnover is above the limit' : 'It is a small LLP';
}

const toUtc = (words: string) => {
  const m = /(\d+) (\w+) (\d{4})/.exec(words);
  if (m === null) throw new Error(words);
  return Date.UTC(Number(m[3]), MONTHS.indexOf(m[2] ?? ''), Number(m[1]));
};

const plusMonths = (utc: number, n: number) => {
  const d = new Date(utc);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, d.getUTCDate());
};

describe('L18 examiner probe', () => {
  it('the limits the questions use are the limits ruled in force', () => {
    expect(factEntry('smallLlpContributionMaxLakh', '2027-01-03')).toEqual({ from: '2022-04-01', value: C });
    expect(factEntry('smallLlpTurnoverMaxLakh', '2027-01-03')).toEqual({ from: '2022-04-01', value: T });
    expect(factEntry('llpResidentMinDays', '2027-01-03')).toEqual({ from: '2022-04-01', value: DAYS });
  });

  it('no question or answer shows the superseded stay', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 120)) expect(JSON.stringify(buildQuestion(t, seed).question), t.id).not.toMatch(/\b182\b|eighty-two/);
    }
  });

  it('mcq-small-llp: every class, recomputed from the table', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L18.mcq-small-llp', seed);
      const row = q.prompt.tables?.[0]?.rows[0] ?? [];
      const want = classify(money(row[1]), money(row[2]));
      expect(shown(q), `seed ${seed}`).toBe(want);
      seen.add(want);
      const key = q.errors.find((e) => e.key === true);
      expect(key?.mistake).toMatch(want === 'It is a small LLP' ? /equal to the limit|contribution limit/ : /₹ 5 crore and ₹ 50 crore/);
    }
    expect(seen.size).toBe(4);
  });

  it('mcq-small-llp key slip: turnover against the contribution limit is exactly that slip', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L18.mcq-small-llp', seed);
      const row = q.prompt.tables?.[0]?.rows[0] ?? [];
      const key = q.errors.find((e) => e.key === true);
      if (key?.mistake === 'Compared the turnover with the contribution limit.') {
        expect(money(row[2])).toBeGreaterThan(C);
        expect(money(row[2])).toBeLessThanOrEqual(T);
      }
    }
  });

  it('set-small-case: all parts, recomputed from the table', () => {
    const adds = new Set<boolean>();
    const claims = new Set<boolean>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L18.set-small-case', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(rows.filter((r) => classify(money(r[1]), money(r[2])) === 'It is a small LLP')).toHaveLength(1);
      q.items.slice(0, 3).forEach((item, i) => expect(shown(item as McqQuestion)).toBe(classify(money(rows[i]?.[1]), money(rows[i]?.[2]))));
      const fresh = q.items[3] as TfQuestion;
      const m = /brings ₹ (\d+) lakh of contribution into (.+ LLP)\. Turnover/.exec(fresh.prompt.text);
      const row = rows.find((r) => r[0] === m?.[2]);
      expect(fresh.answer).toBe(money(row?.[1]) + Number(m?.[1]) <= C);
      adds.add(fresh.answer);
      const claim = q.items[4] as TfQuestion;
      const who = rows.find((r) => claim.prompt.text.includes(`${r[0]} can claim`));
      expect(claim.answer).toBe(classify(money(who?.[1]), money(who?.[2])) === 'It is a small LLP');
      claims.add(claim.answer);
    }
    expect([adds.size, claims.size]).toEqual([2, 2]);
  });

  it('long-small: both limbs and both variations, recomputed from the prompt', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L18.long-small', seed);
      const m = /contribution of ₹ (\d+) lakh\..* is ₹ (\d+) lakh\./s.exec(q.prompt.text);
      const c = Number(m?.[1]);
      const t = Number(m?.[2]);
      const vc = /if its contribution were ₹ (\d+) lakh/.exec(q.prompt.text);
      const vt = /turnover for that year were ₹ (\d+) lakh/.exec(q.prompt.text);
      const small = c <= C && t <= T;
      const vSmall = (vc ? Number(vc[1]) : c) <= C && (vt ? Number(vt[1]) : t) <= T;
      expect(q.steps[2]?.text.endsWith(small ? ' is a small LLP.' : ' is not a small LLP.')).toBe(true);
      expect(q.steps[4]?.text.endsWith(vSmall ? ' would be a small LLP.' : ' would not be a small LLP.')).toBe(true);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      seen.add(`${vc ? 'c' : 't'}:${small}:${vSmall}`);
    }
    expect(seen).toEqual(new Set(['c:true:false', 'c:false:true', 'c:false:false', 't:true:false', 't:false:true', 't:false:false']));
  });

  it('mcq-designated: every case, recomputed from the table', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L18.mcq-designated', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const people = rows.filter((r) => r[1] !== 'Body corporate partner');
      const want = people.length < 2 ? 'No, they include fewer than 2 individuals' : people.some((r) => Number(r[2]) >= DAYS) ? 'Yes, the persons named meet it' : 'No, none of them is resident in India';
      expect(shown(q), `seed ${seed}`).toBe(want);
      seen.add(`${want}:${rows.some((r) => r[1]?.startsWith('Individual nominee'))}`);
      expect(q.prompt.text).toContain('without regard to Section 9');
    }
    expect(seen.size).toBe(4);
  });

  it('long-designated: every variation, recomputed from the prompt', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L18.long-designated', seed);
      const m = /year (.+?) stayed in India for (\d+) days and (.+?) for (\d+) days\./.exec(q.prompt.text);
      const d1 = Number(m?.[2]);
      const d2 = Number(m?.[4]);
      const base = Math.max(d1, d2) >= DAYS;
      expect(q.steps[2]?.text).toContain(base ? 'meet the requirement' : 'do not meet the requirement');
      const b = q.prompt.text.split('(b)')[1] ?? '';
      const vd = /had stayed in India for (\d+) days/.exec(b);
      const vn = /who stayed in India for (\d+) days/.exec(b);
      if (vd) expect(q.steps[4]?.text).toContain(Math.max(Number(vd[1]), d2) >= DAYS ? 'would meet' : 'would not meet');
      else if (vn) expect(q.steps[4]?.text).toContain(Math.max(Number(vn[1]), d1) >= DAYS ? 'would meet' : 'would not meet');
      else expect(q.steps[4]?.text).toContain('each partner of the LLP would be deemed');
      seen.add(`${vd ? 'days' : vn ? 'nominee' : 'vacancy'}:${base}`);
    }
    expect(seen.size).toBe(6);
  });

  it('set-name-case: dates recomputed, the company shares the LLP name, both verdicts appear', () => {
    const notices = new Set<boolean>();
    const marks = new Set<boolean>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L18.set-name-case', seed);
      const m = /^(.+) LLP was incorporated on (.+?)\. (.+) Limited, a company.* On (.+?) the Central Government directed/.exec(q.prompt.text);
      expect(m?.[1]).toBe(m?.[3]);
      const incorporated = toUtc(m?.[2] ?? '');
      const direction = toUtc(m?.[4] ?? '');
      expect(direction).toBeGreaterThan(incorporated);
      const deadline = q.items[1] as McqQuestion;
      expect(toUtc(shown(deadline))).toBe(plusMonths(direction, 3));
      expect(shown(q.items[0] as McqQuestion)).toBe('Section 17');
      const notice = q.items[2] as TfQuestion;
      const n = /on (\d+ \w+ \d{4}) and gives notice .* on (\d+ \w+ \d{4})\./.exec(notice.prompt.text);
      const gap = (toUtc(n?.[2] ?? '') - toUtc(n?.[1] ?? '')) / 86400000;
      expect(notice.answer).toBe(gap <= 15);
      expect(toUtc(n?.[1] ?? '')).toBeLessThan(plusMonths(direction, 3));
      notices.add(notice.answer);
      const mark = q.items[3] as TfQuestion;
      const a = /applied against the name on (\d+ \w+ \d{4}),/.exec(mark.prompt.text);
      expect(mark.answer).toBe(toUtc(a?.[1] ?? '') <= plusMonths(incorporated, 36));
      marks.add(mark.answer);
    }
    expect([notices.size, marks.size]).toEqual([2, 2]);
  });

  it('mcq-incorporation-order: the order follows the steps, whatever the labels', () => {
    const rank = ['Have the proposed name', 'Subscribe the incorporation', 'Receive the certificate', 'File the LLP agreement'];
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L18.mcq-incorporation-order', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const order = rank.map((r) => rows.find((x) => x[1]?.startsWith(r))?.[0]).join(', ');
      expect(shown(q)).toBe(order);
    }
  });

  it('mcq-compare-match: the pairing, from a table of the features written here', () => {
    const form: [RegExp, string][] = [
      [/not of the other partners|Named partners|no shares/, 'A'],
      [/agent of the other partners|without any registration|without limit|A minor/, 'B'],
      [/Board of directors|memorandum and articles/, 'C'],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L18.mcq-compare-match', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const want = rows.map((r, i) => `${i + 1}-${form.find(([re]) => re.test(r[1] ?? ''))?.[1]}`).join(', ');
      expect(shown(q), `seed ${seed}`).toBe(want);
      rows.forEach((r) => seen.add(r[1] ?? ''));
    }
    expect(seen.size).toBe(9);
  });

  it('every banked template shows every scenario or statement, and both verdicts where it has them', () => {
    const sizes: [string, number][] = [
      ['L18.mcq-feature', 4],
      ['L18.mcq-liability', 3],
      ['L18.mcq-partner-eligible', 5],
      ['L18.mcq-name-rule', 5],
      ['L18.mcq-scheme', 6],
      ['L18.mcq-compare-fact', 5],
      ['L18.tf-features', 12],
      ['L18.tf-compare', 8],
      ['L18.tf-designated', 8],
      ['L18.tf-incorporation', 12],
      ['L18.tf-name', 8],
      ['L18.tf-small', 8],
      ['L18.tf-scheme', 10],
    ];
    for (const [id, n] of sizes) {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build(id, seed);
        // The working names the rule, and each rule belongs to one scenario or statement.
        seen.add(q.working[0]?.text.replace(/[A-Z][a-z]+ [A-Z][a-z]+/g, 'X') ?? '');
      }
      expect(seen.size, id).toBe(n);
    }
  });

  it('mcq-scheme: conversion and dates, read from the printed question', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L18.mcq-scheme', seed);
      const t = q.prompt.text;
      if (t.includes('a listed company')) expect(shown(q)).toMatch(/^No,/);
      else if (t.includes('an unlisted public company')) expect(shown(q)).toBe('The Fourth Schedule');
      else if (t.includes('Private Limited')) expect(shown(q)).toBe('The Third Schedule');
      else if (t.includes('a partnership firm')) expect(shown(q)).toBe('The Second Schedule');
      else if (t.includes('no agreement')) expect(shown(q)).toBe('The First Schedule');
      else expect(shown(q)).toBe('31 March 2009');
    }
  });

  it('a late-incorporated LLP may run to the second 31 March', () => {
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('L18.tf-scheme', seed);
      const m = /incorporated on \d+ \w+ (\d{4}), may end its first financial year on 31 March (\d{4})/.exec(q.prompt.text);
      if (m !== null) {
        expect(Number(m[2])).toBe(Number(m[1]) + 2);
        expect(q.answer).toBe(true);
      }
    }
  });
});
