import { describe, expect, it } from 'vitest';
import type { McqQuestion, OptionId, Question, Response } from '@/content/types';
import type { Template } from '@/generators/api';
import { buildQuestion } from '@/generators/api';
import {
  TEXT_RULES,
  checkQuestion,
  runHarness,
  visibleStrings,
  type HarnessOptions,
} from '@/generators/harness';
import { sampleTemplates } from '@/generators/samples';
import { mark } from '@/play/marking';

const OPTS: HarnessOptions = { seeds: 300, maxRejectRate: 0.25, denylist: [] };

type McqBody = NonNullable<ReturnType<Template<McqQuestion>['generate']>>;

/** A minimal mcq template that passes every rule; `over` replaces parts of the generated body. */
function mcqFixture(over: Partial<McqBody> = {}): Template<McqQuestion> {
  return {
    id: 'FIX.mcq',
    topicId: 'FIX',
    conceptId: 'fix',
    kind: 'mcq',
    difficulty: 'easy',
    version: 1,
    marks: 1,
    generate: () => ({
      prompt: { text: 'Pick one.' },
      conventions: [],
      hints: ['Think.'],
      working: [{ title: 'Step', text: 'Do it.' }],
      explanation: 'Because.',
      options: [
        { id: 'a', text: 'One' },
        { id: 'b', text: 'Two' },
        { id: 'c', text: 'Three' },
        { id: 'd', text: 'Four' },
      ],
      answer: 'a',
      errors: [],
      ...over,
    }),
    verify: () => true,
  };
}

function rulesOf(t: Template, seeds = 5, opts: HarnessOptions = OPTS): string[] {
  return runHarness([t], { ...opts, seeds }).issues.map((i) => i.rule);
}

function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: String(q.answer) };
    case 'entry':
      return { kind: 'entry', lines: q.answer };
    case 'format':
      return { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) };
    case 'set':
      return { kind: 'set', items: q.items.map(correctResponse) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
}

describe('sample templates', () => {
  it('sample templates pass the harness over 300 seeds', () => {
    const started = performance.now();
    const report = runHarness(sampleTemplates, OPTS);
    const elapsed = performance.now() - started;
    expect(report.issues).toEqual([]);
    expect(sampleTemplates.map((t) => t.kind).sort()).toEqual([
      'entry',
      'format',
      'long',
      'mcq',
      'numeric',
      'set',
      'tf',
    ]);
    for (const t of sampleTemplates) {
      expect(report.perTemplate[t.id]?.built).toBe(300);
      expect(report.rejectRate[t.id]).toBeLessThanOrEqual(0.25);
    }
    expect(elapsed).toBeLessThan(15_000);
  });

  it('every sample varies across seeds and its correct response earns full marks', () => {
    for (const t of sampleTemplates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const { question } = buildQuestion(t, seed);
        prompts.add(JSON.stringify(question.prompt));
        const result = mark(question, correctResponse(question));
        expect(result.correct, `${t.id} seed ${seed}`).toBe(true);
        expect(result.score).toBe(result.maxScore);
      }
      expect(prompts.size, t.id).toBeGreaterThan(20);
    }
  });
});

describe('harness rules', () => {
  it('harness flags a gendered pronoun', () => {
    const t = mcqFixture({ prompt: { text: 'Check his account balance.' } });
    const issues = runHarness([t], { ...OPTS, seeds: 3 }).issues;
    expect(issues.map((i) => i.rule)).toContain('text:pronoun');
    expect(issues.every((i) => i.templateId === 'FIX.mcq')).toBe(true);
  });

  it('harness flags missing key mistake', () => {
    const t = mcqFixture({
      errors: [{ value: 'z' as OptionId, mistake: 'Forgot the years.', why: 'Time matters.', key: true }],
    });
    expect(rulesOf(t)).toContain('key-mistake-shown');
  });

  it('harness flags unstable id (Math.random)', () => {
    const t = mcqFixture();
    const base = t.generate.bind(t);
    t.generate = (rng, ctx) => {
      const g = base(rng, ctx);
      return g === null ? null : { ...g, prompt: { text: `Pick ${Math.random()}.` } };
    };
    expect(rulesOf(t)).toContain('stable-id');
  });

  it('harness flags unstable id (call counter)', () => {
    const t = mcqFixture();
    const base = t.generate.bind(t);
    let calls = 0;
    t.generate = (rng, ctx) => {
      const g = base(rng, ctx);
      calls += 1;
      return g === null ? null : { ...g, explanation: `Because ${calls}.` };
    };
    expect(rulesOf(t)).toContain('stable-id');
  });

  it('reject rate above limit is an issue', () => {
    const t = mcqFixture();
    const base = t.generate.bind(t);
    t.generate = (rng, ctx) => (rng.next() < 0.5 ? null : base(rng, ctx));
    const report = runHarness([t], { ...OPTS, seeds: 100 });
    const rate = report.rejectRate['FIX.mcq'] ?? 0;
    expect(rate).toBeGreaterThan(0.25);
    const issue = report.issues.find((i) => i.rule === 'reject-rate');
    expect(issue).toMatchObject({ templateId: 'FIX.mcq', seed: -1 });
    expect(report.perTemplate['FIX.mcq']?.built).toBe(100);
    expect(report.perTemplate['FIX.mcq']?.rejected).toBeGreaterThan(0);
  });

  it('a modest reject rate within the limit is not an issue', () => {
    const t = mcqFixture();
    const base = t.generate.bind(t);
    t.generate = (rng, ctx) => (rng.next() < 0.1 ? null : base(rng, ctx));
    const report = runHarness([t], { ...OPTS, seeds: 200 });
    expect(report.rejectRate['FIX.mcq']).toBeGreaterThan(0);
    expect(report.issues).toEqual([]);
  });

  it('a seed rejected on every attempt is reported', () => {
    const t = mcqFixture();
    t.generate = () => null;
    const report = runHarness([t], { ...OPTS, seeds: 4 });
    expect(report.issues.filter((i) => i.rule === 'seed-rejected')).toHaveLength(4);
    expect(report.perTemplate['FIX.mcq']).toEqual({ built: 0, rejected: 80 });
    expect(report.rejectRate['FIX.mcq']).toBe(1);
  });

  it('reports a generator that throws instead of crashing the run', () => {
    const t = mcqFixture();
    t.generate = () => {
      throw new Error('boom');
    };
    expect(rulesOf(t, 2)).toEqual(['build-error', 'build-error']);
  });

  it('flags a failing or throwing verify', () => {
    expect(rulesOf({ ...mcqFixture(), verify: () => false }, 2)).toEqual(['verify', 'verify']);
    const throwing = {
      ...mcqFixture(),
      verify: () => {
        throw new Error('bad');
      },
    };
    expect(rulesOf(throwing, 1)).toEqual(['verify']);
  });

  it('flags the denylist without printing the matched text', () => {
    const t = mcqFixture({ explanation: 'Because the Zorbo said so.' });
    const issues = runHarness([t], { ...OPTS, seeds: 1, denylist: ['zorbo'] }).issues;
    expect(issues).toHaveLength(1);
    expect(issues[0]?.rule).toBe('text:denylist');
    expect(issues[0]?.detail.toLowerCase()).not.toContain('zorbo');
    expect(issues[0]?.detail).toContain('explanation');
  });
});

describe('checkQuestion on mutated samples', () => {
  const byKind = (kind: string) => sampleTemplates.find((t) => t.kind === kind) as Template;
  const rulesFor = (kind: string, mutate: (q: Question) => Question): string[] => {
    const t = byKind(kind);
    const q = mutate(buildQuestion(t, 7).question);
    return checkQuestion(t, q, 7, OPTS).map((i) => i.rule);
  };

  it('passes an untouched sample', () => {
    for (const t of sampleTemplates) {
      expect(checkQuestion(t, buildQuestion(t, 7).question, 7, OPTS)).toEqual([]);
    }
  });

  it('mcq: options-distinct, answer-present', () => {
    const dup = rulesFor('mcq', (q) => {
      const m = q as McqQuestion;
      return { ...m, options: m.options.map((o) => ({ ...o, text: 'Same' })) };
    });
    expect(dup).toContain('options-distinct');
    const missing = rulesFor('mcq', (q) => ({ ...(q as McqQuestion), answer: 'z' as OptionId }));
    expect(missing).toContain('answer-present');
  });

  it('numeric: clean-numbers, conventions-stated', () => {
    const rules = rulesFor('numeric', (q) =>
      q.kind === 'numeric' ? { ...q, answer: 1234.5, conventions: [] } : q,
    );
    expect(rules).toContain('clean-numbers');
    expect(rules).toContain('conventions-stated');
  });

  it('numeric percent and ratio answers', () => {
    const t = byKind('numeric');
    const base = buildQuestion(t, 7).question;
    if (base.kind !== 'numeric') throw new Error('expected numeric');
    const run = (patch: Partial<typeof base>) =>
      checkQuestion(t, { ...base, ...patch }, 7, OPTS).map((i) => i.rule);
    expect(run({ unit: 'percent', answer: 12.34 })).not.toContain('clean-numbers');
    expect(run({ unit: 'percent', answer: 12.345 })).toContain('clean-numbers');
    expect(run({ unit: 'ratio', answer: 0.75, display: '3:4' })).not.toContain('clean-numbers');
    expect(run({ unit: 'ratio', answer: 0.5, display: '2:4' })).toContain('clean-numbers');
    expect(run({ unit: 'ratio', answer: 0.6, display: '3:4' })).toContain('clean-numbers');
    expect(run({ unit: 'ratio', answer: 0.75, display: '0.75' })).toContain('clean-numbers');
    expect(run({ unit: 'plain', answer: 0.123456 })).not.toContain('clean-numbers');
  });

  it('entry and format: whole amounts', () => {
    const entry = rulesFor('entry', (q) =>
      q.kind === 'entry' ? { ...q, answer: q.answer.map((l) => ({ ...l, amount: l.amount + 0.5 })) } : q,
    );
    expect(entry).toContain('clean-numbers');
    const format = rulesFor('format', (q) =>
      q.kind === 'format'
        ? {
            ...q,
            answer: q.answer.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? c : c + 0.5)) })),
          }
        : q,
    );
    expect(format).toContain('clean-numbers');
  });

  it('hints, working, marks-positive, size', () => {
    expect(rulesFor('tf', (q) => ({ ...q, hints: [] }))).toContain('hints');
    expect(rulesFor('tf', (q) => ({ ...q, hints: ['1', '2', '3', '4'] }))).toContain('hints');
    expect(rulesFor('tf', (q) => ({ ...q, working: [] }))).toContain('working');
    expect(rulesFor('tf', (q) => ({ ...q, marks: 0 }))).toContain('marks-positive');
    expect(rulesFor('tf', (q) => ({ ...q, prompt: { text: 'x'.repeat(1201) } }))).toContain('size');
    expect(
      rulesFor('format', (q) =>
        q.kind === 'format' ? { ...q, answer: Array.from({ length: 26 }, () => q.answer[0]!) } : q,
      ),
    ).toContain('size');
    expect(
      rulesFor('set', (q) =>
        q.kind === 'set' ? { ...q, items: Array.from({ length: 11 }, () => q.items[0]!) } : q,
      ),
    ).toContain('size');
  });

  it('set: item problems are reported with the item index', () => {
    const t = byKind('set');
    const q = buildQuestion(t, 7).question;
    if (q.kind !== 'set') throw new Error('expected set');
    const bad = { ...q, items: [q.items[0]!, { ...q.items[1]!, conventions: [] }] };
    const issues = checkQuestion(t, bad, 7, OPTS);
    const issue = issues.find((i) => i.rule === 'conventions-stated');
    expect(issue?.detail.startsWith('items[1]:')).toBe(true);
  });
});

describe('harness hardening', () => {
  const byKind = (kind: string) => sampleTemplates.find((t) => t.kind === kind) as Template;
  const rulesFor = (kind: string, mutate: (q: Question) => Question): string[] => {
    const t = byKind(kind);
    const q = mutate(buildQuestion(t, 7).question);
    return checkQuestion(t, q, 7, OPTS).map((i) => i.rule);
  };

  it('samples still pass the harness over 300 seeds', () => {
    expect(runHarness(sampleTemplates, OPTS).issues).toEqual([]);
  });

  it('flags empty learner string', () => {
    expect(rulesOf(mcqFixture({ explanation: '' }), 1)).toContain('text:empty');
    expect(rulesOf(mcqFixture({ hints: ['   '] }), 1)).toContain('text:empty');
  });

  it('flags leaked undefined', () => {
    const options = [
      { id: 'a', text: 'One' },
      { id: 'b', text: 'Total is undefined' },
      { id: 'c', text: 'Three' },
      { id: 'd', text: 'Four' },
    ] as McqBody['options'];
    expect(rulesOf(mcqFixture({ options }), 1)).toContain('text:leak');
    for (const bad of ['NaN rupees', 'got [object Object]']) {
      expect(rulesOf(mcqFixture({ explanation: bad }), 1)).toContain('text:leak');
    }
    expect(rulesOf(mcqFixture({ explanation: 'Banana is fine' }), 1)).not.toContain('text:leak');
  });

  it('text issue details never include the string', () => {
    const t = mcqFixture({
      prompt: { text: 'Check his account balance.' },
      explanation: ' padded  and {{open}} TODO undefined ',
    });
    const issues = runHarness([t], { ...OPTS, seeds: 1 }).issues.filter((i) => i.rule.startsWith('text:'));
    expect(issues.map((i) => i.rule)).toEqual(
      expect.arrayContaining(['text:pronoun', 'text:placeholder', 'text:todo', 'text:double-space', 'text:edge-space', 'text:leak']),
    );
    for (const i of issues) {
      expect(i.detail).not.toMatch(/his|account|balance|padded|open|TODO|undefined/);
      expect(i.detail).toMatch(/^(prompt.text|explanation)$/);
    }
  });

  it('flags non-positive entry amount', () => {
    for (const amount of [0, -5000]) {
      const rules = rulesFor('entry', (q) =>
        q.kind === 'entry' ? { ...q, answer: q.answer.map((l) => ({ ...l, amount })) } : q,
      );
      expect(rules).toContain('clean-numbers');
    }
  });

  it('flags unbalanced entry', () => {
    const rules = rulesFor('entry', (q) =>
      q.kind === 'entry' ? { ...q, answer: q.answer.map((l, i) => (i === 0 ? { ...l, amount: l.amount + 1000 } : l)) } : q,
    );
    expect(rules).toContain('entry-balance');
  });

  it('flags entry account not offered', () => {
    const rules = rulesFor('entry', (q) =>
      q.kind === 'entry' ? { ...q, accounts: q.accounts.filter((a) => a !== q.answer[0]?.account) } : q,
    );
    expect(rules).toContain('entry-accounts');
  });

  it('flags format label not offered', () => {
    const rules = rulesFor('format', (q) =>
      q.kind === 'format' ? { ...q, labels: q.labels.filter((l) => l !== 'Depreciation') } : q,
    );
    expect(rules).toContain('format-labels');
  });

  it('accepts a format label offered only through alternatives, and exempts given rows', () => {
    const rules = rulesFor('format', (q) => {
      if (q.kind !== 'format') return q;
      const answer = q.answer.map((r) => ({ ...r }));
      answer[0] = { ...answer[0]!, label: 'OPENING WDV' };
      answer[1] = { ...answer[1]!, label: 'Anything at all', given: true };
      return {
        ...q,
        answer,
        alternatives: { 'opening wdv': ['x'] },
        labels: [...q.labels, 'Opening WDV'],
      };
    });
    expect(rules).not.toContain('format-labels');
  });

  it('flags format row with wrong cell count', () => {
    const rules = rulesFor('format', (q) =>
      q.kind === 'format' ? { ...q, answer: q.answer.map((r, i) => (i === 0 ? { ...r, cells: [1] } : r)) } : q,
    );
    expect(rules).toContain('format-columns');
  });

  it('flags long marks mismatch', () => {
    const rules = rulesFor('long', (q) => (q.kind === 'long' ? { ...q, marks: q.marks + 1 } : q));
    expect(rules).toContain('long-marks');
  });

  it('flags set marks mismatch', () => {
    const rules = rulesFor('set', (q) => (q.kind === 'set' ? { ...q, marks: q.marks + 1 } : q));
    expect(rules).toContain('set-marks');
  });

  it('structural rules also apply to set items', () => {
    const t = byKind('set');
    const q = buildQuestion(t, 7).question;
    if (q.kind !== 'set') throw new Error('expected set');
    const item = buildQuestion(byKind('entry'), 7).question;
    if (item.kind !== 'entry') throw new Error('expected entry');
    const bad = { ...item, answer: item.answer.map((l, i) => (i === 0 ? { ...l, amount: l.amount + 1 } : l)) };
    const issues = checkQuestion(t, { ...q, items: [q.items[0]!, bad] }, 7, OPTS);
    expect(issues.find((i) => i.rule === 'entry-balance')?.detail.startsWith('items[1]:')).toBe(true);
  });

  it('entry sample verify fails on Dr/Cr swap', () => {
    const t = byKind('entry');
    const q = buildQuestion(t, 7).question;
    if (q.kind !== 'entry') throw new Error('expected entry');
    expect(t.verify(q)).toBe(true);
    const swapped = { ...q, answer: q.answer.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' })) };
    expect(t.verify(swapped as Question)).toBe(false);
  });
});

describe('TEXT_RULES and visibleStrings', () => {
  const fails = (name: string, s: string) => TEXT_RULES.find((r) => r.name === name)?.test(s) ?? false;

  it('each text rule matches its target', () => {
    expect(fails('placeholder', 'Hello {{name}}')).toBe(true);
    expect(fails('placeholder', 'Hello Anita')).toBe(false);
    expect(fails('todo', 'TODO fix')).toBe(true);
    expect(fails('empty', '')).toBe(true);
    expect(fails('empty', '  ')).toBe(true);
    expect(fails('empty', 'x')).toBe(false);
    expect(fails('leak', 'is undefined')).toBe(true);
    expect(fails('leak', 'NaN')).toBe(true);
    expect(fails('leak', '[object Object]')).toBe(true);
    expect(fails('leak', 'Nanda')).toBe(false);
    expect(fails('double-space', 'a  b')).toBe(true);
    expect(fails('edge-space', ' a')).toBe(true);
    expect(fails('edge-space', 'a ')).toBe(true);
    expect(fails('edge-space', 'a b')).toBe(false);
    for (const w of ['he', 'She', 'him', 'his', 'hers', 'her', 'himself', 'herself']) {
      expect(fails('pronoun', `Ask ${w} now`), w).toBe(true);
    }
    expect(fails('pronoun', 'The theory of heritage')).toBe(false);
  });

  it('visibleStrings covers prompt tables, options, hints, working and set items', () => {
    const t = sampleTemplates.find((x) => x.kind === 'set') as Template;
    const q = buildQuestion(t, 3).question;
    if (q.kind !== 'set') throw new Error('expected set');
    const strings = visibleStrings(q);
    expect(strings).toContain(q.explanation);
    expect(strings).toContain(q.hints[0]);
    expect(strings).toContain(q.working[0]?.title);
    expect(strings).toContain(q.prompt.tables?.[0]?.rows[0]?.[0]);
    expect(strings).toContain(q.items[0]?.prompt.text);

    const m = buildQuestion(sampleTemplates.find((x) => x.kind === 'mcq') as Template, 3).question;
    if (m.kind !== 'mcq') throw new Error('expected mcq');
    for (const o of m.options) expect(visibleStrings(m)).toContain(o.text);
  });
});
