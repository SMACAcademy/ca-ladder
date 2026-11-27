/**
 * Q15 substitution coding templates (c7): letters that stand for digits with no pattern, read from
 * two example words (encoding a new word, and decoding a code back into a word), and the code of one
 * word found from three coded sentences. Each verify reads the code back from the printed prompt
 * (the example words and their digits, the table of sentences) and works the answer out again.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { WORDS, answerText, err, mcqMeta, textMcq, withRetries, wrongTexts } from './Q15.shared';

// ---------------------------------------------------------------- c7 easy and complex: letters that stand for digits

/** Words with no repeated letter, so each example word shows one digit per letter. */
const PLAIN_WORDS = WORDS.filter((w) => new Set(w).size === w.length);

const DIGIT_RULE = 'Each letter always stands for the same digit, and no two letters share a digit.';

interface DigitCase {
  w1: string;
  w2: string;
  target: string;
  digit: Map<string, string>;
}

const encode = (word: string, digit: ReadonlyMap<string, string>) => [...word].map((l) => digit.get(l) ?? '?').join('');
const ord = (n: number) => ['1st', '2nd', '3rd', '4th', '5th', '6th'][n - 1] ?? `${n}th`;

/** Two example words with no letter in common, and a target word spelt only with their letters, using both. */
function drawDigitCase(rng: Rng): DigitCase | null {
  const w1 = rng.pick(PLAIN_WORDS);
  const w2 = rng.pick(PLAIN_WORDS);
  if ([...w2].some((l) => w1.includes(l)) || w1.length + w2.length > 9) return null;
  const letters = new Set([...w1, ...w2]);
  const targets = WORDS.filter((t) => t !== w1 && t !== w2 && [...t].every((l) => letters.has(l)) && [...t].some((l) => w1.includes(l)) && [...t].some((l) => w2.includes(l)));
  if (targets.length === 0) return null;
  const target = rng.pick(targets);
  const digits = rng.shuffle(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  const digit = new Map([...letters].map((l, i) => [l, digits[i] ?? '']));
  return { w1, w2, target, digit };
}

/**
 * The slip of looking up a letter in the wrong example word: the letter at place i of its own word
 * is given the digit at place i of the other word's code. One slip for each letter where that
 * place exists, in the order of the target's letters.
 */
function wrongWordSlips(c: DigitCase): { letter: string; own: string; other: string; place: number; wrong: string }[] {
  const out: { letter: string; own: string; other: string; place: number; wrong: string }[] = [];
  for (const l of new Set(c.target)) {
    const [own, other] = c.w1.includes(l) ? [c.w1, c.w2] : [c.w2, c.w1];
    const place = own.indexOf(l);
    const at = other[place];
    if (at === undefined) continue;
    out.push({ letter: l, own, other, place: place + 1, wrong: c.digit.get(at) ?? '' });
  }
  return out;
}

const DIGIT_LEADS = [
  (a: string, ca: string, b: string, cb: string, ask: string) => `If ${a} is coded as ${ca} and ${b} is coded as ${cb}, ${ask}`,
  (a: string, ca: string, b: string, cb: string, ask: string) => `In a certain code, ${a} is written as ${ca} and ${b} is written as ${cb}. ${ask[0]?.toUpperCase()}${ask.slice(1)}`,
  (a: string, ca: string, b: string, cb: string, ask: string) => `In a code language, ${a} becomes ${ca} and ${b} becomes ${cb}. ${ask[0]?.toUpperCase()}${ask.slice(1)}`,
];

/** The two example words, their codes and the letter-to-digit table they give, read from a prompt. */
function readDigitExamples(text: string): { words: string[]; codes: string[]; digit: Map<string, string> } | null {
  const words = [...text.matchAll(/\b[A-Z]{3,}\b/g)].map((m) => m[0]);
  const codes = [...text.matchAll(/\b\d{3,}\b/g)].map((m) => m[0]);
  if (words.length < 2 || codes.length < 2) return null;
  const digit = new Map<string, string>();
  for (const [w, code] of [[words[0], codes[0]], [words[1], codes[1]]] as [string, string][]) {
    if (w.length !== code.length) return null;
    for (const [i, l] of [...w].entries()) {
      const d = code[i] ?? '';
      if ((digit.has(l) && digit.get(l) !== d) || (!digit.has(l) && [...digit.values()].includes(d))) return null;
      digit.set(l, d);
    }
  }
  return { words, codes, digit };
}

export const letterDigitCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('letter-digit-code', 'c7', 'easy'),
  generate: withRetries((rng) => {
    const c = drawDigitCase(rng);
    if (c === null) return null;
    const c1 = encode(c.w1, c.digit);
    const c2 = encode(c.w2, c.digit);
    const answer = encode(c.target, c.digit);
    const slips = wrongWordSlips(c).filter((x) => x.wrong !== c.digit.get(x.letter));
    if (slips.length === 0) return null;
    const lookup = slips.map((x, i) =>
      err(
        encode(c.target, new Map([...c.digit, [x.letter, x.wrong]])),
        `Took the digit for ${x.letter} from the same place in ${x.other}.`,
        `${x.letter} is the ${ord(x.place)} letter of ${x.own}, so it stands for ${c.digit.get(x.letter)}.`,
        ...((i === 0 ? [true] : []) as [true?]),
      ),
    );
    return textMcq(rng, {
      prompt: rich(rng.pick(DIGIT_LEADS)(c.w1, c1, c.w2, c2, `how is ${c.target} coded?`)),
      conventions: [DIGIT_RULE],
      hints: [`Write each letter of ${c.w1} and ${c.w2} above its digit.`, `Then read off the digit of each letter of ${c.target} in turn.`],
      working: [
        { title: 'The letters', text: [...c.w1, ...c.w2].map((l) => `${l} = ${c.digit.get(l)}`).join(', ') },
        { title: 'The new word', text: `${[...c.target].map((l) => `${l} = ${c.digit.get(l)}`).join(', ')}, so ${c.target} is ${answer}` },
      ],
      explanation: `Each letter of ${c.w1} and ${c.w2} sits above its own digit. Reading the digits of ${c.target} letter by letter gives ${answer}.`,
      correct: answer,
      errors: [
        ...lookup,
        err([...answer].reverse().join(''), 'Wrote the digits in reverse order.', `The digits follow the letters of ${c.target} from left to right.`),
      ],
    });
  }, 40),
  verify(q) {
    const ex = readDigitExamples(q.prompt.text);
    const target = ex?.words[2];
    if (ex === null || target === undefined || ![...target].every((l) => ex.digit.has(l))) return false;
    const answer = encode(target, ex.digit);
    return answerText(q) === answer && !wrongTexts(q).includes(answer);
  },
};

export const digitLetterDecodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('digit-letter-decode', 'c7', 'complex'),
  generate: withRetries((rng) => {
    const c = drawDigitCase(rng);
    if (c === null) return null;
    const c1 = encode(c.w1, c.digit);
    const c2 = encode(c.w2, c.digit);
    const coded = encode(c.target, c.digit);
    const letterOf = new Map([...c.digit].map(([l, d]) => [d, l]));
    // The decoding slip: a digit of the target code is looked up at the same place in the other example word.
    const slips: { value: string; mistake: string; why: string }[] = [];
    for (const d of new Set(coded)) {
      const l = letterOf.get(d) ?? '';
      const [own, other] = c.w1.includes(l) ? [c.w1, c.w2] : [c.w2, c.w1];
      const place = own.indexOf(l);
      const wrongLetter = other[place];
      if (wrongLetter === undefined) continue;
      slips.push({
        value: [...c.target].map((x) => (x === l ? wrongLetter : x)).join(''),
        mistake: `Read ${d} as the letter in the same place of ${other}.`,
        why: `${d} is the ${ord(place + 1)} digit of ${encode(own, c.digit)}, the code of ${own}, so it stands for ${l}.`,
      });
    }
    if (slips.length === 0) return null;
    return textMcq(rng, {
      prompt: rich(rng.pick(DIGIT_LEADS)(c.w1, c1, c.w2, c2, `which word is coded as ${coded}?`)),
      conventions: [DIGIT_RULE],
      hints: [`Write each digit of ${c1} and ${c2} under its letter.`, `Then turn each digit of ${coded} back into its letter.`],
      working: [
        { title: 'The digits', text: [...c.w1, ...c.w2].map((l) => `${c.digit.get(l)} = ${l}`).join(', ') },
        { title: 'Decode', text: `${[...coded].map((d) => `${d} = ${letterOf.get(d)}`).join(', ')}, so ${coded} is ${c.target}` },
      ],
      explanation: `Each digit stands for the letter above it in ${c.w1} and ${c.w2}. Turning the digits of ${coded} back into letters gives ${c.target}.`,
      correct: c.target,
      errors: [
        ...slips.map((x, i) => (i === 0 ? err(x.value, x.mistake, x.why, true) : err(x.value, x.mistake, x.why))),
        err([...c.target].reverse().join(''), 'Decoded the digits but wrote the letters in reverse order.', `The letters follow the digits of ${coded} from left to right.`),
      ],
    });
  }, 40),
  verify(q) {
    const ex = readDigitExamples(q.prompt.text);
    const coded = /coded as (\d+)\?$/.exec(q.prompt.text)?.[1];
    if (ex === null || coded === undefined) return false;
    const letterOf = new Map([...ex.digit].map(([l, d]) => [d, l]));
    if (![...coded].every((d) => letterOf.has(d))) return false;
    const word = [...coded].map((d) => letterOf.get(d)).join('');
    return answerText(q) === word && !wrongTexts(q).includes(word);
  },
};

// ---------------------------------------------------------------- c7 complex: the code of one word from three sentences

const SENTENCE_WORDS = [
  'fresh', 'green', 'tea', 'sweet', 'mango', 'juice', 'hot', 'milk', 'cold', 'water', 'ripe', 'apple', 'big', 'small',
  'red', 'rose', 'garden', 'bright', 'sun', 'blue', 'river', 'tall', 'tree', 'old', 'book', 'new', 'shop', 'clean', 'room',
];
const CODE_WORDS = ['ka', 'pa', 'ta', 'la', 'na', 'ri', 'mo', 'zu', 'te', 'bo', 'si', 'fu', 've', 'do', 'gi', 'yo', 'lu', 'ro', 'ki', 'po'];

/** The code each step of the elimination leaves: codes in every sentence with the word, less codes in a sentence without it. */
export function deduceCode(rows: [string[], string[]][], word: string): string[] {
  const withWord = rows.filter(([ws]) => ws.includes(word));
  const without = rows.filter(([ws]) => !ws.includes(word));
  if (withWord.length === 0) return [];
  let candidates = [...(withWord[0]?.[1] ?? [])];
  for (const [, cs] of withWord.slice(1)) candidates = candidates.filter((c) => cs.includes(c));
  const ruledOut = new Set(without.flatMap(([, cs]) => cs));
  return candidates.filter((c) => !ruledOut.has(c));
}

export const sentenceCodeTemplate: Template<McqQuestion> = {
  ...mcqMeta('sentence-code', 'c7', 'complex'),
  generate: withRetries((rng) => {
    const [w, u, a, b, c] = rng.shuffle(SENTENCE_WORDS).slice(0, 5) as [string, string, string, string, string];
    const codes = rng.shuffle(CODE_WORDS).slice(0, 5);
    const code = new Map([w, u, a, b, c].map((x, i) => [x, codes[i] ?? '']));
    const sentences = [rng.shuffle([w, u, a]), rng.shuffle([w, u, b]), rng.shuffle([u, b, c])];
    const coded = sentences.map((s) => rng.shuffle(s.map((x) => code.get(x) ?? '')));
    const rows = sentences.map((s, i) => [s, coded[i] ?? []] as [string[], string[]]);
    const order = rng.shuffle([0, 1, 2]);
    const shownRows = order.map((i) => rows[i] as [string[], string[]]);
    const answer = code.get(w) ?? '';
    const deduced = deduceCode(shownRows, w);
    if (deduced.length !== 1 || deduced[0] !== answer) return null;
    // The code in the same place as the word, in the first sentence that has the word.
    const first = shownRows.find(([ws]) => ws.includes(w));
    const samePlace = first === undefined ? '' : (first[1][first[0].indexOf(w)] ?? '');
    const lead = rng.pick(['In a code language', 'In a certain code', 'In a secret language']);
    const s1 = sentences[0]?.join(' ') ?? '';
    const s2 = sentences[1]?.join(' ') ?? '';
    const s3 = sentences[2]?.join(' ') ?? '';
    return textMcq(rng, {
      prompt: rich(
        `${lead}, each word is written as one code word, but the code words of a sentence are not always in the same order as its words. The table shows three sentences and their codes. What is the code for ‘${w}’?`,
        [table(['Sentence', 'Code'], shownRows.map(([ws, cs]) => [ws.join(' '), cs.join(' ')]))],
      ),
      conventions: ['Each word has one code word, and no two words share a code word.'],
      hints: [`Find the code words that appear in every sentence containing ‘${w}’.`, `Strike out any of them that appears in a sentence without ‘${w}’.`],
      working: [
        { title: 'Sentences with the word', text: `‘${s1}’ and ‘${s2}’ share the codes ${code.get(w)} and ${code.get(u)}` },
        { title: 'Rule one out', text: `‘${s3}’ has no ‘${w}’ but has ${code.get(u)}, so ${code.get(u)} is ‘${u}’` },
        { title: 'Code', text: `‘${w}’ is ${answer}` },
      ],
      explanation: `‘${w}’ is in two sentences, whose codes share ${code.get(w)} and ${code.get(u)}. The third sentence has ${code.get(u)} but not ‘${w}’, so ${code.get(u)} stands for ‘${u}’ and the code for ‘${w}’ is ${answer}.`,
      correct: answer,
      errors: [
        err(code.get(u) ?? '', 'Took the other code word shared by the two sentences.', `${code.get(u)} also appears in ‘${s3}’, which has no ‘${w}’, so it is the code for ‘${u}’.`, true),
        err(samePlace, 'Assumed the code words are in the same order as the words.', 'The question says the order of the code words may differ from the order of the words.'),
        err(code.get(a) ?? '', 'Picked a code word from only one of the sentences with the word.', `${code.get(a)} is not in ‘${s2}’, which also has ‘${w}’.`),
        err(code.get(b) ?? '', 'Picked a code word that also appears in a sentence without the word.', `${code.get(b)} is in ‘${s3}’, which has no ‘${w}’.`),
      ],
    });
  }, 40),
  verify(q) {
    const word = /What is the code for ‘(\w+)’\?/.exec(q.prompt.text)?.[1] ?? '';
    const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => [(r[0] ?? '').split(' '), (r[1] ?? '').split(' ')] as [string[], string[]]);
    if (rows.length !== 3 || word === '') return false;
    // Second route: try every pairing of words with codes that the table allows, and keep the code the word always gets.
    const words = [...new Set(rows.flatMap(([ws]) => ws))];
    const codes = [...new Set(rows.flatMap(([, cs]) => cs))];
    if (words.length !== codes.length) return false;
    const found = new Set<string>();
    const assign = (i: number, used: Map<string, string>) => {
      if (i === words.length) {
        const ok = rows.every(([ws, cs]) => ws.map((x) => used.get(x)).sort().join() === [...cs].sort().join());
        if (ok) found.add(used.get(word) ?? '');
        return;
      }
      const x = words[i] ?? '';
      for (const c of codes) {
        if ([...used.values()].includes(c)) continue;
        used.set(x, c);
        assign(i + 1, used);
        used.delete(x);
      }
    };
    assign(0, new Map());
    const answer = answerText(q);
    return found.size === 1 && found.has(answer) && deduceCode(rows, word).join() === answer;
  },
};
