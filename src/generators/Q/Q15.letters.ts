/**
 * Q15 letter templates: letter series (c5) and letter and number coding (c6). Letters are taken
 * by their places in the alphabet (A = 1 to Z = 26) and no letter is moved past A or Z. A letter
 * series is kept only when the common series rules, run on the places, give one answer among its
 * options; a code question only when every common code that fits the example gives the same
 * answer. Each verify reads the example and the target back from the printed prompt, works the
 * rule out again from the letters, and repeats the one-answer check.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  NO_WRAP,
  ONE_RULE,
  POSITIONS,
  SAME_CODE,
  answerText,
  codesFor,
  diffs,
  err,
  fitsAnyRule,
  filled,
  letterAt,
  letterSeriesIn,
  mcqMeta,
  numberCode,
  numberCodesFor,
  oneAnswer,
  places,
  pos,
  twoWords,
  withRetries,
  wordMcq,
  wordOf,
  wordsCodedAs,
  wrongTexts,
} from './Q15.shared';

const shift = (word: string, by: (i: number) => number) => wordOf(places(word).map((p, i) => p + by(i)));
const reverse = (w: string) => [...w].reverse().join('');
const opposite = (w: string) => wordOf(places(w).map((p) => 27 - p));
const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const steps = (n: number) => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'place' : 'places'} ${n > 0 ? 'on' : 'back'}`;

/** The capital words of three or more letters in a prompt, in order. */
const capsIn = (text: string) => [...text.matchAll(/\b[A-Z]{3,}\b/g)].map((m) => m[0]);

// ---------------------------------------------------------------- c5 letter series

const NEXT_LETTER = ['Which letter comes next in this series', 'Find the next letter of this series', 'What is the next letter in this series'];

function letterSeriesBody(
  rng: Parameters<typeof wordMcq>[0],
  p: {
    given: number[];
    answer: number;
    errors: { value: number; mistake: string; why: string; key?: true }[];
    hints: string[];
    working: McqQuestion['working'];
    explanation: string;
  },
) {
  const terms: (number | null)[] = [...p.given, null];
  const okPlace = (n: number) => Number.isInteger(n) && n >= 1 && n <= 26 && n !== p.answer;
  return wordMcq(rng, {
    prompt: rich(`${rng.pick(NEXT_LETTER)}: ${[...p.given.map(letterAt), '?'].join(', ')}`),
    conventions: [POSITIONS, NO_WRAP, ONE_RULE],
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    correct: letterAt(p.answer),
    errors: p.errors.filter((e) => okPlace(e.value)).map((e) => ({ ...e, value: letterAt(e.value) })),
    accept: (wrong) => oneAnswer(terms, p.answer, wrong.map(pos)),
  });
}

function readLetters(q: McqQuestion) {
  const terms = letterSeriesIn(q.prompt.text);
  return { terms, answer: pos(answerText(q)), others: wrongTexts(q).map(pos) };
}


export const letterStepNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-step-next', 'c5', 'easy'),
  generate: withRetries((rng) => {
    const g = rng.int(2, 5);
    const up = rng.bool(0.7);
    const step = up ? g : -g;
    const p0 = up ? rng.int(1, 26 - 5 * g) : rng.int(1 + 5 * g, 26);
    const given = Array.from({ length: 5 }, (_, i) => p0 + i * step);
    const last = given[4] ?? 0;
    const answer = last + step;
    return letterSeriesBody(rng, {
      given,
      answer,
      errors: [
        { value: last + (up ? g - 1 : -(g - 1)), mistake: 'Counted the letters skipped as the step.', why: `${letterAt(given[0] ?? 0)} to ${letterAt(given[1] ?? 0)} skips ${g - 1} ${g - 1 === 1 ? 'letter' : 'letters'} but is a step of ${g} places.`, key: true },
        { value: last + (up ? g + 1 : -(g + 1)), mistake: 'Counted both end letters as well as the gap.', why: `The step is the difference of the places: ${g}.` },
        { value: last + 2 * step, mistake: 'Counted one place too far: gave the letter after the next one.', why: `The next letter is one step of ${g} on from ${letterAt(last)}.` },
        { value: 27 - answer, mistake: 'Gave the letter in the same place counted from Z.', why: `The series moves through the alphabet from A; ${letterAt(answer)} is ${g} places ${up ? 'after' : 'before'} ${letterAt(last)}.` },
      ],
      hints: ['Write the place of each letter in the alphabet (A = 1).', 'Find the step between neighbouring places.'],
      working: [
        { title: 'Places', text: `${given.join(', ')}: ${signed(step)} each time` },
        { title: 'Next', text: `${last} ${up ? '+' : '−'} ${g} = ${answer}, which is ${letterAt(answer)}` },
      ],
      explanation: `The letters are ${g} places apart (${given.join(', ')}), so the next is ${letterAt(answer)}, place ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = readLetters(q);
    const given = terms.slice(0, -1);
    if (terms.at(-1) !== null || given.some((t) => t === null)) return false;
    const d = diffs(given as number[]);
    return d.every((x) => x === d[0]) && answer === (given.at(-1) ?? NaN) + (d[0] ?? NaN) && oneAnswer(terms, answer, others);
  },
};

export const letterRisingGapNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-rising-gap-next', 'c5', 'medium'),
  generate: withRetries((rng) => {
    const g0 = rng.int(1, 3);
    const up = rng.bool(0.7);
    const span = 5 * g0 + 10;
    if (span > 25) return null;
    const p0 = up ? rng.int(1, 26 - span) : rng.int(1 + span, 26);
    const sign = up ? 1 : -1;
    const given = [p0];
    for (let i = 0; i < 4; i++) given.push((given[i] ?? 0) + sign * (g0 + i));
    const last = given[4] ?? 0;
    const lastGap = g0 + 3;
    const nextGap = g0 + 4;
    const answer = last + sign * nextGap;
    return letterSeriesBody(rng, {
      given,
      answer,
      errors: [
        { value: last + sign * lastGap, mistake: 'Kept the last gap instead of letting it grow.', why: `The gaps grow by one each time: ${g0}, ${g0 + 1}, ${g0 + 2}, ${lastGap}, so the next gap is ${nextGap}.`, key: true },
        { value: last + sign * (nextGap + 1), mistake: 'Let the gap grow by two this time.', why: `After a gap of ${lastGap} the next gap is ${nextGap}.` },
        { value: last + sign * (nextGap - 1), mistake: 'Counted the letters skipped as the gap.', why: `The gap is the difference of the places, ${nextGap}, which skips ${nextGap - 1} ${nextGap - 1 === 1 ? 'letter' : 'letters'}.` },
        { value: (given[3] ?? 0) + sign * nextGap, mistake: 'Moved on from the letter before the last.', why: `The next gap is counted from the last letter, ${letterAt(last)}.` },
      ],
      hints: ['Write the place of each letter in the alphabet (A = 1).', 'Look at how the gaps between the places change.'],
      working: [
        { title: 'Places', text: given.join(', ') },
        { title: 'Gaps', text: `${diffs(given).map(signed).join(', ')}: one more each time` },
        { title: 'Next', text: `${last} ${up ? '+' : '−'} ${nextGap} = ${answer}, which is ${letterAt(answer)}` },
      ],
      explanation: `The gaps between the letters grow by one (${diffs(given).map((x) => Math.abs(x)).join(', ')}), so the next gap is ${nextGap} and the next letter is ${letterAt(answer)}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = readLetters(q);
    if (terms.at(-1) !== null || terms.slice(0, -1).some((t) => t === null)) return false;
    const gaps = diffs(filled(terms, answer)).map(Math.abs);
    return gaps.every((x, i) => i === 0 || x === (gaps[i - 1] ?? NaN) + 1) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c5 complex: groups of letters

/** True when the group, put after the given groups, keeps every column on a common series rule. */
function groupFits(groups: readonly string[], next: string): boolean {
  if (next.length !== (groups[0] ?? '').length) return false;
  return [...next].every((_, c) => fitsAnyRule([...groups.map((g) => pos(g[c] ?? '')), pos(next[c] ?? '')]));
}

export const letterGroupNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-group-next', 'c5', 'complex'),
  generate: withRetries((rng) => {
    const inner = rng.pick([1, 2, 3, -1, -2]);
    const jump = rng.int(3, 7);
    const width = 3;
    const startMin = inner > 0 ? 1 : 1 - 2 * inner;
    const startMax = 26 - 3 * jump - (inner > 0 ? 2 * inner : 0);
    if (startMax < startMin) return null;
    const s0 = rng.int(startMin, startMax);
    const group = (start: number, step: number) => wordOf(Array.from({ length: width }, (_, i) => start + i * step));
    const groups = [0, 1, 2].map((k) => group(s0 + k * jump, inner));
    const answer = group(s0 + 3 * jump, inner);
    const lastEnd = pos((groups[2] ?? '').at(-1) ?? '');
    const errors = [
      err(group(lastEnd + inner, inner), 'Carried on from the last letter of the third group.', `Each group starts ${jump} places after the start of the one before, not after its last letter.`, true),
      err(group(s0 + 3 * jump + 1, inner), `Let each group start ${jump + 1} places on.`, `${groups[0]?.[0]} to ${groups[1]?.[0]} is ${jump} places.`),
      err(group(s0 + 3 * jump - 1, inner), `Let each group start ${jump - 1} places on.`, `${groups[0]?.[0]} to ${groups[1]?.[0]} is ${jump} places.`),
      err(group(s0 + 3 * jump, inner + (inner > 0 ? 1 : -1)), 'Spaced the letters inside the group one place too far.', `Inside each group the letters step ${signed(inner)}.`),
    ];
    const lead = rng.pick(['Which group of letters comes next', 'Find the next group of letters', 'What is the next group in this series']);
    const prompt = `${lead}: ${groups.join(', ')}, ?`;
    return wordMcq(rng, {
      prompt: rich(prompt),
      conventions: [POSITIONS, NO_WRAP, ONE_RULE],
      hints: ['Compare the first letters of the groups, then the letters inside one group.', 'Write the places of the letters (A = 1).'],
      working: [
        { title: 'First letters', text: `${groups.map((g) => g[0]).join(', ')}: ${jump} places apart` },
        { title: 'Inside a group', text: `the letters step ${signed(inner)}` },
        { title: 'Next group', text: `starts at ${letterAt(s0 + 3 * jump)}: ${answer}` },
      ],
      explanation: `Each group starts ${jump} places after the one before (${groups.map((g) => g[0]).join(', ')}, then ${answer[0]}), and inside every group the letters step ${signed(inner)}, so the next group is ${answer}.`,
      correct: answer,
      errors,
      accept: (wrong) => groupFits(groups, answer) && wrong.every((w) => !groupFits(groups, w)),
    });
  }, 40),
  verify(q) {
    const tail = q.prompt.text.slice(q.prompt.text.lastIndexOf(': ') + 2);
    const groups = tail.split(', ').filter((g) => g !== '?');
    const answer = answerText(q);
    if (groups.length !== 3 || !groupFits(groups, answer)) return false;
    // Each column must move by the same jump, and the letters inside the new group by the same step.
    const starts = [...groups, answer].map((g) => pos(g[0] ?? ''));
    const jumps = diffs(starts);
    const inner = diffs(places(answer));
    const innerGiven = diffs(places(groups[0] ?? ''));
    return jumps.every((j) => j === jumps[0]) && inner.join() === innerGiven.join() && wrongTexts(q).every((w) => !groupFits(groups, w));
  },
};

// ---------------------------------------------------------------- c6 easy: a shift code read from an example

const CODE_LEADS = [
  (w: string, c: string, t: string) => `In a certain code, ${w} is written as ${c}. How is ${t} written in that code?`,
  (w: string, c: string, t: string) => `If ${w} is coded as ${c}, what is the code for ${t}?`,
  (w: string, c: string, t: string) => `In a code language, ${w} becomes ${c}. What does ${t} become in the same language?`,
];

/** One code question body: the example, the target and the options; kept only when the example fixes the code. */
function codeBody(
  rng: Parameters<typeof wordMcq>[0],
  p: {
    word: string;
    code: string;
    target: string;
    answer: string;
    errors: { value: string; mistake: string; why: string; key?: true }[];
    hints: string[];
    working: McqQuestion['working'];
    explanation: string;
    conventions?: string[];
  },
) {
  if (p.code === '' || p.answer === '') return null;
  const all = codesFor(p.word, p.code, p.target);
  if (all.size !== 1 || !all.has(p.answer)) return null;
  return wordMcq(rng, {
    prompt: rich(rng.pick(CODE_LEADS)(p.word, p.code, p.target)),
    conventions: p.conventions ?? [NO_WRAP, SAME_CODE],
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    correct: p.answer,
    errors: p.errors,
  });
}

/** Example word, its code and the target word of a code question. */
function readCode(q: McqQuestion): [string, string, string] | null {
  const caps = capsIn(q.prompt.text);
  return caps.length === 3 ? [caps[0] ?? '', caps[1] ?? '', caps[2] ?? ''] : null;
}

/** True when every common code fitting the printed example gives the answer, and none gives a wrong option. */
function codeOneAnswer(q: McqQuestion): boolean {
  const parts = readCode(q);
  if (parts === null) return false;
  const all = codesFor(parts[0], parts[1], parts[2]);
  return all.size === 1 && all.has(answerText(q)) && wrongTexts(q).every((w) => !all.has(w));
}

const shiftsOf = (word: string, code: string) => places(code).map((p, i) => p - (places(word)[i] ?? NaN));

export const shiftCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('shift-code', 'c6', 'easy', 2),
  generate: withRetries((rng) => {
    const k = rng.pick([1, 2, 3, 4, -1, -2, -3]);
    const [word, target] = twoWords(rng);
    // A widely printed example, letter for letter, is left out.
    if ((word === 'ROSE' && k === 2) || (word === 'GOLD' && target === 'WIND')) return null;
    const code = shift(word, () => k);
    const answer = shift(target, () => k);
    const k1 = k + Math.sign(k);
    const k2 = k - Math.sign(k);
    return codeBody(rng, {
      word,
      code,
      target,
      answer,
      errors: [
        { value: shift(target, () => -k), mistake: 'Moved the letters the wrong way.', why: `In ${word} → ${code} each letter moves ${steps(k)}.`, key: true },
        { value: shift(target, () => k1), mistake: `Moved each letter ${Math.abs(k1)} places instead of ${Math.abs(k)}.`, why: `${word[0]} → ${code[0]} is a move of ${Math.abs(k)}.` },
        { value: k2 === 0 ? '' : shift(target, () => k2), mistake: `Moved each letter ${Math.abs(k2)} ${Math.abs(k2) === 1 ? 'place' : 'places'} instead of ${Math.abs(k)}.`, why: `${word[0]} → ${code[0]} is a move of ${Math.abs(k)}.` },
        { value: reverse(answer), mistake: 'Wrote the coded letters in reverse order.', why: `In ${word} → ${code} the letters keep their order.` },
      ],
      hints: [`Compare each letter of ${word} with the letter under it in ${code}.`, 'Apply the same move to every letter of the new word.'],
      working: [
        { title: 'The rule', text: `${[...word].map((l, i) => `${l} → ${code[i]}`).join(', ')}: each letter ${steps(k)}` },
        { title: 'Apply it', text: `${[...target].map((l, i) => `${l} → ${answer[i]}`).join(', ')}` },
      ],
      explanation: `Every letter of ${word} moves ${steps(k)} in the alphabet to give ${code}. Moving every letter of ${target} the same way gives ${answer}.`,
    });
  }, 40),
  verify(q) {
    const parts = readCode(q);
    if (parts === null) return false;
    const [word, code, target] = parts;
    const ks = shiftsOf(word, code);
    if (!ks.every((k) => k === ks[0] && k !== 0)) return false;
    return shift(target, () => ks[0] ?? NaN) === answerText(q) && codeOneAnswer(q);
  },
};

export const oppositeLetterCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('opposite-letter-code', 'c6', 'easy'),
  generate: withRetries((rng) => {
    const [word, target] = twoWords(rng);
    const code = opposite(word);
    const answer = opposite(target);
    const k = pos(code[0] ?? '') - pos(word[0] ?? '');
    return codeBody(rng, {
      word,
      code,
      target,
      answer,
      conventions: [POSITIONS, NO_WRAP, SAME_CODE],
      errors: [
        { value: k === 0 ? '' : shift(target, () => k), mistake: `Took the code as a move of ${Math.abs(k)} ${Math.abs(k) === 1 ? 'place' : 'places'}, read from the first letter.`, why: `Only ${word[0]} moves ${Math.abs(k)}; each letter is swapped for the letter as far from Z as it is from A.`, key: true },
        { value: wordOf(places(target).map((p) => 26 - p)), mistake: 'Paired each letter with the one at 26 − its place.', why: 'A pairs with Z, so the partner of the letter at place n is at 27 − n.' },
        { value: reverse(answer), mistake: 'Wrote the coded letters in reverse order.', why: `In ${word} → ${code} the letters keep their order.` },
        { value: wordOf(places(target).map((p) => 28 - p)), mistake: 'Paired each letter with the one at 28 − its place.', why: 'A pairs with Z, so the partner of the letter at place n is at 27 − n.' },
      ],
      hints: [`Find the places of ${word[0]} and ${code[0]}, and of ${word[1]} and ${code[1]}.`, 'Each pair of places adds up to the same number.'],
      working: [
        { title: 'The rule', text: `${[...word].map((l, i) => `${l} (${pos(l)}) → ${code[i]} (${pos(code[i] ?? '')})`).join(', ')}: each pair adds up to 27` },
        { title: 'Apply it', text: `${[...target].map((l, i) => `${l} → ${answer[i]}`).join(', ')}` },
      ],
      explanation: `Each letter of ${word} is swapped for the letter in the same place counted from the other end of the alphabet (A ↔ Z, B ↔ Y): the places add up to 27. The same swap turns ${target} into ${answer}.`,
    });
  }, 40),
  verify(q) {
    const parts = readCode(q);
    if (parts === null) return false;
    const [word, code, target] = parts;
    const sums = places(word).map((p, i) => p + (places(code)[i] ?? NaN));
    if (!sums.every((s) => s === 27)) return false;
    return wordOf(places(target).map((p) => 27 - p)) === answerText(q) && codeOneAnswer(q);
  },
};

// ---------------------------------------------------------------- c6 medium: decoding a word

const DECODE_LEADS = [
  (w: string, c: string, t: string) => `In a certain code, ${w} is written as ${c}. In the same code, a word is written as ${t}. What is the word?`,
  (w: string, c: string, t: string) => `If ${w} is coded as ${c}, which word is coded as ${t}?`,
  (w: string, c: string, t: string) => `In a code language, ${w} becomes ${c}. Which word becomes ${t} in the same language?`,
];

export const decodeShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('decode-shift', 'c6', 'medium', 2),
  generate: withRetries((rng) => {
    const k = rng.pick([1, 2, 3, 4, 5, -1, -2, -3, -4]);
    const [word, answer] = twoWords(rng);
    if ((word === 'ROSE' && k === 2) || (word === 'GOLD' && answer === 'WIND')) return null; // widely printed, letter for letter
    const code = shift(word, () => k);
    const coded = shift(answer, () => k);
    if (code === '' || coded === '') return null;
    const errors = [
      { value: shift(coded, () => k), mistake: 'Moved the coded letters the same way as the code instead of back.', why: `The code moves letters ${steps(k)}, so decoding moves them ${steps(-k)}.`, key: true as const },
      { value: shift(coded, () => -(k + Math.sign(k))), mistake: `Moved the letters back ${Math.abs(k) + 1} places instead of ${Math.abs(k)}.`, why: `${word[0]} → ${code[0]} is a move of ${Math.abs(k)}.` },
      { value: Math.abs(k) === 1 ? coded : shift(coded, () => -(k - Math.sign(k))), mistake: Math.abs(k) === 1 ? 'Gave the code itself as the word.' : `Moved the letters back ${Math.abs(k) - 1} places instead of ${Math.abs(k)}.`, why: `Every coded letter must be moved ${steps(-k)} to get the word.` },
      { value: reverse(answer), mistake: 'Decoded the letters but wrote them in reverse order.', why: `In ${word} → ${code} the letters keep their order.` },
    ];
    const ok = wordsCodedAs(word, code, coded, [answer, ...errors.map((e) => e.value)]);
    if (ok.length !== 1 || ok[0] !== answer) return null;
    return wordMcq(rng, {
      prompt: rich(rng.pick(DECODE_LEADS)(word, code, coded)),
      conventions: [NO_WRAP, SAME_CODE],
      hints: [`Find how far each letter of ${word} moves to give ${code}.`, 'To decode, move each coded letter the same distance the other way.'],
      working: [
        { title: 'The rule', text: `${word} → ${code}: each letter ${steps(k)}` },
        { title: 'Decode', text: `${[...coded].map((l, i) => `${l} → ${answer[i]}`).join(', ')}: each letter ${steps(-k)}` },
      ],
      explanation: `The code moves every letter ${steps(k)}, so decoding ${coded} moves every letter ${steps(-k)}: ${answer}. Check: ${answer} coded is ${coded}.`,
      correct: answer,
      errors,
    });
  }, 40),
  verify(q) {
    const caps = capsIn(q.prompt.text);
    if (caps.length !== 3) return false;
    const [word, code, coded] = caps as [string, string, string];
    const ks = shiftsOf(word, code);
    if (!ks.every((k) => k === ks[0])) return false;
    const answer = answerText(q);
    if (shift(coded, () => -(ks[0] ?? NaN)) !== answer) return false;
    const fit = wordsCodedAs(word, code, coded, q.options.map((o) => o.text));
    return fit.length === 1 && fit[0] === answer;
  },
};

// ---------------------------------------------------------------- c6 medium: letters written as numbers

type NumRule = { kind: 'times'; m: number } | { kind: 'plus'; k: number } | { kind: 'fromZ' };

const ruleFn = (r: NumRule) => (p: number) => (r.kind === 'times' ? r.m * p : r.kind === 'plus' ? p + r.k : 27 - p);
const ruleText = (r: NumRule) => (r.kind === 'times' ? `place × ${r.m}` : r.kind === 'plus' ? `place + ${r.k}` : '27 − place, the place counted from Z');

export const letterNumberCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-number-code', 'c6', 'medium', 2),
  generate: withRetries((rng) => {
    const rule: NumRule = rng.pick<NumRule>([
      { kind: 'times', m: 2 },
      { kind: 'times', m: 3 },
      { kind: 'plus', k: rng.int(1, 6) },
      { kind: 'fromZ' },
    ]);
    const [word, target] = twoWords(rng, [4, 5]);
    // 'place + 4' on a four-letter example also reads as 'place + the number of letters', which gives
    // a different code for a target of another length.
    if (rule.kind === 'plus' && rule.k === word.length && target.length !== word.length) return null;
    const f = ruleFn(rule);
    const code = numberCode(word, f);
    const answer = numberCode(target, f);
    const all = numberCodesFor(word, code, target);
    if (all.size !== 1 || !all.has(answer)) return null;
    const p0 = pos(word[0] ?? '');
    const c0 = f(p0);
    // A learner who reads the rule from the first letter alone sees an add where there is a multiply, or the other way round.
    const misread =
      rule.kind === 'times'
        ? numberCode(target, (p) => p + (c0 - p0))
        : rule.kind === 'plus' && c0 % p0 === 0 && c0 / p0 > 1
          ? numberCode(target, (p) => p * (c0 / p0))
          : '';
    const errors = [
      { value: numberCode(target, (p) => f(p - 1)), mistake: 'Counted A as 0, so every place is one short.', why: 'A is the 1st letter, so its place is 1.', key: true as const },
      { value: misread, mistake: 'Read the rule from the first letter alone.', why: `${word[0]} → ${c0} fits more than one rule; the other letters show that the rule is ${ruleText(rule)}.` },
      { value: rule.kind === 'fromZ' ? numberCode(target, (p) => p) : numberCode(target, (p) => f(27 - p)), mistake: rule.kind === 'fromZ' ? 'Counted the places from A instead of from Z.' : 'Counted the places from Z instead of from A.', why: `In ${word}, ${word[0]} is written ${c0}: ${ruleText(rule)}.` },
      { value: numberCode(target, (p) => f(p + 1)), mistake: 'Counted A as 2, so every place is one too many.', why: 'A is the 1st letter, so its place is 1.' },
    ];
    return wordMcq(rng, {
      prompt: rich(rng.pick(CODE_LEADS)(word, code, target)),
      conventions: [POSITIONS, SAME_CODE],
      hints: [`Write the place of each letter of ${word} under its number in the code.`, 'Find one rule that turns every place into its number.'],
      working: [
        { title: 'The rule', text: `${[...word].map((l) => `${l} (${pos(l)}) → ${f(pos(l))}`).join(', ')}: ${ruleText(rule)}` },
        { title: 'Apply it', text: `${[...target].map((l) => `${l} (${pos(l)}) → ${f(pos(l))}`).join(', ')}` },
      ],
      explanation: `Each letter is written as ${ruleText(rule)}, which turns ${word} into ${code}. The same rule turns ${target} into ${answer}.`,
      correct: answer,
      errors,
    });
  }, 40),
  verify(q) {
    const text = q.prompt.text;
    const caps = capsIn(text);
    const code = /\d+(?:-\d+)+/.exec(text)?.[0] ?? '';
    if (caps.length !== 2 || code === '') return false;
    const [word, target] = caps as [string, string];
    const nums = code.split('-').map(Number);
    const ps = places(word);
    if (nums.length !== ps.length) return false;
    // Solve value = m × place + k from the first two different places, then check every letter.
    const i = ps.findIndex((p) => p !== ps[0]);
    if (i < 0) return false;
    const m = ((nums[i] ?? 0) - (nums[0] ?? 0)) / ((ps[i] ?? 0) - (ps[0] ?? 0));
    const k = (nums[0] ?? 0) - m * (ps[0] ?? 0);
    if (!ps.every((p, j) => m * p + k === nums[j])) return false;
    const answer = answerText(q);
    if (places(target).map((p) => m * p + k).join('-') !== answer) return false;
    const all = numberCodesFor(word, code, target);
    return all.size === 1 && all.has(answer) && wrongTexts(q).every((w) => !all.has(w));
  },
};

// ---------------------------------------------------------------- c6 complex: a shift that grows letter by letter

export const positionShiftCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('position-shift-code', 'c6', 'complex'),
  generate: withRetries((rng) => {
    const a = rng.pick([1, 2, 3]);
    const d = rng.pick([1, 1, 2]);
    const sign = rng.bool(0.7) ? 1 : -1;
    const by = (i: number) => sign * (a + d * i);
    const [word, target] = twoWords(rng, [4, 5]);
    const code = shift(word, by);
    const answer = shift(target, by);
    const moves = [...target].map((_, i) => signed(by(i))).join(', ');
    return codeBody(rng, {
      word,
      code,
      target,
      answer,
      errors: [
        { value: shift(target, () => by(0)), mistake: 'Applied the first letter’s move to every letter.', why: `In ${word} → ${code} the moves are ${shiftsOf(word, code).map(signed).join(', ')}: they change from letter to letter.`, key: true },
        { value: shift(target, (i) => by(i + 1)), mistake: 'Started the moves one letter too late.', why: `The first letter moves ${signed(by(0))}, as ${word[0]} → ${code[0]} shows.` },
        { value: shift(target, (i) => -by(i)), mistake: 'Moved the letters the wrong way.', why: `${word[0]} → ${code[0]} is a move of ${signed(by(0))}.` },
        { value: shift(target, (i) => sign * (a + (d + 1) * i)), mistake: `Let the move grow by ${d + 1} from letter to letter.`, why: `The moves in the example grow by ${d}.` },
      ],
      hints: [`Find how far each letter of ${word} moves to give ${code}.`, 'Look at how the moves change from the first letter to the last.'],
      working: [
        { title: 'The moves', text: `${[...word].map((l, i) => `${l} → ${code[i]} (${signed(by(i))})`).join(', ')}` },
        { title: 'Apply them', text: `${[...target].map((l, i) => `${l} → ${answer[i]}`).join(', ')}, with moves ${moves}` },
      ],
      explanation: `In ${word} → ${code} the first letter moves ${signed(by(0))} and each later letter ${d === 1 ? 'one place' : `${d} places`} more than the one before. Moving the letters of ${target} by ${moves} gives ${answer}.`,
    });
  }, 40),
  verify(q) {
    const parts = readCode(q);
    if (parts === null) return false;
    const [word, code, target] = parts;
    const ks = shiftsOf(word, code);
    const steps2 = diffs(ks);
    if (!steps2.every((x) => x === steps2[0] && x !== 0)) return false;
    const by = (i: number) => (ks[0] ?? NaN) + (steps2[0] ?? NaN) * i;
    return shift(target, by) === answerText(q) && codeOneAnswer(q);
  },
};

// ---------------------------------------------------------------- c6 complex: reversed, then shifted

export const reverseShiftCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('reverse-shift-code', 'c6', 'complex', 2),
  generate: withRetries((rng) => {
    const k = rng.pick([1, 2, 3, -1, -2]);
    const [word, target] = twoWords(rng);
    const code = shift(reverse(word), () => k);
    const answer = shift(reverse(target), () => k);
    // Some examples read just as well as a move that grows letter by letter (CHALK → LMBID is also
    // +9, +5, +1, −3, −7), which would code the new word another way: such examples are left out.
    const moves = shiftsOf(word, code);
    if (code !== '' && diffs(moves).every((x) => x === (moves[1] ?? NaN) - (moves[0] ?? NaN))) return null;
    return codeBody(rng, {
      word,
      code,
      target,
      answer,
      errors: [
        { value: shift(target, () => k), mistake: 'Moved the letters but did not reverse their order.', why: `The last letter of ${word}, moved ${signed(k)}, is the first letter of ${code}.`, key: true },
        { value: shift(reverse(target), () => -k), mistake: 'Reversed the word but moved the letters the wrong way.', why: `${word.at(-1)} → ${code[0]} is a move of ${signed(k)}.` },
        { value: shift(reverse(target), () => k + Math.sign(k)), mistake: `Reversed the word but moved each letter ${Math.abs(k) + 1} places.`, why: `${word.at(-1)} → ${code[0]} is a move of ${Math.abs(k)}.` },
        { value: reverse(target), mistake: 'Reversed the word but did not move the letters.', why: `Each letter also moves ${signed(k)}.` },
      ],
      hints: [`Compare the first letter of ${code} with the last letter of ${word}.`, 'Reverse the new word, then move each letter the same way.'],
      working: [
        { title: 'The rule', text: `${word} reversed is ${reverse(word)}; moving each letter ${signed(k)} gives ${code}` },
        { title: 'Apply it', text: `${target} reversed is ${reverse(target)}; moving each letter ${signed(k)} gives ${answer}` },
      ],
      explanation: `The code writes the word backwards and moves every letter ${steps(k)}: ${reverse(word)} becomes ${code}. In the same way ${reverse(target)} becomes ${answer}.`,
    });
  }, 40),
  verify(q) {
    const parts = readCode(q);
    if (parts === null) return false;
    const [word, code, target] = parts;
    const ks = shiftsOf(reverse(word), code);
    if (!ks.every((k) => k === ks[0] && k !== 0)) return false;
    return shift(reverse(target), () => ks[0] ?? NaN) === answerText(q) && codeOneAnswer(q);
  },
};
