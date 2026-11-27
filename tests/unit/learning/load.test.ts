import { describe, expect, it } from 'vitest';
import { loadTopic } from '@/learning/load';

describe('loadTopic', () => {
  it('loads the pack and templates of a topic', async () => {
    const topic = await loadTopic('A09');
    expect(topic.pack.topic.id).toBe('A09');
    expect(topic.templates.length).toBeGreaterThan(0);
    expect(topic.templates.every((t) => t.topicId === 'A09')).toBe(true);
  });

  it('memoises one promise per topic id', async () => {
    const first = loadTopic('Q05');
    const second = loadTopic('Q05');
    expect(second).toBe(first);
    expect(await first).toBe(await second);
  });

  it('rejects with a clear error for an unknown topic id', async () => {
    await expect(loadTopic('Z99')).rejects.toThrow("Unknown topic 'Z99'");
    await expect(loadTopic('constructor')).rejects.toThrow("Unknown topic 'constructor'");
  });
});
