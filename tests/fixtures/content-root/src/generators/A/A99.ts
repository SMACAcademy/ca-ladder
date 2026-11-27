import type { TfQuestion } from '@/content/types';
import type { Template } from '@/generators/api';

const simpleTf: Template<TfQuestion> = {
  id: 'A99.simple-tf',
  topicId: 'A99',
  conceptId: 'c1',
  kind: 'tf',
  difficulty: 'easy',
  version: 1,
  marks: 1,
  generate(rng) {
    const n = rng.int(2, 9);
    return {
      prompt: { text: `${n} is greater than 1.` },
      conventions: [],
      hints: ['Compare with 1.'],
      working: [{ title: 'Compare', text: `${n} is more than 1.` }],
      explanation: `${n} is greater than 1.`,
      answer: true,
      reason: 'Every number from 2 upwards is greater than 1.',
      errors: [],
    };
  },
  verify: (q) => q.answer === true,
};

export const templates: Template[] = [simpleTf];
