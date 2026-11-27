/**
 * Content report: renders sample questions of every template as markdown so examiners can read
 * the prompt, the answer, every common wrong answer with its reason, the hints and the working.
 *
 * Run with `npm run content:report`. Reports go to docs/reports/<topicId>.md (gitignored).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EntryLine, Question, Table } from '../src/content/types';
import { buildQuestion, type Template } from '../src/generators/api';
import { allTopicIds } from '../src/generated/catalogue';
import { formatRupees } from '../src/engine/math/money';
import { loadTemplates } from './content-hash';

const DEFAULT_SEEDS = [1, 2, 3];

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const row = (cells: string[]): string => `| ${cells.map(cell).join(' | ')} |`;

function markdownTable(head: string[], rows: string[][], caption?: string): string[] {
  const out: string[] = [];
  if (caption !== undefined) out.push(`*${caption}*`, '');
  out.push(row(head), row(head.map(() => '---')));
  for (const r of rows) out.push(row(r));
  out.push('');
  return out;
}

function entryText(lines: EntryLine[]): string {
  return lines.map((l) => `${l.side === 'dr' ? 'Dr' : 'Cr'} ${l.account} ${formatRupees(l.amount)}`).join('; ');
}

function quote(text: string): string[] {
  return [...text.split('\n').map((line) => (line === '' ? '>' : `> ${line}`)), ''];
}

function promptLines(q: Question): string[] {
  const out = ['**Prompt**', '', ...quote(q.prompt.text)];
  q.prompt.tables?.forEach((t: Table) => out.push(...markdownTable(t.head, t.rows, t.caption)));
  return out;
}

function errorLines<V>(
  errors: { value: V; mistake: string; why: string; key?: true }[],
  show: (v: V) => string,
): string[] {
  if (errors.length === 0) return [];
  const out = ['**Wrong answers**', ''];
  for (const e of errors) {
    out.push(`- ${show(e.value)}${e.key ? ' (key mistake)' : ''}`);
    out.push(`  - Mistake: ${e.mistake}`);
    out.push(`  - Why: ${e.why}`);
  }
  out.push('');
  return out;
}

function kindLines(q: Question, level: number): string[] {
  switch (q.kind) {
    case 'mcq': {
      const out = ['**Options**', ''];
      for (const o of q.options) out.push(`- ${o.id}) ${o.text}${o.id === q.answer ? ' ✓' : ''}`);
      out.push('');
      return [...out, ...errorLines(q.errors, (v) => `Option ${v}`)];
    }
    case 'tf':
      return [
        `**Answer:** ${q.answer ? 'True' : 'False'}`,
        '',
        `**Reason:** ${q.reason}`,
        '',
        ...errorLines(q.errors, (v) => (v ? 'True' : 'False')),
      ];
    case 'numeric':
      return [
        `**Answer:** ${q.display} (${q.unit}; value ${q.answer}; tolerance ${q.tolerance})`,
        '',
        ...errorLines(q.errors, (v) => String(v)),
      ];
    case 'entry':
      return [
        '**Accounts offered:** ' + q.accounts.join(', '),
        '',
        '**Answer**',
        '',
        ...q.answer.map((l) => `- ${l.side === 'dr' ? 'Dr' : 'Cr'} ${l.account}: ${formatRupees(l.amount)}`),
        '',
        `**Narration:** ${q.narration}`,
        '',
        ...errorLines(q.errors, entryText),
      ];
    case 'format': {
      const body = q.answer.map((r) => [
        `${r.label}${r.given ? ' (given)' : ''}${r.subtotal ? ' (subtotal)' : ''}`,
        ...r.cells.map((c) => (c === null ? '' : String(c))),
      ]);
      const alternatives = Object.entries(q.alternatives);
      return [
        `**Answer: ${q.title}**`,
        '',
        ...markdownTable(['Label', ...q.columns], body),
        `**Labels offered:** ${q.labels.join(', ')}`,
        '',
        ...(alternatives.length > 0
          ? [`**Accepted alternatives:** ${alternatives.map(([k, v]) => `${k} = ${v.join(' / ')}`).join('; ')}`, '']
          : []),
        ...errorLines(q.errors, (v) => v),
      ];
    }
    case 'set': {
      const out = ['**Items**', ''];
      q.items.forEach((item, i) => out.push(...questionLines(item, level + 1, `Item ${i + 1}`)));
      return out;
    }
    case 'long':
      return [
        '**Marking steps**',
        '',
        ...q.steps.map((s) => `- (${s.marks}) ${s.text}`),
        '',
      ];
  }
}

function questionLines(q: Question, level: number, title: string): string[] {
  const hashes = '#'.repeat(Math.min(level, 6));
  const out = [`${hashes} ${title}`, '', `Marks: ${q.marks}`, '', ...promptLines(q)];
  if (q.conventions.length > 0) out.push('**Conventions**', '', ...q.conventions.map((c) => `- ${c}`), '');
  out.push(...kindLines(q, level));
  if (q.hints.length > 0) out.push('**Hints**', '', ...q.hints.map((h, i) => `${i + 1}. ${h}`), '');
  if (q.working.length > 0) {
    out.push('**Working**', '', ...q.working.map((w, i) => `${i + 1}. ${w.title}: ${w.text}`), '');
  }
  out.push(`**Explanation:** ${q.explanation}`, '');
  return out;
}

/** Markdown for one template: its identity, then the full question for each seed. */
export function renderTemplateReport(t: Template, seeds: number[] = DEFAULT_SEEDS): string {
  const out = [
    `## ${t.id}`,
    '',
    `- Kind: ${t.kind}`,
    `- Difficulty: ${t.difficulty}`,
    `- Concept: ${t.conceptId}`,
    `- Version: ${t.version}`,
    `- Marks: ${t.marks}`,
    '',
  ];
  for (const seed of seeds) {
    out.push(...questionLines(buildQuestion(t, seed).question, 3, `Seed ${seed}`));
  }
  return out.join('\n');
}

/** Write `<outDir>/<topicId>.md` for each topic (default: all) and return the file paths. */
export async function writeReports(outDir = 'docs/reports', topicIds: string[] = allTopicIds): Promise<string[]> {
  mkdirSync(outDir, { recursive: true });
  const files: string[] = [];
  for (const topicId of topicIds) {
    const templates = await loadTemplates([topicId]);
    const text = [`# Content report: ${topicId}`, '', ...templates.map((t) => renderTemplateReport(t))].join('\n');
    const file = join(outDir, `${topicId}.md`);
    writeFileSync(file, `${text.trimEnd()}\n`, 'utf8');
    files.push(file);
  }
  return files;
}

const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  const requested = process.argv.slice(2);
  writeReports(join(root, 'docs', 'reports'), requested.length > 0 ? requested : undefined).then(
    (files) => {
      for (const f of files) console.log(`Report written: ${f}`);
    },
    (e: unknown) => {
      console.error(e instanceof Error ? e.message : e);
      process.exitCode = 1;
    },
  );
}
