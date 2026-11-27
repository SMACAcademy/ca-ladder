/**
 * Q15 small-letter blank series (c5): a row of small letters is one block written again and again,
 * with some letters left as blanks, and the learner picks the option whose letters fill every
 * blank in order, left to right. The block is drawn fresh each time from a, b, c and d, and is never
 * itself a shorter block repeated.
 *
 * One answer only: the answer, put in the blanks, makes the row repeat with the block's length; no
 * wrong option, put in the blanks, makes the row repeat with any length up to half the row, read
 * the same from either end, or grow run by run (aa bb aaa bbb); no other block length up to half
 * the row fits the letters shown and fills the blanks another way; and every place of the block
 * shows in the row at least once, so the row fixes the answer. Each verify reads the row back from
 * the prompt, puts every option in the blanks and checks all of this again.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import { answerText, mcqMeta, withRetries, wordMcq, wrongTexts } from './Q15.shared';

const BLANK = '_';

const LEADS = [
  'Which option, read from left to right, fills the blanks of this letter series',
  'Choose the letters that complete this series when written into the blanks in order',
  'Pick the option whose letters, in order, fill the gaps in this series',
];

const CONVENTIONS = [
  'The series is one block of letters written again and again, with no break.',
  'Each _ stands for one missing letter.',
  'The letters of an option go into the blanks in order, from left to right.',
];

/** True when the row repeats every q letters: each letter equals the one q places after it. */
export function repeatsEvery(row: readonly string[], q: number): boolean {
  if (q < 1 || q >= row.length) return false;
  for (let i = 0; i + q < row.length; i++) if (row[i] !== row[i + q]) return false;
  return true;
}

/** The lengths up to half the row with which the row repeats. */
export function repeatLengths(row: readonly string[]): number[] {
  const out: number[] = [];
  for (let q = 1; 2 * q <= row.length; q++) if (repeatsEvery(row, q)) out.push(q);
  return out;
}

/** The places of the blanks, left to right. */
export const blanksOf = (masked: readonly string[]) => masked.flatMap((t, i) => (t === BLANK ? [i] : []));

/** The row with the letters of `fill` written into the blanks in order; null when the counts differ. */
export function fillIn(masked: readonly string[], fill: string): string[] | null {
  const blanks = blanksOf(masked);
  if (fill.length !== blanks.length) return null;
  const row = [...masked];
  blanks.forEach((i, k) => {
    row[i] = fill[k] ?? '';
  });
  return row;
}

/** The row printed in a prompt after its last ': ', as letters and blanks. */
export const rowIn = (text: string) => text.slice(text.lastIndexOf(': ') + 2).split(' ');

/** True when every place of a block of length p shows a letter somewhere in the row. */
function everyPlaceShown(masked: readonly string[], p: number): boolean {
  return Array.from({ length: p }, (_, r) => masked.some((t, i) => i % p === r && t !== BLANK)).every(Boolean);
}

/** True when the block is not a shorter block written again (abab is ab twice) and uses two letters or more. */
function primitive(block: readonly string[]): boolean {
  const p = block.length;
  for (let q = 1; q < p; q++) if (p % q === 0 && repeatsEvery(block, q)) return false;
  return true;
}

/**
 * The fill of a learner who takes the block as q letters long and copies into each blank, left to
 * right, the letter q places before it (their own earlier fills included), or q places after it
 * for a blank too near the start. Empty when the letter to copy is itself still a blank.
 */
function copyFill(masked: readonly string[], q: number): { fill: string; after: boolean } {
  const row = [...masked];
  let after = false;
  for (const i of blanksOf(masked)) {
    const j = i - q >= 0 ? i - q : i + q;
    if (j !== i - q) after = true;
    const v = row[j];
    if (v === undefined || v === BLANK) return { fill: '', after };
    row[i] = v;
  }
  return { fill: blanksOf(masked).map((i) => row[i]).join(''), after };
}

/** `count` blank places drawn from [from, n), no two side by side, left to right. */
function drawBlanks(rng: Rng, n: number, from: number, count: number): number[] | null {
  const chosen: number[] = [];
  for (const i of rng.shuffle(Array.from({ length: n - from }, (_, k) => from + k))) {
    if (chosen.length === count) break;
    if (chosen.some((c) => Math.abs(c - i) < 2)) continue;
    chosen.push(i);
  }
  return chosen.length === count ? chosen.sort((a, b) => a - b) : null;
}

/** The row cut into blocks for the working: abc abc abc. */
const inBlocks = (row: readonly string[], p: number) =>
  Array.from({ length: Math.ceil(row.length / p) }, (_, k) => row.slice(k * p, k * p + p).join('')).join(' ');

/** True when the row reads the same from either end (a mirrored series such as abccba). */
export const mirrored = (row: readonly string[]) => row.every((t, i) => t === row[row.length - 1 - i]);

/**
 * True when the row is a growing series of runs: the runs cycle through two or three letters and
 * each round is one letter longer than the last (aa bb aaa bbb), the last run perhaps cut short.
 */
export function growing(row: readonly string[]): boolean {
  const runs: { t: string; len: number }[] = [];
  for (const t of row) {
    const last = runs[runs.length - 1];
    if (last !== undefined && last.t === t) last.len++;
    else runs.push({ t, len: 1 });
  }
  const first = runs[0]?.len ?? 0;
  return [2, 3].some(
    (c) =>
      runs.length >= 2 * c &&
      runs.every((r, k) => {
        const want = first + Math.floor(k / c);
        const sameLetter = k < c || r.t === runs[k - c]?.t;
        return sameLetter && (k === runs.length - 1 ? r.len <= want : r.len === want);
      }),
  );
}

/**
 * True when every block length up to half the row that agrees with the letters shown, and shows a
 * letter at each of its places, fills the blanks with `answer`: no other repeating block, even one
 * missing from the options, reads the row another way.
 */
function onlyFilling(masked: readonly string[], answer: string): boolean {
  for (let q = 1; 2 * q <= masked.length; q++) {
    const at = new Map<number, string>();
    let fits = true;
    masked.forEach((t, i) => {
      if (t === BLANK) return;
      const seen = at.get(i % q);
      if (seen !== undefined && seen !== t) fits = false;
      at.set(i % q, t);
    });
    if (fits && at.size === q && blanksOf(masked).map((i) => at.get(i % q)).join('') !== answer) return false;
  }
  return true;
}

/**
 * True when no wrong option, put in the blanks, gives the row another reading: a repeat with any
 * length up to half of it, a mirrored row, or a growing series of runs.
 */
function noWrongRepeats(masked: readonly string[], wrong: readonly string[]): boolean {
  return wrong.every((w) => {
    const row = fillIn(masked, w);
    return row !== null && repeatLengths(row).length === 0 && !mirrored(row) && !growing(row);
  });
}

interface Shape {
  periods: readonly number[];
  letters: readonly string[];
  /** Fewest different letters in the block. */
  minLetters: number;
  /** Blocks in the row, for each block length. */
  blocks: (p: number) => readonly number[];
  blanks: number;
  /** True when blanks may fall in the first block. */
  blanksInFirst: boolean;
}

function build(rng: Rng, s: Shape, slipsFor: (x: Parts) => { value: string; mistake: string; why: string; key?: true }[]) {
  const p = rng.pick(s.periods);
  const block = Array.from({ length: p }, () => rng.pick(s.letters));
  if (new Set(block).size < s.minLetters || !primitive(block)) return null;
  const r = rng.pick(s.blocks(p));
  const n = p * r;
  const row = Array.from({ length: n }, (_, i) => block[i % p] ?? '');
  const blanks = drawBlanks(rng, n, s.blanksInFirst ? 0 : p, s.blanks);
  if (blanks === null) return null;
  const masked = row.map((t, i) => (blanks.includes(i) ? BLANK : t));
  if (!everyPlaceShown(masked, p)) return null;
  const answer = blanks.map((i) => row[i]).join('');
  const parts: Parts = { p, block: block.join(''), blanks, masked, answer };
  const grouped = inBlocks(row, p);
  return wordMcq(rng, {
    prompt: rich(`${rng.pick(LEADS)}: ${masked.join(' ')}`),
    conventions: CONVENTIONS,
    hints: [
      'Look for a stretch of letters that comes again, and count how many letters it has.',
      'Write the block under the series and read off the letter that falls at each blank.',
    ],
    working: [
      { title: 'The block', text: `the letters repeat every ${p}: ${block.join('')}` },
      { title: 'The blanks', text: blanks.map((i, k) => `blank ${k + 1} is letter ${i + 1}, place ${(i % p) + 1} of the block: ${answer[k]}`).join('; ') },
      { title: 'Check', text: `the full series is ${grouped}` },
    ],
    explanation: `The series is the block ${block.join('')} written ${r} times: ${grouped}. Reading the blanks from left to right gives ${answer}.`,
    correct: answer,
    errors: slipsFor(parts),
    accept: (wrong) => {
      const full = fillIn(masked, answer);
      return full !== null && repeatsEvery(full, p) && repeatLengths(full)[0] === p && onlyFilling(masked, answer) && noWrongRepeats(masked, wrong);
    },
  });
}

interface Parts {
  p: number;
  block: string;
  blanks: number[];
  masked: string[];
  answer: string;
}

const reversed = (x: Parts) => ({
  value: [...x.answer].reverse().join(''),
  mistake: 'Found the right letters but wrote them from the last blank back to the first.',
  why: `The letters go into the blanks from left to right, which gives ${x.answer}; read from the last blank back they give ${[...x.answer].reverse().join('')}.`,
});

const rotated = (x: Parts) => ({
  value: x.answer.slice(1) + x.answer.slice(0, 1),
  mistake: 'Skipped the first blank, filled the others in order, and put the first blank’s letter last.',
  why: `Blank by blank the letters are ${x.answer}; this option moves each of them one blank to the left.`,
});

const oneOn = (x: Parts) => ({
  value: x.blanks.map((i) => x.block[(i + 1) % x.p]).join(''),
  mistake: 'Gave each blank the letter one place further on in the block.',
  why: `Each blank takes the letter at its own place in the block ${x.block}, not the one after it: blank by blank that gives ${x.answer}.`,
});

function miscounted(x: Parts, q: number) {
  const { fill, after } = copyFill(x.masked, q);
  return {
    value: fill,
    mistake: `Took the block as ${q} letters long instead of ${x.p}: copied into each blank the letter ${q} places before it${after ? ' (or after it, for a blank near the start)' : ''}.`,
    why: `The letters repeat every ${x.p}, not every ${q}: the block is ${x.block}.`,
  };
}

// ---------------------------------------------------------------- easy: the first block shown whole

export const letterBlanksTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-blanks', 'c5', 'easy'),
  generate: withRetries(
    (rng) =>
      build(
        rng,
        { periods: [3, 4], letters: ['a', 'b', 'c'], minLetters: 2, blocks: (p) => (p === 3 ? [4, 5] : [3, 4]), blanks: 4, blanksInFirst: false },
        (x) => [{ ...reversed(x), key: true }, rotated(x), oneOn(x), miscounted(x, x.p - 1)],
      ),
    40,
  ),
  verify: (q) => verifyBlanks(q, false),
};

// ---------------------------------------------------------------- medium: the block pieced together

export const letterBlanksHiddenBlockTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-blanks-hidden-block', 'c5', 'medium'),
  generate: withRetries(
    (rng) =>
      build(
        rng,
        { periods: [4, 5], letters: ['a', 'b', 'c', 'd'], minLetters: 3, blocks: (p) => (p === 4 ? [3, 4] : [3]), blanks: 5, blanksInFirst: true },
        (x) => [{ ...miscounted(x, x.p - 1), key: true }, reversed(x), rotated(x), oneOn(x), miscounted(x, x.p + 1)],
      ),
    40,
  ),
  verify: (q) => verifyBlanks(q, true),
};

/**
 * Rebuild the filled series from the printed row and the marked answer: it must repeat with a
 * block that shows at every place, have at least three blocks, no other block length up to half the
 * row may fill it another way, and no wrong option may give the row
 * another reading (a repeat up to half its length, a mirror or a growing series of runs).
 */
function verifyBlanks(q: McqQuestion, blanksInFirst: boolean): boolean {
  const masked = rowIn(q.prompt.text);
  if (!masked.every((t) => t === BLANK || /^[a-d]$/.test(t))) return false;
  const full = fillIn(masked, answerText(q));
  if (full === null || !full.every((t) => /^[a-d]$/.test(t))) return false;
  const p = repeatLengths(full)[0];
  if (p === undefined || full.length < 3 * p || full.length % p !== 0) return false;
  if (!everyPlaceShown(masked, p)) return false;
  if (!blanksInFirst && blanksOf(masked).some((i) => i < p)) return false;
  return onlyFilling(masked, answerText(q)) && noWrongRepeats(masked, wrongTexts(q));
}
