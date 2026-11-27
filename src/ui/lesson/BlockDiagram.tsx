import { useMemo } from 'react';
import { prepareSvg } from './svg';

/**
 * A pack diagram. The figure is the image (role and description come from `alt`); the drawing
 * scales to the width of the screen and takes the text colour, so it follows the theme.
 */
export function BlockDiagram({ svg, alt }: { svg: string; alt: string }) {
  const markup = useMemo(() => prepareSvg(svg), [svg]);
  return (
    <figure role="img" aria-label={alt} className="m-0 flex justify-center rounded-2xl border border-divider bg-surface p-3">
      <div
        aria-hidden="true"
        className="w-full max-w-md text-fg [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    </figure>
  );
}
