/** A label in its comparable form: trimmed, runs of whitespace collapsed to one space, lower case. */
export function normaliseLabel(label: string): string {
  return label.trim().replace(/\s+/g, ' ').toLowerCase();
}
