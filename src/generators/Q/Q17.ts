/**
 * Q17 Seating arrangements: question templates. Every template is a one-mark, four-option MCQ on a
 * puzzle given in words: a row facing north or south, two rows facing each other, a round table
 * facing the centre or facing outward, and puzzles where each person also likes a different thing.
 * The topic keeps to linear and circular arrangements, as the chapter does: tables with sides and
 * tables where people face both ways are left out. Each puzzle has exactly one arrangement (up to
 * turning a round table), checked by brute force in `verify`. Only this file is picked up by the
 * catalogue.
 */
import type { Template } from '../api';
import { LIKES_ROUND, LIKES_ROW, LINE, ROUND, ROWS, puzzleTemplate, type Spec } from './Q17.puzzle';

const SPECS: Spec[] = [
  // easy: five or six people, four or five clues
  { name: 'row-north-neighbour', concept: 'c1', difficulty: 'easy', kind: 'row', people: [5], face: 'north', types: LINE, clues: [4, 5], kMax: 2, ask: 'kth', askK: [1, 2] },
  { name: 'row-south-neighbour', concept: 'c1', difficulty: 'easy', kind: 'row', people: [5], face: 'south', types: LINE, clues: [4, 5], kMax: 2, ask: 'kth', askK: [1, 2] },
  { name: 'row-end-seat', concept: 'c1', difficulty: 'easy', kind: 'row', people: [5], face: 'any', types: LINE, clues: [4, 5], kMax: 2, ask: 'endpos', askK: [1, 2] },
  { name: 'row-count-between', concept: 'c1', difficulty: 'easy', kind: 'row', people: [5, 6], face: 'any', types: LINE, clues: [4, 5], kMax: 2, ask: 'count' },
  { name: 'two-rows-end', concept: 'c2', difficulty: 'easy', kind: 'rows', people: [8], types: ROWS, clues: [4, 6], kMax: 2, ask: 'endpos', askK: [1] },
  { name: 'circle-in-neighbour', concept: 'c3', difficulty: 'easy', kind: 'circle', people: [6], face: 'in', types: ROUND, clues: [4, 5], kMax: 2, ask: 'kth', askK: [1] },
  { name: 'circle-in-second', concept: 'c3', difficulty: 'easy', kind: 'circle', people: [6], face: 'in', types: ROUND, clues: [4, 5], kMax: 2, ask: 'kth', askK: [2] },
  { name: 'circle-out-neighbour', concept: 'c4', difficulty: 'easy', kind: 'circle', people: [6], face: 'out', types: ROUND, clues: [4, 5], kMax: 2, ask: 'kth', askK: [1] },
  { name: 'circle-out-second', concept: 'c4', difficulty: 'easy', kind: 'circle', people: [6], face: 'out', types: ROUND, clues: [4, 5], kMax: 2, ask: 'kth', askK: [2] },
  { name: 'row-likes-neighbour', concept: 'c6', difficulty: 'easy', kind: 'row', people: [5], face: 'any', attr: true, types: [...LINE, ...LIKES_ROW], clues: [5, 7], kMax: 1, ask: 'attrkth', askK: [1] },
  // medium: six or seven people (eight in two rows), four to six clues
  { name: 'row-kth-seat', concept: 'c1', difficulty: 'medium', kind: 'row', people: [6, 7], face: 'any', types: LINE, clues: [4, 6], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'row-position', concept: 'c1', difficulty: 'medium', kind: 'row', people: [6, 7], face: 'any', types: LINE, clues: [4, 6], kMax: 3, ask: 'position' },
  { name: 'two-rows-faces-neighbour', concept: 'c2', difficulty: 'medium', kind: 'rows', people: [8], types: ROWS, clues: [4, 6], kMax: 2, ask: 'facesside' },
  { name: 'two-rows-from-end', concept: 'c2', difficulty: 'medium', kind: 'rows', people: [8], types: ROWS, clues: [4, 6], kMax: 2, ask: 'endpos', askK: [2, 3] },
  { name: 'two-rows-across-neighbour', concept: 'c2', difficulty: 'medium', kind: 'rows', people: [8], types: ROWS, clues: [4, 6], kMax: 2, ask: 'oppkth', askK: [1] },
  { name: 'circle-seven-kth', concept: 'c3', difficulty: 'medium', kind: 'circle', people: [7], face: 'in', types: ROUND, clues: [4, 6], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'circle-out-kth', concept: 'c4', difficulty: 'medium', kind: 'circle', people: [7], face: 'out', types: ROUND, clues: [4, 6], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'circle-in-count', concept: 'c5', difficulty: 'medium', kind: 'circle', people: [7], face: 'in', types: ROUND, clues: [4, 6], kMax: 3, ask: 'ccount' },
  { name: 'circle-out-opposite-kth', concept: 'c5', difficulty: 'medium', kind: 'circle', people: [6], face: 'out', types: ROUND, clues: [4, 6], kMax: 2, ask: 'oppkth', askK: [1, 2] },
  { name: 'row-likes-second', concept: 'c6', difficulty: 'medium', kind: 'row', people: [5], face: 'any', attr: true, types: [...LINE, ...LIKES_ROW], clues: [5, 7], kMax: 2, ask: 'attrkth', askK: [2] },
  // complex: seven or eight people, five to seven clues
  { name: 'row-seven-kth', concept: 'c1', difficulty: 'complex', kind: 'row', people: [7], face: 'any', types: LINE, clues: [5, 7], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'row-seven-count', concept: 'c1', difficulty: 'complex', kind: 'row', people: [7], face: 'any', types: LINE, clues: [5, 7], kMax: 3, ask: 'count' },
  { name: 'row-eight-kth', concept: 'c1', difficulty: 'complex', kind: 'row', people: [8], face: 'any', types: LINE, clues: [5, 7], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'two-rows-across-kth', concept: 'c2', difficulty: 'complex', kind: 'rows', people: [8], types: ROWS, clues: [5, 7], kMax: 2, ask: 'oppkth', askK: [1, 2] },
  { name: 'circle-eight-kth', concept: 'c3', difficulty: 'complex', kind: 'circle', people: [8], face: 'in', types: ROUND, clues: [5, 7], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'circle-out-eight-kth', concept: 'c4', difficulty: 'complex', kind: 'circle', people: [8], face: 'out', types: ROUND, clues: [5, 7], kMax: 3, ask: 'kth', askK: [2, 3] },
  { name: 'circle-eight-opposite-kth', concept: 'c5', difficulty: 'complex', kind: 'circle', people: [8], face: 'in', types: ROUND, clues: [5, 7], kMax: 3, ask: 'oppkth', askK: [1, 2] },
  { name: 'circle-out-count', concept: 'c5', difficulty: 'complex', kind: 'circle', people: [8], face: 'out', types: ROUND, clues: [5, 7], kMax: 3, ask: 'ccount' },
  { name: 'circle-likes-kth', concept: 'c6', difficulty: 'complex', kind: 'circle', people: [5], face: 'in', attr: true, types: [...ROUND, ...LIKES_ROUND], clues: [5, 7], kMax: 2, ask: 'attrkth', askK: [1, 2] },
  { name: 'circle-out-likes-kth', concept: 'c6', difficulty: 'complex', kind: 'circle', people: [5], face: 'out', attr: true, types: [...ROUND, ...LIKES_ROUND], clues: [5, 7], kMax: 2, ask: 'attrkth', askK: [1, 2] },
];

export const SPEC_LIST: readonly Spec[] = SPECS;

export const templates: Template[] = SPECS.map(puzzleTemplate) as Template[];
