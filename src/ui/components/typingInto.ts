/**
 * Input types whose keys are typed text or change the value (a date or time field takes digits and
 * arrow keys); an input with no type (or an unknown one) is a text field.
 */
const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'number', 'password', 'tel', 'url', 'date', 'time', 'datetime-local', 'month', 'week']);

/**
 * True when a key press is meant for a text field or other editable element: a text-like input, a
 * textarea, a select or anything editable. A checkbox, radio button or slider is not typed into, so a
 * shortcut key still works while one has focus. A field in a dialog that has just closed (focus can stay
 * on it for a moment until the dialog's content goes) is not being typed into.
 */
export function typingInto(target: EventTarget | null): boolean {
  if (!isElement(target) || target.closest('dialog:not([open])')) return false;
  if (target.isContentEditable) return true;
  switch (target.tagName) {
    case 'TEXTAREA':
    case 'SELECT':
      return true;
    case 'INPUT':
      return TEXT_INPUT_TYPES.has((target as HTMLInputElement).type);
    default:
      return false;
  }
}

function isElement(target: EventTarget | null): target is HTMLElement {
  return target !== null && typeof (target as Partial<HTMLElement>).tagName === 'string' && typeof (target as Partial<HTMLElement>).closest === 'function';
}
