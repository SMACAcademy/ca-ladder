/**
 * Checks topics written with `defineGuide` (CA Intermediate and CA Final): the pack rules, every question over many
 * seeds, the text rules, and the shape a guide topic must have. Prints each problem and a count of what the topic holds.
 *
 *     npx tsx scripts/check-guide.ts B07 B08
 *
 * tests/unit/content/guides.<paper>.test.ts run the same `guideIssues` over every guide topic.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validatePack } from '../src/content/schema';
import type { Question, Response, TopicPack } from '../src/content/types';
import { buildQuestion, type Template } from '../src/generators/api';
import { runHarness, TEXT_RULES } from '../src/generators/harness';
import { mark } from '../src/play/marking';
import { GENERIC_PATTERNS, loadDenylist } from './audit-originality';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
/** Seeds tried on a question with drawn figures; one written once needs only a few, for its option order. */
const CALC_SEEDS = 60;
const FIXED_SEEDS = 4;

export function correctResponse(q: Question): Response {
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

/** Every string of the pack a learner reads, with where it is. */
function packStrings(pack: TopicPack): [string, string][] {
  const out: [string, string][] = [['summary', pack.topic.summary]];
  pack.concepts.forEach((c, i) => out.push([`concepts[${i}].title`, c.title], [`concepts[${i}].oneLiner`, c.oneLiner]));
  pack.cards.forEach((c, i) => out.push([`cards[${i}].front`, c.front], [`cards[${i}].back`, c.back], [`cards[${i}].example`, c.example], [`cards[${i}].usualMistake`, c.usualMistake]));
  pack.glossary.forEach((g, i) => out.push([`glossary[${i}]`, g.term], [`glossary[${i}]`, g.definition]));
  pack.lesson.forEach((b, i) => {
    const at = `lesson[${i}]`;
    if (b.type === 'text' || b.type === 'why') out.push([at, b.md]);
    if (b.type === 'example') out.push([at, b.title], [at, b.md], ...(b.table ? [...b.table.head, ...b.table.rows.flat()].map((s): [string, string] => [at, s]) : []));
    if (b.type === 'steps') out.push([at, b.title], ...b.steps.flatMap((s): [string, string][] => [[at, s.title], [at, s.md]]));
    if (b.type === 'table') out.push(...[...b.table.head, ...b.table.rows.flat()].map((s): [string, string] => [at, s]));
  });
  return out;
}

/** An empty table cell is fine; every other text rule applies to the pack as to the questions. */
const PACK_TEXT_RULES = TEXT_RULES.filter((r) => r.name !== 'empty');

export function guideIssues(pack: TopicPack, templates: Template[], denylist: string[] = loadDenylist()): string[] {
  const issues: string[] = [];
  const valid = validatePack(pack);
  if (!valid.ok) issues.push(...valid.errors);

  const terms = denylist.map((t) => t.toLowerCase()).filter(Boolean);
  for (const [at, s] of packStrings(pack)) {
    for (const rule of PACK_TEXT_RULES) if (rule.test(s)) issues.push(`${at}: text rule '${rule.name}': ${s.slice(0, 80)}`);
    if (terms.some((t) => s.toLowerCase().includes(t))) issues.push(`${at}: holds a listed term`);
  }

  const seen = new Set<string>();
  const report = (rule: string, id: string, detail: string) => {
    const key = `${id}: ${rule}: ${detail}`;
    if (!seen.has(key) && seen.size < 200) issues.push(key);
    seen.add(key);
  };
  for (const [group, seeds] of [
    [templates.filter((t) => !t.fixed), CALC_SEEDS],
    [templates.filter((t) => t.fixed), FIXED_SEEDS],
  ] as const) {
    for (const i of runHarness(group, { seeds, maxRejectRate: 0.6, denylist }).issues) report(i.rule, i.templateId, i.detail);
  }

  const wordy: { id: string; longest: boolean }[] = [];
  const lengths = (id: string, q: Question) => {
    if (q.kind !== 'mcq' || !q.options.some((o) => /[a-z]{4}/i.test(o.text))) return;
    const right = q.options.find((o) => o.id === q.answer)?.text.length ?? 0;
    const other = Math.max(...q.options.filter((o) => o.id !== q.answer).map((o) => o.text.length));
    wordy.push({ id, longest: right > other * 1.15 });
  };
  for (const t of templates) {
    let q: Question;
    try {
      q = buildQuestion(t, 1).question;
    } catch {
      continue; // reported by the harness above
    }
    const result = mark(q, correctResponse(q));
    if (!result.correct || result.score !== q.marks) report('own-answer', t.id, 'its own answer is not marked right');
    lengths(t.id, q);
    if (q.kind === 'set') q.items.forEach((item) => lengths(t.id, item));
  }
  const tells = wordy.filter((w) => w.longest);
  if (wordy.length >= 6 && tells.length > wordy.length * 0.4) {
    issues.push(`options: the right option is clearly the longest in ${tells.length} of ${wordy.length} worded questions (${[...new Set(tells.map((t) => t.id))].join(', ')}): shorten it or fill out the others`);
  }

  // The shape of a guide topic.
  const count = (keep: (t: Template) => boolean) => templates.filter(keep).length;
  const need = (what: string, have: number, least: number) => {
    if (have < least) issues.push(`questions: need at least ${least} ${what}, found ${have}`);
  };
  need('questions', templates.length, 14);
  need('easy questions', count((t) => t.difficulty === 'easy'), 4);
  need('medium questions besides cases and long answers', count((t) => t.difficulty === 'medium' && t.kind !== 'set' && t.kind !== 'long'), 4);
  need('case sets', count((t) => t.kind === 'set'), 2);
  need('long answers', count((t) => t.kind === 'long'), 2);
  if (!pack.topic.theory) need('calculations with drawn figures', count((t) => !t.fixed), 5);
  for (const c of pack.concepts) {
    if (!templates.some((t) => t.conceptId === c.id)) issues.push(`concepts: '${c.id}' has no question of its own`);
    if (!pack.cards.some((k) => k.conceptId === c.id)) issues.push(`concepts: '${c.id}' has no card`);
  }
  if (pack.glossary.length < 6) issues.push(`glossary: need at least 6 terms, found ${pack.glossary.length}`);
  return issues;
}

const invokedDirectly = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  let failed = false;
  for (const id of process.argv.slice(2)) {
    const file = join(ROOT, 'src', 'content', id.charAt(0), `${id}.pack.ts`);
    if (!existsSync(file)) {
      console.log(`${id}: no file ${file}`);
      failed = true;
      continue;
    }
    try {
      const { pack, templates } = (await import(pathToFileURL(file).href)) as { pack: TopicPack; templates: Template[] };
      const issues = guideIssues(pack, templates);
      const source = readFileSync(file, 'utf8');
      GENERIC_PATTERNS.forEach((p) => {
        const hit = p.exec(source);
        if (hit) issues.push(`wording: '${hit[0]}' is not allowed (originality rule)`);
      });
      if (/\bICAI\b/.test(source)) issues.push("wording: do not name the examining body (say 'the Institute' only where the law itself does)");
      const kinds = new Map<string, number>();
      for (const t of templates) kinds.set(t.fixed || t.kind === 'set' || t.kind === 'long' ? t.kind : `calc`, (kinds.get(t.fixed ? t.kind : 'calc') ?? 0) + 1);
      console.log(`${id} ${pack.topic.title}: ${issues.length === 0 ? 'OK' : `${issues.length} problem(s)`} · ${pack.concepts.length} concepts, ${pack.cards.length} cards, ${templates.length} questions (${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}), ${pack.ladder.length} levels`);
      for (const i of issues) console.log(`  - ${i}`);
      if (issues.length > 0) failed = true;
    } catch (e) {
      console.log(`${id}: ${e instanceof Error ? e.message : String(e)}`);
      failed = true;
    }
  }
  if (failed) process.exitCode = 1;
}
