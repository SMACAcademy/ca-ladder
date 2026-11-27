/** "1 mark", "2.67 marks". */
export function marksText(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return `${rounded} ${rounded === 1 ? 'mark' : 'marks'}`;
}
