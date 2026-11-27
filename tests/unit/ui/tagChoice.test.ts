import { describe, expect, it, vi } from 'vitest';
import type { Learner, MissTag, Store } from '@/storage';
import { chooseMissTag, type TagMap } from '@/ui/play/tagChoice';

const learner = { id: 'L1', courseId: 'A' } as Learner;

function harness(appendEvents: Store['appendEvents']) {
  let tags: TagMap = {};
  const onFailed = vi.fn();
  const store = { appendEvents } as Store;
  const choose = (key: number, tag: MissTag, previous?: MissTag) =>
    chooseMissTag({
      store,
      learner,
      sessionId: 's1',
      questionId: 'q1',
      key,
      tag,
      previous,
      setTags: (u) => {
        tags = u(tags);
      },
      onFailed,
    });
  return { choose, tags: () => tags, onFailed };
}

describe('chooseMissTag', () => {
  it('shows the choice and writes one mistake_tagged event', async () => {
    const append = vi.fn().mockResolvedValue(undefined);
    const h = harness(append);
    await h.choose(0, 'careless');
    expect(h.tags()).toEqual({ 0: 'careless' });
    expect(append).toHaveBeenCalledWith([
      expect.objectContaining({ learnerId: 'L1', courseId: 'A', type: 'mistake_tagged', payload: { sessionId: 's1', questionId: 'q1', tag: 'careless' } }),
    ]);
    expect(h.onFailed).not.toHaveBeenCalled();
  });

  it('a failed write un-presses the chip and tells the screen', async () => {
    const h = harness(vi.fn().mockRejectedValue(new Error('full')));
    await h.choose(0, 'rule');
    expect(h.tags()).toEqual({});
    expect(h.onFailed).toHaveBeenCalledTimes(1);
  });

  it('a failed change goes back to the earlier choice', async () => {
    const append = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('full'));
    const h = harness(append);
    await h.choose(0, 'rule');
    await h.choose(0, 'rushed', 'rule');
    expect(h.tags()).toEqual({ 0: 'rule' });
  });

  it('a failure of tap A after tap B keeps B', async () => {
    let rejectA: (e: Error) => void = () => {};
    const append = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((_, rej) => (rejectA = rej)))
      .mockResolvedValueOnce(undefined);
    const h = harness(append);
    const a = h.choose(0, 'rule');
    await h.choose(0, 'misread', 'rule');
    rejectA(new Error('full'));
    await a;
    expect(h.tags()).toEqual({ 0: 'misread' });
    expect(h.onFailed).toHaveBeenCalledTimes(1);
  });

  it('the same question answered again (another answer) starts without a tag', async () => {
    const h = harness(vi.fn().mockResolvedValue(undefined));
    await h.choose(0, 'rule');
    expect(h.tags()[1]).toBeUndefined();
  });
});
