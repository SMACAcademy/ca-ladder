import { describe, expect, it } from 'vitest';
import { BASE_PATH, withBase } from '@/ui/basePath';

describe('withBase', () => {
  it('puts the build base path in front of a root path', () => {
    expect(withBase('/outline.2.json')).toBe(`${BASE_PATH}/outline.2.json`);
  });

  it('refuses a path that is not from the root', () => {
    expect(() => withBase('outline.2.json')).toThrow(/root path/);
  });
});
