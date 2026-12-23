import { z } from 'zod';
import { PACK_RULES, levelId } from './pack';
import { COURSE_IDS } from './types';
import type { Question, TopicPack } from './types';

const str = z.string();
const text = z.string().min(1);
const difficulty = z.enum(['easy', 'medium', 'complex']);
const questionKind = z.enum(['mcq', 'tf', 'numeric', 'entry', 'format', 'set', 'long']);
const optionId = z.enum(['a', 'b', 'c', 'd']);

const tableSchema = z.strictObject({
  caption: str.optional(),
  head: z.array(str),
  rows: z.array(z.array(str)),
});

const richTextSchema = z.strictObject({
  text: str,
  tables: z.array(tableSchema).optional(),
});

function commonError<V extends z.ZodType>(value: V) {
  return z.strictObject({
    value,
    mistake: text,
    why: text,
    key: z.literal(true).optional(),
  });
}

const baseShape = {
  id: text,
  templateId: text,
  topicId: text,
  conceptId: text,
  difficulty,
  marks: z.number().positive(),
  prompt: richTextSchema,
  conventions: z.array(str),
  hints: z.array(str),
  working: z.array(z.strictObject({ title: text, text })),
  explanation: text,
};

const entryLine = z.strictObject({
  account: text,
  side: z.enum(['dr', 'cr']),
  amount: z.number().finite(),
});

const mcqSchema = z.strictObject({
  ...baseShape,
  kind: z.literal('mcq'),
  options: z.array(z.strictObject({ id: optionId, text })).min(2),
  answer: optionId,
  errors: z.array(commonError(optionId)),
});

const tfSchema = z.strictObject({
  ...baseShape,
  kind: z.literal('tf'),
  answer: z.boolean(),
  reason: text,
  errors: z.array(commonError(z.boolean())),
});

const numericSchema = z.strictObject({
  ...baseShape,
  kind: z.literal('numeric'),
  unit: z.enum(['rupees', 'percent', 'ratio', 'count', 'years', 'months', 'plain']),
  answer: z.number().finite(),
  tolerance: z.number().finite().min(0),
  display: text,
  errors: z.array(commonError(z.number().finite())),
});

const entrySchema = z.strictObject({
  ...baseShape,
  kind: z.literal('entry'),
  accounts: z.array(text),
  answer: z.array(entryLine).min(1),
  narration: str,
  errors: z.array(commonError(z.array(entryLine))),
});

const formatRow = z.strictObject({
  label: text,
  cells: z.array(z.number().finite().nullable()),
  given: z.boolean().optional(),
  subtotal: z.boolean().optional(),
});

const formatSchema = z.strictObject({
  ...baseShape,
  kind: z.literal('format'),
  title: text,
  columns: z.array(text),
  labels: z.array(text),
  answer: z.array(formatRow).min(1),
  alternatives: z.record(z.string(), z.array(text)),
  errors: z.array(commonError(z.string())),
});

const longSchema = z.strictObject({
  ...baseShape,
  kind: z.literal('long'),
  steps: z.array(z.strictObject({ text, marks: z.number().positive() })).min(1),
});

/** Every kind except `set`: the only kinds that may sit inside a set. */
const itemSchema = z.discriminatedUnion('kind', [
  mcqSchema,
  tfSchema,
  numericSchema,
  entrySchema,
  formatSchema,
  longSchema,
]);

const setSchema = z.strictObject({
  ...baseShape,
  kind: z.literal('set'),
  items: z.array(itemSchema).min(1),
});

const rawQuestionSchema = z.discriminatedUnion('kind', [
  mcqSchema,
  tfSchema,
  numericSchema,
  entrySchema,
  formatSchema,
  setSchema,
  longSchema,
]);

/**
 * Validates all seven question kinds. A set may only hold the other six kinds, so no recursion
 * is needed. The exact-optional-property inference of zod differs from the hand-written
 * `Question` type only in `| undefined` on optional keys, which zod never emits for absent
 * keys, so the schema is exposed under the domain type.
 */
export const questionSchema = rawQuestionSchema as unknown as z.ZodType<Question>;

/** Parse an unknown value as a Question; throws a ZodError when it is not one. */
export function parseQuestion(value: unknown): Question {
  return questionSchema.parse(value);
}

const lessonBlockSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('text'), md: text }),
  z.strictObject({ type: z.literal('example'), title: text, md: text, table: tableSchema.optional() }),
  z.strictObject({
    type: z.literal('steps'),
    title: text,
    steps: z.array(z.strictObject({ title: text, md: text })).min(1),
  }),
  z.strictObject({ type: z.literal('table'), table: tableSchema }),
  z.strictObject({ type: z.literal('diagram'), svg: text, alt: text }),
  z.strictObject({ type: z.literal('check'), question: rawQuestionSchema }),
  z.strictObject({ type: z.literal('why'), md: text }),
]);

const levelKind = z.enum([
  'lesson',
  'cards',
  'recognition',
  'practice',
  'guided',
  'medium',
  'complex',
  'mixed',
  'challenge',
  'lookback',
  'long',
]);

const sourceSchema = z.strictObject({
  templateIds: z.array(text).optional(),
  difficulty: z.array(difficulty).optional(),
  kinds: z.array(questionKind).optional(),
  conceptIds: z.array(text).optional(),
  handwrittenIds: z.array(text).optional(),
  topicIds: z.array(text).optional(),
});

const levelSchema = z.strictObject({
  id: text,
  kind: levelKind,
  title: text,
  count: z.number().int().min(0),
  passMark: z.number(),
  source: sourceSchema,
  hintsOpen: z.boolean().optional(),
  timerSeconds: z.number().positive().optional(),
});

const rawPackSchema = z.strictObject({
  topic: z.strictObject({
    id: z.string().regex(/^[A-Z]\d{2}$/, 'must look like A09'),
    courseId: z.enum(COURSE_IDS),
    unitId: text,
    unitTitle: text,
    title: text,
    summary: text,
    order: z.number().int(),
    theory: z.boolean().optional(),
  }),
  concepts: z.array(z.strictObject({ id: text, title: text, oneLiner: text, links: z.array(text) })),
  lesson: z.array(lessonBlockSchema),
  cards: z.array(
    z.strictObject({
      id: text,
      conceptId: text,
      front: text,
      back: text,
      example: text,
      usualMistake: text,
    }),
  ),
  handwritten: z.array(rawQuestionSchema),
  ladder: z.array(levelSchema),
  glossary: z.array(z.strictObject({ term: text, definition: text })),
});

/** Shape-only schema; `validatePack` adds the cross-field rules. */
export const topicPackSchema = rawPackSchema as unknown as z.ZodType<TopicPack>;

export type PackValidation = { ok: true; pack: TopicPack } | { ok: false; errors: string[] };

/** `cards[3].conceptId` style path. */
function formatPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const part of path) {
    if (typeof part === 'number') out += `[${part}]`;
    else out += out === '' ? String(part) : `.${String(part)}`;
  }
  return out === '' ? '(pack)' : out;
}

function duplicates(values: string[]): Set<string> {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) dup.add(v);
    seen.add(v);
  }
  return dup;
}

/** Rules that need more than one field. Every message starts with the path it is about. */
function checkRules(pack: TopicPack): string[] {
  const errors: string[] = [];
  const { topic } = pack;

  if (!topic.id.startsWith(topic.courseId)) {
    errors.push(`topic.id: '${topic.id}' must start with the course id '${topic.courseId}'`);
  }

  // Concepts.
  const nConcepts = pack.concepts.length;
  if (nConcepts < PACK_RULES.minConcepts || nConcepts > PACK_RULES.maxConcepts) {
    errors.push(
      `concepts: need ${PACK_RULES.minConcepts} to ${PACK_RULES.maxConcepts} concepts, found ${nConcepts}`,
    );
  }
  const conceptIds = new Set(pack.concepts.map((c) => c.id));
  for (const id of duplicates(pack.concepts.map((c) => c.id))) {
    errors.push(`concepts: duplicate concept id '${id}'`);
  }
  pack.concepts.forEach((c, i) => {
    c.links.forEach((link, j) => {
      if (!conceptIds.has(link)) errors.push(`concepts[${i}].links[${j}]: unknown concept '${link}'`);
    });
  });

  // Cards.
  const needsMore = topic.courseId === 'L' || topic.theory === true;
  const minCards = needsMore ? PACK_RULES.minCardsTheory : PACK_RULES.minCards;
  if (pack.cards.length < minCards) {
    errors.push(`cards: need at least ${minCards} cards for this topic, found ${pack.cards.length}`);
  }
  for (const id of duplicates(pack.cards.map((c) => c.id))) {
    errors.push(`cards: duplicate card id '${id}'`);
  }
  pack.cards.forEach((c, i) => {
    if (!conceptIds.has(c.conceptId)) errors.push(`cards[${i}].conceptId: unknown concept '${c.conceptId}'`);
  });

  // Lesson.
  const teaching = pack.lesson.filter((b) => b.type !== 'check' && b.type !== 'why').length;
  if (teaching < PACK_RULES.minLessonBlocks || teaching > PACK_RULES.maxLessonBlocks) {
    errors.push(
      `lesson: need ${PACK_RULES.minLessonBlocks} to ${PACK_RULES.maxLessonBlocks} blocks other than check and why, found ${teaching}`,
    );
  }
  if (!pack.lesson.some((b) => b.type === 'why')) {
    errors.push(`lesson: needs at least one 'why' block`);
  }

  // Hand-written questions.
  const hwPattern = new RegExp(`^hw:${topic.id}:\\d{2}$`);
  const hwIds = new Set(pack.handwritten.map((q) => q.id));
  for (const id of duplicates(pack.handwritten.map((q) => q.id))) {
    errors.push(`handwritten: duplicate question id '${id}'`);
  }
  pack.handwritten.forEach((q, i) => {
    if (!hwPattern.test(q.id)) errors.push(`handwritten[${i}].id: '${q.id}' must look like hw:${topic.id}:01`);
    if (q.topicId !== topic.id) {
      errors.push(`handwritten[${i}].topicId: '${q.topicId}' must be '${topic.id}'`);
    }
    if (!conceptIds.has(q.conceptId)) {
      errors.push(`handwritten[${i}].conceptId: unknown concept '${q.conceptId}'`);
    }
  });

  // Ladder.
  pack.ladder.forEach((level, i) => {
    const at = `ladder[${i}]`;
    const expected = levelId(topic.id, i + 1);
    if (level.id !== expected) errors.push(`${at}.id: '${level.id}' should be '${expected}'`);
    if (!(level.passMark > 0 && level.passMark <= 1)) {
      errors.push(`${at}.passMark: ${level.passMark} must be above 0 and at most 1`);
    }
    if (level.kind !== 'lesson' && level.kind !== 'cards' && level.count < 1) {
      errors.push(`${at}.count: a '${level.kind}' level needs at least 1 question`);
    }
    level.source.conceptIds?.forEach((id, j) => {
      if (!conceptIds.has(id)) errors.push(`${at}.source.conceptIds[${j}]: unknown concept '${id}'`);
    });
    level.source.handwrittenIds?.forEach((id, j) => {
      if (!hwIds.has(id)) errors.push(`${at}.source.handwrittenIds[${j}]: unknown hand-written question '${id}'`);
    });
  });
  if (pack.ladder[0]?.kind !== 'lesson') errors.push(`ladder[0].kind: the first level must be 'lesson'`);
  if (pack.ladder[1]?.kind !== 'cards') errors.push(`ladder[1].kind: the second level must be 'cards'`);

  return errors;
}

/** Validate an unknown value as a topic pack: shape first, then the cross-field rules. */
export function validatePack(p: unknown): PackValidation {
  const parsed = rawPackSchema.safeParse(p);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => `${formatPath(issue.path)}: ${issue.message}`),
    };
  }
  const pack = parsed.data as unknown as TopicPack;
  const errors = checkRules(pack);
  return errors.length > 0 ? { ok: false, errors } : { ok: true, pack };
}
