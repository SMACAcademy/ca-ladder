/**
 * Q08 templates on repetition and alike things (c6) and on words from letters (c7). Each verify
 * lists the different strings one by one from the printed name, or walks every code.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  AS_WRITTEN,
  P,
  PLAIN_WORDS,
  RANK_WORDS,
  REPEAT_WORDS,
  VOWELS,
  WORD,
  answerText,
  count,
  countArrangements,
  countMcq,
  err,
  fact,
  isVowel,
  letterCounts,
  mcqMeta,
  numbersIn,
  shows,
  textMcq,
  unordered,
  vowelsOf,
  walk,
  whole,
  withRetries,
  wordIn,
  type McqBody,
} from './Q08.shared';

/** Every code of `r` symbols from `n` symbols, repeats allowed, passed to `visit`. */
function eachCode(n: number, r: number, visit: (code: number[]) => void): void {
  const code: number[] = [];
  const go = () => {
    if (code.length === r) {
      visit(code);
      return;
    }
    for (let s = 0; s < n; s++) {
      code.push(s);
      go();
      code.pop();
    }
  };
  go();
}

// ---------------------------------------------------------------- c6: repetition allowed

export const repeatCodesTemplate: Template<McqQuestion> = {
  ...mcqMeta('repetition-allowed', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 6);
    const r = rng.int(3, 5);
    if (n === r) return null;
    const answer = n ** r;
    const code = rng.bool();
    const shared = {
      hints: code ? ['A digit used once can be used again, so every place has the same choices.'] : ['Each letter chooses a box on its own, so each letter has the same choices.'],
      working: [{ title: code ? `${n} choices for each of ${r} places` : `${n} boxes for each of ${r} letters`, text: `${n}^${r} = ${count(answer)}` }],
      explanation: code
        ? `Each of the ${r} places has all ${n} digits to choose from, so the count is ${n}^${r} = ${count(answer)}.`
        : `Each of the ${r} letters can go in any of the ${n} boxes, so the count is ${n}^${r} = ${count(answer)}.`,
    };
    return code
      ? countMcq(rng, {
          prompt: rich(`A lock has ${r} rings, each showing the same ${n} digits. Any digit can appear on any ring, and digits may repeat. How many settings are possible?`),
          conventions: ['Every setting counts, including the one that opens the lock.'],
          ...shared,
          answer,
          errors: [
            err(P(n, r), 'Stopped a digit from repeating.', 'The question allows repeats, so the choices do not fall.', true),
            err(r ** n, 'Swapped the two numbers.', `Each of the ${r} rings has ${n} choices, which is ${n}^${r}.`),
            err(n * r, 'Multiplied the digits by the rings.', `The ${r} rings multiply their choices: ${n} × ${n} × ... , ${r} times.`),
            err((n - 1) ** r, 'Removed a digit from every ring.', `Each ring shows all ${n} digits.`),
          ],
        })
      : countMcq(rng, {
          prompt: rich(`${r} different letters are to be posted, and there are ${n} letter boxes. Any box can take any number of letters. In how many ways can the letters be posted?`),
          conventions: ['Every letter is posted, each in one box.'],
          ...shared,
          answer,
          errors: [
            err(r ** n, 'Let each box choose a letter.', `It is the letter that chooses a box, so ${n} choices repeat ${r} times.`, true),
            err(P(n, r), 'Allowed only one letter in each box.', 'A box can take any number of letters, so the choices do not fall.'),
            err(n * r, 'Multiplied the boxes by the letters.', `The choices multiply once per letter: ${n} × ${n} × ... , ${r} times.`),
            err((n - 1) ** r, 'Removed a box for each letter.', `All ${n} boxes stay open for every letter.`),
          ],
        });
  }, 40),
  verify(q) {
    // Both prompts print the places or letters first, then the choices for each.
    const [a = 0, b = 0] = numbersIn(q.prompt.text);
    let ways = 0;
    eachCode(b, a, () => { ways += 1; });
    return shows(q, ways);
  },
};

// ---------------------------------------------------------------- c6: codes with a repeat

export const codeWithRepeatTemplate: Template<McqQuestion> = {
  ...mcqMeta('codes-with-a-repeat', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 9);
    const r = rng.int(3, 4);
    const all = n ** r;
    const noRepeat = P(n, r);
    const answer = all - noRepeat;
    return countMcq(rng, {
      prompt: rich(`A store makes ${r}-digit shelf codes from the digits 1 to ${n}, and a digit may repeat. How many of these codes have at least one digit appearing more than once?`),
      conventions: ['Codes are read left to right, so a different order of digits is a different code.'],
      hints: ['At least one repeat = all codes − codes with no repeat.'],
      working: [
        { title: 'All codes', text: `${n}^${r} = ${count(all)}` },
        { title: 'No digit repeated', text: `${n}P${r} = ${count(noRepeat)}` },
        { title: 'At least one repeat', text: `${count(all)} − ${count(noRepeat)} = ${count(answer)}` },
      ],
      explanation: `Every code either has no repeat or has at least one, so ${n}^${r} − ${n}P${r} = ${count(answer)}.`,
      answer,
      errors: [
        err(all, 'Counted every code.', 'Codes with all digits different do not qualify.', true),
        err(noRepeat, 'Counted the codes with no repeat.', 'That is the number to take away.'),
        err(all - n, 'Took away only the codes with one digit used throughout.', 'Those codes do have a repeat. The codes to remove are the ones with all digits different.'),
        err(all - unordered(n, r), 'Took away groups of digits instead of codes.', 'Different orders of the same digits are different codes, so take away nPr.'),
      ],
    });
  }, 40),
  verify(q) {
    const n = Number(/digits 1 to (\d+)/.exec(q.prompt.text)?.[1]);
    const r = Number(/makes (\d)-digit/.exec(q.prompt.text)?.[1]);
    let ways = 0;
    eachCode(n, r, (c) => {
      if (new Set(c).size < r) ways += 1;
    });
    return shows(q, ways);
  },
};

// ---------------------------------------------------------------- c6: alike letters

/** Product of the factorials of every letter's count. */
const divisor = (w: string) => [...letterCounts(w).values()].reduce((d, c) => d * fact(c), 1);
const repeated = (w: string) => [...letterCounts(w).entries()].filter(([, c]) => c > 1);

export const alikeWordTemplate: Template<McqQuestion> = {
  ...mcqMeta('letters-alike', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(REPEAT_WORDS);
    const n = w.length;
    const reps = repeated(w);
    const d = divisor(w);
    const answer = fact(n) / d;
    const [first] = reps;
    const list = reps.map(([c, k]) => `${c} appears ${k} times`).join(', ');
    const form = reps.map(([, k]) => `${k}!`).join(' × ');
    return countMcq(rng, {
      prompt: rich(`How many different arrangements can be made of all the letters of ${w}?`),
      conventions: [WORD, AS_WRITTEN],
      hints: [`${w} has ${n} letters: ${list}.`, 'Swapping two alike letters changes nothing, so divide by the factorial of each repeat count.'],
      working: [
        { title: 'If all were different', text: `${n}! = ${count(fact(n))}` },
        { title: 'Divide for the repeats', text: `${count(fact(n))} ÷ (${form}) = ${count(answer)}` },
      ],
      explanation: `In ${w}, ${list}. Dividing ${n}! by ${form} removes the swaps that change nothing, leaving ${count(answer)}.`,
      answer,
      errors: [
        // n! lies past the ten-times cap when a letter comes three times, so the one-repeat slip is the key there.
        d > 10
          ? err(fact(n), 'Treated all the letters as different.', 'Swapping alike letters gives the same word, so divide for the repeats.')
          : err(fact(n), 'Treated all the letters as different.', 'Swapping alike letters gives the same word, so divide for the repeats.', true),
        d > 10
          ? err(whole(fact(n) / fact(first?.[1] ?? 1)), `Divided for the repeated ${first?.[0] ?? ''} only.`, `Every repeated letter needs its own factorial: ${form}.`, true)
          : err(whole(fact(n) / fact(first?.[1] ?? 1)), `Divided for the repeated ${first?.[0] ?? ''} only.`, `Every repeated letter needs its own factorial: ${form}.`),
        err(whole(fact(n) / reps.reduce((s, [, k]) => s + k, 0)), 'Divided by the sum of the repeat counts.', `The repeats multiply as factorials: ${form}.`),
        err(whole(fact(n) / reps.reduce((s, [, k]) => s * k, 1)), 'Divided by the repeat counts, not their factorials.', `A letter appearing k times is divided out by k!, here ${form}.`),
        err(whole(fact(n - 1) / d), `Arranged ${n - 1} letters.`, `All ${n} letters of ${w} are used.`),
        err(whole(fact(n) / fact(reps.reduce((s, [, k]) => s + k, 0))), 'Divided by one factorial for all the repeats together.', `Each repeated letter has its own factorial: ${form}.`),
      ],
    });
  }, 40),
  verify(q) {
    const w = wordIn(q.prompt.text);
    return shows(q, countArrangements([...w], w.length));
  },
};

export const alikeTogetherTemplate: Template<McqQuestion> = {
  ...mcqMeta('alike-letters-together-or-apart', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(REPEAT_WORDS);
    const n = w.length;
    const doubles = repeated(w).filter(([, k]) => k === 2);
    if (doubles.length === 0) return null;
    const [letter] = rng.pick(doubles);
    const all = fact(n) / divisor(w);
    const together = fact(n - 1) / (divisor(w) / 2);
    const apart = rng.bool();
    const answer = apart ? all - together : together;
    return countMcq(rng, {
      prompt: rich(`In how many arrangements of all the letters of ${w} are the two ${letter}s ${apart ? 'never next to each other' : 'next to each other'}?`),
      conventions: [WORD, AS_WRITTEN],
      hints: [`Tie the two ${letter}s as one letter: ${n - 1} letters remain, and any other repeats still count.`, apart ? 'Never together = all arrangements − arrangements with the two together.' : 'The two alike letters cannot swap to make anything new.'],
      working: apart
        ? [
            { title: 'All', text: `${n}! ÷ ${count(divisor(w))} = ${count(all)}` },
            { title: `The two ${letter}s together`, text: `${n - 1}! ÷ ${count(divisor(w) / 2)} = ${count(together)}` },
            { title: 'Apart', text: `${count(all)} − ${count(together)} = ${count(answer)}` },
          ]
        : [
            { title: `Treat ${letter}${letter} as one letter`, text: `${n - 1} letters to arrange` },
            { title: 'Divide for other repeats', text: `${count(fact(n - 1))} ÷ ${count(divisor(w) / 2)} = ${count(answer)}` },
          ],
      explanation: `With ${letter}${letter} as one letter, ${count(together)} arrangements have them together, out of ${count(all)} in all${apart ? `, leaving ${count(answer)} with them apart` : ''}.`,
      answer,
      errors: apart
        ? [
            err(together, `Counted the arrangements with the ${letter}s together.`, 'That is the number to take away.', true),
            err(all, 'Ignored the condition.', `This count includes those with the ${letter}s side by side.`),
            err(all - 2 * together, 'Doubled the count taken away.', `The two ${letter}s are alike, so swapping them gives nothing new.`),
            err(fact(n) - together, 'Took the total as if all letters were different.', 'The total must allow for the repeated letters.'),
          ]
        : [
            err(2 * together, `Multiplied by 2 to swap the ${letter}s.`, `The two ${letter}s are alike, so swapping them changes nothing.`, true),
            err(all, 'Ignored the condition.', `This count includes those with the ${letter}s apart.`),
            err(fact(n - 1), 'Forgot the other repeated letters.', 'Any other repeated letter must still be divided out.'),
            err(all - together, `Counted the arrangements with the ${letter}s apart.`, 'That is the opposite condition.'),
          ],
    });
  }, 40),
  verify(q) {
    const w = wordIn(q.prompt.text);
    const letter = /the two ([A-Z])s/.exec(q.prompt.text)?.[1] ?? '';
    const apart = q.prompt.text.includes('never next');
    const together = (s: readonly string[]) => {
      for (let i = 1; i < s.length; i++) if (s[i] === letter && s[i - 1] === letter) return true;
      return false;
    };
    const wanted = countArrangements([...w], w.length, (s) => s.length < w.length || together(s) !== apart);
    return shows(q, wanted);
  },
};

// ---------------------------------------------------------------- c7: vowels together

const CHOOSABLE = PLAIN_WORDS.filter((w) => w.length <= 7);

export const vowelsTogetherTemplate: Template<McqQuestion> = {
  ...mcqMeta('vowels-together', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(CHOOSABLE);
    const n = w.length;
    const v = vowelsOf(w);
    const items = n - v + 1;
    const answer = fact(items) * fact(v);
    return countMcq(rng, {
      prompt: rich(`In how many arrangements of all the letters of ${w} do the vowels stay together?`),
      conventions: [WORD, AS_WRITTEN, VOWELS],
      hints: [`Treat the ${v} vowels as one letter, leaving ${items} items.`, `Then arrange the ${v} vowels inside their block.`],
      working: [
        { title: 'Items', text: `${n - v} consonants + 1 block = ${items}, in ${items}! = ${count(fact(items))} ways` },
        { title: 'Inside the block', text: `${v}! = ${fact(v)}` },
        { title: 'Both', text: `${count(fact(items))} × ${fact(v)} = ${count(answer)}` },
      ],
      explanation: `The block and the ${n - v} consonants make ${items} items, and the vowels arrange inside the block in ${v}! ways: ${count(answer)}.`,
      answer,
      errors: [
        err(fact(items), 'Forgot to arrange the vowels inside the block.', `The ${v} vowels can stand in ${v}! orders.`, true),
        err(fact(n), 'Ignored the condition.', `${n}! includes arrangements with the vowels apart.`),
        err(fact(n - v) * fact(v), 'Arranged the consonants but not the block among them.', `The block counts as one more item, so ${items} items are arranged.`),
        err(fact(n) - answer, 'Counted the arrangements where the vowels are not all together.', 'That is the opposite condition.'),
      ],
    });
  }, 40),
  verify(q) {
    const w = wordIn(q.prompt.text);
    const v = vowelsOf(w);
    const fine = (s: readonly string[]) => {
      if (s.length < w.length) return true;
      const places = s.flatMap((c, i) => (isVowel(c) ? [i] : []));
      return (places.at(-1) ?? 0) - (places[0] ?? 0) === v - 1;
    };
    return shows(q, countArrangements([...w], w.length, fine));
  },
};

// ---------------------------------------------------------------- c7: vowels in the odd or even places

export const vowelPlacesTemplate: Template<McqQuestion> = {
  ...mcqMeta('vowels-in-odd-or-even-places', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(CHOOSABLE);
    const n = w.length;
    const v = vowelsOf(w);
    const odd = rng.bool();
    const p = odd ? Math.ceil(n / 2) : Math.floor(n / 2);
    if (v > p) return null;
    const c = n - v;
    const answer = P(p, v) * fact(c);
    const kind = odd ? 'odd' : 'even';
    const list = Array.from({ length: p }, (_, i) => (odd ? 2 * i + 1 : 2 * i + 2)).join(', ');
    return countMcq(rng, {
      prompt: rich(`In how many arrangements of all the letters of ${w} do the vowels occupy only the ${kind} places?`),
      conventions: [WORD, AS_WRITTEN, VOWELS, 'Places are numbered from the left, starting at 1.'],
      hints: [`The ${kind} places are ${list}.`, `Put the ${v} vowels in those ${p} places, then the ${c} consonants anywhere left.`],
      working: [
        { title: 'Vowels', text: `${p}P${v} = ${count(P(p, v))}` },
        { title: 'Consonants', text: `${c}! = ${count(fact(c))}` },
        { title: 'Both', text: `${count(P(p, v))} × ${count(fact(c))} = ${count(answer)}` },
      ],
      explanation: `The ${v} vowels fill ${v} of the ${p} ${kind} places in ${p}P${v} ways, and the consonants fill the rest in ${c}! ways: ${count(answer)}.`,
      answer,
      errors: [
        err(fact(v) * fact(c), 'Arranged the vowels among themselves but did not choose their places.', `The vowels may use any ${v} of the ${p} ${kind} places, so ${p}P${v} counts them.`, true),
        err(P(n, v) * fact(c), 'Let the vowels take any place.', `Only the ${p} ${kind} places are open to them.`),
        err(P(n - p, v) * fact(c), odd ? 'Put the vowels in the even places.' : 'Put the vowels in the odd places.', `The question asks for the ${kind} places.`),
        err(2 * answer, 'Doubled for the odd and even places.', `Only the ${kind} places are allowed, so nothing is doubled.`),
        err(P(p, v) * fact(n - p), 'Let the consonants fill only the places of the other kind.', `${p - v} of the ${kind} places stay open after the vowels, so the consonants fill ${c} places.`),
      ],
    });
  }, 40),
  verify(q) {
    const w = wordIn(q.prompt.text);
    const remainder = q.prompt.text.includes('odd places') ? 1 : 0;
    const fine = (s: readonly string[]) => {
      const i = s.length;
      return !isVowel(s[i - 1] ?? '') || i % 2 === remainder;
    };
    return shows(q, countArrangements([...w], w.length, fine));
  },
};

// ---------------------------------------------------------------- c7: place in dictionary order

/** The sum behind a dictionary rank: at each place, the letters that would come before it. */
function rankSum(w: string, sorted: (remaining: string[], c: string) => number): number {
  const letters = [...w];
  let rank = 0;
  let remaining = [...letters];
  letters.forEach((c, i) => {
    rank += sorted(remaining, c) * fact(letters.length - 1 - i);
    remaining = remaining.filter((x) => x !== c);
  });
  return rank + 1;
}

export const wordRankTemplate: Template<McqQuestion> = {
  ...mcqMeta('place-in-dictionary-order', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(RANK_WORDS);
    const n = w.length;
    const smaller = (from: string[], c: string) => from.filter((x) => x < c).length;
    const answer = rankSum(w, smaller);
    const everyTime = rankSum(w, (_, c) => [...w].filter((x) => x < c).length);
    if (everyTime > fact(n)) return null;
    const terms: string[] = [];
    let remaining = [...w];
    [...w].forEach((c, i) => {
      const before = smaller(remaining, c);
      terms.push(`${before} × ${n - 1 - i}!`);
      remaining = remaining.filter((x) => x !== c);
    });
    return textMcq(rng, {
      prompt: rich(`All the arrangements of the letters of ${w} are listed in dictionary order, numbered from 1. What is the number of ${w} in the list?`),
      conventions: [WORD, AS_WRITTEN],
      hints: ['At each place, count the unused letters that come earlier in the alphabet.', 'Each such letter opens a block of words that all come first.', 'The answer is the words before it, plus 1.'],
      working: [
        { title: 'Words before it', text: `${terms.join(' + ')} = ${count(answer - 1)}` },
        { title: 'Its own number', text: `${count(answer - 1)} + 1 = ${count(answer)}` },
      ],
      explanation: `${count(answer - 1)} words come before ${w}, so ${w} is number ${count(answer)}.`,
      correct: count(answer),
      errors: [
        err(count(answer - 1), 'Stopped at the words that come before it.', 'That count leaves out the word itself, so add 1.', true),
        err(count(fact(n) + 1 - answer), 'Counted from the end of the list.', 'The list runs from A towards Z, so the count starts with the earliest word.'),
        err(count(everyTime), 'Counted letters already used.', 'At each place, count only the letters not yet used.'),
      ],
    });
  }, 40),
  verify(q) {
    const w = wordIn(q.prompt.text);
    let at = 0;
    let found = 0;
    walk([...w], w.length, (s) => {
      at += 1;
      if (s.join('') === w) found = at;
    });
    return answerText(q) === count(found);
  },
};
