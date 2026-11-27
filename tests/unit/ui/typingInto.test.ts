import { describe, expect, it } from 'vitest';
import { typingInto } from '@/ui/components/typingInto';

/**
 * A stand-in for an element, as much of one as `typingInto` reads. `type` is the input's `type`
 * property, which the browser gives as 'text' for an input with no type attribute (or an unknown one).
 */
function element(tagName: string, { type, editable = false, inClosedDialog = false }: { type?: string; editable?: boolean; inClosedDialog?: boolean } = {}): EventTarget {
  return {
    tagName,
    type: type ?? (tagName === 'INPUT' ? 'text' : undefined),
    isContentEditable: editable,
    closest: (selector: string) => (selector === 'dialog:not([open])' && inClosedDialog ? {} : null),
  } as unknown as EventTarget;
}

describe('typingInto', () => {
  it('is true in text-like inputs, an input with no type among them', () => {
    for (const type of ['text', 'search', 'email', 'number', 'password', 'tel', 'url']) {
      expect(typingInto(element('INPUT', { type })), type).toBe(true);
    }
    expect(typingInto(element('INPUT'))).toBe(true);
  });

  it('is true in date and time inputs, whose keys change the value', () => {
    for (const type of ['date', 'time', 'datetime-local', 'month', 'week']) {
      expect(typingInto(element('INPUT', { type })), type).toBe(true);
    }
  });

  it('is true in a textarea, a select and editable content', () => {
    expect(typingInto(element('TEXTAREA'))).toBe(true);
    expect(typingInto(element('SELECT'))).toBe(true);
    expect(typingInto(element('DIV', { editable: true }))).toBe(true);
  });

  it('is false in a checkbox, radio button or slider', () => {
    for (const type of ['checkbox', 'radio', 'range']) expect(typingInto(element('INPUT', { type })), type).toBe(false);
  });

  it('is false on buttons, links, other elements and no element', () => {
    expect(typingInto(element('BUTTON'))).toBe(false);
    expect(typingInto(element('A'))).toBe(false);
    expect(typingInto(element('MAIN'))).toBe(false);
    expect(typingInto(null)).toBe(false);
    expect(typingInto({} as EventTarget)).toBe(false);
  });

  it('is false in a field of a dialog that has just closed', () => {
    expect(typingInto(element('INPUT', { inClosedDialog: true }))).toBe(false);
    expect(typingInto(element('TEXTAREA', { inClosedDialog: true }))).toBe(false);
  });
});
