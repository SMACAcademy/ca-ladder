import { useId, type ReactNode } from 'react';

export interface CardProps {
  /** Heading of the card; also names the region for screen readers. */
  title?: ReactNode;
  /** Heading level of the title (default 2). */
  level?: 2 | 3;
  /** Small text above the title. */
  eyebrow?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Emphasised card (accent tint). */
  tone?: 'plain' | 'accent';
}

export function Card({ title, level = 2, eyebrow, children, className = '', tone = 'plain' }: CardProps) {
  const id = useId();
  const Heading = level === 2 ? 'h2' : 'h3';
  // The skin's surface, border, radius and shadow come from fl-card (app/globals.css).
  const skinClass = tone === 'accent' ? 'fl-card fl-card-accent' : 'fl-card';
  return (
    <section aria-labelledby={title ? `${id}-title` : undefined} className={`min-w-0 p-4 ${skinClass} ${className}`}>
      {eyebrow ? <p className="text-sm font-medium text-muted">{eyebrow}</p> : null}
      {title ? (
        <Heading id={`${id}-title`} className="text-lg font-semibold leading-snug">
          {title}
        </Heading>
      ) : null}
      {children}
    </section>
  );
}
