import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: ReactNode;
  children?: ReactNode;
  /** Usually a Button or ButtonLink. */
  action?: ReactNode;
  /** Heading level of the title (default 2). */
  level?: 2 | 3;
}

/** A calm "nothing here yet" panel with an optional next step. */
export function EmptyState({ title, children, action, level = 2 }: EmptyStateProps) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className="fl-card flex flex-col items-center gap-3 border-dashed border-control px-4 py-8 text-center">
      <Heading className="text-lg font-semibold">{title}</Heading>
      {children ? <div className="max-w-sm text-muted">{children}</div> : null}
      {action}
    </div>
  );
}
