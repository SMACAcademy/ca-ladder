import { describe, expect, it } from 'vitest';
import { pack as a09 } from '@/content/A/A09.pack';
import { pack as q05 } from '@/content/Q/Q05.pack';
import { prepareSvg } from '@/ui/lesson/svg';

describe('prepareSvg', () => {
  it('drops what the drawing says about itself, so the figure around it carries the description', () => {
    const out = prepareSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="x" aria-hidden="true" width="340" height="230" viewBox="0 0 340 230"><title>t</title><desc>d</desc><g/></svg>',
    );
    expect(out).toBe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230" focusable="false"><g/></svg>');
  });

  it('keeps the viewBox and the drawing of every lesson diagram, and leaves nothing that could script', () => {
    const diagrams = [...a09.lesson, ...q05.lesson].flatMap((b) => (b.type === 'diagram' ? [b] : []));
    expect(diagrams.length).toBeGreaterThan(0);
    for (const d of diagrams) {
      const out = prepareSvg(d.svg);
      expect(out).toMatch(/^<svg\b[^>]*viewBox="[^"]+"/);
      expect(out).not.toMatch(/\s(role|aria-[\w-]+|width|height)=/);
      expect(out).not.toMatch(/<script|\son\w+=/i);
      expect(out).toContain('currentColor');
      expect(d.alt.length).toBeGreaterThan(20);
    }
  });
});
