export interface Run {
  text: string;
  bold: boolean;
}

/** Splits one line on `**bold**` markers. An unpaired `**` stays as typed. Nothing else is markup. */
export function boldRuns(line: string): Run[] {
  const parts = line.split('**');
  if (parts.length % 2 === 0) {
    // An odd number of markers: the last one has no partner.
    const last = parts.pop() ?? '';
    parts[parts.length - 1] = `${parts[parts.length - 1] ?? ''}**${last}`;
  }
  return parts.flatMap((text, i) => (text === '' ? [] : [{ text, bold: i % 2 === 1 }]));
}
