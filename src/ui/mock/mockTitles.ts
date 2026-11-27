import type { MockStartedPayload } from '@/storage';
import type { Crumb } from '@/ui/shell/Breadcrumbs';
import { paperLine, topicById } from '@/ui/outline';
import { routes } from '@/ui/routes';

/**
 * What a mock paper is called: "Full paper", or "Practice paper (N questions)" when the paper is only
 * partly ready, "Half paper", "MCQ sprint" or "Topic test · <topic>".
 */
export function mockKindTitle(started: Pick<MockStartedPayload, 'kind' | 'topicId' | 'isFull'> & { questionIds: { readonly length: number } }): string {
  switch (started.kind) {
    case 'full':
      return started.isFull ? 'Full paper' : `Practice paper (${started.questionIds.length} questions)`;
    case 'half':
      return 'Half paper';
    case 'sprint':
      return 'MCQ sprint';
    case 'topic': {
      const topic = started.topicId ? topicById(started.topicId)?.title : undefined;
      return topic ? `Topic test · ${topic}` : 'Topic test';
    }
  }
}

/** The trail above a mock paper: Mock papers › <paper> › `page` (the paper's kind unless given). */
export function mockCrumbs(started: MockStartedPayload, page: string = mockKindTitle(started)): Crumb[] {
  return [{ label: 'Mock papers', href: routes.mocks }, { label: paperLine(started.courseId) }, { label: page }];
}

/** A paper's time: "2 hours", "24 minutes", "1 h 12 min" or "55 min 12 s". */
export function paperTimeText(ms: number): string {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0 && m === 0 && sec === 0) return h === 1 ? '1 hour' : `${h} hours`;
  if (h === 0 && sec === 0) return m === 1 ? '1 minute' : `${m} minutes`;
  return [h > 0 ? `${h} h` : '', m > 0 ? `${m} min` : '', sec > 0 ? `${sec} s` : ''].filter(Boolean).join(' ');
}
