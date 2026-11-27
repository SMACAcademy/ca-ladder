import { SYLLABUS } from './syllabus';

const RANGE = /^(\d+)(?:–(\d+))? (?:marks|questions)(?:, shared by (\d+) topics)?$/;
const UP_TO = /^Up to (\d+) (?:marks|questions)$/;

/** The weight text of each topic, by topic id. */
const WEIGHT_TEXT = new Map(SYLLABUS.map((t) => [t.id, t.weight]));

/**
 * How much of the paper a topic is worth, read from its weight text in the syllabus: the middle of
 * the range ("8–12 marks" is 10, "5–7 questions" is 6; a single number such as "5 marks" is itself);
 * a range the paper sets for a group of topics together is shared out evenly ("28–36 marks, shared
 * by 9 topics" is 32 / 9); "Up to 6 marks" is half of 6. A topic the syllabus does not list weighs 0.
 */
export function examWeight(topicId: string): number {
  const text = WEIGHT_TEXT.get(topicId);
  if (text === undefined) return 0;
  const range = RANGE.exec(text);
  if (range) {
    const low = Number(range[1]);
    const high = range[2] === undefined ? low : Number(range[2]);
    return (low + high) / 2 / (range[3] === undefined ? 1 : Number(range[3]));
  }
  const upTo = UP_TO.exec(text);
  return upTo ? Number(upTo[1]) / 2 : 0;
}
