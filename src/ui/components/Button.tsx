import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';

// fl-btn and fl-btn-primary (app/globals.css) carry the skin's radius, press and gradient.
const BASE =
  'fl-btn inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-4 py-2 text-center text-base font-semibold leading-tight select-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'fl-btn-primary',
  secondary: 'border border-control bg-surface text-fg hover:bg-surface-2',
  soft: 'bg-accent-soft text-accent hover:bg-surface-2',
  ghost: 'text-accent underline-offset-4 hover:bg-accent-soft',
  danger: 'bg-danger text-danger-fg hover:brightness-105',
};

export function buttonClass(variant: ButtonVariant = 'primary', block = false, extra = ''): string {
  return [BASE, VARIANTS[variant], block ? 'w-full' : '', extra].filter(Boolean).join(' ');
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Full width. */
  block?: boolean;
}

export function Button({ variant = 'primary', block = false, className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, block, className)} {...rest} />;
}

export interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  block?: boolean;
  className?: string;
  'aria-label'?: string;
}

/** A link that looks like a button (navigation, not an action). */
export function ButtonLink({ href, children, variant = 'primary', block = false, className = '', ...rest }: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClass(variant, block, className)} {...rest}>
      {children}
    </Link>
  );
}
