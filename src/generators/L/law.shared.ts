/**
 * Pieces every Business Laws topic repeats word for word: the named-slip helper `err`, the
 * true/false instruction, the static-key omit type for question bodies, `sumOf`, token filling and
 * reading back, the multiple-choice body and check, and the bank-driven multiple-choice and
 * true/false builders. Each topic's own shared file re-exports what its templates import, so the
 * topic files keep one import source.
 *
 * A bank entry is written with tokens such as `{co}` or `{p}`; each seed fills them. The answer or
 * verdict is kept in a separate key table, so `verify` reads the printed text back, finds the one
 * entry it matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, McqQuestion, QuestionKind, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
/** A question without the fields the template's meta supplies. */
export type Body<Q> = Omit<Q, StaticKeys>;

export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- filling and reading back

/** Fill `{token}` placeholders. */
export function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k];
    if (v === undefined) throw new Error(`no value for token ${k}`);
    return v;
  });
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Read a filled text back against its pattern: the token values when it matches, otherwise null.
 * A token repeated in the pattern must carry the same value each time. `flags` go to the regular
 * expression; 's' lets a token run across lines.
 */
export function readBack(pattern: string, text: string, flags = ''): Record<string, string> | null {
  const seen = new Set<string>();
  let source = '';
  let last = 0;
  for (const m of pattern.matchAll(/\{(\w+)\}/g)) {
    source += escape(pattern.slice(last, m.index));
    const name = m[1] ?? '';
    source += seen.has(name) ? `\\k<${name}>` : `(?<${name}>.+?)`;
    seen.add(name);
    last = (m.index ?? 0) + m[0].length;
  }
  source += escape(pattern.slice(last));
  const found = new RegExp(`^${source}$`, flags).exec(text);
  return found === null ? null : { ...(found.groups ?? {}) };
}

// ---------------------------------------------------------------- multiple choice

export function mcqBody(
  rng: Rng,
  p: Omit<Body<McqQuestion>, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): Body<McqQuestion> | null {
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

export const optionText = (q: Pick<McqQuestion, 'options'>, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer text is `expected`, the four options are distinct, a key mistake is shown and no error points at the answer. */
export function mcqOk(q: Pick<McqQuestion, 'options' | 'answer' | 'errors'>, expected: string): boolean {
  const ids = new Set(q.options.map((o) => o.id));
  return (
    optionText(q, q.answer) === expected &&
    q.options.length === 4 &&
    new Set(q.options.map((o) => o.text)).size === 4 &&
    q.errors.length === 3 &&
    q.errors.filter((e) => e.key === true).length === 1 &&
    q.errors.every((e) => e.value !== q.answer && ids.has(e.value)) &&
    new Set(q.errors.map((e) => e.value)).size === 3
  );
}

// ---------------------------------------------------------------- bank-driven templates

/** A scenario of a bank-driven multiple-choice template. Wrong options are named slips. */
export interface McqScenario {
  id: string;
  /** The facts, with tokens. */
  text: string;
  /** The correct option, with tokens; must equal the key table entry for `id`. */
  answer: string;
  /** Three or more wrong options, with tokens; exactly one is the key mistake. */
  wrong: CommonError<string>[];
  /** Why the answer is right: the explanation and the working. */
  rule: string;
}

/** A statement of a bank-driven true/false template. */
export interface TfEntry {
  id: string;
  /** The statement, with tokens. */
  text: string;
  answer: boolean;
  /** One precise sentence a learner can compare a reason against. */
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

/** What a topic gives the bank builders. */
export interface BankKit {
  topic: string;
  /** The first convention of every question, naming the Act or frame; `verify` checks it. */
  frame: string;
  /** Token values for a seed, unless a template passes its own `vars`. */
  pickVars: (rng: Rng) => Record<string, string>;
  /** How a printed text is read back against an entry; `readBack` unless the topic reads its own way. */
  readBack?: (pattern: string, text: string) => Record<string, string> | null;
  /** How a multiple-choice answer and its slips are checked; `mcqOk` unless the topic checks its own way. */
  mcqOk?: (q: McqQuestion, expected: string) => boolean;
  /** The working title of a multiple-choice question; 'Apply the rule' unless given. */
  mcqTitle?: string;
  /** The working title of a true/false question; 'The rule' unless given. */
  tfTitle?: string;
  /** True when a multiple-choice explanation is the rule alone, without the answer before it. */
  ruleOnly?: boolean;
}

/**
 * The bank-driven builders for one topic.
 *
 * `bankMcq`: a multiple-choice template drawn from a bank of scenarios. The prompt is the filled
 * facts, a blank line and the fixed question `ask`. `key` maps each scenario id to its correct option
 * (with tokens), written apart from the bank so verify does not simply echo the generator.
 *
 * `bankTf`: a true/false template drawn from a bank of statements. Each seed first draws the verdict,
 * so both verdicts are about equally common, then a statement with that verdict. `key` gives each
 * entry's verdict apart from the bank; verify reads the statement back and checks the shown verdict
 * against it.
 */
export function bankBuilders(kit: BankKit) {
  const read = kit.readBack ?? readBack;
  const ok = kit.mcqOk ?? mcqOk;
  const meta = <K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version: number) =>
    ({ id, topicId: kit.topic, conceptId, kind, difficulty, version, marks }) as const;

  function bankMcq(p: {
    id: string;
    conceptId: string;
    difficulty: Difficulty;
    ask: string;
    scenarios: McqScenario[];
    key: Record<string, string>;
    hints: string[];
    conventions?: string[];
    vars?: (rng: Rng) => Record<string, string>;
    version?: number;
  }): Template<McqQuestion> {
    const vars = p.vars ?? kit.pickVars;
    return {
      ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version ?? 1),
      generate(rng): Body<McqQuestion> | null {
        const s = rng.pick(p.scenarios);
        const v = vars(rng);
        return mcqBody(rng, {
          prompt: { text: `${fill(s.text, v)}\n\n${p.ask}` },
          conventions: [kit.frame, ...(p.conventions ?? [])],
          hints: p.hints,
          working: [{ title: kit.mcqTitle ?? 'Apply the rule', text: fill(s.rule, v) }],
          explanation: kit.ruleOnly === true ? fill(s.rule, v) : `${fill(s.answer, v)}. ${fill(s.rule, v)}`,
          correct: fill(s.answer, v),
          errors: s.wrong.map((e) => ({ ...e, value: fill(e.value, v), mistake: fill(e.mistake, v), why: fill(e.why, v) })),
        });
      },
      verify(q) {
        const suffix = `\n\n${p.ask}`;
        if (!q.prompt.text.endsWith(suffix) || q.conventions[0] !== kit.frame) return false;
        const facts = q.prompt.text.slice(0, -suffix.length);
        const hits = p.scenarios.flatMap((s) => {
          const v = read(s.text, facts);
          return v === null ? [] : [{ s, v }];
        });
        const hit = hits[0];
        const answer = hit === undefined ? undefined : p.key[hit.s.id];
        if (hits.length !== 1 || hit === undefined || answer === undefined) return false;
        return ok(q, fill(answer, hit.v));
      },
    };
  }

  function bankTf(p: {
    id: string;
    conceptId: string;
    difficulty: Difficulty;
    entries: TfEntry[];
    key: Record<string, boolean>;
    hints: string[];
    conventions?: string[];
    vars?: (rng: Rng) => Record<string, string>;
    version?: number;
  }): Template<TfQuestion> {
    const vars = p.vars ?? kit.pickVars;
    return {
      ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
      generate(rng): Body<TfQuestion> | null {
        const truth = rng.bool();
        const e = rng.pick(p.entries.filter((x) => x.answer === truth));
        const v = vars(rng);
        const reason = fill(e.reason, v);
        return {
          prompt: { text: `${TF_ASK}\n\n${fill(e.text, v)}` },
          conventions: [kit.frame, ...(p.conventions ?? [])],
          hints: p.hints,
          working: [{ title: kit.tfTitle ?? 'The rule', text: reason }],
          explanation: `${e.answer ? 'True' : 'False'}. ${reason}`,
          answer: e.answer,
          reason,
          errors: [err(!e.answer, fill(e.mistake, v), fill(e.why, v), true)],
        };
      },
      verify(q) {
        const head = `${TF_ASK}\n\n`;
        if (!q.prompt.text.startsWith(head) || q.conventions[0] !== kit.frame) return false;
        const statement = q.prompt.text.slice(head.length);
        const hits = p.entries.filter((e) => read(e.text, statement) !== null);
        const verdict = hits.length === 1 && hits[0] !== undefined ? p.key[hits[0].id] : undefined;
        return verdict === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer && e.key === true);
      },
    };
  }

  return { bankMcq, bankTf };
}
