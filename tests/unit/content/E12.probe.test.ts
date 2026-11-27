/**
 * Examiner probe for E12, written from the printed questions and an independent reading of the
 * chapter. It runs seeds beyond the report, forces every scene, statement, item and branch, checks
 * the classifications against lists kept here rather than in the generators, and measures the
 * clearance of the lesson diagram's labels from its curves.
 */
import { describe, expect, it } from 'vitest';
import type { LessonBlock, McqQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { pack } from '@/content/E/E12.pack';
import { templates } from '@/generators/E/E12';
import { BUSINESSES, CYCLICAL, DECISION_CASES, HISTORY_CASES, HISTORY_TF, STEADIER } from '@/generators/E/E12.business';
import { CAUSES, EXTERNAL_CASES, INTERNAL_CASES } from '@/generators/E/E12.causes';
import { MEANING_TF, PHASE_CASES, PHASE_STATEMENTS, PHASES } from '@/generators/E/E12.phases';
import { FEATURE_STATEMENTS, FEATURE_TF, INDICATOR_CASES } from '@/generators/E/E12.signals';

const FROM = 1000;
const TO = 1400;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function byId(name: string): Template {
  const t = templates.find((x) => x.id === `E12.${name}`);
  if (!t) throw new Error(name);
  return t;
}
const eachMcq = (name: string, fn: (q: McqQuestion, seed: number) => void) => {
  for (let seed = FROM; seed <= TO; seed++) fn(buildQuestion(byId(name), seed).question as McqQuestion, seed);
};
const answer = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const mistakeFor = (q: McqQuestion, text: string) => q.errors.find((e) => optionOf(q, e.value) === text)?.mistake;

// Transcribed by the examiner from the chapter's own lists. A name listed under two kinds is left out.
const KINDS: Record<string, string[]> = {
  leading: ['New orders for plant and equipment', 'Building permits for private houses', 'An index of consumer confidence', 'The growth rate of money', 'New orders for consumer goods'],
  lagging: ['The unemployment rate', 'Labour cost per unit of output', 'Commercial lending activity'],
  coincident: ['Gross Domestic Product', 'Industrial production', 'Retail sales', 'Personal income'],
};
const SIDES: Record<string, string[]> = {
  internal: ['Fluctuations in aggregate effective demand', 'Fluctuations in investment', 'Variations in government spending', 'Monetary and fiscal policy', 'Changes in the supply of money', 'Optimism and pessimism among business people'],
  external: ['War', 'Post-war reconstruction', 'Technology shocks', 'Natural factors such as weather cycles', 'Population growth'],
};

describe('E12 examiner probe', () => {
  it('phase-order: next phase over seeds 1000 to 1400, all four phases, each slip exact', () => {
    const order = ['Expansion', 'Peak', 'Contraction', 'Trough'];
    const seen = new Set<string>();
    eachMcq('phase-order', (q) => {
      const i = order.findIndex((p) => q.prompt.text.includes(`the ${p.toLowerCase()} phase`));
      seen.add(order[i] as string);
      expect(answer(q)).toBe(order[(i + 1) % 4]);
      expect(mistakeFor(q, order[(i + 3) % 4] as string)).toBe('Read the cycle backwards.');
      expect(mistakeFor(q, order[(i + 2) % 4] as string)).toBe('Jumped over a phase.');
      expect(mistakeFor(q, order[i] as string)).toBe('Thought the economy starts the same phase over.');
    });
    expect(seen.size).toBe(4);
  });

  it('indicator-timing: the kind comes from the two months alone, on every branch and both directions', () => {
    const seen = new Set<string>();
    eachMcq('indicator-timing', (q) => {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const out = MONTHS.indexOf(rows[0]?.[1] ?? '');
      const ser = MONTHS.indexOf(rows[1]?.[1] ?? '');
      expect(out).toBeGreaterThanOrEqual(0);
      expect(ser).toBeGreaterThanOrEqual(0);
      const kind = ser < out ? 'leading' : ser > out ? 'lagging' : 'coincident';
      seen.add(`${kind}:${q.prompt.tables?.[0]?.head[1]}`);
      expect(answer(q).toLowerCase()).toContain(`a ${kind} indicator`);
      const gap = Math.abs(ser - out);
      if (kind !== 'coincident') expect(q.explanation).toContain(`${gap} months`);
      expect(q.options.filter((o) => o.text.startsWith('Not an indicator'))).toHaveLength(1);
    });
    expect(seen.size).toBe(6);
  });

  it('indicator-kind: exactly one option of the kind asked, from the examiner’s own lists', () => {
    const seen = new Set<string>();
    eachMcq('indicator-kind', (q) => {
      const kind = /is an? (\w+) indicator\?/.exec(q.prompt.text)?.[1] ?? '';
      seen.add(kind);
      const fits = q.options.filter((o) => (KINDS[kind] ?? []).includes(o.text));
      expect(fits.map((o) => o.text)).toEqual([answer(q)]);
      expect(q.options.every((o) => Object.values(KINDS).flat().includes(o.text))).toBe(true);
    });
    expect(seen.size).toBe(3);
  });

  it('internal-or-external: exactly one option of the side asked, from the examiner’s own lists', () => {
    eachMcq('internal-or-external', (q) => {
      const side = /is an (\w+) \(/.exec(q.prompt.text)?.[1] ?? '';
      expect(q.options.filter((o) => (SIDES[side] ?? []).includes(o.text)).map((o) => o.text)).toEqual([answer(q)]);
    });
  });

  it('innovation is never classed as internal or external, and is never set against a technology shock', () => {
    eachMcq('internal-or-external', (q) => {
      for (const o of q.options) expect(o.text).not.toMatch(/innovation/i);
    });
    eachMcq('cause-scene', (q) => {
      for (const o of q.options) expect(o.text).not.toMatch(/innovation/i);
    });
  });

  it('cyclical-business: one option of the side asked, both asks reached', () => {
    const seen = new Set<string>();
    eachMcq('cyclical-business', (q) => {
      const side = q.prompt.text.includes('cyclical business') ? CYCLICAL : STEADIER;
      seen.add(side);
      const sides = q.options.map((o) => BUSINESSES.find((b) => b.text === o.text)?.side);
      expect(sides.filter((s) => s === side)).toHaveLength(1);
      expect(BUSINESSES.find((b) => b.text === answer(q))?.side).toBe(side);
    });
    expect(seen.size).toBe(2);
  });

  it('every scene is reached, with no barred category offered and the key shown', () => {
    for (const [name, list] of [
      ['phase-scene', PHASES],
      ['cause-scene', CAUSES],
    ] as const) {
      const scenes = new Set<string>();
      eachMcq(name, (q) => {
        const scene = q.prompt.text.split('\n\n')[0] ?? '';
        scenes.add(scene);
        const owner = list.find((c) => c.scenes.includes(scene));
        expect(owner?.name).toBe(answer(q));
        for (const b of owner?.alsoFits ?? []) expect(q.options.map((o) => o.text)).not.toContain(b);
        expect(q.errors.find((e) => e.key === true)?.mistake).toContain(owner?.confused ?? '?');
      });
      expect(scenes.size, name).toBe(list.flatMap((c) => c.scenes).length);
    }
  });

  it('every statement is reached as the answer of its own verdict', () => {
    for (const [name, list] of [
      ['phase-statements', PHASE_STATEMENTS],
      ['feature-statements', FEATURE_STATEMENTS],
    ] as const) {
      const hit = new Set<string>();
      eachMcq(name, (q) => {
        const ask = q.prompt.text.endsWith('Which of these statements is correct?');
        const s = list.find((x) => x.text === answer(q));
        expect(s?.truth).toBe(ask);
        hit.add(answer(q));
      });
      expect(hit.size, name).toBe(list.length);
    }
    for (const [name, list] of [
      ['tf-meaning', MEANING_TF],
      ['tf-features', FEATURE_TF],
      ['tf-history', HISTORY_TF],
    ] as const) {
      const hit = new Set<string>();
      for (let seed = FROM; seed <= TO; seed++) {
        const q = buildQuestion(byId(name), seed).question as TfQuestion;
        const s = list.find((x) => q.prompt.text.includes(`“${x.text}”`));
        expect(s?.truth).toBe(q.answer);
        hit.add(s?.text ?? '');
      }
      expect(hit.size, name).toBe(list.length);
    }
  });

  it('hand-made items: all reached, the key shown, and the right option not given away by its form', () => {
    for (const [name, list] of [
      ['phase-reasoning', PHASE_CASES],
      ['indicator-reasoning', INDICATOR_CASES],
      ['internal-cause-reasoning', INTERNAL_CASES],
      ['external-cause-reasoning', EXTERNAL_CASES],
      ['history-reasoning', HISTORY_CASES],
      ['decision-reasoning', DECISION_CASES],
    ] as const) {
      const hit = new Set<string>();
      eachMcq(name, (q) => {
        hit.add(q.prompt.text);
        const item = list.find((i) => i.prompt === q.prompt.text);
        expect(answer(q)).toBe(item?.correct);
        const key = item?.wrong.find((w) => w.key === true)?.value;
        expect(q.options.map((o) => o.text)).toContain(key);
        const because = q.options.filter((o) => o.text.startsWith('Because')).length;
        if (because >= 3) expect(because, q.prompt.text).toBe(4);
      });
      expect(hit.size, name).toBe(list.length);
    }
  });

  it('the turning-point question: all three kinds are taught together and the answer is all three', () => {
    const item = INDICATOR_CASES.find((i) => i.prompt.includes('first warning to its final confirmation'));
    expect(item?.correct).toMatch(/Leading, coincident and lagging/);
    const md = pack.lesson.flatMap((b: LessonBlock) => (b.type === 'why' ? [b.md] : [])).join(' ');
    expect(md).toContain('read the three kinds together');
    expect(pack.cards.some((c) => c.conceptId === 'c4' && /leading, coincident and lagging/i.test(c.back))).toBe(true);
  });

  it('no percentage or statistic is printed, and years stay in the history questions', () => {
    for (const t of templates) {
      for (let seed = FROM; seed < FROM + 120; seed++) {
        const q: Question = buildQuestion(t, seed).question;
        const text = JSON.stringify(q);
        expect(text, t.id).not.toMatch(/\d\s?%/);
        if (t.conceptId !== 'c8') expect(text, t.id).not.toMatch(/\b(19|20)\d{2}\b/);
      }
    }
    expect(JSON.stringify(pack)).not.toMatch(/\d\s?%/);
  });

  it('the diagram: each label clears both curves and the axes, at a generous text width', () => {
    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    const vb = /viewBox="0 0 (\d+) (\d+)"/.exec(diagram.svg);
    const [W, H] = [Number(vb?.[1]), Number(vb?.[2])];
    const d = /<path d="([^"]+)"/.exec(diagram.svg)?.[1] ?? '';
    const nums = [...d.matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));
    const pts: [number, number][] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i] as number, nums[i + 1] as number]);
    const curve: [number, number][] = [];
    for (let s = 0; s + 3 < pts.length; s += 3) {
      const [a, b, c, e] = pts.slice(s, s + 4) as [[number, number], [number, number], [number, number], [number, number]];
      for (let k = 0; k <= 400; k++) {
        const t = k / 400;
        const u = 1 - t;
        curve.push([0, 1].map((i) => u ** 3 * (a[i] as number) + 3 * u * u * t * (b[i] as number) + 3 * u * t * t * (c[i] as number) + t ** 3 * (e[i] as number)) as [number, number]);
      }
    }
    const trend = /<line x1="(\d+)" y1="(\d+)" x2="(\d+)" y2="(\d+)"[^>]*stroke-dasharray/.exec(diagram.svg);
    const [tx1, ty1, tx2, ty2] = [Number(trend?.[1]), Number(trend?.[2]), Number(trend?.[3]), Number(trend?.[4])];
    for (let k = 0; k <= 400; k++) curve.push([tx1 + ((tx2 - tx1) * k) / 400, ty1 + ((ty2 - ty1) * k) / 400]);

    const labels = [...diagram.svg.matchAll(/<text x="(\d+)" y="(\d+)" text-anchor="(\w+)">(\w+)<\/text>/g)];
    expect(labels.map((m) => m[4])).toEqual(['Peak', 'Trough', 'Expansion', 'Contraction', 'Trend', 'Time', 'Activity']);
    for (const m of labels) {
      const [x, y, anchor, text] = [Number(m[1]), Number(m[2]), m[3], m[4] as string];
      const width = text.length * 13 * 0.58;
      const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
      const [right, top, bottom] = [left + width, y - 11, y + 3];
      expect(left, text).toBeGreaterThanOrEqual(0);
      expect(right, text).toBeLessThanOrEqual(W);
      expect(bottom, text).toBeLessThanOrEqual(H);
      if (text === 'Time' || text === 'Activity') continue; // These two sit on the axes they name.
      for (const [px, py] of curve) {
        const dx = Math.max(left - px, 0, px - right);
        const dy = Math.max(top - py, 0, py - bottom);
        expect(Math.hypot(dx, dy), text).toBeGreaterThan(2.5);
      }
    }
    // The wave swings above and below the trend, so the trend is the line it runs around.
    const onTrend = (x: number) => ty1 + ((ty2 - ty1) * (x - tx1)) / (tx2 - tx1);
    expect(62).toBeLessThan(onTrend(115));
    expect(168).toBeGreaterThan(onTrend(205));
    expect(42).toBeLessThan(onTrend(300));
  });
});
