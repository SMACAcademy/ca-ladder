import type { Question } from '@/content/types';

/** Where the site is served (GitHub Pages); the base path comes on top. Link previews need full addresses. */
export const SITE_ORIGIN = 'https://smacacademy.github.io';

/** The public repository: source code, licences, the disclaimer, and where mistakes are reported. */
export const REPO_URL = 'https://github.com/SMACAcademy/ca-ladder';

export const DISCLAIMER_URL = `${REPO_URL}/blob/main/DISCLAIMER.md`;

/** The one-line version of DISCLAIMER.md, shown in the app. */
export const DISCLAIMER_SHORT =
  'A free, independent practice app, not an official publication and not connected with any examining body. Content is checked with care but may contain mistakes, and it is provided as is, with no responsibility for results. Check anything that matters against the official sources.';

/**
 * The "Report a mistake" issue form (.github/ISSUE_TEMPLATE/content-error.yml), with the question it is about filled
 * in when there is one. Only the question's ids go into the address: nothing about the learner.
 */
export function reportMistakeUrl(question?: Pick<Question, 'id' | 'topicId'>): string {
  const params = new URLSearchParams({ template: 'content-error.yml' });
  if (question) {
    params.set('title', `Mistake in ${question.topicId}: ${question.id}`);
    params.set('where', `Topic ${question.topicId}, question ${question.id}`);
  }
  return `${REPO_URL}/issues/new?${params.toString()}`;
}
