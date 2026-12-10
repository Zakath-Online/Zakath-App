import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'inverted' | 'accent';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const variants: Record<Variant, string> = {
  primary: 'bg-emerald-900 text-ivory hover:bg-emerald-800',
  secondary: 'border border-emerald-900 text-emerald-900 hover:bg-emerald-50',
  ghost: 'text-emerald-800 hover:bg-emerald-50',
  /** For dark (emerald) backgrounds. */
  inverted: 'border border-emerald-200 text-ivory hover:bg-emerald-800',
  accent: 'bg-gold-400 text-emerald-950 hover:bg-gold-500',
};

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type={type} className={cn(base, variants[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = 'primary',
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cn(base, 'no-underline', variants[variant], className)} {...props} />;
}
