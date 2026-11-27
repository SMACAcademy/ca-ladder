/** A concept's identity everywhere progress, mastery or practice refer to it: concept ids repeat across topics. */
export const conceptKey = (topicId: string, conceptId: string) => `${topicId}:${conceptId}`;

/**
 * The topic an attempt belongs to. Newer attempts carry `topicId`; older ones are read from the
 * template id (`<topicId>.<name>`) or the question id (`gen:<templateId>:...`, `hw:<topicId>:...`).
 * Null when none of those say.
 */
export function topicOfAttempt(p: { topicId?: string; templateId?: string; questionId: string }): string | null {
  if (p.topicId) return p.topicId;
  const dot = p.templateId?.indexOf('.') ?? -1;
  if (p.templateId && dot > 0) return p.templateId.slice(0, dot);
  const [kind, id] = p.questionId.split(':');
  if (kind === 'gen' && id !== undefined) {
    const at = id.indexOf('.');
    return at > 0 ? id.slice(0, at) : null;
  }
  if (kind === 'hw' && id) return id;
  return null;
}
