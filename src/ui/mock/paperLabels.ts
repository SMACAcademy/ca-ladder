import type { WrittenPaper } from '@/storage';
import { objectiveIds } from '@/learning/paperMarks';

/** How one question of a mock is named: on its button, in its heading and to a screen reader. */
export interface QuestionLabel {
  /** On its button, under its section; part of `name`, so that saying what is seen finds it. */
  short: string;
  name: string;
  /** The part of the paper it is in; '' for a paper of one part. */
  section: string;
}

const letter = (i: number) => String.fromCharCode(97 + i);
/** A question of a case carries its number in the case. */
const isChoice = (id: string) => id.includes('#');

/** "Answer Question 1 and any 4 of the others", or what else a paper's written part asks for. */
export function choiceRule(paper: WrittenPaper): string {
  const optional = paper.groups.filter((g) => !g.compulsory);
  if (optional.length === 0) return 'Answer every question.';
  const compulsory = paper.groups.find((g) => g.compulsory);
  return compulsory ? `${compulsory.label} is compulsory. Answer any ${paper.answerAny} of the other ${optional.length}.` : `Answer any ${paper.answerAny} of the ${optional.length} case studies.`;
}

/** The names of a mock's questions, in paper order. */
export function questionLabels({ questionIds, paper }: { questionIds: readonly string[]; paper?: WrittenPaper }): QuestionLabel[] {
  if (!paper) return questionIds.map((_, i) => ({ short: String(i + 1), name: `Question ${i + 1}`, section: '' }));
  const byId = new Map<string, QuestionLabel>();
  const objective = objectiveIds({ questionIds: [...questionIds], paper });
  objective.forEach((id, i) => byId.set(id, { short: String(i + 1), name: `Multiple choice ${i + 1}`, section: 'Multiple choice' }));
  for (const group of paper.groups) {
    const number = /\d+/.exec(group.label)?.[0] ?? '';
    if (group.ids.some(isChoice)) {
      group.ids.forEach((id, i) =>
        byId.set(
          id,
          isChoice(id)
            ? { short: String(i + 1), name: `${group.label}, question ${i + 1}`, section: group.label }
            : { short: String(i + 1), name: `${group.label}, question ${i + 1}, written`, section: group.label },
        ),
      );
    } else {
      group.ids.forEach((id, i) =>
        byId.set(
          id,
          group.ids.length === 1
            ? { short: number, name: group.label, section: 'Written' }
            : { short: `${number}${letter(i)}`, name: `${group.label}${letter(i)}`, section: 'Written' },
        ),
      );
    }
  }
  return questionIds.map((id, i) => byId.get(id) ?? { short: String(i + 1), name: `Question ${i + 1}`, section: '' });
}
