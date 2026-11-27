import { describe, expect, it, vi } from 'vitest';
import { INITIAL_UPDATE_NOTICE, isNoticeVisible, updateNoticeReducer } from '@/ui/pwa/updateNotice';

describe('update notice', () => {
  it('is hidden until a new version is ready', () => {
    expect(isNoticeVisible(INITIAL_UPDATE_NOTICE)).toBe(false);
  });

  it('shows when a version is ready and hides on Later', () => {
    const apply = vi.fn();
    const ready = updateNoticeReducer(INITIAL_UPDATE_NOTICE, { type: 'ready', apply });
    expect(isNoticeVisible(ready)).toBe(true);
    expect(ready.apply).toBe(apply);

    const later = updateNoticeReducer(ready, { type: 'later' });
    expect(isNoticeVisible(later)).toBe(false);
  });

  it('comes back when a newer version arrives after Later, and applies that version', () => {
    const first = vi.fn();
    const second = vi.fn();
    let state = updateNoticeReducer(INITIAL_UPDATE_NOTICE, { type: 'ready', apply: first });
    state = updateNoticeReducer(state, { type: 'later' });
    expect(isNoticeVisible(state)).toBe(false);

    state = updateNoticeReducer(state, { type: 'ready', apply: second });
    expect(isNoticeVisible(state)).toBe(true);
    expect(state.apply).toBe(second);
  });
});
