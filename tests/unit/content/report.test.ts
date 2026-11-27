import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Question } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { sampleTemplates } from '@/generators/samples';
import { mcqSample } from '@/generators/samples/mcq.sample';
import { renderTemplateReport, writeReports } from '../../../scripts/content-report';

const created: string[] = [];
afterEach(() => {
  while (created.length > 0) rmSync(created.pop() as string, { recursive: true, force: true });
});

describe('renderTemplateReport', () => {
  it("report includes every wrong option's why", () => {
    const report = renderTemplateReport(mcqSample, [1, 2, 3]);
    for (const seed of [1, 2, 3]) {
      const q = buildQuestion(mcqSample, seed).question;
      expect(q.kind).toBe('mcq');
      if (q.kind !== 'mcq') continue;
      expect(q.errors.length).toBeGreaterThan(0);
      for (const e of q.errors) {
        expect(report).toContain(e.mistake);
        expect(report).toContain(e.why);
      }
      for (const o of q.options) expect(report).toContain(o.text);
    }
    expect(report).toContain('✓');
    expect(report).toContain(mcqSample.id);
  });

  it('renders every question kind with its hints and working', () => {
    for (const t of sampleTemplates) {
      const report = renderTemplateReport(t, [1]);
      const q: Question = buildQuestion(t, 1).question;
      expect(report).toContain(t.id);
      expect(report).toContain(t.kind);
      expect(report).toContain(q.prompt.text.split('\n')[0] as string);
      for (const h of q.hints) expect(report).toContain(h);
      for (const w of q.working) expect(report).toContain(w.title);
    }
  });

  it('renders prompt tables as markdown tables', () => {
    const withTable = sampleTemplates
      .map((t) => ({ t, q: buildQuestion(t, 1).question }))
      .find(({ q }) => (q.prompt.tables?.length ?? 0) > 0);
    expect(withTable).toBeDefined();
    const head = withTable?.q.prompt.tables?.[0]?.head ?? [];
    const report = renderTemplateReport((withTable as NonNullable<typeof withTable>).t, [1]);
    expect(report).toContain(`| ${head.join(' | ')} |`);
  });

  it('writes one file per topic', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'report-test-'));
    created.push(dir);
    const files = await writeReports(dir, ['Q05']);
    expect(files).toHaveLength(1);
    const text = readFileSync(files[0] as string, 'utf8');
    expect(text).toContain('Q05');
    expect(text.endsWith('\n')).toBe(true);
  });
});
