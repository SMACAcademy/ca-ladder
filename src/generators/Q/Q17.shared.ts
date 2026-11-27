/**
 * Shared pieces for the Q17 seating-arrangement templates: template metadata, the people and the
 * things they like, and the words for counts and places. The option builder `textMcq` comes from
 * the shared objective module, like every Paper 3 topic.
 */
import type { Difficulty } from '@/content/types';

export { answerText, err, textMcq, withRetries, type McqBody } from '../shared/objective';

export const TOPIC = 'Q17';

/** Static fields of a Q17 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** One name for each initial, so no two people in a puzzle can be mixed up. */
export const NAMES = [
  'Arjun', 'Bhavna', 'Chetan', 'Divya', 'Esha', 'Farhan', 'Gopal', 'Hema', 'Ishaan', 'Jaya', 'Kiran', 'Lata',
  'Manoj', 'Neha', 'Omkar', 'Pooja', 'Rohit', 'Sana', 'Tarun', 'Uma', 'Varun', 'Yamini', 'Zubin',
] as const;

/** Things the people like in an attribute puzzle; each value is written as it reads after “likes”. */
export interface AttrSet {
  noun: string;
  values: readonly string[];
}

export const ATTR_SETS: readonly AttrSet[] = [
  { noun: 'fruit', values: ['mangoes', 'guavas', 'apples', 'bananas', 'papayas', 'grapes', 'oranges'] },
  { noun: 'colour', values: ['red', 'blue', 'green', 'yellow', 'white', 'black', 'pink'] },
  { noun: 'sport', values: ['cricket', 'hockey', 'chess', 'tennis', 'kabaddi', 'badminton', 'football'] },
];

export const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;
export const ORDINALS = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'] as const;

export const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);
export const ordinal = (n: number) => ORDINALS[n] ?? `${n}th`;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 'A', 'A and B', 'A, B and C'. */
export function listText(xs: readonly string[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1] ?? ''}`;
}

/** 'immediately' for 1, else 'second', 'third': the word before “to the right of”. */
export const placeWord = (k: number) => (k === 1 ? 'immediately' : ordinal(k));

export type Side = 'left' | 'right';
export const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');
