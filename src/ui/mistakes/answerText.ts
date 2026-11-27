import type { EntryLine, FormatQuestion, FormatRow, Question, Response } from '@/content/types';
import { mark } from '@/play/marking';
import { groupIndian, numericPreview, partLetter } from '@/ui/question/draft';

/** One line of an entry, as it is written: `Cash Dr 5,000` or `To Capital 5,000`. */
function entryLineText(l: EntryLine): string {
  return l.side === 'dr' ? `${l.account} Dr ${groupIndian(l.amount)}` : `To ${l.account} ${groupIndian(l.amount)}`;
}

/** One row of a statement: its label, then its amounts (named by column when there is more than one). */
function formatRowText(q: FormatQuestion, row: Pick<FormatRow, 'label' | 'cells'>): string {
  const amounts = row.cells.flatMap((cell, i) =>
    cell === null ? [] : [q.columns.length > 1 ? `${q.columns[i] ?? ''} ${groupIndian(cell)}`.trim() : groupIndian(cell)],
  );
  return amounts.length > 0 ? `${row.label}: ${amounts.join(', ')}` : row.label;
}

/** How many amounts to fill the learner had right, from the marking of `response`. */
function formatScoreText(q: FormatQuestion, response: Response): string {
  const cells = mark(q, response).cells ?? [];
  let right = 0;
  let total = 0;
  q.answer.forEach((row, r) => {
    if (row.given) return;
    row.cells.forEach((cell, c) => {
      if (cell === null) return;
      total += 1;
      if (cells[r]?.[c]) right += 1;
    });
  });
  return `${right} of ${total} ${total === 1 ? 'amount' : 'amounts'} right`;
}

/** What the learner answered, as plain lines of text (`**bold**` may appear inside option text). */
export function yourAnswerLines(q: Question, response: Response): string[] {
  if (response.kind === 'timeout') return ['No answer: the time ran out.'];
  if (response.kind === 'skip') return ['Not answered.'];
  switch (q.kind) {
    case 'mcq': {
      if (response.kind !== 'mcq') return ['Not answered.'];
      const option = q.options.find((o) => o.id === response.option);
      return [`${response.option.toUpperCase()}. ${option?.text ?? ''}`.trim()];
    }
    case 'tf':
      return response.kind === 'tf' ? [response.value ? 'True' : 'False'] : ['Not answered.'];
    case 'numeric':
      return response.kind === 'numeric' ? [numericPreview(q, response.text) ?? response.text] : ['Not answered.'];
    case 'entry':
      if (response.kind !== 'entry') return ['Not answered.'];
      return response.lines.length > 0 ? response.lines.map(entryLineText) : ['No entry.'];
    case 'format':
      return [formatScoreText(q, response)];
    case 'long': {
      const ticked = response.kind === 'long' ? response.tickedSteps.length : 0;
      return [`Ticked ${ticked} of ${q.steps.length} ${q.steps.length === 1 ? 'step' : 'steps'}.`];
    }
    case 'set': {
      const items = response.kind === 'set' ? response.items : [];
      return q.items.map((item, i) => `Part (${partLetter(i)}): ${yourAnswerLines(item, items[i] ?? { kind: 'skip' }).join('; ')}`);
    }
  }
}

/** The right answer, as plain lines of text (`**bold**` may appear inside option text and reasons). */
export function rightAnswerLines(q: Question): string[] {
  switch (q.kind) {
    case 'mcq': {
      const option = q.options.find((o) => o.id === q.answer);
      return [`${q.answer.toUpperCase()}. ${option?.text ?? ''}`.trim()];
    }
    case 'tf':
      return [q.answer ? 'True' : 'False', `Reason: ${q.reason}`];
    case 'numeric':
      return [q.display];
    case 'entry':
      return [...q.answer.map(entryLineText), `Narration: ${q.narration}`];
    case 'format':
      return [q.title, ...q.answer.map((row) => formatRowText(q, row))];
    case 'long':
      return q.steps.map((step, i) => `${i + 1}. ${step.text.replace(/\n+/g, ' ')}`);
    case 'set':
      return q.items.map((item, i) => `Part (${partLetter(i)}): ${rightAnswerLines(item).join('; ')}`);
  }
}
