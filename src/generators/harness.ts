import type { Question } from '@/content/types';
import { isWhole } from '@/engine/math/money';
import { SeedRejectedError, buildQuestion, type Template } from './api';

export interface HarnessIssue {
  templateId: string;
  seed: number;
  rule: string;
  detail: string;
}

export interface HarnessOptions {
  /** Seeds to build per template (300 for the quality gate). */
  seeds: number;
  /** Largest allowed share of rejected attempts (0.25). */
  maxRejectRate: number;
  /** Terms that must not appear in any learner-facing string (case-insensitive). */
  denylist: string[];
}

/** Static text rules; the denylist is applied separately from `HarnessOptions.denylist`. */
export const TEXT_RULES: { name: string; test: (s: string) => boolean }[] = [
  { name: 'empty', test: (s) => s.trim() === '' },
  { name: 'leak', test: (s) => /\bundefined\b|\bNaN\b|\[object /.test(s) },
  { name: 'placeholder', test: (s) => s.includes('{{') || s.includes('}}') },
  { name: 'todo', test: (s) => s.includes('TODO') },
  { name: 'double-space', test: (s) => s.includes('  ') },
  { name: 'edge-space', test: (s) => s !== s.trim() },
  {
    name: 'pronoun',
    test: (s) => /\b(he|she|him|his|hers|her|himself|herself)\b/i.test(s),
  },
];

const MAX_PROMPT_CHARS = 1200;
const MAX_FORMAT_ROWS = 25;
const MAX_SET_ITEMS = 10;
const MIN_HINTS = 1;
const MAX_HINTS = 3;

function assertNever(x: never): never {
  throw new Error(`Unhandled question kind: ${JSON.stringify(x)}`);
}

interface Located {
  where: string;
  text: string;
}

/** Every learner-facing string of `q`, tagged with where it sits (set items as `items[i].`). */
function locate(q: Question, prefix: string, out: Located[]): void {
  const add = (where: string, text: string) => out.push({ where: `${prefix}${where}`, text });
  add('prompt.text', q.prompt.text);
  q.prompt.tables?.forEach((t, ti) => {
    const at = `prompt.tables[${ti}]`;
    if (t.caption !== undefined) add(`${at}.caption`, t.caption);
    t.head.forEach((h, i) => add(`${at}.head[${i}]`, h));
    t.rows.forEach((row, r) => row.forEach((cell, c) => add(`${at}.rows[${r}][${c}]`, cell)));
  });
  q.conventions.forEach((s, i) => add(`conventions[${i}]`, s));
  q.hints.forEach((s, i) => add(`hints[${i}]`, s));
  q.working.forEach((w, i) => {
    add(`working[${i}].title`, w.title);
    add(`working[${i}].text`, w.text);
  });
  add('explanation', q.explanation);

  switch (q.kind) {
    case 'mcq':
      q.options.forEach((o, i) => add(`options[${i}]`, o.text));
      q.errors.forEach((e, i) => {
        add(`errors[${i}].mistake`, e.mistake);
        add(`errors[${i}].why`, e.why);
      });
      break;
    case 'tf':
      add('reason', q.reason);
      q.errors.forEach((e, i) => {
        add(`errors[${i}].mistake`, e.mistake);
        add(`errors[${i}].why`, e.why);
      });
      break;
    case 'numeric':
      add('display', q.display);
      q.errors.forEach((e, i) => {
        add(`errors[${i}].mistake`, e.mistake);
        add(`errors[${i}].why`, e.why);
      });
      break;
    case 'entry':
      q.accounts.forEach((s, i) => add(`accounts[${i}]`, s));
      q.answer.forEach((l, i) => add(`answer[${i}].account`, l.account));
      add('narration', q.narration);
      q.errors.forEach((e, i) => {
        add(`errors[${i}].mistake`, e.mistake);
        add(`errors[${i}].why`, e.why);
      });
      break;
    case 'format':
      add('title', q.title);
      q.columns.forEach((s, i) => add(`columns[${i}]`, s));
      q.labels.forEach((s, i) => add(`labels[${i}]`, s));
      q.answer.forEach((r, i) => add(`answer[${i}].label`, r.label));
      q.errors.forEach((e, i) => {
        add(`errors[${i}].mistake`, e.mistake);
        add(`errors[${i}].why`, e.why);
      });
      break;
    case 'set':
      q.items.forEach((item, i) => locate(item, `${prefix}items[${i}].`, out));
      break;
    case 'long':
      q.steps.forEach((s, i) => add(`steps[${i}].text`, s.text));
      break;
    default:
      assertNever(q);
  }
}

/** Every string a learner can see for this question (prompt, tables, options, hints, working, explanation, set items...). */
export function visibleStrings(q: Question): string[] {
  const out: Located[] = [];
  locate(q, '', out);
  return out.map((s) => s.text);
}

type Report = (rule: string, detail: string) => void;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function checkNumeric(q: Extract<Question, { kind: 'numeric' }>, report: Report): void {
  if (!Number.isFinite(q.answer)) return report('clean-numbers', 'answer is not a finite number');
  if ((q.unit === 'rupees' || q.unit === 'count') && !isWhole(q.answer)) {
    report('clean-numbers', `${q.unit} answer ${q.answer} is not a whole number`);
  } else if (q.unit === 'percent' && !isWhole(q.answer * 100)) {
    report('clean-numbers', `percent answer ${q.answer} has more than 2 decimal places`);
  } else if (q.unit === 'ratio') {
    const m = /^(\d+):(\d+)$/.exec(q.display);
    const a = m ? Number(m[1]) : 0;
    const b = m ? Number(m[2]) : 0;
    if (!m || b === 0 || gcd(a, b) !== 1) {
      report('clean-numbers', `ratio display "${q.display}" is not whole numbers a:b in lowest terms`);
    } else if (Math.abs(a / b - q.answer) > 1e-9) {
      report('clean-numbers', `ratio display "${q.display}" does not equal the answer ${q.answer}`);
    }
  }
}

function normLabel(s: string): string {
  return s.trim().replace(/\s+/g, ' ').toLowerCase();
}

function checkStructure(q: Question, report: Report): void {
  switch (q.kind) {
    case 'format': {
      const offered = new Set(q.labels.map(normLabel));
      const alternativeKeys = new Set(Object.keys(q.alternatives).filter((k) => offered.has(normLabel(k))).map(normLabel));
      q.answer.forEach((row, i) => {
        if (!row.given && !offered.has(normLabel(row.label)) && !alternativeKeys.has(normLabel(row.label))) {
          report('format-labels', `answer[${i}] label is not among the offered labels`);
        }
        if (row.cells.length !== q.columns.length) {
          report('format-columns', `answer[${i}] has ${row.cells.length} cells for ${q.columns.length} columns`);
        }
      });
      break;
    }
    case 'entry': {
      const offered = new Set(q.accounts.map(normLabel));
      q.answer.forEach((line, i) => {
        if (!offered.has(normLabel(line.account))) {
          report('entry-accounts', `answer[${i}] account is not among the offered accounts`);
        }
      });
      const total = (side: 'dr' | 'cr') => q.answer.filter((l) => l.side === side).reduce((sum, l) => sum + l.amount, 0);
      if (Math.abs(total('dr') - total('cr')) > 1e-9) {
        report('entry-balance', `debits ${total('dr')} and credits ${total('cr')} differ`);
      }
      break;
    }
    case 'long': {
      const sum = q.steps.reduce((acc, s) => acc + s.marks, 0);
      if (Math.abs(sum - q.marks) > 1e-9) report('long-marks', `step marks add to ${sum} but marks is ${q.marks}`);
      break;
    }
    case 'set': {
      const sum = q.items.reduce((acc, item) => acc + item.marks, 0);
      if (Math.abs(sum - q.marks) > 1e-9) report('set-marks', `item marks add to ${sum} but marks is ${q.marks}`);
      break;
    }
    case 'mcq':
    case 'tf':
    case 'numeric':
      break;
    default:
      assertNever(q);
  }
}

/** Rules that apply to one question; `top` is false for set items (hints and working live on the set). */
function checkShape(q: Question, top: boolean, report: Report): void {
  if (!(Number.isFinite(q.marks) && q.marks > 0)) report('marks-positive', `marks is ${q.marks}`);
  if (q.kind === 'long' && q.steps.some((s) => !(s.marks > 0))) {
    report('marks-positive', 'a long-answer step has no positive marks');
  }
  if (q.prompt.text.length > MAX_PROMPT_CHARS) {
    report('size', `prompt is ${q.prompt.text.length} characters (limit ${MAX_PROMPT_CHARS})`);
  }
  if (q.kind === 'format' && q.answer.length > MAX_FORMAT_ROWS) {
    report('size', `format has ${q.answer.length} rows (limit ${MAX_FORMAT_ROWS})`);
  }
  if (q.kind === 'set' && q.items.length > MAX_SET_ITEMS) {
    report('size', `set has ${q.items.length} items (limit ${MAX_SET_ITEMS})`);
  }
  if (top) {
    if (q.hints.length < MIN_HINTS || q.hints.length > MAX_HINTS || q.hints.some((h) => h.trim() === '')) {
      report('hints', `needs ${MIN_HINTS} to ${MAX_HINTS} non-empty hints, has ${q.hints.length}`);
    }
    if (q.working.length < 1) report('working', 'needs at least one working step');
  }
  if (
    (q.kind === 'numeric' || q.kind === 'entry' || q.kind === 'format') &&
    !q.conventions.some((c) => c.trim() !== '')
  ) {
    report('conventions-stated', `${q.kind} question states no convention`);
  }

  switch (q.kind) {
    case 'mcq': {
      const ids = q.options.map((o) => o.id);
      const texts = q.options.map((o) => o.text.trim().replace(/\s+/g, ' ').toLowerCase());
      if (new Set(texts).size !== texts.length || new Set(ids).size !== ids.length) {
        report('options-distinct', 'two options share the same text or id');
      }
      if (!ids.includes(q.answer)) report('answer-present', `answer "${q.answer}" is not among the options`);
      for (const e of q.errors) {
        if (e.key === true && !ids.includes(e.value)) {
          report('key-mistake-shown', `key mistake "${e.mistake}" points at option "${e.value}", which is not shown`);
        }
      }
      break;
    }
    case 'numeric':
      checkNumeric(q, report);
      break;
    case 'entry':
      if (q.answer.some((l) => !isWhole(l.amount) || !(l.amount > 0))) {
        report('clean-numbers', 'an entry amount is not a positive whole rupee');
      }
      break;
    case 'format':
      if (q.answer.some((r) => r.cells.some((c) => c !== null && !isWhole(c)))) {
        report('clean-numbers', 'a format cell is not a whole rupee');
      }
      break;
    case 'tf':
    case 'set':
    case 'long':
      break;
    default:
      assertNever(q);
  }
  checkStructure(q, report);
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((k) => k in right && sameValue(left[k], right[k]));
}

/** Check one built question against every harness rule. */
export function checkQuestion(t: Template, q: Question, seed: number, opts: HarnessOptions): HarnessIssue[] {
  const issues: HarnessIssue[] = [];
  const report = (prefix: string): Report => (rule, detail) =>
    issues.push({ templateId: t.id, seed, rule, detail: `${prefix}${detail}` });
  const top = report('');

  try {
    if (!t.verify(q)) top('verify', 'verify returned false');
  } catch (e) {
    top('verify', `verify threw: ${e instanceof Error ? e.message : String(e)}`);
  }

  checkShape(q, true, top);
  if (q.kind === 'set') {
    q.items.forEach((item, i) => checkShape(item, false, report(`items[${i}]: `)));
  }

  const strings: Located[] = [];
  locate(q, '', strings);
  const terms = opts.denylist.map((w) => w.toLowerCase()).filter((w) => w !== '');
  for (const { where, text } of strings) {
    for (const rule of TEXT_RULES) {
      if (rule.test(text)) top(`text:${rule.name}`, where);
    }
    const lower = text.toLowerCase();
    if (terms.some((w) => lower.includes(w))) top('text:denylist', `denylisted term in ${where}`);
  }

  try {
    if (!sameValue(q, buildQuestion(t, seed).question)) {
      top('stable-id', 'building the same seed again gave a different question');
    }
  } catch (e) {
    top('stable-id', `rebuilding the seed failed: ${e instanceof Error ? e.message : String(e)}`);
  }
  return issues;
}

/** Build `opts.seeds` questions per template, check each, and measure how often attempts are rejected. */
export function runHarness(
  templates: Template[],
  opts: HarnessOptions,
): {
  issues: HarnessIssue[];
  rejectRate: Record<string, number>;
  perTemplate: Record<string, { built: number; rejected: number }>;
} {
  const issues: HarnessIssue[] = [];
  const rejectRate: Record<string, number> = {};
  const perTemplate: Record<string, { built: number; rejected: number }> = {};

  for (const t of templates) {
    let built = 0;
    let rejected = 0;
    for (let seed = 1; seed <= opts.seeds; seed++) {
      try {
        const result = buildQuestion(t, seed);
        built += 1;
        rejected += result.rejected;
        issues.push(...checkQuestion(t, result.question, seed, opts));
      } catch (e) {
        if (e instanceof SeedRejectedError) {
          rejected += e.attempts;
          issues.push({ templateId: t.id, seed, rule: 'seed-rejected', detail: e.message });
        } else {
          const detail = e instanceof Error ? e.message : String(e);
          issues.push({ templateId: t.id, seed, rule: 'build-error', detail });
        }
      }
    }
    const attempts = built + rejected;
    const rate = attempts === 0 ? 0 : rejected / attempts;
    perTemplate[t.id] = { built, rejected };
    rejectRate[t.id] = rate;
    if (rate > opts.maxRejectRate) {
      issues.push({
        templateId: t.id,
        seed: -1,
        rule: 'reject-rate',
        detail: `${(rate * 100).toFixed(1)}% of attempts rejected (limit ${(opts.maxRejectRate * 100).toFixed(1)}%)`,
      });
    }
  }
  return { issues, rejectRate, perTemplate };
}
