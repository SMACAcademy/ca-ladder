/**
 * Readies a pack diagram for inline use. The figure around it carries the image role and the
 * description, so anything the drawing says about itself is dropped: roles, aria attributes, a
 * fixed width and height (it scales to its box), and its own title and description.
 * The markup is written by us in the content packs; it is never learner input.
 */
export function prepareSvg(svg: string): string {
  return svg
    .replace(/<svg\b[^>]*>/i, (open) =>
      open
        .replace(/\s(?:role|aria-[\w-]+|width|height|style|class)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
        .replace(/>$/, ' focusable="false">'),
    )
    .replace(/<(title|desc)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
}
