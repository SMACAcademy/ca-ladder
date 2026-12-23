import type { Question } from '@/content/types';
import { buildQuestion, SeedRejectedError, type Template } from '@/generators/api';
import { MAX_SEED } from '@/learning/ladder';

const TRIES = 8;

/** Generated questions can be tried again with new numbers; hand-written ones and fixed templates, which ask the same thing again, cannot. */
export function canTrySimilar(q: Question, templates: Template[]): boolean {
  return q.id.startsWith('gen:') && templates.some((t) => t.id === q.templateId && !t.fixed);
}

/** A new question from the same template with a fresh seed, or null when none could be built. */
export function similarQuestion(q: Question, templates: Template[], random: () => number = Math.random): Question | null {
  const template = templates.find((t) => t.id === q.templateId);
  if (!template || template.fixed || !q.id.startsWith('gen:')) return null;
  for (let i = 0; i < TRIES; i++) {
    const seed = 1 + Math.floor(random() * MAX_SEED);
    try {
      const built = buildQuestion(template, seed).question;
      if (built.id !== q.id) return built;
    } catch (error) {
      if (!(error instanceof SeedRejectedError)) throw error;
    }
  }
  return null;
}
