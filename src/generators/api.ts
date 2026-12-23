import type { Difficulty, Question } from '@/content/types';
import { makeRng, type Rng } from './rng';

export interface GenContext {
  seed: number;
  attempt: number;
}

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';

export interface Template<Q extends Question = Question> {
  id: string;
  topicId: string;
  conceptId: string;
  kind: Q['kind'];
  difficulty: Difficulty;
  version: number;
  marks: number;
  /** The same question whatever the seed (only its options move): a session asks it once at most. */
  fixed?: true;
  /** Return null to reject this attempt (for example an awkward number combination). */
  generate(rng: Rng, ctx: GenContext): Omit<Q, StaticKeys> | null;
  /** Independent check that the generated question is internally consistent. */
  verify(q: Q): boolean;
}

/** `gen:<templateId>:<version>:<seed>` */
export function questionId(t: Template, seed: number): string {
  return `gen:${t.id}:${t.version}:${seed}`;
}

export class SeedRejectedError extends Error {
  constructor(
    public templateId: string,
    public seed: number,
    public attempts: number,
  ) {
    super(`Template ${templateId} rejected seed ${seed} on all ${attempts} attempts`);
    this.name = 'SeedRejectedError';
  }
}

export interface BuildResult {
  question: Question;
  rejected: number;
}

/**
 * Build the question for `seed`. Attempt n draws from
 * makeRng(`${t.id}:${t.version}:${seed}:${n}`); the id always uses the requested seed.
 */
export function buildQuestion(t: Template, seed: number, maxAttempts = 20): BuildResult {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const rng = makeRng(`${t.id}:${t.version}:${seed}:${attempt}`);
    const generated = t.generate(rng, { seed, attempt });
    if (generated === null) continue;
    const question = {
      id: questionId(t, seed),
      templateId: t.id,
      topicId: t.topicId,
      conceptId: t.conceptId,
      kind: t.kind,
      difficulty: t.difficulty,
      marks: t.marks,
      ...generated,
    } as Question;
    return { question, rejected: attempt };
  }
  throw new SeedRejectedError(t.id, seed, maxAttempts);
}
