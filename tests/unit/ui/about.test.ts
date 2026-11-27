import { describe, expect, it } from 'vitest';
import { REPO_URL, reportMistakeUrl } from '@/ui/about';

describe('reportMistakeUrl', () => {
  it('opens the Report a mistake form, with the question filled in when there is one', () => {
    const url = new URL(reportMistakeUrl({ id: 'gen:A09.slm-annual:1:42', topicId: 'A09' }));
    expect(`${url.origin}${url.pathname}`).toBe(`${REPO_URL}/issues/new`);
    expect(url.searchParams.get('template')).toBe('content-error.yml');
    expect(url.searchParams.get('where')).toBe('Topic A09, question gen:A09.slm-annual:1:42');
    expect(url.searchParams.get('title')).toBe('Mistake in A09: gen:A09.slm-annual:1:42');
  });

  it('opens the blank form without a question', () => {
    const url = new URL(reportMistakeUrl());
    expect([...url.searchParams.keys()]).toEqual(['template']);
  });
});
