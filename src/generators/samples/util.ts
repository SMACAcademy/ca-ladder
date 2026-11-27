/** Read a number back out of a formatted cell such as '₹ 1,20,000', '7.5%' or '5 years'. */
export function digits(s: string | undefined): number {
  return Number((s ?? '').replace(/[^\d.]/g, ''));
}
