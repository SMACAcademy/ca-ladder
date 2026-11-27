import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q21';
import { loadDenylist } from '../../../scripts/audit-originality';
import { mark } from '@/play/marking';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q21.range-coefficient', 'easy', 'c1'],
  ['Q21.qd-from-quartiles', 'easy', 'c2'],
  ['Q21.qd-coefficient', 'easy', 'c2'],
  ['Q21.md-about-mean', 'easy', 'c3'],
  ['Q21.sd-raw-data', 'easy', 'c4'],
  ['Q21.variance-raw-data', 'easy', 'c4'],
  ['Q21.sd-two-values', 'easy', 'c4'],
  ['Q21.sd-change-origin-scale', 'easy', 'c6'],
  ['Q21.origin-scale-effect', 'easy', 'c6'],
  ['Q21.cv-from-summary', 'easy', 'c7'],
  ['Q21.dispersion-properties', 'easy', 'c8'],
  ['Q21.range-grouped-boundaries', 'medium', 'c1'],
  ['Q21.range-largest-from-coefficient', 'medium', 'c1'],
  ['Q21.qd-raw-data', 'medium', 'c2'],
  ['Q21.md-about-median', 'medium', 'c3'],
  ['Q21.md-coefficient', 'medium', 'c3'],
  ['Q21.sd-from-sums', 'medium', 'c4'],
  ['Q21.sd-assumed-mean', 'medium', 'c4'],
  ['Q21.sd-discrete-frequency', 'medium', 'c4'],
  ['Q21.combined-sd-equal-means', 'medium', 'c5'],
  ['Q21.variance-coded-data', 'medium', 'c6'],
  ['Q21.spread-after-conversion', 'medium', 'c6'],
  ['Q21.cv-raw-data', 'medium', 'c7'],
  ['Q21.cv-compare-consistency', 'medium', 'c7'],
  ['Q21.sd-first-n-natural', 'medium', 'c8'],
  ['Q21.relation-sd-md-qd', 'medium', 'c8'],
  ['Q21.qd-grouped', 'complex', 'c2'],
  ['Q21.qd-quartile-from-coefficient', 'complex', 'c2'],
  ['Q21.md-discrete-frequency', 'complex', 'c3'],
  ['Q21.sd-step-deviation-grouped', 'complex', 'c4'],
  ['Q21.sd-corrected-observation', 'complex', 'c4'],
  ['Q21.combined-sd', 'complex', 'c5'],
  ['Q21.combined-sd-missing-group', 'complex', 'c5'],
  ['Q21.cv-after-change', 'complex', 'c6'],
  ['Q21.cv-from-sums', 'complex', 'c7'],
];

/** Templates whose options are words rather than a single figure. */
const TEXT_OPTIONS = new Set(['Q21.origin-scale-effect', 'Q21.dispersion-properties', 'Q21.cv-compare-consistency']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
/** First number in a string such as '12.50%', '1,250' or '−36'. */
const num = (s: string | undefined) => {
  const m = /(−)?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace('−', '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
/** The figures of the data line (the last line of the prompt). */
const data = (q: McqQuestion) => {
  const last = q.prompt.text.split('\n').at(-1) ?? '';
  return last.slice(last.lastIndexOf(': ') + 2).split(', ').map(num);
};
const rows = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const round2 = (x: number) => Math.round(x * 100 + 1e-9) / 100;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Population standard deviation by the two-pass definition. */
const popSd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
};

/** Shape of an option's figure: decimals and the suffix after it. */
function shape(text: string): string {
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  return `${(m?.[1] ?? '').length}|${m ? text.slice((m.index ?? 0) + m[0].length) : text}`;
}

describe('Q21 dispersion generators', () => {
  it('Q21 has 35 templates as planned', () => {
    expect(templates).toHaveLength(35);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q21');
      expect(t.marks, id).toBe(1);
    }
  });

  it('all Q21 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q21 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('every option list shows its figures in one format', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toHaveLength(1);
    }, 100);
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('states the population form whenever a standard deviation or variance is worked out from data', () => {
    const fromData = templates.filter((t) => /^Q21\.(sd-|variance-raw|combined|cv-raw|cv-from-sums|md-coefficient)/.test(t.id) && t.id !== 'Q21.sd-change-origin-scale');
    expect(fromData.length).toBeGreaterThanOrEqual(13);
    for (const t of fromData) {
      for (let seed = 1; seed <= 20; seed++) {
        expect(build(t.id, seed).conventions.join(' '), t.id).toMatch(/population form: divide by the number of observations/);
      }
    }
  });

  it('states the rounding in every template whose answer can need it', () => {
    const rounded = PLAN.map(([id]) => id).filter(
      (id) => !TEXT_OPTIONS.has(id) && !['Q21.qd-from-quartiles', 'Q21.qd-raw-data', 'Q21.sd-two-values', 'Q21.sd-change-origin-scale', 'Q21.range-largest-from-coefficient', 'Q21.qd-quartile-from-coefficient', 'Q21.relation-sd-md-qd'].includes(id),
    );
    expect(rounded).toHaveLength(25);
    for (const id of rounded) {
      for (let seed = 1; seed <= 50; seed++) expect(build(id, seed).conventions.join(' '), `${id} seed ${seed}`).toMatch(/correct to two decimal places/);
    }
  });

  it('templates with exact answers add a rounding note only when a wrong option was rounded', () => {
    for (const id of ['Q21.qd-raw-data', 'Q21.sd-two-values', 'Q21.range-largest-from-coefficient', 'Q21.relation-sd-md-qd']) {
      for (let seed = 1; seed <= 50; seed++) {
        const q = build(id, seed);
        const note = q.conventions.some((c) => /rounded to/.test(c));
        // The answer itself is always exact as shown.
        expect(q.conventions.join(' '), id).not.toMatch(/correct to two decimal places/);
        if (!note) for (const o of q.options) expect(num(o.text) * 100 - Math.round(num(o.text) * 100), `${id} seed ${seed}`).toBeCloseTo(0, 9);
      }
    }
  });

  it('never needs a later topic: no probability, normal tables or correlation in the text', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/probabilit|normal distribution|correlation|regression|binomial|poisson/i);
    });
  });

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          if (answer > 0 && v > 0) {
            expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
            expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
          }
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        const k = values.filter((v) => v < answer).length;
        tally[k] = (tally[k] ?? 0) + 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  // ------------------------------------------------------------ hand checks from the printed question

  it('range-coefficient, md-about-mean and sd-raw-data agree with a fresh working of the data line', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q21.range-coefficient', seed);
      let xs = data(q);
      const L = Math.max(...xs);
      const S = Math.min(...xs);
      expect(answerText(q)).toBe(`${round2(((L - S) / (L + S)) * 100).toFixed(2)}%`);
      // The extremes are never first or last in the list, so the key slip is a real one.
      expect([xs[0], xs.at(-1)]).not.toContain(L);
      expect([xs[0], xs.at(-1)]).not.toContain(S);

      q = build('Q21.md-about-mean', seed);
      xs = data(q);
      const m = mean(xs);
      expect(Number.isInteger(m)).toBe(true);
      expect(answerText(q)).toBe(round2(xs.reduce((a, x) => a + Math.abs(x - m), 0) / xs.length).toFixed(2));

      q = build('Q21.sd-raw-data', seed);
      expect(answerText(q)).toBe(round2(popSd(data(q))).toFixed(2));
    }
  });

  it('qd-raw-data uses the (n + 1) ÷ 4 positions of the ordered figures', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q21.qd-raw-data', seed);
      const s = [...data(q)].sort((a, b) => a - b);
      const p = (s.length + 1) / 4;
      expect(Number.isInteger(p)).toBe(true);
      expect(num(answerText(q))).toBe(((s[3 * p - 1] as number) - (s[p - 1] as number)) / 2);
    }
  });

  it('qd-grouped and sd-step-deviation-grouped agree with a fresh working of the table', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q21.qd-grouped', seed);
      let table = rows(q).map((r) => ({ lo: num(r[0]), up: num((r[0] ?? '').split('–')[1]), f: num(r[1]) }));
      const N = table.reduce((a, r) => a + r.f, 0);
      expect(N % 4).toBe(0);
      const quartile = (t: number) => {
        let cf = 0;
        for (const r of table) {
          if (cf + r.f >= t) return r.lo + ((t - cf) / r.f) * (r.up - r.lo);
          cf += r.f;
        }
        return NaN;
      };
      expect(answerText(q)).toBe(round2((quartile((3 * N) / 4) - quartile(N / 4)) / 2).toFixed(2));

      q = build('Q21.sd-step-deviation-grouped', seed);
      table = rows(q).map((r) => ({ lo: num(r[0]), up: num((r[0] ?? '').split('–')[1]), f: num(r[1]) }));
      const all = table.flatMap((r) => Array.from({ length: r.f }, () => (r.lo + r.up) / 2));
      expect(answerText(q)).toBe(round2(popSd(all)).toFixed(2));
    }
  });

  it('combined-sd agrees with the standard deviation of a pooled list built to the same summary', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q21.combined-sd', seed);
      // A group of n figures with exactly the printed mean and SD: an even count split at mean ± sd;
      // for an odd count, one figure at the mean and the rest split at mean ± sd × √(n ÷ (n − 1)).
      const pooled = rows(q).flatMap((r) => {
        const [n, m, s] = r.slice(1).map(num) as [number, number, number];
        if (n % 2 === 0) return Array.from({ length: n }, (_, i) => (i % 2 === 0 ? m - s : m + s));
        const w = s * Math.sqrt(n / (n - 1));
        return [m, ...Array.from({ length: n - 1 }, (_, i) => (i % 2 === 0 ? m - w : m + w))];
      });
      expect(answerText(q)).toBe(round2(popSd(pooled)).toFixed(2));
    }
  });

  it('sd-corrected-observation agrees with a list rebuilt from the summary', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q21.sd-corrected-observation', seed);
      const t = q.prompt.text;
      const [m, s] = (/worked out as (\d+) and (\d+)/.exec(t)?.slice(1) ?? []).map(Number) as [number, number];
      const [a, b] = (/copied as (\d+) instead of (\d+)/.exec(t)?.slice(1) ?? []).map(Number) as [number, number];
      const n = Number(/(\d+) (?:students|parcels|days|players)/.exec(t)?.[1]);
      const sx = n * m - a + b;
      const sxx = n * (s * s + m * m) - a * a + b * b;
      expect(answerText(q)).toBe(round2(Math.sqrt(sxx / n - (sx / n) ** 2)).toFixed(2));
    }
  });

  it('cv-compare always pits a lower standard deviation against a lower coefficient of variation', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q21.cv-compare-consistency', seed);
      const people = rows(q).map((r) => ({ name: r[0] ?? '', m: num(r[1]), s: num(r[2]) }));
      const [p, r] = people as [{ name: string; m: number; s: number }, { name: string; m: number; s: number }];
      const lowerSd = p.s < r.s ? p : r;
      const lowerCv = p.s / p.m < r.s / r.m ? p : r;
      expect(lowerSd.name).not.toBe(lowerCv.name);
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
      expect(key).toMatch(/standard deviation/);
      const wanted = /less consistent/.test(q.prompt.text) ? (lowerCv === p ? r : p) : lowerCv;
      expect(answerText(q).startsWith(`${wanted.name},`)).toBe(true);
    }
  });

  it('origin-scale-effect: the constant never changes a spread, and the variance takes b²', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q21.origin-scale-effect', seed);
      const b = num(/multiplied by ([−\d]+)/.exec(q.prompt.text)?.[1]);
      const variance = /What happens to the variance\?/.test(q.prompt.text);
      expect(answerText(q)).toBe(`It is multiplied by ${variance ? b * b : Math.abs(b)}`);
      expect(answerText(q)).not.toMatch(/increased|decreased/);
    }
  });

  it('keeps the figures believable', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      for (const s of [q.prompt.text, answerText(q)]) {
        for (const m of s.matchAll(/(\d+(?:\.\d+)?)%/g)) expect(Number(m[1]), where).toBeLessThanOrEqual(100);
      }
      if (/Marks out of 50/.test(q.prompt.text)) for (const x of data(q)) expect(x, where).toBeLessThanOrEqual(50);
      if (/Marks out of 20/.test(q.prompt.text)) for (const x of data(q)) expect(x, where).toBeLessThanOrEqual(20);
    });
  });
});
