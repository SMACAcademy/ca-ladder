import type { CommonError, McqQuestion, OptionId } from '@/content/types';
import type { Rng } from './rng';

const OPTION_IDS: readonly OptionId[] = ['a', 'b', 'c', 'd'];

/**
 * Build four multiple-choice options from the correct text and a pool of
 * common errors. Error entries that repeat the correct text or an earlier
 * entry are skipped, except that a `key: true` entry replaces an earlier plain
 * entry with the same text. Errors marked `key: true` are taken first, then
 * random others, until three distinct wrong texts are chosen. Throws if the
 * pool cannot supply three, or if a key mistake has the same text as the
 * correct answer.
 */
export function mcqFromErrors(
  rng: Rng,
  correct: string,
  errors: CommonError<string>[],
): { options: McqQuestion['options']; answer: OptionId; errors: CommonError<OptionId>[] } {
  const candidates: CommonError<string>[] = [];
  const position = new Map<string, number>();
  for (const e of errors) {
    if (e.key === true && e.value === correct) {
      throw new Error(`mcqFromErrors: key mistake equals correct answer ("${correct}")`);
    }
    if (e.value === correct) continue;
    const at = position.get(e.value);
    if (at === undefined) {
      position.set(e.value, candidates.length);
      candidates.push(e);
    } else if (e.key === true && candidates[at]?.key !== true) {
      candidates[at] = e; // the key mistake wins over an earlier plain entry with the same text
    }
  }

  const keys = rng.shuffle(candidates.filter((e) => e.key === true));
  const others = rng.shuffle(candidates.filter((e) => e.key !== true));
  const chosen = [...keys, ...others].slice(0, 3);
  if (chosen.length < 3) {
    throw new Error(
      `mcqFromErrors needs 3 distinct wrong options but only ${chosen.length} are available`,
    );
  }

  const shown = rng.shuffle([{ text: correct, error: null as CommonError<string> | null }, ...chosen.map((e) => ({ text: e.value, error: e }))]);

  const options: McqQuestion['options'] = [];
  const outErrors: CommonError<OptionId>[] = [];
  let answer: OptionId = 'a';
  shown.forEach((s, i) => {
    const id = OPTION_IDS[i] as OptionId;
    options.push({ id, text: s.text });
    if (s.error === null) {
      answer = id;
    } else {
      const { mistake, why, key } = s.error;
      outErrors.push(key === true ? { value: id, mistake, why, key } : { value: id, mistake, why });
    }
  });
  return { options, answer, errors: outErrors };
}
